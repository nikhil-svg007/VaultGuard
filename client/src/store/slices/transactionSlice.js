import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  transactions: [],
  flaggedTransactions: [],
  stats: null,
  loading: false,
};

const transactionSlice = createSlice({
  name: 'transaction',
  initialState,
  reducers: {
    setTransactions: (state, action) => {
      state.transactions = action.payload;
    },
    addTransaction: (state, action) => {
      state.transactions.unshift(action.payload);
    },
    setFlaggedTransactions: (state, action) => {
      state.flaggedTransactions = action.payload;
    },
    updateTransactionStatus: (state, action) => {
      const { id, status } = action.payload;
      const tx = state.transactions.find(t => t._id === id);
      if (tx) tx.status = status;
      const flaggedTx = state.flaggedTransactions.find(t => t._id === id);
      if (flaggedTx) flaggedTx.status = status;
    },
    setStats: (state, action) => {
      state.stats = action.payload;
    },
  },
});

export const { 
  setTransactions, 
  addTransaction, 
  setFlaggedTransactions, 
  updateTransactionStatus,
  setStats 
} = transactionSlice.actions;
export default transactionSlice.reducer;
