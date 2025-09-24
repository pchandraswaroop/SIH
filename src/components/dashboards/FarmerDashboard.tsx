import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { User, Package, Send, History, Search, Clock } from 'lucide-react';

import FarmerProfile from './farmer/FarmerProfile';
import HarvestInventory from './farmer/HarvestInventory';
import TransferRequests from './farmer/TransferRequests';
import HistoryPage from '../HistoryPage';
import MerchantsDirectory from './farmer/MerchantsDirectory';
import PendingTransfers from './farmer/PendingTransfers';

const FarmerDashboard = () => {
  const location = useLocation();

  const navLinks = [
    { path: '', label: 'Profile', icon: User },
    { path: 'inventory', label: 'Harvest Inventory', icon: Package },
    { path: 'transfer-requests', label: 'Transfer Requests', icon: Send },
    { path: 'history', label: 'History', icon: History },
    { path: 'merchants', label: 'Merchants Directory', icon: Search },
    { path: 'pending', label: 'Pending Transfers', icon: Clock },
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
                      ? 'border-green-500 text-green-600'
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
          <Route index element={<FarmerProfile />} />
          <Route path="inventory" element={<HarvestInventory />} />
          <Route path="transfer-requests" element={<TransferRequests />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="merchants" element={<MerchantsDirectory />} />
          <Route path="pending" element={<PendingTransfers />} />
        </Routes>
      </main>
    </div>
  );
};

export default FarmerDashboard;
