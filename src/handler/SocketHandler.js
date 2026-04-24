const Message = require("../modal/message-modal");
const Ticket = require("../modal/ticket-modal");

const onlineUsers = new Map();

const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log("=========================================");
    console.log("✅ [BACKEND] New client connected:", socket.id);
    console.log("=========================================");
    
    socket.on("join_chat", async ({ room, user, isAdmin, userId }) => {
      console.log(`📢 [BACKEND] join_chat event received`);
      console.log(`   - Room: ${room}`);
      console.log(`   - User: ${user}`);
      console.log(`   - isAdmin: ${isAdmin}`);
      
      socket.join(room);
      if (isAdmin) {
        socket.join("admin_global_room");
        console.log(`👑 [BACKEND] Admin joined admin_global_room`);
        console.log(`   - Admin room size: ${io.sockets.adapter.rooms.get("admin_global_room")?.size || 0}`);
      }
      
      onlineUsers.set(socket.id, { 
        room, 
        userName: user, 
        isAdmin, 
        socketId: socket.id,
        userId: userId || user
      });
      
      const onlineUsersList = Array.from(onlineUsers.values()).map(u => ({
        userId: u.userId,
        userName: u.userName,
        isAdmin: u.isAdmin
      }));
      io.emit("update_online_users", onlineUsersList);
      
      if (room && room !== "admin_global_room") {
        await Message.updateMany(
          { room: room, read: false, isAdmin: true },
          { read: true }
        );
        io.to(room).emit("user_read_messages", { room });
      }
    });

    // 🔥 SEND MESSAGE
    socket.on("send_message", async (data) => {
      console.log("📨 [BACKEND] send_message received:", data.message);
      try {
        const newMessage = new Message({
          room: data.room,
          senderId: data.senderId,
          senderName: data.senderName,
          message: data.message,
          isAdmin: data.isAdmin,
          read: false,
          time: data.time
        });
        
        const savedMsg = await newMessage.save();
        
        const messageToSend = {
          _id: savedMsg._id,
          room: savedMsg.room,
          senderId: savedMsg.senderId,
          senderName: savedMsg.senderName,
          message: savedMsg.message,
          isAdmin: savedMsg.isAdmin,
          read: savedMsg.read,
          time: savedMsg.time,
          createdAt: savedMsg.createdAt
        };
        
        io.to(data.room).emit("receive_message", messageToSend);
        io.to("admin_global_room").emit("refresh_sidebar");
        
        const roomSockets = await io.in(data.room).fetchSockets();
        const recipientOnline = roomSockets.some(s => {
          const userData = onlineUsers.get(s.id);
          return userData && userData.isAdmin !== data.isAdmin;
        });
        
        if (recipientOnline) {
          await Message.findByIdAndUpdate(savedMsg._id, { read: true });
          io.to(data.room).emit("message_read_by_user", { 
            room: data.room, 
            messageId: savedMsg._id 
          });
        }
      } catch (err) {
        console.error("❌ [BACKEND] Send message error:", err);
      }
    });

    socket.on("message_seen", async ({ room }) => {
      if (room && room !== "admin_global_room") {
        await Message.updateMany({ room: room, read: false }, { read: true });
        io.to(room).emit("user_read_messages", { room });
      }
    });

    socket.on("typing", (data) => {
      socket.to(data.room).emit("display_typing", data);
    });

    // 🔥 NEW TICKET - CRITICAL FIX
    socket.on("new_ticket", async (ticketData) => {
      console.log("=========================================");
      console.log("🎫 [BACKEND] new_ticket event received");
      console.log("   - Ticket Data:", ticketData);
      console.log("   - Admin room size:", io.sockets.adapter.rooms.get("admin_global_room")?.size || 0);
      console.log("=========================================");
      
      let ticket = ticketData;
      if (!ticket || !ticket._id) {
        ticket = await Ticket.findOne().sort({ createdAt: -1 });
      }
      
      if (ticket) {
        console.log(`📤 [BACKEND] Broadcasting to admin room`);
        io.to("admin_global_room").emit("new_ticket_created", ticket);
        
        // Also emit to all admin sockets individually
        for (const [id, data] of onlineUsers.entries()) {
          if (data.isAdmin) {
            io.to(id).emit("new_ticket_created", ticket);
          }
        }
      }
    });

    // 🔥 TICKET STATUS CHANGE
    socket.on("ticket_status_changed", async (data) => {
      console.log("📢 [BACKEND] ticket_status_changed:", data);
      const updatedTicket = await Ticket.findById(data.ticketId);
      if (updatedTicket) {
        io.to(data.ticketId).emit("ticket_updated", { 
          ticketId: data.ticketId, 
          status: data.status,
          ticket: updatedTicket 
        });
        io.to("admin_global_room").emit("ticket_updated_broadcast", updatedTicket);
        
        if (data.status === "approved") {
          const systemMessage = new Message({
            room: data.ticketId,
            senderId: "SYSTEM",
            senderName: "System",
            message: "✅ Your ticket has been approved! You can now start chatting.",
            isAdmin: false,
            read: false,
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
          });
          await systemMessage.save();
          io.to(data.ticketId).emit("receive_message", systemMessage);
        }
      }
    });

    socket.on("disconnect", () => {
      onlineUsers.delete(socket.id);
      const onlineUsersList = Array.from(onlineUsers.values()).map(u => ({
        userId: u.userId,
        userName: u.userName,
        isAdmin: u.isAdmin
      }));
      io.emit("update_online_users", onlineUsersList);
      console.log("❌ [BACKEND] Client disconnected:", socket.id);
    });
  });
};

module.exports = socketHandler;