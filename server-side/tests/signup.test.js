const supertest = require("supertest");
const app = require("../app");
const mailer = require("../utils/mailer");
const validator = require("../utils/validator");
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

  test("escapes the name taken from the address", async () => {
    const send = jest.spyOn(mailer, "sendMail").mockResolvedValue(null);
    await validator.confirmCode("a.<b>x</b>@esi-sba.dz");
    const html = send.mock.calls[0][0].html;
    send.mockRestore();
    expect(html).toContain("&lt;B&gt;X&lt;/B&gt;");
    expect(html).not.toContain("<B>");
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

describe("POST /api/user", () => {
  const signUp = (fields = {}) =>
    api
      .post("/api/user")
      .field("name", fields.name ?? "nadia")
      .field("email", fields.email ?? EMAIL)
      .field("password", fields.password ?? "secret2023")
      .field("class", fields.class ?? JSON.stringify({ class: 2 }));

  const confirm = async (email = EMAIL) => {
    const { code } = await requestCode(email);
    await api.post("/api/user/confirm_code").send({ email, code });
  };

  test("creates the account once the address is confirmed", async () => {
    await confirm();

    const res = await signUp().expect(201);
    expect(res.body.email).toBe(EMAIL);
    expect(res.body.class).toEqual({ class: 2, specialty: "" });
    expect(res.body.passwordHash).toBeUndefined();
    expect(await EmailCode.findOne({ email: EMAIL })).toBeNull();

    const login = await api
      .post("/api/user/login")
      .send({ email: EMAIL, password: "secret2023" })
      .expect(200);
    expect(login.body.token).toBeDefined();
  });

  test("refuses an address that was not confirmed", async () => {
    await requestCode();
    await signUp().expect(403);
  });

  test("keeps the picture through the storage driver", async () => {
    await confirm();
    const res = await signUp()
      .attach("file", Buffer.from("png"), "me.png")
      .expect(201);
    expect(res.body.pic).toMatch(/\/uploads\/.+\.png$/);
  });

  test.each([
    ["a weak password", { password: "short" }],
    ["a short username", { name: "ab" }],
    ["an unknown class", { class: JSON.stringify({ class: 9 }) }],
    ["another domain", { email: "nadia@gmail.com" }],
  ])("refuses %s", async (_, fields) => {
    await confirm();
    await signUp(fields).expect(400);
  });
});
