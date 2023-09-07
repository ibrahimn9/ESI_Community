const emailValidator = require("email-validator");
const passwordValidator = require("password-validator");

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

module.exports = {
  verifyEmail,
  verifyPassword,
  verifyUsername,
};
