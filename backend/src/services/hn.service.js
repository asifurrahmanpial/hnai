const axios = require('axios');

const FIREBASE_BASE = 'https://hacker-news.firebaseio.com/v0';
const ALGOLIA_BASE = 'https://hn.algolia.com/api/v1';

const ALLOWED_TYPES = {
    top: 'topstories',
    new: 'newstories',
    best: 'beststories',
};

function stripHtml (text = '') {
    return String(text)
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

async function getStories (type = 'top', page = 1, pageSize = 30) {
    const firebaseType = ALLOWED_TYPES[type] || ALLOWED_TYPES.top;
    const normalizedPage = Number.isFinite(Number(page)) && Number(page) > 0 ? Number(page) : 1;
    const normalizedPageSize =
        Number.isFinite(Number(pageSize)) && Number(pageSize) > 0 ? Number(pageSize) : 30;

    const idsResponse = await axios.get(`${FIREBASE_BASE}/${firebaseType}.json`);
    const ids = Array.isArray(idsResponse.data) ? idsResponse.data : [];
    const total = ids.length;

    const start = (normalizedPage - 1) * normalizedPageSize;
    const end = start + normalizedPageSize;
    const pageIds = ids.slice(start, end);

    const stories = await Promise.all(
        pageIds.map(async (id) => {
            const storyResponse = await axios.get(`${FIREBASE_BASE}/item/${id}.json`);
            return storyResponse.data;
        })
    );

    return {
        stories: stories.filter(Boolean),
        total,
        page: normalizedPage,
        pageSize: normalizedPageSize,
        hasMore: end < total,
    };
}

async function getStoryWithComments (id) {
    const response = await axios.get(`${ALGOLIA_BASE}/items/${id}`);
    return response.data;
}

function flattenComments (item, depth = 0, maxDepth = 3, result = [], maxTotal = 40) {
    if (!item || result.length >= maxTotal || depth > maxDepth) {
        return result;
    }

    if (item.text) {
        result.push({
            author: item.author || 'unknown',
            text: stripHtml(item.text),
            depth,
        });
    }

    if (Array.isArray(item.children) && depth < maxDepth) {
        for (const child of item.children) {
            if (result.length >= maxTotal) {
                break;
            }
            flattenComments(child, depth + 1, maxDepth, result, maxTotal);
        }
    }

    return result;
}

module.exports = {
    getStories,
    getStoryWithComments,
    flattenComments,
};
