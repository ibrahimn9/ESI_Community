const express = require("express");
const supertest = require("supertest");
const { createAuthLimiter } = require("../../utils/rateLimit");

test("answers 429 once the limit is reached", async () => {
  const app = express();
  app.post("/login", createAuthLimiter(2), (req, res) => res.json({}));
  const api = supertest(app);

  await api.post("/login").expect(200);
  await api.post("/login").expect(200);
  const res = await api.post("/login").expect(429);
  expect(res.body.error).toMatch(/too many attempts/);
});
