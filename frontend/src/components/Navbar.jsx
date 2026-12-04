import { NavLink, Link, useMatch } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Layers, ChartNoAxesColumnIncreasing, LogOut, AudioLines, BookOpen } from 'lucide-react';

export function Brand() {
  return <span className="dr-brand"><span className="dr-mark"><AudioLines size={23} strokeWidth={2.6}/></span>DevReady</span>;
}
export function Navbar() {
  const { user, logout } = useAuth();
  const session = useMatch('/session/*');
  if (!user) return null;
  return <header className="dr-nav shell-nav"><Link to="/dashboard" aria-label="DevReady dashboard"><Brand/></Link>
    <nav aria-label="Workspace">
      <NavLink to="/dashboard"><LayoutDashboard size={17}/>Dashboard</NavLink>
      <Link to="/session/new" className={session ? 'active' : undefined} aria-current={session ? 'location' : undefined}><Layers size={17}/>Practice</Link>
      <NavLink to="/notebook"><BookOpen size={17}/>Notebook</NavLink>
      <NavLink to="/profile"><ChartNoAxesColumnIncreasing size={17}/>Profile</NavLink>
    </nav><div className="dr-account"><span className="dr-avatar">{(user.fullName || user.email).slice(0,1).toUpperCase()}</span>
    <span className="shell-name" title={user.fullName || user.email}>{user.fullName || user.email}</span><button type="button" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={17}/></button></div></header>;
}
