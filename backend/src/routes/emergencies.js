'use strict';

const express = require('express');
const router = express.Router();
const fabricService = require('../fabric');

// Get active emergencies
router.get('/active', async (req, res, next) => {
    try {
        const emergencies = await fabricService.evaluateTransaction('GetActiveEmergencies');
        res.json(emergencies);
    } catch (error) {
        next(error);
    }
});

// Declare an emergency
router.post('/declare', async (req, res, next) => {
    try {
        const { vehicleId, emergencyType, urgencyLevel, destinationRow, destinationCol } = req.body;
        
        if (!vehicleId || !emergencyType || urgencyLevel === undefined || 
            destinationRow === undefined || destinationCol === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const emergency = await fabricService.submitTransaction(
            'DeclareEmergency',
            vehicleId,
            emergencyType,
            urgencyLevel.toString(),
            destinationRow.toString(),
            destinationCol.toString()
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        io.to('emergencies').emit('emergencyDeclared', emergency);

        res.status(201).json(emergency);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
