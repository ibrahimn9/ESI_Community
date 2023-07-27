const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const config = require("../../utils/config");
const storage = require("../../utils/storage");

const tempUpload = async (name, content) => {
  const file = path.join(os.tmpdir(), `upload-${Date.now()}-${name}`);
  await fs.writeFile(file, content);
  return { path: file, originalname: name };
};

describe("local storage", () => {
  test("keeps the file and returns its public address", async () => {
    const file = await tempUpload("TD 1.PDF", "%PDF-1.4");

    const { url, imageUrl } = await storage.save(file);

    expect(url).toMatch(
      new RegExp(`^${config.PUBLIC_API_URL}/uploads/\\d+-[0-9a-f]{12}\\.pdf$`)
    );
    expect(imageUrl).toBe(url);
    const stored = path.join(config.UPLOAD_DIR, path.basename(url));
    expect(await fs.readFile(stored, "utf8")).toBe("%PDF-1.4");
  });

  test("removes the temporary upload", async () => {
    const file = await tempUpload("notes.png", "png");
    await storage.save(file);
    await expect(fs.access(file.path)).rejects.toThrow();
  });
});
