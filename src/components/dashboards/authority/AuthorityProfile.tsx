import useUser from '../../../hooks/useUser';
import { MapPin, Phone, Mail, Calendar, User as UserIcon, Shield } from 'lucide-react';

const AuthorityProfile = () => {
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
        {/* Red Header */}
        <div className="bg-red-600 rounded-xl p-6 md:p-8 mb-8 text-white shadow-lg">
          <div className="flex items-center">
            <div className="bg-white bg-opacity-20 p-4 rounded-full mr-6">
              <UserIcon className="h-10 w-10" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold">{user.fullName}</h1>
              <div className="flex items-center gap-3">
                <p className="text-lg capitalize text-red-200">{user.role}</p>
                {user.dealerVerified && (
                  <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded">
                    <Shield className="h-4 w-4" /> Verified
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
              <Shield className="h-6 w-6 mr-3 text-red-600" />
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

          {/* Middle & Right Column: Placeholder */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-md flex items-center justify-center">
            <p className="text-gray-500">Authority-specific information will be displayed here.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthorityProfile;
