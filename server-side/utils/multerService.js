const os = require("os");
const multer = require("multer");

// Documents are shared as PDF files or pictures.
const ACCEPTED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

const fileFilter = (req, file, callback) => {
  if (ACCEPTED_TYPES.includes(file.mimetype)) {
    return callback(null, true);
  }
  const error = new Error("only PDF and image files are accepted");
  error.name = "MulterError";
  return callback(error);
};

// Files wait in the system temp folder until the storage driver keeps them.
const upload = multer({
  dest: os.tmpdir(),
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

module.exports = { upload, ACCEPTED_TYPES };
