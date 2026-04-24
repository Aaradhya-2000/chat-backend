const express = require("express");
const router = express.Router();
const { registerAdmin, loginAdmin, getAdminProfile } = require("../controller/AdminConttroller");
const { protect } = require("../middleware/auth-middleware");

// Public Routes
router.post("/register", registerAdmin);
router.post("/login", loginAdmin);

// Private Routes
router.get("/profile", protect, getAdminProfile);

module.exports = router;