const { driveQueryValue } = require("../../utils/driveDatabase");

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
