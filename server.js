require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD || !JWT_SECRET) {
  console.error('Missing values in .env (see .env.example)');
  process.exit(1);
}

// Database model
const Lead = mongoose.model('Lead', new mongoose.Schema({
  name:    { type: String, required: true, trim: true, maxlength: 100 },
  email:   { type: String, required: true, trim: true, lowercase: true, match: /^\S+@\S+\.\S+$/ },
  source:  { type: String, default: 'Website', maxlength: 50 },
  message: { type: String, default: '', maxlength: 2000 },
  status:  { type: String, enum: ['new', 'contacted', 'converted'], default: 'new' },
  notes:   [{ text: { type: String, required: true }, followUp: Date, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true }));

const app = express();
app.use(cors());
app.use(express.json({ limit: '20kb' }));
app.use(express.static('public'));

// Sends errors from async routes back as JSON
const handle = fn => (req, res) => fn(req, res).catch(err => res.status(400).json({ error: err.message }));

// Only a logged-in admin can pass
function auth(req, res, next) {
  try {
    jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD)
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: jwt.sign({ email }, JWT_SECRET, { expiresIn: '8h' }) });
});

// Public: your website contact form posts here
app.post('/api/leads', handle(async (req, res) => {
  const { name, email, source, message } = req.body;
  await Lead.create({ name, email, source, message });
  res.status(201).json({ ok: true });
}));

app.get('/api/leads', auth, handle(async (req, res) => {
  res.json(await Lead.find().sort({ createdAt: -1 }));
}));

app.patch('/api/leads/:id', auth, handle(async (req, res) => {
  const lead = await Lead.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  res.json(lead);
}));

app.post('/api/leads/:id/notes', auth, handle(async (req, res) => {
  const { text, followUp } = req.body;
  const lead = await Lead.findById(req.params.id);
  lead.notes.push({ text, followUp: followUp || undefined });
  res.json(await lead.save());
}));

app.delete('/api/leads/:id', auth, handle(async (req, res) => {
  await Lead.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

mongoose.connect(MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`CRM running at http://localhost:${PORT}`)))
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
