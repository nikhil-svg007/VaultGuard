const mongoose = require('mongoose');

// Transaction schema definition
const transactionSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  type: { 
    type: String, 
    enum: ['NEFT', 'IMPS', 'UPI', 'RTGS'], 
    required: true 
  },
  status: { 
    type: String, 
    enum: ['pending', 'completed', 'flagged', 'blocked', 'disputed', 'rolled_back'],
    default: 'pending'
  },
  isFlagged: { type: Boolean, default: false },
  flagReason: { type: String, default: null },
  severity: { 
    type: String, 
    enum: ['low', 'medium', 'high', null], 
    default: null 
  },
  note: { type: String, default: '' }
}, {
  timestamps: true // Adds createdAt and updatedAt
});

module.exports = mongoose.model('Transaction', transactionSchema);
