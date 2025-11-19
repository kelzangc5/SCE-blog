const { protect } = require('./auth');

const admin = async (req, res, next) => {
  try {
    // First, manually call the protect middleware
    await new Promise((resolve, reject) => {
      protect(req, res, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    // Then check if user is admin
    if (req.user && req.user.role === 'admin') {
      next();
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }
};

module.exports = { admin };