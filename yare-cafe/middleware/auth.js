// ============================================================
// middleware/auth.js - Middleware cek login & role
// ============================================================

// Cek apakah user sudah login
function requireLogin(req, res, next) {
  if (req.session && req.session.user) {
    next(); // Lanjut ke handler berikutnya
  } else {
    res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu' });
  }
}

// Cek apakah user punya role tertentu
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    if (roles.includes(req.session.user.role)) {
      next();
    } else {
      res.status(403).json({ success: false, message: 'Akses ditolak: role tidak sesuai' });
    }
  };
}

module.exports = { requireLogin, requireRole };
