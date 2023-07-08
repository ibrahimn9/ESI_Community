const { applyVote } = require("../../utils/votes");

describe("applyVote", () => {
  test("adds an up vote", () => {
    expect(applyVote({ up: [], down: [] }, "u1", "up")).toEqual({
      up: ["u1"],
      down: [],
      likes: 1,
    });
  });

  test("takes the vote back when voting the same way twice", () => {
    expect(applyVote({ up: ["u1"], down: [] }, "u1", "up")).toEqual({
      up: [],
      down: [],
      likes: 0,
    });
  });

  test("replaces a down vote with an up vote", () => {
    expect(applyVote({ up: ["u2"], down: ["u1"] }, "u1", "up")).toEqual({
      up: ["u2", "u1"],
      down: [],
      likes: 2,
    });
  });

  test("adds a down vote", () => {
    expect(applyVote({ up: ["u1"], down: [] }, "u2", "down")).toEqual({
      up: ["u1"],
      down: ["u2"],
      likes: 0,
    });
  });
});
