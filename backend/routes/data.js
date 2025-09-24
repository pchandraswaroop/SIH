// Helper: build per-item blockchain entries and save to request
async function buildBlockchainEntriesForRequest(request) {
    if (!request || !Array.isArray(request.items)) return { entries: [], list: [] };
    const fromUser = await User.findById(request.from_user).select('location');
    const entries = [];
    const payloads = [];
    for (const it of request.items) {
        const lineageHarvest = it.harvest;
        // Find previous completed transfer for this harvest. Do not require existing blockchainEntries,
        // because older records may not have generated them yet. If missing, generate on-demand.
        let prev = await TransferRequest.findOne({
            status: 'completed',
            // look up by items.harvest to catch records without blockchainEntries
            'items.harvest': lineageHarvest,
        }).sort({ completedAt: -1, _id: -1 });
        if (prev && (!prev.blockchainEntries || prev.blockchainEntries.length === 0)) {
            await buildBlockchainEntriesForRequest(prev);
            // refetch a minimal view (or reuse updated instance)
            prev = await TransferRequest.findById(prev._id);
        }
        const prevEntry = prev?.blockchainEntries?.find(e => String(e.harvest) === String(lineageHarvest));
        const prevBlockchainId = prevEntry?.blockchainId || null;
        const prevQrId = prevEntry?.qrId || null;

        // First tx date by harvest
        const firstTx = await TransferRequest.findOne({ 'items.harvest': lineageHarvest }).sort({ createdAt: 1, _id: 1 }).select('createdAt');

        const payload = {
            prevBlockchainId,
            requestId: String(request._id),
            productId: String(lineageHarvest),
            productName: it.name,
            productOriginPlace: fromUser?.location || null,
            firstTransactionDate: firstTx?.createdAt || request.createdAt,
            timestamp: new Date(),
            prevQrId,
        };
        const blockchainId = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
        const qrId = blockchainId.slice(0, 16);
        const qrData = JSON.stringify({ ...payload, blockchainId, qrId });

        entries.push({ harvest: lineageHarvest, name: it.name, blockchainId, prevBlockchainId, qrId, prevQrId });
        payloads.push(qrData);
    }

    request.blockchainEntries = entries;
    request.qrDataList = payloads;
    // Legacy aggregate ids for quick access (use first entry if exists)
    if (entries.length > 0) {
        request.blockchainId = entries[0].blockchainId;
        request.prevBlockchainId = entries[0].prevBlockchainId || null;
        request.qrId = entries[0].qrId;
        request.prevQrId = entries[0].prevQrId || null;
        request.qrData = payloads[0];
    }
    await request.save();
    return { entries, list: payloads };
}
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Unit = require('../models/Unit');
const TransferRequest = require('../models/TransferRequest');
const ProductBatch = require('../models/ProductBatch');
const Harvest = require('../models/Harvest');
const Alert = require('../models/Alert');
const ManufacturedProduct = require('../models/ManufacturedProduct');
const VerificationRequest = require('../models/VerificationRequest');
const crypto = require('crypto');

// @route   GET api/profile
// @desc    Get current user's profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
  }
});

