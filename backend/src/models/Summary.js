const mongoose = require('mongoose');

const summarySchema = new mongoose.Schema(
    {
        hnId: {
            type: Number,
            required: true,
            unique: true,
            index: true,
        },
        keyPoints: {
            type: [String],
            default: [],
        },
        sentiment: {
            type: String,
            enum: ['positive', 'negative', 'mixed', 'neutral'],
            default: 'neutral',
        },
        summary: {
            type: String,
            required: true,
            trim: true,
        },
        themes: {
            type: [String],
            default: [],
        },
        commentCount: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Summary', summarySchema);
