const express = require("express");
const router = express.Router();
const { createAttendant, getAllAttendants } = require("../controllers/attendantController");
const { attendantValidation } = require("../middleware/validate");

router.route("/").get(getAllAttendants).post(attendantValidation, createAttendant);

module.exports = router;
