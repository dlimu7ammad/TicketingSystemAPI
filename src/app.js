require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const expressWinston = require("express-winston");
const winston = require("winston");
require("winston-mongodb");
const authRoutes = require("./routes/auth.routes");
const errorHandler = require("./middlewares/error.middleware");

const app = express();
app.use(bodyParser.json());

if (process.env.MONGO_URI) {
  app.use(
    expressWinston.logger({
      transports: [
        new winston.transports.MongoDB({
          db: process.env.MONGO_URI,
          options: { useUnifiedTopology: true },
          collection: "express_logs",
        }),
      ],
      meta: true,
      msg: "HTTP {{req.method}} {{req.url}}",
      expressFormat: true,
      colorize: false,
    })
  );
} else {
  app.use(
    expressWinston.logger({
      transports: [new winston.transports.Console()],
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
      meta: true,
      msg: "HTTP {{req.method}} {{req.url}}",
      expressFormat: true,
      colorize: true,
    })
  );
}

// Routers
app.use("/auth", authRoutes);

// 404
app.use((req, res) => res.status(404).json({ message: "Not Found" }));

// Error handler
app.use(errorHandler);

module.exports = app;
