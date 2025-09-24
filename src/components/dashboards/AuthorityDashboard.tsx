import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import AuthorityProfile from './authority/AuthorityProfile';
import Alerts from './authority/Alerts';
import Verifications from './authority/Verifications';
import UserVerifications from './authority/UserVerifications';

const AuthorityDashboard = () => {
  const location = useLocation();

  const nav = [
    { path: '', label: 'Profile' },
    { path: 'alerts', label: 'Alerts' },
    { path: 'user-verifications', label: 'User Verifications' },
    { path: 'product-verifications', label: 'Product Verifications' },
  ];

  return (
    <div>
      <div className="p-4 bg-red-100 border-b">
        <h1 className="text-xl font-bold">Authority Dashboard</h1>
        <div className="mt-2 flex gap-4">
          {nav.map(n => {
            const full = `/dashboard/${n.path}`.replace(/\/$/, '');
            const isActive = location.pathname === full;
            return (
              <Link key={n.path} to={`/dashboard/${n.path}`} className={`text-sm font-medium ${isActive ? 'text-red-700' : 'text-red-600 hover:underline'}`}>
                {n.label}
              </Link>
            );
          })}
        </div>
      </div>
      <main className="p-4">
        <Routes>
          <Route index element={<AuthorityProfile />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="user-verifications" element={<UserVerifications />} />
          <Route path="product-verifications" element={<Verifications />} />
        </Routes>
      </main>
    </div>
  );
};

export default AuthorityDashboard;
