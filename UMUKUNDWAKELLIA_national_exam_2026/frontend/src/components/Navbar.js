import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navLinks = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/stockin', label: 'Stock In' },
  { path: '/stockout', label: 'Stock Out' },
  { path: '/reports', label: 'Reports' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <nav className="text-white shadow-lg" style={{ background: '#312E81' }}>
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        <span className="text-xl font-bold tracking-wide text-white">DAB Enterprise LTD</span>
        <div className="flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`text-sm font-medium transition ${
                location.pathname === link.path
                  ? 'text-white underline underline-offset-4'
                  : 'text-indigo-200 hover:text-white'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <span className="text-sm text-indigo-200">👤 {user?.user_name}</span>
          <button
            onClick={logout}
            className="text-sm font-semibold px-3 py-1 rounded-lg transition"
            style={{ background: '#1D4ED8', color: 'white' }}
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
