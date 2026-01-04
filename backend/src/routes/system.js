'use strict';

const express = require('express');
const router = express.Router();
const fabricService = require('../fabric');
const securityService = require('../services/ollamaSecurity');

// Get system stats
router.get('/stats', async (req, res, next) => {
    try {
        const stats = await fabricService.evaluateTransaction('GetSystemStats');
        res.json(stats);
    } catch (error) {
        next(error);
    }
});

// Simulate attack - Enhanced with LLM-based SOC monitoring
router.post('/attack', async (req, res, next) => {
    try {
        const { attackType, targetId } = req.body;
        
        if (!attackType || !targetId) {
            return res.status(400).json({ error: 'Missing attackType or targetId' });
        }

        const io = req.app.get('io');

        // Step 1: LLM-powered threat analysis
        const llmAnalysis = await securityService.analyzeAttack({
            attackType,
            targetId,
            sourceInfo: {
                ip: req.ip,
                userAgent: req.get('User-Agent')
            },
            timestamp: new Date().toISOString()
        });

        // Emit SOC analysis event
        io.to('security-events').emit('threatAnalyzed', llmAnalysis);

        // Step 2: If LLM says block, record on blockchain and block
        if (llmAnalysis.blocked) {
            const result = await fabricService.submitTransaction(
                'SimulateAttack',
                attackType,
                targetId
            );

            // Combine blockchain result with LLM analysis
            const enhancedResult = {
                ...result,
                llmAnalysis: {
                    threatLevel: llmAnalysis.finalThreatLevel,
                    analysis: llmAnalysis.llmAnalysis,
                    decision: llmAnalysis.decision,
                    usedLLM: llmAnalysis.usedLLM,
                    confidence: llmAnalysis.confidence
                }
            };

            io.to('blockchain-events').emit('attackBlocked', enhancedResult);
            
            res.json(enhancedResult);
        } else {
            // LLM determined this is not a real threat
            const result = {
                attackType,
                targetId,
                blocked: false,
                reason: 'LLM analysis determined activity is not malicious',
                llmAnalysis: {
                    threatLevel: llmAnalysis.finalThreatLevel,
                    analysis: llmAnalysis.llmAnalysis,
                    decision: llmAnalysis.decision,
                    usedLLM: llmAnalysis.usedLLM
                }
            };

            io.to('blockchain-events').emit('attackMonitored', result);
            res.json(result);
        }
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
