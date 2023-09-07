const userRouter = require("express").Router();
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const validator = require("../utils/validator");
const emails = require("../utils/emails");
const jwt = require("jsonwebtoken");
const config = require("../utils/config");
const { requireAuth } = require("../utils/middleware");
const { authLimiter } = require("../utils/rateLimit");
const reputation = require("../utils/reputation");
const emailCodes = require("../utils/emailCodes");
const storage = require("../utils/storage");

const multerService = require("../utils/multerService");

const User = require("../models/user");
const Post = require("../models/post");

userRouter.get("/", async (req, res) => {
  const users = await User.find({});
  return res.json(users.map((user) => user.toJSON()));
});

userRouter.get("/:id", (req, res, next) => {
  User.findById(req.params.id)
    .then((returnedUser) => {
      if (returnedUser) {
        res.json(returnedUser);
      } else {
        res.status(404).end();
      }
    })
    .catch((error) => next(error));
});

userRouter.delete("/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  if (id !== req.auth.id && req.auth.role !== "admin") {
    return res.status(403).json({ error: "you can only delete your account" });
  }
  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({ error: "user not found" });
  }
  // the account's documents go with it
  await Post.deleteMany({ user: user.id });
  await User.findByIdAndRemove(id);
  return res.status(204).end();
});

// class arrives as JSON in the multipart form: { class: 1..5, specialty }
const parseClass = (raw) => {
  try {
    const value = JSON.parse(raw);
    const year = Number(value?.class);
    return Number.isInteger(year) && year >= 1 && year <= 5
      ? { class: year, specialty: String(value.specialty || "") }
      : null;
  } catch {
    return null;
  }
};

userRouter.post("/", multerService.upload.single("file"), async (req, res) => {
  const { name, password, email } = req.body;
  const studentClass = parseClass(req.body.class);
  if (!name || !password || !email || !studentClass) {
    return res
      .status(400)
      .json({ error: "name, email, password and class are required" });
  }

  const { valid, exist } = await validator.verifyEmail(email);
  if (!valid || exist) {
    return res.status(400).json({ error: "this address cannot sign up" });
  }
  if (!(await emailCodes.isVerified(email))) {
    return res.status(403).json({ error: "confirm your e-mail address first" });
  }
  if (validator.verifyUsername(name).length > 0) {
    return res.status(400).json({ error: "invalid username" });
  }
  if (validator.verifyPassword(password).length > 0) {
    return res.status(400).json({ error: "password too weak" });
  }

  const pic = req.file ? (await storage.save(req.file)).imageUrl : undefined;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = new User({
    name,
    email,
    passwordHash,
    class: studentClass,
    pic,
  });
  const savedUser = await user.save();
  await emailCodes.consume(email);
  return res.status(201).json(savedUser);
});

userRouter.post(
  "/update_profile",
  requireAuth,
  multerService.upload.single("file"),
  async (req, res) => {
    const { name, brandColor, bio } = req.body;
    const user = await User.findById(req.auth.id);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }
    if (name && validator.verifyUsername(name).length > 0) {
      return res.status(400).json({ error: "invalid username" });
    }

    if (req.file) {
      user.pic = (await storage.save(req.file)).imageUrl;
    }
    user.name = name || user.name;
    user.brandColor = brandColor || user.brandColor;
    user.bio = bio || user.bio;

    const savedUser = await user.save();
    return res.json(savedUser);
  }
);

userRouter.post("/update_password", requireAuth, async (req, res) => {
  const { currPassword, password } = req.body;
  const user = await User.findById(req.auth.id);
  if (!user) {
    return res.status(404).json({ error: "user not found" });
  }

  const passwordCorrect = await bcrypt.compare(
    String(currPassword || ""),
    user.passwordHash
  );
  if (!passwordCorrect) {
    return res.json({ error: "invalid password" });
  }
  if (validator.verifyPassword(String(password || "")).length > 0) {
    return res.status(400).json({ error: "password too weak" });
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  const savedUser = await user.save();
  return res.json(savedUser);
});

userRouter.post("/verify-email", async (req, res) => {
  const { valid, exist } = await validator.verifyEmail(
    String(req.query.email || "")
  );
  return res.json({
    valid,
    exist,
  });
});

userRouter.post("/verify-password", (req, res) => {
  const { password } = req.body;
  const arrayOfErrors = validator.verifyPassword(password);
  const isValid = arrayOfErrors.length === 0;
  return res.json({
    valid: isValid,
    errors: arrayOfErrors,
  });
});

userRouter.post("/verify-username", async (req, res) => {
  const { username } = req.query;
  const arrayOfErrors = await validator.verifyUsername(username);
  const isValid = arrayOfErrors.length === 0;
  return res.json({
    valid: isValid,
    errors: arrayOfErrors,
  });
});

userRouter.post("/confirm_email", authLimiter, async (req, res) => {
  const { email } = req.body;
  const { valid, exist } = await validator.verifyEmail(String(email || ""));
  if (!valid || exist) {
    return res.status(400).json({ error: "this address cannot sign up" });
  }
  await emails.sendConfirmationCode(email);
  return res.status(200).json({ message: "code sent" });
});

userRouter.post("/confirm_code", authLimiter, async (req, res) => {
  const { email, code } = req.body;
  const valid = await emailCodes.verify(
    String(email || ""),
    String(code || "")
  );
  return res.json({ valid });
});

userRouter.post("/login", authLimiter, async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  const passwordCorrect =
    user === null ? false : await bcrypt.compare(password, user.passwordHash);

  if (!(user && passwordCorrect)) {
    return res.json({
      error: "invalid email or password",
    });
  }

  const userForToken = {
    email: user.email,
    id: user._id,
  };

  const token = jwt.sign(userForToken, config.SECRET, {
    expiresIn: config.TOKEN_TTL,
  });
  res.status(200).json({ token, email: user.email, id: user._id });
});

