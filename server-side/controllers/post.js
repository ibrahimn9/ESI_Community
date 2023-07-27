const { requireAuth } = require("../utils/middleware");

const postRouter = require("express").Router();

const googleDrive = require("../utils/googleDrive");
const multerService = require("../utils/multerService");
const { google } = require("googleapis");

const Post = require("../models/post");
const { applyVote } = require("../utils/votes");
const reputation = require("../utils/reputation");
const documentDatabase = require("../utils/documentDatabase");
const User = require("../models/user");
const upload = require("../utils/upload_file_to_folder");

postRouter.get("/", async (req, res) => {
  const posts = await Post.find({});
  return res.json(posts.map((post) => post.toJSON()));
});

postRouter.get("/:id", (req, res, next) => {
  Post.findById(req.params.id)
    .then((returnedPost) => {
      if (returnedPost) {
        res.json(returnedPost);
      } else {
        res.status(404).end();
      }
    })
    .catch((error) => next(error));
});

postRouter.post(
  "/",
  requireAuth,
  multerService.upload.single("file"),
  async (req, res) => {
    const file = req.file;
    const {
      title,
      description,
      year,
      speciality,
      semester,
      module,
      folder,
      fileSize,
    } = req.body;
    const tags = JSON.parse(req.body.tags);

    try {
      if (!file) {
        return res.status(400).send("No file received.");
      }
      const decodedToken = req.auth;

      const user = await User.findById(decodedToken.id);
      const auth = googleDrive.authenticateGoogle();
      const response = await googleDrive.uploadToGoogleDrive(file, auth);
      multerService.deleteFile(file.path);
      const fileId = response.id;
      const driveService = google.drive({ version: "v3", auth });
      const fileMetadata = await driveService.files.get({
        fileId: fileId,
        fields: "webViewLink",
      });

      const fileUrl = fileMetadata.data.webViewLink;
      const post = new Post({
        title,
        description,
        tags,
        user: user._id.toString(),
        url: fileUrl,
        path: {
          year,
          speciality,
          semester,
          module,
          folder,
        },
        fileSize,
      });

      const savedPost = await post.save();
      let postId = savedPost._id.toString();
      user.posts = user.posts.concat(postId);
      await user.save();
      return res.status(201).send(savedPost);
    } catch (error) {
      console.log(error);
      return res.status(500).send("Server Error");
    }
  }
);

postRouter.put("/:id", async (req, res) => {
  const post = req.body;

  const updatedPost = await Post.findByIdAndUpdate(req.params.id, post, {
    new: true,
  });
  return res.json(updatedPost);
});

const COMMENT_MAX_LENGTH = 1000;

postRouter.put("/comment/:postId", requireAuth, async (req, res) => {
  const text =
    typeof req.body.comment === "string" ? req.body.comment.trim() : "";
  if (!text || text.length > COMMENT_MAX_LENGTH) {
    return res.status(400).json({
      error: `a comment has 1 to ${COMMENT_MAX_LENGTH} characters`,
    });
  }

  const user = await User.findById(req.auth.id);
  const post = await Post.findById(req.params.postId);
  if (!(user && post)) {
    return res.status(404).json({ error: "post not found" });
  }

  const comment = { user: req.auth.id, text };
  post.comments = post.comments.concat(comment);
  await post.save();

  // commenting earns a point; so does receiving a comment from someone else
  await reputation.award(req.auth.id, reputation.POINTS.comment);
  if (post.user && post.user !== req.auth.id) {
    await reputation.award(post.user, reputation.POINTS.comment, {
      postId: post.id,
      text: `${user.name} commented on your post "${post.title}"`,
    });
  }
  return res.status(200).json(comment);
});

postRouter.delete("/:id", requireAuth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    return res.status(404).json({ error: "post not found" });
  }
  if (post.user !== req.auth.id) {
    return res.status(403).json({ error: "only the author can delete a post" });
  }
  await Post.findByIdAndDelete(post.id);
  await User.updateOne({ _id: req.auth.id }, { $pull: { posts: post.id } });
  return res.status(204).end();
});

const vote = (direction) => async (req, res) => {
  const post = await Post.findById(req.params.postId);
  if (!post) {
    return res.status(404).json({ error: "post not found" });
  }
  const before = post.likes;
  const { up, down, likes } = applyVote(post, req.auth.id, direction);
  post.up = up;
  post.down = down;
  post.likes = likes;
  const saved = await post.save();
  await documentDatabase.insertIfPopular(saved);

  // the author earns points from the change of score, never from own votes
  if (post.user && post.user !== req.auth.id) {
    const upvoted = direction === "up" && up.includes(req.auth.id);
    await reputation.award(
      post.user,
      reputation.POINTS.upvote * (likes - before),
      upvoted
        ? {
            postId: post.id,
            text: `Your post "${post.title}" received an up vote (+${reputation.POINTS.upvote} points)`,
          }
        : undefined
    );
  }
  return res.json(saved);
};

postRouter.put("/up/:postId", requireAuth, vote("up"));
postRouter.put("/down/:postId", requireAuth, vote("down"));

postRouter.post("/upload", async (req, res) => {
  const classInput = req.body.classInput;
  const fileUrl = req.body.fileUrl;
  const semestere = req.body.semestere;
  const type = req.body.type;
  const module = req.body.module;
  try {
    const auth = upload.authenticateGoogle();
    const folderId = await upload.find_folder_by_name(
      classInput,
      semestere,
      module,
      type,
      auth
    );
    upload.uploadFileToDrive(fileUrl, folderId, auth);
    res.send("roh");
  } catch (error) {
    res.send("matrohch");
  }
});

module.exports = postRouter;
