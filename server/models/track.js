'use strict';

const mongoose = require('mongoose');
const PointSchema = require('./point');

const TrackSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
            index: true,
        },
        name: {
            type: String,
            required: [true, 'Track name is required'],
            trim: true,
            minlength: [1, 'Track name cannot be empty'],
            maxlength: [120, 'Track name cannot exceed 120 characters'],
        },
        locations: {
            type: [PointSchema],
            default: [],
        },
    },
    { timestamps: true }
);

TrackSchema.index({ userId: 1, createdAt: -1 });

/**
 * Retrieve all tracks across all users (newest first).
 * @returns {Promise<Array>}
 */
TrackSchema.statics.getAllTracks = function () {
    return this.find().sort({ createdAt: -1 }).exec();
};

/**
 * Retrieve all tracks belonging to a specific user (newest first).
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {Promise<Array>}
 */
TrackSchema.statics.getTracksByUser = function (userId) {
    return this.find({ userId }).sort({ createdAt: -1 }).exec();
};

/**
 * Retrieve a single track owned by a specific user.
 * @param {string} id
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {Promise<mongoose.Document|null>}
 */
TrackSchema.statics.getTrackByIdForUser = function (id, userId) {
    return this.findOne({ _id: id, userId }).exec();
};

/**
 * Persist a new track document.
 * @param {mongoose.Document} newTrack
 * @returns {Promise<mongoose.Document>}
 */
TrackSchema.statics.addTrack = function (newTrack) {
    return newTrack.save();
};

/**
 * Update a track owned by a specific user with validated fields.
 * @param {string} id
 * @param {string|mongoose.Types.ObjectId} userId
 * @param {Object} updates
 * @returns {Promise<mongoose.Document|null>}
 */
TrackSchema.statics.updateTrackByIdForUser = function (id, userId, updates) {
    return this.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { returnDocument: 'after', runValidators: true }
    ).exec();
};

/**
 * Delete a track by its MongoDB ObjectId.
 * @param {string} id
 * @returns {Promise<mongoose.Document|null>}
 */
TrackSchema.statics.deleteTrackById = function (id) {
    return this.findByIdAndDelete(id).exec();
};

/**
 * Delete a track owned by a specific user.
 * @param {string} id
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {Promise<mongoose.Document|null>}
 */
TrackSchema.statics.deleteTrackByIdForUser = function (id, userId) {
    return this.findOneAndDelete({ _id: id, userId }).exec();
};

module.exports = mongoose.model('Track', TrackSchema);
