import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { getSocket } from '../utils/socket';
import { AlertOctagon } from 'lucide-react';

const FraudAlerts = () => {
  const { token } = useSelector(state => state.auth);
  const [alerts, setAlerts] = useState([]);

  // Fetch initial flagged transactions
  useEffect(() => {
    const fetchFlagged = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/admin/flagged', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) setAlerts(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchFlagged();
  }, [token]);

  // Listen for real-time alerts
  useEffect(() => {
    const socket = getSocket();
    if (socket) {
      socket.on('fraud_alert', (tx) => {
        setAlerts(prev => [tx, ...prev]);
      });
      
      socket.on('transaction_updated', (tx) => {
        setAlerts(prev => prev.map(a => a._id === tx._id ? {...a, status: tx.status} : a));
      });
    }

    return () => {
      if (socket) {
        socket.off('fraud_alert');
        socket.off('transaction_updated');
      }
    };
  }, []);

  const handleAction = async (action, txId, accountNumber = null) => {
    try {
      let endpoint = '';
      if (action === 'freeze') endpoint = `http://localhost:5000/api/admin/freeze/${accountNumber}`;
      else if (action === 'dispute') endpoint = `http://localhost:5000/api/transactions/${txId}/dispute`;
      else if (action === 'rollback') endpoint = `http://localhost:5000/api/transactions/${txId}/rollback`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        // Refresh local state or just let socket handle updates
        if (action === 'dispute' || action === 'rollback') {
          setAlerts(prev => prev.map(a => a._id === txId ? {...a, status: action === 'dispute' ? 'disputed' : 'rolled_back'} : a));
        }
        alert(`${action} successful`);
      } else {
        const data = await res.json();
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
      alert('Action failed');
    }
  };

  const getSeverityStyle = (severity) => {
    if (severity === 'high') return 'bg-red-50 border-red-200 text-red-800';
    if (severity === 'medium') return 'bg-orange-50 border-orange-200 text-orange-800';
    return 'bg-blue-50 border-blue-200 text-blue-800';
  };

  return (
    <div className="space-y-4 h-80 overflow-y-auto pr-2">
      {alerts.length === 0 && <div className="text-gray-400 text-sm italic">No active fraud alerts</div>}

      {alerts.map(alert => (
        <div key={alert._id} className={`p-4 rounded-lg border ${getSeverityStyle(alert.severity)}`}>
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center space-x-2">
              <AlertOctagon className="w-5 h-5" />
              <span className="font-semibold">{alert.transactionId}</span>
              <span className="text-xs px-2 py-0.5 bg-white bg-opacity-50 rounded uppercase font-bold">
                {alert.severity}
              </span>
            </div>
            <div className="font-bold text-lg">₹{alert.amount.toLocaleString()}</div>
          </div>
          
          <p className="text-sm mb-3 font-medium">{alert.flagReason}</p>
          
          <div className="text-xs mb-4 opacity-80 flex justify-between">
            <span>Sender: {alert.sender.name} ({alert.sender.accountNumber})</span>
            <span>Receiver: {alert.receiver.name} ({alert.receiver.accountNumber})</span>
          </div>

          <div className="flex space-x-2">
            <button 
              onClick={() => handleAction('freeze', alert._id, alert.sender.accountNumber)}
              className="px-3 py-1.5 bg-gray-800 text-white text-xs rounded hover:bg-gray-900"
            >
              Freeze Acc
            </button>
            {alert.status !== 'disputed' && alert.status !== 'rolled_back' && (
              <button 
                onClick={() => handleAction('dispute', alert._id)}
                className="px-3 py-1.5 bg-orange-500 text-white text-xs rounded hover:bg-orange-600"
              >
                Dispute
              </button>
            )}
            {alert.status !== 'rolled_back' && (
              <button 
                onClick={() => handleAction('rollback', alert._id)}
                className="px-3 py-1.5 bg-red-600 text-white text-xs rounded hover:bg-red-700"
              >
                Rollback
              </button>
            )}
            
            <span className="ml-auto text-xs self-center font-bold uppercase opacity-60">
              {alert.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default FraudAlerts;
