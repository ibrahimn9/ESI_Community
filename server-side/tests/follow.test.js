const supertest = require("supertest");
const app = require("../app");
const User = require("../models/user");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("PUT /api/user/follow/:userId", () => {
  test("records the follow on both users", async () => {
    const { user: me, auth } = await createUser();
    const { user: other } = await createUser();

    await api
      .put(`/api/user/follow/${other.id}`)
      .set("Authorization", auth)
      .expect(200);

    expect((await User.findById(me.id)).folowing).toEqual([other.id]);
    expect((await User.findById(other.id)).folowers).toEqual([me.id]);
  });

  test("gives the followed user points and a notification", async () => {
    const { user: me, auth } = await createUser();
    const { user: other } = await createUser();

    await api.put(`/api/user/follow/${other.id}`).set("Authorization", auth);

    const saved = await User.findById(other.id);
    expect(saved.points).toBe(15);
    expect(saved.notifications[0].text).toBe(
      `${me.name} started following you (+15 points)`
    );
  });

  test("does not count the same follow twice", async () => {
    const { auth } = await createUser();
    const { user: other } = await createUser();
    const url = `/api/user/follow/${other.id}`;

    await api.put(url).set("Authorization", auth).expect(200);
    await api.put(url).set("Authorization", auth).expect(200);

    expect((await User.findById(other.id)).folowers).toHaveLength(1);
  });

  test("refuses to follow yourself", async () => {
    const { user, auth } = await createUser();
    await api
      .put(`/api/user/follow/${user.id}`)
      .set("Authorization", auth)
      .expect(400);
  });

  test("answers 404 for an unknown user", async () => {
    const { auth } = await createUser();
    await api
      .put("/api/user/follow/64a1f0c2e4b0a1b2c3d4e5f6")
      .set("Authorization", auth)
      .expect(404);
  });
});

describe("PUT /api/user/unfollow/:userId", () => {
  test("removes the follow from both users", async () => {
    const { user: me, auth } = await createUser();
    const { user: other } = await createUser();
    await api.put(`/api/user/follow/${other.id}`).set("Authorization", auth);

    await api
      .put(`/api/user/unfollow/${other.id}`)
      .set("Authorization", auth)
      .expect(200);

    expect((await User.findById(me.id)).folowing).toEqual([]);
    expect((await User.findById(other.id)).folowers).toEqual([]);
  });

  test("takes the follow points back only once", async () => {
    const { auth } = await createUser();
    const { user: other } = await createUser();
    await api.put(`/api/user/follow/${other.id}`).set("Authorization", auth);
    expect((await User.findById(other.id)).points).toBe(15);

    await api.put(`/api/user/unfollow/${other.id}`).set("Authorization", auth);
    await api.put(`/api/user/unfollow/${other.id}`).set("Authorization", auth);

    expect((await User.findById(other.id)).points).toBe(0);
  });
});
