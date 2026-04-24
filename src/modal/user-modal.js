const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    sponsorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },

    userInformation: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      dateOfBirth: { type: Date },
      bloodGroup: { type: String },
      mobile: { type: String, required: true },
      password: { type: String, required: true },
      walletPassword: { type: String },
      city: { type: String },
      state: { type: String },
      pincode: { type: String },
      address: { type: String },
      profilePic: { type: String, default: '' },
      referralCode: { type: String, unique: false },
      rank: {
        type: String,
        default: 'n-a',
        enum: ['n-a', 'bronze', 'silver', 'gold', 'platinum', 'diamond'],
      },
    },

    kycInformation: {
      kycStatus: {
        type: String,
        enum: ['not-submitted', 'pending', 'approved', 'rejected'],
        default: 'not-submitted',
      },
      kycDate: { type: Date },
      kycRejectReason: { type: String, default: '' },
      documents: [
        {
          documentType: { type: String, default: null },
          documentNumber: { type: String, default: null },
          frontImage: { type: String, default: null },
          backImage: { type: String, default: null },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      isKycCompleted: { type: Boolean, default: false },
    },

    accountStatus: {
      isVerified: { type: Boolean, default: false },
      isActive: { type: Boolean, default: false },
      isBlock: { type: Boolean, default: false },
    },

    nomineeInformation: {
      nomineeName: { type: String },
      nomineeAge: { type: Number },
      nomineeRelationship: { type: String },
      nomineePhone: { type: String },
    },

    bankInformation: {
      holderName: { type: String },
      accountNumber: { type: String },
      ifscCode: { type: String },
      branch: { type: String },
      bankName: { type: String },
    },

    upiInfo: {
      upiHolderName: { type: String },
      upiAddress: { type: String },
      upiQrCode: { type: String, default: null },
    },

    wallet: {
      depositWallet: { type: Number, default: 0 },
      incomeWallet: { type: Number, default: 0 },
    },

    binary: {
      position: {
        type: String,
        enum: ['LEFT', 'RIGHT', 'AUTO', null],
        default: null,
      },
      leftChild: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      rightChild: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      parentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      carryLeftSPV: { type: Number, default: 0 },
      carryRightSPV: { type: Number, default: 0 },
      totalPairs: { type: Number, default: 0 },
      totalSPVPairs: { type: Number, default: 0 },
      lastLeftSnapshot: { type: Number, default: 0 },
      lastRightSnapshot: { type: Number, default: 0 },
    },
    
    franchise: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Franchise"
    },
    
    otp: { type: String },
    otpExpiry: { type: Date },

    totalSPV: { type: Number, default: 0 },
    activationSpv: { type: Number, default: 0 },
    rewardCoins: { type: Number, default: 0 },
    firstPurchase: { type: Boolean, default: false },
    activationDate: { type: Date },
    
    currentPackage: {
      packageId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Package',
        default: null,
      },
      activatedAt: Date,
      expiresAt: Date,
    },

    // Chat related fields
    isOnline: { 
      type: Boolean, 
      default: false,
      index: true
    },
    lastSeen: { 
      type: Date, 
      default: Date.now 
    },
    socketId: { 
      type: String, 
      default: null 
    },
  },
  { timestamps: true }
);

// Method to update online status
userSchema.methods.setOnline = async function(socketId) {
  this.isOnline = true;
  this.socketId = socketId;
  this.lastSeen = new Date();
  await this.save();
};

// Method to set offline
userSchema.methods.setOffline = async function() {
  this.isOnline = false;
  this.socketId = null;
  this.lastSeen = new Date();
  await this.save();
};

// Method to update last seen
userSchema.methods.updateLastSeen = async function() {
  this.lastSeen = new Date();
  await this.save();
};

// Binary tree method
userSchema.methods.addToBinaryTree = async function (newUser) {
  const UserModel = this.constructor;

  const position = newUser.binary.position;

  if (position === 'AUTO') {
    const queue = [this];

    while (queue.length > 0) {
      const current = queue.shift();

      if (!current.binary.leftChild) {
        current.binary.leftChild = newUser._id;
        await current.save();

        newUser.binary.parentId = current._id;
        newUser.binary.position = 'LEFT';
        await newUser.save();
        return;
      }

      if (!current.binary.rightChild) {
        current.binary.rightChild = newUser._id;
        await current.save();

        newUser.binary.parentId = current._id;
        newUser.binary.position = 'RIGHT';
        await newUser.save();
        return;
      }

      const [left, right] = await Promise.all([
        UserModel.findById(current.binary.leftChild),
        UserModel.findById(current.binary.rightChild),
      ]);

      if (left) queue.push(left);
      if (right) queue.push(right);
    }

    throw new Error('Binary Tree Full');
  }

  let current = this;

  while (true) {
    if (position === 'LEFT') {
      if (!current.binary.leftChild) {
        current.binary.leftChild = newUser._id;
        await current.save();

        newUser.binary.parentId = current._id;
        newUser.binary.position = 'LEFT';
        await newUser.save();
        return;
      }
      current = await UserModel.findById(current.binary.leftChild);
    }

    if (position === 'RIGHT') {
      if (!current.binary.rightChild) {
        current.binary.rightChild = newUser._id;
        await current.save();

        newUser.binary.parentId = current._id;
        newUser.binary.position = 'RIGHT';
        await newUser.save();
        return;
      }
      current = await UserModel.findById(current.binary.rightChild);
    }
  }
};

// Static method to get online users
userSchema.statics.getOnlineUsers = async function() {
  return await this.find({ isOnline: true }).select('-password');
};

// Static method to get user by userId
userSchema.statics.findByUserId = function(userId) {
  return this.findOne({ userId });
};

module.exports = mongoose.model('User', userSchema);