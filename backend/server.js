const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const rateLimit = require('express-rate-limit');
const path = require('path');

// Debug: Check current directory and env loading
console.log('Current directory:', process.cwd());
console.log('NODE_ENV:', process.env.NODE_ENV);

dotenv.config();

// Debug: Check if .env variables are loaded
console.log('PORT from env:', process.env.PORT);
console.log('MONGODB_URI from env:', process.env.MONGODB_URI ? 'Loaded' : 'Not loaded');

connectDB();

const app = express();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use(limiter);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically - ONLY ONCE
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/blogs', require('./routes/blog'));
app.use('/api/admin', require('./routes/admin'));
// Add this with your other routes
app.use('/api/comments', require('./routes/comments'));

app.get('/', (req, res) => {
  res.json({ message: 'Blog API is running...' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API URL: http://localhost:${PORT}`);
  console.log(`Uploads served from: http://localhost:${PORT}/uploads`);
});