# Mini CRM (FUTURE_FS_02)
Client lead management system built with Node.js, Express, MongoDB and HTML/CSS/JavaScript.

## Features
Admin login, lead listing with search and filter, status updates (new / contacted / converted), notes with follow-up dates, public API for website contact forms.

## Run
1. `npm install`
2. Copy `.env.example` to `.env` and set your own values
3. Start MongoDB (local or Atlas)
4. `npm start`, then open http://localhost:5000

## Connect a contact form
```js
fetch('http://localhost:5000/api/leads', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name, email, message, source: 'Portfolio' })
});
```
For a live site, replace localhost with your deployed CRM URL.
