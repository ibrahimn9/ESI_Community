const { missingSettings } = require("../utils/config");

describe("missingSettings", () => {
  test("names the required settings that are empty", () => {
    expect(missingSettings({ MONGODB_URI: "", SECRET: undefined })).toEqual([
      "MONGODB_URI",
      "SECRET",
    ]);
  });

  test("is empty when the database and the secret are set", () => {
    expect(
      missingSettings({ MONGODB_URI: "mongodb://db/esi", SECRET: "s" })
    ).toEqual([]);
  });
});
