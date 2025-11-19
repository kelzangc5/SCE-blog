const express = require('express');
const Comment = require('../models/Comment');
const Blog = require('../models/Blog');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Get comments for a blog
router.get('/blog/:blogId', async (req, res) => {
  try {
    const { blogId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const comments = await Comment.find({ blog: blogId, parentComment: null })
      .populate('author', 'name email')
      .populate({
        path: 'replies',
        populate: {
          path: 'author',
          select: 'name email'
        }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Comment.countDocuments({ blog: blogId, parentComment: null });

    res.json({
      comments,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalComments: total
    });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ message: error.message });
  }
});

// Create comment
router.post('/', protect, async (req, res) => {
  try {
    const { content, blogId, parentCommentId } = req.body;

    if (!content || !blogId) {
      return res.status(400).json({ message: 'Content and blog ID are required' });
    }

    // Check if blog exists
    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    const commentData = {
      content: content.trim(),
      author: req.user._id,
      blog: blogId
    };

    // Handle reply to existing comment
    if (parentCommentId) {
      const parentComment = await Comment.findById(parentCommentId);
      if (!parentComment) {
        return res.status(404).json({ message: 'Parent comment not found' });
      }
      commentData.parentComment = parentCommentId;
    }

    const comment = await Comment.create(commentData);

    // Add comment to blog's comments array and increment count
    if (!parentCommentId) {
      await Blog.findByIdAndUpdate(blogId, {
        $push: { comments: comment._id },
        $inc: { commentCount: 1 }
      });
    } else {
      // Add reply to parent comment
      await Comment.findByIdAndUpdate(parentCommentId, {
        $push: { replies: comment._id }
      });
      await Blog.findByIdAndUpdate(blogId, {
        $inc: { commentCount: 1 }
      });
    }

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'name email');

    res.status(201).json(populatedComment);
  } catch (error) {
    console.error('Error creating comment:', error);
    res.status(400).json({ message: error.message });
  }
});

// Update comment
router.put('/:id', protect, async (req, res) => {
  try {
    const { content } = req.body;
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is the author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this comment' });
    }

    comment.content = content.trim();
    comment.isEdited = true;
    await comment.save();

    const updatedComment = await Comment.findById(comment._id)
      .populate('author', 'name email');

    res.json(updatedComment);
  } catch (error) {
    console.error('Error updating comment:', error);
    res.status(400).json({ message: error.message });
  }
});

// Delete comment
router.delete('/:id', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is author or admin
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    // If it's a parent comment, remove from blog and delete all replies
    if (!comment.parentComment) {
      await Blog.findByIdAndUpdate(comment.blog, {
        $pull: { comments: comment._id },
        $inc: { commentCount: -1 - comment.replies.length }
      });
      // Delete all replies
      await Comment.deleteMany({ _id: { $in: comment.replies } });
    } else {
      // If it's a reply, remove from parent comment and decrement blog count
      await Comment.findByIdAndUpdate(comment.parentComment, {
        $pull: { replies: comment._id }
      });
      await Blog.findByIdAndUpdate(comment.blog, {
        $inc: { commentCount: -1 }
      });
    }

    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;