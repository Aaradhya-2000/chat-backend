const express = require("express");
const router = express.Router();
const ticketController = require("../controller/ticketController");

router.post("/create", ticketController.createTicket);
router.get("/active/:userId", ticketController.getActiveTicket);
router.get("/all", ticketController.getAllTickets);
router.get("/:id", ticketController.getTicketById);
router.put("/:id/approve", ticketController.approveTicket);
router.put("/:id/reject", ticketController.rejectTicket);
router.put("/:id/close", ticketController.closeTicket);

module.exports = router;