
const adminMiddleware = (req, res, next) => {
  // Check whether the user is logged in
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  // Only admins can access admin routes
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin permission required",
    });
  }

  next();
};

module.exports = adminMiddleware;
