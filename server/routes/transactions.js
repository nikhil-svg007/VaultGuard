const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const AuditLog = require('../models/AuditLog');
const { checkFraud } = require('../fraud/engine');
const { emitToStaff, emitToUser } = require('../socket/handler');

// All transaction routes are protected
router.use(verifyToken);

// Send money
router.post('/send', async (req, res) => {
  try {
    const { receiverAccountNumber, amount, type, note } = req.body;
    const senderId = req.user.userId;

    // Find sender
    const sender = await User.findById(senderId);
    if (!sender) return res.status(404).json({ message: 'Sender not found' });

    // Check if sender account is frozen
    if (sender.isFrozen) {
      return res.status(403).json({ message: 'Account is frozen, transaction blocked' });
    }

    // Find receiver
    const receiver = await User.findOne({ accountNumber: receiverAccountNumber });
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver account not found' });
    }

    // Check balance
    if (sender.balance < amount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    // Get recent transactions (last 10 minutes) for fraud check
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentTransactions = await Transaction.find({
      sender: sender._id,
      createdAt: { $gte: tenMinutesAgo }
    }).populate('receiver');

    // Run fraud check
    const fraudResult = checkFraud({ amount, type, receiverAccountNumber, senderAccountNumber: sender.accountNumber }, recentTransactions);

    // Generate transaction ID
    const transactionId = `TXN-${Math.floor(100000 + Math.random() * 900000)}`;
    let status = 'completed';

    // Handle high severity fraud - do not deduct balance
    if (fraudResult.isFlagged && fraudResult.severity === 'high') {
      status = 'flagged';
    } else {
      // Complete transaction normally (even if low/medium severity)
      sender.balance -= amount;
      receiver.balance += amount;
      await sender.save();
      await receiver.save();
    }

    // Save transaction
    const newTransaction = new Transaction({
      transactionId,
      sender: sender._id,
      receiver: receiver._id,
      amount,
      type,
      status,
      isFlagged: fraudResult.isFlagged,
      flagReason: fraudResult.flagReason,
      severity: fraudResult.severity,
      note
    });

    await newTransaction.save();

    // Populate sender and receiver for socket events
    await newTransaction.populate('sender', 'name accountNumber');
    await newTransaction.populate('receiver', 'name accountNumber');

    // Save audit log
    await AuditLog.create({
      action: `Transaction ${status}`,
      performedBy: sender._id,
      targetAccount: receiver.accountNumber,
      metadata: { transactionId, amount }
    });

    // Emit socket events
    emitToStaff('new_transaction', newTransaction);
    if (fraudResult.isFlagged) {
      emitToStaff('fraud_alert', newTransaction);
    }
    
    // Notify receiver if completed
    if (status === 'completed') {
      emitToUser(receiver._id.toString(), 'new_transaction', newTransaction);
    }

    res.status(201).json(newTransaction);
  } catch (error) {
    console.error('Send money error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get transaction history for logged-in user
router.get('/history', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const transactions = await Transaction.find({
      $or: [{ sender: req.user.userId }, { receiver: req.user.userId }]
    })
      .populate('sender', 'name accountNumber')
      .populate('receiver', 'name accountNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json(transactions);
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single transaction details
router.get('/:id', async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('sender', 'name accountNumber')
      .populate('receiver', 'name accountNumber');

    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

    // Check if user is allowed to view
    const isSender = transaction.sender._id.toString() === req.user.userId;
    const isReceiver = transaction.receiver._id.toString() === req.user.userId;
    const isStaff = req.user.role === 'admin' || req.user.role === 'analyst';

    if (!isSender && !isReceiver && !isStaff) {
      return res.status(403).json({ message: 'Not authorized to view this transaction' });
    }

    res.json(transaction);
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Dispute a transaction (Admin/Analyst only)
router.post('/:id/dispute', requireRole('admin', 'analyst'), async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

    transaction.status = 'disputed';
    await transaction.save();

    await AuditLog.create({
      action: 'Transaction Disputed',
      performedBy: req.user.userId,
      targetAccount: transaction.transactionId
    });

    res.json({ message: 'Transaction disputed', transaction });
  } catch (error) {
    console.error('Dispute error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Rollback a transaction (Admin only)
router.post('/:id/rollback', requireRole('admin'), async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

    if (transaction.status === 'rolled_back') {
      return res.status(400).json({ message: 'Transaction already rolled back' });
    }

    // Only rollback if it was completed
    if (transaction.status === 'completed') {
      const sender = await User.findById(transaction.sender);
      const receiver = await User.findById(transaction.receiver);

      // Reverse balances
      sender.balance += transaction.amount;
      receiver.balance -= transaction.amount;

      await sender.save();
      await receiver.save();
    }

    transaction.status = 'rolled_back';
    await transaction.save();

    await AuditLog.create({
      action: 'Transaction Rolled Back',
      performedBy: req.user.userId,
      targetAccount: transaction.transactionId
    });

    emitToStaff('transaction_updated', transaction);

    res.json({ message: 'Transaction rolled back successfully', transaction });
  } catch (error) {
    console.error('Rollback error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
