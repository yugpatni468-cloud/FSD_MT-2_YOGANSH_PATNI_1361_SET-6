require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const postRoutes = require('./routes/postRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware to parse incoming JSON bodies
app.use(express.json());

// Basic welcome route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Blog with Embedded Comments and Likes API is running.',
    endpoints: [
      'POST   /posts',
      'GET    /posts',
      'GET    /posts/search?text=keyword',
      'POST   /posts/:id/comments',
      'PATCH  /posts/:id/like',
      'DELETE /posts/:id/comments/:commentId',
    ],
  });
});

// Mount blog post routes
app.use('/posts', postRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// Global error-handling middleware
app.use((err, req, res, next) => {
  // Handle malformed JSON in request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON syntax in request body.',
    });
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      error: 'Validation failed.',
      details: messages,
    });
  }

  // Handle Mongoose invalid ObjectId cast errors
  if (err.name === 'CastError') {
    return res.status(400).json({
      error: `Invalid ${err.path}: ${err.value}`,
    });
  }

  console.error('Server error:', err);
  return res.status(500).json({
    error: 'Internal server error.',
  });
});

// Connect to MongoDB Atlas FIRST, then start the Express server
async function startServer() {
  if (!MONGODB_URI || MONGODB_URI.trim() === '') {
    console.error('ERROR: MONGODB_URI is not set in your .env file.');
    console.error('Copy .env.example to .env and add your MongoDB Atlas connection string.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB Atlas successfully.');

    app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB Atlas:', err.message);
    process.exit(1);
  }
}

startServer();
