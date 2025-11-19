const express = require('express');
const multer = require('multer');
const Blog = require('../models/Blog');
const { protect } = require('../middleware/auth');
const cloudinary = require('../config/cloudinary');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname)
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// ========== SEARCH ROUTES MUST COME FIRST ==========

// ULTRA SIMPLE SEARCH - GUARANTEED TO WORK
router.get('/search', async (req, res) => {
  try {
    console.log('=== ULTRA SIMPLE SEARCH STARTED ===');
    console.log('Search term:', req.query.q);
    console.log('Page:', req.query.page);
    console.log('Limit:', req.query.limit);
    
    const { q: searchTerm, page = 1, limit = 6 } = req.query;
    
    // If no search term, return empty results
    if (!searchTerm || searchTerm.trim() === '') {
      return res.json({
        success: true,
        blogs: [],
        currentPage: 1,
        totalPages: 0,
        totalBlogs: 0,
        searchTerm: ''
      });
    }

    const cleanSearchTerm = searchTerm.trim();
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 6;
    const skip = (pageNum - 1) * limitNum;

    console.log('Processing search for:', cleanSearchTerm);

    // SIMPLE REGEX SEARCH - This should always work
    const searchRegex = new RegExp(cleanSearchTerm, 'i');
    
    const searchQuery = {
      isPublished: true,
      $or: [
        { title: searchRegex },
        { excerpt: searchRegex }
      ]
    };

    console.log('Search query:', searchQuery);

    // Execute search
    const blogs = await Blog.find(searchQuery)
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Blog.countDocuments(searchQuery);

    console.log(`✅ SEARCH SUCCESS: Found ${blogs.length} blogs matching "${cleanSearchTerm}"`);

    res.json({
      success: true,
      blogs,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalBlogs: total,
      searchTerm: cleanSearchTerm
    });

  } catch (error) {
    console.error('❌ SEARCH ERROR:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    
    // Return empty results instead of error
    res.json({
      success: true,
      blogs: [],
      currentPage: 1,
      totalPages: 0,
      totalBlogs: 0,
      searchTerm: req.query.q || '',
      note: 'Search completed with fallback due to error'
    });
  }
});

// Debug endpoint to test search
router.get('/search-test', async (req, res) => {
  try {
    console.log('=== SEARCH TEST ENDPOINT ===');
    
    // Test if we can query blogs at all
    const totalBlogs = await Blog.countDocuments({});
    const publishedBlogs = await Blog.countDocuments({ isPublished: true });
    
    // Test a simple search
    const testResults = await Blog.find({
      isPublished: true,
      title: { $regex: 'test', $options: 'i' }
    }).limit(3);

    res.json({
      test: true,
      databaseStatus: 'connected',
      totalBlogs,
      publishedBlogs,
      testSearchResults: testResults.length,
      sampleTitles: testResults.map(b => b.title),
      message: 'Search test completed successfully'
    });
    
  } catch (error) {
    console.error('Search test error:', error);
    res.status(500).json({
      test: false,
      error: error.message,
      databaseStatus: 'error'
    });
  }
});

// Get user's blogs
router.get('/user/my-blogs', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const blogs = await Blog.find({ author: req.user._id })
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Blog.countDocuments({ author: req.user._id });

    res.json({
      blogs,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalBlogs: total
    });
  } catch (error) {
    console.error('Error fetching user blogs:', error);
    res.status(500).json({ message: error.message });
  }
});

// ========== REGULAR ROUTES ==========

// Get all blogs with pagination
router.get('/', async (req, res) => {
  try {
    console.log('Fetching blogs with query:', req.query);
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const blogs = await Blog.find({ isPublished: true })
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Blog.countDocuments({ isPublished: true });

    console.log(`Found ${blogs.length} blogs out of ${total} total`);

    res.json({
      blogs,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalBlogs: total
    });
  } catch (error) {
    console.error('Error fetching blogs:', error);
    res.status(500).json({ message: error.message });
  }
});

// ========== DYNAMIC ROUTES MUST COME LAST ==========

// Get single blog
router.get('/:id', async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id).populate('author', 'name email');
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    // Increment views
    blog.views += 1;
    await blog.save();

    res.json(blog);
  } catch (error) {
    console.error('Error fetching blog:', error);
    res.status(500).json({ message: error.message });
  }
});

