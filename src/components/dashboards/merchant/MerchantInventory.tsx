import React, { useEffect, useState } from 'react';
import api from '../../../api';

interface HarvestItem {
  _id: string;
  name: string;
  quantity: number;
  reservedQuantity?: number;
  harvestDate: string;
}

const MerchantInventory: React.FC = () => {
  const [inventory, setInventory] = useState<HarvestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHarvests = async () => {
      try {
        setLoading(true);
        const res = await api.get('/data/harvests');
        const formatted = (res.data || []).map((item: any) => ({
          _id: item._id,
          name: item.name,
          quantity: item.quantity,
          reservedQuantity: item.reservedQuantity ?? 0,
          harvestDate: new Date(item.harvestDate).toISOString().split('T')[0],
        })) as HarvestItem[];
        setInventory(formatted);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to fetch inventory.');
      } finally {
        setLoading(false);
      }
    };
    fetchHarvests();
  }, []);

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Inventory</h2>
      {error && <p className="text-red-500 mb-4">{error}</p>}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Item</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Quantity (kg)</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Reserved (kg)</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Available (kg)</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-4">Loading inventory...</td>
              </tr>
            ) : inventory.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-4 text-gray-500">No items found.</td>
              </tr>
            ) : (
              inventory.map(item => (
                <tr key={item._id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="py-3 px-4 text-gray-700">{item.name}</td>
                  <td className="py-3 px-4 text-gray-700">{item.quantity}</td>
                  <td className="py-3 px-4 text-gray-700">{item.reservedQuantity ?? 0}</td>
                  <td className="py-3 px-4 text-gray-700">{Math.max(0, item.quantity - (item.reservedQuantity ?? 0))}</td>
                  <td className="py-3 px-4 text-gray-700">{item.harvestDate}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MerchantInventory;
