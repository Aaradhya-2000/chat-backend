const express = require("express");
const router = express.Router();
const msgCtrl = require("../controller/messageController");

router.post("/send", msgCtrl.sendMessage);
router.get("/history/:room", msgCtrl.getChatHistory);
router.get("/active-chats", msgCtrl.getActiveChats);
router.put("/mark-read/:room", msgCtrl.markMessagesAsRead);

module.exports = router;