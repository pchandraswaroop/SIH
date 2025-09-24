import { useState, useEffect } from 'react';
import { Package, User, Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import api from '../api'; // Import the new api client

const RequestsPage = () => {
  const [selectedTab, setSelectedTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [incomingRequests, setIncomingRequests] = useState<any[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchRequests = async () => {
      setLoading(true);
      setError('');
      try {
        const [incomingRes, outgoingRes] = await Promise.all([
          api.get('/data/transfers/incoming'),
          api.get('/data/transfers/outgoing')
        ]);
        setIncomingRequests(incomingRes.data || []);
        setOutgoingRequests(outgoingRes.data || []);
      } catch (err: any) {
        console.error('Error fetching requests:', err);
        setError(err.response?.data?.msg || 'Failed to load requests.');
      }
      setLoading(false);
    };

    fetchRequests();
  }, []);

  const handleRequestAction = async (requestId: string, newStatus: 'confirmed' | 'rejected') => {
    try {
      const { data: updatedRequest } = await api.put(`/data/transfers/${requestId}`, { status: newStatus });
      
      // Update UI optimistically
      setIncomingRequests(incomingRequests.map(req => req._id === requestId ? updatedRequest : req));
      alert(`Request ${newStatus}.`);

    } catch (err: any) {
      alert(`Failed to ${newStatus === 'confirmed' ? 'accept' : 'reject'} request.`);
      console.error('Error updating request:', err);
      setError(err.response?.data?.msg || 'An error occurred while updating the request.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return Clock;
      case 'confirmed': return CheckCircle;
      case 'rejected': return XCircle;
      default: return AlertTriangle;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="text-center p-8">Loading requests...</div>;
  }

  if (error) {
    return <div className="bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Transfer Requests</h1>
        <p className="text-gray-600">Manage incoming and outgoing transfer requests</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setSelectedTab('incoming')}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                selectedTab === 'incoming'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Incoming Requests ({incomingRequests.length})
            </button>
            <button
              onClick={() => setSelectedTab('outgoing')}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                selectedTab === 'outgoing'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Outgoing Requests ({outgoingRequests.length})
            </button>
          </nav>
        </div>

        <div className="p-6">
          {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>}
          {selectedTab === 'incoming' && (
            <div className="space-y-6">
              {incomingRequests.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No incoming requests</p>
                </div>
              ) : (
                incomingRequests.map((request) => {
                  const StatusIcon = getStatusIcon(request.status);
                  return (
                    <div key={request._id} className="border border-gray-200 rounded-lg p-6 bg-white hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start space-x-4">
                          <div className="bg-blue-100 p-3 rounded-full">
                            <User className="h-6 w-6 text-blue-600" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">{request.from_user.fullName}</h3>
                            <p className="text-sm text-gray-500 font-mono">{request.from_user._id}</p>
                            <p className="text-sm text-gray-600 mt-1">{formatTimestamp(request.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <StatusIcon className={`h-5 w-5 ${
                            request.status === 'pending' ? 'text-yellow-600' :
                            request.status === 'confirmed' ? 'text-green-600' : 'text-red-600'
                          }`} />
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                            {request.status.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {/* Units */}
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Units to Transfer ({request.units.length}):</h4>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                          {request.units.map((unit: any) => (
                            <div key={unit._id} className="bg-gray-50 rounded-lg p-3 flex justify-between items-center">
                              <div>
                                <div className="font-medium">{unit.product}</div>
                                <div className="text-sm text-gray-600 font-mono">{unit.bid}</div>
                              </div>
                              <div className="text-sm font-medium text-gray-900">{unit.quantity}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Notes */}
                      {request.notes && (
                        <div className="mb-4">
                          <p className="text-sm text-gray-600 bg-gray-100 p-3 rounded-lg">
                            <strong>Notes from sender:</strong> {request.notes}
                          </p>
                        </div>
                      )}

                      {/* Actions */}
                      {request.status === 'pending' && (
                        <div className="flex justify-end space-x-3">
                          <button
                            onClick={() => handleRequestAction(request._id, 'rejected')}
                            className="px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 transition-colors flex items-center space-x-2"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>Reject</span>
                          </button>
                          <button
                            onClick={() => handleRequestAction(request._id, 'confirmed')}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                          >
                            <CheckCircle className="h-4 w-4" />
                            <span>Accept</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {selectedTab === 'outgoing' && (
            <div className="space-y-6">
              {outgoingRequests.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No outgoing requests</p>
                </div>
              ) : (
                outgoingRequests.map((request) => {
                  const StatusIcon = getStatusIcon(request.status);
                  return (
                    <div key={request._id} className="border border-gray-200 rounded-lg p-6 bg-white">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start space-x-4">
                          <div className="bg-purple-100 p-3 rounded-full">
                            <User className="h-6 w-6 text-purple-600" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">{request.to_user.fullName}</h3>
                            <p className="text-sm text-gray-500 font-mono">{request.to_user._id}</p>
                            <p className="text-sm text-gray-600 mt-1">{formatTimestamp(request.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                           <StatusIcon className={`h-5 w-5 ${
                            request.status === 'pending' ? 'text-yellow-600' :
                            request.status === 'confirmed' ? 'text-green-600' : 'text-red-600'
                          }`} />
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                            {request.status.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {/* Units */}
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Units in Request ({request.units.length}):</h4>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                          {request.units.map((unit: any) => (
                            <div key={unit._id} className="bg-gray-50 rounded-lg p-3 flex justify-between items-center">
                              <div>
                                <div className="font-medium">{unit.product}</div>
                                <div className="text-sm text-gray-600 font-mono">{unit.bid}</div>
                              </div>
                              <div className="text-sm font-medium text-gray-900">{unit.quantity}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Notes */}
                      {request.notes && (
                        <div className="mb-4">
                          <p className="text-sm text-gray-600 bg-gray-100 p-3 rounded-lg">
                            <strong>Your notes:</strong> {request.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RequestsPage;