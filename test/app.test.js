'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';

const { describe, it, mock, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const app = require('../app');
const User = require('../server/models/user');
const Track = require('../server/models/track');
const userController = require('../server/controllers/users');
const tracksController = require('../server/controllers/tracks');
const { auth } = require('../server/middleware/auth');
const { auth: legacyJwtAuth } = require('../config/jwtauth');

function startTestServer() {
    return new Promise((resolve) => {
        const server = http.createServer(app);
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
        });
    });
}

function stopTestServer(server) {
    return new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
    });
}

function createMockRes() {
    return {
        statusCode: 200,
        body: undefined,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
    };
}

function mockUserFindById(userDoc) {
    return mock.method(User, 'findById', () => ({
        select(projection) {
            assert.equal(projection, '-hash -salt');
            return {
                exec: async () => userDoc,
            };
        },
    }));
}

describe('User model', () => {
    it('hashes password with per-user salt, verifies passwords, and strips secrets in toJSON', () => {
        const u = new User({ name: 'Alice', email: 'Alice@Example.com' });
        assert.equal(u.email, 'alice@example.com');

        u.setPassword('S3cretPass!');
        assert.ok(u.salt);
        assert.ok(u.hash);
        assert.notEqual(u.hash, 'S3cretPass!');
        assert.equal(u.validPassword('S3cretPass!'), true);
        assert.equal(u.validPassword('WrongPass'), false);
        assert.equal(u.validPassword(undefined), false);

        const serialized = u.toJSON();
        assert.equal(serialized.hash, undefined);
        assert.equal(serialized.salt, undefined);
        assert.equal(serialized.email, 'alice@example.com');
    });

    it('rejects empty password in setPassword and invalid email format', async () => {
        const u = new User({ name: 'Alice', email: 'not-an-email' });
        assert.throws(() => u.setPassword(''), TypeError);
        await assert.rejects(u.validate(), (err) => {
            assert.ok(err.errors.email);
            return true;
        });
    });

    it('generates a verifiable HS256 JWT with expected claims', () => {
        const u = new User({ name: 'Alice', email: 'alice@example.com' });
        const token = u.generateJwt();
        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256'],
        });
        assert.equal(decoded._id, String(u._id));
        assert.equal(decoded.email, 'alice@example.com');
        assert.equal(decoded.name, 'Alice');
        assert.ok(decoded.exp > decoded.iat);
    });
});

describe('Track and Point model validation', () => {
    it('validates required userId, name, and embedded GPS Point coordinates', async () => {
        const userId = new mongoose.Types.ObjectId();

        const missingName = new Track({ userId, name: '   ' });
        await assert.rejects(missingName.validate(), (err) => {
            assert.ok(err.errors.name);
            return true;
        });

        const badCoords = new Track({
            userId,
            name: 'Morning Run',
            locations: [
                {
                    timestamp: 1700000000000,
                    coords: { latitude: 120, longitude: 77.5 },
                },
            ],
        });
        await assert.rejects(badCoords.validate(), (err) => {
            assert.ok(err.errors['locations.0.coords.latitude']);
            return true;
        });

        const valid = new Track({
            userId,
            name: 'Morning Run',
            locations: [
                {
                    timestamp: 1700000000000,
                    coords: {
                        latitude: 37.7749,
                        longitude: -122.4194,
                        altitude: 15,
                        accuracy: 5,
                        heading: 90,
                        speed: 2.5,
                    },
                },
            ],
        });
        await valid.validate();
        assert.equal(valid.locations.length, 1);
        assert.equal(valid.locations[0].coords.latitude, 37.7749);
    });
});

