const supertest = require("supertest");
const app = require("../app");
const Post = require("../models/post");
const User = require("../models/user");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("bookmarks", () => {
  test("a post is bookmarked once however often it is marked", async () => {
    const { user, auth } = await createUser();
    const post = await Post.create({ title: "EMD 2022" });
    const url = `/api/user/mark/${post.id}`;

    await api.put(url).set("Authorization", auth).expect(200);
    await api.put(url).set("Authorization", auth).expect(200);

    expect((await User.findById(user.id)).bookmarks).toEqual([post.id]);
  });

  test("marking an unknown post answers 404", async () => {
    const { auth } = await createUser();
    await api
      .put("/api/user/mark/64a1f0c2e4b0a1b2c3d4e5f6")
      .set("Authorization", auth)
      .expect(404);
  });

  test("unmarking removes the bookmark", async () => {
    const { user, auth } = await createUser();
    const post = await Post.create({ title: "EMD 2022" });
    await api.put(`/api/user/mark/${post.id}`).set("Authorization", auth);

    await api
      .put(`/api/user/unmark/${post.id}`)
      .set("Authorization", auth)
      .expect(200);

    expect((await User.findById(user.id)).bookmarks).toEqual([]);
  });
});
