const Post = require("../models/post");
const User = require("../models/user");
const { seed } = require("../scripts/seed");
const { useTestDatabase } = require("./db");

useTestDatabase();

test("creates students with documents, votes and follows", async () => {
  expect(await seed()).toBe(5);

  const posts = await Post.find({});
  expect(posts).toHaveLength(6);
  posts.forEach((p) => {
    expect(p.url).toMatch(/\/uploads\/.+\.pdf$/);
    expect(p.likes).toBe(p.up.length);
  });
  const amina = await User.findOne({ name: "amina" });
  expect(amina.folowers).toHaveLength(4);
  expect(amina.posts).toHaveLength(2);
});

test("refuses to run in production", async () => {
  process.env.NODE_ENV = "production";
  await expect(seed()).rejects.toThrow(/production/);
  process.env.NODE_ENV = "test";
});
