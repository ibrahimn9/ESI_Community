import api, { savedToken } from "./api";

const run = (config) => api.interceptors.request.handlers[0].fulfilled(config);
const blankConfig = () => ({ headers: {} });

afterEach(() => window.localStorage.clear());

test("reads the token saved at login", () => {
  window.localStorage.setItem("loggedUser", JSON.stringify({ token: "abc" }));
  expect(savedToken()).toBe("abc");
});

test("has no token when nobody is logged in", () => {
  expect(savedToken()).toBeUndefined();
});

test("ignores a broken saved value", () => {
  window.localStorage.setItem("loggedUser", "{not json");
  expect(savedToken()).toBeUndefined();
});

test("adds the saved token to each request", () => {
  window.localStorage.setItem("loggedUser", JSON.stringify({ token: "abc" }));
  expect(run(blankConfig()).headers.Authorization).toBe("Bearer abc");
});

test("keeps a header the call set itself", () => {
  window.localStorage.setItem("loggedUser", JSON.stringify({ token: "abc" }));
  const config = { headers: { Authorization: "Bearer other" } };
  expect(run(config).headers.Authorization).toBe("Bearer other");
});

test("sends no header when logged out", () => {
  expect(run(blankConfig()).headers.Authorization).toBeUndefined();
});

test("points at the local API by default", () => {
  expect(api.defaults.baseURL).toBe("http://localhost:3001/api");
});
