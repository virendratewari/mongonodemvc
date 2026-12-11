# mongonodemvc

Node.js, Express 5, and Mongoose 9 MVC REST API featuring Passport local authentication, HS256 JWT authorization middleware, and user-scoped GPS Track CRUD endpoints.

## Tech Stack
- **Runtime**: Node.js `>= 20.0.0` (CommonJS)
- **Framework**: Express `^5.3.0` (built-in `express.json()` and `express.urlencoded()`)
- **Database / ODM**: MongoDB with Mongoose `^9.13.1`
- **Authentication**: `passport` (`^0.7.0`), `passport-local` (`^1.0.0`), `jsonwebtoken` (`^9.0.3`), `express-jwt` (`^8.5.1`), Node `crypto` (PBKDF2-SHA512 + `timingSafeEqual`)
- **Config & Tooling**: `dotenv`, `debug`, `morgan`, `cors`, `cookie-parser`, `nodemon`, `node:test`

## Project Structure
```text
mongonodemvc/
├── app.js                    # Express 5 app, middleware, connectDB, /{*splat} & JSON error handler
├── routers.js                # Auto-loads *.js route modules from server/routes/
├── bin/.www                  # HTTP server entrypoint
├── config/
│   ├── config.js             # Loads .env via dotenv and exports runtime config
│   ├── jwtauth.js            # Legacy express-jwt helper
│   └── passport.js           # Passport 'local' strategy (email/password)
├── server/
│   ├── controllers/
│   │   ├── tracks.js         # User-scoped Track index, show, create, update, delete handlers
│   │   └── users.js          # User register, login, profile handlers
│   ├── middleware/
│   │   └── auth.js           # JWT Bearer verification & user loader (req.payload, req.user)
│   ├── models/
│   │   ├── index.js          # Mongoose connection, shutdown handlers, model exports
│   │   ├── point.js          # Embedded GPS Point & Coords subdocument schema
│   │   ├── track.js          # Track schema & user-scoped Mongoose query helpers
│   │   └── user.js           # User schema, PBKDF2 hashing, JWT signing, secret stripping
│   └── routes/
│       ├── track.js          # Protected /tracks routes
│       └── user.js           # /user routes (auth applied to /user/profile)
├── test/
│   └── app.test.js           # Unit & Express HTTP tests (node --test)
├── dev.http                  # VS Code REST Client requests for local testing
├── .continue/                # Continue.dev config, rules, prompts, docs, memory
├── .env.example              # Application environment template
└── postman_collection.json   # Sample Postman requests
```

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   | Variable | Default (dev) | Description |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `development` | Runtime environment (`development`, `production`, `test`) |
   | `PORT` | `3000` | HTTP server port |
   | `MONGODB_URI` | `mongodb://127.0.0.1:27017/bucketlist` | MongoDB connection string (falls back to `MONGOLAB_URI`; required in `production`) |
   | `JWT_SECRET` | `Welcome2019` | HS256 JWT signing secret (required in `production`) |
   | `CORS_ORIGIN` | `*` | Allowed CORS origin |

3. **Run the server**
   ```bash
   npm start         # Standard start (node ./bin/.www)
   npm run start:dev # Development auto-reload (nodemon ./bin/.www)
   ```

4. **Run tests**
   ```bash
   npm test          # Runs node --test (test/app.test.js)
   ```

## API Endpoints

| Method | Path | Auth | Request Body / Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/user/register` | Public | `{ name, email, password }` | Register a new user (`201` with `{ token, user }`, `409` on duplicate email) |
| `POST` | `/user/login` | Public | `{ email, password }` | Authenticate with email/password (`200` with `{ token }`, `401` on invalid credentials) |
| `GET` | `/user/profile` | `Bearer <jwt>` | — | Return authenticated user profile (`hash`/`salt` excluded) |
| `GET` | `/tracks` | `Bearer <jwt>` | — | List tracks belonging to the authenticated user |
| `POST` | `/tracks` | `Bearer <jwt>` | `{ name, locations? }` | Create a track (`locations`: array of `{ timestamp, coords: { latitude, longitude, ... } }`, `201`) |
| `GET` | `/tracks/:id` | `Bearer <jwt>` | `:id` (MongoDB ObjectId) | Get a single track owned by the authenticated user (`200`, `400`, `404`) |
| `PUT` / `PATCH` | `/tracks/:id` | `Bearer <jwt>` | `{ name?, locations? }` | Update a track owned by the authenticated user (`200`, `400`, `404`) |
| `DELETE` | `/tracks/:id` | `Bearer <jwt>` | `:id` (MongoDB ObjectId) | Delete a track owned by the authenticated user (`200`, `400`, `404`) |
| `GET` | `/*` | Public | — | Catch-all welcome JSON (`{ message: "Welcome to Node API" }`) |

Ready-to-run REST Client requests are included in [dev.http](./dev.http), and a sample Postman collection is included in [postman_collection.json](./postman_collection.json).
# mongonodemvc
# react-native-gps-tracker
