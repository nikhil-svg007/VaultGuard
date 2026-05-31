import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';

const AuditLog = () => {
  const { token } = useSelector(state => state.auth);
  const [logs, setLogs] = useState([]);

  const fetchLogs = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/audit-log?limit=10', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setLogs(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 30000); // auto refresh every 30s
    return () => clearInterval(interval);
  }, [token]);

  return (
    <div className="overflow-x-auto h-80">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 bg-white">
          <tr className="border-b text-gray-500">
            <th className="pb-2 font-medium">Time</th>
            <th className="pb-2 font-medium">Action</th>
            <th className="pb-2 font-medium">User</th>
            <th className="pb-2 font-medium">Target</th>
          </tr>
        </thead>
        <tbody>
          {logs.map(log => (
            <tr key={log._id} className="border-b last:border-0 hover:bg-gray-50">
              <td className="py-2 text-xs text-gray-500">{new Date(log.createdAt).toLocaleString()}</td>
              <td className="py-2 font-medium text-gray-700">{log.action}</td>
              <td className="py-2">{log.performedBy?.name}</td>
              <td className="py-2 font-mono text-xs">{log.targetAccount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AuditLog;
