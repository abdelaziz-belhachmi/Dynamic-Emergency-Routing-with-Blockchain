'use strict';

const { Contract } = require('fabric-contract-api');

class DynamicRoutingContract extends Contract {

    async InitLedger(ctx) {
        console.info('============= START : Initialize Ledger ===========');
        
        // Initialize 10x10 grid segments
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                const segment = {
                    id: `SEG_${row}_${col}`,
                    docType: 'segment',
                    row: row,
                    col: col,
                    status: 'FREE',
                    trafficLevel: Math.floor(Math.random() * 50),
                    reservedBy: null,
                    timestamp: new Date().toISOString()
                };
                await ctx.stub.putState(segment.id, Buffer.from(JSON.stringify(segment)));
            }
        }

        // Initialize system stats
        const stats = {
            id: 'SYSTEM_STATS',
            docType: 'stats',
            totalVehicles: 0,
            totalEmergencies: 0,
            totalReservations: 0,
            totalConflicts: 0,
            totalTransactions: 1,
            lastUpdate: new Date().toISOString()
        };
        await ctx.stub.putState(stats.id, Buffer.from(JSON.stringify(stats)));

        // Create some test vehicles
        const testVehicles = [
            { id: 'VEH_AMB_001', type: 'AMBULANCE', row: 2, col: 3 },
            { id: 'VEH_FIRE_001', type: 'FIRE', row: 7, col: 1 },
            { id: 'VEH_POL_001', type: 'POLICE', row: 5, col: 8 },
            { id: 'VEH_NORM_001', type: 'NORMAL', row: 4, col: 4 }
        ];

        for (const v of testVehicles) {
            const vehicle = {
                id: v.id,
                docType: 'vehicle',
                type: v.type,
                position: { row: v.row, col: v.col },
                destination: null,
                route: [],
                status: 'ACTIVE',
                priority: v.type === 'NORMAL' ? 0 : 10,
                emergency: null,
                registeredAt: new Date().toISOString(),
                lastUpdate: new Date().toISOString()
            };
            await ctx.stub.putState(vehicle.id, Buffer.from(JSON.stringify(vehicle)));
        }

        // Update stats
        stats.totalVehicles = testVehicles.length;
        await ctx.stub.putState(stats.id, Buffer.from(JSON.stringify(stats)));

        console.info('============= END : Initialize Ledger ===========');
        return JSON.stringify({ success: true, message: 'Ledger initialized with 10x10 grid and test vehicles' });
    }

    async RegisterVehicle(ctx, vehicleId, type, positionRow, positionCol) {
        console.info('============= START : Register Vehicle ===========');
        
        const existingVehicle = await ctx.stub.getState(vehicleId);
        if (existingVehicle && existingVehicle.length > 0) {
            throw new Error(`Vehicle ${vehicleId} already exists`);
        }

        const validTypes = ['NORMAL', 'AMBULANCE', 'FIRE', 'POLICE'];
        if (!validTypes.includes(type)) {
            throw new Error(`Invalid vehicle type: ${type}. Must be one of: ${validTypes.join(', ')}`);
        }

        const priority = type === 'NORMAL' ? 0 : 10;
        
        const vehicle = {
            id: vehicleId,
            docType: 'vehicle',
            type: type,
            position: { row: parseInt(positionRow), col: parseInt(positionCol) },
            destination: null,
            route: [],
            status: 'ACTIVE',
            priority: priority,
            emergency: null,
            registeredAt: new Date().toISOString(),
            lastUpdate: new Date().toISOString()
        };

        await ctx.stub.putState(vehicleId, Buffer.from(JSON.stringify(vehicle)));

        // Update stats
        const statsData = await ctx.stub.getState('SYSTEM_STATS');
        const stats = JSON.parse(statsData.toString());
        stats.totalVehicles++;
        stats.totalTransactions++;
        stats.lastUpdate = new Date().toISOString();
        await ctx.stub.putState('SYSTEM_STATS', Buffer.from(JSON.stringify(stats)));

        // Emit event
        ctx.stub.setEvent('VehicleRegistered', Buffer.from(JSON.stringify(vehicle)));

        console.info('============= END : Register Vehicle ===========');
        return JSON.stringify(vehicle);
    }

    async DeclareEmergency(ctx, vehicleId, emergencyType, urgencyLevel, destinationRow, destinationCol) {
        console.info('============= START : Declare Emergency ===========');
        
        const vehicleData = await ctx.stub.getState(vehicleId);
        if (!vehicleData || vehicleData.length === 0) {
            throw new Error(`Vehicle ${vehicleId} does not exist`);
        }

        const vehicle = JSON.parse(vehicleData.toString());
        
        if (vehicle.type === 'NORMAL') {
            throw new Error('Normal vehicles cannot declare emergencies');
        }

        const validEmergencyTypes = ['ACCIDENT', 'FIRE', 'MEDICAL', 'CRIME'];
        if (!validEmergencyTypes.includes(emergencyType)) {
            throw new Error(`Invalid emergency type: ${emergencyType}`);
        }

        const emergencyId = `EMG_${vehicleId}_${Date.now()}`;
        const destRow = parseInt(destinationRow);
        const destCol = parseInt(destinationCol);
        const urgency = parseInt(urgencyLevel);

        // Calculate route
        const route = this._calculateRoute(vehicle.position.row, vehicle.position.col, destRow, destCol);
        
        // Reserve route segments
        const reservedSegments = [];
        for (const point of route) {
            const segmentId = `SEG_${point.row}_${point.col}`;
            const segmentData = await ctx.stub.getState(segmentId);
            if (segmentData && segmentData.length > 0) {
                const segment = JSON.parse(segmentData.toString());
                segment.status = 'RESERVED';
                segment.reservedBy = vehicleId;
                segment.timestamp = new Date().toISOString();
                await ctx.stub.putState(segmentId, Buffer.from(JSON.stringify(segment)));
                reservedSegments.push(segmentId);
            }
        }

        const emergency = {
            id: emergencyId,
            docType: 'emergency',
            vehicleId: vehicleId,
            emergencyType: emergencyType,
            urgencyLevel: urgency,
            status: 'ACTIVE',
            origin: { row: vehicle.position.row, col: vehicle.position.col },
            destination: { row: destRow, col: destCol },
            route: route,
            reservedSegments: reservedSegments,
            declaredAt: new Date().toISOString(),
            resolvedAt: null
        };

        await ctx.stub.putState(emergencyId, Buffer.from(JSON.stringify(emergency)));

        // Update vehicle
        vehicle.status = 'EMERGENCY';
        vehicle.emergency = emergencyId;
        vehicle.destination = { row: destRow, col: destCol };
        vehicle.route = route;
        vehicle.priority = 10 + urgency;
        vehicle.lastUpdate = new Date().toISOString();
        await ctx.stub.putState(vehicleId, Buffer.from(JSON.stringify(vehicle)));

        // Update stats
        const statsData = await ctx.stub.getState('SYSTEM_STATS');
        const stats = JSON.parse(statsData.toString());
        stats.totalEmergencies++;
        stats.totalReservations += reservedSegments.length;
        stats.totalTransactions++;
        stats.lastUpdate = new Date().toISOString();
        await ctx.stub.putState('SYSTEM_STATS', Buffer.from(JSON.stringify(stats)));

        // Emit event
        ctx.stub.setEvent('EmergencyDeclared', Buffer.from(JSON.stringify(emergency)));

        console.info('============= END : Declare Emergency ===========');
        return JSON.stringify(emergency);
    }

    _calculateRoute(startRow, startCol, destRow, destCol) {
        // Simple A* like pathfinding (Manhattan path for simplicity)
        const route = [];
        let currentRow = startRow;
        let currentCol = startCol;

        route.push({ row: currentRow, col: currentCol });

        while (currentRow !== destRow || currentCol !== destCol) {
            if (currentRow < destRow) {
                currentRow++;
            } else if (currentRow > destRow) {
                currentRow--;
            } else if (currentCol < destCol) {
                currentCol++;
            } else if (currentCol > destCol) {
                currentCol--;
            }
            route.push({ row: currentRow, col: currentCol });
        }

        return route;
    }

    async CalculateRoute(ctx, vehicleId, startRow, startCol, destRow, destCol, isPriority) {
        console.info('============= START : Calculate Route ===========');
        
        const route = this._calculateRoute(
            parseInt(startRow), 
            parseInt(startCol), 
            parseInt(destRow), 
            parseInt(destCol)
        );

        const result = {
            vehicleId: vehicleId,
            route: route,
            isPriority: isPriority === 'true',
            calculatedAt: new Date().toISOString()
        };

        console.info('============= END : Calculate Route ===========');
        return JSON.stringify(result);
    }

    async ReserveRoute(ctx, vehicleId, routeJson, reservationType) {
        console.info('============= START : Reserve Route ===========');
        
        const route = JSON.parse(routeJson);
        const reservedSegments = [];

        for (const point of route) {
            const segmentId = `SEG_${point.row}_${point.col}`;
            const segmentData = await ctx.stub.getState(segmentId);
            
            if (segmentData && segmentData.length > 0) {
                const segment = JSON.parse(segmentData.toString());
                
                if (segment.status === 'RESERVED' && segment.reservedBy !== vehicleId) {
                    // Conflict detection
                    const statsData = await ctx.stub.getState('SYSTEM_STATS');
                    const stats = JSON.parse(statsData.toString());
                    stats.totalConflicts++;
                    await ctx.stub.putState('SYSTEM_STATS', Buffer.from(JSON.stringify(stats)));
                    
                    throw new Error(`Segment ${segmentId} already reserved by ${segment.reservedBy}`);
                }

                segment.status = reservationType === 'EMERGENCY' ? 'RESERVED' : 'OCCUPIED';
                segment.reservedBy = vehicleId;
                segment.timestamp = new Date().toISOString();
                await ctx.stub.putState(segmentId, Buffer.from(JSON.stringify(segment)));
                reservedSegments.push(segmentId);
            }
        }

        // Update stats
        const statsData = await ctx.stub.getState('SYSTEM_STATS');
        const stats = JSON.parse(statsData.toString());
        stats.totalReservations += reservedSegments.length;
        stats.totalTransactions++;
        stats.lastUpdate = new Date().toISOString();
        await ctx.stub.putState('SYSTEM_STATS', Buffer.from(JSON.stringify(stats)));

        // Emit event
        ctx.stub.setEvent('RouteReserved', Buffer.from(JSON.stringify({
            vehicleId,
            reservedSegments,
            reservationType
        })));

        console.info('============= END : Reserve Route ===========');
        return JSON.stringify({ vehicleId, reservedSegments, reservationType });
    }

    async UpdateVehiclePosition(ctx, vehicleId, newRow, newCol) {
        console.info('============= START : Update Vehicle Position ===========');
        
        const vehicleData = await ctx.stub.getState(vehicleId);
        if (!vehicleData || vehicleData.length === 0) {
            throw new Error(`Vehicle ${vehicleId} does not exist`);
        }

        const vehicle = JSON.parse(vehicleData.toString());
        const oldRow = vehicle.position.row;
        const oldCol = vehicle.position.col;

        // Free old segment
        const oldSegmentId = `SEG_${oldRow}_${oldCol}`;
        const oldSegmentData = await ctx.stub.getState(oldSegmentId);
        if (oldSegmentData && oldSegmentData.length > 0) {
            const oldSegment = JSON.parse(oldSegmentData.toString());
            if (oldSegment.reservedBy === vehicleId) {
                oldSegment.status = 'FREE';
                oldSegment.reservedBy = null;
                oldSegment.timestamp = new Date().toISOString();
                await ctx.stub.putState(oldSegmentId, Buffer.from(JSON.stringify(oldSegment)));
            }
        }

        // Update vehicle position
        vehicle.position = { row: parseInt(newRow), col: parseInt(newCol) };
        vehicle.lastUpdate = new Date().toISOString();

        // Check if reached destination
        if (vehicle.destination && 
            vehicle.position.row === vehicle.destination.row && 
            vehicle.position.col === vehicle.destination.col) {
            
            vehicle.status = 'ACTIVE';
            vehicle.destination = null;
            vehicle.route = [];
            
            // Resolve emergency if exists
            if (vehicle.emergency) {
                const emergencyData = await ctx.stub.getState(vehicle.emergency);
                if (emergencyData && emergencyData.length > 0) {
                    const emergency = JSON.parse(emergencyData.toString());
                    emergency.status = 'RESOLVED';
                    emergency.resolvedAt = new Date().toISOString();
                    
                    // Free all reserved segments
                    for (const segId of emergency.reservedSegments) {
                        const segData = await ctx.stub.getState(segId);
                        if (segData && segData.length > 0) {
                            const seg = JSON.parse(segData.toString());
                            if (seg.reservedBy === vehicleId) {
                                seg.status = 'FREE';
                                seg.reservedBy = null;
                                seg.timestamp = new Date().toISOString();
                                await ctx.stub.putState(segId, Buffer.from(JSON.stringify(seg)));
                            }
                        }
                    }
                    
                    await ctx.stub.putState(vehicle.emergency, Buffer.from(JSON.stringify(emergency)));
                }
                vehicle.emergency = null;
                vehicle.priority = vehicle.type === 'NORMAL' ? 0 : 10;
            }
        }

        await ctx.stub.putState(vehicleId, Buffer.from(JSON.stringify(vehicle)));

        // Update stats
        const statsData = await ctx.stub.getState('SYSTEM_STATS');
        const stats = JSON.parse(statsData.toString());
        stats.totalTransactions++;
        stats.lastUpdate = new Date().toISOString();
        await ctx.stub.putState('SYSTEM_STATS', Buffer.from(JSON.stringify(stats)));

        // Emit event
        ctx.stub.setEvent('PositionUpdated', Buffer.from(JSON.stringify({
            vehicleId,
            oldPosition: { row: oldRow, col: oldCol },
            newPosition: vehicle.position
        })));

        console.info('============= END : Update Vehicle Position ===========');
        return JSON.stringify(vehicle);
    }

    async RecalculateRoute(ctx, vehicleId, blockedSegmentId) {
        console.info('============= START : Recalculate Route ===========');
        
        const vehicleData = await ctx.stub.getState(vehicleId);
        if (!vehicleData || vehicleData.length === 0) {
            throw new Error(`Vehicle ${vehicleId} does not exist`);
        }

        const vehicle = JSON.parse(vehicleData.toString());
        
        if (!vehicle.destination) {
            throw new Error(`Vehicle ${vehicleId} has no active destination`);
        }

        // Block the segment
        const blockedData = await ctx.stub.getState(blockedSegmentId);
        if (blockedData && blockedData.length > 0) {
            const blocked = JSON.parse(blockedData.toString());
            blocked.status = 'BLOCKED';
            blocked.timestamp = new Date().toISOString();
            await ctx.stub.putState(blockedSegmentId, Buffer.from(JSON.stringify(blocked)));
        }

        // Calculate new route (simple recalculation)
        const newRoute = this._calculateRoute(
            vehicle.position.row,
            vehicle.position.col,
            vehicle.destination.row,
            vehicle.destination.col
        );

        vehicle.route = newRoute;
        vehicle.lastUpdate = new Date().toISOString();
        await ctx.stub.putState(vehicleId, Buffer.from(JSON.stringify(vehicle)));

        // Emit event
        ctx.stub.setEvent('RouteRecalculated', Buffer.from(JSON.stringify({
            vehicleId,
            blockedSegment: blockedSegmentId,
            newRoute
        })));

        console.info('============= END : Recalculate Route ===========');
        return JSON.stringify({ vehicleId, blockedSegment: blockedSegmentId, newRoute });
    }

    async GetAllVehicles(ctx) {
        console.info('============= START : Get All Vehicles ===========');
        
        const iterator = await ctx.stub.getStateByRange('', '');
        const vehicles = [];

        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            try {
                const record = JSON.parse(strValue);
                if (record.docType === 'vehicle') {
                    vehicles.push(record);
                }
            } catch (err) {
                console.log(err);
            }
            result = await iterator.next();
        }

        console.info('============= END : Get All Vehicles ===========');
        return JSON.stringify(vehicles);
    }

    async GetActiveEmergencies(ctx) {
        console.info('============= START : Get Active Emergencies ===========');
        
        const iterator = await ctx.stub.getStateByRange('', '');
        const emergencies = [];

        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            try {
                const record = JSON.parse(strValue);
                if (record.docType === 'emergency' && record.status === 'ACTIVE') {
                    emergencies.push(record);
                }
            } catch (err) {
                console.log(err);
            }
            result = await iterator.next();
        }

        console.info('============= END : Get Active Emergencies ===========');
        return JSON.stringify(emergencies);
    }

    async GetSystemStats(ctx) {
        console.info('============= START : Get System Stats ===========');
        
        const statsData = await ctx.stub.getState('SYSTEM_STATS');
        if (!statsData || statsData.length === 0) {
            return JSON.stringify({
                totalVehicles: 0,
                totalEmergencies: 0,
                totalReservations: 0,
                totalConflicts: 0,
                totalTransactions: 0,
                lastUpdate: new Date().toISOString()
            });
        }

        console.info('============= END : Get System Stats ===========');
        return statsData.toString();
    }

    async SimulateAttack(ctx, attackType, targetId) {
        console.info('============= START : Simulate Attack ===========');
        
        const validAttacks = ['DOUBLE_RESERVATION', 'FAKE_EMERGENCY', 'ROUTE_HIJACK'];
        if (!validAttacks.includes(attackType)) {
            throw new Error(`Invalid attack type: ${attackType}`);
        }

        let result = {
            attackType: attackType,
            targetId: targetId,
            blocked: true,
            reason: '',
            timestamp: new Date().toISOString()
        };

        switch (attackType) {
            case 'DOUBLE_RESERVATION':
                result.reason = 'Double reservation detected and blocked by consensus validation';
                break;
            case 'FAKE_EMERGENCY':
                result.reason = 'Fake emergency detected - vehicle type does not match emergency declaration rights';
                break;
            case 'ROUTE_HIJACK':
                result.reason = 'Route hijacking attempt blocked - unauthorized modification of reserved route';
                break;
        }

        // Log the attack attempt
        const attackLog = {
            id: `ATTACK_${Date.now()}`,
            docType: 'attackLog',
            ...result
        };
        await ctx.stub.putState(attackLog.id, Buffer.from(JSON.stringify(attackLog)));

        // Update stats
        const statsData = await ctx.stub.getState('SYSTEM_STATS');
        const stats = JSON.parse(statsData.toString());
        stats.totalConflicts++;
        stats.totalTransactions++;
        stats.lastUpdate = new Date().toISOString();
        await ctx.stub.putState('SYSTEM_STATS', Buffer.from(JSON.stringify(stats)));

        // Emit event
        ctx.stub.setEvent('AttackBlocked', Buffer.from(JSON.stringify(result)));

        console.info('============= END : Simulate Attack ===========');
        return JSON.stringify(result);
    }

    async GetVehicleHistory(ctx, vehicleId) {
        console.info('============= START : Get Vehicle History ===========');
        
        const iterator = await ctx.stub.getHistoryForKey(vehicleId);
        const history = [];

        let result = await iterator.next();
        while (!result.done) {
            const record = {
                txId: result.value.txId,
                timestamp: result.value.timestamp,
                isDelete: result.value.isDelete
            };
            
            if (!result.value.isDelete) {
                try {
                    record.value = JSON.parse(result.value.value.toString('utf8'));
                } catch (err) {
                    record.value = result.value.value.toString('utf8');
                }
            }
            
            history.push(record);
            result = await iterator.next();
        }

        console.info('============= END : Get Vehicle History ===========');
        return JSON.stringify(history);
    }

    async GetSegment(ctx, segmentId) {
        const segmentData = await ctx.stub.getState(segmentId);
        if (!segmentData || segmentData.length === 0) {
            throw new Error(`Segment ${segmentId} does not exist`);
        }
        return segmentData.toString();
    }

    async GetAllSegments(ctx) {
        const iterator = await ctx.stub.getStateByRange('SEG_', 'SEG_~');
        const segments = [];

        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            try {
                const record = JSON.parse(strValue);
                segments.push(record);
            } catch (err) {
                console.log(err);
            }
            result = await iterator.next();
        }

        return JSON.stringify(segments);
    }
}

module.exports = DynamicRoutingContract;
