import React, { useState, useEffect } from 'react';
import api from '../../../api';
import { Truck, User, Check, X } from 'lucide-react';

// Interfaces
interface TransferRequest {
    _id: string;
    to_user: {
        _id: string;
        fullName: string;
    };
    transporter_user?: {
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

interface Transporter {
    _id: string;
    fullName: string;
}

const PendingTransfers = () => {
    const [requests, setRequests] = useState<TransferRequest[]>([]);
    const [transporters, setTransporters] = useState<Transporter[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<TransferRequest | null>(null);
    const [selectedTransporter, setSelectedTransporter] = useState<string>('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [requestsRes, transportersRes] = await Promise.all([
                    api.get('/data/transfer-requests'),
                    api.get('/data/users?role=transporter')
                ]);
                
                const pending = requestsRes.data.filter(
                    (req: TransferRequest) => req.status === 'accepted' || req.status === 'in-transit'
                );
                setRequests(pending);
                setTransporters(transportersRes.data);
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

    const openAssignModal = (request: TransferRequest) => {
        setSelectedRequest(request);
        setIsModalOpen(true);
        setSelectedTransporter('');
    };

    const handleAssignTransporter = async () => {
        if (!selectedRequest || !selectedTransporter) {
            alert('Please select a transporter.');
            return;
        }

        try {
            const res = await api.put(`/data/transfer-requests/${selectedRequest._id}/assign-transporter`, {
                transporterId: selectedTransporter
            });
            setRequests(prev => prev.map(r => r._id === selectedRequest._id ? res.data : r));
            setIsModalOpen(false);
            setSelectedRequest(null);
        } catch (err) {
            setError('Failed to assign transporter.');
            console.error(err);
        }
    };

    return (
        <div className="bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Pending & In-Transit</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}

            <div className="space-y-4">
                {loading ? (
                    <p>Loading transfers...</p>
                ) : requests.length === 0 ? (
                    <div className="text-center py-10">
                        <Truck className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No pending transfers</h3>
                        <p className="mt-1 text-sm text-gray-500">Accepted requests will appear here, ready for transport assignment.</p>
                    </div>
                ) : (
                    requests.map(req => (
                        <div key={req._id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                            <div className="flex flex-wrap items-center justify-between">
                                <div>
                                    <p className="font-bold text-gray-800">To: {req.to_user.fullName}</p>
                                    <p className="text-sm text-gray-500">
                                        {new Date(req.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                {req.status === 'accepted' && (
                                    <button 
                                        onClick={() => openAssignModal(req)}
                                        className="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors flex items-center"
                                    >
                                        <Truck className="h-5 w-5 mr-2" />
                                        Assign Transporter
                                    </button>
                                )}
                            </div>
                            <div className="mt-4 border-t pt-4">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h4 className="font-semibold text-gray-700 mb-2">Status: <span className="text-blue-600 capitalize">{req.status}</span></h4>
                                        {req.status === 'in-transit' && req.transporter_user && (
                                            <p className="text-sm text-gray-600">
                                                Assigned to: <span className="font-medium">{req.transporter_user.fullName}</span>
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-gray-700 mb-2">Items:</h4>
                                        <ul className="list-disc list-inside text-sm text-gray-600">
                                            {req.items.map(item => (
                                                <li key={item._id}>{item.name} ({item.quantity} kg)</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Assign Transporter Modal */}
            {isModalOpen && selectedRequest && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-2xl font-bold text-gray-800">Assign Transporter</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-800">
                                <X className="h-6 w-6" />
                            </button>
                        </div>
                        <div>
                            <p className="mb-4">Select a transporter for the request to <span className="font-bold">{selectedRequest.to_user.fullName}</span>.</p>
                            <div className="mb-6">
                                <label htmlFor="transporter" className="block text-gray-700 font-medium mb-2">Available Transporters</label>
                                <select
                                    id="transporter"
                                    value={selectedTransporter}
                                    onChange={e => setSelectedTransporter(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                    required
                                >
                                    <option value="" disabled>Choose a transporter</option>
                                    {transporters.map(t => <option key={t._id} value={t._id}>{t.fullName}</option>)}
                                </select>
                            </div>
                            <div className="flex justify-end space-x-4">
                                <button onClick={() => setIsModalOpen(false)} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300">
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAssignTransporter}
                                    className="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600 flex items-center"
                                    disabled={!selectedTransporter}
                                >
                                    <Check className="h-5 w-5 mr-2" />
                                    Confirm Assignment
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PendingTransfers;
