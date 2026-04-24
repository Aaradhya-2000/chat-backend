const User = require("../modal/user-modal");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// Register User
exports.register = async (req, res) => {
  try {
    const { name, userId, password } = req.body;
    
    if (!name || !userId || !password) {
      return res.status(400).json({ 
        success: false, 
        message: "Name, User ID and Password are required" 
      });
    }

    // Check if user already exists
    let existingUser = await User.findOne({ userId });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: "User ID already taken" 
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 🔥 FIX: Generate unique referral code
    const generateReferralCode = () => {
      return 'REF' + Date.now() + Math.random().toString(36).substring(2, 8).toUpperCase();
    };

    const referralCode = generateReferralCode();

    // Create new user with minimal required fields
    const user = new User({ 
      userId,
      userInformation: {
        name: name,
        email: `${userId}@temp.com`,
        mobile: "0000000000",
        password: hashedPassword,
        referralCode: referralCode  // 🔥 Add unique referral code
      },
      isOnline: false,
      lastSeen: new Date(),
      accountStatus: {
        isVerified: true,
        isActive: true,
        isBlock: false
      }
    });
    
    await user.save();

    const token = jwt.sign(
      { id: user._id, userId: user.userId }, 
      process.env.JWT_SECRET || "your_jwt_secret", 
      { expiresIn: "7d" }
    );
    
    res.status(201).json({ 
      success: true, 
      token, 
      user: { 
        _id: user._id,
        name: user.userInformation.name, 
        userId: user.userId,
        role: user.role || "user"
      } 
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { userId, password } = req.body;
    
    if (!userId || !password) {
      return res.status(400).json({ 
        success: false, 
        message: "User ID and Password are required" 
      });
    }

    const user = await User.findOne({ userId });
    if (!user) {
      return res.status(400).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    const isMatch = await bcrypt.compare(password, user.userInformation.password);
    if (!isMatch) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid credentials" 
      });
    }

    const token = jwt.sign(
      { id: user._id, userId: user.userId }, 
      process.env.JWT_SECRET || "your_jwt_secret", 
      { expiresIn: "7d" }
    );
    
    res.json({ 
      success: true, 
      token, 
      user: { 
        _id: user._id,
        name: user.userInformation.name, 
        userId: user.userId,
        role: user.role || "user",
        isOnline: user.isOnline || false
      } 
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get All Users (For Chat List)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("userId userInformation.name isOnline lastSeen role")
      .sort({ "userInformation.name": 1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users: users.map(user => ({
        _id: user._id,
        userId: user.userId,
        name: user.userInformation.name,
        role: user.role,
        isOnline: user.isOnline || false,
        lastSeen: user.lastSeen
      }))
    });
  } catch (err) {
    console.error("Get all users error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch users: " + err.message 
    });
  }
};

// Get User by ID
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("userId userInformation.name isOnline lastSeen role");
    
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    
    res.json({
      success: true,
      user: {
        _id: user._id,
        userId: user.userId,
        name: user.userInformation.name,
        role: user.role,
        isOnline: user.isOnline || false,
        lastSeen: user.lastSeen
      }
    });
  } catch (err) {
    console.error("Get user by ID error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update User Online Status
exports.updateOnlineStatus = async (req, res) => {
  try {
    const { userId, isOnline, socketId } = req.body;
    
    const user = await User.findOne({ userId });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    
    user.isOnline = isOnline;
    if (socketId) user.socketId = socketId;
    if (!isOnline) user.socketId = null;
    user.lastSeen = new Date();
    
    await user.save();
    
    res.json({ 
      success: true, 
      user: {
        userId: user.userId,
        isOnline: user.isOnline,
        lastSeen: user.lastSeen
      }
    });
  } catch (err) {
    console.error("Update online status error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};