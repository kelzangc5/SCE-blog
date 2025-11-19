const express = require('express');
const User = require('../models/User');
const Blog = require('../models/Blog');
const { admin } = require('../middleware/admin');
const Comment = require('../models/Comment');
const router = express.Router();

// All routes in this file require admin privileges
router.use(admin);

// ========== DASHBOARD STATISTICS ==========

// Get admin dashboard stats
router.get('/dashboard', async (req, res) => {
  try {
    // Get total counts
    const totalUsers = await User.countDocuments();
    const totalBlogs = await Blog.countDocuments();
    const publishedBlogs = await Blog.countDocuments({ isPublished: true });
    const draftBlogs = await Blog.countDocuments({ isPublished: false });
    const totalComments = await Comment.countDocuments();

    // Get recent activity
    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email role createdAt');

    const recentBlogs = await Blog.find()
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title author views createdAt isPublished');

    const recentComments = await Comment.find()
      .populate('author', 'name email')
      .populate('blog', 'title')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('content author blog createdAt');

    // Get popular blogs
    const popularBlogs = await Blog.find({ isPublished: true })
      .populate('author', 'name email')
      .sort({ views: -1 })
      .limit(5)
      .select('title author views createdAt');

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalBlogs,
        publishedBlogs,
        draftBlogs,
        totalComments
      },
      recentUsers,
      recentBlogs,
      recentComments,
      popularBlogs
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load dashboard'
    });
  }
});

// ========== USER MANAGEMENT ==========

// Get all users with pagination
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments();

    res.json({
      success: true,
      users,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalUsers: total
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// Get single user
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's blogs
    const userBlogs = await Blog.find({ author: req.params.id })
      .populate('author', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      user,
      blogs: userBlogs
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
});

// Update user role or status
router.put('/users/:id', async (req, res) => {
  try {
    const { role, isActive } = req.body;
    
    // Prevent admin from modifying themselves
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot modify your own account'
      });
    }

    const updateData = {};
    if (role) updateData.role = role;
    if (typeof isActive === 'boolean') updateData.isActive = isActive;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    });
  }
});

// Delete user
router.delete('/users/:id', async (req, res) => {
  try {
    // Prevent admin from deleting themselves
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Delete user's blogs
    await Blog.deleteMany({ author: req.params.id });

    // Delete user
    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'User and their blogs deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
});

// ========== BLOG MANAGEMENT ==========

// Get all blogs (including unpublished) with pagination
router.get('/blogs', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const blogs = await Blog.find()
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Blog.countDocuments();

    res.json({
      success: true,
      blogs,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalBlogs: total
    });
  } catch (error) {
    console.error('Get admin blogs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch blogs'
    });
  }
});

// Update blog (admin can edit any blog)
router.put('/blogs/:id', async (req, res) => {
  try {
    const { title, content, excerpt, tags, isPublished } = req.body;

    const updateData = {};
    if (title) updateData.title = title.trim();
    if (content) updateData.content = content.trim();
    if (excerpt) updateData.excerpt = excerpt.trim();
    if (typeof isPublished === 'boolean') updateData.isPublished = isPublished;
    if (tags) {
      updateData.tags = tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    }

    updateData.updatedAt = new Date();

    const blog = await Blog.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('author', 'name email');

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }

    res.json({
      success: true,
      message: 'Blog updated successfully',
      blog
    });
  } catch (error) {
    console.error('Admin update blog error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update blog'
    });
  }
});

// Delete any blog
router.delete('/blogs/:id', async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found'
      });
    }

    await Blog.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Blog deleted successfully'
    });
  } catch (error) {
    console.error('Admin delete blog error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete blog'
    });
  }
});

// ========== ADMIN USER CREATION ==========

// Create admin user (only for initial setup)
router.post('/create-admin', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Admin user already exists'
      });
    }

    // Create admin user
    const adminUser = await User.create({
      name,
      email,
      password,
      role: 'admin'
    });

    res.status(201).json({
      success: true,
      message: 'Admin user created successfully',
      user: {
        id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role
      }
    });
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create admin user'
    });
  }
});

