const User = require("../models/user");

// Points a user earns from what others do with their content.
const POINTS = {
  upvote: 3,
  bookmark: 10,
  follow: 15,
  post: 5,
  comment: 1,
};

// Adds points (possibly negative) and an optional notification to a user.
const award = async (userId, points, notification) => {
  if (!userId || (!points && !notification)) {
    return;
  }
  const update = { $inc: { points } };
  if (notification) {
    update.$push = { notifications: notification };
  }
  await User.updateOne({ _id: userId }, update);
};

module.exports = { POINTS, award };
