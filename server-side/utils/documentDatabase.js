const drive = require("./upload_file_to_folder");
const config = require("./config");
const logger = require("./logger");

// The shared database is a Drive folder tree: year / semester / module / folder.
const copyToDatabase = async (post) => {
  const auth = drive.authenticateGoogle();
  const { year, semester, module, folder } = post.path || {};
  const folderId = await drive.find_folder_by_name(
    year,
    semester,
    module,
    folder,
    auth
  );
  await drive.uploadFileToDrive(post.url, folderId);
};

// Copies a post once its score reaches the threshold. Never throws: a Drive
// failure is logged and the post stays a candidate for the next vote.
const insertIfPopular = async (post) => {
  if (post.inserted || post.likes < config.POPULAR_THRESHOLD) {
    return false;
  }
  try {
    await copyToDatabase(post);
    post.inserted = true;
    await post.save();
    return true;
  } catch (error) {
    logger.error("copying post to the database failed:", error.message);
    return false;
  }
};

module.exports = { insertIfPopular };
