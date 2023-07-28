const fs = require("fs/promises");
const path = require("path");
const supertest = require("supertest");
const app = require("../app");
const config = require("../utils/config");
const { useTestDatabase } = require("./db");

const api = supertest(app);
useTestDatabase();

test("serves files kept by the local storage driver", async () => {
  await fs.mkdir(config.UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(config.UPLOAD_DIR, "served.txt"), "hello");

  const res = await api.get("/uploads/served.txt").expect(200);
  expect(res.text).toBe("hello");
});
