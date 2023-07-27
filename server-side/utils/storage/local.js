const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const config = require("../config");

// Keeps uploads on the API's disk and serves them under /uploads.
const save = async (file) => {
  await fs.mkdir(config.UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname || "").toLowerCase();
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await fs.copyFile(file.path, path.join(config.UPLOAD_DIR, name));
  const url = `${config.PUBLIC_API_URL}/uploads/${name}`;
  return { url, imageUrl: url };
};

module.exports = { save };
