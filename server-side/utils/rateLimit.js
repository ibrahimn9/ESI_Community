const rateLimit = require("express-rate-limit");
const config = require("./config");

// Limits the routes that can be brute-forced or used to send e-mail.
const createAuthLimiter = (max = config.AUTH_RATE_LIMIT) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "too many attempts, try again in 15 minutes" },
  });

module.exports = { createAuthLimiter, authLimiter: createAuthLimiter() };
