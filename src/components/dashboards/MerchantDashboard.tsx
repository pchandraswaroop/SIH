import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { User, Package, Truck, History } from 'lucide-react';
import MerchantProfile from './merchant/MerchantProfile';
import IncomingRequests from './merchant/IncomingRequests';
import PendingDeliveries from './merchant/PendingDeliveries';
import HistoryPage from '../HistoryPage';
import MerchantInventory from './merchant/MerchantInventory';
import MerchantTransferRequests from './merchant/TransferRequests';
import MerchantsDirectory from './farmer/MerchantsDirectory';
import MerchantManufacture from './merchant/MerchantManufacture';
import MerchantProducts from './merchant/MerchantProducts';
import PendingTransfers from './merchant/PendingTransfers';

const MerchantDashboard = () => {
  const location = useLocation();

  const navLinks = [
    { path: '', label: 'Profile', icon: User },
    { path: 'incoming-requests', label: 'Incoming Requests', icon: Package },
    { path: 'pending-transfers', label: 'Pending Transfers', icon: Truck },
    { path: 'pending-deliveries', label: 'Pending Deliveries', icon: Truck },
    { path: 'merchants-inventory', label: 'Inventory', icon: Package },
    { path: 'transfer-requests', label: 'Transfer Requests', icon: Truck },
    { path: 'manufacture', label: 'Manufacture', icon: Package },
    { path: 'products', label: 'Products', icon: Package },
    { path: 'merchants', label: 'Merchants Directory', icon: Package },
    { path: 'history', label: 'History', icon: History },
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
                      ? 'border-blue-500 text-blue-600'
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
          <Route index element={<MerchantProfile />} />
          <Route path="incoming-requests" element={<IncomingRequests />} />
          <Route path="pending-transfers" element={<PendingTransfers />} />
          <Route path="pending-deliveries" element={<PendingDeliveries />} />
          <Route path="merchants-inventory" element={<MerchantInventory />} />
          <Route path="transfer-requests" element={<MerchantTransferRequests />} />
          <Route path="manufacture" element={<MerchantManufacture />} />
          <Route path="products" element={<MerchantProducts />} />
          <Route path="merchants" element={<MerchantsDirectory />} />
          <Route path="history" element={<HistoryPage />} />
        </Routes>
      </main>
    </div>
  );
};

export default MerchantDashboard;
