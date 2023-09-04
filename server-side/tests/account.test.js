const bcrypt = require("bcrypt");
const supertest = require("supertest");
const app = require("../app");
const User = require("../models/user");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("POST /api/user/update_password", () => {
  const withPassword = async () =>
    createUser({ passwordHash: await bcrypt.hash("secret2023", 4) });

  test("changes the password when the current one is right", async () => {
    const { user, auth } = await withPassword();
    await api
      .post("/api/user/update_password")
      .set("Authorization", auth)
      .send({ currPassword: "secret2023", password: "better2024" })
      .expect(200);
    const saved = await User.findById(user.id);
    expect(await bcrypt.compare("better2024", saved.passwordHash)).toBe(true);
  });

  test("refuses a wrong current password", async () => {
    const { auth } = await withPassword();
    const res = await api
      .post("/api/user/update_password")
      .set("Authorization", auth)
      .send({ currPassword: "nope", password: "better2024" });
    expect(res.body.error).toBe("invalid password");
  });

  test("refuses a weak new password", async () => {
    const { auth } = await withPassword();
    await api
      .post("/api/user/update_password")
      .set("Authorization", auth)
      .send({ currPassword: "secret2023", password: "weak" })
      .expect(400);
  });
});

describe("GET /api/user/:id", () => {
  test("returns the user", async () => {
    const { user } = await createUser();
    const res = await api.get(`/api/user/${user.id}`).expect(200);
    expect(res.body.name).toBe(user.name);
  });

  test("answers 404 for an unknown user", async () => {
    await api.get("/api/user/64a1f0c2e4b0a1b2c3d4e5f6").expect(404);
  });
});

describe("sign-up checks", () => {
  test("verify-email tells whether a school address is free", async () => {
    const { user } = await createUser();
    const free = await api.post(
      "/api/user/verify-email?email=n.new@esi-sba.dz"
    );
    expect(free.body).toEqual({ valid: true, exist: false });
    const taken = await api
      .post("/api/user/verify-email")
      .query({ email: user.email });
    expect(taken.body).toEqual({ valid: true, exist: true });
  });

  test("verify-email answers without an address", async () => {
    const res = await api.post("/api/user/verify-email").expect(200);
    expect(res.body.valid).toBe(false);
  });

  test("verify-username lists the broken rules", async () => {
    const ok = await api.post("/api/user/verify-username?username=nadia");
    expect(ok.body).toEqual({ valid: true, errors: [] });
    const bad = await api.post("/api/user/verify-username?username=AB");
    expect(bad.body.valid).toBe(false);
  });
});
