import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';

const Transactions = () => {
  const { token } = useSelector(state => state.auth);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/transactions/history?limit=50', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setTransactions(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, [token]);

  const getStatusColor = (status) => {
    switch(status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'flagged': return 'bg-yellow-100 text-yellow-700';
      case 'blocked': return 'bg-red-100 text-red-700';
      case 'disputed': return 'bg-orange-100 text-orange-700';
      case 'rolled_back': return 'bg-gray-100 text-gray-700';
      default: return 'bg-blue-100 text-blue-700';
    }
  };

  return (
    <div className="max-w-6xl mx-auto bg-white p-6 rounded-xl shadow-sm border">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Transaction History</h2>
      
      {loading ? (
        <div className="text-center py-10 text-gray-500">Loading transactions...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-t text-sm text-gray-600">
                <th className="p-3 font-medium">ID / Time</th>
                <th className="p-3 font-medium">Sender</th>
                <th className="p-3 font-medium">Receiver</th>
                <th className="p-3 font-medium">Type</th>
                <th className="p-3 font-medium">Amount</th>
                <th className="p-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(tx => (
                <tr key={tx._id} className="border-b hover:bg-gray-50">
                  <td className="p-3">
                    <div className="font-medium text-xs text-gray-800">{tx.transactionId}</div>
                    <div className="text-xs text-gray-500">{new Date(tx.createdAt).toLocaleString()}</div>
                  </td>
                  <td className="p-3 text-sm">{tx.sender.name}</td>
                  <td className="p-3 text-sm">{tx.receiver.name}</td>
                  <td className="p-3 text-sm font-medium">{tx.type}</td>
                  <td className="p-3 font-semibold">₹{tx.amount.toLocaleString()}</td>
                  <td className="p-3 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(tx.status)}`}>
                      {tx.status.toUpperCase()}
                    </span>
                    {tx.isFlagged && tx.severity && (
                      <span className="ml-1 text-[10px] text-red-600 font-bold">⚠️</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {transactions.length === 0 && <div className="text-center py-10 text-gray-500">No transactions found</div>}
        </div>
      )}
    </div>
  );
};

export default Transactions;
