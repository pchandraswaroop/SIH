import React, { useState, useEffect } from 'react';
import api from '../../../api';
import { Check, X, Clock } from 'lucide-react';

interface TransferRequest {
    _id: string;
    from_user: {
        _id: string;
        fullName: string;
        dealerVerified?: boolean;
    };
    items: {
        _id: string;
        name: string;
        quantity: number;
    }[];
    status: 'pending' | 'accepted' | 'rejected' | 'in-transit' | 'completed';
    createdAt: string;
}

const IncomingRequests = () => {
    const [requests, setRequests] = useState<TransferRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchRequests = async () => {
            try {
                setLoading(true);
                const res = await api.get('/data/incoming-requests');
                setRequests(res.data);
                setError(null);
            } catch (err) {
                setError('Failed to fetch incoming requests.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchRequests();
    }, []);

    const handleStatusUpdate = async (id: string, status: 'accepted' | 'rejected') => {
        try {
            const res = await api.put(`/data/transfer-requests/${id}/status`, { status });
            setRequests(prev =>
                prev.map(req => (req._id === id ? { ...req, status: res.data.status } : req))
            );
        } catch (err) {
            setError(`Failed to update request status.`);
            console.error(err);
        }
    };
    
    const getStatusBadge = (status: TransferRequest['status']) => {
        const baseClasses = "px-2 py-1 text-xs font-semibold rounded-full inline-block";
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
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Incoming Transfer Requests</h2>

            {error && <p className="text-red-500 mb-4">{error}</p>}

            <div className="space-y-4">
                {loading ? (
                    <p>Loading requests...</p>
                ) : requests.length === 0 ? (
                    <div className="text-center py-10">
                        <Clock className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No incoming requests</h3>
                        <p className="mt-1 text-sm text-gray-500">New requests from farmers will appear here.</p>
                    </div>
                ) : (
                    requests.map(req => (
                        <div key={req._id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                            <div className="flex flex-wrap items-center justify-between">
                                <div className="mb-4 md:mb-0">
                                    <p className="font-bold text-gray-800 flex items-center gap-2">{req.from_user.fullName}
                                      {req.from_user.dealerVerified && (
                                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-[10px] font-semibold px-2 py-0.5 rounded">Dealer Verified</span>
                                      )}
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        {new Date(req.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <span className={getStatusBadge(req.status)}>{req.status}</span>
                                    {req.status === 'pending' && (
                                        <>
                                            <button
                                                onClick={() => handleStatusUpdate(req._id, 'accepted')}
                                                className="p-2 rounded-full bg-green-100 text-green-600 hover:bg-green-200"
                                                title="Accept"
                                            >
                                                <Check className="h-5 w-5" />
                                            </button>
                                            <button
                                                onClick={() => handleStatusUpdate(req._id, 'rejected')}
                                                className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                                                title="Reject"
                                            >
                                                <X className="h-5 w-5" />
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="mt-4 border-t pt-4">
                                <h4 className="font-semibold text-gray-700 mb-2">Items Requested:</h4>
                                <ul className="list-disc list-inside space-y-1 text-gray-600">
                                    {req.items.map(item => (
                                        <li key={item._id}>
                                            {item.name} - <span className="font-medium">{item.quantity} kg</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default IncomingRequests;
