const mongoose = require('mongoose');

// AuditLog schema definition
const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetAccount: { type: String, required: true },
  metadata: { type: Object, default: {} }
}, {
  timestamps: true // Adds createdAt and updatedAt
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