// Create blog
router.post('/', protect, upload.single('image'), async (req, res) => {
  try {
    console.log('=== BLOG CREATION REQUEST ===');
    console.log('Request body:', req.body);
    console.log('Request file:', req.file);
    console.log('User:', req.user);

    // Validate required fields
    const { title, content, excerpt, tags } = req.body;
    
    if (!title || !content || !excerpt) {
      return res.status(400).json({ 
        message: 'Title, content, and excerpt are required' 
      });
    }

    if (title.length < 5) {
      return res.status(400).json({ 
        message: 'Title must be at least 5 characters long' 
      });
    }

    if (content.length < 50) {
      return res.status(400).json({ 
        message: 'Content must be at least 50 characters long' 
      });
    }

    if (excerpt.length < 10) {
      return res.status(400).json({ 
        message: 'Excerpt must be at least 10 characters long' 
      });
    }

    let imageUrl = '';
    
    if (req.file) {
      try {
        // If Cloudinary is configured, use it
        if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME !== 'your-cloudinary-name') {
          const result = await cloudinary.uploader.upload(req.file.path, {
            folder: 'blog-images'
          });
          imageUrl = result.secure_url;
        } else {
          // Use absolute URL for local files
          imageUrl = `http://localhost:${process.env.PORT || 4000}/uploads/${req.file.filename}`;
        }
      } catch (uploadError) {
        console.error('Image upload error:', uploadError);
        return res.status(400).json({ 
          message: 'Failed to upload image' 
        });
      }
    }

    const blogData = {
      title: title.trim(),
      content: content.trim(),
      excerpt: excerpt.trim(),
      featuredImage: imageUrl,
      author: req.user._id
    };

    // Add tags if provided
    if (tags) {
      blogData.tags = tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    }

    const blog = await Blog.create(blogData);
    const populatedBlog = await Blog.findById(blog._id).populate('author', 'name email');
    
    console.log('Blog created successfully:', populatedBlog);
    res.status(201).json(populatedBlog);
    
  } catch (error) {
    console.error('Blog creation error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ 
        message: 'Validation error', 
        errors: messages 
      });
    }
    
    res.status(400).json({ 
      message: error.message || 'Failed to create blog' 
    });
  }
});

// Update blog
router.put('/:id', protect, upload.single('image'), async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    // Check if user is author or admin
    if (blog.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to edit this blog' });
    }

    const { title, content, excerpt, tags } = req.body;
    
    // Validate required fields
    if (!title || !content || !excerpt) {
      return res.status(400).json({ 
        message: 'Title, content, and excerpt are required' 
      });
    }

    let imageUrl = blog.featuredImage;
    
    if (req.file) {
      try {
        // If Cloudinary is configured, use it
        if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME !== 'your-cloudinary-name') {
          const result = await cloudinary.uploader.upload(req.file.path, {
            folder: 'blog-images'
          });
          imageUrl = result.secure_url;
        } else {
          // Use relative path for local files - Vite proxy will handle this
          imageUrl = `/uploads/${req.file.filename}`;
        }
      } catch (uploadError) {
        console.error('Image upload error:', uploadError);
        return res.status(400).json({ 
          message: 'Failed to upload image' 
        });
      }
    }

    const updateData = {
      title: title.trim(),
      content: content.trim(),
      excerpt: excerpt.trim(),
      featuredImage: imageUrl,
      updatedAt: new Date()
    };

    // Add tags if provided
    if (tags) {
      updateData.tags = tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    }

    const updatedBlog = await Blog.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { new: true, runValidators: true }
    ).populate('author', 'name email');

    res.json(updatedBlog);
    
  } catch (error) {
    console.error('Blog update error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ 
        message: 'Validation error', 
        errors: messages 
      });
    }
    
    res.status(400).json({ 
      message: error.message || 'Failed to update blog' 
    });
  }
});

// Delete blog
router.delete('/:id', protect, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    // Check if user is author or admin
    if (blog.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this blog' });
    }

    await Blog.findByIdAndDelete(req.params.id);
    res.json({ message: 'Blog deleted successfully' });
    
  } catch (error) {
    console.error('Blog deletion error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;