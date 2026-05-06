const express = require('express');
const router = express.Router();
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { getFirebase } = require('../config/firebase');
const { authenticate } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images are allowed'), false);
  },
});

router.post('/', authenticate, upload.array('images', 5), async (req, res) => {
  try {
    const { storage } = getFirebase();
    const bucket = storage.bucket();
    const uploadedUrls = [];

    for (const file of req.files) {
      const filename = `tickets/${uuidv4()}-${Date.now()}.${file.originalname.split('.').pop()}`;
      const fileRef = bucket.file(filename);

      await fileRef.save(file.buffer, {
        metadata: {
          contentType: file.mimetype,
          metadata: {
            uploadedBy: req.user.uid,
            uploadedAt: new Date().toISOString(),
          },
        },
      });

      await fileRef.makePublic();
      const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filename}`;
      uploadedUrls.push({ url: publicUrl, filename, timestamp: new Date().toISOString() });
    }

    res.json({ success: true, images: uploadedUrls });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
