import { useState, useEffect } from 'react';
import api from '../../../api';
import { Truck, MapPin, Save, Shield } from 'lucide-react';

// Interfaces
interface UserInfo {
    _id: string;
    fullName: string;
    location: string;
    dealerVerified?: boolean;
}

interface Delivery {
    _id: string;
    from_user: UserInfo;
    to_user: UserInfo;
    items: {
        _id: string;
        name: string;
        quantity: number;
        harvest: string;
        deliveredQuantity?: number;
    }[];
    status: 'in-transit' | 'completed';
    createdAt: string;
}

const AssignedDeliveries = () => {
    const [deliveries, setDeliveries] = useState<Delivery[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDeliveries = async () => {
            try {
                setLoading(true);
                const res = await api.get('/data/assigned-deliveries');
                setDeliveries(res.data);
                setError(null);
            } catch (err) {
                setError('Failed to fetch assigned deliveries.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchDeliveries();
    }, []);

    const [editing, setEditing] = useState<Record<string, number>>({});

    const remainingFor = (item: Delivery['items'][number]) => {
        const delivered = item.deliveredQuantity || 0;
        return Math.max(0, item.quantity - delivered);
    };

    const handleChangeDelivered = (deliveryId: string, itemId: string, value: number) => {
        if (Number.isNaN(value) || value < 0) value = 0;
        setEditing(prev => ({ ...prev, [`${deliveryId}:${itemId}`]: value }));
    };

    const handleSaveDelivered = async (delivery: Delivery) => {
        try {
            const payloadItems = delivery.items
                .map((item) => {
                    const key = `${delivery._id}:${item._id}`;
                    const toDeliverNow = editing[key] ?? 0;
                    // enforce remaining
                    const maxNow = remainingFor(item);
                    const qty = Math.min(maxNow, Math.max(0, toDeliverNow));
                    return qty > 0 ? { harvest: item.harvest, quantity: qty } : null;
                })
                .filter(Boolean);

            if ((payloadItems as any[]).length === 0) {
                // nothing to save; just return quietly
                return;
            }

            await api.put(`/data/transfer-requests/${delivery._id}/deliver`, {
                items: payloadItems,
            });
            // refresh list
            const res = await api.get('/data/assigned-deliveries');
            setDeliveries(res.data);
            // clear inputs for this delivery
            setEditing(prev => {
                const copy = { ...prev };
                for (const item of delivery.items) delete copy[`${delivery._id}:${item._id}`];
                return copy;
            });
        } catch (err) {
            console.error(err);
            alert('Failed to record delivered quantities.');
        }
    };

    return (
        <div className="bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Assigned Deliveries</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}

            <div className="space-y-6">
                {loading ? (
                    <p>Loading deliveries...</p>
                ) : deliveries.length === 0 ? (
                    <div className="text-center py-10">
                        <Truck className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No assigned deliveries</h3>
                        <p className="mt-1 text-sm text-gray-500">New delivery tasks will appear here once assigned by a farmer.</p>
                    </div>
                ) : (
                    deliveries.map(delivery => (
                        <div key={delivery._id} className="bg-gray-50 p-6 rounded-lg border border-gray-200 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between mb-4">
                                <h3 className="text-xl font-bold text-purple-700">Delivery ID: #{delivery._id.substring(0, 7)}</h3>
                                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                                    delivery.status === 'in-transit' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                }`}>
                                    {delivery.status}
                                </span>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6 mb-4">
                                {/* From */}
                                <div className="bg-white p-4 rounded-lg border">
                                    <p className="text-sm font-semibold text-gray-500 mb-2">FROM</p>
                                    <p className="text-lg font-bold text-gray-800 flex items-center gap-2">{delivery.from_user.fullName}
                                      {delivery.from_user.dealerVerified && (
                                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-semibold px-2 py-0.5 rounded">
                                            <Shield className="h-4 w-4" /> Verified
                                        </span>
                                      )}
                                    </p>
                                    <div className="flex items-center mt-1 text-gray-600">
                                        <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                                        <span className="text-sm">{delivery.from_user.location}</span>
                                    </div>
                                </div>
                                {/* To */}
                                <div className="bg-white p-4 rounded-lg border">
                                    <p className="text-sm font-semibold text-gray-500 mb-2">TO</p>
                                    <p className="text-lg font-bold text-gray-800 flex items-center gap-2">{delivery.to_user.fullName}
                                      {delivery.to_user.dealerVerified && (
                                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-semibold px-2 py-0.5 rounded">
                                            <Shield className="h-4 w-4" /> Verified
                                        </span>
                                      )}
                                    </p>
                                    <div className="flex items-center mt-1 text-gray-600">
                                        <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                                        <span className="text-sm">{delivery.to_user.location}</span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h4 className="font-semibold text-gray-700 mb-2">Items to Deliver:</h4>
                                <div className="space-y-2 bg-white p-4 rounded-lg border">
                                    {delivery.items.map(item => {
                                        const remaining = remainingFor(item);
                                        const key = `${delivery._id}:${item._id}`;
                                        const inputVal = editing[key] ?? 0;
                                        return (
                                            <div key={item._id} className="flex flex-wrap items-center justify-between gap-3">
                                                <div className="text-gray-700">
                                                    {item.name} — requested: <span className="font-medium">{item.quantity} kg</span>
                                                    {typeof item.deliveredQuantity === 'number' && (
                                                        <>
                                                            , delivered: <span className="font-medium">{item.deliveredQuantity} kg</span>
                                                            , remaining: <span className="font-medium">{remaining} kg</span>
                                                        </>
                                                    )}
                                                </div>
                                                {delivery.status === 'in-transit' && (
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={remaining}
                                                            step={0.01}
                                                            value={inputVal}
                                                            onChange={(e) => handleChangeDelivered(delivery._id, item._id, parseFloat(e.target.value))}
                                                            className="w-28 px-2 py-1 border rounded disabled:bg-gray-100 disabled:text-gray-400"
                                                            disabled={remaining <= 0}
                                                            placeholder="Deliver now (kg)"
                                                        />
                                                        <span className="text-xs text-gray-500">{remaining > 0 ? `max ${remaining}` : 'fully delivered'}</span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                            
                            {delivery.status === 'in-transit' && (
                                <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                    <div className="text-sm text-gray-600">
                                        Note: Only the merchant can confirm the delivery. Please save delivered quantities, then ask the merchant to confirm receipt.
                                    </div>
                                    <div className="flex flex-wrap gap-3 justify-end">
                                        {(() => {
                                            const canSave = delivery.items.some(item => {
                                                const rem = remainingFor(item);
                                                const key = `${delivery._id}:${item._id}`;
                                                const val = editing[key] ?? 0;
                                                return rem > 0 && val > 0;
                                            });
                                            return (
                                            <button
                                                onClick={() => handleSaveDelivered(delivery)}
                                                className={`bg-purple-600 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center ${canSave ? 'hover:bg-purple-700' : 'opacity-50 cursor-not-allowed'}`}
                                                disabled={!canSave}
                                            >
                                                <Save className="h-5 w-5 mr-2" />
                                                Save Delivered Quantities
                                            </button>
                                            );
                                        })()}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default AssignedDeliveries;
