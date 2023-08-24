const supertest = require("supertest");
const app = require("../app");
const Admin = require("../models/admin");
const Post = require("../models/post");
const { useTestDatabase } = require("./db");
const { createUser, createAdmin } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("POST /api/post/:id/report", () => {
  test("adds the post to the review list once, with the reason", async () => {
    await createAdmin();
    const { user: author } = await createUser();
    const { user: reporter, auth } = await createUser();
    const post = await Post.create({ title: "Off topic", user: author.id });
    const url = `/api/post/${post.id}/report`;

    await api
      .post(url)
      .set("Authorization", auth)
      .send({ reason: "not a course document" })
      .expect(200);
    await api.post(url).set("Authorization", auth).expect(200);

    const [entry, ...rest] = (await Admin.findOne({})).postsForCheck;
    expect(rest).toHaveLength(0);
    expect(entry).toMatchObject({
      id: post.id,
      title: "Off topic",
      user: author.id,
      reason: "not a course document",
      reportedBy: reporter.id,
    });
  });

  test("needs a token", async () => {
    const post = await Post.create({ title: "x" });
    await api.post(`/api/post/${post.id}/report`).expect(401);
  });

  test("answers 404 for an unknown post", async () => {
    await createAdmin();
    const { auth } = await createUser();
    await api
      .post("/api/post/64a1f0c2e4b0a1b2c3d4e5f6/report")
      .set("Authorization", auth)
      .expect(404);
  });

  test("refuses a reason over 500 characters", async () => {
    const { auth } = await createUser();
    const post = await Post.create({ title: "x" });
    await api
      .post(`/api/post/${post.id}/report`)
      .set("Authorization", auth)
      .send({ reason: "a".repeat(501) })
      .expect(400);
  });
});

test("the old route that stored any client object is gone", async () => {
  const { auth } = await createUser();
  await api
    .post("/api/admin/addToPostsForCheck")
    .set("Authorization", auth)
    .send({ post: { id: "x", title: "anything" } })
    .expect(404);
});
