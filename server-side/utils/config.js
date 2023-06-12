require("dotenv").config();

const PORT = process.env.PORT;
const SECRET = process.env.SECRET;
const MONGODB_URI = process.env.MONGODB_URI
const USER_URI = process.env.USER_URI
const POST_URI = process.env.POST_URI
// Google service account key used to store uploaded files on Drive
const DRIVE_KEY_FILE = process.env.DRIVE_KEY_FILE || "./googlekey.json";
const DRIVE_UPLOAD_FOLDER_ID = process.env.DRIVE_UPLOAD_FOLDER_ID;
// key of the account that owns the shared document database on Drive
const DATABASE_DRIVE_KEY_FILE = process.env.DATABASE_DRIVE_KEY_FILE || DRIVE_KEY_FILE;
module.exports = {
  MONGODB_URI,
  USER_URI,
  POST_URI,
  SECRET,
  PORT,
  DRIVE_KEY_FILE,
  DRIVE_UPLOAD_FOLDER_ID,
  DATABASE_DRIVE_KEY_FILE,
};