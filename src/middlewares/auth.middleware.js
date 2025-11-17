const { verifyAccessToken } = require("../utils/token.util");

function authMiddleware(req, res, next) {
  const header = req.headers["authorization"];
  if (!header)
    return res.status(401).json({ message: "Authorization header yo'q" });
  const parts = header.split(" ");
  if (parts.length !== 2)
    return res.status(401).json({ message: "Authorization format xato" });
  const token = parts[1];
  try {
    const payload = verifyAccessToken(token);
    req.user = payload; // { userId, role, iat, exp }
    next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Token noto'g'ri yoki muddati o'tgan" });
  }
}

function permit(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user)
      return res.status(401).json({ message: "Not authenticated" });
    if (!allowedRoles.includes(req.user.role))
      return res.status(403).json({ message: "Access denied. Role required." });
    next();
  };
}

module.exports = { authMiddleware, permit };
