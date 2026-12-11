'use strict';

const mongoose = require('mongoose');

const finiteNumberValidator = {
    validator: Number.isFinite,
    message: '{PATH} must be a finite number',
};

const CoordsSchema = new mongoose.Schema(
    {
        latitude: {
            type: Number,
            required: [true, 'Latitude is required'],
            min: [-90, 'Latitude must be >= -90'],
            max: [90, 'Latitude must be <= 90'],
            validate: finiteNumberValidator,
        },
        longitude: {
            type: Number,
            required: [true, 'Longitude is required'],
            min: [-180, 'Longitude must be >= -180'],
            max: [180, 'Longitude must be <= 180'],
            validate: finiteNumberValidator,
        },
        altitude: {
            type: Number,
            validate: {
                validator: (val) => val === undefined || val === null || Number.isFinite(val),
                message: 'Altitude must be a finite number',
            },
        },
        accuracy: {
            type: Number,
            min: [0, 'Accuracy must be >= 0'],
            validate: {
                validator: (val) => val === undefined || val === null || Number.isFinite(val),
                message: 'Accuracy must be a finite number',
            },
        },
        heading: {
            type: Number,
            min: [0, 'Heading must be >= 0'],
            max: [360, 'Heading must be <= 360'],
            validate: {
                validator: (val) => val === undefined || val === null || Number.isFinite(val),
                message: 'Heading must be a finite number',
            },
        },
        speed: {
            type: Number,
            min: [0, 'Speed must be >= 0'],
            validate: {
                validator: (val) => val === undefined || val === null || Number.isFinite(val),
                message: 'Speed must be a finite number',
            },
        },
    },
    { _id: false }
);

const PointSchema = new mongoose.Schema(
    {
        timestamp: {
            type: Number,
            required: [true, 'Timestamp is required'],
            min: [0, 'Timestamp must be >= 0'],
            validate: finiteNumberValidator,
        },
        coords: {
            type: CoordsSchema,
            required: [true, 'Coordinates are required'],
        },
    },
    { _id: false }
);

module.exports = PointSchema;
