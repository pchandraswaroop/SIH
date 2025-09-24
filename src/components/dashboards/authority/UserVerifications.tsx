import React, { useEffect, useState } from 'react';
import api from '../../../api';

interface VRItem {
  _id: string;
  user: { _id: string; fullName: string };
  productName: string;
  productId?: { _id: string; name: string; outputQuantity: number; createdAt: string } | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
}

const UserVerifications: React.FC = () => {
  const [items, setItems] = useState<VRItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/data/verification-requests');
      const all: VRItem[] = res.data || [];
      // User-level verifications: those without a productId (registration requests)
      const filtered = all.filter(v => !v.productId);
      setItems(filtered);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to load user verification requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const approve = async (id: string) => {
    try {
      await api.put(`/data/verification-requests/${id}/approve`);
      await load();
    } catch (err) {
      console.error(err);
      alert('Failed to approve request');
    }
  };

  const reject = async (id: string) => {
    try {
      await api.put(`/data/verification-requests/${id}/reject`);
      await load();
    } catch (err) {
      console.error(err);
      alert('Failed to reject request');
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">User Verifications</h2>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {loading ? (
        <p>Loading requests...</p>
      ) : items.length === 0 ? (
        <p className="text-gray-500">No user verification requests.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">User</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Request</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Status</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Created</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map(v => (
                <tr key={v._id} className="border-b">
                  <td className="py-3 px-4">{v.user?.fullName || '-'}</td>
                  <td className="py-3 px-4">{v.productName}</td>
                  <td className="py-3 px-4">
                    {v.status === 'pending' && <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">Pending</span>}
                    {v.status === 'approved' && <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">Approved</span>}
                    {v.status === 'rejected' && <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">Rejected</span>}
                  </td>
                  <td className="py-3 px-4">{new Date(v.createdAt).toLocaleString()}</td>
                  <td className="py-3 px-4 space-x-2">
                    {v.status === 'pending' ? (
                      <>
                        <button onClick={() => approve(v._id)} className="px-3 py-1 text-sm rounded bg-green-600 text-white hover:bg-green-700">Approve</button>
                        <button onClick={() => reject(v._id)} className="px-3 py-1 text-sm rounded bg-red-600 text-white hover:bg-red-700">Reject</button>
                      </>
                    ) : (
                      <span className="text-gray-500 text-sm">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UserVerifications;
