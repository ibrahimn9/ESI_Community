const crypto = require("crypto");
const EmailCode = require("../models/emailCode");

const CODE_TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const hash = (code) =>
  crypto.createHash("sha256").update(String(code)).digest("hex");

// Creates a new 6-digit code for the address, replacing any earlier one.
const issue = async (email) => {
  const code = crypto.randomInt(100000, 1000000);
  await EmailCode.findOneAndUpdate(
    { email },
    {
      codeHash: hash(code),
      attempts: 0,
      verified: false,
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    },
    { upsert: true }
  );
  return code;
};

// Checks a code. Wrong guesses are counted and the code locks after five.
const verify = async (email, code) => {
  const record = await EmailCode.findOne({ email });
  if (
    !record ||
    record.expiresAt <= new Date() ||
    record.attempts >= MAX_ATTEMPTS
  ) {
    return false;
  }
  if (record.codeHash !== hash(code)) {
    record.attempts += 1;
    await record.save();
    return false;
  }
  record.verified = true;
  await record.save();
  return true;
};

// True when the address confirmed its code and the code has not expired.
const isVerified = async (email) =>
  Boolean(
    await EmailCode.exists({
      email,
      verified: true,
      expiresAt: { $gt: new Date() },
    })
  );

// Removes the code once the account exists.
const consume = (email) => EmailCode.deleteOne({ email });

module.exports = {
  issue,
  verify,
  isVerified,
  consume,
  hash,
  CODE_TTL_MS,
  MAX_ATTEMPTS,
};
