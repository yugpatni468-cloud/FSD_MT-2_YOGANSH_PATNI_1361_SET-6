const mongoose = require('mongoose');

// Subdocument schema for embedded comments
const commentSchema = new mongoose.Schema({
  user: {
    type: String,
    required: [true, 'Comment user name is required'],
    trim: true,
  },
  text: {
    type: String,
    required: [true, 'Comment text is required'],
    trim: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

// Main schema for Blog Posts (comments are embedded directly inside each Post document)
const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
      trim: true,
    },
    author: {
      type: String,
      required: [true, 'Post author is required'],
      trim: true,
    },
    likes: {
      type: Number,
      default: 0,
      min: [0, 'Likes cannot be negative'],
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Post', postSchema);
