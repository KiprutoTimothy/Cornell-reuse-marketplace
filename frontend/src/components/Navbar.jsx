import React from "react";
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Plus, Recycle } from 'lucide-react';

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const navClass = ({ isActive }) => `nav-link ${isActive ? 'active' : ''}`;
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link className="brand" to="/">
          <span className="brand-mark">BR</span>
          <span><strong>Big Red Market</strong><small>Cornell reuse marketplace</small></span>
        </Link>
        <nav className="main-nav">
          <NavLink className={navClass} to="/marketplace">Marketplace</NavLink>
          <NavLink className={navClass} to="/search">Search</NavLink>
          <NavLink className={navClass} to="/my-listings">My Listings</NavLink>
          <NavLink className={navClass} to="/donation"><Recycle size={16}/> Donate</NavLink>
        </nav>
        <div className="nav-actions">
          <button className="icon-btn" aria-label="Notifications"><Bell size={18}/></button>
          <button className="btn btn-primary btn-small" onClick={() => navigate('/create')}><Plus size={17}/> Post item</button>
          {user ? (
            <button className="user-pill" onClick={onLogout} title="Log out">
              <span className="avatar">{user.name?.[0] || 'G'}</span>
              <span>{user.name || 'Student'}</span><LogOut size={15}/>
            </button>
          ) : <button className="btn btn-ghost btn-small" onClick={() => navigate('/login')}>Log in</button>}
        </div>
      </div>
    </header>
  );
}