describe('Auth middleware (server/middleware/auth.js)', () => {
    afterEach(() => {
        mock.restoreAll();
    });

    it('populates req.payload and req.user for a valid Bearer token', async () => {
        const u = new User({ name: 'Bob', email: 'bob@example.com' });
        const token = u.generateJwt();
        mockUserFindById({ _id: u._id, name: u.name, email: u.email });

        const req = { headers: { authorization: `Bearer ${token}` } };
        const res = createMockRes();
        let nextCalled = false;

        await auth(req, res, (err) => {
            if (err) throw err;
            nextCalled = true;
        });

        assert.equal(nextCalled, true);
        assert.equal(req.payload.email, 'bob@example.com');
        assert.equal(req.payload._id, String(u._id));
        assert.equal(req.user.email, 'bob@example.com');
    });

    it('returns 401 when Authorization header is missing or malformed', async () => {
        const req = { headers: {} };
        const res = createMockRes();
        await auth(req, res, () => {
            throw new Error('next should not be called');
        });
        assert.equal(res.statusCode, 401);
        assert.match(res.body.message, /required/i);

        const badSchemeReq = { headers: { authorization: 'Basic abc123' } };
        const badSchemeRes = createMockRes();
        await auth(badSchemeReq, badSchemeRes, () => {
            throw new Error('next should not be called');
        });
        assert.equal(badSchemeRes.statusCode, 401);
    });

    it('returns 401 when token is invalid or user no longer exists', async () => {
        const badTokenReq = { headers: { authorization: 'Bearer invalid.jwt.token' } };
        const badTokenRes = createMockRes();
        await auth(badTokenReq, badTokenRes, () => {
            throw new Error('next should not be called');
        });
        assert.equal(badTokenRes.statusCode, 401);

        const u = new User({ name: 'Ghost', email: 'ghost@example.com' });
        const token = u.generateJwt();
        mockUserFindById(null);

        const missingUserReq = { headers: { authorization: `Bearer ${token}` } };
        const missingUserRes = createMockRes();
        await auth(missingUserReq, missingUserRes, () => {
            throw new Error('next should not be called');
        });
        assert.equal(missingUserRes.statusCode, 401);
        assert.match(missingUserRes.body.message, /no longer exists/i);
    });
});

describe('Legacy JWT middleware (config/jwtauth.js)', () => {
    it('attaches req.payload for a valid HS256 Bearer token and forwards UnauthorizedError otherwise', async () => {
        const u = new User({ name: 'Eve', email: 'eve@example.com' });
        const token = u.generateJwt();

        const validReq = { headers: { authorization: `Bearer ${token}` } };
        const validRes = createMockRes();
        await new Promise((resolve, reject) => {
            legacyJwtAuth(validReq, validRes, (err) => (err ? reject(err) : resolve()));
        });
        assert.equal(validReq.payload.email, 'eve@example.com');
        assert.equal(validReq.payload._id, String(u._id));

        const missingReq = { headers: {} };
        const missingErr = await new Promise((resolve) => {
            legacyJwtAuth(missingReq, createMockRes(), (err) => resolve(err));
        });
        assert.equal(missingErr.name, 'UnauthorizedError');

        const badReq = { headers: { authorization: 'Bearer invalid.jwt.token' } };
        const badErr = await new Promise((resolve) => {
            legacyJwtAuth(badReq, createMockRes(), (err) => resolve(err));
        });
        assert.equal(badErr.name, 'UnauthorizedError');
    });
});

