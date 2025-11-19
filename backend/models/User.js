const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  lastLogin: {
    type: Date
  },
  profile: {
    bio: String,
    avatar: String,
    website: String
  }
}, {
  timestamps: true
});

// Add index for better performance
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// In models/User.js - Update the correctPassword method
userSchema.methods.correctPassword = async function(candidatePassword) {
  console.log('🔐 PASSWORD COMPARISON DEBUG:');
  console.log('📝 Candidate password:', candidatePassword);
  console.log('🗝️ Stored hash:', this.password);
  console.log('🔍 Hash algorithm:', this.password.substring(0, 3));
  
  const result = await bcrypt.compare(candidatePassword, this.password);
  console.log('✅ Comparison result:', result);
  
  return result;
};
// Update last login
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  await this.save();
};

module.exports = mongoose.model('User', userSchema);