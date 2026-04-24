const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  userName: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    default: "Support Request"
  },
  description: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'closed'],
    default: 'pending',
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  approvedAt: Date,
  rejectedAt: Date,
  closedAt: Date,
  rejectionReason: String
});

// --- CORRECT INDEX DEFINITIONS ---
// Yeh bilkul sahi hain, inko rehne do:
ticketSchema.index({ userId: 1, status: 1 });
ticketSchema.index({ status: 1, createdAt: -1 });
ticketSchema.index({ createdAt: -1 }); // Defined properly using .index()

// --- REMOVED THE CRASHING CODE ---
// ticketSchema.createIndex is not a function, so we deleted those lines.

module.exports = mongoose.model('Ticket', ticketSchema);