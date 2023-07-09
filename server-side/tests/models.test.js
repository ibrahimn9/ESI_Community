const User = require("../models/user");
const { useTestDatabase } = require("./db");

useTestDatabase();

describe("User model", () => {
  test("requires a name, an e-mail and a password hash", async () => {
    await expect(User.create({})).rejects.toThrow(
      /name.*required|email.*required|passwordHash.*required/
    );
  });

  test("refuses a name shorter than 4 characters", async () => {
    await expect(
      User.create({ name: "abc", email: "a.abc@esi-sba.dz", passwordHash: "h" })
    ).rejects.toThrow(/name/);
  });
});
