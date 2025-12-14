'use strict';

const express = require('express');
const router = express.Router();
const fabricService = require('../fabric');

// Get system stats
router.get('/stats', async (req, res, next) => {
    try {
        const stats = await fabricService.evaluateTransaction('GetSystemStats');
        res.json(stats);
    } catch (error) {
        next(error);
    }
});

// Simulate attack
router.post('/attack', async (req, res, next) => {
    try {
        const { attackType, targetId } = req.body;
        
        if (!attackType || !targetId) {
            return res.status(400).json({ error: 'Missing attackType or targetId' });
        }

        const result = await fabricService.submitTransaction(
            'SimulateAttack',
            attackType,
            targetId
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        io.to('blockchain-events').emit('attackBlocked', result);

        res.json(result);
    } catch (error) {
        next(error);
    }
});

// Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        fabricConnected: fabricService.connected,
        mockMode: fabricService.mockMode || false
    });
});

// Get all segments (for map display)
router.get('/segments', async (req, res, next) => {
    try {
        const segments = await fabricService.evaluateTransaction('GetAllSegments');
        res.json(segments);
    } catch (error) {
        // Return empty grid if not available
        const grid = [];
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                grid.push({
                    id: `SEG_${row}_${col}`,
                    row,
                    col,
                    status: 'FREE',
                    trafficLevel: Math.floor(Math.random() * 50)
                });
            }
        }
        res.json(grid);
    }
});

module.exports = router;
