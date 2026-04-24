const express = require("express");
const router = express.Router();
const userController = require("../controller/userController");

router.post("/register", userController.register);
router.post("/login", userController.login);
router.get("/all", userController.getAllUsers);
router.get("/:id", userController.getUserById);
router.put("/online-status", userController.updateOnlineStatus);

module.exports = router;