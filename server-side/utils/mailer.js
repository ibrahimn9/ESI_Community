const nodemailer = require("nodemailer");
const config = require("./config");
const logger = require("./logger");

// SMTP settings come from the environment; without them, messages are only
// written to the log so the app still runs in development.
const createTransport = () => {
  if (!config.SMTP_HOST) {
    return nodemailer.createTransport({ jsonTransport: true });
  }
  return nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    auth: config.SMTP_USER
      ? { user: config.SMTP_USER, pass: config.SMTP_PASSWORD }
      : undefined,
  });
};

const transporter = createTransport();

// Never throws: a mail failure is logged and must not break the request.
const sendMail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: config.MAIL_FROM,
      to,
      subject,
      html,
    });
    if (!config.SMTP_HOST) {
      logger.info("mail not sent (no SMTP_HOST):", subject, "->", to);
      // in development the text is printed, so codes and links can be used
      if (process.env.NODE_ENV !== "production") {
        logger.info(
          html
            .replace(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g, "$2 ($1)")
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
        );
      }
    }
    return info;
  } catch (error) {
    logger.error("sending mail failed:", error.message);
    return null;
  }
};

module.exports = { sendMail };
