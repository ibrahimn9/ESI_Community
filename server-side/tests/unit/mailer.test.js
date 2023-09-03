const logger = require("../../utils/logger");
const mailer = require("../../utils/mailer");

test("prints the text of an unsent e-mail outside production", async () => {
  const info = jest.spyOn(logger, "info").mockImplementation(() => {});
  await mailer.sendMail({
    to: "a.b@esi-sba.dz",
    subject: "Code",
    html: "<p>Your code</p><h3>123456</h3>",
  });
  expect(info).toHaveBeenCalledWith("Your code 123456");
  info.mockRestore();
});
