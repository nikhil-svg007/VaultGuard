const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { emitToStaff, emitToUser } = require('../socket/handler');

// Apply middleware to all routes in this file
router.use(verifyToken);
router.use(requireRole('admin', 'analyst'));

// Get all flagged transactions
router.get('/flagged', async (req, res) => {
  try {
    const flaggedTxns = await Transaction.find({ isFlagged: true })
      .populate('sender', 'name accountNumber')
      .populate('receiver', 'name accountNumber')
      .sort({ createdAt: -1 });
    
    res.json(flaggedTxns);
  } catch (error) {
    console.error('Get flagged error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Freeze an account (Admin only)
router.post('/freeze/:accountNumber', requireRole('admin'), async (req, res) => {
  try {
    const { accountNumber } = req.params;
    
    const user = await User.findOneAndUpdate(
      { accountNumber },
      { isFrozen: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Add to audit log
    await AuditLog.create({
      action: 'Account Frozen',
      performedBy: req.user.userId,
      targetAccount: accountNumber
    });

    // Notify staff
    emitToStaff('account_frozen', { accountNumber, message: `Account ${accountNumber} has been frozen.` });
    
    // Notify the user if they are connected
    emitToUser(user._id.toString(), 'account_frozen', { message: 'Your account has been frozen by an admin.' });

    res.json({ message: 'Account frozen successfully', user });
  } catch (error) {
    console.error('Freeze account error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Unfreeze an account (Admin only)
router.post('/unfreeze/:accountNumber', requireRole('admin'), async (req, res) => {
  try {
    const { accountNumber } = req.params;
    
    const user = await User.findOneAndUpdate(
      { accountNumber },
      { isFrozen: false },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Add to audit log
    await AuditLog.create({
      action: 'Account Unfrozen',
      performedBy: req.user.userId,
      targetAccount: accountNumber
    });

    res.json({ message: 'Account unfrozen successfully', user });
  } catch (error) {
    console.error('Unfreeze account error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get audit log (Admin only)
router.get('/audit-log', requireRole('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const logs = await AuditLog.find()
      .populate('performedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json(logs);
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get admin stats
router.get('/stats', async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // Total transactions today
    const totalTransactions = await Transaction.countDocuments({ createdAt: { $gte: startOfDay } });

    // Total flagged today
    const totalFlagged = await Transaction.countDocuments({ isFlagged: true, createdAt: { $gte: startOfDay } });

    // Total frozen accounts
    const frozenAccounts = await User.countDocuments({ isFrozen: true });

    // Transaction volume today
    const volumeResult = await Transaction.aggregate([
      { $match: { createdAt: { $gte: startOfDay }, status: 'completed' } },
      { $group: { _id: null, totalVolume: { $sum: '$amount' } } }
    ]);
    const totalVolume = volumeResult.length > 0 ? volumeResult[0].totalVolume : 0;

    // Hourly transaction counts for last 24 hours
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const hourlyData = await Transaction.aggregate([
      { $match: { createdAt: { $gte: last24Hours } } },
      { $group: {
          _id: {
            hour: { $hour: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 },
          volume: { $sum: '$amount' },
          flaggedCount: { 
            $sum: { $cond: [{ $eq: ['$isFlagged', true] }, 1, 0] } 
          }
        }
      },
      { $sort: { '_id.day': 1, '_id.hour': 1 } }
    ]);

    // Format hourly data for chart
    const chartData = hourlyData.map(data => ({
      hour: `${data._id.hour}:00`,
      count: data.count,
      volume: data.volume,
      flaggedCount: data.flaggedCount
    }));

    res.json({
      totalTransactions,
      totalFlagged,
      frozenAccounts,
      totalVolume,
      chartData
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
