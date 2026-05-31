import { useState, useEffect } from 'react';
import { getSocket } from '../utils/socket';

const TransactionFeed = () => {
  const [feed, setFeed] = useState([]);

  useEffect(() => {
    const socket = getSocket();
    if (socket) {
      socket.on('new_transaction', (tx) => {
        setFeed(prev => [tx, ...prev].slice(0, 10)); // keep last 10
      });
    }

    return () => {
      if (socket) socket.off('new_transaction');
    };
  }, []);

  const getStatusColor = (status) => {
    if (status === 'completed') return 'border-l-4 border-green-500';
    if (status === 'flagged') return 'border-l-4 border-yellow-500';
    if (status === 'blocked') return 'border-l-4 border-red-500';
    return 'border-l-4 border-gray-400';
  };

  return (
    <div className="space-y-3 h-80 overflow-y-auto pr-2">
      {feed.length === 0 && <div className="text-gray-400 text-sm italic">Waiting for new transactions...</div>}
      
      {feed.map(tx => (
        <div key={tx._id} className={`bg-gray-50 p-3 rounded shadow-sm flex justify-between items-center ${getStatusColor(tx.status)}`}>
          <div>
            <div className="font-medium text-sm">{tx.sender.name} → {tx.receiver.name}</div>
            <div className="text-xs text-gray-500">{new Date(tx.createdAt).toLocaleTimeString()} • {tx.type}</div>
          </div>
          <div className="text-right">
            <div className="font-bold">₹{tx.amount.toLocaleString()}</div>
            <div className="text-xs text-gray-400 uppercase">{tx.status}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default TransactionFeed;
