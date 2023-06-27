const mongoose = require("mongoose");

// Every test file starts from empty collections and closes the connection.
const clearDatabase = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

const useTestDatabase = () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connection.asPromise();
    }
  });
  beforeEach(clearDatabase);
  afterAll(() => mongoose.connection.close());
};

module.exports = { useTestDatabase, clearDatabase };
