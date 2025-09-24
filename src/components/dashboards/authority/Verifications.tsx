import React, { useEffect, useState } from 'react';
import api from '../../../api';
import { Eye, X } from 'lucide-react';

interface VRItem {
  _id: string;
  user: { _id: string; fullName: string };
  productName: string;
  productId?: { _id: string; name: string; outputQuantity: number; createdAt: string };
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
}

interface ProductHistory {
  _id: string;
  name: string;
  outputQuantity: number;
  unit: string;
  inputs: {
    harvest: {
      _id: string;
      name: string;
      quantity: number;
      harvestDate: string;
      user: { fullName: string };
    };
    quantity: number;
  }[];
}

const Verifications: React.FC = () => {
  const [items, setItems] = useState<VRItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductHistory | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/data/verification-requests');
      const all: VRItem[] = res.data || [];
      const productsOnly = all.filter(v => !!v.productId);
      setItems(productsOnly);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to load verification requests.');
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

  const viewHistory = async (productId: string) => {
    try {
      const res = await api.get(`/data/products/${productId}`);
      setSelectedProduct(res.data);
      setIsModalOpen(true);
    } catch (err) {
      console.error(err);
      alert('Failed to load product history.');
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Product Verifications</h2>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {loading ? (
        <p>Loading requests...</p>
      ) : items.length === 0 ? (
        <p className="text-gray-500">No verification requests.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Merchant</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Product</th>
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
                    {v.productId && (
                        <button onClick={() => v.productId && viewHistory(v.productId._id)} className="ml-2 px-3 py-1 text-sm rounded bg-blue-600 text-white hover:bg-blue-700">
                            <Eye className="h-4 w-4 inline-block mr-1" />
                            History
                        </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg shadow-2xl max-w-2xl w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Product History: {selectedProduct.name}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-gray-200">
                <X className="h-6 w-6 text-gray-600" />
              </button>
            </div>
            <div>
              <p><strong>Output:</strong> {selectedProduct.outputQuantity} {selectedProduct.unit}</p>
              <h4 className="text-xl font-semibold text-gray-700 mt-4 mb-2">Raw Material Inputs</h4>
              <div className="overflow-auto max-h-80 border rounded-lg">
                <table className="min-w-full bg-white">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
                      <th className="text-left py-2 px-4 text-sm font-semibold text-gray-600 uppercase">Material</th>
                      <th className="text-left py-2 px-4 text-sm font-semibold text-gray-600 uppercase">Quantity Used</th>
                      <th className="text-left py-2 px-4 text-sm font-semibold text-gray-600 uppercase">Source Farmer</th>
                      <th className="text-left py-2 px-4 text-sm font-semibold text-gray-600 uppercase">Harvest Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProduct.inputs.map(input => (
                      <tr key={input.harvest._id} className="border-b">
                        <td className="py-2 px-4">{input.harvest.name}</td>
                        <td className="py-2 px-4">{input.quantity} kg</td>
                        <td className="py-2 px-4">{input.harvest.user.fullName}</td>
                        <td className="py-2 px-4">{new Date(input.harvest.harvestDate).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Verifications;
