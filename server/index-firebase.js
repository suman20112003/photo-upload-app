const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Firebase Admin SDK
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-key.json';

try {
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    });
  } else {
    console.warn('⚠️  Firebase service account file not found. File uploads will not work.');
    console.warn('⚠️  Please create firebase-key.json in the server directory.');
  }
} catch (error) {
  console.error('Error initializing Firebase:', error.message);
}

const bucket = admin.storage().bucket();

// Multer configuration - store files temporarily in memory
const storage = multer.memoryStorage();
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
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Routes

// Upload image
app.post('/api/upload', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${timestamp}_${req.file.originalname}`;
    const file = bucket.file(`photos/${filename}`);

    // Upload to Firebase Storage
    await file.save(req.file.buffer, {
      metadata: {
        contentType: req.file.mimetype,
      },
    });

    // Get the download URL
    const downloadURL = await file.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 15 * 24 * 60 * 60 * 1000, // 15 days
    });

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      image: {
        id: filename,
        url: downloadURL[0],
        filename: req.file.originalname,
        uploadedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all images
app.get('/api/images', async (req, res) => {
  try {
    const [files] = await bucket.getFiles({ prefix: 'photos/' });
    
    const images = [];
    for (const file of files) {
      const metadata = await file.getMetadata();
      const signedUrl = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + 15 * 24 * 60 * 60 * 1000, // 15 days
      });

      images.push({
        id: file.name.replace('photos/', ''),
        url: signedUrl[0],
        filename: metadata[0].metadata?.filename || file.name,
        uploadedAt: metadata[0].timeCreated,
      });
    }

    res.json({
      success: true,
      images: images.reverse(), // Show newest first
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete image
app.delete('/api/images/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const file = bucket.file(`photos/${id}`);

    await file.delete();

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
  res.json({ status: 'Server is running' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log('Using Firebase Storage for file uploads');
});
