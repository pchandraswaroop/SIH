import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api';
import { Search, Loader, AlertCircle, Inbox, User as UserIcon, Truck, Building, ArrowRight } from 'lucide-react';

// Define the structure of the search result
interface TransactionDetails {
  _id: string;
  from_user: { fullName: string; role: string };
  to_user: { fullName: string; role: string };
  transporter_user?: { fullName: string; role: string };
  items: { name: string; quantity: number; deliveredQuantity?: number }[];
  status: string;
  createdAt: string;
  completedAt?: string;
  blockchainEntries: { 
    name: string;
    blockchainId: string; 
    qrId: string; 
  }[];
}

// Define the structure of the transaction history for flowchart
interface HistoryStep {
  from: { fullName: string; role: string };
  to: { fullName: string; role: string };
  transporter?: { fullName: string; role: string };
  completedAt: string;
  itemName: string;
  blockchainId: string;
}

// Flowchart Node Component
const FlowchartNode: React.FC<{ user: { fullName: string; role: string }; isTransporter?: boolean }> = ({ user, isTransporter }) => {
  const getIcon = () => {
    if (isTransporter) return <Truck className="h-8 w-8 text-purple-600" />;
    switch (user.role) {
      case 'farmer': return <UserIcon className="h-8 w-8 text-green-600" />;
      case 'merchant': return <Building className="h-8 w-8 text-blue-600" />;
      case 'government': return <Building className="h-8 w-8 text-red-600" />;
      default: return <UserIcon className="h-8 w-8 text-gray-600" />;
    }
  };

  const getBgColor = () => {
    if (isTransporter) return 'bg-purple-100';
    switch (user.role) {
      case 'farmer': return 'bg-green-100';
      case 'merchant': return 'bg-blue-100';
      case 'government': return 'bg-red-100';
      default: return 'bg-gray-100';
    }
  };

  return (
    <div className="flex flex-col items-center text-center w-32 mx-4 flex-shrink-0">
      <div className={`${getBgColor()} p-4 rounded-full mb-2`}>
        {getIcon()}
      </div>
      <p className="font-bold text-sm text-gray-800 break-words">{user.fullName}</p>
      <p className="text-xs text-gray-500 capitalize">{isTransporter ? 'Transporter' : user.role}</p>
    </div>
  );
};

// Flowchart Arrow Component
const FlowchartArrow: React.FC = () => (
  <div className="flex items-center flex-shrink-0 mx-2">
    <ArrowRight className="h-6 w-6 text-gray-400" />
  </div>
);

