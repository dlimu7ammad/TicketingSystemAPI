const { body } = require("express-validator");

const signupValidator = [
  body("email").isEmail().withMessage("Email noto'g'ri"),
  body("username")
    .isLength({ min: 3 })
    .withMessage("username kamida 3 ta belgi bo'lishi kerak"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Parol kamida 6 ta belgidan iborat bo'lishi kerak"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) throw new Error("Parollar mos emas");
    return true;
  }),
  body("role")
    .optional()
    .isIn(["user", "admin", "organizer"])
    .withMessage("Role noto'g'ri"),
];

const signinValidator = [
  body("email").isEmail().withMessage("Email noto'g'ri"),
  body("password").exists().withMessage("Parol kiritilishi kerak"),
];

module.exports = { signupValidator, signinValidator };
