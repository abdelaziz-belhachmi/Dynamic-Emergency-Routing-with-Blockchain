'use strict';

const express = require('express');
const router = express.Router();
const securityService = require('../services/ollamaSecurity');

/**
 * SOC Security Monitoring Routes
 * LLM-powered security operations center for blockchain threat detection
 */

// Get SOC dashboard status
router.get('/dashboard', async (req, res, next) => {
    try {
        const dashboard = securityService.getSecurityDashboard();
        res.json(dashboard);
    } catch (error) {
        next(error);
    }
});

// Get threat log
router.get('/threats', async (req, res, next) => {
    try {
        const minutes = parseInt(req.query.minutes) || 60;
        const threats = securityService.getThreatLog(minutes);
        res.json({
            count: threats.length,
            timeRange: `${minutes} minutes`,
            threats: threats
        });
    } catch (error) {
        next(error);
    }
});

// Analyze attack with LLM
router.post('/analyze', async (req, res, next) => {
    try {
        const { attackType, targetId, sourceInfo } = req.body;

        if (!attackType || !targetId) {
            return res.status(400).json({ 
                error: 'Missing required fields: attackType, targetId' 
            });
        }

        const analysis = await securityService.analyzeAttack({
            attackType,
            targetId,
            sourceInfo: sourceInfo || {
                ip: req.ip,
                userAgent: req.get('User-Agent')
            },
            timestamp: new Date().toISOString()
        });

        // Emit WebSocket event for real-time dashboard
        const io = req.app.get('io');
        io.to('security-events').emit('threatAnalyzed', analysis);

        if (analysis.blocked) {
            io.to('blockchain-events').emit('attackBlocked', {
                ...analysis,
                reason: analysis.decision.reason
            });
        }

        res.json(analysis);
    } catch (error) {
        next(error);
    }
});

// Quick threat check (for middleware use)
router.post('/check', async (req, res, next) => {
    try {
        const result = await securityService.monitorRequest({
            method: req.body.method || 'POST',
            path: req.body.path || '/',
            body: req.body.data,
            sourceIP: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json(result);
    } catch (error) {
        next(error);
    }
});

// Analyze traffic patterns
router.post('/analyze-traffic', async (req, res, next) => {
    try {
        const trafficData = req.body;
        
        if (!trafficData.totalRequests) {
            return res.status(400).json({ 
                error: 'Missing traffic data' 
            });
        }

        const analysis = await securityService.analyzeTrafficPattern(trafficData);

        const io = req.app.get('io');
        io.to('security-events').emit('trafficAnalyzed', analysis);

        res.json(analysis);
    } catch (error) {
        next(error);
    }
});

// Update security thresholds
router.put('/thresholds', async (req, res, next) => {
    try {
        const updated = securityService.updateThresholds(req.body);
        res.json({ 
            message: 'Thresholds updated',
            thresholds: updated 
        });
    } catch (error) {
        next(error);
    }
});

// Clear blocked sources (admin)
router.delete('/blocked', async (req, res, next) => {
    try {
        const result = securityService.clearBlockedSources();
        res.json({ 
            message: 'Blocked sources cleared',
            ...result 
        });
    } catch (error) {
        next(error);
    }
});

// Check Ollama connection status
router.get('/status', async (req, res, next) => {
    try {
        const connected = await securityService.checkConnection();
        res.json({
            ollamaConnected: connected,
            model: securityService.model,
            mode: connected ? 'LLM_ACTIVE' : 'RULE_BASED_FALLBACK',
            message: connected 
                ? 'Ollama LLM is active and monitoring threats'
                : 'Using rule-based analysis (Ollama not available)'
        });
    } catch (error) {
        next(error);
    }
});

// Test LLM with custom prompt
router.post('/test-llm', async (req, res, next) => {
    try {
        const { prompt } = req.body;
        
        if (!prompt) {
            return res.status(400).json({ error: 'Missing prompt' });
        }

        const result = await securityService.queryLLM(prompt);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
