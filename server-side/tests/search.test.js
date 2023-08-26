const supertest = require("supertest");
const app = require("../app");
const Post = require("../models/post");
const { useTestDatabase } = require("./db");

const api = supertest(app);
useTestDatabase();

const post = (title, fields = {}) =>
  Post.create({
    title,
    path: { year: "1CPI", semester: "S1", module: "Analyse", folder: "TD" },
    ...fields,
  });

describe("GET /api/post/search", () => {
  test("finds words in titles, descriptions and tags, any case", async () => {
    await post("Analyse TD 3");
    await post("Series", { description: "solutions de l'analyse" });
    await post("EMD", { tags: ["ANALYSE"] });
    await post("Algèbre");

    const res = await api.get("/api/post/search?q=analyse").expect(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items.map((p) => p.title).sort()).toEqual([
      "Analyse TD 3",
      "EMD",
      "Series",
    ]);
  });

  test("puts the best rated posts first and pages the results", async () => {
    await post("TD a", { likes: 1 });
    await post("TD b", { likes: 9 });
    await post("TD c", { likes: 5 });

    const first = await api.get("/api/post/search?q=td&limit=2").expect(200);
    expect(first.body.items.map((p) => p.title)).toEqual(["TD b", "TD c"]);
    expect(first.body).toMatchObject({ total: 3, page: 1, pages: 2 });

    const second = await api.get("/api/post/search?q=td&limit=2&page=2");
    expect(second.body.items.map((p) => p.title)).toEqual(["TD a"]);
  });

  test("treats special characters as text", async () => {
    await post("C++ (cours)");
    await post("C cours");
    const res = await api
      .get("/api/post/search")
      .query({ q: "c++ (" })
      .expect(200);
    expect(res.body.items.map((p) => p.title)).toEqual(["C++ (cours)"]);
  });

  test("combines the text with path filters", async () => {
    await post("TD 1");
    await post("TD 2", {
      path: { year: "2CPI", semester: "S1", module: "Analyse", folder: "TD" },
    });
    const res = await api.get("/api/post/search?q=td&year=2CPI");
    expect(res.body.items.map((p) => p.title)).toEqual(["TD 2"]);
  });
});
