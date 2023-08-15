const supertest = require("supertest");
const app = require("../app");
const { useTestDatabase } = require("./db");

const api = supertest(app);
useTestDatabase();

test("responses carry security headers", async () => {
  const res = await api.get("/api/post");
  expect(res.headers["x-content-type-options"]).toBe("nosniff");
  expect(res.headers["x-powered-by"]).toBeUndefined();
  expect(res.headers["cross-origin-resource-policy"]).toBe("cross-origin");
});
