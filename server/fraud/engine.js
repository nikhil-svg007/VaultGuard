// Check a transaction against fraud rules
const checkFraud = (transaction, recentTransactions) => {
  const { amount, type, receiverAccountNumber, senderAccountNumber } = transaction;

  // Rule 1: Check if amount exceeds 2,00,000 threshold
  if (amount > 200000) {
    return {
      isFlagged: true,
      flagReason: 'Large amount transfer exceeds ₹2,00,000 threshold',
      severity: 'high'
    };
  }

  // Rule 2: Check for 4 or more transactions in under 2 minutes
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  const recentTwoMins = recentTransactions.filter(tx => new Date(tx.createdAt) >= twoMinutesAgo);
  if (recentTwoMins.length >= 4) {
    return {
      isFlagged: true,
      flagReason: 'Velocity alert: 4+ transactions in under 2 minutes',
      severity: 'high'
    };
  }

  // Rule 3: Check if current hour is between 11 PM (23) and 5 AM
  const currentHour = new Date().getHours();
  if (currentHour >= 23 || currentHour < 5) {
    return {
      isFlagged: true,
      flagReason: 'Transaction during unusual hours (11 PM – 5 AM)',
      severity: 'medium'
    };
  }

  // Rule 4: Check for suspiciously round amounts like exactly 1,00,000 or 2,00,000
  if (amount >= 100000 && amount % 100000 === 0) {
    return {
      isFlagged: true,
      flagReason: 'Suspiciously round amount detected',
      severity: 'medium'
    };
  }

  // Rule 5: Check for 3 or more transfers to the same receiver in last 10 minutes
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const recentTenMinsSameReceiver = recentTransactions.filter(
    tx => tx.receiver.accountNumber === receiverAccountNumber && new Date(tx.createdAt) >= tenMinutesAgo
  );
  if (recentTenMinsSameReceiver.length >= 3) {
    return {
      isFlagged: true,
      flagReason: 'Rapid successive transfers to same account',
      severity: 'medium'
    };
  }

  // Rule 6: Check if sender has never sent to this receiver before
  const previousTransfers = recentTransactions.filter(tx => tx.receiver.accountNumber === receiverAccountNumber);
  if (previousTransfers.length === 0) {
    return {
      isFlagged: true,
      flagReason: 'First-time transfer to this beneficiary',
      severity: 'low'
    };
  }

  // If no rules match, transaction is clean
  return {
    isFlagged: false,
    flagReason: null,
    severity: null
  };
};

module.exports = { checkFraud };
