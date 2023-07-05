const jwt = require("jsonwebtoken");
const { requireAdmin } = require("../../utils/middleware");

const run = (payload) => {
  const token = jwt.sign(payload, process.env.SECRET);
  const req = { get: () => `Bearer ${token}` };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  const next = jest.fn();
  requireAdmin(req, res, next);
  return { res, next };
};

describe("requireAdmin", () => {
  test("lets an admin token through", () => {
    const { next } = run({ id: "a1", role: "admin" });
    expect(next).toHaveBeenCalled();
  });

  test("answers 403 for a student token", () => {
    const { res, next } = run({ id: "u1" });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
