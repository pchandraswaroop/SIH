import React, { useState, useEffect } from 'react';
import { Send, Search, Plus, X } from 'lucide-react';
import api from '../api'; // Import the new api client

// Updated interfaces to match backend models
interface Unit {
  _id: string;
  bid: string;
  product: string;
  quantity: number;
}

interface Profile {
  _id: string;
  fullName: string;
}

const TransferPage = () => {
  const [availableUnits, setAvailableUnits] = useState<Unit[]>([]);
  const [selectedUnits, setSelectedUnits] = useState<Unit[]>([]);
  const [recipientId, setRecipientId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const [unitsRes, profilesRes] = await Promise.all([
          api.get('/data/units'),
          api.get('/data/users')
        ]);
        
        setAvailableUnits(unitsRes.data || []);
        setProfiles(profilesRes.data || []);

      } catch (err: any) {
        console.error('Error fetching data:', err);
        setError(err.response?.data?.msg || 'Failed to load data. Please refresh the page.');
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleUnitSelect = (unit: Unit) => {
    setSelectedUnits(prevSelected => [...prevSelected, unit]);
    setAvailableUnits(prevAvailable => prevAvailable.filter(u => u._id !== unit._id));
  };

  const handleUnitDeselect = (unit: Unit) => {
    setAvailableUnits(prevAvailable => [...prevAvailable, unit]);
    setSelectedUnits(prevSelected => prevSelected.filter(u => u._id !== unit._id));
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUnits.length === 0 || !recipientId) {
      alert('Please select units and a recipient.');
      return;
    }
    setSubmitting(true);
    setError('');

    const transferRequest = {
      to: recipientId,
      units: selectedUnits.map(u => u._id), // Send only unit IDs
      notes: notes,
    };

    try {
      await api.post('/data/transfers', transferRequest);
      alert('Transfer request created successfully!');
      
      // Reset state
      setSelectedUnits([]);
      setRecipientId('');
      setNotes('');
      // The available units list is already updated optimistically
      
    } catch (err: any) {
      alert('Failed to create transfer request.');
      console.error('Error creating transfer request:', err);
      setError(err.response?.data?.msg || 'An unexpected error occurred.');
      // Revert optimistic update on failure
      setAvailableUnits(prev => [...prev, ...selectedUnits]);
      setSelectedUnits([]);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUnits = availableUnits.filter(unit =>
    unit.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
    unit.bid.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="text-center p-8">Loading transfer options...</div>;
  }

  if (error && !submitting) { // Don't show page-level error if it's a submission error
    return <div className="bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>;
  }

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* Left Side: Available Units */}
      <div className="flex-1 bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Available Units</h2>
        </div>
        <div className="p-6">
          {/* Search Bar */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search by product or BID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Unit List */}
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {filteredUnits.length > 0 ? filteredUnits.map(unit => (
              <div key={unit._id} className="border p-4 rounded-lg flex justify-between items-center transition-all hover:shadow-md">
                <div>
                  <p className="font-medium">{unit.product}</p>
                  <p className="text-sm text-gray-500 font-mono">{unit.bid}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnitSelect(unit)}
                  className="p-2 rounded-full bg-green-100 text-green-600 hover:bg-green-200"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            )) : <p className="text-center text-gray-500 py-8">No available units found.</p>}
          </div>
        </div>
      </div>

      {/* Right Side: Transfer Details */}
      <div className="w-full md:w-1/3 bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Transfer Details</h2>
        </div>
        <form onSubmit={handleTransferSubmit} className="p-6 space-y-4">
          {error && submitting && <div className="bg-red-100 text-red-700 p-3 rounded-lg">{error}</div>}
          {/* Selected Units */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Selected Units ({selectedUnits.length})
            </label>
            <div className="max-h-40 overflow-y-auto bg-gray-50 rounded-lg p-2 space-y-2">
              {selectedUnits.length > 0 ? selectedUnits.map((unit) => (
                <div key={unit._id} className="flex justify-between items-center p-2 bg-white rounded-md shadow-sm">
                  <div>
                    <div className="font-medium text-sm">{unit.product}</div>
                    <div className="text-xs text-gray-500 font-mono">{unit.bid}</div>
                  </div>
                  <button type="button" onClick={() => handleUnitDeselect(unit)} className="p-1 rounded-full text-red-500 hover:bg-red-100">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )) : <p className="text-center text-gray-500 py-4">Select units from the left</p>}
            </div>
          </div>

          {/* Recipient */}
          <div>
            <label htmlFor="recipient" className="block text-sm font-medium text-gray-700 mb-1">Recipient</label>
            <select
              id="recipient"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              required
              className="w-full p-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="" disabled>Select a recipient</option>
              {profiles.map(profile => (
                <option key={profile._id} value={profile._id}>{profile.fullName}</option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">Transfer Notes (Optional)</label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes about this transfer..."
              rows={3}
              className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={selectedUnits.length === 0 || !recipientId || submitting}
              className="w-full bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 disabled:bg-gray-400 flex items-center justify-center space-x-2 transition-all"
            >
              <Send className="h-5 w-5" />
              <span>{submitting ? 'Sending...' : 'Send Transfer Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransferPage;