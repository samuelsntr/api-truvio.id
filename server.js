import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import db from './database.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'truvio_jwt_secret_default_2026';

app.use(cors({
  origin: 'https://truvio.id', // or your frontend URL
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Serve uploads as static files
app.use('/uploads', express.static(uploadDir));

// Multer disk storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate clean filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    // Since images are compressed client-side to WebP, we append .webp
    cb(null, `article-${uniqueSuffix}.webp`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// ==========================================
// PUBLIC API ROUTES
// ==========================================

// Get all published articles
app.get('/api/posts', (req, res) => {
  db.all('SELECT * FROM articles WHERE published = 1 ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// Get a single published article by slug
app.get('/api/posts/:slug', (req, res) => {
  db.get('SELECT * FROM articles WHERE slug = ? AND published = 1', [req.params.slug], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Article not found' });
    }
    res.json(row);
  });
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

// Simple login endpoint using access code
app.post('/api/auth/login', (req, res) => {
  const { accessCode } = req.body;
  const configuredCode = process.env.CMS_ACCESS_CODE || 'truvio2026';

  if (!accessCode) {
    return res.status(400).json({ error: 'Access code is required' });
  }

  if (accessCode === configuredCode) {
    // Code matches, sign token (valid for 7 days)
    const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token });
  } else {
    return res.status(401).json({ error: 'Incorrect access code' });
  }
});

// Verify token validity
app.post('/api/auth/verify', authenticateToken, (req, res) => {
  res.json({ valid: true, role: req.user.role });
});

// ==========================================
// PROTECTED ADMIN API ROUTES
// ==========================================

// Get all articles (drafts + published)
app.get('/api/admin/posts', authenticateToken, (req, res) => {
  db.all('SELECT * FROM articles ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// Get detailed article by ID (for editing)
app.get('/api/admin/posts/:id', authenticateToken, (req, res) => {
  db.get('SELECT * FROM articles WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Article not found' });
    }
    res.json(row);
  });
});

// Create a new article
app.post('/api/admin/posts', authenticateToken, (req, res) => {
  const {
    title,
    slug,
    content,
    description,
    category,
    featured_image,
    published,
    seo_title,
    seo_description,
    author,
    reading_time
  } = req.body;

  if (!title || !slug || !content || !description || !category || !featured_image) {
    return res.status(400).json({ error: 'Required fields: title, slug, content, description, category, featured_image' });
  }

  const query = `
    INSERT INTO articles (
      title, slug, content, description, category, featured_image, 
      published, seo_title, seo_description, author, reading_time, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `;

  const isPublished = published ? 1 : 0;
  const postAuthor = author || 'Admin Truvio';
  const postReadingTime = parseInt(reading_time) || 3;

  db.run(
    query,
    [
      title,
      slug.trim().toLowerCase(),
      content,
      description,
      category,
      featured_image,
      isPublished,
      seo_title || title,
      seo_description || description,
      postAuthor,
      postReadingTime
    ],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed: articles.slug')) {
          return res.status(400).json({ error: 'Slug must be unique. An article with this slug already exists.' });
        }
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({ id: this.lastID, message: 'Article created successfully' });
    }
  );
});

// Update an article by ID
app.put('/api/admin/posts/:id', authenticateToken, (req, res) => {
  const {
    title,
    slug,
    content,
    description,
    category,
    featured_image,
    published,
    seo_title,
    seo_description,
    author,
    reading_time
  } = req.body;

  const id = req.params.id;

  if (!title || !slug || !content || !description || !category || !featured_image) {
    return res.status(400).json({ error: 'Required fields: title, slug, content, description, category, featured_image' });
  }

  const query = `
    UPDATE articles SET 
      title = ?, 
      slug = ?, 
      content = ?, 
      description = ?, 
      category = ?, 
      featured_image = ?, 
      published = ?, 
      seo_title = ?, 
      seo_description = ?, 
      author = ?, 
      reading_time = ?, 
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  const isPublished = published ? 1 : 0;
  const postAuthor = author || 'Admin Truvio';
  const postReadingTime = parseInt(reading_time) || 3;

  db.run(
    query,
    [
      title,
      slug.trim().toLowerCase(),
      content,
      description,
      category,
      featured_image,
      isPublished,
      seo_title || title,
      seo_description || description,
      postAuthor,
      postReadingTime,
      id
    ],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed: articles.slug')) {
          return res.status(400).json({ error: 'Slug must be unique. Another article is using this slug.' });
        }
        return res.status(500).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Article not found' });
      }
      res.json({ message: 'Article updated successfully' });
    }
  );
});

// Delete an article by ID
app.delete('/api/admin/posts/:id', authenticateToken, (req, res) => {
  db.run('DELETE FROM articles WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Article not found' });
    }
    res.json({ message: 'Article deleted successfully' });
  });
});

// Patch publish state toggle
app.patch('/api/admin/posts/:id/publish', authenticateToken, (req, res) => {
  const { published } = req.body;
  const id = req.params.id;

  if (published === undefined) {
    return res.status(400).json({ error: 'Published boolean is required' });
  }

  const isPublished = published ? 1 : 0;

  db.run(
    'UPDATE articles SET published = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [isPublished, id],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Article not found' });
      }
      res.json({ message: `Article status updated to ${published ? 'published' : 'draft'}` });
    }
  );
});

// Image upload route
app.post('/api/admin/upload', authenticateToken, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file uploaded' });
  }
  // Return server relative URL path
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