const GlobalTransactions: React.FC = () => {
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<TransactionDetails | null>(null);
  const [history, setHistory] = useState<HistoryStep[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setError('Please enter a Blockchain ID or QR ID.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setHistory([]);
    setSearched(true);

    try {
      const res = await api.get(`/data/transactions/search?query=${encodeURIComponent(searchQuery.trim())}`);
      setResult(res.data);

      // Fetch the full history for the first blockchain entry to show flowchart
      if (res.data && res.data.blockchainEntries && res.data.blockchainEntries.length > 0) {
        const historyRes = await api.get(`/data/transactions/history/${res.data.blockchainEntries[0].blockchainId}`);
        setHistory(historyRes.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.msg || 'An error occurred while searching.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-search when component loads with query parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const queryParam = urlParams.get('query');
    if (queryParam) {
      setQuery(queryParam);
      performSearch(queryParam);
    }
  }, [location.search]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  return (
    <div className="bg-gray-50 min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white p-8 rounded-xl shadow-md">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Global Transaction Search</h1>
          <p className="text-gray-600 mb-6">Enter a Blockchain ID or QR ID to find a transaction record and view its complete journey.</p>
          
          <form onSubmit={handleSearch} className="flex items-center gap-3 mb-8">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Blockchain ID or QR ID..."
              className="flex-grow p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2 transition"
            >
              {loading ? <Loader className="animate-spin h-5 w-5" /> : <Search className="h-5 w-5" />}
              <span>{loading ? 'Searching...' : 'Search'}</span>
            </button>
          </form>

          {loading && (
            <div className="flex justify-center items-center p-10">
              <Loader className="animate-spin h-10 w-10 text-blue-600" />
            </div>
          )}

          {error && (
            <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-lg flex items-center gap-3 mb-8">
              <AlertCircle className="h-6 w-6" />
              <div>
                <p className="font-bold">Error</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="bg-white p-8 rounded-xl shadow-md animate-fade-in mb-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Transaction Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-700">
                <div><strong>From:</strong> {result.from_user.fullName} ({result.from_user.role})</div>
                <div><strong>To:</strong> {result.to_user.fullName} ({result.to_user.role})</div>
                <div><strong>Transporter:</strong> {result.transporter_user?.fullName || 'N/A'} {result.transporter_user?.role ? `(${result.transporter_user.role})` : ''}</div>
                <div><strong>Status:</strong> <span className="font-semibold capitalize">{result.status}</span></div>
                <div><strong>Created:</strong> {new Date(result.createdAt).toLocaleString()}</div>
                {result.completedAt && <div><strong>Completed:</strong> {new Date(result.completedAt).toLocaleString()}</div>}
              </div>

              <div className="mt-8">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Items</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  {result.items.map((item, index) => (
                    <div key={index} className="flex justify-between items-center py-2">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-gray-600">{item.quantity} units</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Blockchain Entries</h3>
                <div className="border rounded-lg overflow-hidden">
                  <table className="min-w-full">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-3 text-left text-sm font-semibold text-gray-600">Item</th>
                        <th className="p-3 text-left text-sm font-semibold text-gray-600">Blockchain ID</th>
                        <th className="p-3 text-left text-sm font-semibold text-gray-600">QR ID</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {result.blockchainEntries.map((entry, index) => (
                        <tr key={index}>
                          <td className="p-3 whitespace-nowrap">{entry.name}</td>
                          <td className="p-3 font-mono text-xs break-all">{entry.blockchainId}</td>
                          <td className="p-3 font-mono text-xs break-all">{entry.qrId}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="bg-white p-8 rounded-xl shadow-md animate-fade-in">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Transaction Journey</h3>
              <p className="text-gray-600 mb-6">Complete flow of this product through the supply chain:</p>
              
              <div className="overflow-x-auto pb-4">
                <div className="flex items-center min-w-max">
                  {history.map((step, index) => (
                    <React.Fragment key={index}>
                      <FlowchartNode user={step.from} />
                      <FlowchartArrow />
                      {step.transporter && (
                        <>
                          <FlowchartNode user={step.transporter} isTransporter />
                          <FlowchartArrow />
                        </>  
                      )}
                      {index === history.length - 1 && <FlowchartNode user={step.to} />}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="mt-8">
                <h4 className="text-lg font-bold text-gray-800 mb-4">Journey Details</h4>
                <div className="space-y-4">
                  {history.map((step, index) => (
                    <div key={index} className="border-l-4 border-blue-500 pl-4 py-2">
                      <div className="font-semibold text-gray-800">
                        Step {index + 1}: {step.from.fullName} → {step.to.fullName}
                      </div>
                      <div className="text-sm text-gray-600">
                        Item: {step.itemName} | 
                        {step.transporter && ` Transported by: ${step.transporter.fullName} | `}
                        Completed: {new Date(step.completedAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!loading && !result && searched && !error && (
            <div className="text-center py-16 bg-white rounded-xl shadow-md">
              <Inbox className="mx-auto h-16 w-16 text-gray-400" />
              <h3 className="mt-4 text-xl font-medium text-gray-900">No Transaction Found</h3>
              <p className="mt-2 text-md text-gray-500">The ID you entered does not match any transaction records.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GlobalTransactions;
