const { body, validationResult } = require("express-validator");

// Middleware to handle validation errors
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// Author validation rules
const authorValidation = [
  body("name").notEmpty().withMessage("Name is required").trim(),
  body("bio").optional().trim(),
  validate,
];

// Book validation rules
const bookValidation = [
  body("title").notEmpty().withMessage("Title is required").trim(),
  body("isbn").optional().trim(),
  body("authors")
    .isArray({ min: 1 })
    .withMessage("At least one author ID is required"),
  validate,
];

// Student validation rules
const studentValidation = [
  body("name").notEmpty().withMessage("Name is required").trim(),
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("studentId").notEmpty().withMessage("Student ID is required").trim(),
  validate,
];

// Attendant validation rules
const attendantValidation = [
  body("name").notEmpty().withMessage("Name is required").trim(),
  body("staffId").notEmpty().withMessage("Staff ID is required").trim(),
  validate,
];

// Borrow validation rules
const borrowValidation = [
  body("studentId").notEmpty().withMessage("studentId is required"),
  body("attendantId").notEmpty().withMessage("attendantId is required"),
  body("returnDate")
    .notEmpty()
    .withMessage("returnDate is required")
    .isISO8601()
    .withMessage("returnDate must be a valid date (ISO 8601)"),
  validate,
];

module.exports = {
  authorValidation,
  bookValidation,
  studentValidation,
  attendantValidation,
  borrowValidation,
};
