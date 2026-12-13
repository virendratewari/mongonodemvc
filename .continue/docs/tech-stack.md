# Project Tech Stack Reference

This document provides a fast reference for runtime versions, libraries, package managers, and command shortcuts for `mongonodemvc`.

---

## 1. Runtime & Core Stack
- **Runtime**: Node.js `>= 20.0.0` (CommonJS modules)
- **Web Framework**: Express 5 (`express` `^5.3.0`, using built-in `express.json()` and `express.urlencoded()`)
- **HTTP Middleware**: `cookie-parser` (`^1.4.7`), `cors` (`^2.8.6`), `morgan` (`^1.12.1`)
- **Database & ODM**: MongoDB via Mongoose 9 (`mongoose` `^9.13.1`)
- **Authentication & Crypto**: `passport` (`^0.7.0`), `passport-local` (`^1.0.0`), `jsonwebtoken` (`^9.0.3`), `express-jwt` (`^8.5.1`), Node built-in `crypto` (PBKDF2 SHA-512 + `timingSafeEqual`)
- **Config & Logging**: `dotenv` (`^18.0.10`), `debug` (`^4.4.3`)
- **Dev & Testing**: `nodemon` (`^3.1.14`), Node built-in `node:test` (`test/app.test.js`), `postman_collection.json`

---

## 2. Application Layout
- `bin/.www` — HTTP server entrypoint (`npm start`)
- `app.js` — Express 5 app setup, middleware, MongoDB connect (`connectDB`), catch-all `/{*splat}` route, centralized JSON error handler
- `routers.js` — Auto-loader for route files in `server/routes/`
- `config/config.js` — Loads `.env` via `dotenv` and exports runtime configuration
- `config/passport.js` — Passport `'local'` strategy (email/password)
- `config/jwtauth.js` — Legacy `express-jwt` v8 helper (`HS256`, `requestProperty: 'payload'`)
- `server/middleware/auth.js` — Active JWT Bearer verification & user loader (`req.payload`, `req.user`)
- `server/models/` — Mongoose connection/shutdown (`index.js`) and schemas (`user.js`, `track.js`, `point.js`)
- `server/controllers/` — Async request handlers (`users.js`, `tracks.js`)
- `server/routes/` — Express route registrations (`user.js`, `track.js`)
- `test/app.test.js` — Automated unit and Express HTTP tests (`node --test`)
- `dev.http` — VS Code REST Client requests with chained `@token` and `@trackId` variables
- `postman_collection.json` — Postman collection for manual API testing

---

## 3. Continue Workspace Guidance
- Project rules live under `.continue/rules/` and are Markdown files with YAML frontmatter.
- Invokable slash prompts live under `.continue/prompts/`; use them for repeatable project tasks.
- `.continue/memory/` records verified project state and architectural decisions; update it after durable changes.
- `.continue/config.yaml` uses the `v1` Continue schema and routes local Ollama models plus an optional OpenAI fallback.
- Continue secrets belong in `.continue/.env`; application runtime variables belong in root `.env`.
- Never index or copy secret values into rules, prompts, docs, memory, or chat context.

## 4. Common Development Commands
| Task | Command |
| :--- | :--- |
| **Install Dependencies** | `npm install` |
| **Start Server (Standard)** | `npm start` (`node ./bin/.www`) |
| **Start Server (Dev Watch)** | `npm run start:dev` (`nodemon ./bin/.www`) |
| **Run Automated Tests** | `npm test` (`node --test`) |
| **Syntax Check (File)** | `node --check <path-to-file.js>` |
| **Manual API Testing** | Import `postman_collection.json` into Postman or test with `curl` |
