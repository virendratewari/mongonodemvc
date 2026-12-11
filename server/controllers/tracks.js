'use strict';

const mongoose = require('mongoose');
const Track = require('../models/track');

const OPTIONAL_COORD_KEYS = ['altitude', 'accuracy', 'heading', 'speed'];

/**
 * Resolve the authenticated user ID from req.user or req.payload.
 * @param {import('express').Request} req
 * @returns {string|mongoose.Types.ObjectId|null}
 */
function getAuthenticatedUserId(req) {
    const userId =
        (req.user && req.user._id) || (req.payload && req.payload._id) || null;
    if (!userId || !mongoose.isValidObjectId(userId)) {
        return null;
    }
    return userId;
}

/**
 * Validate and extract allowlisted GPS point fields to prevent injection.
 * @param {unknown} locations
 * @returns {{ value?: Array, error?: string }}
 */
function sanitizeLocations(locations) {
    if (!Array.isArray(locations)) {
        return { error: 'Locations must be an array of GPS points.' };
    }

    const sanitized = [];
    for (let i = 0; i < locations.length; i += 1) {
        const point = locations[i];
        if (!point || typeof point !== 'object' || Array.isArray(point)) {
            return { error: `Location at index ${i} must be an object.` };
        }
        if (
            !point.coords ||
            typeof point.coords !== 'object' ||
            Array.isArray(point.coords)
        ) {
            return {
                error: `Location at index ${i} must include a coords object.`,
            };
        }

        const coords = {
            latitude: point.coords.latitude,
            longitude: point.coords.longitude,
        };
        for (const key of OPTIONAL_COORD_KEYS) {
            if (point.coords[key] !== undefined) {
                coords[key] = point.coords[key];
            }
        }

        sanitized.push({
            timestamp: point.timestamp,
            coords,
        });
    }

    return { value: sanitized };
}

module.exports = {
    async index(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required.',
                });
            }

            const tracks = await Track.getTracksByUser(userId);
            return res.status(200).json({ success: true, tracks });
        } catch (err) {
            return next(err);
        }
    },

    async show(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required.',
                });
            }

            const { id } = req.params;
            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid track id.',
                });
            }

            const track = await Track.getTrackByIdForUser(id, userId);
            if (!track) {
                return res.status(404).json({
                    success: false,
                    message: 'Track not found.',
                });
            }

            return res.status(200).json({ success: true, track });
        } catch (err) {
            return next(err);
        }
    },

    async create(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required.',
                });
            }

            const { name, locations } = req.body || {};
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Track name is required.',
                });
            }

            let sanitizedLocations = [];
            if (locations !== undefined) {
                const result = sanitizeLocations(locations);
                if (result.error) {
                    return res.status(400).json({
                        success: false,
                        message: result.error,
                    });
                }
                sanitizedLocations = result.value;
            }

            const newTrack = new Track({
                userId,
                name: name.trim(),
                locations: sanitizedLocations,
            });
            const track = await Track.addTrack(newTrack);

            return res.status(201).json({
                success: true,
                message: 'Track created successfully.',
                track,
            });
        } catch (err) {
            if (err && err.name === 'ValidationError') {
                return res.status(400).json({
                    success: false,
                    message: err.message,
                });
            }
            return next(err);
        }
    },

    async update(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required.',
                });
            }

            const { id } = req.params;
            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid track id.',
                });
            }

            const { name, locations } = req.body || {};
            const updates = {};

            if (name !== undefined) {
                if (typeof name !== 'string' || !name.trim()) {
                    return res.status(400).json({
                        success: false,
                        message: 'Track name must be a non-empty string.',
                    });
                }
                updates.name = name.trim();
            }

            if (locations !== undefined) {
                const result = sanitizeLocations(locations);
                if (result.error) {
                    return res.status(400).json({
                        success: false,
                        message: result.error,
                    });
                }
                updates.locations = result.value;
            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Provide name or locations to update.',
                });
            }

            const track = await Track.updateTrackByIdForUser(id, userId, updates);
            if (!track) {
                return res.status(404).json({
                    success: false,
                    message: 'Track not found.',
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Track updated successfully.',
                track,
            });
        } catch (err) {
            if (err && err.name === 'ValidationError') {
                return res.status(400).json({
                    success: false,
                    message: err.message,
                });
            }
            return next(err);
        }
    },

    async delete(req, res, next) {
        try {
            const userId = getAuthenticatedUserId(req);
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required.',
                });
            }

            const { id } = req.params;
            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid track id.',
                });
            }

            const deleted = await Track.deleteTrackByIdForUser(id, userId);
            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Track not found.',
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Track deleted successfully.',
            });
        } catch (err) {
            return next(err);
        }
    },
};
