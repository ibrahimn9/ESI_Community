const mongoose = require("mongoose");

// A sign-up confirmation code, one per address. Only its hash is stored.
const emailCodeSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  // MongoDB removes the document once this date is past
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

module.exports = mongoose.model("EmailCode", emailCodeSchema);
