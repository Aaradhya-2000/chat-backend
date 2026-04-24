require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");

const apiRoutes = require("./src/route/index");
const socketHandler = require("./src/handler/SocketHandler");

const app = express();

// 🔥 Allow all CORS
app.use(cors({
  origin: true,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
}));

app.use(express.json());

const server = http.createServer(app);

// 🔥 Socket.IO with full CORS support
const io = new Server(server, { 
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true
});

// Database Connection
mongoose.connect(process.env.MONGO_URL || "mongodb://localhost:27017/chat_system")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log("❌ DB Error:", err));

// API Routes
app.use("/api", apiRoutes);

// Socket Logic
socketHandler(io);

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on:`);
  console.log(`   - http://localhost:${PORT}`);
  console.log(`   - http://192.168.1.3:${PORT}`);
});