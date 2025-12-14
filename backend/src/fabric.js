'use strict';

const { Gateway, Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

class FabricService {
    constructor() {
        this.gateway = null;
        this.network = null;
        this.contract = null;
        this.connected = false;
        
        // Persistent mock data
        this.mockData = {
            vehicles: [
                { id: 'VEH_AMB_001', type: 'AMBULANCE', position: { row: 2, col: 3 }, status: 'ACTIVE', priority: 10, registeredAt: new Date().toISOString() },
                { id: 'VEH_FIRE_001', type: 'FIRE', position: { row: 7, col: 1 }, status: 'ACTIVE', priority: 10, registeredAt: new Date().toISOString() },
                { id: 'VEH_POL_001', type: 'POLICE', position: { row: 5, col: 8 }, status: 'ACTIVE', priority: 10, registeredAt: new Date().toISOString() },
                { id: 'VEH_NORM_001', type: 'NORMAL', position: { row: 4, col: 4 }, status: 'ACTIVE', priority: 0, registeredAt: new Date().toISOString() }
            ],
            emergencies: [],
            stats: {
                totalVehicles: 4,
                totalEmergencies: 0,
                totalReservations: 0,
                totalConflicts: 0,
                totalTransactions: 10,
                lastUpdate: new Date().toISOString()
            }
        };
    }

    async connect() {
        if (this.connected) {
            return;
        }

        try {
            // Load connection profile
            const ccpPath = path.resolve(__dirname, '..', 'connection-profile.json');
            
            if (!fs.existsSync(ccpPath)) {
                console.warn('Connection profile not found. Running in mock mode.');
                this.mockMode = true;
                this.connected = true;
                return;
            }

            const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

            // Setup wallet
            const walletPath = path.resolve(__dirname, '..', 'wallet');
            const wallet = await Wallets.newFileSystemWallet(walletPath);

            // Check for user identity
            const identity = await wallet.get('appUser');
            if (!identity) {
                console.warn('Identity not found. Running in mock mode.');
                this.mockMode = true;
                this.connected = true;
                return;
            }

            // Connect to gateway
            this.gateway = new Gateway();
            await this.gateway.connect(ccp, {
                wallet,
                identity: 'appUser',
                discovery: { enabled: true, asLocalhost: true }
            });

            // Get network and contract
            this.network = await this.gateway.getNetwork(process.env.CHANNEL_NAME || 'routing');
            this.contract = this.network.getContract(process.env.CHAINCODE_NAME || 'DynamicRoutingCC');
            this.connected = true;
            this.mockMode = false;

            console.log('Connected to Hyperledger Fabric network');
        } catch (error) {
            console.error('Failed to connect to Fabric network:', error);
            console.warn('Running in mock mode');
            this.mockMode = true;
            this.connected = true;
        }
    }

    async disconnect() {
        if (this.gateway) {
            this.gateway.disconnect();
        }
        this.connected = false;
    }

    async submitTransaction(functionName, ...args) {
        await this.connect();

        if (this.mockMode) {
            return this.mockTransaction(functionName, args);
        }

        try {
            const result = await this.contract.submitTransaction(functionName, ...args);
            return JSON.parse(result.toString());
        } catch (error) {
            console.error(`Transaction ${functionName} failed:`, error);
            throw error;
        }
    }

    async evaluateTransaction(functionName, ...args) {
        await this.connect();

        if (this.mockMode) {
            return this.mockTransaction(functionName, args);
        }

        try {
            const result = await this.contract.evaluateTransaction(functionName, ...args);
            return JSON.parse(result.toString());
        } catch (error) {
            console.error(`Query ${functionName} failed:`, error);
            throw error;
        }
    }

    // Mock data for development/demo without blockchain
    mockTransaction(functionName, args) {
        switch (functionName) {
            case 'GetAllVehicles':
                return this.mockData.vehicles;
            
            case 'GetActiveEmergencies':
                return this.mockData.emergencies;
            
            case 'GetSystemStats':
                this.mockData.stats.lastUpdate = new Date().toISOString();
                return this.mockData.stats;
            
            case 'RegisterVehicle':
                const [vehicleId, type, row, col] = args;
                const newVehicle = {
                    id: vehicleId,
                    type: type,
                    position: { row: parseInt(row), col: parseInt(col) },
                    status: 'ACTIVE',
                    priority: type === 'NORMAL' ? 0 : 10,
                    registeredAt: new Date().toISOString()
                };
                this.mockData.vehicles.push(newVehicle);
                this.mockData.stats.totalVehicles = this.mockData.vehicles.length;
                this.mockData.stats.totalTransactions++;
                return newVehicle;
            
            case 'DeclareEmergency':
                const [vId, emergencyType, urgencyLevel, destRow, destCol] = args;
                const vehicle = this.mockData.vehicles.find(v => v.id === vId);
                const emergency = {
                    id: `EMG_${vId}_${Date.now()}`,
                    vehicleId: vId,
                    emergencyType: emergencyType,
                    urgencyLevel: parseInt(urgencyLevel),
                    status: 'ACTIVE',
                    origin: vehicle ? { ...vehicle.position } : { row: 0, col: 0 },
                    destination: { row: parseInt(destRow), col: parseInt(destCol) },
                    route: vehicle ? this.calculateMockRoute(vehicle.position.row, vehicle.position.col, parseInt(destRow), parseInt(destCol)) : [],
                    reservedSegments: [],
                    declaredAt: new Date().toISOString()
                };
                // Mark vehicle as in emergency
                if (vehicle) {
                    vehicle.status = 'EMERGENCY';
                    vehicle.destination = emergency.destination;
                    vehicle.emergency = emergency.id;
                }
                this.mockData.emergencies.push(emergency);
                this.mockData.stats.totalEmergencies++;
                this.mockData.stats.totalTransactions++;
                return emergency;
            
            case 'UpdateVehiclePosition':
                const [vid, newRow, newCol] = args;
                const veh = this.mockData.vehicles.find(v => v.id === vid);
                if (veh) {
                    veh.position = { row: parseInt(newRow), col: parseInt(newCol) };
                    veh.lastUpdate = new Date().toISOString();
                    this.mockData.stats.totalTransactions++;
                    return veh;
                }
                return { error: 'Vehicle not found' };
            
            case 'CalculateRoute':
                const [, startRow, startCol, endRow, endCol] = args;
                const route = this.calculateMockRoute(
                    parseInt(startRow), parseInt(startCol),
                    parseInt(endRow), parseInt(endCol)
                );
                return { route, calculatedAt: new Date().toISOString() };
            
            case 'SimulateAttack':
                const [attackType, targetId] = args;
                return {
                    attackType,
                    targetId,
                    blocked: true,
                    reason: `${attackType} attack detected and blocked`,
                    timestamp: new Date().toISOString()
                };
            
            default:
                return { success: true, message: `Mock response for ${functionName}` };
        }
    }

    calculateMockRoute(startRow, startCol, destRow, destCol) {
        const route = [];
        let currentRow = startRow;
        let currentCol = startCol;

        route.push({ row: currentRow, col: currentCol });

        while (currentRow !== destRow || currentCol !== destCol) {
            if (currentRow < destRow) currentRow++;
            else if (currentRow > destRow) currentRow--;
            else if (currentCol < destCol) currentCol++;
            else if (currentCol > destCol) currentCol--;
            
            route.push({ row: currentRow, col: currentCol });
        }

        return route;
    }
}

module.exports = new FabricService();
