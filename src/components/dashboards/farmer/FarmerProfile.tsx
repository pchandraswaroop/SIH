import React from 'react';
import useUser from '../../../hooks/useUser';
import { MapPin, Phone, Mail, Calendar, User as UserIcon, BarChart2, Shield } from 'lucide-react';

const FarmerProfile = () => {
  const { user } = useUser();

  if (!user) {
    return <div>Loading profile...</div>;
  }

  const joinDate = new Date(user.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="bg-gray-50 min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Green Header */}
        <div className="bg-green-600 rounded-xl p-6 md:p-8 mb-8 text-white shadow-lg">
          <div className="flex items-center">
            <div className="bg-white bg-opacity-20 p-4 rounded-full mr-6">
              <UserIcon className="h-10 w-10" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold">{user.fullName}</h1>
              <p className="text-lg capitalize text-green-200">{user.role}</p>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Account Details */}
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <Shield className="h-6 w-6 mr-3 text-green-600" />
              Account Details
            </h3>
            <ul className="space-y-4 text-gray-600">
              <li className="flex items-start">
                <MapPin className="h-5 w-5 mr-4 mt-1 text-gray-400 flex-shrink-0" />
                <span>{user.location}</span>
              </li>
              <li className="flex items-center">
                <Phone className="h-5 w-5 mr-4 text-gray-400 flex-shrink-0" />
                <span>{user.mobile}</span>
              </li>
              <li className="flex items-center">
                <Mail className="h-5 w-5 mr-4 text-gray-400 flex-shrink-0" />
                <span>{user.email}</span>
              </li>
              <li className="flex items-center">
                <Calendar className="h-5 w-5 mr-4 text-gray-400 flex-shrink-0" />
                <span>Joined {joinDate}</span>
              </li>
            </ul>
          </div>

          {/* Middle Column: Statistics */}
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
                <BarChart2 className="h-6 w-6 mr-3 text-green-600" />
                Statistics
            </h3>
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-100 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-green-800">0</p>
                    <p className="text-sm text-green-700">Total Batches</p>
                </div>
                <div className="bg-blue-100 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-blue-800">0</p>
                    <p className="text-sm text-blue-700">Total Units</p>
                </div>
                <div className="bg-yellow-100 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-yellow-800">0</p>
                    <p className="text-sm text-yellow-700">Active Transfers</p>
                </div>
                <div className="bg-purple-100 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-purple-800">N/A%</p>
                    <p className="text-sm text-purple-700">Success Rate</p>
                </div>
            </div>
          </div>

          {/* Right Column: Blockchain Info */}
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-800 mb-6">Blockchain Info</h3>
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Public Key</label>
                    <div className="bg-gray-100 p-3 rounded-lg text-gray-700 text-sm break-all">
                        Not available
                    </div>
                </div>
                <button className="w-full bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 transition-colors">
                    View on Blockchain
                </button>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="mt-8 bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Recent Activity</h3>
            <p className="text-gray-500">No recent activity to display.</p>
        </div>
      </div>
    </div>
  );
};

export default FarmerProfile;
