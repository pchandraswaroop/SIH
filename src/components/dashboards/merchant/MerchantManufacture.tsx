import React, { useEffect, useMemo, useState } from 'react';
import api from '../../../api';
import { Plus, X, Factory } from 'lucide-react';

interface HarvestItem {
  _id: string;
  name: string;
  quantity: number;
  reservedQuantity?: number;
}

interface ManufactureResponse {
  product: {
    _id: string;
    name: string;
    outputQuantity: number;
    verificationRequested?: boolean;
  };
  expected: { min: number; max: number; totalRaw: number };
}

const MerchantManufacture: React.FC = () => {
  const [inventory, setInventory] = useState<HarvestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [productName, setProductName] = useState('');
  const [outputQuantity, setOutputQuantity] = useState('');
  const [inputs, setInputs] = useState<{ harvestId: string; name: string; quantity: number }[]>([]);

  const [result, setResult] = useState<ManufactureResponse | null>(null);

  // Very simple product-name rule detection mirrored with backend PRODUCT_RULES
  const productRuleUnit = useMemo(() => {
    const name = productName.trim().toLowerCase();
    if (!name) return null;
    if (/turmeric\s*oil/.test(name)) return 'ml';
    if (/turmeric\s*powder/.test(name)) return 'kg';
    if (/oleoresin/.test(name)) return 'kg';
    if (/curcumin/.test(name)) return 'kg';
    if (/anesthes/.test(name)) return 'kg';
    if (/cocaine/.test(name)) return 'kg';
    return null;
  }, [productName]);

  const effectiveUnit = productRuleUnit || 'kg';

  // Total raw selected
  const totalRaw = useMemo(() => inputs.reduce((s, i) => s + (i.quantity || 0), 0), [inputs]);

  const getProductRule = (name: string) => {
    const n = name.trim().toLowerCase();
    if (/anesthes/.test(n)) return { min: 1.0, max: 1.0, unit: 'kg' };
    if (/cocaine/.test(n)) return { min: 1.0, max: 1.0, unit: 'kg' };
    if (/turmeric\s*powder/.test(n)) return { min: 0.2, max: 0.25, unit: 'kg' };
    if (/oleoresin/.test(n)) return { min: 0.02, max: 0.025, unit: 'kg' };
    if (/curcumin/.test(n)) return { min: 0.008, max: 0.012, unit: 'kg' };
    if (/turmeric\s*oil/.test(n)) return { min: 3.0, max: 6.0, unit: 'ml' };
    return null;
  };

  // Compute expected range preview based only on selected product
  const expected = useMemo(() => {
    if (totalRaw <= 0) return null;
    const pr = getProductRule(productName);
    if (pr) {
      return { min: totalRaw * pr.min, max: totalRaw * pr.max, unit: pr.unit };
    }
    return null;
  }, [totalRaw, productName]);

  const outsideExpected = useMemo(() => {
    const out = parseFloat(outputQuantity);
    if (!expected || !(out > 0)) return null;
    if (out < expected.min) return 'low';
    if (Number.isFinite(expected.max) && out > (expected.max as number)) return 'high';
    return null;
  }, [expected, outputQuantity]);

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        setLoading(true);
        const res = await api.get('/data/harvests');
        setInventory(res.data || []);
      } catch (err) {
        console.error(err);
        setError('Failed to load inventory.');
      } finally {
        setLoading(false);
      }
    };
    fetchInventory();
  }, []);

  const availableMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of inventory) {
      const available = i.quantity - (i.reservedQuantity || 0);
      m.set(i._id, Math.max(0, available));
    }
    return m;
  }, [inventory]);

  const addInput = (harvestId: string) => {
    const item = inventory.find(i => i._id === harvestId);
    if (!item) return;
    const available = availableMap.get(harvestId) || 0;
    if (available <= 0) return;
    setInputs(prev => prev.some(p => p.harvestId === harvestId)
      ? prev
      : [...prev, { harvestId, name: item.name, quantity: Math.min(1, available) }]
    );
  };

  const updateQty = (harvestId: string, qty: number) => {
    if (Number.isNaN(qty) || qty < 0) qty = 0;
    const max = availableMap.get(harvestId) || 0;
    setInputs(prev => prev.map(p => p.harvestId === harvestId ? { ...p, quantity: Math.min(max, qty) } : p));
  };

  const removeInput = (harvestId: string) => {
    setInputs(prev => prev.filter(p => p.harvestId !== harvestId));
  };

  const resetForm = () => {
    setProductName('');
    setOutputQuantity('');
    setInputs([]);
    setResult(null);
  };

  const handleManufacture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) { setError('Enter product name'); return; }
    const output = parseFloat(outputQuantity);
    if (!(output > 0)) { setError('Enter valid output quantity'); return; }
    if (inputs.length === 0) { setError('Select at least one input'); return; }

    // build request body
    const body = {
      productName: productName.trim(),
      outputQuantity: output,
      inputs: inputs.map(i => ({ harvest: i.harvestId, name: i.name, quantity: i.quantity })),
      unit: effectiveUnit,
    };

    try {
      setError(null);
      const res = await api.post('/data/manufacture', body);
      setResult(res.data as ManufactureResponse);
      // refresh inventory to reflect consumption
      const inv = await api.get('/data/harvests');
      setInventory(inv.data || []);
      // clear selected inputs
      setInputs([]);
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.msg || 'Failed to manufacture product.');
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-2"><Factory className="h-7 w-7"/> Manufacture Product</h2>
        <button onClick={resetForm} className="text-sm text-gray-600 hover:underline">Reset</button>
      </div>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      {loading && inventory.length === 0 && (
        <p className="text-gray-500 mb-4">Loading inventory...</p>
      )}

      <form onSubmit={handleManufacture} className="space-y-6">
        <div>
          <label className="block text-gray-700 font-medium mb-2">Product Name</label>
          <input value={productName} onChange={e => setProductName(e.target.value)} className="w-full px-4 py-2 border rounded" placeholder="e.g., Morphine Extract" />
          {productRuleUnit && (
            <p className="mt-1 text-xs text-gray-500">Detected product type. Output unit will be treated as <span className="font-semibold">{productRuleUnit}</span>.</p>
          )}
        </div>

        <div>
          <label className="block text-gray-700 font-medium mb-2">Output Quantity ({effectiveUnit})</label>
          <input value={outputQuantity} onChange={e => setOutputQuantity(e.target.value)} type="number" step={0.01} min={0.01} className="w-full px-4 py-2 border rounded" placeholder={effectiveUnit === 'ml' ? 'e.g., 4.0 (ml)' : 'e.g., 4.8 (kg)'} />
        </div>

        {/* Process selection removed as per UX: end-products are chosen directly */}

        <div>
          <label className="block text-gray-700 font-medium mb-2">Add Raw Materials</label>
          <div className="flex gap-3 mb-3">
            <select className="px-3 py-2 border rounded w-full" defaultValue="" onChange={e => { if (e.target.value) { addInput(e.target.value); e.target.value = ''; } }}>
              <option value="" disabled>Select from inventory</option>
              {inventory.map(item => {
                const available = item.quantity - (item.reservedQuantity || 0);
                return (
                  <option key={item._id} value={item._id} disabled={available <= 0}>
                    {item.name} (Available: {Math.max(0, available)} kg)
                  </option>
                );
              })}
            </select>
          </div>

          {inputs.length > 0 && (
            <div className="space-y-2">
              {inputs.map(input => {
                const available = availableMap.get(input.harvestId) || 0;
                return (
                  <div key={input.harvestId} className="flex items-center justify-between p-2 bg-gray-50 rounded border">
                    <div className="text-gray-800">
                      <span className="font-medium">{input.name}</span>
                      <span className="text-sm text-gray-500"> — Available: {available} kg</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="number" min={0.01} step={0.01} max={available} value={input.quantity}
                        onChange={e => updateQty(input.harvestId, parseFloat(e.target.value))}
                        className="w-28 px-2 py-1 border rounded" />
                      <button type="button" onClick={() => removeInput(input.harvestId)} className="p-2 rounded bg-red-100 text-red-600 hover:bg-red-200">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {/* Suggested end-products based on selected raw materials */}
              <div className="pt-2">
                <p className="text-sm text-gray-700 mb-2">Suggestions based on selected raw:</p>
                <div className="flex flex-wrap gap-2">
                  {/* Morphine suggestions */}
                  {inputs.some(i => /morphine/i.test(i.name)) && (
                    <>
                      <button type="button" onClick={() => { setProductName('Anesthesia'); }} className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50">Anesthesia (1:1 kg)</button>
                      <button type="button" onClick={() => { setProductName('Cocaine'); }} className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50">Cocaine (1:1 kg)</button>
                    </>
                  )}
                  {/* Turmeric suggestions */}
                  {inputs.some(i => /turmeric/i.test(i.name)) && (
                    <>
                      <button type="button" onClick={() => { setProductName('Turmeric Powder'); }} className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50">Turmeric Powder (0.20–0.25 kg/kg)</button>
                      <button type="button" onClick={() => { setProductName('Oleoresin'); }} className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50">Oleoresin (0.02–0.025 kg/kg)</button>
                      <button type="button" onClick={() => { setProductName('Curcumin'); }} className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50">Curcumin (0.008–0.012 kg/kg)</button>
                      <button type="button" onClick={() => { setProductName('Turmeric Oil'); }} className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50">Turmeric Oil (3–6 ml/kg)</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center bg-blue-600 text-white font-semibold px-4 py-2 rounded hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Create Product
          </button>
        </div>
      </form>

      {result && (
        <div className="mt-8 bg-gray-50 border rounded p-4">
          <h3 className="text-lg font-semibold mb-2">Manufacture Result</h3>
          <p className="text-gray-700">Created: <span className="font-medium">{result.product.name}</span> — Output: <span className="font-medium">{result.product.outputQuantity} kg</span></p>
          {result.expected && (
            <p className="text-sm text-gray-600 mt-1">
              Expected range for the used raw materials — Min: {Number(result.expected.min).toFixed(2)} kg, Max: {Number.isFinite(result.expected.max as any) ? Number(result.expected.max).toFixed(2) : '—'} kg. Total raw: {Number(result.expected.totalRaw).toFixed(2)} kg.
            </p>
          )}
          {result.product.verificationRequested && (
            <div className="mt-2 inline-block px-3 py-1 rounded bg-yellow-100 text-yellow-800 text-sm font-medium">Verification requested for this product</div>
          )}
        </div>
      )}

      {/* Expected preview */}
      {expected && (
        <div className="mt-4 text-sm text-gray-700">
          <div className="inline-flex items-center gap-2 bg-white border rounded px-3 py-1">
            <span>Expected output range (based on selection):</span>
            <span className="font-semibold">{expected.min.toFixed(2)} – {Number.isFinite(expected.max as any) ? (expected.max as number).toFixed(2) : '—'} {expected.unit}</span>
            <span className="text-gray-400">for {totalRaw.toFixed(2)} kg raw</span>
          </div>
          {outsideExpected === 'low' && (
            <div className="mt-2 text-xs text-red-700 bg-red-100 border border-red-200 px-3 py-1 rounded">Warning: Entered output is below the expected minimum. This may trigger a LOW_YIELD alert upon submission.</div>
          )}
          {outsideExpected === 'high' && (
            <div className="mt-2 text-xs text-yellow-800 bg-yellow-100 border border-yellow-200 px-3 py-1 rounded">Note: Entered output is above the expected maximum. This may trigger a HIGH_YIELD alert upon submission.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default MerchantManufacture;
