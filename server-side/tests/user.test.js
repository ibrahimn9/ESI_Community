const supertest = require("supertest");
const app = require("../app");
const User = require("../models/user");
const { useTestDatabase } = require("./db");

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
