import React, { useEffect, useState } from 'react';
import api from '../../../api';

interface AlertItem {
  _id: string;
  type: string;
  requestId: any;
  from_user?: { _id: string; fullName: string };
  to_user?: { _id: string; fullName: string };
  transporter_user?: { _id: string; fullName: string };
  requestedTotal: number;
  deliveredTotal: number;
  lossPercent: number;
  resolved: boolean;
  createdAt: string;
  resolvedAt?: string;
}

const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/data/alerts');
      setAlerts(res.data || []);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to load alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const resolveAlert = async (id: string) => {
    try {
      await api.put(`/data/alerts/${id}/resolve`);
      await load();
    } catch (err) {
      console.error(err);
      alert('Failed to resolve alert.');
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Alerts</h2>
      {error && <p className="text-red-500 mb-4">{error}</p>}
      {loading ? (
        <p>Loading alerts...</p>
      ) : alerts.length === 0 ? (
        <p className="text-gray-500">No alerts.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Type</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">From</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">To</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Transporter</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Requested (kg)</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Delivered (kg)</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Loss %</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Created</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Status</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600 uppercase">Action</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map(a => (
                <tr key={a._id} className="border-b">
                  <td className="py-3 px-4">{a.type}</td>
                  <td className="py-3 px-4">{a.from_user?.fullName || '-'}</td>
                  <td className="py-3 px-4">{a.to_user?.fullName || '-'}</td>
                  <td className="py-3 px-4">{a.transporter_user?.fullName || '-'}</td>
                  <td className="py-3 px-4">{a.requestedTotal}</td>
                  <td className="py-3 px-4">{a.deliveredTotal}</td>
                  <td className="py-3 px-4">{a.lossPercent.toFixed(2)}%</td>
                  <td className="py-3 px-4">{new Date(a.createdAt).toLocaleString()}</td>
                  <td className="py-3 px-4">
                    {a.resolved ? (
                      <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">Resolved</span>
                    ) : (
                      <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">Open</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {!a.resolved && (
                      <button onClick={() => resolveAlert(a._id)} className="bg-blue-600 text-white text-sm px-3 py-1 rounded hover:bg-blue-700">
                        Resolve
                      </button>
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

export default Alerts;
