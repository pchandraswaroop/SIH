import React from 'react';
import FarmerDashboard from './dashboards/FarmerDashboard';
import MerchantDashboard from './dashboards/MerchantDashboard';
import TransporterDashboard from './dashboards/TransporterDashboard';
import AuthorityDashboard from './dashboards/AuthorityDashboard';
import useUser from '../hooks/useUser';

const Dashboard = () => {
  const { user } = useUser();

  if (!user) {
    return <div>Loading...</div>;
  }

  switch (user.role) {
    case 'farmer':
      return <FarmerDashboard />;
    case 'merchant':
      return <MerchantDashboard />;
    case 'transporter':
      return <TransporterDashboard />;
    case 'authority':
      return <AuthorityDashboard />;
    default:
      return <div>Unknown role</div>;
  }
};

export default Dashboard;
