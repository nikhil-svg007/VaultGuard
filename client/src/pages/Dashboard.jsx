import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { getSocket } from '../utils/socket';
import { Send, ArrowUpRight, ArrowDownLeft, ShieldCheck, Activity, CreditCard } from 'lucide-react';

const Dashboard = () => {
  const { user, token } = useSelector(state => state.auth);
  const [balance, setBalance] = useState(user.balance);
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({ receiverAccountNumber: '', amount: '', type: 'IMPS', note: '' });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchTransactions();
    
    const socket = getSocket();
    if (socket) {
      socket.on('new_transaction', (tx) => {
        setTransactions(prev => [tx, ...prev].slice(0, 6));
        if (tx.status === 'completed') {
          if (tx.sender._id === user._id) setBalance(prev => prev - tx.amount);
          else if (tx.receiver._id === user._id) setBalance(prev => prev + tx.amount);
        }
      });
    }
    return () => { if (socket) socket.off('new_transaction'); };
  }, []);

  const fetchTransactions = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/transactions/history?limit=6', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setTransactions(data);
    } catch (err) { console.error(err); }
  };

  const handleSendMoney = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('http://localhost:5000/api/transactions/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ...form, amount: Number(form.amount) })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message);

      setMessage({ type: 'success', text: `Transaction ${data.status}! ID: ${data.transactionId}` });
      setForm({ receiverAccountNumber: '', amount: '', type: 'IMPS', note: '' });
      if (data.status === 'completed') setBalance(prev => prev - data.amount);
      
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setIsLoading(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 5000); // clear message after 5s
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Good afternoon, {user.name.split(' ')[0]}</h1>
          <p className="text-gray-500 mt-1 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-green-500" /> Account protected & secured
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Balance & Quick Transfer */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Premium Balance Card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white p-8 shadow-2xl shadow-gray-900/20">
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-white opacity-5 rounded-full blur-2xl"></div>
            <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-40 h-40 bg-blue-500 opacity-20 rounded-full blur-3xl"></div>
            
            <div className="relative z-10 flex justify-between items-start">
              <div>
                <p className="text-gray-400 font-medium tracking-wide uppercase text-xs mb-1">Available Balance</p>
                <div className="text-5xl font-extrabold tracking-tight">
                  <span className="text-gray-400 font-normal mr-1">₹</span>
                  {balance.toLocaleString()}
                </div>
              </div>
              <div className="bg-white/10 p-3 rounded-xl backdrop-blur-md">
                <CreditCard className="w-8 h-8 text-white/80" />
              </div>
            </div>
            
            <div className="relative z-10 mt-10 flex justify-between items-end">
              <div>
                <p className="text-gray-400 text-xs mb-1 uppercase tracking-wider">Account Number</p>
                <p className="text-xl font-mono tracking-widest text-gray-200">
                  {user.accountNumber.match(/.{1,4}/g).join(' ')}
                </p>
              </div>
              <div className="flex gap-2">
                <span className="w-8 h-5 rounded-md bg-red-500/80 inline-block"></span>
                <span className="w-8 h-5 rounded-md bg-orange-400/80 -ml-4 inline-block mix-blend-multiply"></span>
              </div>
            </div>
          </div>

          {/* Quick Transfer Form */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-50 p-2.5 rounded-xl">
                <Send className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-800">Quick Transfer</h2>
            </div>
            
            {message.text && (
              <div className={`p-4 rounded-xl mb-6 text-sm font-medium flex items-center gap-2 ${message.type === 'error' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-green-50 text-green-700 border border-green-100'}`}>
                {message.type === 'success' && <ShieldCheck className="w-4 h-4" />}
                {message.text}
              </div>
            )}

            <form onSubmit={handleSendMoney} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700">Receiver Account</label>
                  <input type="text" required placeholder="10-digit account number"
                    className="w-full bg-gray-50 border border-gray-200 px-4 py-3 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    value={form.receiverAccountNumber} onChange={e => setForm({...form, receiverAccountNumber: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700">Amount (₹)</label>
                  <input type="number" required min="1" placeholder="0.00"
                    className="w-full bg-gray-50 border border-gray-200 px-4 py-3 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium"
                    value={form.amount} onChange={e => setForm({...form, amount: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700">Transfer Mode</label>
                  <select className="w-full bg-gray-50 border border-gray-200 px-4 py-3 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all appearance-none cursor-pointer"
                    value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                    <option value="IMPS">IMPS (Instant)</option>
                    <option value="NEFT">NEFT (Standard)</option>
                    <option value="UPI">UPI Transfer</option>
                    <option value="RTGS">RTGS (Large Value)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700">Note <span className="text-gray-400 font-normal">(Optional)</span></label>
                  <input type="text" placeholder="What's this for?"
                    className="w-full bg-gray-50 border border-gray-200 px-4 py-3 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    value={form.note} onChange={e => setForm({...form, note: e.target.value})}
                  />
                </div>
              </div>

              <button type="submit" disabled={isLoading} className="w-full relative group overflow-hidden rounded-xl bg-gray-900 text-white font-semibold py-3.5 mt-2 hover:bg-black transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed">
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {isLoading ? 'Processing...' : 'Securely Send Money'}
                  {!isLoading && <Send className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                </span>
                <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Recent Activity */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-full">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-purple-50 p-2.5 rounded-xl">
                  <Activity className="w-5 h-5 text-purple-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-800">Recent Activity</h2>
              </div>
              <a href="/transactions" className="text-sm font-medium text-blue-600 hover:text-blue-700">View All</a>
            </div>

            <div className="space-y-4">
              {transactions.length === 0 && <div className="text-center py-10 text-gray-400">No activity yet</div>}
              
              {transactions.map(tx => {
                const isSender = tx.sender._id === user._id || tx.sender === user._id;
                return (
                  <div key={tx._id} className="group p-3 rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-between cursor-default border border-transparent hover:border-gray-100">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-full flex-shrink-0 ${isSender ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
                        {isSender ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">
                          {isSender ? tx.receiver.name : tx.sender.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{tx.type} • {new Date(tx.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className={`font-bold ${isSender ? 'text-gray-900' : 'text-green-600'}`}>
                        {isSender ? '-' : '+'}₹{tx.amount.toLocaleString()}
                      </div>
                      {tx.isFlagged && <div className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-700 uppercase tracking-wider">Flagged</div>}
                      {!tx.isFlagged && tx.status === 'completed' && <div className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-500 uppercase tracking-wider">Success</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default Dashboard;
