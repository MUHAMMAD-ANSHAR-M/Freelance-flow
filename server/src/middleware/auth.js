const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Verifies the Bearer token and attaches the authenticated user to req.user.
 * Every route that reads or writes tenant data must sit behind this middleware,
 * and every query in those routes must filter by { owner: req.user.id }.
 * That single convention is what gives us multi-tenant data isolation.
 */
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: "Not authenticated. Missing bearer token." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({ message: "User for this token no longer exists." });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

module.exports = requireAuth;
