// Defaults for the test run; CI and developers can override them.
process.env.NODE_ENV = "test";
process.env.SECRET = process.env.SECRET || "test-secret";
process.env.TEST_MONGODB_URI =
  process.env.TEST_MONGODB_URI ||
  "mongodb://127.0.0.1:27017/esi_community_test";
// uploads are kept on disk, in a temporary folder
process.env.STORAGE_DRIVER = "local";
process.env.UPLOAD_DIR = require("path").join(
  require("os").tmpdir(),
  "esi-community-test-uploads"
);
// the rate limit is tested on its own
process.env.AUTH_RATE_LIMIT = "10000";
