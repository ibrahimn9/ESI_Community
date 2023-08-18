const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const adminRouter = require("express").Router();

const config = require("../utils/config");
const { requireAuth, requireAdmin } = require("../utils/middleware");
const { authLimiter } = require("../utils/rateLimit");

const Admin = require("../models/admin");
const Post = require("../models/post");
const User = require("../models/user");

adminRouter.get("/", requireAdmin, async (req, res) => {
  const admin = await Admin.findOne({});
  return res.json(admin);
});

adminRouter.post("/loginAdmin", authLimiter, async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email });
  const passwordCorrect =
    admin === null ? false : await bcrypt.compare(password, admin.passwordHash);

  if (!(admin && passwordCorrect)) {
    return res.json({ error: "invalid email or password" });
  }
  const userForToken = {
    email: admin.email,
    id: admin._id,
    role: "admin",
  };

  const token = jwt.sign(userForToken, config.SECRET, {
    expiresIn: config.TOKEN_TTL,
  });
  res.status(200).json({ token, email: admin.email, id: admin._id });
});

adminRouter.post("/addToPostsForCheck", requireAuth, async (req, res) => {
  const { post } = req.body;
  const admin = await Admin.findOne({});
  admin.postsForCheck = admin.postsForCheck.concat({ ...post });
  await admin.save();
  return res.status(200).json({ message: "post added to admin succeffuly" });
});

adminRouter.post("/deletePost", requireAdmin, async (req, res) => {
  const { id } = req.body;
  const post = await Post.findById(id);
  const user = await User.findById(post.user);
  user.posts = user.posts.filter((postId) => postId !== id);
  const admin = await Admin.findOne({});
  admin.postsForCheck = admin.postsForCheck.filter((elm) => elm.id !== id);
  await admin.save();
  await user.save();
  await Post.findByIdAndDelete(id);
  return res.json({ message: "post deleted succeffuly" });
});

adminRouter.post("/deleteAccount", requireAdmin, async (req, res) => {
  const { id, email } = req.body;
  const admin = await Admin.findOne({});

  const user = await User.findById(id);
  if (!user) {
    return res.json({ message: "there is no user" });
  }
  const posts = user.posts;
  posts.map(async (postId) => await Post.findByIdAndDelete(postId));
  admin.blackList = admin.blackList.concat(email);
  admin.postsForCheck = admin.postsForCheck.filter((p) => p.user !== user.id);
  await User.findByIdAndRemove(id);
  await admin.save();
  return res.json({ message: "account deleted" });
});

adminRouter.post("/sendNotification", requireAdmin, async (req, res) => {
  const { message } = req.body;
  const users = await User.find({});
  for (let i = 0; i < users.length; i++) {
    users[i].notifications = users[i].notifications.concat({ text: message });
    await users[i].save();
  }

  return res.json({ message: "message saved to users" });
});

module.exports = adminRouter;
