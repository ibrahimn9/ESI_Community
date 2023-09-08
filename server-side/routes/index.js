const apiRouter = require("express").Router();
const db = require("../utils/database");

// Every route of the API, mounted under /api by app.js.
apiRouter.get("/health", (req, res) => {
  const database = db.isConnected() ? "up" : "down";
  res.status(database === "up" ? 200 : 503).json({ status: "ok", database });
});

apiRouter.use("/user", require("../controllers/user"));
apiRouter.use("/post", require("../controllers/post"));
apiRouter.use("/admin", require("../controllers/admin"));
apiRouter.use("/contact", require("../controllers/contact"));

module.exports = apiRouter;
