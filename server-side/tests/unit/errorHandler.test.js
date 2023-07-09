const { errorHandler } = require("../../utils/middleware");

const handle = (error) => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  errorHandler(error, {}, res, jest.fn());
  return res;
};

describe("errorHandler", () => {
  test("answers 409 for a duplicate key", () => {
    const error = Object.assign(new Error("E11000"), {
      name: "MongoServerError",
      code: 11000,
    });
    expect(handle(error).status).toHaveBeenCalledWith(409);
  });

  test("answers 500 for other database errors", () => {
    const error = Object.assign(new Error("down"), {
      name: "MongoServerError",
      code: 1,
    });
    expect(handle(error).status).toHaveBeenCalledWith(500);
  });

  test("answers 401 for an expired token", () => {
    const error = Object.assign(new Error("jwt expired"), {
      name: "TokenExpiredError",
    });
    expect(handle(error).json).toHaveBeenCalledWith({ error: "token expired" });
  });
});
