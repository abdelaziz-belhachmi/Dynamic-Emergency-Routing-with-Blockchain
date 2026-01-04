import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import io from 'socket.io-client';

import Layout from './components/Layout';
import CityMap from './components/CityMap';
import VehiclePanel from './components/VehiclePanel';
import EmergencyPanel from './components/EmergencyPanel';
import StatsPanel from './components/StatsPanel';
import TransactionLog from './components/TransactionLog';
import BlockchainVisualizer from './components/BlockchainVisualizer';
import SecurityPanel from './components/SecurityPanel';
import api from './services/api';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#00d9ff',
    },
    secondary: {
      main: '#ff6b6b',
    },
    background: {
      default: '#1a1a2e',
      paper: '#16213e',
    },
  },
  typography: {
    fontFamily: 'Roboto, sans-serif',
  },
});

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:3000';

function App() {
  const [vehicles, setVehicles] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [stats, setStats] = useState({
    totalVehicles: 0,
    totalEmergencies: 0,
    totalReservations: 0,
    totalConflicts: 0,
    totalTransactions: 0,
  });
  const [transactions, setTransactions] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [socket, setSocket] = useState(null);

  // Add transaction to log
  const addTransaction = useCallback((type, data) => {
    const tx = {
      id: Date.now(),
      type,
      data,
      timestamp: new Date().toISOString(),
    };
    setTransactions(prev => [tx, ...prev].slice(0, 50));
  }, []);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      const [vehiclesRes, emergenciesRes, statsRes] = await Promise.all([
        api.get('/vehicles'),
        api.get('/emergencies/active'),
        api.get('/system/stats'),
      ]);
      setVehicles(vehiclesRes.data);
      setEmergencies(emergenciesRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error('Failed to load data from server');
    }
  }, []);

  // Setup WebSocket
  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    
    newSocket.on('connect', () => {
      console.log('Connected to WebSocket');
      toast.success('Connected to server');
      
      // Subscribe to channels
      newSocket.emit('subscribe', 'vehicles');
      newSocket.emit('subscribe', 'emergencies');
      newSocket.emit('subscribe', 'routing');
      newSocket.emit('subscribe', 'blockchain-events');
      newSocket.emit('subscribe', 'security-events');
    });

    newSocket.on('vehicleRegistered', (vehicle) => {
      setVehicles(prev => [...prev, vehicle]);
      addTransaction('VEHICLE_REGISTERED', vehicle);
      toast.info(`Vehicle ${vehicle.id} registered`);
    });

    newSocket.on('positionUpdated', (vehicle) => {
      setVehicles(prev => prev.map(v => v.id === vehicle.id ? vehicle : v));
      addTransaction('POSITION_UPDATED', vehicle);
    });

    newSocket.on('emergencyDeclared', (emergency) => {
      setEmergencies(prev => [...prev, emergency]);
      addTransaction('EMERGENCY_DECLARED', emergency);
      toast.warning(`Emergency declared: ${emergency.emergencyType}`);
    });

    newSocket.on('routeReserved', (data) => {
      addTransaction('ROUTE_RESERVED', data);
      toast.info(`Route reserved for ${data.vehicleId}`);
    });

    newSocket.on('routeRecalculated', (data) => {
      addTransaction('ROUTE_RECALCULATED', data);
      toast.info(`Route recalculated for ${data.vehicleId}`);
    });

    newSocket.on('attackBlocked', (data) => {
      addTransaction('ATTACK_BLOCKED', data);
      const llmInfo = data.llmAnalysis?.usedLLM ? ' (AI Analyzed)' : '';
      toast.error(`🛡️ Attack blocked: ${data.attackType}${llmInfo}`);
    });

    newSocket.on('threatAnalyzed', (data) => {
      addTransaction('THREAT_ANALYZED', data);
      const level = (data.finalThreatLevel * 100).toFixed(0);
      if (data.blocked) {
        toast.error(`🤖 LLM: High threat (${level}%) - Blocking ${data.attackData?.attackType}`);
      } else {
        toast.warning(`🤖 LLM: Low threat (${level}%) - Monitoring ${data.attackData?.attackType}`);
      }
    });

    newSocket.on('attackMonitored', (data) => {
      addTransaction('ATTACK_MONITORED', data);
      toast.info(`👁️ Activity monitored: ${data.attackType}`);
    });

    newSocket.on('disconnect', () => {
      toast.warn('Disconnected from server');
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [addTransaction]);

  // Load initial data
  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, [loadData]);

  // Handlers
  const handleRegisterVehicle = async (vehicleData) => {
    try {
      await api.post('/vehicles/register', vehicleData);
      toast.success('Vehicle registered successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to register vehicle');
    }
  };

  const handleDeclareEmergency = async (emergencyData) => {
    try {
      await api.post('/emergencies/declare', emergencyData);
      toast.success('Emergency declared successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to declare emergency');
    }
  };

  const handleUpdatePosition = async (vehicleId, row, col) => {
    try {
      await api.put(`/vehicles/${vehicleId}/position`, { row, col });
      loadData();
    } catch (error) {
      toast.error('Failed to update position');
    }
  };

  const handleSimulateAttack = async (attackType, targetId) => {
    try {
      await api.post('/system/attack', { attackType, targetId });
    } catch (error) {
      toast.error('Attack simulation failed');
    }
  };

  const handleSecurityAttackResult = (result) => {
    addTransaction('SECURITY_ANALYSIS', result);
    loadData();
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        theme="dark"
      />
      <Layout>
        {/* Main content: Map + Security Panel side by side */}
        <Box sx={{ display: 'flex', gap: 2, p: 2 }}>
          {/* Left side: Map and inline panels below */}
          <Box sx={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* City Map */}
            <CityMap
              vehicles={vehicles}
              emergencies={emergencies}
              selectedVehicle={selectedVehicle}
              onSelectVehicle={setSelectedVehicle}
              onUpdatePosition={handleUpdatePosition}
            />
            
            {/* Inline panels under the map */}
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ flex: '1 1 200px', minWidth: 200 }}>
                <StatsPanel stats={stats} />
              </Box>
              <Box sx={{ flex: '1 1 250px', minWidth: 250 }}>
                <VehiclePanel
                  vehicles={vehicles}
                  selectedVehicle={selectedVehicle}
                  onSelectVehicle={setSelectedVehicle}
                  onRegisterVehicle={handleRegisterVehicle}
                />
              </Box>
              <Box sx={{ flex: '1 1 250px', minWidth: 250 }}>
                <EmergencyPanel
                  vehicles={vehicles}
                  emergencies={emergencies}
                  onDeclareEmergency={handleDeclareEmergency}
                  onSimulateAttack={handleSimulateAttack}
                />
              </Box>
            </Box>
          </Box>
          
          {/* Right side: Security Panel */}
          <Box sx={{ flex: '0 0 380px', display: 'flex', flexDirection: 'column', gap: 2 }}>
            <SecurityPanel onAttackResult={handleSecurityAttackResult} />
          </Box>
        </Box>
        
        {/* Bottom sections */}
        <Box sx={{ p: 2 }}>
          <BlockchainVisualizer transactions={transactions} />
        </Box>
        <Box sx={{ p: 2, pt: 0 }}>
          <TransactionLog transactions={transactions} />
        </Box>
      </Layout>
    </ThemeProvider>
  );
}

export default App;
