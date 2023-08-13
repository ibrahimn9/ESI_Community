const emailValidator = require("email-validator");
const passwordValidator = require("password-validator");
const mailer = require("./mailer");
const emailCodes = require("./emailCodes");
const config = require("./config");
const escapeHtml = require("./escapeHtml");

const User = require("../models/user");
const Admin = require("../models/admin");

const verifyEmail = async (email) => {
  const isValid = emailValidator.validate(email);
  const domain = email.split("@")[1];
  const isEmailSchoolDomin = domain === "esi-sba.dz";
  const userEmail = await User.findOne({ email });

  const admin = await Admin.findOne({});
  const isInBlackList = Boolean(admin?.blackList?.includes(email));

  const IsExist = userEmail ? true : false;
  return {
    valid: isValid && isEmailSchoolDomin && !isInBlackList,
    exist: IsExist,
  };
};

const verifyPassword = (password) => {
  const passwordSchema = new passwordValidator();
  passwordSchema.is().min(8).is().max(25).has().digits().has().lowercase();
  return passwordSchema.validate(password, { list: true });
};

const verifyUsername = (username) => {
  const usernameSchema = new passwordValidator();
  usernameSchema.is().min(4).is().max(20).has().lowercase();
  return usernameSchema.validate(username, { list: true });
};

const confirmCode = async (email) => {
  const confirmationCode = await emailCodes.issue(email);
  const username = email.substring(email.indexOf(".") + 1, email.indexOf("@"));
  await mailer.sendMail({
    to: email,
    subject: "Email Confirmation for ESI Community",
    html: `<p>Dear ${username.toUpperCase()}</p>
           <p>Thank you for signing up for ESI COMMUNITY Before you can start using our service, we need to confirm your email address. </p>
           <p>Please enter the following confirmation code in the appropriate field on our ESI COMMUNIY</p>
           <h3>${confirmationCode}</h3>
           <p>If you did not sign up for ESI Community please disregard this email</p>
           <p>Thank you for choosing ESI Community!</p>
           <p>Best regards,</p>`,
  });
  return confirmationCode;
};

const sendMessage = (message, emails) => {
  emails.forEach((email) => {
    mailer.sendMail({
      to: email,
      subject: message.subject,
      html: message.text,
    });
  });
};

const forgetPassword = async (email, token) => {
  await mailer.sendMail({
    to: email,
    subject: "Change password for ESI-Community ",
    html: `<h2> ESI-Community </h2>
              <h1> Reset password </h1>
              <p>A password change has been requested for your account. If this was you, please use the </br>
              link below to reset your password </p>
              <a href="${config.CLIENT_URL}/forget_password/${token}">Reset Password</a>`,
  });
};

// Tells the followers of an author about a new document.
const notifyFollowers = async (author, post) => {
  const followers = await User.find({ folowing: author.id }, "email");
  const name = escapeHtml(author.name.toUpperCase());
  const title = escapeHtml(post.title);
  await Promise.all(
    followers.map((follower) =>
      mailer.sendMail({
        to: follower.email,
        subject: `${author.name.toUpperCase()} posted a new document`,
        html: `<p>Hi</p>
            <p>${name}, who you follow on ESI Community, has posted a new document titled <b>"${title}"</b>.</p>
            <p><a href="${config.CLIENT_URL}/post_detail/${post.id}">Open it</a> and leave a comment if you have any feedback.</p>
            <p>ESI Community</p>`,
      })
    )
  );
};

module.exports = {
  notifyFollowers,
  verifyEmail,
  verifyPassword,
  verifyUsername,
  confirmCode,
  sendMessage,
  forgetPassword,
};
