'use strict';

const express = require('express');
const router = express.Router();
const fabricService = require('../fabric');

// Calculate route
router.post('/calculate', async (req, res, next) => {
    try {
        const { vehicleId, startRow, startCol, destRow, destCol, isPriority } = req.body;
        
        if (!vehicleId || startRow === undefined || startCol === undefined ||
            destRow === undefined || destCol === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const route = await fabricService.evaluateTransaction(
            'CalculateRoute',
            vehicleId,
            startRow.toString(),
            startCol.toString(),
            destRow.toString(),
            destCol.toString(),
            (isPriority || false).toString()
        );

        res.json(route);
    } catch (error) {
        next(error);
    }
});

// Reserve route
router.post('/reserve', async (req, res, next) => {
    try {
        const { vehicleId, route, reservationType } = req.body;
        
        if (!vehicleId || !route || !reservationType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const result = await fabricService.submitTransaction(
            'ReserveRoute',
            vehicleId,
            JSON.stringify(route),
            reservationType
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        io.to('routing').emit('routeReserved', result);

        res.json(result);
    } catch (error) {
        next(error);
    }
});

// Recalculate route
router.post('/recalculate', async (req, res, next) => {
    try {
        const { vehicleId, blockedSegmentId } = req.body;
        
        if (!vehicleId || !blockedSegmentId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const result = await fabricService.submitTransaction(
            'RecalculateRoute',
            vehicleId,
            blockedSegmentId
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        io.to('routing').emit('routeRecalculated', result);

        res.json(result);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
