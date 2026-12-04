import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Layers, ChartNoAxesColumnIncreasing, LogOut, AudioLines, BookOpen } from 'lucide-react';

export function Brand() {
  return <span className="dr-brand"><span className="dr-mark"><AudioLines size={23} strokeWidth={2.6}/></span>DevReady</span>;
}
export function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return <header className="dr-nav"><Link to="/dashboard" aria-label="DevReady dashboard"><Brand/></Link>
    <nav aria-label="Workspace">
      <NavLink to="/dashboard"><LayoutDashboard size={17}/>Dashboard</NavLink>
      <NavLink to="/session/new"><Layers size={17}/>Practice</NavLink>
      <NavLink to="/notebook"><BookOpen size={17}/>Notebook</NavLink>
      <NavLink to="/profile"><ChartNoAxesColumnIncreasing size={17}/>Profile</NavLink>
    </nav><div className="dr-account"><span className="dr-avatar">{(user.fullName || user.email).slice(0,1).toUpperCase()}</span>
    <span>{user.fullName || user.email}</span><button type="button" onClick={logout} aria-label="Sign out"><LogOut size={17}/></button></div></header>;
}
