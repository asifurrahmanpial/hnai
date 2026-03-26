const express = require('express');
const { getStories, getStoryWithComments } = require('../services/hn.service');

const router = express.Router();

router.get('/stories', async (req, res) => {
    try {
        const type = req.query.type || 'top';
        const page = Number(req.query.page || 1);
        const data = await getStories(type, page);
        res.json(data);
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch stories.',
            error: error.message,
        });
    }
});

router.get('/stories/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ message: 'Invalid story id.' });
        }

        const story = await getStoryWithComments(id);
        return res.json(story);
    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch story details.',
            error: error.message,
        });
    }
});

module.exports = router;