describe('Controllers (unit)', () => {
    afterEach(() => {
        mock.restoreAll();
    });

    it('users.register validates required fields and password length', async () => {
        const req = { body: { email: 'a@b.com' } };
        const res = createMockRes();
        await userController.register(req, res, (err) => {
            throw err;
        });
        assert.equal(res.statusCode, 400);
        assert.match(res.body.message, /required/i);

        const shortPwReq = {
            body: { name: 'Jane', email: 'jane@example.com', password: '123' },
        };
        const shortPwRes = createMockRes();
        await userController.register(shortPwReq, shortPwRes, (err) => {
            throw err;
        });
        assert.equal(shortPwRes.statusCode, 400);
        assert.match(shortPwRes.body.message, /6 characters/i);
    });

    it('users.register returns 201 with token and user (without hash/salt) on valid registration', async () => {
        mock.method(User.prototype, 'save', async function () {
            return this;
        });

        const req = {
            body: { name: 'Jane', email: 'jane@example.com', password: 'Password123!' },
        };
        const res = createMockRes();
        await userController.register(req, res, (err) => {
            throw err;
        });

        assert.equal(res.statusCode, 201);
        assert.ok(res.body.token);
        assert.equal(res.body.user.email, 'jane@example.com');
        assert.equal(res.body.user.hash, undefined);
        assert.equal(res.body.user.salt, undefined);
    });

    it('users.register returns 409 on duplicate email', async () => {
        mock.method(User.prototype, 'save', async function () {
            const dup = new Error('duplicate');
            dup.code = 11000;
            throw dup;
        });

        const req = {
            body: { name: 'Jane', email: 'jane@example.com', password: 'Password123!' },
        };
        const res = createMockRes();
        await userController.register(req, res, (err) => {
            throw err;
        });

        assert.equal(res.statusCode, 409);
    });

    it('tracks.create returns 400 on missing name or invalid locations and 201 on valid track', async () => {
        const userId = new mongoose.Types.ObjectId();

        const badReq = { user: { _id: userId }, body: { name: '  ' } };
        const badRes = createMockRes();
        await tracksController.create(badReq, badRes, (err) => {
            throw err;
        });
        assert.equal(badRes.statusCode, 400);

        const badLocReq = {
            user: { _id: userId },
            body: { name: 'Trail', locations: 'not-an-array' },
        };
        const badLocRes = createMockRes();
        await tracksController.create(badLocReq, badLocRes, (err) => {
            throw err;
        });
        assert.equal(badLocRes.statusCode, 400);

        mock.method(Track, 'addTrack', async (doc) => doc);
        const req = {
            user: { _id: userId },
            body: {
                name: 'Bay Trail',
                locations: [
                    {
                        timestamp: 1700000000000,
                        coords: { latitude: 37.77, longitude: -122.41 },
                    },
                ],
            },
        };
        const res = createMockRes();
        await tracksController.create(req, res, (err) => {
            throw err;
        });

        assert.equal(res.statusCode, 201);
        assert.equal(res.body.success, true);
        assert.equal(res.body.track.name, 'Bay Trail');
        assert.equal(String(res.body.track.userId), String(userId));
        assert.equal(res.body.track.locations.length, 1);
    });

    it('tracks.delete returns 400 on invalid ObjectId and 404 when track is missing/unowned', async () => {
        const userId = new mongoose.Types.ObjectId();

        const badReq = { user: { _id: userId }, params: { id: 'not-an-id' } };
        const badRes = createMockRes();
        await tracksController.delete(badReq, badRes, (err) => {
            throw err;
        });
        assert.equal(badRes.statusCode, 400);

        mock.method(Track, 'deleteTrackByIdForUser', async () => null);
        const missingReq = {
            user: { _id: userId },
            params: { id: '507f1f77bcf86cd799439011' },
        };
        const missingRes = createMockRes();
        await tracksController.delete(missingReq, missingRes, (err) => {
            throw err;
        });
        assert.equal(missingRes.statusCode, 404);
    });
});

