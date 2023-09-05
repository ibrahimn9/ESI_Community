const config = require("./utils/config");
const logger = require("./utils/logger");

const missing = config.missingSettings(config);
if (missing.length > 0) {
  logger.error(`missing settings: ${missing.join(", ")} (see .env.example)`);
  process.exit(1);
}

const http = require("http");
const mongoose = require("mongoose");
const app = require("./app");

const server = http.createServer(app);

server.listen(config.PORT, () => {
  logger.info(`Server running on port ${config.PORT}`);
});

// Finish the requests in progress, then close the database connection.
const shutdown = (signal) => {
  logger.info(`${signal} received, shutting down`);
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
  // give up after 10 seconds
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
