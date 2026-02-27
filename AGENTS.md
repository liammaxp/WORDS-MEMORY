# AGENTS.md

## Cursor Cloud specific instructions

### Overview

This is a multi-language word memory system (vocabulary learning app) with:
- **Backend**: Node.js + Express + SQLite on port 5000 (`backend/`)
- **Frontend**: Static HTML/CSS/JS served on port 3000 (`frontend/`)

### Known issue: SQLite database initialization race condition

The `initDatabase()` function in `backend/server.js` does not use `db.serialize()`, so on Node 22+ the `CREATE INDEX` statements may execute before `CREATE TABLE words` completes. You **must** pre-create the database tables before the first server start:

```bash
cd /workspace/backend
node -e "
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.join(__dirname, 'word_memory.db'));
db.serialize(() => {
  db.run('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, security_questions TEXT NOT NULL, created_at TEXT NOT NULL, last_login TEXT)');
  db.run('CREATE TABLE IF NOT EXISTS words (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, word TEXT NOT NULL, translation TEXT NOT NULL, language TEXT NOT NULL, difficulty TEXT NOT NULL, example TEXT, notes TEXT, study_count INTEGER DEFAULT 0, correct_count INTEGER DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users (id), UNIQUE(user_id, word, language))');
  db.run('CREATE INDEX IF NOT EXISTS idx_user_id ON words(user_id)');
  db.run('CREATE INDEX IF NOT EXISTS idx_user_language ON words(user_id, language)');
});
db.close();
"
```

This only needs to run once (or when the DB file is missing). Subsequent server starts will work fine.

### Running services

- **Backend (dev mode)**: `cd backend && npm run dev` (uses nodemon for hot-reload)
- **Backend (production)**: `cd backend && npm start`
- **Frontend**: `npx serve frontend -l 3000` (or any static HTTP server)
- **Health check**: `curl http://localhost:5000/api/health`
- Default credentials: `admin` / `admin123`

### Frontend server mode

The frontend defaults to localStorage mode. To use server mode, set `localStorage.setItem('dataStorageType', 'server')` in the browser. The API base URL defaults to `http://localhost:5000`.

### Linting and testing

- No linter is configured in the project.
- No automated tests exist (`npm test` exits with error by design).
- Validate changes via manual API testing (curl) or browser-based testing.
