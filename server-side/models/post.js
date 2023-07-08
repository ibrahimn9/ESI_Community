const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    url: String,
    user: String,
    likes: { type: Number, default: 0 },
    comments: [Object],
    tags: [String],
    up: [String],
    down: [String],
    path: {
      year: String,
      speciality: String,
      semester: String,
      module: String,
      folder: String,
    },
    fileSize: Number,
    // set once the document is copied to the shared Drive database
    inserted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

postSchema.set("toJSON", {
  transform: (document, returnedObject) => {
    returnedObject.id = returnedObject._id.toString();
    delete returnedObject._id;
    delete returnedObject.__v;
  },
});

module.exports = mongoose.model("Post", postSchema);
