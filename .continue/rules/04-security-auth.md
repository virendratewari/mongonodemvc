---
name: Security & Authentication Standards
globs:
  - "app.js"
  - "config/**/*.js"
  - "server/middleware/**/*.js"
  - "server/models/user.js"
  - "server/controllers/**/*.js"
  - "server/routes/**/*.js"
  - ".env.example"
  - ".continue/.env.example"
alwaysApply: false
description: Secrets, password, JWT, authorization, CORS, and OWASP safeguards
---

# Security & Authentication Standards

These security rules apply to all Node.js, Express 5, Mongoose 9, Passport, and JWT code in `mongonodemvc`.

---

## 1. Secrets & Configuration Hygiene
- **Never hardcode real secrets**, API keys, MongoDB passwords, or production JWT signing keys in source files.
- Load runtime configuration from root `.env` via `config/config.js` (`dotenv`).
- **Production Fail-Fast**: `config/config.js` requires `JWT_SECRET` and `MONGODB_URI` (or `MONGOLAB_URI`) when `NODE_ENV === 'production'`. Never add silent weak production defaults.
- Ensure `.env`, `.env.*` (except `.env.example`), and `.continue/.env` remain ignored in `.gitignore`.

---

## 2. Authentication & Password Handling
- **Password Storage (`server/models/user.js`)**:
  - Never store plaintext passwords or return `hash` and `salt` in API responses (always use `.select('-hash -salt')`).
  - `UserSchema.methods.setPassword` generates a 16-byte random salt (`crypto.randomBytes(16)`) and hashes with `crypto.pbkdf2Sync(..., 100000, 64, 'sha512')`.
  - `UserSchema.methods.validPassword` uses `crypto.timingSafeEqual` for constant-time digest comparison and rejects non-string or missing values safely.
- **Passport Local Strategy (`config/passport.js`)**:
  - Uses `'local'` with `usernameField: 'email'` and `async` Mongoose `User.findOne({ email })` (trimmed/lowercased).
  - Never leak internal error stacks on `401` or `500` responses.
- **JWT Signing & Verification (`jsonwebtoken` + `server/middleware/auth.js`)**:
  - `UserSchema.methods.generateJwt()` signs 7-day `HS256` tokens using `config.jwtSecret`.
  - `server/middleware/auth.js` verifies Bearer tokens via `jwt.verify(..., { algorithms: ['HS256'] })` (explicit algorithm pinning prevents algorithm-confusion attacks), loads `User.findById(decoded._id).select('-hash -salt')`, and sets `req.payload` and `req.user` (`config/jwtauth.js` is a legacy `express-jwt` v8 helper).
  - Protect private endpoints with `auth` middleware and verify `req.user._id` / `req.payload._id` inside handlers.

---

## 3. Express 5 & Mongoose OWASP Defensive Programming
1. **NoSQL Injection Prevention**: Destructure explicit scalar fields from `req.body` and never pass raw `req.body` or `req.query` objects into Mongoose query filters (`find`, `findOne`, `findByIdAndDelete`).
2. **ObjectId Validation**: Check `mongoose.isValidObjectId(id)` before querying by ID.
3. **CORS Configuration (`app.js`)**: `cors({ origin: config.corsOrigin })` defaults to `*` for local development; configure `CORS_ORIGIN` explicitly in production.
4. **Error Handling (`app.js`)**: Return clean JSON errors (`{ message }`) in the centralized error handler and suppress raw 500 error details when `config.env === 'production'`.
