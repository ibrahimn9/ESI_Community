const supertest = require("supertest");
const app = require("../app");
const Post = require("../models/post");
const User = require("../models/user");
const { useTestDatabase } = require("./db");
const { createUser, createAdmin } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("GET /api/admin", () => {
  test("is closed to students", async () => {
    await createAdmin();
    const { auth } = await createUser();
    await api.get("/api/admin").set("Authorization", auth).expect(403);
  });

  test("returns the admin document to an admin", async () => {
    const { admin, auth } = await createAdmin();
    const res = await api
      .get("/api/admin")
      .set("Authorization", auth)
      .expect(200);
    expect(res.body.id).toBe(admin.id);
    expect(res.body.passwordHash).toBeUndefined();
  });
});

describe("POST /api/admin/sendNotification", () => {
  test("is closed to students", async () => {
    const { auth } = await createUser();
    await api
      .post("/api/admin/sendNotification")
      .set("Authorization", auth)
      .send({ message: "hello" })
      .expect(403);
  });

  test("notifies every user", async () => {
    const { auth } = await createAdmin();
    await createUser();
    await createUser();

    await api
      .post("/api/admin/sendNotification")
      .set("Authorization", auth)
      .send({ message: "exams start on Sunday" })
      .expect(200);

    const users = await User.find({});
    users.forEach((u) =>
      expect(u.notifications.map((n) => n.text)).toEqual([
        "exams start on Sunday",
      ])
    );
  });
});

describe("POST /api/admin/deletePost", () => {
  test("needs an admin token", async () => {
    await api.post("/api/admin/deletePost").send({ id: "x" }).expect(401);
  });

  test("removes the post and its id from its author", async () => {
    const { auth } = await createAdmin();
    const { user } = await createUser();
    const post = await Post.create({ title: "TD", user: user.id });
    user.posts = [post.id];
    await user.save();

    await api
      .post("/api/admin/deletePost")
      .set("Authorization", auth)
      .send({ id: post.id })
      .expect(200);

    expect(await Post.findById(post.id)).toBeNull();
    expect((await User.findById(user.id)).posts).toEqual([]);
  });
});

describe("POST /api/admin/deleteAccount", () => {
  test("removes the account and its posts and blacklists its address", async () => {
    const Admin = require("../models/admin");
    const { auth } = await createAdmin();
    const { user } = await createUser();
    await Post.create({ title: "TD", user: user.id });

    await api
      .post("/api/admin/deleteAccount")
      .set("Authorization", auth)
      .send({ id: user.id, email: "someone.else@esi-sba.dz" })
      .expect(200);

    expect(await User.findById(user.id)).toBeNull();
    expect(await Post.countDocuments({ user: user.id })).toBe(0);
    expect((await Admin.findOne({})).blackList).toEqual([user.email]);
  });

  test("answers 404 for an unknown account", async () => {
    const { auth } = await createAdmin();
    await api
      .post("/api/admin/deleteAccount")
      .set("Authorization", auth)
      .send({ id: "64a1f0c2e4b0a1b2c3d4e5f6" })
      .expect(404);
  });
});

describe("POST /api/admin/loginAdmin", () => {
  test("returns a token and the admin role", async () => {
    const bcrypt = require("bcrypt");
    const passwordHash = await bcrypt.hash("moderator2023", 4);
    await createAdmin({ passwordHash });

    const res = await api
      .post("/api/admin/loginAdmin")
      .send({ email: "admin@esi-sba.dz", password: "moderator2023" })
      .expect(200);

    expect(res.body.role).toBe("admin");
    expect(res.body.token).toBeDefined();
  });
});
