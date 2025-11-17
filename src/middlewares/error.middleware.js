

function errorHandler(err, req, res, next) {
  if (process.env.NODE_ENV !== "production") {
    console.error("--- ERROR ---");
    console.error(err);
    console.error("--- /ERROR ---");
  }

  const status = err && err.status ? err.status : 500;
  const message = err && err.message ? err.message : "Server error";

  const payload = {
    success: false,
    message,
  };

  if (process.env.NODE_ENV !== "production" && err && err.stack) {
    payload.stack = err.stack;
  }

  res.status(status).json(payload);
}

module.exports = errorHandler;
