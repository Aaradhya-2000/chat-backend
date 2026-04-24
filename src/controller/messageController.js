const Message = require("../modal/message-modal");

exports.sendMessage = async (req, res) => {
  try {
    const { room, senderId, senderName, message, isAdmin } = req.body;

    if (!room || !message) {
      return res.status(400).json({ 
        success: false, 
        error: "Room and Message are required" 
      });
    }

    const newMessage = new Message({
      room,
      senderId: senderId || "SYSTEM",
      senderName: senderName || "System",
      message,
      isAdmin: isAdmin || false,
      read: false,
      time: new Date().toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })
    });

    const savedMsg = await newMessage.save();
    
    res.status(201).json({ 
      success: true, 
      data: savedMsg 
    });

  } catch (err) {
    console.error("Backend Error:", err);
    res.status(500).json({ 
      success: false, 
      error: "Internal Server Error" 
    });
  }
};

exports.getChatHistory = async (req, res) => {
  try {
    const history = await Message.find({ room: req.params.room })
      .sort({ createdAt: 1 });
    res.json(history);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Fetch error" });
  }
};

exports.getActiveChats = async (req, res) => {
  try {
    const activeChats = await Message.aggregate([
      { $match: { room: { $exists: true, $ne: null, $ne: "admin_global_room" } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$room",
          lastMessage: { $first: "$message" },
          lastSender: { $first: "$senderName" },
          lastMessageTime: { $first: "$createdAt" },
          unreadCount: {
            $sum: {
              $cond: [{ $eq: ["$read", false] }, 1, 0]
            }
          }
        }
      },
      { $sort: { lastMessageTime: -1 } }
    ]);

    res.json(activeChats);
  } catch (err) {
    console.error("Aggregation Error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

exports.markMessagesAsRead = async (req, res) => {
  try {
    await Message.updateMany(
      { room: req.params.room, read: false },
      { read: true }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};