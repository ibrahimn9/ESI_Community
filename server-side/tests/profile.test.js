const supertest = require("supertest");
const app = require("../app");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("POST /api/user/update_profile", () => {
  test("needs a token", async () => {
    await api.post("/api/user/update_profile").expect(401);
  });

  test("updates the name, bio, colour and picture", async () => {
    const { auth } = await createUser();

    const res = await api
      .post("/api/user/update_profile")
      .set("Authorization", auth)
      .field("name", "nadia")
      .field("bio", "2CP student")
      .field("brandColor", "#3c87f0")
      .attach("file", Buffer.from("png"), "me.png")
      .expect(200);

    expect(res.body).toMatchObject({
      name: "nadia",
      bio: "2CP student",
      brandColor: "#3c87f0",
    });
    expect(res.body.pic).toMatch(/\/uploads\/.+\.png$/);
  });

  test("keeps the fields that are not sent", async () => {
    const { user, auth } = await createUser({ bio: "hello" });
    const res = await api
      .post("/api/user/update_profile")
      .set("Authorization", auth)
      .field("brandColor", "#000000")
      .expect(200);
    expect(res.body.bio).toBe("hello");
    expect(res.body.name).toBe(user.name);
  });

  test("refuses an invalid username", async () => {
    const { auth } = await createUser();
    await api
      .post("/api/user/update_profile")
      .set("Authorization", auth)
      .field("name", "ab")
      .expect(400);
  });
});
