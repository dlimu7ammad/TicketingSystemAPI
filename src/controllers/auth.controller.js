require("dotenv").config();
const { validationResult } = require("express-validator");
const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");
const knex = require("../db");
const { generateOTP } = require("../utils/otp.util");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require("../utils/token.util");

const OTP_EXPIRES_MINUTES = parseInt(process.env.OTP_EXPIRES_MINUTES || "10");

function parseDuration(duration) {
  const num = parseInt(duration, 10);
  if (duration.endsWith("d")) return num * 24 * 60 * 60 * 1000;
  if (duration.endsWith("h")) return num * 60 * 60 * 1000;
  if (duration.endsWith("m")) return num * 60 * 1000;
  return num * 1000;
}

async function signup(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { email, username, password, role, firstName, lastName } = req.body;

    const existing = await knex("users")
      .where({ email })
      .orWhere({ username })
      .first();
    if (existing)
      return res
        .status(409)
        .json({ message: "Email yoki username allaqachon mavjud" });

    const hashed = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    await knex("users").insert({
      id: userId,
      email,
      username,
      password: hashed,
      role: role || "user",
      first_name: firstName || null,
      last_name: lastName || null,
      status: "inactive",
    });

    const code = generateOTP(6);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    await knex("otps").insert({
      id: uuidv4(),
      user_id: userId,
      code,
      expires_at: expiresAt,
    });

    const response = { message: "User created", userId, otpSent: true };
    if (process.env.NODE_ENV !== "production") response.otpPreview = code;

    return res.status(201).json(response);
  } catch (err) {
    next(err);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const { userId, otp } = req.body;
    if (!userId || !otp)
      return res.status(400).json({ message: "userId va otp kerak" });

    const record = await knex("otps")
      .where({ user_id: userId, code: otp, used: false })
      .andWhere("expires_at", ">", knex.fn.now())
      .first();

    if (!record)
      return res
        .status(400)
        .json({ message: "OTP noto'g'ri yoki muddati o'tgan" });

    await knex("otps").where({ id: record.id }).update({ used: true });
    await knex("users")
      .where({ id: userId })
      .update({ status: "active", updated_at: knex.fn.now() });

    return res.json({ message: "OTP verified, account activated" });
  } catch (err) {
    next(err);
  }
}

async function signin(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    const user = await knex("users").where({ email }).first();
    if (!user)
      return res.status(401).json({ message: "Email yoki parol noto'g'ri" });
    if (user.status !== "active")
      return res
        .status(403)
        .json({
          message: "Hisob aktiv emas. Iltimos OTP orqali aktivlashtiring.",
        });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ message: "Email yoki parol noto'g'ri" });

    const payload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    const refreshExpires = new Date(
      Date.now() + parseDuration(process.env.REFRESH_TOKEN_EXPIRES_IN || "7d")
    );
    await knex("refresh_tokens").insert({
      id: uuidv4(),
      user_id: user.id,
      token: refreshToken,
      expires_at: refreshExpires,
    });

    return res.json({ accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
}

async function refreshTokenHandler(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(400).json({ message: "refreshToken kerak" });

    const saved = await knex("refresh_tokens")
      .where({ token: refreshToken, revoked: false })
      .andWhere("expires_at", ">", knex.fn.now())
      .first();

    if (!saved)
      return res
        .status(401)
        .json({ message: "Refresh token invalid yoki muddati o'tgan" });

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch (e) {
      return res.status(401).json({ message: "Refresh token invalid" });
    }

    const newAccess = signAccessToken({
      userId: payload.userId,
      role: payload.role,
    });
    const newRefresh = signRefreshToken({
      userId: payload.userId,
      role: payload.role,
    });

    await knex("refresh_tokens")
      .where({ id: saved.id })
      .update({ revoked: true });
    const newExp = new Date(
      Date.now() + parseDuration(process.env.REFRESH_TOKEN_EXPIRES_IN || "7d")
    );
    await knex("refresh_tokens").insert({
      id: uuidv4(),
      user_id: payload.userId,
      token: newRefresh,
      expires_at: newExp,
    });

    return res.json({ accessToken: newAccess, refreshToken: newRefresh });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(400).json({ message: "refreshToken kerak" });

    await knex("refresh_tokens")
      .where({ token: refreshToken })
      .update({ revoked: true });
    return res.json({ message: "Logout successful" });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await knex("users")
      .where({ id: req.user.userId })
      .select(
        "id",
        "email",
        "username",
        "role",
        "first_name",
        "last_name",
        "created_at",
        "updated_at"
      )
      .first();

    if (!user)
      return res.status(404).json({ message: "Foydalanuvchi topilmadi" });

    return res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signup,
  verifyOtp,
  signin,
  refreshTokenHandler,
  logout,
  getMe,
};
