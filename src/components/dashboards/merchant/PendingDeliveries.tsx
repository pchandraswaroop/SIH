import React, { useState, useEffect } from 'react';
import api from '../../../api';
import { CheckCircle, Truck } from 'lucide-react';

// Interfaces
interface UserInfo {
    _id: string;
    fullName: string;
}

interface Delivery {
    _id: string;
    from_user: UserInfo;
    transporter_user?: UserInfo;
    items: {
        _id: string;
        name: string;
        quantity: number;
        deliveredQuantity?: number;
    }[];
    status: 'in-transit' | 'completed';
    createdAt: string;
}

const PendingDeliveries = () => {
    const [deliveries, setDeliveries] = useState<Delivery[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDeliveries = async () => {
            try {
                setLoading(true);
                const res = await api.get('/data/incoming-requests');
                const inTransit = res.data.filter((req: Delivery) => req.status === 'in-transit' || req.status === 'completed');
                setDeliveries(inTransit);
                setError(null);
            } catch (err) {
                setError('Failed to fetch pending deliveries.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchDeliveries();
    }, []);

    const handleConfirmReceipt = async (id: string) => {
        try {
            const res = await api.put(`/data/transfer-requests/${id}/complete`);
            setDeliveries(prev =>
                prev.map(d => (d._id === id ? { ...d, status: res.data.status } : d))
            );
        } catch (err) {
            setError('Failed to confirm receipt.');
            console.error(err);
        }
    };

    return (
        <div className="bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Pending & Completed Deliveries</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}

            <div className="space-y-6">
                {loading ? (
                    <p>Loading deliveries...</p>
                ) : deliveries.length === 0 ? (
                    <div className="text-center py-10">
                        <Truck className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No pending deliveries</h3>
                        <p className="mt-1 text-sm text-gray-500">Deliveries on their way to you will appear here.</p>
                    </div>
                ) : (
                    deliveries.map(delivery => (
                        <div key={delivery._id} className="bg-gray-50 p-6 rounded-lg border border-gray-200 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between mb-4">
                                <div>
                                    <p className="text-sm font-semibold text-gray-500">FROM: {delivery.from_user.fullName}</p>
                                    <h3 className="text-xl font-bold text-blue-700">Delivery ID: #{delivery._id.substring(0, 7)}</h3>
                                </div>
                                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                                    delivery.status === 'in-transit' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                }`}>
                                    {delivery.status}
                                </span>
                            </div>

                            <div className="mb-4">
                                <p className="text-sm font-semibold text-gray-500">TRANSPORTER</p>
                                <p className="font-medium text-gray-800">{delivery.transporter_user?.fullName || 'N/A'}</p>
                            </div>

                            <div>
                                <h4 className="font-semibold text-gray-700 mb-2">Items:</h4>
                                <div className="space-y-2 text-gray-700 bg-white p-4 rounded-lg border">
                                    {delivery.items.map(item => (
                                        <div key={item._id} className="flex flex-wrap items-center justify-between">
                                            <div>
                                                {item.name}
                                            </div>
                                            <div className="text-sm">
                                                requested: <span className="font-medium">{item.quantity} kg</span>
                                                {typeof item.deliveredQuantity === 'number' && (
                                                    <> , delivered: <span className="font-medium">{item.deliveredQuantity} kg</span></>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {/* Totals and loss warning */}
                                {(() => {
                                    const requestedTotal = delivery.items.reduce((s, it) => s + (it.quantity || 0), 0);
                                    const deliveredTotal = delivery.items.reduce((s, it) => s + (it.deliveredQuantity || 0), 0);
                                    const loss = Math.max(0, requestedTotal - deliveredTotal);
                                    const lossPct = requestedTotal > 0 ? (loss / requestedTotal) * 100 : 0;
                                    return (
                                        <div className="mt-3 flex flex-wrap items-center justify-between">
                                            <div className="text-sm text-gray-700">
                                                Total requested: <span className="font-semibold">{requestedTotal} kg</span> | Delivered so far: <span className="font-semibold">{deliveredTotal} kg</span> | Loss: <span className="font-semibold">{loss.toFixed(2)} kg ({lossPct.toFixed(2)}%)</span>
                                            </div>
                                            {lossPct > 3 && delivery.status === 'in-transit' && (
                                                <div className="px-3 py-1 rounded bg-red-100 text-red-700 text-sm font-medium">
                                                    Warning: Loss exceeds 3%. An alert will be sent to authorities on confirmation.
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}
                            </div>
                            
                            {delivery.status === 'in-transit' && (
                                <div className="mt-6 text-right">
                                    <button
                                        onClick={() => handleConfirmReceipt(delivery._id)}
                                        className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center ml-auto"
                                    >
                                        <CheckCircle className="h-5 w-5 mr-2" />
                                        Confirm Receipt
                                    </button>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default PendingDeliveries;
