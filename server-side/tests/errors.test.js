const supertest = require("supertest");
const app = require("../app");
const { useTestDatabase } = require("./db");

const api = supertest(app);
useTestDatabase();

test("an unknown endpoint answers 404 in JSON", async () => {
  const res = await api.get("/api/nothing-here").expect(404);
  expect(res.body).toEqual({ error: "unknown endpoint" });
});

test("a malformed id answers 400", async () => {
  const res = await api.get("/api/user/not-an-id").expect(400);
  expect(res.body).toEqual({ error: "malformatted id" });
});
