const contactRouter = require("express").Router();
const emailValidator = require("email-validator");
const config = require("../utils/config");
const mailer = require("../utils/mailer");
const escapeHtml = require("../utils/escapeHtml");
const { authLimiter } = require("../utils/rateLimit");

const MESSAGE_MAX_LENGTH = 2000;

// The contact form only ever writes to the project's own address.
contactRouter.post("/", authLimiter, async (req, res) => {
  const email = String(req.body.email || "").trim();
  const message = String(req.body.message || "").trim();
  if (!emailValidator.validate(email)) {
    return res
      .status(400)
      .json({ error: "a valid e-mail address is required" });
  }
  if (!message || message.length > MESSAGE_MAX_LENGTH) {
    return res.status(400).json({
      error: `a message has 1 to ${MESSAGE_MAX_LENGTH} characters`,
    });
  }

  await mailer.sendMail({
    to: config.CONTACT_EMAIL,
    subject: "New message from the contact form",
    html: `<p>Sent by ${escapeHtml(email)}</p><p>${escapeHtml(message)}</p>`,
  });
  return res.json({ message: "message sent" });
});

module.exports = contactRouter;
