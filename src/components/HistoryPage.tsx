import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Truck, User, Building, Calendar, Hash, Package } from 'lucide-react';

interface TransferItem {
  name: string;
  quantity: number;
}

interface UserInfo {
  _id: string;
  fullName: string;
  location?: string;
  dealerVerified?: boolean;
}

interface CompletedTransfer {
  _id: string;
  from_user: UserInfo;
  to_user: UserInfo;
  transporter_user?: UserInfo;
  items: TransferItem[];
  status: string;
  createdAt: string;
  completedAt: string;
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
interface ChainItem {
  requestId: string;
  blockchainId: string;
  prevBlockchainId?: string | null;
  // Added layman-friendly fields from backend
  fromName?: string | null;
  toName?: string | null;
  payload?: any;
  completedAt?: string;
}

const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [completed, setCompleted] = useState<CompletedTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // QR Modal state
  const [qrOpen, setQrOpen] = useState(false);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrInfo, setQrInfo] = useState<QrInfo | null>(null);
  const [chain, setChain] = useState<ChainItem[]>([]);

  const formatDate = (value?: string | Date) => {
    if (!value) return '-';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString();
  };

  const getDate = (obj: any, keys: string[]) => {
    for (const k of keys) {
      if (obj && obj[k]) return obj[k];
    }
    return undefined;
  };

  useEffect(() => {
    const fetchCompletedTransfers = async () => {
      try {
        setLoading(true);
        const res = await api.get('/data/completed-transfers');
        setCompleted(res.data);
        setError(null);
      } catch (err) {
        setError('Failed to fetch completed transfers.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCompletedTransfers();
  }, []);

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
    // Collect payloads from all entries
    const payloads = (qrInfo.entries || []).map(e => e.payload).filter(Boolean);
    const toCopy = payloads.length === 1 ? payloads[0] : { requestId: qrInfo.requestId, entries: payloads };
    const json = JSON.stringify(toCopy, null, 2);
    await navigator.clipboard.writeText(json);
    alert('QR JSON copied to clipboard');
  };

  const verifyChain = async (start?: string) => {
    // Start from provided id; if not provided, use prev if available, otherwise current blockchainId
    const fallbackPrev = qrInfo?.entries?.[0]?.prevBlockchainId;
    const fallbackCurrent = qrInfo?.entries?.[0]?.blockchainId;
    const startId = start || fallbackPrev || fallbackCurrent;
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

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  if (error) {
    return <div className="text-red-500 bg-red-100 p-4 rounded-md text-center mt-4">{error}</div>;
  }

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Transaction History</h1>
      {/* Legend */}
      <div className="mb-4 text-sm text-gray-600">
        <span className="inline-flex items-center gap-2 bg-white border rounded px-3 py-1">
          <span className="inline-block h-3 w-3 rounded-full bg-green-300"></span>
          <span>Dealer Verified = Verified by government authority</span>
        </span>
      </div>
      {completed.length === 0 ? (
        <div className="rounded-lg border bg-white text-gray-900 shadow-sm">
          <div className="p-10 flex flex-col items-center justify-center text-center">
            <Package className="h-16 w-16 text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">No Completed Transactions</h3>
            <p className="text-gray-500 mt-2">Your transaction history is currently empty.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {completed.map((transfer) => (
            <div
              key={transfer._id}
              className="overflow-hidden rounded-lg border bg-white text-gray-900 shadow-md hover:shadow-lg transition-shadow duration-300"
            >
              <div className="bg-white border-b p-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <span className="text-sm font-mono text-gray-600">
                    ID: {transfer._id}
                  </span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openQr(transfer._id)} className="text-xs px-2 py-1 rounded border bg-white hover:bg-gray-50">QR</button>
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-green-100 text-green-800 border-green-200">
                      Completed
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-6 grid gap-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                      <User className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-700">From</p>
                      <p className="flex items-center gap-2">
                        {transfer.from_user.fullName}
                        {transfer.from_user.dealerVerified && (
                          <span title="Dealer Verified: Verified by government authority" className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-[10px] font-semibold px-2 py-0.5 rounded">
                            Dealer Verified
                          </span>
                        )}
                      </p>
                      {transfer.from_user.location && <p className="text-sm text-gray-500">{transfer.from_user.location}</p>}
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="bg-purple-100 p-3 rounded-full">
                      <Building className="h-6 w-6 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-700">To</p>
                      <p className="flex items-center gap-2">
                        {transfer.to_user.fullName}
                        {transfer.to_user.dealerVerified && (
                          <span title="Dealer Verified: Verified by government authority" className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-[10px] font-semibold px-2 py-0.5 rounded">
                            Dealer Verified
                          </span>
                        )}
                      </p>
                      {transfer.to_user.location && <p className="text-sm text-gray-500">{transfer.to_user.location}</p>}
                    </div>
                  </div>
                  {transfer.transporter_user && (
                    <div className="flex items-start gap-4">
                      <div className="bg-yellow-100 p-3 rounded-full">
                        <Truck className="h-6 w-6 text-yellow-700" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-700">Transported By</p>
                        <p>{transfer.transporter_user.fullName}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2 text-gray-700">
                    <Hash className="h-5 w-5 text-gray-500" />
                    Items Transferred
                  </h4>
                  <div className="bg-white p-4 rounded-lg border">
                    <ul className="list-disc list-inside space-y-2">
                      {transfer.items.map((item, index) => (
                        <li key={index} className="text-gray-800 flex justify-between">
                          <span>
                            <span className="font-medium">{item.name}</span>
                          </span>
                          <span className="font-mono bg-gray-200 text-gray-700 px-2 py-1 rounded-md text-sm">
                            {item.quantity} units
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex flex-wrap justify-between items-center text-sm text-gray-500 border-t pt-4 mt-4 gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>
                      <span className="font-semibold">Initiated:</span> {formatDate(getDate(transfer, ['createdAt', 'created_at', 'createdOn', 'initiatedAt']))}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>
                      <span className="font-semibold">Completed:</span> {formatDate(getDate(transfer, ['completedAt', 'completed_at', 'deliveredAt', 'updatedAt']))}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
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
        navigate={navigate}
      />
    </div>
  );
};

// Simple modal for QR and chain details
const QrModal: React.FC<{
  open: boolean;
  onClose: () => void;
  loading: boolean;
  error: string | null;
  info: QrInfo | null;
  chain: ChainItem[];
  onCopy: () => void;
  onVerify: (start?: string) => void;
  navigate: (path: string) => void;
}> = ({ open, onClose, loading, error, info, chain, onCopy, onVerify, navigate }) => {
  if (!open) return null;
  // Lazy import qrcode.react at runtime for optional dependency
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
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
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
                        <button onClick={() => navigate(`/global-transactions?query=${entry.blockchainId}`)} className="px-3 py-1 text-sm rounded bg-blue-600 text-white hover:bg-blue-700">Verify Chain</button>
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
                <div className="font-semibold mb-2">Chain (previous blocks):</div>
                <ul className="space-y-2">
                  {chain.map((c, idx) => {
                    const p: any = c.payload || {};
                    const productName = p.productName || p.name || '—';
                    const recordedAt = (p.timestamp ? new Date(p.timestamp) : (c.completedAt ? new Date(c.completedAt) : null));
                    const recordedStr = recordedAt && !isNaN(recordedAt.getTime()) ? recordedAt.toLocaleString() : '—';
                    const prevShort = (c.prevBlockchainId && c.prevBlockchainId.length > 14) ? `${c.prevBlockchainId.slice(0,8)}…${c.prevBlockchainId.slice(-6)}` : (c.prevBlockchainId || '—');
                    return (
                      <li key={c.blockchainId} className="border rounded p-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="text-gray-700"><span className="font-semibold">{idx + 1}.</span> Block <span className="font-mono break-all">{short(c.blockchainId)}</span></div>
                            <div><span className="font-semibold">Product:</span> {productName}</div>
                            <div><span className="font-semibold">From:</span> {c.fromName || '—'}</div>
                            <div><span className="font-semibold">To:</span> {c.toName || '—'}</div>
                            <div><span className="font-semibold">Recorded on:</span> {recordedStr}</div>
                            <div className="text-gray-600"><span className="font-semibold">Prev:</span> <span className="font-mono break-all">{prevShort}</span></div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;