const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const {
  signupValidator,
  signinValidator,
} = require("../validators/auth.validator");
const { authMiddleware } = require("../middlewares/auth.middleware");

router.post("/signup", signupValidator, authController.signup);
router.post("/verify-otp", authController.verifyOtp);
router.post("/signin", signinValidator, authController.signin);
router.post("/refresh-token", authController.refreshTokenHandler);
router.post("/logout", authController.logout);
router.get("/me", authMiddleware, authController.getMe);

module.exports = router;
