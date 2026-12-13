# Active Context & Working Memory

*Last Updated: 2026-12-13*

This document serves as project working memory. It helps Continue.dev and coding agents retain continuity across chat sessions and agent invocations.

---

## 1. Current Project State
- **Phase**: Upgraded Node.js + Express 5 + Mongoose 9 MVC REST API (`mongonodemvc`).
- **Stack**: Node.js (`>= 20`), Express `^5.3.0`, Mongoose `^9.13.1` + MongoDB, Passport (`local`), JWT (`jsonwebtoken` plus legacy `express-jwt` v8), `dotenv`, `node:test`.
- **Active Focus**: Maintaining clean CommonJS MVC architecture, Mongoose 9 Promise-based queries, Express 5 routing/error handling, and `.continue/` stack alignment.

---

## 2. Architectural Decisions & Conventions (ADR)
- **ADR 001**: Project-level Continue configuration is rooted in `.continue/config.yaml` (`schema: v1`) for local Ollama and optional cloud fallback routing.
- **ADR 002**: Continue secrets use `${{ secrets.VAR_NAME }}` from Continue secret storage or `.continue/.env`; application runtime values come from root `.env` via `config/config.js`.
- **ADR 003**: Agent Mode uses a workspace-scoped filesystem MCP server. It must not be used to read or disclose `.env` secret values.
- **ADR 004**: Application follows a CommonJS Express 5 + Mongoose 9 MVC structure (`routers.js` -> `server/routes/` -> `server/controllers/` -> `server/models/`).
- **ADR 005**: Mongoose 9 removed callbacks and legacy connect/remove options (`useNewUrlParser`, `useCreateIndex`, `Model.remove`). All models and controllers use Promises/`async`/`await`, `findByIdAndDelete`, and `.select('-hash -salt')`.
- **ADR 006**: When `NODE_ENV === 'test'`, `app.js` skips automatic `connectDB()` and `morgan` logging, and `server/models/index.js` skips process signal listener registration so `node:test` suites can run cleanly in isolation.

---

## 3. Known Codebase Notes & Backlog
- [x] **Track route authorization**: `/user/profile` and `/tracks/*` endpoints (`GET`, `POST`, `PATCH`/`PUT`, `DELETE`) are protected by `auth` (`server/middleware/auth.js`) with `userId` ownership scoping.
- [ ] **Login & Passport tests**: Add automated tests in `test/app.test.js` for `POST /user/login`, `config/passport.js`, and `config/jwtauth.js`.
- [ ] **MongoDB integration tests**: `test/app.test.js` covers models, auth middleware, controllers, and Express 5 HTTP routing using `node:test` mocks without requiring a running `mongod` instance. Add live MongoDB integration tests if a local/CI MongoDB service is provisioned.
- [ ] **Rate limiting & security headers**: Consider adding `helmet` and rate limiting on `/user/login` and `/user/register` if deploying publicly.
