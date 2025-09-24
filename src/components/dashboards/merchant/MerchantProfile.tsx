import React from 'react';
import useUser from '../../../hooks/useUser';
import api from '../../../api';
import { MapPin, Phone, Mail, Calendar, User as UserIcon, BarChart2, Shield } from 'lucide-react';

const MerchantProfile = () => {
  const { user } = useUser();
  const [verificationStatus, setVerificationStatus] = React.useState<'idle' | 'pending' | 'verified' | 'error'>('idle');
  const [requesting, setRequesting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user?.dealerVerified) {
      setVerificationStatus('verified');
    } else if (user) {
      // Check for pending requests if user exists and is not verified
      api.get('/data/verification-requests?type=user').then(res => {
        if (res.data && res.data.length > 0 && res.data[0].status === 'pending') {
          setVerificationStatus('pending');
        } else {
          setVerificationStatus('idle');
        }
      });
    }
  }, [user]); // Depend on user object itself

  if (!user) {
    return <div>Loading profile...</div>;
  }

  const joinDate = new Date(user.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handleRequestVerification = async () => {
    setRequesting(true);
    setError(null);
    try {
      await api.post('/data/request-verification');
      setVerificationStatus('pending');
    } catch (err: any) {
      setError(err?.response?.data?.msg || 'Failed to request verification');
      setVerificationStatus('error');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Blue Header */}
        <div className="bg-blue-600 rounded-xl p-6 md:p-8 mb-8 text-white shadow-lg">
          <div className="flex items-center">
            <div className="bg-white bg-opacity-20 p-4 rounded-full mr-6">
              <UserIcon className="h-10 w-10" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold">{user.fullName}</h1>
              <div className="flex items-center gap-3">
                <p className="text-lg capitalize text-blue-200">{user.role}</p>
                {user.dealerVerified && (
                  <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded">
                    <Shield className="h-4 w-4" /> Dealer Verified
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Account Details */}
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <Shield className="h-6 w-6 mr-3 text-blue-600" />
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

            {/* Verification Section */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h4 className="text-lg font-semibold text-gray-800 mb-3">Verification Status</h4>
              {verificationStatus === 'verified' ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Shield className="h-5 w-5" />
                  <span className="font-medium">Verified by Government Authority</span>
                </div>
              ) : verificationStatus === 'pending' ? (
                <div className="flex items-center gap-2 text-yellow-600">
                  <div className="animate-spin h-4 w-4 border-2 border-yellow-600 border-t-transparent rounded-full"></div>
                  <span className="font-medium">Verification Pending</span>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-gray-600 mb-3">
                    Get verified by government authority to build trust with other users.
                  </p>
                  <button
                    onClick={handleRequestVerification}
                    disabled={requesting}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {requesting ? 'Requesting...' : 'Request Verification'}
                  </button>
                  {error && (
                    <p className="text-red-600 text-sm mt-2">{error}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Middle & Right Column: Placeholder */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-md flex items-center justify-center">
            <p className="text-gray-500">Merchant-specific information will be displayed here.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MerchantProfile;
