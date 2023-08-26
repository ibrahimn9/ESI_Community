const supertest = require("supertest");
const app = require("../app");
const Post = require("../models/post");
const User = require("../models/user");
const mailer = require("../utils/mailer");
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

describe("comment points", () => {
  test("the commenter and the author each earn a point", async () => {
    const { user: author } = await createUser();
    const { user: reader, auth } = await createUser();
    const post = await createPost({ user: author.id });

    await api
      .put(`/api/post/comment/${post.id}`)
      .set("Authorization", auth)
      .send({ comment: "merci" })
      .expect(200);

    expect((await User.findById(reader.id)).points).toBe(1);
    const savedAuthor = await User.findById(author.id);
    expect(savedAuthor.points).toBe(1);
    expect(savedAuthor.notifications[0].text).toBe(
      `${reader.name} commented on your post "Analyse 1 TD"`
    );
  });

  test("commenting on your own post earns one point and no notice", async () => {
    const { user, auth } = await createUser();
    const post = await createPost({ user: user.id });

    await api
      .put(`/api/post/comment/${post.id}`)
      .set("Authorization", auth)
      .send({ comment: "edit: solutions added" });

    const saved = await User.findById(user.id);
    expect(saved.points).toBe(1);
    expect(saved.notifications).toHaveLength(0);
  });
});

describe("comment validation", () => {
  test.each([
    ["an empty comment", ""],
    ["blank text", "   "],
    ["a comment that is not text", 42],
    ["a comment over 1000 characters", "a".repeat(1001)],
  ])("refuses %s", async (_, comment) => {
    const { auth } = await createUser();
    const post = await createPost();
    await api
      .put(`/api/post/comment/${post.id}`)
      .set("Authorization", auth)
      .send({ comment })
      .expect(400);
  });

  test("trims the text it stores", async () => {
    const { auth } = await createUser();
    const post = await createPost();
    const res = await api
      .put(`/api/post/comment/${post.id}`)
      .set("Authorization", auth)
      .send({ comment: "  merci  " })
      .expect(200);
    expect(res.body.text).toBe("merci");
  });

  test("answers 404 for an unknown post", async () => {
    const { auth } = await createUser();
    await api
      .put("/api/post/comment/64a1f0c2e4b0a1b2c3d4e5f6")
      .set("Authorization", auth)
      .send({ comment: "merci" })
      .expect(404);
  });
});

describe("votes", () => {
  test.each(["up", "down"])("%s needs a token", async (direction) => {
    const post = await createPost();
    await api.put(`/api/post/${direction}/${post.id}`).expect(401);
  });

  test("an up vote returns the post with its new score", async () => {
    const { user, auth } = await createUser();
    const post = await createPost();

    const res = await api
      .put(`/api/post/up/${post.id}`)
      .set("Authorization", auth)
      .expect(200);

    expect(res.body.up).toEqual([user.id]);
    expect(res.body.likes).toBe(1);
  });

  test("voting up twice answers and takes the vote back", async () => {
    const { auth } = await createUser();
    const post = await createPost();
    const url = `/api/post/up/${post.id}`;

    await api.put(url).set("Authorization", auth).expect(200);
    const res = await api.put(url).set("Authorization", auth).expect(200);

    expect(res.body.up).toEqual([]);
    expect(res.body.likes).toBe(0);
  });

  test("a down vote replaces an up vote", async () => {
    const { user, auth } = await createUser();
    const post = await createPost({ up: [] });
    await api.put(`/api/post/up/${post.id}`).set("Authorization", auth);

    const res = await api
      .put(`/api/post/down/${post.id}`)
      .set("Authorization", auth)
      .expect(200);

    expect(res.body.up).toEqual([]);
    expect(res.body.down).toEqual([user.id]);
    expect(res.body.likes).toBe(-1);
  });

  test("an up vote gives the author points and a notification", async () => {
    const { user: author } = await createUser();
    const { auth } = await createUser();
    const post = await createPost({ user: author.id });

    await api.put(`/api/post/up/${post.id}`).set("Authorization", auth);

    const saved = await User.findById(author.id);
    expect(saved.points).toBe(3);
    expect(saved.notifications[0].text).toMatch(/received an up vote/);
  });

  test("turning an up vote into a down vote takes the points back", async () => {
    const { user: author } = await createUser();
    const { auth } = await createUser();
    const post = await createPost({ user: author.id });

    await api.put(`/api/post/up/${post.id}`).set("Authorization", auth);
    await api.put(`/api/post/down/${post.id}`).set("Authorization", auth);

    expect((await User.findById(author.id)).points).toBe(-3);
  });

  test("voting on your own post earns nothing", async () => {
    const { user, auth } = await createUser();
    const post = await createPost({ user: user.id });

    await api.put(`/api/post/up/${post.id}`).set("Authorization", auth);

    const saved = await User.findById(user.id);
    expect(saved.points).toBe(0);
    expect(saved.notifications).toHaveLength(0);
  });

  test("an unknown post answers 404", async () => {
    const { auth } = await createUser();
    await api
      .put("/api/post/up/64a1f0c2e4b0a1b2c3d4e5f6")
      .set("Authorization", auth)
      .expect(404);
  });
});