describe('Express 5 HTTP endpoints', () => {
    afterEach(() => {
        mock.restoreAll();
    });

    it('GET / returns welcome JSON via /{*splat} catch-all', async () => {
        const { server, baseUrl } = await startTestServer();
        try {
            const response = await fetch(`${baseUrl}/`);
            const data = await response.json();
            assert.equal(response.status, 200);
            assert.deepEqual(data, { message: 'Welcome to Node API' });
        } finally {
            await stopTestServer(server);
        }
    });

    it('GET /user/profile requires auth and returns 200 without hash/salt with token', async () => {
        const u = new User({ name: 'Carol', email: 'carol@example.com' });
        const token = u.generateJwt();
        mockUserFindById({ _id: String(u._id), name: u.name, email: u.email });

        const { server, baseUrl } = await startTestServer();
        try {
            const unauth = await fetch(`${baseUrl}/user/profile`);
            const unauthBody = await unauth.json();
            assert.equal(unauth.status, 401);
            assert.ok(unauthBody.message);

            const authRes = await fetch(`${baseUrl}/user/profile`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const profile = await authRes.json();
            assert.equal(authRes.status, 200);
            assert.equal(profile.email, 'carol@example.com');
            assert.equal(profile.hash, undefined);
            assert.equal(profile.salt, undefined);
        } finally {
            await stopTestServer(server);
        }
    });

    it('POST /user/login validates credentials via Passport local strategy and returns HS256 JWT', async () => {
        const u = new User({ name: 'Frank', email: 'frank@example.com' });
        u.setPassword('ValidPass123!');

        const findOneMock = mock.method(User, 'findOne', (query) => ({
            exec: async () => (query && query.email === 'frank@example.com' ? u : null),
        }));

        const { server, baseUrl } = await startTestServer();
        try {
            const missingRes = await fetch(`${baseUrl}/user/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'frank@example.com' }),
            });
            const missingData = await missingRes.json();
            assert.equal(missingRes.status, 400);
            assert.match(missingData.message, /required/i);

            const unknownRes = await fetch(`${baseUrl}/user/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: 'unknown@example.com',
                    password: 'ValidPass123!',
                }),
            });
            const unknownData = await unknownRes.json();
            assert.equal(unknownRes.status, 401);
            assert.equal(unknownData.message, 'User not found');

            const wrongPwRes = await fetch(`${baseUrl}/user/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: 'frank@example.com',
                    password: 'WrongPassword!',
                }),
            });
            const wrongPwData = await wrongPwRes.json();
            assert.equal(wrongPwRes.status, 401);
            assert.equal(wrongPwData.message, 'Password is wrong');

            const okRes = await fetch(`${baseUrl}/user/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: '  FRANK@Example.com ',
                    password: 'ValidPass123!',
                }),
            });
            const okData = await okRes.json();
            assert.equal(okRes.status, 200);
            assert.ok(okData.token);

            const decoded = jwt.verify(okData.token, process.env.JWT_SECRET, {
                algorithms: ['HS256'],
            });
            assert.equal(decoded._id, String(u._id));
            assert.equal(decoded.email, 'frank@example.com');
            assert.equal(findOneMock.mock.callCount(), 3);
        } finally {
            await stopTestServer(server);
        }
    });

    it('All /tracks routes reject unauthenticated requests with 401', async () => {
        const { server, baseUrl } = await startTestServer();
        try {
            const id = '507f1f77bcf86cd799439011';
            const responses = await Promise.all([
                fetch(`${baseUrl}/tracks`),
                fetch(`${baseUrl}/tracks`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: 'Test Track' }),
                }),
                fetch(`${baseUrl}/tracks/${id}`),
                fetch(`${baseUrl}/tracks/${id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: 'Renamed' }),
                }),
                fetch(`${baseUrl}/tracks/${id}`, { method: 'DELETE' }),
            ]);

            for (const res of responses) {
                assert.equal(res.status, 401);
            }
        } finally {
            await stopTestServer(server);
        }
    });

    it('Authenticated /tracks CRUD endpoints return expected JSON responses', async () => {
        const u = new User({ name: 'Dave', email: 'dave@example.com' });
        const token = u.generateJwt();
        const trackId = new mongoose.Types.ObjectId();

        mockUserFindById({ _id: u._id, name: u.name, email: u.email });
        mock.method(Track, 'getTracksByUser', async () => [
            { _id: trackId, userId: u._id, name: 'Coastal Hike', locations: [] },
        ]);
        mock.method(Track, 'getTrackByIdForUser', async () => ({
            _id: trackId,
            userId: u._id,
            name: 'Coastal Hike',
            locations: [],
        }));
        mock.method(Track, 'addTrack', async (doc) => doc);
        mock.method(Track, 'updateTrackByIdForUser', async (_id, _uid, updates) => ({
            _id: trackId,
            userId: u._id,
            name: updates.name,
            locations: [],
        }));
        mock.method(Track, 'deleteTrackByIdForUser', async () => ({ _id: trackId }));

        const { server, baseUrl } = await startTestServer();
        try {
            const listRes = await fetch(`${baseUrl}/tracks`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const listData = await listRes.json();
            assert.equal(listRes.status, 200);
            assert.equal(listData.success, true);
            assert.equal(listData.tracks.length, 1);
            assert.equal(listData.tracks[0].name, 'Coastal Hike');

            const createRes = await fetch(`${baseUrl}/tracks`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: 'City Walk' }),
            });
            const createData = await createRes.json();
            assert.equal(createRes.status, 201);
            assert.equal(createData.success, true);
            assert.equal(createData.track.name, 'City Walk');

            const showRes = await fetch(`${baseUrl}/tracks/${trackId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const showData = await showRes.json();
            assert.equal(showRes.status, 200);
            assert.equal(showData.track.name, 'Coastal Hike');

            const patchRes = await fetch(`${baseUrl}/tracks/${trackId}`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: 'Sunset Hike' }),
            });
            const patchData = await patchRes.json();
            assert.equal(patchRes.status, 200);
            assert.equal(patchData.track.name, 'Sunset Hike');

            const delRes = await fetch(`${baseUrl}/tracks/${trackId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            const delData = await delRes.json();
            assert.equal(delRes.status, 200);
            assert.equal(delData.success, true);
        } finally {
            await stopTestServer(server);
        }
    });
});
