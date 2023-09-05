const config = require("./utils/config");
const express = require("express");
// errors thrown in async route handlers reach the error handler
require("express-async-errors");
const app = express();
const cors = require("cors");
const helmet = require("helmet");

const logger = require("./utils/logger");
const middleware = require("./utils/middleware");
const mongoose = require("mongoose");
const db = require("./utils/database");
const morgan = require("morgan");

// request bodies are never logged: they carry passwords and tokens
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

const userRouter = require("./controllers/user");
const postRouter = require("./controllers/post");
const adminRouter = require("./controllers/admin");
const contactRouter = require("./controllers/contact");

// the connection string is not logged: it can hold a password
logger.info("connecting to the database");
mongoose.set("strictQuery", false);
mongoose
  .connect(config.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    logger.info("connected to the database");
  })
  .catch((error) => {
    logger.error("error connecting to the database:", error.message);
  });

// security headers; uploads are shown by the web app on another origin
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
// only the web app may call the API from a browser
app.use(cors({ origin: config.CLIENT_URL }));
app.use(express.static("build"));
// files kept by the local storage driver
app.use("/uploads", express.static(config.UPLOAD_DIR));
app.use(express.json());

// for load balancers and container health checks
app.get("/api/health", (req, res) => {
  const database = db.isConnected() ? "up" : "down";
  res.status(database === "up" ? 200 : 503).json({ status: "ok", database });
});

app.use("/api/user", userRouter);
app.use("/api/post", postRouter);
app.use("/api/admin", adminRouter);
app.use("/api/contact", contactRouter);

app.use(middleware.unknownEndpoint);
app.use(middleware.errorHandler);

module.exports = app;