describe("POST /api/post", () => {
  test("needs a token", async () => {
    await api.post("/api/post").expect(401);
  });

  const upload = (auth, fields = {}) =>
    api
      .post("/api/post")
      .set("Authorization", auth)
      .field("title", fields.title ?? "Algèbre 1 EMD")
      .field("description", "2022 exam with its solution")
      .field("year", "1CPI")
      .field("semester", "S1")
      .field("module", "Algèbre 1")
      .field("folder", "EMD")
      .field("tags", fields.tags ?? JSON.stringify(["emd", "2022"]))
      .attach("file", Buffer.from("%PDF-1.4 exam"), "emd.pdf");

  test("stores the file and creates the post", async () => {
    const { user, auth } = await createUser();

    const res = await upload(auth).expect(201);

    expect(res.body.title).toBe("Algèbre 1 EMD");
    expect(res.body.user).toBe(user.id);
    expect(res.body.tags).toEqual(["emd", "2022"]);
    expect(res.body.path).toMatchObject({ year: "1CPI", folder: "EMD" });
    expect(res.body.fileSize).toBe(13);
    expect(res.body.url).toMatch(/\/uploads\/.+\.pdf$/);
    expect((await User.findById(user.id)).posts).toEqual([res.body.id]);
  });

  test("e-mails the author's followers, with the title escaped", async () => {
    const { user, auth } = await createUser();
    const { user: follower } = await createUser({ folowing: [] });
    follower.folowing = [user.id];
    await follower.save();
    await createUser();
    const send = jest.spyOn(mailer, "sendMail").mockResolvedValue(null);

    await upload(auth, { title: "<b>EMD</b>" }).expect(201);

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].to).toBe(follower.email);
    expect(send.mock.calls[0][0].html).toContain("&lt;b&gt;EMD&lt;/b&gt;");
    send.mockRestore();
  });

  test("gives the author 5 points", async () => {
    const { user, auth } = await createUser();
    await upload(auth).expect(201);
    expect((await User.findById(user.id)).points).toBe(5);
  });

  test("refuses files that are not PDF or images", async () => {
    const { auth } = await createUser();
    const res = await api
      .post("/api/post")
      .set("Authorization", auth)
      .field("title", "script")
      .attach("file", Buffer.from("echo hi"), {
        filename: "run.sh",
        contentType: "application/x-sh",
      })
      .expect(400);
    expect(res.body.error).toBe("only PDF and image files are accepted");
  });

  test("refuses tags that are not a JSON array", async () => {
    const { auth } = await createUser();
    await upload(auth, { tags: "emd,2022" }).expect(400);
  });

  test("refuses a post without a file", async () => {
    const { auth } = await createUser();
    await api
      .post("/api/post")
      .set("Authorization", auth)
      .field("title", "no file")
      .expect(400);
  });
});

test("a new post is not yet in the shared database", async () => {
  const post = await createPost();
  expect(post.inserted).toBe(false);
});

describe("DELETE /api/post/:id", () => {
  test("lets the author delete the post", async () => {
    const { user, auth } = await createUser();
    const post = await createPost({ user: user.id });
    user.posts = [post.id];
    await user.save();

    await api
      .delete(`/api/post/${post.id}`)
      .set("Authorization", auth)
      .expect(204);

    expect(await Post.findById(post.id)).toBeNull();
    expect((await User.findById(user.id)).posts).toEqual([]);
  });

  test("refuses anyone else", async () => {
    const { user: author } = await createUser();
    const { auth } = await createUser();
    const post = await createPost({ user: author.id });

    await api
      .delete(`/api/post/${post.id}`)
      .set("Authorization", auth)
      .expect(403);
    expect(await Post.findById(post.id)).not.toBeNull();
  });
});

test("there is no open route to overwrite a post", async () => {
  const { auth } = await createUser();
  const post = await createPost();
  await api
    .put(`/api/post/${post.id}`)
    .set("Authorization", auth)
    .send({ likes: 1000 })
    .expect(404);
  expect((await Post.findById(post.id)).likes).toBe(0);
});

test("there is no open route to copy files into the database", async () => {
  await api
    .post("/api/post/upload")
    .send({ fileUrl: "https://drive.google.com/file/d/x/view" })
    .expect(404);
});

describe("GET /api/post", () => {
  test("lists the newest posts first", async () => {
    await createPost({ title: "older", createdAt: new Date("2023-01-01") });
    await createPost({ title: "newer", createdAt: new Date("2023-05-01") });
    const res = await api.get("/api/post").expect(200);
    expect(res.body.map((p) => p.title)).toEqual(["newer", "older"]);
  });

  test("filters on the document path and the author", async () => {
    const { user } = await createUser();
    await createPost({ title: "match", user: user.id });
    await createPost({
      title: "other year",
      user: user.id,
      path: { year: "2CPI", semester: "S1", module: "Analyse", folder: "TD" },
    });
    await createPost({ title: "other author" });

    const res = await api
      .get("/api/post")
      .query({ year: "1CPI", folder: "TD", user: user.id })
      .expect(200);
    expect(res.body.map((p) => p.title)).toEqual(["match"]);
  });

  test("ignores filters that are not plain text", async () => {
    await createPost();
    const res = await api.get("/api/post?year[$ne]=x").expect(200);
    expect(res.body).toHaveLength(1);
  });
});