// @route   GET api/data/chain/:blockchainId
// @desc    Lookup a transfer by its blockchainId and return minimal chain pointers
// @access  Private
router.get('/chain/:blockchainId', auth, async (req, res) => {
    const { blockchainId } = req.params;
    try {
        // Allow lookup by legacy root blockchainId or by any entry blockchainId
        const tr = await TransferRequest.findOne({
            $or: [
                { blockchainId },
                { 'blockchainEntries.blockchainId': blockchainId },
            ]
        });
        if (!tr) return res.status(404).json({ msg: 'Not found' });
        // Authorization: authority or any party
        const me = await User.findById(req.user.id).select('role');
        const isParty = [tr.from_user?.toString(), tr.to_user?.toString(), tr.transporter_user?.toString()].includes(req.user.id);
        const isAuthority = me && me.role === 'authority';
        if (!isParty && !isAuthority) return res.status(401).json({ msg: 'User not authorized.' });

        // Determine whether the provided id matches the root or a specific entry
        const entryIndex = (tr.blockchainEntries || []).findIndex(e => e.blockchainId === blockchainId);
        const entry = entryIndex >= 0 ? tr.blockchainEntries[entryIndex] : null;
        const effective = entry ? {
            blockchainId: entry.blockchainId,
            prevBlockchainId: entry.prevBlockchainId || null,
            qrId: entry.qrId,
            prevQrId: entry.prevQrId || null,
        } : {
            blockchainId: tr.blockchainId,
            prevBlockchainId: tr.prevBlockchainId || null,
            qrId: tr.qrId,
            prevQrId: tr.prevQrId || null,
        };

        // Resolve payload: prefer entry payload if available
        let payload = null;
        try {
            if (entry && Array.isArray(tr.qrDataList) && tr.qrDataList[entryIndex]) {
                payload = JSON.parse(tr.qrDataList[entryIndex]);
            } else if (tr.qrData) {
                payload = JSON.parse(tr.qrData);
            }
        } catch { payload = null; }

        // Resolve layman-friendly names
        let fromName = null, toName = null;
        try {
            const [from, to] = await Promise.all([
                tr.from_user ? User.findById(tr.from_user).select('fullName') : null,
                tr.to_user ? User.findById(tr.to_user).select('fullName') : null,
            ]);
            fromName = from?.fullName || null;
            toName = to?.fullName || null;
        } catch (e) { /* ignore name resolution errors */ }
        res.json({
            requestId: String(tr._id),
            blockchainId: effective.blockchainId,
            prevBlockchainId: effective.prevBlockchainId,
            qrId: effective.qrId,
            prevQrId: effective.prevQrId,
            completedAt: tr.completedAt,
            payload,
            fromName,
            toName,
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/transfer-requests/:id/qr
// @desc    Get QR payload and blockchain info for a completed transfer
// @access  Private
router.get('/transfer-requests/:id/qr', auth, async (req, res) => {
    const { id } = req.params;
    try {
        const tr = await TransferRequest.findById(id);
        if (!tr) return res.status(404).json({ msg: 'Transfer not found' });
        // Ensure user is a party to the transfer or authority
        const me = await User.findById(req.user.id).select('role');
        const isParty = [tr.from_user?.toString(), tr.to_user?.toString(), tr.transporter_user?.toString()].includes(req.user.id);
        const isAuthority = me && me.role === 'authority';
        if (!isParty && !isAuthority) return res.status(401).json({ msg: 'User not authorized.' });

        // Build entries on demand if missing (works for any status)
        if (!tr.blockchainEntries || tr.blockchainEntries.length === 0) {
            await buildBlockchainEntriesForRequest(tr);
        }
        // Parse payload list
        const payloads = (tr.qrDataList || []).map(s => { try { return JSON.parse(s); } catch { return null; } });
        res.json({
            requestId: String(tr._id),
            entries: (tr.blockchainEntries || []).map((e, idx) => ({
                harvest: String(e.harvest),
                name: e.name,
                blockchainId: e.blockchainId,
                prevBlockchainId: e.prevBlockchainId || null,
                qrId: e.qrId,
                prevQrId: e.prevQrId || null,
                payload: payloads[idx] || null,
            })),
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/verification-requests
// @desc    List verification requests (authority only by default; merchant can see their own)
router.get('/verification-requests', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        const baseFilter = me && me.role === 'authority' ? {} : { user: req.user.id };
        const { type } = req.query;
        let typeFilter = {};
        if (type === 'product') {
            typeFilter = { productId: { $ne: null } };
        } else if (type === 'user') {
            // user verification records do not have a productId
            typeFilter = { $or: [{ productId: { $exists: false } }, { productId: null }] };
        }
        const filter = { ...baseFilter, ...typeFilter };
        const list = await VerificationRequest.find(filter)
            .populate('user', 'fullName')
            .populate('productId')
            .sort({ createdAt: -1 });
        res.json(list);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/verification-requests
// @desc    List verification requests (authority only by default; merchant can see their own)
router.get('/verification-requests', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        const baseFilter = me && me.role === 'authority' ? {} : { user: req.user.id };
        const { type } = req.query;
        let typeFilter = {};
        if (type === 'product') {
            typeFilter = { productId: { $ne: null } };
        } else if (type === 'user') {
            // user verification records do not have a productId
            typeFilter = { $or: [{ productId: { $exists: false } }, { productId: null }] };
        }
        const filter = { ...baseFilter, ...typeFilter };
        const list = await VerificationRequest.find(filter)
            .populate('user', 'fullName')
            .populate('productId')
            .sort({ createdAt: -1 });
        res.json(list);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/verification-requests/:id/approve
// @desc    Approve a verification request (authority only) and mark product as verified
router.put('/verification-requests/:id/approve', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        if (!me || me.role !== 'authority') return res.status(401).json({ msg: 'User not authorized.' });

        const vr = await VerificationRequest.findById(req.params.id);
        if (!vr) return res.status(404).json({ msg: 'Verification request not found.' });
        vr.status = 'approved';
        vr.reviewedAt = new Date();
        await vr.save();

        if (vr.productId) {
            const prod = await ManufacturedProduct.findById(vr.productId);
            if (prod) {
                prod.verified = true;
                await prod.save();
            }
        }

        // Mark dealerVerified for the user upon first approval
        const user = await User.findById(vr.user);
        if (user && !user.dealerVerified) {
            user.dealerVerified = true;
            await user.save();
        }

        res.json(vr);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/verification-requests/:id/reject
// @desc    Reject a verification request (authority only)
router.put('/verification-requests/:id/reject', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        if (!me || me.role !== 'authority') return res.status(401).json({ msg: 'User not authorized.' });

        const vr = await VerificationRequest.findById(req.params.id);
        if (!vr) return res.status(404).json({ msg: 'Verification request not found.' });
        vr.status = 'rejected';
        vr.reviewedAt = new Date();
        await vr.save();

        res.json(vr);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/verification-requests/:id/reject
// @desc    Reject a verification request (authority only)
router.put('/verification-requests/:id/reject', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        if (!me || me.role !== 'authority') return res.status(401).json({ msg: 'User not authorized.' });

        const vr = await VerificationRequest.findById(req.params.id);
        if (!vr) return res.status(404).json({ msg: 'Verification request not found.' });
        vr.status = 'rejected';
        vr.reviewedAt = new Date();
        await vr.save();

        res.json(vr);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});


// @route   POST api/data/request-verification
// @desc    Request verification from government authority (for merchants)
// @access  Private (merchants only)
router.post('/request-verification', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        if (!me || me.role !== 'merchant') {
            return res.status(401).json({ msg: 'Only merchants can request verification.' });
        }

        // Check if user is already verified
        if (me.dealerVerified) {
            return res.status(400).json({ msg: 'User is already verified.' });
        }

        // Check if there's already a pending verification request for this user
        const existingRequest = await VerificationRequest.findOne({
            user: req.user.id,
            status: 'pending',
            $or: [{ productId: { $exists: false } }, { productId: null }]
        });

        if (existingRequest) {
            return res.status(400).json({ msg: 'Verification request is already pending.' });
        }

        // Create a new verification request
        const verificationRequest = new VerificationRequest({
            user: req.user.id,
            productName: 'User Verification',
            status: 'pending'
        });

        await verificationRequest.save();
        res.json({ msg: 'Verification request submitted successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// --- Manufacturing ---
// Process-based conversion rules per raw name (case-insensitive)
// For each raw, define per-process per-kg yields { min, max }
const CONVERSION_RULES = [
    {
        rawName: /morphine/i,
        processes: {
            methylation: { min: 1.0, max: 1.0 },
            hydrogenation: { min: 0.9, max: 0.9 },
            oxidation: { min: 0.9, max: 0.9 },
            acetylation: { min: 1.1, max: 1.1 },
        },
    },
    {
        rawName: /ayurvedic/i,
        processes: {
            blending: { min: 0.8, max: 0.95 },
        },
    },
];

function findRuleForRawAndProcess(rawName, process) {
    const rec = CONVERSION_RULES.find(r => r.rawName.test(rawName));
    if (!rec) return null;
    const p = rec.processes[process?.toLowerCase?.() || ''] || null;
    return p ? { perKgMin: p.min, perKgMax: p.max } : null;
}

// Product-name based rules override process rules when matched
const PRODUCT_RULES = [
    // Morphine end products at 1:1
    { productName: /anesthes/i, perKgMin: 1.0, perKgMax: 1.0, unit: 'kg' },
    { productName: /cocaine/i, perKgMin: 1.0, perKgMax: 1.0, unit: 'kg' },
    // Turmeric derivatives per 1 kg raw
    { productName: /turmeric\s*powder/i, perKgMin: 0.2, perKgMax: 0.25, unit: 'kg' },
    { productName: /oleoresin/i, perKgMin: 0.02, perKgMax: 0.025, unit: 'kg' },
    { productName: /curcumin/i, perKgMin: 0.008, perKgMax: 0.012, unit: 'kg' },
    { productName: /turmeric\s*oil/i, perKgMin: 3.0, perKgMax: 6.0, unit: 'ml' }, // 3-6 ml per kg
];

function findRuleForProduct(productName) {
    return PRODUCT_RULES.find(r => r.productName.test(productName));
}

// @route   POST api/data/manufacture
// @desc    Manufacture product from merchant inventory
// @access  Private
// body: { productName: string, outputQuantity: number, inputs: [{ harvest, name, quantity }] }
router.post('/manufacture', auth, async (req, res) => {
    const { productName, outputQuantity, inputs, process, unit } = req.body;
    if (!productName || typeof outputQuantity !== 'number' || !Array.isArray(inputs) || inputs.length === 0) {
        return res.status(400).json({ msg: 'productName, outputQuantity, and inputs are required.' });
    }

    try {
        // Load harvests and validate availability for this merchant
        const ids = inputs.map(i => i.harvest);
        const docs = await Harvest.find({ _id: { $in: ids }, user: req.user.id });
        const map = new Map(docs.map(h => [h._id.toString(), h]));

        // Sum total raw weight and validate each input
        let totalRaw = 0;
        for (const it of inputs) {
            const h = map.get(String(it.harvest));
            if (!h) return res.status(400).json({ msg: `Harvest not found or not owned: ${it.harvest}` });
            const reserved = h.reservedQuantity || 0;
            const available = h.quantity - reserved;
            const qty = Number(it.quantity || 0);
            if (qty <= 0) return res.status(400).json({ msg: 'Input quantity must be > 0' });
            if (available < qty) return res.status(400).json({ msg: `Insufficient inventory for ${h.name}. Available: ${available}, requested: ${qty}` });
            totalRaw += qty;
        }

        // Determine rules: productName overrides process-based rules
        let perKgMin = 0, perKgMax = Infinity, targetUnit = unit || 'kg';
        const productRule = findRuleForProduct(productName);
        if (productRule) {
            perKgMin = productRule.perKgMin;
            perKgMax = productRule.perKgMax;
            targetUnit = unit || productRule.unit || 'kg';
        } else {
            for (const it of inputs) {
                const h = map.get(String(it.harvest));
                const rule = h ? findRuleForRawAndProcess(h.name, process) : null;
                if (rule) { perKgMin = rule.perKgMin; perKgMax = rule.perKgMax; break; }
            }
        }
        // Expected range
        const expectedMin = Number.isFinite(perKgMax) ? totalRaw * perKgMin : 0;
        const expectedMax = Number.isFinite(perKgMax) ? totalRaw * perKgMax : Infinity;

        // Consume inventory
        const consumeOps = inputs.map(it => ({
            updateOne: {
                filter: { _id: it.harvest, user: req.user.id },
                update: { $inc: { quantity: -it.quantity } }
            }
        }));
        if (consumeOps.length) await Harvest.bulkWrite(consumeOps);
        // Remove fully consumed
        await Harvest.deleteMany({ _id: { $in: ids }, user: req.user.id, quantity: { $lte: 0 } });

        // Create product record
        const product = await ManufacturedProduct.create({
            user: req.user.id,
            name: productName,
            outputQuantity,
            unit: targetUnit,
            inputs: inputs.map(it => ({ harvest: it.harvest, name: it.name || (map.get(String(it.harvest))?.name ?? ''), quantity: it.quantity })),
        });

        // If output is below expected min and a rule exists, create LOW_YIELD alert
        if (Number.isFinite(expectedMax) && expectedMin > 0 && outputQuantity < expectedMin) {
            const lossPercent = (1 - (outputQuantity / expectedMin)) * 100;
            await Alert.create({
                type: 'LOW_YIELD',
                requestId: product._id, // reference product in requestId field for simplicity
                from_user: req.user.id,
                to_user: req.user.id,
                requestedTotal: totalRaw,
                deliveredTotal: outputQuantity,
                lossPercent,
            });
        }
        // If output is above expected max (finite), optionally alert HIGH_YIELD
        if (Number.isFinite(expectedMax) && outputQuantity > expectedMax) {
            const gainPercent = ((outputQuantity - expectedMax) / expectedMax) * 100;
            await Alert.create({
                type: 'HIGH_YIELD',
                requestId: product._id,
                from_user: req.user.id,
                to_user: req.user.id,
                requestedTotal: totalRaw,
                deliveredTotal: outputQuantity,
                lossPercent: gainPercent,
            });
        }

        // Verification: if productName has never been approved for THIS USER, create a verification request
        const approved = await VerificationRequest.findOne({ productName, status: 'approved', user: req.user.id });
        if (!approved) {
            await VerificationRequest.create({ user: req.user.id, productName, productId: product._id });
            product.verificationRequested = true;
            await product.save();
        }

        res.json({ product, expected: { min: expectedMin, max: expectedMax, totalRaw } });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/products
// @desc    List manufactured products for current user
router.get('/products', auth, async (req, res) => {
    try {
        const products = await ManufacturedProduct.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.json(products);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/products/:id
// @desc    Get a single manufactured product by ID with populated inputs
// @access  Private (authority)
router.get('/products/:id', auth, async (req, res) => {
    try {
        const product = await ManufacturedProduct.findById(req.params.id)
            .populate({
                path: 'inputs.harvest',
                model: 'Harvest',
                populate: {
                    path: 'user',
                    model: 'User',
                    select: 'fullName'
                }
            });

        if (!product) {
            return res.status(404).json({ msg: 'Product not found' });
        }

        res.json(product);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
// @route   POST api/data/batches
// @desc    Log a new product batch (harvest)
// @access  Private
router.post('/batches', auth, async (req, res) => {
  const {
    speciesName,
    regionOfOrigin,
    harvestDate,
    totalQuantity,
    unitOfMeasure,
    qualityNotes,
  } = req.body;

  try {
    const newBatch = new ProductBatch({
      producerId: req.user.id,
      speciesName,
      regionOfOrigin,
      harvestDate,
      totalQuantity,
      unitOfMeasure,
      qualityNotes,
    });

    const batch = await newBatch.save();
    res.json(batch);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/data/batches
// @desc    Get all product batches for the current user
// @access  Private
router.get('/batches', auth, async (req, res) => {
  try {
    const batches = await ProductBatch.find({ producerId: req.user.id }).sort({ createdAt: -1 });
    res.json(batches);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/data/harvests
// @desc    Get all harvests for a user
// @access  Private
router.get('/harvests', auth, async (req, res) => {
  try {
    const harvests = await Harvest.find({ user: req.user.id }).sort({ harvestDate: -1 });
    res.json(harvests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/data/harvests
// @desc    Add a new harvest
// @access  Private
router.post('/harvests', auth, async (req, res) => {
  const { name, quantity, harvestDate } = req.body;

  try {
    const newHarvest = new Harvest({
      user: req.user.id,
      name,
      quantity,
      harvestDate,
    });

    const harvest = await newHarvest.save();
    res.json(harvest);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/data/users
// @desc    Get users by role
// @access  Private
router.get('/users', auth, async (req, res) => {
  try {
    const { role } = req.query;
    if (!role) {
      return res.status(400).json({ msg: 'Role is required' });
    }
    const users = await User.find({ role }).select('fullName dealerVerified');
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/data/transfer-requests
// @desc    Get all transfer requests for a user
// @access  Private
router.get('/transfer-requests', auth, async (req, res) => {
  try {
    const requests = await TransferRequest.find({ from_user: req.user.id })
      .populate('to_user', 'fullName')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/data/incoming-requests
// @desc    Get all incoming transfer requests for a merchant
// @access  Private
router.get('/incoming-requests', auth, async (req, res) => {
    try {
      const requests = await TransferRequest.find({ to_user: req.user.id })
        .populate('from_user', 'fullName dealerVerified')
        .sort({ createdAt: -1 });
      res.json(requests);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
});

// @route   POST api/data/transfer-requests
// @desc    Create a new transfer request
// @access  Private
router.post('/transfer-requests', auth, async (req, res) => {
  const { to_user, items } = req.body;

  try {
    // Validate and reserve inventory per item
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ msg: 'Items are required' });
    }

    // Aggregate requested quantities per harvest
    const perHarvest = new Map();
    for (const it of items) {
      const key = String(it.harvest);
      if (!perHarvest.has(key)) perHarvest.set(key, 0);
      perHarvest.set(key, perHarvest.get(key) + Number(it.quantity || 0));
    }

    // Fetch all harvests involved and validate ownership + availability
    const harvestIds = Array.from(perHarvest.keys());
    const harvestDocs = await Harvest.find({ _id: { $in: harvestIds }, user: req.user.id });
    const harvestMap = new Map(harvestDocs.map(h => [h._id.toString(), h]));

    for (const [hid, reqQty] of perHarvest.entries()) {
      const h = harvestMap.get(hid);
      if (!h) return res.status(400).json({ msg: `Harvest not found or not owned: ${hid}` });
      if (reqQty <= 0) return res.status(400).json({ msg: 'Invalid item quantity' });
      const reserved = h.reservedQuantity || 0;
      const available = h.quantity - reserved;
      if (available < reqQty) {
        return res.status(400).json({ msg: `Insufficient inventory for ${h.name}. Available: ${available}, requested: ${reqQty}` });
      }
    }

    // Reserve quantities per harvest
    await Promise.all(Array.from(perHarvest.entries()).map(([hid, qty]) => (
      Harvest.updateOne(
        { _id: hid, user: req.user.id },
        { $inc: { reservedQuantity: qty } }
      )
    )));

    // Create request
    const newRequest = new TransferRequest({
      from_user: req.user.id,
      to_user,
      items,
    });

    const request = await newRequest.save();
    const populatedRequest = await TransferRequest.findById(request._id).populate('to_user', 'fullName');
    res.json(populatedRequest);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/data/transfer-requests/:id/status
// @desc    Update the status of a transfer request
// @access  Private
router.put('/transfer-requests/:id/status', auth, async (req, res) => {
    const { status } = req.body;
    const { id } = req.params;

    // Basic validation
    if (!['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ msg: 'Invalid status update.' });
    }

    try {
        const request = await TransferRequest.findById(id);

        if (!request) {
            return res.status(404).json({ msg: 'Request not found.' });
        }

        // Ensure the user is the recipient of the request
        if (request.to_user.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized.' });
        }

        const prevStatus = request.status;
        request.status = status;
        await request.save();

        // If rejected from pending/accepted, release reservations
        if (status === 'rejected' && (prevStatus === 'pending' || prevStatus === 'accepted')) {
            const ops = request.items.map(it => ({
                updateOne: {
                    filter: { _id: it.harvest },
                    update: { $inc: { reservedQuantity: -it.quantity } }
                }
            }));
            if (ops.length) {
                await Harvest.bulkWrite(ops);
            }
        }

        const populatedRequest = await TransferRequest.findById(id)
            .populate('from_user', 'fullName');

        res.json(populatedRequest);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/transfer-requests/:id/assign-transporter
// @desc    Assign a transporter to a transfer request
// @access  Private
router.put('/transfer-requests/:id/assign-transporter', auth, async (req, res) => {
    const { transporterId } = req.body;
    const { id } = req.params;

    try {
        const request = await TransferRequest.findById(id);

        if (!request) {
            return res.status(404).json({ msg: 'Request not found.' });
        }

        // Ensure the user is the sender of the request
        if (request.from_user.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized.' });
        }

        // Ensure the request has been accepted
        if (request.status !== 'accepted') {
            return res.status(400).json({ msg: 'Request must be accepted before assigning a transporter.' });
        }

        request.transporter_user = transporterId;
        request.status = 'in-transit';
        await request.save();

        const populatedRequest = await TransferRequest.findById(id)
            .populate('to_user', 'fullName')
            .populate('transporter_user', 'fullName');

        res.json(populatedRequest);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/units
// @desc    Get all units for a user
// @access  Private
router.get('/units', auth, async (req, res) => {
    try {
        const units = await Unit.find({ owner_id: req.user.id, status: 'Available' });
        res.json(units);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST api/data/transfers
// @desc    Create a new transfer request
router.post('/transfers', auth, async (req, res) => {
    const { to, units, notes } = req.body;
    try {
        const newTransfer = new TransferRequest({
            from_user: req.user.id,
            to_user: to,
            units,
            notes
        });
        
        const transfer = await newTransfer.save();

        // Set status of transferred units to 'In-Transfer'
        await Unit.updateMany(
            { _id: { $in: units } },
            { $set: { status: 'In-Transfer' } }
        );

        res.json(transfer);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/transfers/incoming
// @desc    Get incoming transfer requests
router.get('/transfers/incoming', auth, async (req, res) => {
    try {
        const incoming = await TransferRequest.find({ to_user_id: req.user.id })
            .populate('from_user', 'fullName')
            .populate('units');
        res.json(incoming);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/transfers/outgoing
// @desc    Get outgoing transfer requests
router.get('/transfers/outgoing', auth, async (req, res) => {
    try {
        const outgoing = await TransferRequest.find({ from_user_id: req.user.id })
            .populate('to_user', 'fullName')
            .populate('units');
        res.json(outgoing);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/transfers/:id
// @desc    Accept or reject a transfer request
router.put('/transfers/:id', auth, async (req, res) => {
    const { status } = req.body; // 'confirmed' or 'rejected'
    try {
        let transfer = await TransferRequest.findById(req.params.id);
        if (!transfer) return res.status(404).json({ msg: 'Transfer not found' });

        // Make sure user is the recipient
        if (transfer.to_user_id.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized' });
        }

        transfer.status = status;
        await transfer.save();
        
        // If confirmed, update unit owners
        if (status === 'confirmed') {
            await Unit.updateMany(
                { _id: { $in: transfer.units } },
                { $set: { owner_id: transfer.to_user_id, status: 'Available' } }
            );
        }

        const updatedTransfer = await TransferRequest.findById(req.params.id)
            .populate('from_user', 'fullName')
            .populate('units');

        res.json(updatedTransfer);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/transfers/history
// @desc    Get user's transaction history
router.get('/transfers/history', auth, async (req, res) => {
    try {
        const history = await TransferRequest.find({
            $or: [{ from_user_id: req.user.id }, { to_user_id: req.user.id }],
            status: { $in: ['confirmed', 'rejected'] }
        })
        .populate('from_user', 'fullName')
        .populate('to_user', 'fullName')
        .populate('units')
        .sort({ createdAt: -1 });
        res.json(history);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/recent-activity
// @desc    Get recent activity for the profile page
router.get('/recent-activity', auth, async (req, res) => {
    try {
        const recentActivity = await TransferRequest.find({
            $or: [{ from_user_id: req.user.id }, { to_user_id: req.user.id }],
        })
        .populate('from_user', 'fullName')
        .populate('to_user', 'fullName')
        .sort({ createdAt: -1 })
        .limit(5);
        res.json(recentActivity);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/assigned-deliveries
// @desc    Get all assigned deliveries for a transporter
// @access  Private
router.get('/assigned-deliveries', auth, async (req, res) => {
    try {
      const deliveries = await TransferRequest.find({ transporter_user: req.user.id })
        .populate('from_user', 'fullName location dealerVerified')
        .populate('to_user', 'fullName location dealerVerified')
        .sort({ createdAt: -1 });
      res.json(deliveries);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/transfer-requests/:id/deliver
// @desc    Transporter records delivered quantities (partial or full)
// @access  Private
router.put('/transfer-requests/:id/deliver', auth, async (req, res) => {
    const { id } = req.params;
    const { items, mode } = req.body; // items: [{ harvest, quantity }] for incremental OR [{ harvest, delivered }] for absolute

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ msg: 'Items with delivered quantities are required.' });
    }

    try {
        const request = await TransferRequest.findById(id);
        if (!request) return res.status(404).json({ msg: 'Request not found.' });

        // Ensure the user is the assigned transporter
        if (!request.transporter_user || request.transporter_user.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized.' });
        }

        if (request.status !== 'in-transit') {
            return res.status(400).json({ msg: 'Request must be in-transit to record delivery.' });
        }

        const isSetMode = mode === 'set';
        const map = new Map(items.map(i => [String(i.harvest), i]));

        // Update deliveredQuantity per item with chosen mode
        request.items = request.items.map(it => {
            const entry = map.get(String(it.harvest));
            if (!entry) return it;
            if (isSetMode) {
                const desired = Number(entry.delivered ?? 0);
                const target = Math.max(0, Math.min(it.quantity, desired));
                return { ...it.toObject(), deliveredQuantity: target };
            } else {
                const addQty = Number(entry.quantity ?? 0);
                const target = Math.max(0, Math.min(it.quantity, (it.deliveredQuantity || 0) + addQty));
                return { ...it.toObject(), deliveredQuantity: target };
            }
        });

        await request.save();
        res.json(request);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/transfer-requests/:id/complete
// @desc    Mark a transfer as completed (merchant confirms receipt)
// @access  Private
router.put('/transfer-requests/:id/complete', auth, async (req, res) => {
    const { id } = req.params;

    try {
        const request = await TransferRequest.findById(id);

        if (!request) {
            return res.status(404).json({ msg: 'Request not found.' });
        }

        // Ensure the user is the recipient of the request
        if (request.to_user.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized.' });
        }

        // Ensure the request is in-transit
        if (request.status !== 'in-transit') {
            return res.status(400).json({ msg: 'Request must be in-transit to be completed.' });
        }

        // 1) Deduct delivered quantities from farmer's harvests and release ALL reservations for this request
        const ops = request.items.map(it => {
            const delivered = Math.max(0, Math.min(it.quantity, it.deliveredQuantity || 0));
            return ({
                updateOne: {
                    filter: { _id: it.harvest, user: request.from_user },
                    update: { $inc: { quantity: -delivered, reservedQuantity: -it.quantity } }
                }
            });
        });
        if (ops.length) {
            await Harvest.bulkWrite(ops);
        }

        // 2) Remove any fully consumed harvests
        const harvestIds = request.items.map(it => it.harvest);
        await Harvest.deleteMany({ _id: { $in: harvestIds }, user: request.from_user, quantity: { $lte: 0 } });

        // 3) Credit delivered quantities to merchant's inventory (grouped by name)
        const deliveredByName = new Map();
        for (const it of request.items) {
            const delivered = Math.max(0, Math.min(it.quantity, it.deliveredQuantity || 0));
            if (delivered > 0) {
                const key = it.name;
                deliveredByName.set(key, (deliveredByName.get(key) || 0) + delivered);
            }
        }
        for (const [name, qty] of deliveredByName.entries()) {
            // Try to find an existing harvest doc for the merchant with same name; if not found, create
            const existing = await Harvest.findOne({ user: request.to_user, name });
            if (existing) {
                existing.quantity += qty;
                await existing.save();
            } else {
                await Harvest.create({
                    user: request.to_user,
                    name,
                    quantity: qty,
                    reservedQuantity: 0,
                    harvestDate: new Date(),
                });
            }
        }

        // 4) Mark request completed and generate blockchain-style ID and QR metadata (per item)
        request.status = 'completed';
        request.completedAt = Date.now();
        await buildBlockchainEntriesForRequest(request);

        // 5) Create alert if loss exceeds 3%
        const requestedTotal = request.items.reduce((sum, it) => sum + (it.quantity || 0), 0);
        const deliveredTotal = request.items.reduce((sum, it) => sum + (Math.max(0, Math.min(it.quantity, it.deliveredQuantity || 0))), 0);
        if (requestedTotal > 0) {
            const lossPercent = requestedTotal === 0 ? 0 : ((requestedTotal - deliveredTotal) / requestedTotal) * 100;
            if (lossPercent > 3) {
                await Alert.create({
                    type: 'EXCESSIVE_LOSS',
                    requestId: request._id,
                    from_user: request.from_user,
                    to_user: request.to_user,
                    transporter_user: request.transporter_user,
                    requestedTotal,
                    deliveredTotal,
                    lossPercent,
                });
            }
        }

        res.json(request);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/alerts
// @desc    List alerts (authorities can see all; others see alerts involving them)
// @access  Private
router.get('/alerts', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        const filter = me && me.role === 'authority'
            ? {}
            : { $or: [{ from_user: req.user.id }, { to_user: req.user.id }, { transporter_user: req.user.id }] };
        const alerts = await Alert.find(filter)
            .populate('from_user', 'fullName')
            .populate('to_user', 'fullName')
            .populate('transporter_user', 'fullName')
            .populate('requestId')
            .sort({ createdAt: -1 });
        res.json(alerts);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/data/alerts/:id/resolve
// @desc    Resolve an alert (authority only)
// @access  Private
router.put('/alerts/:id/resolve', auth, async (req, res) => {
    try {
        const me = await User.findById(req.user.id).select('role');
        if (!me || me.role !== 'authority') return res.status(401).json({ msg: 'User not authorized.' });

        const alert = await Alert.findById(req.params.id);
        if (!alert) return res.status(404).json({ msg: 'Alert not found.' });
        alert.resolved = true;
        alert.resolvedAt = new Date();
        await alert.save();
        res.json(alert);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/completed-transfers
// @desc    Get all completed transfers for a user (farmer, merchant, or transporter)
// @access  Private
router.get('/completed-transfers', auth, async (req, res) => {
    try {
        const transfers = await TransferRequest.find({
            status: 'completed',
            $or: [
                { from_user: req.user.id },
                { to_user: req.user.id },
                { transporter_user: req.user.id }
            ]
        })
        .populate('from_user', 'fullName location dealerVerified')
        .populate('to_user', 'fullName location dealerVerified')
        .populate('transporter_user', 'fullName')
        .sort({ completedAt: -1 });

        res.json(transfers);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/transactions/search
// @desc    Search for a transaction by blockchainId or qrId (Global Search)
// @access  Private (all roles)
router.get('/transactions/search', auth, async (req, res) => {
    const { query } = req.query;
    if (!query) {
        return res.status(400).json({ msg: 'Search query is required.' });
    }

    try {
        // Search for a transfer request where the query matches either a blockchainId or qrId
        const transferRequest = await TransferRequest.findOne({
            $or: [
                { 'blockchainEntries.blockchainId': query },
                { 'blockchainEntries.qrId': query },
            ]
        })
        .populate('from_user', 'fullName role')
        .populate('to_user', 'fullName role')
        .populate('transporter_user', 'fullName role');

        if (!transferRequest) {
            return res.status(404).json({ msg: 'Transaction not found.' });
        }

        res.json(transferRequest);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET api/data/transactions/history/:blockchainId
// @desc    Get the full transaction history for a given blockchainId (for flowchart)
// @access  Private (all roles)
router.get('/transactions/history/:blockchainId', auth, async (req, res) => {
    const { blockchainId } = req.params;
    if (!blockchainId) {
        return res.status(400).json({ msg: 'Blockchain ID is required.' });
    }

    try {
        const history = [];
        let currentId = blockchainId;

        // Limit to 20 steps to prevent infinite loops in case of data issues
        for (let i = 0; i < 20 && currentId; i++) {
            const transferRequest = await TransferRequest.findOne({
                'blockchainEntries.blockchainId': currentId
            })
            .populate('from_user', 'fullName role')
            .populate('to_user', 'fullName role')
            .populate('transporter_user', 'fullName role');

            if (!transferRequest) break;

            const entry = transferRequest.blockchainEntries.find(e => e.blockchainId === currentId);
            if (!entry) break;
            
            history.push({
                from: transferRequest.from_user,
                to: transferRequest.to_user,
                transporter: transferRequest.transporter_user,
                completedAt: transferRequest.completedAt,
                itemName: entry.name,
                blockchainId: entry.blockchainId,
            });

            currentId = entry.prevBlockchainId;
        }
        
        // Return history in chronological order (oldest first)
        res.json(history.reverse());

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
