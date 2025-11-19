const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { userValidation } = require('../middleware/validation');
const { protect } = require('../middleware/auth');

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// Register
router.post('/register', userValidation, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password, isVerified: true });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Login - WITH DEBUGGING
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('🔐 LOGIN ATTEMPT - Email:', email, 'Password:', password);

    const user = await User.findOne({ email });
    console.log('📋 USER FOUND:', user ? 'YES' : 'NO');
    
    if (user) {
      console.log('👤 User details:', {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        passwordHash: user.password
      });

      // Test the password comparison
      console.log('🔑 Testing password comparison...');
      const isPasswordCorrect = await user.correctPassword(password);
      console.log('✅ Password match result:', isPasswordCorrect);

      if (isPasswordCorrect) {
        console.log('🎉 LOGIN SUCCESSFUL for:', user.email);
        res.json({
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: generateToken(user._id)
        });
      } else {
        console.log('❌ PASSWORD MISMATCH for:', user.email);
        res.status(401).json({ message: 'Invalid email or password' });
      }
    } else {
      console.log('❌ USER NOT FOUND for email:', email);
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('💥 LOGIN ERROR:', error);
    res.status(400).json({ message: error.message });
  }
});

// Get current user
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// Admin login (same as regular login but checks for admin role)
router.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // Check password - FIXED METHOD CALL
    const isMatch = await user.correctPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is admin
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    // Update last login
    await user.updateLastLogin();

    // Generate token
    const token = jwt.sign(
      { id: user._id }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
});


module.exports = router; // FIXED THIS LINE