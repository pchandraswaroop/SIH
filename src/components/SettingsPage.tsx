import { SlidersHorizontal } from 'lucide-react';

const SettingsPage = () => {
  return (
    <div className="bg-white rounded-xl shadow-lg">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <SlidersHorizontal className="h-6 w-6 mr-3 text-green-600" />
          Settings
        </h1>
        <p className="text-gray-600 mt-1">Manage your account and application settings.</p>
      </div>
      <div className="p-8 text-center">
        <p className="text-gray-500">Settings page is under construction.</p>
      </div>
    </div>
  );
};

export default SettingsPage;
