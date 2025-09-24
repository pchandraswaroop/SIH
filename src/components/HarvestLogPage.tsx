import { useState, useEffect } from 'react';
import api from '../api';

interface ProductBatch {
  _id: string;
  speciesName: string;
  regionOfOrigin: string;
  harvestDate: string;
  totalQuantity: number;
  unitOfMeasure: string;
  qualityNotes: string;
  createdAt: string;
}

const HarvestLogPage = () => {
  const [batches, setBatches] = useState<ProductBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBatches = async () => {
      try {
        setLoading(true);
        const res = await api.get('/data/batches');
        setBatches(res.data);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to fetch harvest logs.');
      } finally {
        setLoading(false);
      }
    };

    fetchBatches();
  }, []);

  if (loading) {
    return <div className="text-center p-4">Loading harvest logs...</div>;
  }

  if (error) {
    return <div className="text-center p-4 text-red-500">{error}</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">Harvest Log</h2>
      {batches.length === 0 ? (
        <p>You have not logged any harvests yet.</p>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Logged</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Species</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Region</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Harvest Date</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {batches.map((batch) => (
                <tr key={batch._id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(batch.createdAt).toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{batch.speciesName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.regionOfOrigin}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(batch.harvestDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{`${batch.totalQuantity} ${batch.unitOfMeasure}`}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{batch.qualityNotes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default HarvestLogPage;
