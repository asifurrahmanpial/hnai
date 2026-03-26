const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
    {
        hnId: {
            type: Number,
            required: true,
            unique: true,
            index: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        url: {
            type: String,
            default: '',
            trim: true,
        },
        points: {
            type: Number,
            default: 0,
        },
        author: {
            type: String,
            default: 'unknown',
            trim: true,
        },
        time: {
            type: Number,
            default: 0,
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

bookmarkSchema.index({ title: 'text', author: 'text' });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
