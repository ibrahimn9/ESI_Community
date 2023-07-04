const supertest = require("supertest");
const app = require("../app");
const Post = require("../models/post");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

const createPost = (fields = {}) =>
  Post.create({
    title: "Analyse 1 TD",
    description: "Exercises with solutions",
    url: "https://drive.google.com/file/d/abc/view",
    path: { year: "1CPI", semester: "S1", module: "Analyse", folder: "TD" },
    ...fields,
  });

describe("PUT /api/post/comment/:postId", () => {
  test("needs a token", async () => {
    const post = await createPost();
    await api
      .put(`/api/post/comment/${post.id}`)
      .send({ comment: "thanks" })
      .expect(401);
  });

  test("adds the comment of the signed-in user", async () => {
    const { user, auth } = await createUser();
    const post = await createPost();

    const res = await api
      .put(`/api/post/comment/${post.id}`)
      .set("Authorization", auth)
      .send({ comment: "thanks" })
      .expect(200);

    expect(res.body).toEqual({ user: user.id, text: "thanks" });
    const saved = await Post.findById(post.id);
    expect(saved.comments).toHaveLength(1);
  });
});

describe("votes", () => {
  test.each(["up", "down"])("%s needs a token", async (direction) => {
    const post = await createPost();
    await api.put(`/api/post/${direction}/${post.id}`).expect(401);
  });
});

describe("POST /api/post", () => {
  test("needs a token", async () => {
    await api.post("/api/post").expect(401);
  });
});
