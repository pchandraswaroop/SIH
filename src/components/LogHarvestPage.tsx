import React, { useState } from 'react';
import api from '../api';

const LogHarvestPage = () => {
  const [formData, setFormData] = useState({
    speciesName: '',
    regionOfOrigin: '',
    harvestDate: '',
    totalQuantity: '',
    unitOfMeasure: 'kg',
    qualityNotes: '',
  });
  const [message, setMessage] = useState('');

  const { speciesName, regionOfOrigin, harvestDate, totalQuantity, unitOfMeasure, qualityNotes } = formData;

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage('');
    try {
      const res = await api.post('/data/batches', formData);
      console.log(res.data);
      setMessage('Harvest logged successfully!');
      setFormData({
        speciesName: '',
        regionOfOrigin: '',
        harvestDate: '',
        totalQuantity: '',
        unitOfMeasure: 'kg',
        qualityNotes: '',
      });
    } catch (err) {
      console.error(err);
      setMessage('Error logging harvest. Please try again.');
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">Log New Harvest</h2>
      <form onSubmit={onSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow-md">
        <div>
          <label htmlFor="speciesName" className="block text-sm font-medium text-gray-700">Species Name</label>
          <input
            type="text"
            name="speciesName"
            value={speciesName}
            onChange={onChange}
            required
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>
        <div>
          <label htmlFor="regionOfOrigin" className="block text-sm font-medium text-gray-700">Region of Origin</label>
          <input
            type="text"
            name="regionOfOrigin"
            value={regionOfOrigin}
            onChange={onChange}
            required
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>
        <div>
          <label htmlFor="harvestDate" className="block text-sm font-medium text-gray-700">Harvest Date</label>
          <input
            type="date"
            name="harvestDate"
            value={harvestDate}
            onChange={onChange}
            required
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>
        <div>
          <label htmlFor="totalQuantity" className="block text-sm font-medium text-gray-700">Total Quantity</label>
          <input
            type="number"
            name="totalQuantity"
            value={totalQuantity}
            onChange={onChange}
            required
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>
        <div>
          <label htmlFor="unitOfMeasure" className="block text-sm font-medium text-gray-700">Unit of Measure</label>
          <select
            name="unitOfMeasure"
            value={unitOfMeasure}
            onChange={onChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          >
            <option value="kg">Kilograms (kg)</option>
            <option value="g">Grams (g)</option>
            <option value="pcs">Pieces (pcs)</option>
            <option value="tonnes">Tonnes</option>
          </select>
        </div>
        <div>
          <label htmlFor="qualityNotes" className="block text-sm font-medium text-gray-700">Quality Notes (Optional)</label>
          <textarea
            name="qualityNotes"
            value={qualityNotes}
            onChange={onChange}
            rows={3}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          ></textarea>
        </div>
        <button
          type="submit"
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Log Harvest
        </button>
      </form>
      {message && <p className="mt-4 text-center text-sm text-gray-600">{message}</p>}
    </div>
  );
};

export default LogHarvestPage;
