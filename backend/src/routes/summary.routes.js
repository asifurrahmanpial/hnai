const express = require('express');
const Summary = require('../models/Summary');
const { getStoryWithComments, flattenComments } = require('../services/hn.service');
const { summarizeComments } = require('../services/ai.service');

const router = express.Router();

router.post('/:id', async (req, res) => {
    try {
        const hnId = Number(req.params.id);
        if (!Number.isFinite(hnId)) {
            return res.status(400).json({ message: 'Invalid story id.' });
        }

        const cachedSummary = await Summary.findOne({ hnId });
        if (cachedSummary) {
            return res.json({
                cached: true,
                ...cachedSummary.toObject(),
            });
        }

        if (!process.env.GROQ_API_KEY) {
            return res.status(500).json({
                message:
                    'GROQ_API_KEY is not configured. Add it to your environment before requesting summaries.',
            });
        }

        const story = await getStoryWithComments(hnId);
        const flatComments = flattenComments(story, 0, 3, [], 40);

        const aiResult = await summarizeComments(story.title || 'Untitled Story', flatComments);

        const createdSummary = await Summary.create({
            hnId,
            keyPoints: aiResult.keyPoints,
            sentiment: aiResult.sentiment,
            summary: aiResult.summary,
            themes: aiResult.themes,
            commentCount: flatComments.length,
        });

        return res.status(201).json({
            cached: false,
            ...createdSummary.toObject(),
        });
    } catch (error) {
        if (error.code === 'AI_RATE_LIMIT') {
            return res.status(429).json({
                message: 'Groq API rate limit reached. Please retry shortly.',
            });
        }

        if (error.code === 'AI_JSON_PARSE_ERROR') {
            return res.status(502).json({
                message: 'AI returned malformed JSON. Please try again.',
            });
        }

        return res.status(500).json({
            message: 'Failed to summarize discussion.',
            error: error.message,
        });
    }
});

module.exports = router;
