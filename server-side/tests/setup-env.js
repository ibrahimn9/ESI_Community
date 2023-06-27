// Defaults for the test run; CI and developers can override them.
process.env.NODE_ENV = "test";
process.env.SECRET = process.env.SECRET || "test-secret";
process.env.TEST_MONGODB_URI =
  process.env.TEST_MONGODB_URI ||
  "mongodb://127.0.0.1:27017/esi_community_test";
