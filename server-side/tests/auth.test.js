const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const supertest = require("supertest");
const app = require("../app");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

describe("POST /api/user/login", () => {
  test("returns a token that expires", async () => {
    const passwordHash = await bcrypt.hash("secret2023", 4);
    const { user } = await createUser({ passwordHash });

    const res = await api
      .post("/api/user/login")
      .send({ email: user.email, password: "secret2023" })
      .expect(200);

    const payload = jwt.verify(res.body.token, process.env.SECRET);
    expect(payload.id).toBe(user.id);
    expect(payload.exp - payload.iat).toBe(7 * 24 * 60 * 60);
  });

  test("refuses a wrong password", async () => {
    const passwordHash = await bcrypt.hash("secret2023", 4);
    const { user } = await createUser({ passwordHash });

    const res = await api
      .post("/api/user/login")
      .send({ email: user.email, password: "wrong" });

    expect(res.body.token).toBeUndefined();
    expect(res.body.error).toBe("invalid email or password");
  });
});
