const Client = require("../models/Client");

const FREE_CLIENT_LIMIT = 2;

/**
 * Blocks creating a new client if a Free-tier user is already at the cap.
 * Pro users pass straight through. Applied only to POST /api/clients.
 */
async function enforceClientLimit(req, res, next) {
  if (req.user.tier === "pro") return next();

  const count = await Client.countDocuments({ owner: req.user.id, archived: false });
  if (count >= FREE_CLIENT_LIMIT) {
    return res.status(403).json({
      message: `Free plan is limited to ${FREE_CLIENT_LIMIT} clients. Upgrade to Pro for unlimited clients and PDF invoicing.`,
      code: "TIER_LIMIT_REACHED",
      limit: FREE_CLIENT_LIMIT,
    });
  }
  next();
}

/** Blocks PDF invoice generation on the Free tier. */
function requirePro(req, res, next) {
  if (req.user.tier !== "pro") {
    return res.status(403).json({
      message: "PDF invoicing is a Pro feature. Upgrade to unlock it.",
      code: "TIER_LIMIT_REACHED",
    });
  }
  next();
}

module.exports = { enforceClientLimit, requirePro, FREE_CLIENT_LIMIT };
