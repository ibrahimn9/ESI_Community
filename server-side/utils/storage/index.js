const fs = require("fs/promises");
const config = require("../config");
const logger = require("../logger");

const drivers = {
  drive: () => require("./drive"),
  local: () => require("./local"),
};

// Stores a file received by multer and removes the temporary copy.
// Resolves to { url, imageUrl }: a link to the document and one to show it.
const save = async (file) => {
  const driver = drivers[config.STORAGE_DRIVER];
  if (!driver) {
    throw new Error(`unknown storage driver "${config.STORAGE_DRIVER}"`);
  }
  try {
    return await driver().save(file);
  } finally {
    await fs.unlink(file.path).catch((error) => {
      logger.error("removing a temporary upload failed:", error.message);
    });
  }
};

module.exports = { save };
