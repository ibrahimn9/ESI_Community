const mongoose = require("mongoose");

// True while the connection to MongoDB is open.
const isConnected = () => mongoose.connection.readyState === 1;

module.exports = { isConnected };
