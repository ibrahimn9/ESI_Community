const jwt = require("jsonwebtoken");
const User = require("../models/user");

let counter = 0;

// Creates a student and returns it with a valid bearer header.
const createUser = async (fields = {}) => {
  counter += 1;
  const user = await User.create({
    name: `student${counter}`,
    email: `s.student${counter}@esi-sba.dz`,
    passwordHash: "not-a-real-hash",
    class: { class: 2, specialty: "" },
    ...fields,
  });
  const token = jwt.sign(
    { email: user.email, id: user._id.toString() },
    process.env.SECRET
  );
  return { user, token, auth: `Bearer ${token}` };
};

module.exports = { createUser };
