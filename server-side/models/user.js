const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  // same bounds as the sign-up username check
  name: { type: String, required: true, minlength: 4, maxlength: 20 },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  class: { class: Number, specialty: String },
  pic: String,
  points: { type: Number, default: 0 },
  folowers: [String],
  folowing: [String],
  bookmarks: [String],
  posts: [String],
  bio: String,
  brandColor: String,
  notifications: [{ postId: String, text: String }],
  // password reset: hash of the single-use token and its expiry
  resetTokenHash: String,
  resetTokenExpires: Date,
});

userSchema.set("toJSON", {
  transform: (document, returnedObject) => {
    returnedObject.id = returnedObject._id.toString();
    delete returnedObject._id;
    delete returnedObject.__v;
    delete returnedObject.passwordHash;
    delete returnedObject.resetTokenHash;
    delete returnedObject.resetTokenExpires;
  },
});

module.exports = mongoose.model("User", userSchema);
