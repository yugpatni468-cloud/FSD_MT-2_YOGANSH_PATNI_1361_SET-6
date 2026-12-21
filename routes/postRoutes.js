const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');

const router = express.Router();

// Helper to check if a string is a valid MongoDB ObjectId
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Helper to escape special regex characters in search queries
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Helper to check that a value is a non-empty string
function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// -----------------------------------------------------------------------------
// 1. GET /posts/search?text=keyword
// Search posts by title or content (case-insensitive)
// Note: Defined BEFORE any /:id route so "search" is not treated as an ID.
// -----------------------------------------------------------------------------
router.get('/search', async (req, res, next) => {
  try {
    const { text } = req.query;

    if (!isNonEmptyString(text)) {
      return res.status(400).json({
        error: 'Query parameter "text" is required and cannot be empty.',
      });
    }

    const searchRegex = new RegExp(escapeRegex(text.trim()), 'i');
    const posts = await Post.find({
      $or: [{ title: searchRegex }, { content: searchRegex }],
    }).sort({ likes: -1 });

    return res.status(200).json(posts);
  } catch (err) {
    return next(err);
  }
});

// -----------------------------------------------------------------------------
// 2. POST /posts
// Create a new blog post
// -----------------------------------------------------------------------------
router.post('/', async (req, res, next) => {
  try {
    const { title, content, author } = req.body || {};

    if (!isNonEmptyString(title) || !isNonEmptyString(content) || !isNonEmptyString(author)) {
      return res.status(400).json({
        error: 'title, content, and author are required non-empty strings.',
      });
    }

    const newPost = new Post({
      title: title.trim(),
      content: content.trim(),
      author: author.trim(),
    });

    const savedPost = await newPost.save();
    return res.status(201).json(savedPost);
  } catch (err) {
    return next(err);
  }
});

// -----------------------------------------------------------------------------
// 3. GET /posts
// List all posts sorted by likes in descending order
// -----------------------------------------------------------------------------
router.get('/', async (req, res, next) => {
  try {
    const posts = await Post.find().sort({ likes: -1 });
    return res.status(200).json(posts);
  } catch (err) {
    return next(err);
  }
});

// -----------------------------------------------------------------------------
// 4. POST /posts/:id/comments
// Add an embedded comment to a particular post
// -----------------------------------------------------------------------------
router.post('/:id/comments', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { user, text } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid post ID format.',
      });
    }

    if (!isNonEmptyString(user) || !isNonEmptyString(text)) {
      return res.status(400).json({
        error: 'user and text are required non-empty strings.',
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        error: 'Post not found.',
      });
    }

    post.comments.push({
      user: user.trim(),
      text: text.trim(),
    });

    const updatedPost = await post.save();
    const addedComment = updatedPost.comments[updatedPost.comments.length - 1];

    return res.status(201).json({
      message: 'Comment added successfully.',
      comment: addedComment,
      post: updatedPost,
    });
  } catch (err) {
    return next(err);
  }
});

// -----------------------------------------------------------------------------
// 5. PATCH /posts/:id/like
// Increment the likes count of a post by 1
// -----------------------------------------------------------------------------
router.patch('/:id/like', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid post ID format.',
      });
    }

    const updatedPost = await Post.findByIdAndUpdate(
      id,
      { $inc: { likes: 1 } },
      { new: true }
    );

    if (!updatedPost) {
      return res.status(404).json({
        error: 'Post not found.',
      });
    }

    return res.status(200).json(updatedPost);
  } catch (err) {
    return next(err);
  }
});

// -----------------------------------------------------------------------------
// 6. DELETE /posts/:id/comments/:commentId
// Delete a particular embedded comment from a post
// -----------------------------------------------------------------------------
router.delete('/:id/comments/:commentId', async (req, res, next) => {
  try {
    const { id, commentId } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid post ID format.',
      });
    }

    if (!isValidObjectId(commentId)) {
      return res.status(400).json({
        error: 'Invalid comment ID format.',
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        error: 'Post not found.',
      });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({
        error: 'Comment not found in this post.',
      });
    }

    comment.deleteOne();
    const updatedPost = await post.save();

    return res.status(200).json({
      message: 'Comment deleted successfully.',
      post: updatedPost,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
