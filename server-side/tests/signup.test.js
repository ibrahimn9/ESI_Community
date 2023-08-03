const supertest = require("supertest");
const app = require("../app");
const mailer = require("../utils/mailer");
const EmailCode = require("../models/emailCode");
const { useTestDatabase } = require("./db");
const { createUser, createAdmin } = require("./helpers");

const api = supertest(app);
useTestDatabase();

const EMAIL = "n.nadia@esi-sba.dz";

// the code is read from the e-mail the API sends
const requestCode = async (email = EMAIL) => {
  const send = jest.spyOn(mailer, "sendMail").mockResolvedValue(null);
  const res = await api.post("/api/user/confirm_email").send({ email });
  const html = send.mock.calls[0]?.[0].html || "";
  send.mockRestore();
  return { res, code: html.match(/<h3>(\d{6})<\/h3>/)?.[1] };
};

describe("POST /api/user/confirm_email", () => {
  test("sends a 6-digit code and stores only its hash", async () => {
    const { res, code } = await requestCode();

    expect(res.status).toBe(200);
    expect(code).toMatch(/^\d{6}$/);
    const record = await EmailCode.findOne({ email: EMAIL });
    expect(record.codeHash).not.toContain(code);
  });

  test.each([
    ["another domain", "someone@gmail.com"],
    ["an empty address", ""],
  ])("refuses %s", async (_, email) => {
    const { res } = await requestCode(email);
    expect(res.status).toBe(400);
  });

  test("refuses an address that already has an account", async () => {
    const { user } = await createUser();
    const { res } = await requestCode(user.email);
    expect(res.status).toBe(400);
  });

  test("refuses a blacklisted address", async () => {
    await createAdmin({ blackList: [EMAIL] });
    const { res } = await requestCode();
    expect(res.status).toBe(400);
  });
});

describe("POST /api/user/confirm_code", () => {
  test("accepts the code sent to the same address", async () => {
    const { code } = await requestCode();
    const res = await api
      .post("/api/user/confirm_code")
      .send({ email: EMAIL, code })
      .expect(200);
    expect(res.body).toEqual({ valid: true });
  });

  test("a code is only valid for its own address", async () => {
    const { code } = await requestCode();
    await requestCode("o.other@esi-sba.dz");
    const res = await api
      .post("/api/user/confirm_code")
      .send({ email: "o.other@esi-sba.dz", code });
    expect(res.body.valid).toBe(false);
  });

  test("locks the code after five wrong guesses", async () => {
    const { code } = await requestCode();
    for (let i = 0; i < 5; i += 1) {
      await api
        .post("/api/user/confirm_code")
        .send({ email: EMAIL, code: "000000" });
    }
    const res = await api
      .post("/api/user/confirm_code")
      .send({ email: EMAIL, code });
    expect(res.body.valid).toBe(false);
  });

  test("refuses an expired code", async () => {
    const { code } = await requestCode();
    await EmailCode.updateOne(
      { email: EMAIL },
      { expiresAt: new Date(Date.now() - 1000) }
    );
    const res = await api
      .post("/api/user/confirm_code")
      .send({ email: EMAIL, code });
    expect(res.body.valid).toBe(false);
  });
});
