import React, { useEffect, useState } from 'react';
import { Plus, X, Send } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import api from '../../../api';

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
  to_user: { _id: string; fullName: string };
  items: { _id: string; name: string; quantity: number }[];
  status: 'pending' | 'accepted' | 'rejected' | 'in-transit' | 'completed';
  createdAt: string;
}

interface QrEntryInfo {
  harvest: string;
  name?: string;
  blockchainId: string;
  prevBlockchainId?: string | null;
  qrId: string;
  prevQrId?: string | null;
  payload?: any;
}
interface QrInfo {
  requestId: string;
  entries: QrEntryInfo[];
}
interface ChainItem { requestId: string; blockchainId: string; prevBlockchainId?: string | null; }

const MerchantTransferRequests: React.FC = () => {
  const location = useLocation();
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [inventory, setInventory] = useState<HarvestItem[]>([]);
  const [selectedMerchant, setSelectedMerchant] = useState('');
  const [selectedItems, setSelectedItems] = useState<{ harvestId: string; name: string; quantity: number }[]>([]);

  // QR modal state
  const [qrOpen, setQrOpen] = useState(false);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrInfo, setQrInfo] = useState<QrInfo | null>(null);
  const [chain, setChain] = useState<ChainItem[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [requestsRes, merchantsRes, inventoryRes] = await Promise.all([
          api.get('/data/transfer-requests'),
          api.get('/data/users?role=merchant'),
          api.get('/data/harvests'),
        ]);
        const requestsData = (requestsRes.data || []) as TransferRequest[];
        setRequests(
          requestsData.map((r) => ({
            ...r,
            to_user: r.to_user || { _id: '', fullName: 'N/A' },
          }))
        );
        setMerchants(merchantsRes.data || []);
        setInventory(inventoryRes.data || []);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to fetch data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Preselect merchant from query string
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const merchantId = params.get('merchant');
    if (merchantId && merchants.length > 0) {
      const exists = merchants.some((m) => m._id === merchantId);
      if (exists) {
        setSelectedMerchant(merchantId);
        setIsModalOpen(true);
      }
    }
  }, [location.search, merchants]);

  const openQr = async (id: string) => {
    setQrOpen(true);
    setQrLoading(true);
    setQrError(null);
    setQrInfo(null);
    setChain([]);
    try {
      const res = await api.get(`/data/transfer-requests/${id}/qr`);
      setQrInfo(res.data);
    } catch (e: any) {
      setQrError(e?.response?.data?.msg || 'Failed to load QR.');
    } finally {
      setQrLoading(false);
    }
  };

  const copyJson = async () => {
    if (!qrInfo) return;
    const payloads = (qrInfo.entries || []).map(e => e.payload).filter(Boolean);
    const toCopy = payloads.length === 1 ? payloads[0] : { requestId: qrInfo.requestId, entries: payloads };
    await navigator.clipboard.writeText(JSON.stringify(toCopy, null, 2));
    alert('QR JSON copied to clipboard');
  };

  const verifyChain = async (start?: string) => {
    const startId = start || qrInfo?.entries?.[0]?.prevBlockchainId;
    if (!startId) { setChain([]); return; }
    setQrLoading(true);
    setQrError(null);
    try {
      const out: ChainItem[] = [];
      let current: string | null | undefined = startId;
      let depth = 0;
      while (current && depth < 10) {
        const res = await api.get(`/data/chain/${current}`);
        const item = res.data as ChainItem;
        out.push(item);
        current = item.prevBlockchainId || undefined;
        depth++;
      }
      setChain(out);
    } catch (e: any) {
      setQrError(e?.response?.data?.msg || 'Failed to verify chain.');
    } finally {
      setQrLoading(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMerchant || selectedItems.length === 0) {
      alert('Please select a merchant and at least one item.');
      return;
    }
    const itemsToSend = selectedItems.map(({ harvestId, name, quantity }) => ({ harvest: harvestId, name, quantity }));
    try {
      const res = await api.post('/data/transfer-requests', {
        to_user: selectedMerchant,
        items: itemsToSend,
      });
      setRequests((prev) => [res.data, ...prev]);
      setIsModalOpen(false);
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
    setSelectedItems((prev) => {
      const isSelected = prev.some((i) => i.harvestId === item._id);
      if (isSelected) {
        return prev.filter((i) => i.harvestId !== item._id);
      } else {
        const defaultQty = Math.min(1, available);
        return [...prev, { harvestId: item._id, name: item.name, quantity: defaultQty }];
      }
    });
  };

  const handleQuantityChange = (harvestId: string, quantity: number) => {
    const inv = inventory.find((i) => i._id === harvestId);
    const available = inv ? inv.quantity - (inv.reservedQuantity || 0) : 0;
    if (inv && quantity > available) {
      alert(`Quantity cannot exceed available inventory (${available}).`);
      return;
    }
    setSelectedItems((prev) => prev.map((i) => (i.harvestId === harvestId ? { ...i, quantity } : i)));
  };

  const getStatusBadge = (status: TransferRequest['status']) => {
    const base = 'px-2 py-1 text-xs font-semibold rounded-full';
    const map: Record<TransferRequest['status'], string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      accepted: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      'in-transit': 'bg-blue-100 text-blue-800',
      completed: 'bg-gray-100 text-gray-800',
    };
    return `${base} ${map[status]}`;
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800">Transfer Requests</h2>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors">
          <Plus className="h-5 w-5 mr-2" />
          Create Request
        </button>
      </div>

      {error && <p className="text-red-500 mb-4">{error}</p>}

      <div className="space-y-4">
        {loading ? (
          <p>Loading requests...</p>
        ) : requests.length === 0 ? (
          <p className="text-gray-500">No transfer requests found.</p>
        ) : (
          requests.map((req) => (
            <div key={req._id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="grid grid-cols-3 items-center">
                <div>
                  <p className="font-bold text-gray-800">{req.to_user.fullName}</p>
                  <p className="text-sm text-gray-500">{new Date(req.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="text-center">
                  <span className={getStatusBadge(req.status)}>{req.status}</span>
                </div>
                <div className="text-right">
                  <div className="flex justify-end gap-2 items-center">
                    <button onClick={() => openQr(req._id)} className="text-xs px-2 py-1 rounded border bg-white hover:bg-gray-50">QR</button>
                    <p className="text-sm text-gray-600">{req.items.length} item(s)</p>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Create New Transfer Request</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-800">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="mb-4 flex flex-wrap gap-3 text-sm">
              <span className="inline-flex items-center gap-2 bg-white border rounded-md px-3 py-1">
                <span className="inline-block h-3 w-3 rounded-full bg-yellow-300"></span>
                <span className="text-gray-700">Reserved = booked in other pending/accepted requests</span>
              </span>
              <span className="inline-flex items-center gap-2 bg-white border rounded-md px-3 py-1">
                <span className="inline-block h-3 w-3 rounded-full bg-green-300"></span>
                <span className="text-gray-700">Available = Quantity - Reserved</span>
              </span>
            </div>
            <form onSubmit={handleCreateRequest}>
              <div className="mb-6">
                <label htmlFor="merchant" className="block text-gray-700 font-medium mb-2">Select Merchant</label>
                <select id="merchant" value={selectedMerchant} onChange={(e) => setSelectedMerchant(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500" required>
                  <option value="" disabled>Choose a merchant</option>
                  {merchants.map((m) => (
                    <option key={m._id} value={m._id}>{m.fullName}</option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-gray-700 font-medium mb-2">Select Items from Inventory</label>
                <div className="space-y-2 max-h-60 overflow-y-auto border rounded-lg p-2">
                  {inventory.map((item) => {
                    const available = item.quantity - (item.reservedQuantity || 0);
                    return (
                      <div key={item._id} className="flex items-center justify-between p-2 rounded-md hover:bg-gray-100">
                        <div>
                          <input type="checkbox" id={`item-${item._id}`} checked={selectedItems.some((i) => i.harvestId === item._id)} onChange={() => handleItemSelection(item)} className="mr-3 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                          <label htmlFor={`item-${item._id}`}>{item.name} <span className="text-sm text-gray-500">(Available: {available} kg)</span></label>
                        </div>
                        {selectedItems.some((i) => i.harvestId === item._id) && (
                          <input type="number" min={1} max={available} value={selectedItems.find((i) => i.harvestId === item._id)?.quantity} onChange={(e) => handleQuantityChange(item._id, parseInt(e.target.value))} className="w-24 px-2 py-1 border border-gray-300 rounded-md" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button type="submit" className="flex items-center bg-blue-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-600 transition-colors">
                  <Send className="h-5 w-5 mr-2" />
                  Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <QrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        loading={qrLoading}
        error={qrError}
        info={qrInfo}
        chain={chain}
        onCopy={copyJson}
        onVerify={verifyChain}
      />
    </div>
  );
};

const QrModal: React.FC<{
  open: boolean;
  onClose: () => void;
  loading: boolean;
  error: string | null;
  info: QrInfo | null;
  chain: ChainItem[];
  onCopy: () => void;
  onVerify: (start?: string) => void;
}> = ({ open, onClose, loading, error, info, chain, onCopy, onVerify }) => {
  if (!open) return null;
  const [QRComp, setQRComp] = React.useState<any>(null);
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const copyText = async (text?: string | null) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
  };
  const short = (id?: string | null) => (id && id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-6)}` : (id || '—'));
  React.useEffect(() => {
    let mounted = true;
    import('qrcode.react').then(mod => {
      if (mounted) setQRComp(() => (mod.QRCodeSVG || mod.QRCodeCanvas));
    }).catch(() => setQRComp(null));
    return () => { mounted = false; };
  }, []);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-5">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-semibold">Transaction QR</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">Close</button>
        </div>
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : !info ? (
          <p className="text-gray-500">No data.</p>
        ) : (
          <div className="space-y-4">
            {info.entries?.map((entry) => {
              const dataStr = entry?.payload ? JSON.stringify(entry.payload) : '';
              const p: any = entry?.payload || {};
              const fallbackSrc = dataStr ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(dataStr)}` : '';
              const firstDate = p.firstTransactionDate ? new Date(p.firstTransactionDate).toLocaleString() : '—';
              const ts = p.timestamp ? new Date(p.timestamp).toLocaleString() : '—';
              const key = entry.blockchainId || entry.harvest || entry.qrId;
              const showTech = !!expanded[key];
              return (
                <div key={entry.blockchainId} className="border rounded p-3">
                  <div className="flex flex-col md:flex-row gap-4 items-start">
                    <div>
                      {QRComp && dataStr ? (
                        <QRComp value={dataStr} size={220} />
                      ) : fallbackSrc ? (
                        <img src={fallbackSrc} alt="QR" className="border rounded p-2" />
                      ) : (
                        <div className="text-gray-500">No payload</div>
                      )}
                    </div>
                    <div className="flex-1 text-sm">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div><span className="font-semibold">Product:</span> <span>{entry.name || p.productName || '-'}</span></div>
                        <div><span className="font-semibold">Origin:</span> <span>{p.productOriginPlace || '—'}</span></div>
                        <div><span className="font-semibold">First seen:</span> <span>{firstDate}</span></div>
                        <div><span className="font-semibold">Recorded on:</span> <span>{ts}</span></div>
                        <div><span className="font-semibold">Items in this transfer:</span> <span>1 harvest</span></div>
                        <div className="flex items-center gap-2 flex-wrap"><span className="font-semibold">Previous step in chain:</span> <span className="font-mono break-all">{short(entry.prevBlockchainId)}</span>
                          {entry.prevBlockchainId && (
                            <button onClick={() => copyText(entry.prevBlockchainId)} className="text-xs px-2 py-0.5 rounded border bg-white hover:bg-gray-50">Copy full</button>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button onClick={onCopy} className="px-3 py-1 text-sm rounded bg-gray-800 text-white hover:bg-black">Copy JSON</button>
                        <button onClick={() => onVerify(entry.prevBlockchainId || undefined)} className="px-3 py-1 text-sm rounded bg-blue-600 text-white hover:bg-blue-700">Verify Chain</button>
                        <button onClick={() => window.print()} className="px-3 py-1 text-sm rounded border bg-white hover:bg-gray-50">Print</button>
                        <button onClick={() => setExpanded(prev => ({ ...prev, [key]: !prev[key] }))} className="px-3 py-1 text-sm rounded border bg-white hover:bg-gray-50">{showTech ? 'Hide technical' : 'Show technical'}</button>
                      </div>
                      {showTech && (
                        <div className="mt-3 space-y-2">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                            <div className="flex items-center gap-2"><span className="font-semibold">Harvest ID:</span> <span className="font-mono break-all">{short(entry.harvest)}</span>{entry.harvest && <button onClick={() => copyText(entry.harvest)} className="text-[10px] px-2 py-0.5 rounded border bg-white hover:bg-gray-50">Copy full</button>}</div>
                            <div className="flex items-center gap-2"><span className="font-semibold">Blockchain ID:</span> <span className="font-mono break-all">{short(entry.blockchainId)}</span>{entry.blockchainId && <button onClick={() => copyText(entry.blockchainId)} className="text-[10px] px-2 py-0.5 rounded border bg-white hover:bg-gray-50">Copy full</button>}</div>
                            <div className="flex items-center gap-2"><span className="font-semibold">QR ID:</span> <span className="font-mono">{short(entry.qrId)}</span>{entry.qrId && <button onClick={() => copyText(entry.qrId)} className="text-[10px] px-2 py-0.5 rounded border bg-white hover:bg-gray-50">Copy full</button>}</div>
                            <div className="flex items-center gap-2"><span className="font-semibold">Prev QR ID:</span> <span className="font-mono">{short(entry.prevQrId)}</span>{entry.prevQrId && <button onClick={() => copyText(entry.prevQrId || '')} className="text-[10px] px-2 py-0.5 rounded border bg-white hover:bg-gray-50">Copy full</button>}</div>
                          </div>
                          <details className="mt-2">
                            <summary className="cursor-pointer text-xs text-gray-600">Show raw JSON</summary>
                            <pre className="bg-gray-50 border rounded p-2 overflow-auto text-[11px] whitespace-pre-wrap">{JSON.stringify(entry.payload, null, 2)}</pre>
                          </details>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {chain.length > 0 && (
              <div className="mt-3 text-xs">
                <div className="font-semibold mb-1">Chain (previous blocks):</div>
                <ul className="list-disc list-inside space-y-1">
                  {chain.map((c, idx) => (
                    <li key={c.blockchainId}>
                      <div><span className="font-semibold">{idx + 1}.</span> <span className="font-mono break-all">{c.blockchainId}</span></div>
                      <div className="text-gray-500">Prev: {c.prevBlockchainId || '—'}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};


export default MerchantTransferRequests;
