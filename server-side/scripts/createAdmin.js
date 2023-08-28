// Creates the moderator account, or changes its password.
// Usage: npm run create-admin -- <email> <password>
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const config = require("../utils/config");
const { verifyPassword } = require("../utils/validator");
const Admin = require("../models/admin");

const createAdmin = async (email, password) => {
  if (!email || !password) {
    throw new Error("usage: npm run create-admin -- <email> <password>");
  }
  if (verifyPassword(password).length > 0) {
    throw new Error(
      "the password needs 8 to 25 characters with digits and lowercase letters"
    );
  }
  const passwordHash = await bcrypt.hash(password, 10);
  // there is a single admin document: it also holds the review list
  const admin = await Admin.findOneAndUpdate(
    {},
    { email, passwordHash },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return admin;
};

if (require.main === module) {
  const [email, password] = process.argv.slice(2);
  mongoose
    .connect(config.MONGODB_URI)
    .then(() => createAdmin(email, password))
    .then((admin) => console.log(`admin ready: ${admin.email}`))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.connection.close());
}

module.exports = { createAdmin };
