import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Charts from '../components/Charts';
import FraudAlerts from '../components/FraudAlerts';
import TransactionFeed from '../components/TransactionFeed';
import AuditLog from '../components/AuditLog';

const Admin = () => {
  const { token } = useSelector(state => state.auth);
  const [stats, setStats] = useState({
    totalTransactions: 0,
    totalFlagged: 0,
    frozenAccounts: 0,
    totalVolume: 0,
    chartData: []
  });

  useEffect(() => {
    fetchStats();
    // Refresh stats every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
        <div className="text-sm text-gray-500">Real-time updates active</div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-l-4 border-blue-500">
          <div className="text-sm text-gray-500 font-medium">Transactions Today</div>
          <div className="text-2xl font-bold text-gray-800">{stats.totalTransactions}</div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-l-4 border-red-500">
          <div className="text-sm text-gray-500 font-medium">Flagged Today</div>
          <div className="text-2xl font-bold text-red-600">{stats.totalFlagged}</div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-l-4 border-yellow-500">
          <div className="text-sm text-gray-500 font-medium">Frozen Accounts</div>
          <div className="text-2xl font-bold text-gray-800">{stats.frozenAccounts}</div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-l-4 border-green-500">
          <div className="text-sm text-gray-500 font-medium">Volume Today (₹)</div>
          <div className="text-2xl font-bold text-gray-800">{stats.totalVolume.toLocaleString()}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Charts */}
          <div className="bg-white p-6 rounded-xl shadow-sm border h-80 flex flex-col">
            <h2 className="text-lg font-semibold mb-4">Transaction Volume (24h)</h2>
            <div className="flex-grow">
              <Charts data={stats.chartData} />
            </div>
          </div>
          
          {/* Live Feed */}
          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>
              Live Transaction Feed
            </h2>
            <TransactionFeed />
          </div>
        </div>

        <div className="space-y-6">
          {/* Fraud Alerts */}
          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <h2 className="text-lg font-semibold text-red-600 mb-4 flex items-center">
              <span className="w-2 h-2 rounded-full bg-red-600 mr-2 animate-pulse"></span>
              Active Fraud Alerts
            </h2>
            <FraudAlerts />
          </div>

          {/* Audit Log */}
          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
            <AuditLog />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;
