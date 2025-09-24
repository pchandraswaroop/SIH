import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { User, Truck, History } from 'lucide-react';
import TransporterProfile from './transporter/TransporterProfile';
import AssignedDeliveries from './transporter/AssignedDeliveries';
import HistoryPage from '../HistoryPage';

const TransporterDashboard = () => {
  const location = useLocation();

  const navLinks = [
    { path: '', label: 'Profile', icon: User },
    { path: 'deliveries', label: 'Assigned Deliveries', icon: Truck },
    { path: 'history', label: 'Delivery History', icon: History },
  ];

  return (
    <div>
      {/* Top Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8 overflow-x-auto">
            {navLinks.map(link => {
              const fullPath = `/dashboard/${link.path}`.replace(/\/$/, '');
              const isActive = location.pathname === fullPath;
              return (
                <Link
                  key={link.path}
                  to={`/dashboard/${link.path}`}
                  className={`flex items-center space-x-2 py-4 px-2 border-b-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <link.icon className="h-5 w-5" />
                  <span className="font-medium">{link.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>
        <Routes>
          <Route index element={<TransporterProfile />} />
          <Route path="deliveries" element={<AssignedDeliveries />} />
          <Route path="history" element={<HistoryPage />} />
        </Routes>
      </main>
    </div>
  );
};

export default TransporterDashboard;
