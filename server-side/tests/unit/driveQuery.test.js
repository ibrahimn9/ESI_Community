const { driveQueryValue } = require("../../utils/upload_file_to_folder");

test("escapes quotes, as in module names like Système d'exploitation", () => {
  expect(driveQueryValue("Système d'exploitation")).toBe(
    "Système d\\'exploitation"
  );
});

test("escapes backslashes before quotes", () => {
  expect(driveQueryValue("a\\' or name contains '")).toBe(
    "a\\\\\\' or name contains \\'"
  );
});
