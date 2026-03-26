const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

const hnRoutes = require('./routes/hn.routes');
const bookmarksRoutes = require('./routes/bookmarks.routes');
const summaryRoutes = require('./routes/summary.routes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/hn-reader';

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

app.use('/api/hn', hnRoutes);
app.use('/api/bookmarks', bookmarksRoutes);
app.use('/api/summary', summaryRoutes);

async function startServer () {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        app.listen(PORT, () => {
            console.log(`✅ Backend server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('❌ Failed to connect to MongoDB:', error.message);
        process.exit(1);
    }
}

startServer();
