import React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Store } from 'lucide-react';
import api from '../../../api';

interface Merchant {
  _id: string;
  fullName: string;
  email?: string;
  location?: string;
  dealerVerified?: boolean;
}

const MerchantsDirectory: React.FC = () => {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const fetchMerchants = async () => {
      try {
        setLoading(true);
        const res = await api.get('/data/users?role=merchant');
        setMerchants(res.data || []);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to load merchants.');
      } finally {
        setLoading(false);
      }
    };
    fetchMerchants();
  }, []);

  const filtered = merchants.filter(m =>
    m.fullName?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Merchants Directory</h2>
      </div>

      <div className="relative mb-6">
        <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search merchants by name"
          className="w-full pl-10 pr-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      {loading ? (
        <p className="text-gray-500">Loading merchants...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-500">No merchants found.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <li key={m._id} className="border rounded-lg p-4 bg-white shadow-sm">
              <div className="flex items-start gap-3">
                <div className="bg-purple-100 p-2 rounded-full">
                  <Store className="h-5 w-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 flex items-center gap-2">
                    {m.fullName}
                    {m.dealerVerified && (
                      <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-[10px] font-semibold px-2 py-0.5 rounded">Dealer Verified</span>
                    )}
                  </p>
                  {m.location && (
                    <p className="text-sm text-gray-500">{m.location}</p>
                  )}
                  {m.email && (
                    <p className="text-sm text-gray-500">{m.email}</p>
                  )}

                  <div className="mt-3">
                    <Link
                      to={`/dashboard/transfer-requests?merchant=${encodeURIComponent(m._id)}`}
                      className="inline-flex items-center bg-green-500 hover:bg-green-600 text-white text-sm font-medium px-3 py-1.5 rounded-md"
                    >
                      Sell to this Merchant
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MerchantsDirectory;
