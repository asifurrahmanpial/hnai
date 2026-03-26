const express = require('express');
const Bookmark = require('../models/Bookmark');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const search = (req.query.search || '').trim();

        let bookmarks;
        if (search) {
            bookmarks = await Bookmark.find(
                { $text: { $search: search } },
                { score: { $meta: 'textScore' } }
            ).sort({ score: { $meta: 'textScore' }, createdAt: -1 });
        } else {
            bookmarks = await Bookmark.find().sort({ createdAt: -1 });
        }

        res.json(bookmarks);
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch bookmarks.',
            error: error.message,
        });
    }
});

router.get('/:hnId/exists', async (req, res) => {
    try {
        const hnId = Number(req.params.hnId);
        if (!Number.isFinite(hnId)) {
            return res.status(400).json({ message: 'Invalid hnId.' });
        }

        const bookmark = await Bookmark.findOne({ hnId });
        return res.json({ exists: Boolean(bookmark), bookmark: bookmark || null });
    } catch (error) {
        return res.status(500).json({
            message: 'Failed to check bookmark status.',
            error: error.message,
        });
    }
});

router.post('/', async (req, res) => {
    try {
        const payload = {
            hnId: Number(req.body.hnId),
            title: req.body.title,
            url: req.body.url,
            points: Number(req.body.points || 0),
            author: req.body.author,
            time: Number(req.body.time || 0),
            commentCount: Number(req.body.commentCount || 0),
        };

        const bookmark = await Bookmark.create(payload);
        return res.status(201).json(bookmark);
    } catch (error) {
        if (error && error.code === 11000) {
            const existing = await Bookmark.findOne({ hnId: Number(req.body.hnId) });
            return res.status(200).json(existing);
        }

        return res.status(500).json({
            message: 'Failed to add bookmark.',
            error: error.message,
        });
    }
});

router.delete('/:hnId', async (req, res) => {
    try {
        const hnId = Number(req.params.hnId);
        if (!Number.isFinite(hnId)) {
            return res.status(400).json({ message: 'Invalid hnId.' });
        }

        const deleted = await Bookmark.findOneAndDelete({ hnId });
        if (!deleted) {
            return res.status(404).json({ message: 'Bookmark not found.' });
        }

        return res.json({ success: true });
    } catch (error) {
        return res.status(500).json({
            message: 'Failed to remove bookmark.',
            error: error.message,
        });
    }
});

module.exports = router;
