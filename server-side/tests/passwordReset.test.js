const bcrypt = require("bcrypt");
const supertest = require("supertest");
const app = require("../app");
const mailer = require("../utils/mailer");
const User = require("../models/user");
const { useTestDatabase } = require("./db");
const { createUser } = require("./helpers");

const api = supertest(app);
useTestDatabase();

// the token is read from the link in the e-mail the API sends
const requestReset = async (email) => {
  const send = jest.spyOn(mailer, "sendMail").mockResolvedValue(null);
  const res = await api.post("/api/user/forgetedpassword").send({ email });
  const html = send.mock.calls[0]?.[0].html || "";
  send.mockRestore();
  return { res, token: html.match(/forget_password\/([0-9a-f]{64})/)?.[1] };
};

describe("password reset", () => {
  test("never returns the token in the response", async () => {
    const { user } = await createUser();
    const { res, token } = await requestReset(user.email);
    expect(res.status).toBe(200);
    expect(token).toBeDefined();
    expect(JSON.stringify(res.body)).not.toContain(token);
  });

  test("answers the same for an unknown address and sends nothing", async () => {
    const { res, token } = await requestReset("nobody@esi-sba.dz");
    expect(res.status).toBe(200);
    expect(token).toBeUndefined();
  });

  test("the e-mailed token changes the password once", async () => {
    const { user } = await createUser();
    const { token } = await requestReset(user.email);

    const check = await api.post("/api/user/forget_password").send({ token });
    expect(check.body).toEqual({ refused: false });

    await api
      .post("/api/user/change_password")
      .send({ token, password: "newsecret2023" })
      .expect(200);
    const saved = await User.findById(user.id);
    expect(await bcrypt.compare("newsecret2023", saved.passwordHash)).toBe(
      true
    );

    await api
      .post("/api/user/change_password")
      .send({ token, password: "another2023" })
      .expect(400);
  });

  test("refuses a wrong or expired token", async () => {
    const { user } = await createUser();
    const { token } = await requestReset(user.email);
    await User.updateOne(
      { _id: user.id },
      { resetTokenExpires: new Date(Date.now() - 1000) }
    );

    const check = await api.post("/api/user/forget_password").send({ token });
    expect(check.body).toEqual({ refused: true });
    await api
      .post("/api/user/change_password")
      .send({ token: "f".repeat(64), password: "newsecret2023" })
      .expect(400);
  });

  test("refuses a weak new password", async () => {
    const { user } = await createUser();
    const { token } = await requestReset(user.email);
    await api
      .post("/api/user/change_password")
      .send({ token, password: "weak" })
      .expect(400);
  });
});
