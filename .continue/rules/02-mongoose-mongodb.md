---
name: Mongoose 9 & MongoDB Standards
globs:
  - "server/models/**/*.js"
  - "server/controllers/**/*.js"
  - "test/**/*.js"
alwaysApply: false
description: Mongoose 9 schema, query, lifecycle, and MongoDB safety standards
---

# Mongoose 9 & MongoDB Standards

These rules apply whenever creating or modifying Mongoose schemas, models, queries, or database connection code in `server/models/`.

---

## 1. Mongoose 9 Connection & Lifecycle
- `server/models/index.js` manages the shared `mongoose` connection via `connectDB()` and `gracefulShutdown(msg)` using `config.mongoUri` (`config/config.js`).
- **Mongoose 9 API Rules**:
  - Do NOT pass removed legacy options (`useNewUrlParser`, `useUnifiedTopology`, `useCreateIndex`, `useFindAndModify`) to `mongoose.connect()`.
  - Never instantiate separate `mongoose.createConnection()` pools in controllers; always import models from `server/models/` or `server/models/<model>`.
  - When `config.env === 'test'`, `app.js` skips automatic `connectDB()` and `server/models/index.js` skips signal listener registration so unit tests stay isolated.

---

## 2. Schema & Model Definitions (`server/models/*.js`)
- Define schemas with `new mongoose.Schema({ ... }, { timestamps: true })`.
- **Field Hygiene**:
  - Declare explicit `type`, `required`, `trim`, `lowercase` (for emails), `enum`, and `unique` indexes on schema paths.
  - Validate with `await doc.validate()` (avoid deprecated `validateSync()`, which will be removed in Mongoose 10).
- **No Callbacks**:
  - Mongoose 9 **does not accept callbacks** on `Model.find`, `Model.findOne`, `Model.findById`, `doc.save`, `Model.findByIdAndDelete`, or `mongoose.connection.close()`. Always use `async`/`await` or Promises (`.exec()`).
- **Removed Methods**:
  - `Model.remove()` was removed in Mongoose 7+. Always use `Model.findByIdAndDelete(id)` or `Model.deleteOne(...)` / `Model.deleteMany(...)`.
- **Projections**:
  - Always exclude sensitive credential fields (`.select('-hash -salt')`) when querying `User` documents for API responses.

---

## 3. Query Safety & Validation
- **ObjectId Validation**: Validate route `:id` params with `mongoose.isValidObjectId(id)` before querying (`400` on invalid ID, `404` when `null` is returned).
- **NoSQL Injection Prevention**: Never pass raw `req.body` or `req.query` objects directly into `.find(...)`, `.findOne(...)`, or `new Model(req.body)`. Destructure explicit allowlisted fields (`const { title, description, category } = req.body || {};`) and coerce/validate scalar types (`typeof email === 'string'`).
- **Duplicate Key Handling**: Catch MongoDB duplicate key errors (`err.code === 11000`) on unique fields (such as `User.email`) and return `409 Conflict`.
