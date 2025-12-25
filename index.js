const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// --- CONFIGURATION ---
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const upload = multer({ dest: 'uploads/' });

app.use(express.static('qtcp'));
app.use(express.json());

// --- ROUTES ---

// 1. Image List API - Now fetches directly from Cloudinary
app.get('/api/images', async (req, res) => {
    try {
        // Search for images in our specific folder
        const result = await cloudinary.search
            .expression('folder:qtcp_recap_2025')
            .sort_by('created_at', 'desc')
            .max_results(500) // Adjust max results as needed
            .execute();

        // Map to get just the secure URLs
        const imageUrls = result.resources.map(file => file.secure_url);
        res.json(imageUrls);
    } catch (error) {
        console.error("Cloudinary Fetch Error:", error);
        res.status(500).json({ error: "Could not fetch images" });
    }
});

// 2. Upload API
app.post('/api/upload', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    try {
        const result = await cloudinary.uploader.upload(req.file.path, {
            folder: 'qtcp_recap_2025'
        });

        // Clean up local temp file
        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        console.log(`[UPLOAD] Success: ${result.secure_url} `);
        res.json({ url: result.secure_url });
    } catch (error) {
        console.error('[UPLOAD] Error:', error);
        res.status(500).json({ error: 'Upload failed', details: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
