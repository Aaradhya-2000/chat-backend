
const express = require("express");
const router = express.Router();
const userRoute = require("../route/userRoute")
const messageRoute = require("../route/messageRoute")
const AdminRoute = require("../route/adminRoute")
const ticketRoutes = require("../route/ticketRoute");

router.use("/user",userRoute)
router.use("/admin",AdminRoute)
router.use("/message",messageRoute)


// ... after other app.use routes
router.use("/ticket", ticketRoutes);


// Auth Routes


module.exports = router;