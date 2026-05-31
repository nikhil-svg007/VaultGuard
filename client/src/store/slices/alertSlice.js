import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  alerts: [],
};

const alertSlice = createSlice({
  name: 'alert',
  initialState,
  reducers: {
    addAlert: (state, action) => {
      state.alerts.unshift(action.payload);
    },
    removeAlert: (state, action) => {
      state.alerts = state.alerts.filter(a => a._id !== action.payload);
    },
    clearAlerts: (state) => {
      state.alerts = [];
    }
  },
});

export const { addAlert, removeAlert, clearAlerts } = alertSlice.actions;
export default alertSlice.reducer;
