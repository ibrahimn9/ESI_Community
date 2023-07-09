const mongoose = require("mongoose");

// Every test file starts from empty collections and closes the connection.
const clearDatabase = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

const useTestDatabase = () => {
  beforeAll(async () => {
    // the app opens the connection; tests that skip the app open it here
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.TEST_MONGODB_URI);
    } else if (mongoose.connection.readyState !== 1) {
      await mongoose.connection.asPromise();
    }
  });
  beforeEach(clearDatabase);
  afterAll(() => mongoose.connection.close());
};

module.exports = { useTestDatabase, clearDatabase };
