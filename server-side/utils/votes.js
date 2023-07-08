// Applies a vote and returns the new voter lists and score.
// Voting the same way twice takes the vote back; voting the other way
// replaces it. The score is always recounted from the lists.
const applyVote = ({ up = [], down = [] }, userId, direction) => {
  const same = direction === "up" ? up : down;
  const other = direction === "up" ? down : up;

  const nextSame = same.includes(userId)
    ? same.filter((id) => id !== userId)
    : same.concat(userId);
  const nextOther = other.filter((id) => id !== userId);

  const result =
    direction === "up"
      ? { up: nextSame, down: nextOther }
      : { up: nextOther, down: nextSame };
  return { ...result, likes: result.up.length - result.down.length };
};

module.exports = { applyVote };
