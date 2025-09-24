import React, { useState, useEffect } from 'react';
import { Plus, X, Send } from 'lucide-react';
import api from '../../../api';
import { useLocation } from 'react-router-dom';

// Interfaces based on backend models
interface HarvestItem {
  _id: string;
  name: string;
  quantity: number;
  reservedQuantity?: number;
}

interface Merchant {
  _id: string;
  fullName: string;
}

interface TransferRequest {
    _id: string;
    to_user: {
        _id: string;
        fullName: string;
    };
    items: {
        _id: string;
        name: string;
        quantity: number;
    }[];
    status: 'pending' | 'accepted' | 'rejected' | 'in-transit' | 'completed';
    createdAt: string;
}

const TransferRequests = () => {
  const location = useLocation();
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [inventory, setInventory] = useState<HarvestItem[]>([]);
  const [selectedMerchant, setSelectedMerchant] = useState('');
  const [selectedItems, setSelectedItems] = useState<{ harvestId: string; name: string; quantity: number }[]>([]);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [requestsRes, merchantsRes, inventoryRes] = await Promise.all([
          api.get('/data/transfer-requests'),
          api.get('/data/users?role=merchant'),
          api.get('/data/harvests')
        ]);
        
        const requestsData = (requestsRes.data || []) as TransferRequest[];
        setRequests(
          requestsData.map((r) => ({
            ...r,
            to_user: r.to_user || { _id: '', fullName: 'N/A' },
          }))
        );
        setMerchants(merchantsRes.data);
        setInventory(inventoryRes.data);
        setError(null);
      } catch (err) {
        setError('Failed to fetch data.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // If a merchant is provided via query string, preselect it and open the modal once merchants are loaded
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const merchantId = params.get('merchant');
    if (merchantId && merchants.length > 0) {
      const exists = merchants.some(m => m._id === merchantId);
      if (exists) {
        setSelectedMerchant(merchantId);
        setIsModalOpen(true);
      }
    }
  }, [location.search, merchants]);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMerchant || selectedItems.length === 0) {
      alert('Please select a merchant and at least one item.');
      return;
    }

    const itemsToSend = selectedItems.map(({ harvestId, name, quantity }) => ({
        harvest: harvestId,
        name,
        quantity
    }));

    try {
      const res = await api.post('/data/transfer-requests', {
        to_user: selectedMerchant,
        items: itemsToSend,
      });
      setRequests(prev => [res.data, ...prev]);
      setIsModalOpen(false);
      // Reset form
      setSelectedMerchant('');
      setSelectedItems([]);
    } catch (err) {
      setError('Failed to create transfer request.');
      console.error(err);
    }
  };

  const handleItemSelection = (item: HarvestItem) => {
    const available = item.quantity - (item.reservedQuantity || 0);
    if (available <= 0) {
      alert(`${item.name} has no available quantity to transfer.`);
      return;
    }
    setSelectedItems(prev => {
      const isSelected = prev.some(i => i.harvestId === item._id);
      if (isSelected) {
        return prev.filter(i => i.harvestId !== item._id);
      } else {
        // Default to 1 unit (or available if 1 exceeds it)
        const defaultQty = Math.min(1, available);
        return [...prev, { harvestId: item._id, name: item.name, quantity: defaultQty }];
      }
    });
  };

  const handleQuantityChange = (harvestId: string, quantity: number) => {
      const inventoryItem = inventory.find(i => i._id === harvestId);
      const available = inventoryItem ? inventoryItem.quantity - (inventoryItem.reservedQuantity || 0) : 0;
      if (inventoryItem && quantity > available) {
          alert(`Quantity cannot exceed available inventory (${available}).`);
          return;
      }
    setSelectedItems(prev =>
      prev.map(item =>
        item.harvestId === harvestId ? { ...item, quantity } : item
      )
    );
  };

  const getStatusBadge = (status: TransferRequest['status']) => {
    const baseClasses = "px-2 py-1 text-xs font-semibold rounded-full";
    const statusMap = {
        pending: "bg-yellow-100 text-yellow-800",
        accepted: "bg-green-100 text-green-800",
        rejected: "bg-red-100 text-red-800",
        'in-transit': "bg-blue-100 text-blue-800",
        completed: "bg-gray-100 text-gray-800",
    };
    return `${baseClasses} ${statusMap[status]}`;
  }

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800">Transfer Requests</h2>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center bg-green-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-600 transition-colors"
        >
          <Plus className="h-5 w-5 mr-2" />
          Create Request
        </button>
      </div>

      {error && <p className="text-red-500 mb-4">{error}</p>}

      {/* Requests List */}
      <div className="space-y-4">
        {loading ? <p>Loading requests...</p> : requests.length === 0 ? <p className="text-gray-500">No transfer requests found.</p> :
          requests.map(req => (
            <div key={req._id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="grid grid-cols-3 items-center">
                    <div>
                        <p className="font-bold text-gray-800">{req.to_user.fullName}</p>
                        <p className="text-sm text-gray-500">
                            {new Date(req.createdAt).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="text-center">
                        <span className={getStatusBadge(req.status)}>{req.status}</span>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-gray-600">{req.items.length} item(s)</p>
                    </div>
                </div>
            </div>
          ))
        }
      </div>

      {/* Create Request Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Create New Transfer Request</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-800">
                <X className="h-6 w-6" />
              </button>
            </div>
            {/* Indicators */}
            <div className="mb-4 flex flex-wrap gap-3 text-sm">
              <span className="inline-flex items-center gap-2 bg-white border rounded-md px-3 py-1">
                <span className="inline-block h-3 w-3 rounded-full bg-yellow-300"></span>
                <span className="text-gray-700">Reserved = Quantity currently booked in other pending/accepted requests</span>
              </span>
              <span className="inline-flex items-center gap-2 bg-white border rounded-md px-3 py-1">
                <span className="inline-block h-3 w-3 rounded-full bg-green-300"></span>
                <span className="text-gray-700">Available = Quantity - Reserved</span>
              </span>
            </div>
            <form onSubmit={handleCreateRequest}>
              {/* Merchant Selection */}
              <div className="mb-6">
                <label htmlFor="merchant" className="block text-gray-700 font-medium mb-2">Select Merchant</label>
                <select
                  id="merchant"
                  value={selectedMerchant}
                  onChange={e => setSelectedMerchant(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                  required
                >
                  <option value="" disabled>Choose a merchant</option>
                  {merchants.map(m => <option key={m._id} value={m._id}>{m.fullName}</option>)}
                </select>
              </div>

              {/* Item Selection */}
              <div className="mb-6">
                <label className="block text-gray-700 font-medium mb-2">Select Items from Inventory</label>
                <div className="space-y-2 max-h-60 overflow-y-auto border rounded-lg p-2">
                  {inventory.map(item => {
                    const available = item.quantity - (item.reservedQuantity || 0);
                    return (
                    <div key={item._id} className="flex items-center justify-between p-2 rounded-md hover:bg-gray-100">
                        <div>
                            <input
                                type="checkbox"
                                id={`item-${item._id}`}
                                checked={selectedItems.some(i => i.harvestId === item._id)}
                                onChange={() => handleItemSelection(item)}
                                className="mr-3 h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                            />
                            <label htmlFor={`item-${item._id}`}>{item.name} <span className="text-sm text-gray-500">(Available: {available} kg)</span></label>
                        </div>
                        {selectedItems.some(i => i.harvestId === item._id) && (
                            <input
                                type="number"
                                min="1"
                                max={available}
                                value={selectedItems.find(i => i.harvestId === item._id)?.quantity}
                                onChange={e => handleQuantityChange(item._id, parseInt(e.target.value))}
                                className="w-24 px-2 py-1 border border-gray-300 rounded-md"
                            />
                        )}
                    </div>
                  );})}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="flex items-center bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600 transition-colors"
                >
                  <Send className="h-5 w-5 mr-2" />
                  Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransferRequests;
