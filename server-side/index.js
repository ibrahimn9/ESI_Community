const config = require("./utils/config");
const logger = require("./utils/logger");

const missing = config.missingSettings(config);
if (missing.length > 0) {
  logger.error(`missing settings: ${missing.join(", ")} (see .env.example)`);
  process.exit(1);
}

const app = require("./app");
const http = require("http");

const server = http.createServer(app);

server.listen(config.PORT, () => {
  logger.info(`Server running on port ${config.PORT}`);
});
