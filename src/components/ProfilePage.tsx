import React, { useState, useEffect } from 'react';
import { User, MapPin, Phone, Mail, Shield, Calendar, Award, Verified, Repeat } from 'lucide-react';
import api from '../api'; // Import the new api client

const ProfilePage = () => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');
      try {
        // Fetch profile and activity data in parallel
        const [profileRes, activityRes] = await Promise.all([
          api.get('/data/profile'),
          api.get('/data/recent-activity')
        ]);

        setProfile(profileRes.data);
        setRecentActivity(activityRes.data);

      } catch (err: any) {
        console.error('Error fetching profile data:', err);
        setError(err.response?.data?.msg || 'Could not load profile data. Please try again later.');
      }
      setLoading(false);
    };

    fetchProfile();
  }, []);

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  // Updated to work with the new API response structure
  const getActivityTitle = (activity: any, currentUserId: string) => {
    if (activity.from_user?._id === currentUserId) {
      return `Transfer to ${activity.to_user?.full_name || 'another user'}`;
    }
    return `Transfer from ${activity.from_user?.full_name || 'another user'}`;
  };

  const getActivityStatus = (status: string) => {
    switch (status) {
      case 'pending': return 'Requested';
      case 'confirmed': return 'Completed';
      case 'rejected': return 'Rejected';
      default: return status;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg text-gray-600">Loading profile...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md" role="alert">
        <p className="font-bold">Error</p>
        <p>{error}</p>
      </div>
    );
  }

  if (!profile) {
    return <div>Could not load profile. Please make sure you are logged in and have a profile.</div>;
  }

  const joinDate = profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'N/A';

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-8">
          <div className="flex items-center space-x-6">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
              <User className="h-16 w-16 text-white" />
            </div>
            <div className="text-white">
              <h1 className="text-3xl font-bold">{profile.fullName || 'User'}</h1>
              <p className="text-green-100 text-lg">{profile.role || 'Role not set'}</p>
              <div className="flex items-center space-x-2 mt-2">
                {profile.verificationStatus === 'Verified' && (
                  <>
                    <Verified className="h-5 w-5 text-green-200" />
                    <span className="text-green-200">Verified Account</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Shield className="h-5 w-5 text-green-600 mr-2" />
                Account Details
              </h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <MapPin className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-600">{profile.location || 'Location not set'}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-600">{profile.mobile || 'Mobile not set'}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-600">{profile.email || 'Email not set'}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-600">Joined {joinDate}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Award className="h-5 w-5 text-green-600 mr-2" />
                Statistics
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-green-600">{profile.total_batches || 0}</div>
                  <div className="text-sm text-gray-600">Total Batches</div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-blue-600">{profile.total_units || 0}</div>
                  <div className="text-sm text-gray-600">Total Units</div>
                </div>
                <div className="bg-yellow-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-yellow-600">{profile.active_transfers || 0}</div>
                  <div className="text-sm text-gray-600">Active Transfers</div>
                </div>
                <div className="bg-purple-50 rounded-lg p-4">
                  <div className="text-2xl font-bold text-purple-600">{profile.success_rate || 'N/A'}%</div>
                  <div className="text-sm text-gray-600">Success Rate</div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Blockchain Info</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-500 mb-1">Public Key</div>
                <div className="font-mono text-xs bg-white rounded p-2 border break-all">
                  {profile.publicKey || 'Not available'}
                </div>
              </div>
              <button className="w-full bg-green-600 text-white rounded-lg py-2 px-4 hover:bg-green-700 transition-colors">
                View on Blockchain
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
        </div>
        <div className="p-6">
          {recentActivity.length > 0 ? (
            <ul className="space-y-4">
              {recentActivity.map((activity) => (
                <li key={activity._id} className="flex items-center space-x-4">
                  <div className="bg-gray-100 rounded-full p-3">
                    <Repeat className="h-5 w-5 text-gray-500" />
                  </div>
                  <div className="flex-grow">
                    <p className="font-semibold text-gray-800">{getActivityTitle(activity, profile._id)}</p>
                    <p className="text-sm text-gray-500">{formatRelativeTime(activity.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm text-gray-800">{activity.quantity} Units</p>
                    <p className={`text-xs font-medium ${
                      activity.status === 'confirmed' ? 'text-green-600' :
                      activity.status === 'pending' ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {getActivityStatus(activity.status)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No recent activity found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;