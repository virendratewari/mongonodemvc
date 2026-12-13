---
name: Node.js & Express 5 Engineering Guidelines
globs:
  - "{app.js,routers.js}"
  - "bin/**/*.js"
  - "config/**/*.js"
  - "server/**/*.js"
  - "test/**/*.js"
alwaysApply: false
description: Node.js CommonJS and Express 5 implementation conventions
---

# Node.js & Express 5 Engineering Guidelines

These rules apply whenever viewing, editing, generating, or refactoring JavaScript code in `mongonodemvc`.

---

## 1. Runtime & Module Standards
- **Node.js `>= 20.0.0`**: Required by modern dependencies and native `node:test` / `fetch`.
- **CommonJS Modules**: Use `'use strict';` and standard `require()` / `module.exports` consistently across `app.js`, `bin/.www`, `config/`, `server/`, and `test/`.
- **Modern JS**: Prefer `const` / `let` (no new `var` declarations), template literals, destructuring, and `async`/`await` with `try`/`catch` (never Mongoose callbacks).

---

## 2. Express 5 Conventions
- **Express 5 Routing**:
  - `express` is `^5.3.0`. Wildcard catch-all routes use named splat syntax (`/{*splat}` in `app.js`), not bare `*`.
  - Use Express 5's built-in `express.json()` and `express.urlencoded()` middleware instead of `body-parser`.
  - In Express 5, rejected promises returned by `async` route handlers are automatically forwarded to the global error handler `(err, req, res, next)`. Still handle expected validation/domain errors explicitly (`400`, `401`, `404`, `409`) and `next(err)` for unexpected errors.
- **Auto-Loaded Routes (`routers.js`)**:
  - Add new resource route files under `server/routes/<resource>.js` exporting `(app) => { ... }`.
  - Use `app.route('/path').get(...).post(...)` cleanly without duplicating HTTP verbs on the same path.
- **Middleware Order in `app.js`**:
  - Keep `cookieParser()`, `cors({ origin: config.corsOrigin })`, `morgan('dev')` (skipped in `test`), `express.urlencoded(...)`, `express.json(...)`, `passport.initialize()`, and `express.static(...)` mounted before `require('./routers')(app)`.
  - Keep the catch-all `app.get('/{*splat}', ...)` and 4-argument error handler `app.use((err, req, res, next) => ...)` at the bottom of `app.js`.

---

## 3. Controllers & Configuration
- **Thin Controllers**: Keep request validation and HTTP status/JSON mapping in `server/controllers/`, and schema/query methods in `server/models/`.
- **Consistent JSON Responses**:
  - Always `return` after sending a response (`return res.status(400).json(...)`) so execution cannot accidentally fall through and trigger `ERR_HTTP_HEADERS_SENT`.
  - Never expose raw database/internal error stacks to API clients in production.
- **Configuration Access**:
  - Read settings from `config/config.js` rather than calling `dotenv.config()` repeatedly or scattering raw `process.env` reads across controllers and models.
