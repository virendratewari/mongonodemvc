---
name: Testing & Quality Assurance Guidelines
globs:
  - "test/**/*.js"
  - "package.json"
  - "dev.http"
  - "postman_collection.json"
  - "README.md"
alwaysApply: false
description: Node.js test, verification, and API documentation standards
---

# Testing & Quality Assurance Guidelines

All code generated, refactored, or reviewed in `mongonodemvc` should follow these verification and testing conventions.

---

## 1. Current Project Baseline
- **Test Runner**: `npm test` runs Node.js's built-in test runner (`node --test`), executing `test/app.test.js` with zero external test framework dependencies.
- **Manual API Testing**: `dev.http` (VS Code REST Client) and `postman_collection.json` contain ready-to-run requests for `/user/*` and `/tracks/*`. Keep them and `README.md` aligned when modifying routes or payloads.

---

## 2. Automated Testing Standards
- **Zero-Dependency Default**: Use `node:test` (`describe`, `it`, `mock`, `afterEach`) and `node:assert/strict` unless the user explicitly asks to add another test framework.
- **Test Environment Isolation**: Set `process.env.NODE_ENV = 'test'` and a test `JWT_SECRET` before requiring `app.js` so `app.js` does not attempt to connect to MongoDB or attach process signal handlers.
- **Unit & Integration Scope**:
  - **Models**: Test `User` password hashing (`setPassword`, `validPassword`), JWT signing (`generateJwt` HS256 claims), and `Track` / `Point` schema validation via `await doc.validate()`.
  - **Auth & Middleware**: Test `server/middleware/auth.js` (`auth`) and `config/jwtauth.js` with valid, missing, and invalid Bearer tokens, and `config/passport.js` `'local'` strategy behavior.
  - **Controllers & Express 5 Routes**: Mock Mongoose model methods (`mock.method`) and run real HTTP requests against `http.createServer(app)` on ephemeral port `0` (`127.0.0.1:0`).
  - **Coverage Cases**:
    - Happy path (`200` / `201` responses and expected JSON shapes)
    - Validation / invalid ObjectId / bad input (`400`)
    - Unauthorized (`401`) and duplicate email conflict (`409`)
    - Missing records (`404`) and unexpected errors (`500`)

---

## 3. Verification Checklist Before Finishing Changes
1. **Syntax Check**: Run `node --check <modified-file.js>` on modified JavaScript files.
2. **Test Suite**: Run `npm test` and confirm all tests pass without deprecation warnings.
3. **No Sensitive Leakage**: Confirm `hash`, `salt`, `.env` secrets, and DB credentials are never logged or returned in API payloads.
