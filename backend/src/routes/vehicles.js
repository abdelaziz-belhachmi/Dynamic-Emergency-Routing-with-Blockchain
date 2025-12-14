'use strict';

const express = require('express');
const router = express.Router();
const fabricService = require('../fabric');

// Get all vehicles
router.get('/', async (req, res, next) => {
    try {
        const vehicles = await fabricService.evaluateTransaction('GetAllVehicles');
        res.json(vehicles);
    } catch (error) {
        next(error);
    }
});

// Register a new vehicle
router.post('/register', async (req, res, next) => {
    try {
        const { vehicleId, type, positionRow, positionCol } = req.body;
        
        if (!vehicleId || !type || positionRow === undefined || positionCol === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const vehicle = await fabricService.submitTransaction(
            'RegisterVehicle',
            vehicleId,
            type,
            positionRow.toString(),
            positionCol.toString()
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        io.to('vehicles').emit('vehicleRegistered', vehicle);

        res.status(201).json(vehicle);
    } catch (error) {
        next(error);
    }
});

// Get vehicle by ID
router.get('/:id', async (req, res, next) => {
    try {
        const vehicles = await fabricService.evaluateTransaction('GetAllVehicles');
        const vehicle = vehicles.find(v => v.id === req.params.id);
        
        if (!vehicle) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }

        res.json(vehicle);
    } catch (error) {
        next(error);
    }
});

// Update vehicle position
router.put('/:id/position', async (req, res, next) => {
    try {
        const { row, col } = req.body;
        
        if (row === undefined || col === undefined) {
            return res.status(400).json({ error: 'Missing row or col' });
        }

        const vehicle = await fabricService.submitTransaction(
            'UpdateVehiclePosition',
            req.params.id,
            row.toString(),
            col.toString()
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        io.to('vehicles').emit('positionUpdated', vehicle);

        res.json(vehicle);
    } catch (error) {
        next(error);
    }
});

// Get vehicle history
router.get('/:id/history', async (req, res, next) => {
    try {
        const history = await fabricService.evaluateTransaction('GetVehicleHistory', req.params.id);
        res.json(history);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
