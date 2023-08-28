const bcrypt = require("bcrypt");
const Admin = require("../models/admin");
const { createAdmin } = require("../scripts/createAdmin");
const { useTestDatabase } = require("./db");

useTestDatabase();

test("creates the single admin document", async () => {
  await createAdmin("admin@esi-sba.dz", "moderator2023");
  const admins = await Admin.find({});
  expect(admins).toHaveLength(1);
  expect(admins[0].email).toBe("admin@esi-sba.dz");
  expect(await bcrypt.compare("moderator2023", admins[0].passwordHash)).toBe(
    true
  );
});

test("updates the same document when run again", async () => {
  await createAdmin("admin@esi-sba.dz", "moderator2023");
  await createAdmin("chief@esi-sba.dz", "newpassword2023");
  const admins = await Admin.find({});
  expect(admins).toHaveLength(1);
  expect(admins[0].email).toBe("chief@esi-sba.dz");
});

test("refuses a weak password", async () => {
  await expect(createAdmin("admin@esi-sba.dz", "weak")).rejects.toThrow(
    /8 to 25 characters/
  );
});
