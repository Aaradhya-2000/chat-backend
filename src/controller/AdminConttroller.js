
const Admin = require("../modal/Admin-modal");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config()
// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });
};

// Register Admin
exports.registerAdmin = async (req, res) => {
  try {
    const { name, email, password, secretKey } = req.body;

    if (secretKey !== process.env.JWT_SECRET) {
      return res.status(403).json({ success: false, message: "Invalid Secret Key" });
    }

    const existing = await Admin.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: "Already exists" });

    // Just pass the password directly; Admin-modal.js handles hashing now!
    const admin = await Admin.create({ name, email, password });

    res.status(201).json({
      success: true,
      token: generateToken(admin._id),
      user: { id: admin._id, name: admin.name, email: admin.email }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
// Login Admin
// D:\ChatClone\backend\src\controller\AdminConttroller.js

exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Find the admin by email
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({ success: false, message: "Invalid Email or Password" });
    }

    // 2. Compare passwords using bcrypt
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid Email or Password" });
    }

    // 3. Generate Token and Send Success
    res.status(200).json({
      success: true,
      token: generateToken(admin._id),
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: "admin"
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
// Get Admin Profile
exports.getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id).select("-password");
    res.json(admin);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};