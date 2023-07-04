const jwt = require("jsonwebtoken");
const { requireAuth } = require("../../utils/middleware");

const run = (authorization) => {
  const req = { get: () => authorization };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  const next = jest.fn();
  requireAuth(req, res, next);
  return { req, res, next };
};

describe("requireAuth", () => {
  test("stores the token payload and calls next", () => {
    const token = jwt.sign({ id: "u1" }, process.env.SECRET);
    const { req, next } = run(`Bearer ${token}`);
    expect(req.auth.id).toBe("u1");
    expect(next).toHaveBeenCalled();
  });

  test.each([undefined, "", "Bearer", "Basic abc"])(
    "answers 401 for the header %p",
    (header) => {
      const { res, next } = run(header);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    }
  );

  test("throws for a token signed with another secret", () => {
    const token = jwt.sign({ id: "u1" }, "other-secret");
    expect(() => run(`Bearer ${token}`)).toThrow(jwt.JsonWebTokenError);
  });
});
