const jwt = require("jsonwebtoken");
const config = require("./config");
const logger = require("./logger");

const unknownEndpoint = (req, res) => {
  res.status(404).json({ error: "unknown endpoint" });
};

// Turns known errors into client responses; anything else is a 500.
// eslint-disable-next-line no-unused-vars
const errorHandler = (error, req, res, next) => {
  switch (error.name) {
    case "CastError":
      return res.status(400).json({ error: "malformatted id" });
    case "ValidationError":
      return res.status(400).json({ error: error.message });
    case "JsonWebTokenError":
      return res.status(401).json({ error: "invalid token" });
    case "TokenExpiredError":
      return res.status(401).json({ error: "token expired" });
    case "MulterError":
      return res.status(400).json({ error: error.message });
    case "MongoServerError":
      if (error.code === 11000) {
        return res.status(409).json({ error: "already exists" });
      }
      break;
  }
  logger.error(error);
  return res.status(500).json({ error: "internal server error" });
};

// Reads the bearer token and stores its payload in req.auth.
// A missing token answers 401; a bad or expired one throws to the error handler.
const requireAuth = (req, res, next) => {
  const [scheme, token] = (req.get("Authorization") || "").split(" ");
  if (!token || scheme.toLowerCase() !== "bearer") {
    return res.status(401).json({ error: "token missing" });
  }
  req.auth = jwt.verify(token, config.SECRET);
  return next();
};

// Like requireAuth, and the token must belong to an administrator.
const requireAdmin = (req, res, next) =>
  requireAuth(req, res, () => {
    if (req.auth.role !== "admin") {
      return res.status(403).json({ error: "administrators only" });
    }
    return next();
  });

module.exports = { unknownEndpoint, errorHandler, requireAuth, requireAdmin };
