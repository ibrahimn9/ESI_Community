const userRouter = require("express").Router();
const bcrypt = require("bcrypt");
const validator = require("../utils/validator");
const jwt = require("jsonwebtoken");
const config = require("../utils/config");
const { requireAuth } = require("../utils/middleware");
const reputation = require("../utils/reputation");

const googleDrive = require("../utils/googleDrive");
const multerService = require("../utils/multerService");
const { google } = require("googleapis");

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

userRouter.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({ error: "user not found" });
  }
  // the account's documents go with it
  await Post.deleteMany({ user: user.id });
  await User.findByIdAndRemove(id);
  return res.status(204).end();
});

userRouter.post("/", multerService.upload.single("file"), async (req, res) => {
  const body = req.body;
  const file = req.file;

  if (!body.name || !body.password || !body.email || !body.class) {
    return res.status(400).json({ error: "name or email or pwd missing" });
  }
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
  const pic = fileUrl.match(/\/d\/(.+?)\/view/)[1];

  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(body.password, saltRounds);

  const user = new User({
    name: body.name,
    email: body.email,
    passwordHash,
    class: JSON.parse(body.class),
    pic,
  });

  const savedUser = await user.save();
  res.json(savedUser);
});

userRouter.post(
  "/update_profile",
  requireAuth,
  multerService.upload.single("file"),
  async (req, res) => {
    const body = req.body;
    const file = req.file;

    const decodedToken = req.auth;

    const user = await User.findById(decodedToken.id);

    let pic;

    if (file) {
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
      pic = fileUrl.match(/\/d\/(.+?)\/view/)[1];
    }

    user.name = body.name || user.name;
    user.pic = pic || user.pic;
    user.brandColor = body.brandColor || user.brandColor;
    user.bio = body.bio || user.bio;

    const savedUser = await user.save();
    res.json(savedUser);
  }
);

userRouter.post("/update_password", requireAuth, async (req, res) => {
  const body = req.body;

  const decodedToken = req.auth;
  const user = await User.findById(decodedToken.id);

  const passwordCorrect = await bcrypt.compare(
    body.currPassword,
    user.passwordHash
  );

  if (!passwordCorrect) {
    return res.json({
      error: "invalid password",
    });
  }

  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(body.password, saltRounds);

  user.passwordHash = passwordHash;

  const savedUser = await user.save();
  res.json(savedUser);
});

userRouter.post("/change_password", async (req, res) => {
  const body = req.body;

  const user = await User.findOne({ email: emailReq });

  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(body.password, saltRounds);

  user.passwordHash = passwordHash;

  const savedUser = await user.save();
  return res.json(savedUser);
});

userRouter.put("/:id", (req, res, next) => {
  const user = req.body;

  User.findByIdAndUpdate(req.params.id, user, {
    new: true,
    runValidators: true,
    context: "qurey",
  })
    .then((updatedUser) => {
      res.json(updatedUser);
    })
    .catch((error) => next(error));
});

userRouter.post("/verify-email", async (req, res) => {
  const { email } = req.query;
  const { valid, exist } = await validator.verifyEmail(email);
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

let confirmationCode;
userRouter.post("/confirm_email", async (req, res) => {
  const { email } = req.body;
  confirmationCode = await validator.confirmCode(email);
  return res.status(200);
});

userRouter.post("/confirm_code", async (req, res) => {
  const { code } = req.body;
  const codeNumber = parseInt(code);
  const isValid = confirmationCode === codeNumber;
  return res.json({
    valid: isValid,
  });
});

userRouter.post("/login", async (req, res) => {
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

userRouter.post("/send-message", (req, res) => {
  const { message, emails } = req.body;
  validator.sendMessage(message, emails);
  res.status(200).json({ message: "message sent successfully" });
});

userRouter.post("/deletenotifications", requireAuth, async (req, res) => {
  const decodedToken = req.auth;

  const user = await User.findById(decodedToken.id);

  user.notifications = [];
  await user.save();
  return res.json({ message: "deleted successfully" });
});

userRouter.put("/add_notification/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  const notification = req.body;

  const user = await User.findById(id);

  user.notifications = user.notifications.concat(notification);
  await user.save();
  return res.json({ message: "added successfully" });
});

let tokenorg;
let emailReq;
userRouter.post("/forgetedpassword", async (req, res) => {
  const { email } = req.body;
  emailReq = email;
  console.log(emailReq);
  tokenorg = await validator.forgetPassword(email);
  return res.json({ tokenorg });
});

userRouter.post("/forget_password", async (req, res) => {
  const { token } = req.body;

  if (token !== tokenorg) {
    return res.json({ refused: true });
  } else {
    tokenorg = null;
    return res.json({ refused: false });
  }
});

module.exports = userRouter;
