const Ticket = require("../modal/ticket-modal");

// Create Ticket (User Side)
exports.createTicket = async (req, res) => {
    try {
        const { userId, userName, subject, description } = req.body;
        
        if (!userId || !userName || !description) {
            return res.status(400).json({ 
                success: false, 
                message: "userId, userName and description are required" 
            });
        }

        // Check if user already has an active ticket
        const existingTicket = await Ticket.findOne({ 
            userId: userId,
            status: { $in: ["pending", "approved"] }
        });

        if (existingTicket) {
            return res.status(400).json({ 
                success: false, 
                message: "You already have an active ticket. Please wait for it to be resolved.",
                ticket: existingTicket
            });
        }

        const ticket = new Ticket({
            userId,
            userName,
            subject: subject || "Support Request",
            description,
            status: "pending",
            createdAt: new Date()
        });

        await ticket.save();

        res.status(201).json({
            success: true,
            message: "Ticket created successfully. Waiting for admin approval.",
            ticket
        });
    } catch (err) {
        console.error("Create Ticket Error:", err);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

// Get Active Ticket for a User
exports.getActiveTicket = async (req, res) => {
    try {
        const ticket = await Ticket.findOne({ 
            userId: req.params.userId,
            status: { $in: ["pending", "approved"] }
        }).sort({ createdAt: -1 });

        res.json({ 
            success: true, 
            ticket: ticket || null
        });
    } catch (err) {
        console.error("Get Active Ticket Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// Get All Tickets (for Admin Sidebar)
exports.getAllTickets = async (req, res) => {
    try {
        const tickets = await Ticket.find()
            .sort({ createdAt: -1 });

        res.json(tickets);
    } catch (err) {
        console.error("Get All Tickets Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// Get Single Ticket Details
exports.getTicketById = async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        
        if (!ticket) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }
        
        res.json({ success: true, ticket });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// Approve Ticket
exports.approveTicket = async (req, res) => {
    try {
        const ticket = await Ticket.findByIdAndUpdate(
            req.params.id,
            { 
                status: "approved",
                approvedAt: new Date()
            },
            { new: true }
        );

        if (!ticket) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }

        res.json({ 
            success: true, 
            message: "Ticket approved successfully. Chat is now active.",
            ticket 
        });
    } catch (err) {
        console.error("Approve Ticket Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// Reject Ticket
exports.rejectTicket = async (req, res) => {
    try {
        const ticket = await Ticket.findByIdAndUpdate(
            req.params.id,
            { 
                status: "rejected",
                rejectedAt: new Date(),
                rejectionReason: req.body.reason || "No reason provided"
            },
            { new: true }
        );

        if (!ticket) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }

        res.json({ 
            success: true, 
            message: "Ticket rejected", 
            ticket 
        });
    } catch (err) {
        console.error("Reject Ticket Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// Close Ticket (Mark as Resolved)
exports.closeTicket = async (req, res) => {
    try {
        const ticket = await Ticket.findByIdAndUpdate(
            req.params.id,
            { 
                status: "closed",
                closedAt: new Date()
            },
            { new: true }
        );

        if (!ticket) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }

        res.json({ 
            success: true, 
            message: "Ticket closed successfully. Chat is now disabled.",
            ticket 
        });
    } catch (err) {
        console.error("Close Ticket Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// Get Tickets by Status
exports.getTicketsByStatus = async (req, res) => {
    try {
        const { status } = req.params;
        const tickets = await Ticket.find({ status })
            .sort({ createdAt: -1 });
        
        res.json({ success: true, tickets });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// Get User's Ticket History
exports.getUserTicketHistory = async (req, res) => {
    try {
        const tickets = await Ticket.find({ userId: req.params.userId })
            .sort({ createdAt: -1 });
        
        res.json({ success: true, tickets });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};