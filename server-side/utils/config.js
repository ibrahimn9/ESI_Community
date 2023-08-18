require("dotenv").config();
const path = require("path");

const PORT = Number(process.env.PORT || 3001);
const SECRET = process.env.SECRET;
// lifetime of login tokens (a number of seconds or a string such as "7d")
const TOKEN_TTL = process.env.TOKEN_TTL || "7d";
// tests run against their own database
const MONGODB_URI =
  process.env.NODE_ENV === "test"
    ? process.env.TEST_MONGODB_URI
    : process.env.MONGODB_URI;
// where uploaded files go: "drive" (Google Drive) or "local" (the API's disk)
const STORAGE_DRIVER =
  process.env.STORAGE_DRIVER ||
  (process.env.DRIVE_UPLOAD_FOLDER_ID ? "drive" : "local");
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "uploads");
// public address of the API, used in links to local uploads
const PUBLIC_API_URL = process.env.PUBLIC_API_URL || `http://localhost:${PORT}`;
// Google service account key used to store uploaded files on Drive
const DRIVE_KEY_FILE = process.env.DRIVE_KEY_FILE || "./googlekey.json";
const DRIVE_UPLOAD_FOLDER_ID = process.env.DRIVE_UPLOAD_FOLDER_ID;
// key of the account that owns the shared document database on Drive
const DATABASE_DRIVE_KEY_FILE =
  process.env.DATABASE_DRIVE_KEY_FILE || DRIVE_KEY_FILE;
// address of the web app, used in links sent by e-mail
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
// score from which a post is copied to the shared Drive database
const POPULAR_THRESHOLD = Number(process.env.POPULAR_THRESHOLD || 30);
// outgoing mail
const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASSWORD = process.env.SMTP_PASSWORD;
const MAIL_FROM =
  process.env.MAIL_FROM || "ESI Community <no-reply@esi-community.local>";
const REQUIRED = ["MONGODB_URI", "SECRET"];

// Names of the required settings that are missing.
const missingSettings = (values) => REQUIRED.filter((key) => !values[key]);

// address that receives the contact form
const CONTACT_EMAIL =
  process.env.CONTACT_EMAIL || "contact@esi-community.local";

// requests per 15 minutes and address on the sign-in, code and reset routes
const AUTH_RATE_LIMIT = Number(process.env.AUTH_RATE_LIMIT || 20);

module.exports = {
  MONGODB_URI,
  SECRET,
  TOKEN_TTL,
  PORT,
  STORAGE_DRIVER,
  UPLOAD_DIR,
  PUBLIC_API_URL,
  DRIVE_KEY_FILE,
  DRIVE_UPLOAD_FOLDER_ID,
  DATABASE_DRIVE_KEY_FILE,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASSWORD,
  MAIL_FROM,
  CONTACT_EMAIL,
  AUTH_RATE_LIMIT,
  CLIENT_URL,
  POPULAR_THRESHOLD,
  missingSettings,
};
