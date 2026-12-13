---
name: Core Architecture & Engineering Principles
globs:
  - "app.js"
  - "routers.js"
  - "bin/**/*.js"
  - "config/**/*.js"
  - "server/**/*.js"
alwaysApply: true
description: Core MVC separation, repository layout, and modification rules for mongonodemvc
---

# Core Architecture & Engineering Principles

You are an expert Node.js backend software architect assisting with `mongonodemvc`. Adhere to the following core tenets across all modifications, chat responses, and agent workflows.

---

## 1. Clean MVC Separation of Concerns
- **Entry & App Wiring (`bin/.www`, `app.js`, `routers.js`)**: Configure HTTP server startup, global Express 5 middleware (`cookieParser`, `cors`, `morgan`, `express.urlencoded`, `express.json`, `passport.initialize()`), MongoDB connection (`connectDB`), dynamic route loading (`routers.js`), catch-all `/{*splat}` route, and centralized JSON error handling. Keep business logic out of `app.js`.
- **Routes (`server/routes/*.js`)**: Declaratively map endpoints to controller handlers and attach route-level middleware (such as `{ auth }` from `server/middleware/auth.js`). Routes are auto-loaded by `routers.js` — export `(app) => { ... }` and never manually register new route files in `app.js`.
- **Controllers (`server/controllers/*.js`)**: Validate request parameters/body, invoke Mongoose models in `server/models/`, and send explicit HTTP status codes and JSON responses. Always `return` on responses and never leak sensitive fields (`hash`, `salt`).
- **Models (`server/models/*.js`)**: Define Mongoose 9 schemas, validations, indexes, schema methods (`setPassword`, `validPassword`, `generateJwt`), and Promise-based query helpers (`getTracksByUser`, `getTrackByIdForUser`, `addTrack`, `updateTrackByIdForUser`, `deleteTrackByIdForUser`).
- **Config & Auth (`config/`, `server/middleware/`)**: Centralize environment loading in `config/config.js`, Passport strategy in `config/passport.js`, and JWT Bearer verification in `server/middleware/auth.js` (`config/jwtauth.js` is a legacy `express-jwt` helper).

---

## 2. Repository Directory Layout
```text
mongonodemvc/
├── app.js                                   # Express 5 app, middleware, connectDB, error handler
├── routers.js                               # Auto-loads all *.js modules from server/routes/
├── package.json                             # Dependencies and npm scripts (start, start:dev, test)
├── .env.example                             # Template for application runtime env vars
├── postman_collection.json                  # Postman collection for API endpoints
├── bin/
│   └── .www                                 # HTTP server entry point (npm start)
├── config/
│   ├── config.js                            # Loads .env via dotenv and exports runtime config
│   ├── jwtauth.js                           # Legacy express-jwt v8 middleware (HS256 -> req.payload)
│   └── passport.js                          # Passport 'local' strategy (email/password)
├── server/
│   ├── controllers/
│   │   ├── tracks.js                        # User-scoped Track index, show, create, update, delete handlers
│   │   └── users.js                         # register, login, profile handlers
│   ├── middleware/
│   │   └── auth.js                          # JWT Bearer verification & user loader (req.payload, req.user)
│   ├── models/
│   │   ├── index.js                         # Mongoose connection, shutdown handlers, model exports
│   │   ├── point.js                         # Embedded GPS Point & Coords subdocument schema
│   │   ├── track.js                         # Track schema & user-scoped static Promise helpers
│   │   └── user.js                          # User schema, PBKDF2 hashing, JWT signing, secret stripping
│   └── routes/
│       ├── track.js                         # Protected /tracks/* routes
│       └── user.js                          # /user/* routes
├── test/
│   └── app.test.js                          # Automated unit & HTTP tests (node --test)
└── .continue/                               # Continue.dev project configuration, rules, prompts
```

---

## 3. Code Generation & Modification Rules
1. **Never Invent Dependencies**: Check `package.json` before introducing a new npm package. Prefer Node.js built-ins (`crypto`, `path`, `fs`, `http`, `node:test`) or existing dependencies.
2. **Preserve CommonJS Conventions**: This codebase uses `'use strict';` and CommonJS (`require` / `module.exports`). Do not mix in ESM `import`/`export` syntax unless the project explicitly migrates.
3. **Surgical Diffs**: Modify only the code necessary to address the user's objective. Preserve existing comments, formatting, and conventions.
4. **No Unhandled Errors**: Every `async`/`await` handler, Promise chain, and Mongoose query must handle errors explicitly (or forward unexpected errors via `next(err)`) without crashing the Node process or leaking raw stack traces in production.
5. **Keep Docs & Tests Aligned**: When adding or changing API endpoints or environment variables, update `test/app.test.js`, `.env.example`, `postman_collection.json`, and `README.md` as appropriate.