// ========== COMMENT MANAGEMENT ==========

// Get all comments with pagination
router.get('/comments', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const comments = await Comment.find()
      .populate('author', 'name email')
      .populate('blog', 'title')
      .populate('parentComment', 'content')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Comment.countDocuments();

    res.json({
      success: true,
      comments,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalComments: total
    });
  } catch (error) {
    console.error('Get admin comments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch comments'
    });
  }
});

// Get single comment
router.get('/comments/:id', async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id)
      .populate('author', 'name email')
      .populate('blog', 'title')
      .populate('parentComment', 'content author')
      .populate({
        path: 'replies',
        populate: {
          path: 'author',
          select: 'name email'
        }
      });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    res.json({
      success: true,
      comment
    });
  } catch (error) {
    console.error('Get comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch comment'
    });
  }
});

// Update comment (admin can edit any comment)
router.put('/comments/:id', async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Comment content is required'
      });
    }

    const comment = await Comment.findByIdAndUpdate(
      req.params.id,
      { 
        content: content.trim(),
        isEdited: true,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    ).populate('author', 'name email')
     .populate('blog', 'title');

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    res.json({
      success: true,
      message: 'Comment updated successfully',
      comment
    });
  } catch (error) {
    console.error('Admin update comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update comment'
    });
  }
});

// Delete comment as admin
router.delete('/comments/:id', async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Store info for cleanup
    const blogId = comment.blog;
    const parentCommentId = comment.parentComment;
    const isParentComment = !parentCommentId;

    // If it's a parent comment, delete all replies first
    if (isParentComment && comment.replies.length > 0) {
      await Comment.deleteMany({ _id: { $in: comment.replies } });
      
      // Update blog comment count
      await Blog.findByIdAndUpdate(blogId, {
        $pull: { comments: comment._id },
        $inc: { commentCount: -1 - comment.replies.length }
      });
    } else if (!isParentComment) {
      // If it's a reply, remove from parent comment
      await Comment.findByIdAndUpdate(parentCommentId, {
        $pull: { replies: comment._id }
      });
      
      // Update blog comment count
      await Blog.findByIdAndUpdate(blogId, {
        $inc: { commentCount: -1 }
      });
    } else {
      // If it's a parent comment with no replies
      await Blog.findByIdAndUpdate(blogId, {
        $pull: { comments: comment._id },
        $inc: { commentCount: -1 }
      });
    }

    // Delete the comment
    await Comment.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Admin delete comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment'
    });
  }
});

// Bulk delete comments
router.post('/comments/bulk-delete', async (req, res) => {
  try {
    const { commentIds } = req.body;

    if (!commentIds || !Array.isArray(commentIds) || commentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No comments selected for deletion'
      });
    }

    // Get all comments to be deleted
    const comments = await Comment.find({ _id: { $in: commentIds } });
    
    // Process each comment for proper cleanup
    for (const comment of comments) {
      const blogId = comment.blog;
      const parentCommentId = comment.parentComment;
      const isParentComment = !parentCommentId;

      if (isParentComment && comment.replies.length > 0) {
        await Comment.deleteMany({ _id: { $in: comment.replies } });
        await Blog.findByIdAndUpdate(blogId, {
          $pull: { comments: comment._id },
          $inc: { commentCount: -1 - comment.replies.length }
        });
      } else if (!isParentComment) {
        await Comment.findByIdAndUpdate(parentCommentId, {
          $pull: { replies: comment._id }
        });
        await Blog.findByIdAndUpdate(blogId, {
          $inc: { commentCount: -1 }
        });
      } else {
        await Blog.findByIdAndUpdate(blogId, {
          $pull: { comments: comment._id },
          $inc: { commentCount: -1 }
        });
      }
    }

    // Delete the main comments
    await Comment.deleteMany({ _id: { $in: commentIds } });

    res.json({
      success: true,
      message: `${commentIds.length} comments deleted successfully`
    });
  } catch (error) {
    console.error('Bulk delete comments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comments'
    });
  }
});

module.exports = router;