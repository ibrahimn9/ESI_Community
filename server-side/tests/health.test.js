const db = require("../utils/database");
const supertest = require("supertest");
const app = require("../app");
const { useTestDatabase } = require("./db");

const api = supertest(app);
useTestDatabase();

test("reports a reachable database", async () => {
  const res = await api.get("/api/health").expect(200);
  expect(res.body).toEqual({ status: "ok", database: "up" });
});

test("answers 503 while the database is unreachable", async () => {
  const state = jest.spyOn(db, "isConnected").mockReturnValue(false);
  const res = await api.get("/api/health").expect(503);
  expect(res.body.database).toBe("down");
  state.mockRestore();
});
