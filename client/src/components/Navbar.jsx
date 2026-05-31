import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';
import { LogOut, ShieldAlert } from 'lucide-react';

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <nav className="bg-white shadow-sm border-b px-6 py-4 flex justify-between items-center">
      <div className="flex items-center space-x-2">
        <ShieldAlert className="text-blue-600 w-8 h-8" />
        <Link to={user?.role === 'user' ? '/dashboard' : '/admin'} className="text-2xl font-bold text-gray-800">
          VaultGuard
        </Link>
      </div>

      <div className="flex items-center space-x-6">
        <Link to="/transactions" className="text-gray-600 hover:text-blue-600 font-medium">Transactions</Link>
        
        <div className="flex items-center space-x-3 border-l pl-6">
          <div className="text-right">
            <p className="font-semibold text-gray-800">{user?.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full ${user?.role === 'admin' ? 'bg-purple-100 text-purple-700' : user?.role === 'analyst' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
              {user?.role.toUpperCase()}
            </span>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
