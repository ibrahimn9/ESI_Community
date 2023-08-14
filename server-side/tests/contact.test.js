const supertest = require("supertest");
const app = require("../app");
const config = require("../utils/config");
const mailer = require("../utils/mailer");
const { useTestDatabase } = require("./db");

const api = supertest(app);
useTestDatabase();

let send;
beforeEach(() => {
  send = jest.spyOn(mailer, "sendMail").mockResolvedValue(null);
});
afterEach(() => send.mockRestore());

test("sends the message to the project address only", async () => {
  await api
    .post("/api/contact")
    .send({ email: "visitor@example.com", message: "<b>hello</b>" })
    .expect(200);

  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0].to).toBe(config.CONTACT_EMAIL);
  expect(send.mock.calls[0][0].html).toContain("&lt;b&gt;hello&lt;/b&gt;");
});

test.each([
  ["an invalid address", { email: "nope", message: "hi" }],
  ["an empty message", { email: "visitor@example.com", message: " " }],
  [
    "a message over 2000 characters",
    { email: "visitor@example.com", message: "a".repeat(2001) },
  ],
])("refuses %s", async (_, body) => {
  await api.post("/api/contact").send(body).expect(400);
  expect(send).not.toHaveBeenCalled();
});
