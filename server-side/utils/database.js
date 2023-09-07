const mongoose = require("mongoose");
const config = require("./config");

// keep Mongoose 6 behaviour and silence its Mongoose 7 warning
mongoose.set("strictQuery", false);

// Opens the connection used by the API and the scripts.
const connect = (uri = config.MONGODB_URI) => mongoose.connect(uri);

// True while the connection to MongoDB is open.
const isConnected = () => mongoose.connection.readyState === 1;

module.exports = { connect, isConnected };
