require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Transaction = require('./models/Transaction');

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/vaultguard');
    console.log('MongoDB Connected for Seeding');

    // Clear existing data
    await User.deleteMany({});
    await Transaction.deleteMany({});

    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('Test@1234', salt);

    // Create Admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@vaultguard.com',
      password,
      role: 'admin',
      accountNumber: '1000000001',
      balance: 1000000
    });

    // Create Analyst
    const analyst = await User.create({
      name: 'Analyst User',
      email: 'analyst@vaultguard.com',
      password,
      role: 'analyst',
      accountNumber: '1000000002',
      balance: 500000
    });

    // Create Regular User
    const user = await User.create({
      name: 'Regular User',
      email: 'user@vaultguard.com',
      password,
      role: 'user',
      accountNumber: '1000000003',
      balance: 100000
    });

    // Create Transactions
    const txns = [
      {
        transactionId: 'TXN-100001',
        sender: user._id,
        receiver: admin._id,
        amount: 5000,
        type: 'IMPS',
        status: 'completed',
        isFlagged: false
      },
      {
        transactionId: 'TXN-100002',
        sender: admin._id,
        receiver: user._id,
        amount: 250000,
        type: 'RTGS',
        status: 'flagged',
        isFlagged: true,
        flagReason: 'Large amount transfer exceeds ₹2,00,000 threshold',
        severity: 'high'
      },
      {
        transactionId: 'TXN-100003',
        sender: user._id,
        receiver: analyst._id,
        amount: 100000,
        type: 'NEFT',
        status: 'completed',
        isFlagged: true,
        flagReason: 'Suspiciously round amount detected',
        severity: 'medium'
      }
    ];

    await Transaction.insertMany(txns);

    console.log('\n--- Seed Complete ---');
    console.log('Admin: admin@vaultguard.com / Test@1234');
    console.log('Analyst: analyst@vaultguard.com / Test@1234');
    console.log('User: user@vaultguard.com / Test@1234');
    
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDB();
