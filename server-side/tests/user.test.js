const supertest = require("supertest");
const app = require("../app");
const User = require("../models/user");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("GET /api/user", () => {
  test("lists users without their password hash", async () => {
    await User.create({
      name: "amina",
      email: "a.amina@esi-sba.dz",
      passwordHash: "hash",
    });

    const res = await api.get("/api/user").expect(200);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].email).toBe("a.amina@esi-sba.dz");
    expect(res.body[0].passwordHash).toBeUndefined();
    expect(res.body[0].id).toBeDefined();
  });
});

describe("POST /api/user/verify-password", () => {
  test("accepts a long password with digits and lowercase letters", async () => {
    const res = await api
      .post("/api/user/verify-password")
      .send({ password: "secret2023" })
      .expect(200);
    expect(res.body).toEqual({ valid: true, errors: [] });
  });

  test("lists the rules a weak password breaks", async () => {
    const res = await api
      .post("/api/user/verify-password")
      .send({ password: "abc" })
      .expect(200);
    expect(res.body.valid).toBe(false);
    expect(res.body.errors).toEqual(expect.arrayContaining(["min", "digits"]));
  });
});

describe("POST /api/user/deletenotifications", () => {
  test("needs a token", async () => {
    await api.post("/api/user/deletenotifications").expect(401);
  });

  test("clears the notifications of the signed-in user", async () => {
    const { user, auth } = await createUser({
      notifications: [{ postId: "p1", text: "new comment" }],
    });

    await api
      .post("/api/user/deletenotifications")
      .set("Authorization", auth)
      .expect(200);

    const saved = await User.findById(user.id);
    expect(saved.notifications).toHaveLength(0);
  });
});

describe("POST /api/user/verify-token", () => {
  test("returns the payload of a valid token", async () => {
    const { user, auth } = await createUser();
    const res = await api
      .post("/api/user/verify-token")
      .set("Authorization", auth)
      .expect(200);
    expect(res.body.id).toBe(user.id);
  });

  test("answers 401 for an invalid token", async () => {
    await api
      .post("/api/user/verify-token")
      .set("Authorization", "Bearer nope")
      .expect(401);
  });
});

test("there is no open route to overwrite a user", async () => {
  const { user, auth } = await createUser();
  await api
    .put(`/api/user/${user.id}`)
    .set("Authorization", auth)
    .send({ points: 100000 })
    .expect(404);
  expect((await User.findById(user.id)).points).toBe(0);
});

test("users cannot write notifications for each other", async () => {
  const { auth } = await createUser();
  const { user: other } = await createUser();
  await api
    .put(`/api/user/add_notification/${other.id}`)
    .set("Authorization", auth)
    .send({ text: "fake" })
    .expect(404);
  expect((await User.findById(other.id)).notifications).toHaveLength(0);
});

test("there is no open route to send e-mails", async () => {
  await api
    .post("/api/user/send-message")
    .send({ message: { subject: "s", text: "t" }, emails: ["a@b.c"] })
    .expect(404);
});

describe("DELETE /api/user/:id", () => {
  test("deletes your own account and its posts", async () => {
    const Post = require("../models/post");
    const { user, auth } = await createUser();
    await Post.create({ title: "TD", user: user.id });

    await api
      .delete(`/api/user/${user.id}`)
      .set("Authorization", auth)
      .expect(204);

    expect(await User.findById(user.id)).toBeNull();
    expect(await Post.countDocuments({ user: user.id })).toBe(0);
  });

  test("refuses to delete someone else's account", async () => {
    const { auth } = await createUser();
    const { user: other } = await createUser();
    await api
      .delete(`/api/user/${other.id}`)
      .set("Authorization", auth)
      .expect(403);
    expect(await User.findById(other.id)).not.toBeNull();
  });

  test("needs a token", async () => {
    const { user } = await createUser();
    await api.delete(`/api/user/${user.id}`).expect(401);
  });
});
