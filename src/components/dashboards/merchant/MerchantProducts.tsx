import React, { useEffect, useState } from 'react';
import api from '../../../api';

interface Product {
  _id: string;
  name: string;
  outputQuantity: number;
  verified?: boolean;
  verificationRequested?: boolean;
  createdAt: string;
}

const MerchantProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.get('/data/products');
        setProducts(res.data || []);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to load products.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Manufactured Products</h2>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase">Name</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase">Output (kg)</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase">Status</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase">Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="py-4 text-center">Loading products...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={4} className="py-4 text-center text-gray-500">No products yet.</td></tr>
            ) : (
              products.map(p => (
                <tr key={p._id} className="border-b">
                  <td className="py-3 px-4">{p.name}</td>
                  <td className="py-3 px-4">{p.outputQuantity}</td>
                  <td className="py-3 px-4">
                    {p.verified ? (
                      <span className="px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs font-semibold">Verified</span>
                    ) : p.verificationRequested ? (
                      <span className="px-2 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs font-semibold">Verification Pending</span>
                    ) : (
                      <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold">Unverified</span>
                    )}
                  </td>
                  <td className="py-3 px-4">{new Date(p.createdAt).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MerchantProducts;