userRouter.post("/verify-token", requireAuth, (req, res) => {
  return res.json(req.auth);
});

userRouter.put("/follow/:userId", requireAuth, async (req, res) => {
  const { userId } = req.params;
  if (userId === req.auth.id) {
    return res.status(400).json({ error: "you cannot follow yourself" });
  }

  const user = await User.findById(req.auth.id);
  const userToFollow = await User.findById(userId);
  if (!(user && userToFollow)) {
    return res.status(404).json({ error: "user not found" });
  }

  if (!user.folowing.includes(userId)) {
    user.folowing = user.folowing.concat(userId);
    userToFollow.folowers = userToFollow.folowers.concat(req.auth.id);
    await user.save();
    await userToFollow.save();
    await reputation.award(userId, reputation.POINTS.follow, {
      text: `${user.name} started following you (+${reputation.POINTS.follow} points)`,
    });
  }

  return res.status(200).json({ message: "Followed user successfully" });
});

userRouter.put("/unfollow/:userId", requireAuth, async (req, res) => {
  const { userId } = req.params;
  const user = await User.findById(userId);
  const unfollower = await User.findById(req.auth.id);
  if (!(user && unfollower)) {
    return res.status(404).json({ error: "user not found" });
  }

  if (unfollower.folowing.includes(userId)) {
    user.folowers = user.folowers.filter((id) => id !== req.auth.id);
    unfollower.folowing = unfollower.folowing.filter((id) => id !== userId);
    await user.save();
    await unfollower.save();
    await reputation.award(userId, -reputation.POINTS.follow);
  }

  return res.status(200).json({ message: "Unfollowed user successfully" });
});

userRouter.put("/mark/:postId", requireAuth, async (req, res) => {
  const { postId } = req.params;
  const post = await Post.findById(postId);
  if (!post) {
    return res.status(404).json({ error: "post not found" });
  }

  const user = await User.findById(req.auth.id);
  if (!user.bookmarks.includes(postId)) {
    user.bookmarks = user.bookmarks.concat(postId);
    await user.save();
    if (post.user && post.user !== req.auth.id) {
      await reputation.award(post.user, reputation.POINTS.bookmark, {
        postId,
        text: `Your post "${post.title}" was bookmarked (+${reputation.POINTS.bookmark} points)`,
      });
    }
  }
  return res.status(200).json({ message: "marked post successfully" });
});

userRouter.put("/unmark/:postId", requireAuth, async (req, res) => {
  const { postId } = req.params;
  const user = await User.findById(req.auth.id);
  if (user.bookmarks.includes(postId)) {
    user.bookmarks = user.bookmarks.filter((id) => id !== postId);
    await user.save();
    const post = await Post.findById(postId);
    if (post?.user && post.user !== req.auth.id) {
      await reputation.award(post.user, -reputation.POINTS.bookmark);
    }
  }
  return res.status(200).json({ message: "unmarked post successfully" });
});

userRouter.post("/deletenotifications", requireAuth, async (req, res) => {
  const decodedToken = req.auth;

  const user = await User.findById(decodedToken.id);

  user.notifications = [];
  await user.save();
  return res.json({ message: "deleted successfully" });
});

const RESET_TTL_MS = 60 * 60 * 1000;
const hashToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

// The user holding this unexpired reset token, or null.
const userForResetToken = (token) =>
  User.findOne({
    resetTokenHash: hashToken(token),
    resetTokenExpires: { $gt: new Date() },
  });

// Always answers the same way, so the route does not reveal who has an account.
userRouter.post("/forgetedpassword", authLimiter, async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || "") });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.resetTokenHash = hashToken(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_TTL_MS);
    await user.save();
    await emails.sendPasswordReset(user.email, token);
  }
  return res.json({
    message: "if the address has an account, a link was sent",
  });
});

userRouter.post("/forget_password", authLimiter, async (req, res) => {
  const user = await userForResetToken(req.body.token);
  return res.json({ refused: !user });
});

userRouter.post("/change_password", authLimiter, async (req, res) => {
  const { token, password } = req.body;
  const user = await userForResetToken(token);
  if (!user) {
    return res.status(400).json({ error: "this link is invalid or expired" });
  }
  if (validator.verifyPassword(String(password || "")).length > 0) {
    return res.status(400).json({ error: "password too weak" });
  }
  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  return res.json({ message: "password changed" });
});

module.exports = userRouter;
