const escapeHtml = require("../../utils/escapeHtml");

test("escapes the characters that start markup", () => {
  expect(escapeHtml(`<img src=x onerror="alert('x')">&`)).toBe(
    "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;"
  );
});

test("turns missing values into an empty string", () => {
  expect(escapeHtml(undefined)).toBe("");
});
