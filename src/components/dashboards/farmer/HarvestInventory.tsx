import React, { useState, useEffect } from 'react';
import { Plus, X } from 'lucide-react';
import api from '../../../api'; // Import the api instance

interface HarvestItem {
  _id: string;
  name: string;
  quantity: number;
  reservedQuantity?: number;
  harvestDate: string;
}

const HarvestInventory = () => {
  const [inventory, setInventory] = useState<HarvestItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', quantity: '', harvestDate: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHarvests = async () => {
      try {
        setLoading(true);
        const res = await api.get('/data/harvests');
        // Format the date for display
        const formattedData = res.data.map((item: any) => ({
          _id: item._id,
          name: item.name,
          quantity: item.quantity,
          reservedQuantity: item.reservedQuantity ?? 0,
          harvestDate: new Date(item.harvestDate).toISOString().split('T')[0],
        } as HarvestItem));
        setInventory(formattedData);
        setError(null);
      } catch (err) {
        setError('Failed to fetch harvest data.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchHarvests();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewItem(prev => ({ ...prev, [name]: value }));
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newItem.name && newItem.quantity && newItem.harvestDate) {
      try {
        const res = await api.post('/data/harvests', {
          name: newItem.name,
          quantity: parseInt(newItem.quantity, 10),
          harvestDate: newItem.harvestDate,
        });
        const newSavedItem: HarvestItem = {
          ...res.data,
          harvestDate: new Date(res.data.harvestDate).toISOString().split('T')[0],
        };
        setInventory(prev => [newSavedItem, ...prev]);
        setNewItem({ name: '', quantity: '', harvestDate: '' });
        setIsModalOpen(false);
      } catch (err) {
        setError('Failed to add new harvest.');
        console.error(err);
      }
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800">Harvest Inventory</h2>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center bg-green-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-600 transition-colors"
        >
          <Plus className="h-5 w-5 mr-2" />
          Log New Harvest
        </button>
      </div>

      {error && <p className="text-red-500 mb-4">{error}</p>}

      {/* Inventory Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Herb Name</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Quantity (kg)</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Reserved (kg)</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Available (kg)</th>
              <th className="text-left py-3 px-4 font-semibold text-sm text-gray-600 uppercase tracking-wider">Harvest Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-4">Loading inventory...</td>
              </tr>
            ) : inventory.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-4 text-gray-500">No harvest data found.</td>
              </tr>
            ) : (
              inventory.map((item) => (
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

      {/* Add New Harvest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Log New Harvest</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-800">
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleAddItem}>
              <div className="mb-4">
                <label htmlFor="name" className="block text-gray-700 font-medium mb-2">Herb Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={newItem.name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
              <div className="mb-4">
                <label htmlFor="quantity" className="block text-gray-700 font-medium mb-2">Quantity (kg)</label>
                <input
                  type="number"
                  id="quantity"
                  name="quantity"
                  value={newItem.quantity}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
              <div className="mb-6">
                <label htmlFor="harvestDate" className="block text-gray-700 font-medium mb-2">Harvest Date</label>
                <input
                  type="date"
                  id="harvestDate"
                  name="harvestDate"
                  value={newItem.harvestDate}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600 transition-colors"
                >
                  Add to Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HarvestInventory;
