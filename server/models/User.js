const mongoose = require('mongoose');

// User schema definition
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['user', 'analyst', 'admin'], 
    default: 'user' 
  },
  accountNumber: { type: String, required: true, unique: true },
  balance: { type: Number, default: 100000 },
  isFrozen: { type: Boolean, default: false }
}, {
  timestamps: true // Adds createdAt and updatedAt
});

module.exports = mongoose.model('User', userSchema);
