const { requireAuth } = require("../utils/middleware");

const postRouter = require("express").Router();

const storage = require("../utils/storage");
const validator = require("../utils/validator");
const multerService = require("../utils/multerService");

const Post = require("../models/post");
const { applyVote } = require("../utils/votes");
const reputation = require("../utils/reputation");
const documentDatabase = require("../utils/documentDatabase");
const User = require("../models/user");
const Admin = require("../models/admin");

// Filters on the document path and the author, from the query string.
const PATH_FILTERS = ["year", "speciality", "semester", "module", "folder"];
const filtersFrom = (query) => {
  const filter = {};
  PATH_FILTERS.forEach((key) => {
    if (typeof query[key] === "string" && query[key]) {
      filter[`path.${key}`] = query[key];
    }
  });
  if (typeof query.user === "string" && query.user) {
    filter.user = query.user;
  }
  return filter;
};

postRouter.get("/", async (req, res) => {
  const posts = await Post.find(filtersFrom(req.query)).sort({ createdAt: -1 });
  return res.json(posts.map((post) => post.toJSON()));
});

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Searches titles, descriptions and tags, a page at a time.
postRouter.get("/search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const page = Math.max(Number(req.query.page) || 1, 1);

  const filter = filtersFrom(req.query);
  if (q) {
    const pattern = new RegExp(escapeRegExp(q), "i");
    filter.$or = [
      { title: pattern },
      { description: pattern },
      { tags: pattern },
    ];
  }

  const [items, total] = await Promise.all([
    Post.find(filter)
      .sort({ likes: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Post.countDocuments(filter),
  ]);
  return res.json({
    items,
    total,
    page,
    pages: Math.ceil(total / limit),
  });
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

// tags arrive as a JSON array in the multipart form
const parseTags = (raw) => {
  try {
    const tags = JSON.parse(raw || "[]");
    return Array.isArray(tags) ? tags.map(String) : null;
  } catch {
    return null;
  }
};

postRouter.post(
  "/",
  requireAuth,
  multerService.upload.single("file"),
  async (req, res) => {
    const { title, description, year, speciality, semester, module, folder } =
      req.body;
    if (!req.file) {
      return res.status(400).json({ error: "no file received" });
    }
    const tags = parseTags(req.body.tags);
    if (!tags) {
      return res.status(400).json({ error: "tags must be a JSON array" });
    }

    const user = await User.findById(req.auth.id);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }
    const { url } = await storage.save(req.file);

    const post = new Post({
      title,
      description,
      tags,
      user: user.id,
      url,
      path: { year, speciality, semester, module, folder },
      fileSize: req.file.size,
    });
    const savedPost = await post.save();

    user.posts = user.posts.concat(savedPost.id);
    user.points += reputation.POINTS.post;
    await user.save();
    await validator.notifyFollowers(user, savedPost);
    return res.status(201).json(savedPost);
  }
);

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

const REASON_MAX_LENGTH = 500;

// Puts the post in the moderators' review list, once.
postRouter.post("/:id/report", requireAuth, async (req, res) => {
  const reason = String(req.body.reason || "").trim();
  if (reason.length > REASON_MAX_LENGTH) {
    return res
      .status(400)
      .json({ error: `a reason has at most ${REASON_MAX_LENGTH} characters` });
  }
  const post = await Post.findById(req.params.id);
  if (!post) {
    return res.status(404).json({ error: "post not found" });
  }
  const admin = await Admin.findOne({});
  if (!admin) {
    return res.status(503).json({ error: "moderation is not set up" });
  }

  if (!admin.postsForCheck.some((p) => p.id === post.id)) {
    const { id, title, user, tags, createdAt } = post.toJSON();
    admin.postsForCheck = admin.postsForCheck.concat({
      id,
      title,
      user,
      tags,
      createdAt,
      reason,
      reportedBy: req.auth.id,
      reportedAt: new Date(),
    });
    await admin.save();
  }
  return res.json({ message: "post reported" });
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

module.exports = postRouter;
