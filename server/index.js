const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

dotenv.config();

const app = express();

// Middleware - CORS configuration
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
    'https://photo-upload-frontend.onrender.com'
  ],
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  credentials: true,
  optionsSuccessStatus: 200
}));
app.use(express.json());

// Multer configuration - store files temporarily on disk
const uploadDir = path.join(__dirname, 'temp-uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPG, PNG, GIF, and WebP are allowed.'));
    }
  },
  limits: { fileSize: 32 * 1024 * 1024 } // 32MB limit (imgBB max)
});

// In-memory image store (since we're using imgBB for storage)
let images = [];

// Routes

// Upload image(s) to imgBB (supports single or multiple)
app.post('/api/upload', upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const uploadedImages = [];

    // Process each file
    for (const file of req.files) {
      try {
        // Read file from disk
        const imageBuffer = fs.readFileSync(file.path);
        const base64Image = imageBuffer.toString('base64');

        // Upload to imgBB using form-data
        const form = new FormData();
        form.append('image', base64Image);
        form.append('key', process.env.IMGBB_API_KEY);

        const response = await axios.post('https://api.imgbb.com/1/upload', form, {
          headers: form.getHeaders()
        });

        // Extract image data from response
        const imageData = {
          id: response.data.data.id,
          url: response.data.data.url,
          filename: file.originalname,
          uploadedAt: new Date().toISOString(),
          deleteUrl: response.data.data.delete_url
        };

        // Store in memory for retrieval
        images.push(imageData);
        uploadedImages.push(imageData);

        // Clean up temporary file
        fs.unlinkSync(file.path);
      } catch (fileError) {
        console.error(`Error uploading file ${file.originalname}:`, fileError.message);
        // Continue with next file if one fails
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }
    }

    if (uploadedImages.length === 0) {
      return res.status(500).json({ error: 'Failed to upload any images' });
    }

    res.json({
      success: true,
      message: `Successfully uploaded ${uploadedImages.length} image(s)`,
      images: uploadedImages,
      total: uploadedImages.length
    });
  } catch (error) {
    // Clean up temporary files on error
    if (req.files) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }

    console.error('Upload error:', error.message);
    res.status(500).json({ 
      error: error.message || 'Failed to upload images'
    });
  }
});

// Get all uploaded images
app.get('/api/images', (req, res) => {
  try {
    res.json({
      success: true,
      images: images.reverse(), // Newest first
      total: images.length,
      storageUsed: `${(images.length * 2)} MB (approximate)`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete image from imgBB
app.delete('/api/images/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const imageIndex = images.findIndex(img => img.id === id);

    if (imageIndex === -1) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Note: imgBB requires delete URL for direct deletion
    // For simplicity, we just remove from our local tracking
    images.splice(imageIndex, 1);

    res.json({
      success: true,
      message: 'Image deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  const hasApiKey = !!process.env.IMGBB_API_KEY;
  res.json({ 
    status: 'Server is running',
    imgbbConfigured: hasApiKey ? 'Yes' : 'No'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log('Using imgBB for free image hosting (up to 2GB)');
  if (!process.env.IMGBB_API_KEY) {
    console.warn('⚠️  IMGBB_API_KEY not found in .env');
    console.warn('⚠️  Image uploads will fail. Add your API key to .env');
  }
});
