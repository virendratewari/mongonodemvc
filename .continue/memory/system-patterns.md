# System Patterns & Conventions Memory

This file captures verified architectural patterns established in `mongonodemvc`.

---

## 1. MVC & Auto-Loaded Routing Pattern
- `routers.js` scans `server/routes/*.js` (resolved via `path.join(__dirname, 'server', 'routes')`) on startup and invokes each exported `(app) => { ... }` function.
- Route modules (`server/routes/user.js`, `server/routes/track.js`) stay declarative: bind HTTP paths, attach JWT middleware (`{ auth }` from `server/middleware/auth.js`) where required, and delegate to async controller methods in `server/controllers/`.
- `app.js` configures `cookieParser()`, `cors()`, `morgan('dev')`, `express.urlencoded()`, `express.json()`, `passport.initialize()`, and `express.static('public')`, mounts auto-loaded routes, provides an Express 5 catch-all route `GET /{*splat}`, and finishes with a centralized 4-argument error-handling middleware.

## 2. Models & Mongoose 9 Initialization Pattern
- `server/models/index.js` defines `connectDB()` (`mongoose.connect(config.mongoUri)`), `gracefulShutdown(msg)` (`await mongoose.connection.close()`), process signal handlers (`SIGUSR2`, `SIGINT`, `SIGTERM`), and exports `{ mongoose, connectDB, gracefulShutdown, User, Track }`.
- **User Model (`server/models/user.js`)**:
  - Normalized `email` (`unique: true, required: true, trim: true, lowercase: true`), `name`, `hash`, `salt`, and `{ timestamps: true }`.
  - `UserSchema.methods.setPassword(password)` generates a 16-byte hex salt and hashes with `crypto.pbkdf2Sync(..., 100000, 64, 'sha512')`.
  - `UserSchema.methods.validPassword(password)` compares hashes using `crypto.timingSafeEqual`.
  - `UserSchema.methods.generateJwt()` signs a 7-day `HS256` JWT with `{ _id, email, name }` using `config.jwtSecret`.
- **Track & Point Models (`server/models/track.js`, `server/models/point.js`)**:
  - `Track` stores `userId` (`ObjectId` ref `'User'`, indexed), `name` (`required`), `locations` (`[PointSchema]`), and `{ timestamps: true }`.
  - `PointSchema` embeds `timestamp` and `CoordsSchema` (`latitude`, `longitude`, optional `altitude`, `accuracy`, `heading`, `speed`).
  - Static Promise helpers: `getAllTracks()`, `getTracksByUser(userId)`, `getTrackByIdForUser(id, userId)`, `addTrack(newTrack)`, `updateTrackByIdForUser(id, userId, updates)`, `deleteTrackById(id)`, and `deleteTrackByIdForUser(id, userId)`.

## 3. Authentication & Error Handling Contract
- **Login**: `POST /user/login` invokes `passport.authenticate('local', ...)` (`config/passport.js`) using `usernameField: 'email'`. Returns `200` `{ token }` on success, `400` if credentials are missing, or `401` with `info` (`{ message: 'User not found' }` / `{ message: 'Password is wrong' }`).
- **Protected Routes**: `auth` middleware (`server/middleware/auth.js`, `jwt.verify` with `algorithms: ['HS256']`) validates `Authorization: Bearer <token>`, loads the user (excluding `-hash -salt`), and populates `req.payload` and `req.user` (`config/jwtauth.js` is a legacy `express-jwt` v8 helper).
- **Error Responses**:
  - Global error middleware in `app.js` returns `401` `{ message }` for `UnauthorizedError`, `400` `{ message }` for Mongoose `ValidationError`/`CastError`, and `err.status || 500` `{ message }` otherwise (masking 500 details in production).
  - Controllers must exclude `hash` and `salt` (`.select('-hash -salt')`) when returning user records.

## 4. Environment & Test Mode Behavior
- `config/config.js` loads root `.env` via `dotenv` (`{ quiet: true }`) and exports `{ env, port, mongoUri, jwtSecret, corsOrigin }`.
- In `production`, missing `JWT_SECRET` or `MONGODB_URI`/`MONGOLAB_URI` throws at startup.
- When `config.env === 'test'`, `app.js` skips `connectDB()` and `morgan` logging so unit/HTTP tests run without an active MongoDB daemon.
