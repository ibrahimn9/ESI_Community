jest.mock("../utils/upload_file_to_folder", () => ({
  authenticateGoogle: jest.fn(() => "auth"),
  find_folder_by_name: jest.fn(async () => "folder-id"),
  uploadFileToDrive: jest.fn(async () => undefined),
}));

const drive = require("../utils/upload_file_to_folder");
const Post = require("../models/post");
const { insertIfPopular } = require("../utils/documentDatabase");
const { useTestDatabase } = require("./db");

useTestDatabase();
beforeEach(() => jest.clearAllMocks());

const createPost = (likes, fields = {}) =>
  Post.create({
    title: "Analyse 1 EMD",
    url: "https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view",
    path: { year: "1CPI", semester: "S1", module: "Analyse", folder: "EMD" },
    likes,
    ...fields,
  });

test("copies a post that reaches the threshold into its folder", async () => {
  const post = await createPost(30);

  expect(await insertIfPopular(post)).toBe(true);

  expect(drive.find_folder_by_name).toHaveBeenCalledWith(
    "1CPI",
    "S1",
    "Analyse",
    "EMD",
    "auth"
  );
  expect(drive.uploadFileToDrive).toHaveBeenCalledWith(post.url, "folder-id");
  expect((await Post.findById(post.id)).inserted).toBe(true);
});

test("leaves a post below the threshold alone", async () => {
  const post = await createPost(29);
  expect(await insertIfPopular(post)).toBe(false);
  expect(drive.uploadFileToDrive).not.toHaveBeenCalled();
});

test("never copies a post twice", async () => {
  const post = await createPost(40, { inserted: true });
  expect(await insertIfPopular(post)).toBe(false);
  expect(drive.uploadFileToDrive).not.toHaveBeenCalled();
});

test("keeps the post a candidate when Drive fails", async () => {
  drive.find_folder_by_name.mockRejectedValueOnce(new Error("no folder"));
  const post = await createPost(30);

  expect(await insertIfPopular(post)).toBe(false);
  expect((await Post.findById(post.id)).inserted).toBe(false);
});
