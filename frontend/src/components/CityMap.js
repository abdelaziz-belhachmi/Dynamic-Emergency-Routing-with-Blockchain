import React, { useState, useEffect, useCallback, useRef } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import SpeedIcon from '@mui/icons-material/Speed';

const GRID_ROWS = 15;
const GRID_COLS = 25;
const CELL_SIZE = 32;

const vehicleIcons = {
  NORMAL: '🚗',
  AMBULANCE: '🚑',
  FIRE: '🚒',
  POLICE: '🚓',
};

const vehicleColors = {
  NORMAL: '#74b9ff',
  AMBULANCE: '#ff6b6b',
  FIRE: '#feca57',
  POLICE: '#a29bfe',
};

const statusColors = {
  FREE: '#2d3436',
  RESERVED: '#e17055',
  PLANNED: '#4a5568',
};

// Calculate route between two points avoiding blocked segments
const calculateRoute = (start, end, blockedSegments = new Set()) => {
  if (!start || !end) return [];
  
  const route = [];
  let current = { row: start.row, col: start.col };
  route.push({ ...current });

  let iterations = 0;
  const maxIterations = GRID_ROWS * GRID_COLS;

  while ((current.row !== end.row || current.col !== end.col) && iterations < maxIterations) {
    iterations++;
    let nextPos = null;
    const possibleMoves = [];
    
    // Prioritize moves toward destination
    if (current.col < end.col) possibleMoves.push({ row: current.row, col: current.col + 1, priority: 1 });
    if (current.col > end.col) possibleMoves.push({ row: current.row, col: current.col - 1, priority: 1 });
    if (current.row < end.row) possibleMoves.push({ row: current.row + 1, col: current.col, priority: 2 });
    if (current.row > end.row) possibleMoves.push({ row: current.row - 1, col: current.col, priority: 2 });
    
    possibleMoves.sort((a, b) => a.priority - b.priority);
    
    for (const move of possibleMoves) {
      const segId = `SEG_${move.row}_${move.col}`;
      if (!blockedSegments.has(segId) && 
          move.row >= 0 && move.row < GRID_ROWS && 
          move.col >= 0 && move.col < GRID_COLS) {
        nextPos = move;
        break;
      }
    }
    
    // Try alternates if blocked
    if (!nextPos) {
      const alternates = [
        { row: current.row, col: current.col + 1 },
        { row: current.row, col: current.col - 1 },
        { row: current.row + 1, col: current.col },
        { row: current.row - 1, col: current.col },
      ].filter(p => 
        p.row >= 0 && p.row < GRID_ROWS && 
        p.col >= 0 && p.col < GRID_COLS &&
        !blockedSegments.has(`SEG_${p.row}_${p.col}`) &&
        !route.some(r => r.row === p.row && r.col === p.col)
      );
      
      if (alternates.length > 0) nextPos = alternates[0];
      else break;
    }
    
    if (nextPos) {
      current = { row: nextPos.row, col: nextPos.col };
      route.push({ ...current });
    } else {
      break;
    }
  }
  
  return route;
};

// Generate random destination
const getRandomDestination = (currentPos) => {
  let dest;
  do {
    dest = {
      row: Math.floor(Math.random() * GRID_ROWS),
      col: Math.floor(Math.random() * GRID_COLS),
    };
  } while (Math.abs(dest.row - currentPos.row) < 5 && Math.abs(dest.col - currentPos.col) < 5);
  return dest;
};

function CityMap({ vehicles, emergencies, selectedVehicle, onSelectVehicle, onUpdatePosition }) {
  const [hoveredCell, setHoveredCell] = useState(null);
  const [isSimulationRunning, setIsSimulationRunning] = useState(true);
  const [simulationSpeed, setSimulationSpeed] = useState(600);
  const [vehicleRoutes, setVehicleRoutes] = useState({});
  const [localVehicles, setLocalVehicles] = useState([]);
  const [initialized, setInitialized] = useState(false);
  const [completedEmergencies, setCompletedEmergencies] = useState(new Set());
  const processedEmergencies = useRef(new Set());

  // Initialize vehicles with spread positions
  useEffect(() => {
    if (vehicles.length > 0 && !initialized) {
      const spreadVehicles = vehicles.map((v) => ({
        ...v,
        position: {
          row: Math.floor(Math.random() * GRID_ROWS),
          col: Math.floor(Math.random() * GRID_COLS),
        },
        status: 'ACTIVE',
      }));
      
      const initialRoutes = {};
      spreadVehicles.forEach(v => {
        const dest = getRandomDestination(v.position);
        initialRoutes[v.id] = {
          destination: dest,
          route: calculateRoute(v.position, dest),
          currentIndex: 0,
          isEmergency: false,
        };
      });
      
      setVehicleRoutes(initialRoutes);
      setLocalVehicles(spreadVehicles);
      setInitialized(true);
    }
  }, [vehicles, initialized]);

  // Handle new emergencies - update vehicle route to emergency destination
  useEffect(() => {
    if (emergencies.length === 0 || localVehicles.length === 0) return;

    emergencies.forEach(emergency => {
      // Skip if already processed
      if (processedEmergencies.current.has(emergency.id)) return;
      processedEmergencies.current.add(emergency.id);

      const vehicleId = emergency.vehicleId;
      const destination = emergency.destination;

      // Find the vehicle in local state
      const vehicleIndex = localVehicles.findIndex(v => v.id === vehicleId);
      if (vehicleIndex === -1) return;

      const vehicle = localVehicles[vehicleIndex];
      const currentPos = vehicle.position;

      // Calculate emergency route from CURRENT position to destination
      const emergencyRoute = calculateRoute(currentPos, destination);

      console.log(`🚨 Emergency for ${vehicleId}: from (${currentPos.row},${currentPos.col}) to (${destination.row},${destination.col})`);

      // Update vehicle status to EMERGENCY
      setLocalVehicles(prev => prev.map(v => 
        v.id === vehicleId 
          ? { ...v, status: 'EMERGENCY', destination: destination, emergency: emergency.id }
          : v
      ));

      // Set the emergency route
      setVehicleRoutes(prev => ({
        ...prev,
        [vehicleId]: {
          destination: destination,
          route: emergencyRoute,
          currentIndex: 0,
          isEmergency: true,
          emergencyId: emergency.id,
        }
      }));
    });
  }, [emergencies, localVehicles]);

  // Get reserved segments from active emergencies (exclude completed ones)
  const getReservedSegments = useCallback(() => {
    const reserved = new Set();
    
    // Get reserved from emergency routes in vehicleRoutes (only active emergencies)
    Object.entries(vehicleRoutes).forEach(([vehicleId, routeInfo]) => {
      if (routeInfo.isEmergency && routeInfo.route && routeInfo.emergencyId && !completedEmergencies.has(routeInfo.emergencyId)) {
        routeInfo.route.forEach((pos, idx) => {
          if (idx >= (routeInfo.currentIndex || 0)) {
            reserved.add(`SEG_${pos.row}_${pos.col}`);
          }
        });
      }
    });

    // Also from emergencies prop (exclude completed ones)
    emergencies.forEach(e => {
      if (e.route && !completedEmergencies.has(e.id)) {
        e.route.forEach(p => reserved.add(`SEG_${p.row}_${p.col}`));
      }
    });
    
    return reserved;
  }, [vehicleRoutes, emergencies, completedEmergencies]);

  // Main simulation loop
  useEffect(() => {
    if (!isSimulationRunning || localVehicles.length === 0) return;

    const interval = setInterval(() => {
      const reservedSegments = getReservedSegments();
      
      setLocalVehicles(prevVehicles => {
        return prevVehicles.map(vehicle => {
          const routeInfo = vehicleRoutes[vehicle.id];
          if (!routeInfo || !routeInfo.route) return vehicle;

          const isEmergencyVehicle = routeInfo.isEmergency;

          // Check route conflicts for non-emergency vehicles
          if (!isEmergencyVehicle) {
            const hasConflict = routeInfo.route.some((pos, idx) => 
              idx > (routeInfo.currentIndex || 0) && 
              reservedSegments.has(`SEG_${pos.row}_${pos.col}`)
            );

            if (hasConflict) {
              // Recalculate route avoiding reserved segments
              const newRoute = calculateRoute(vehicle.position, routeInfo.destination, reservedSegments);
              setVehicleRoutes(prev => ({
                ...prev,
                [vehicle.id]: { ...routeInfo, route: newRoute, currentIndex: 0 }
              }));
              return vehicle; // Skip this tick while recalculating
            }
          }

          // Move to next position
          const nextIndex = (routeInfo.currentIndex || 0) + 1;

          // Check if reached destination
          if (nextIndex >= routeInfo.route.length) {
            if (isEmergencyVehicle) {
              // Emergency complete - mark as completed, clear route, resume normal operation
              console.log(`✅ Emergency vehicle ${vehicle.id} reached destination! Emergency resolved.`);
              
              // Mark this emergency as completed so reserved segments are cleared
              if (routeInfo.emergencyId) {
                setCompletedEmergencies(prev => new Set([...prev, routeInfo.emergencyId]));
              }
              
              // Generate new random route for normal circulation
              const newDest = getRandomDestination(vehicle.position);
              const newRoute = calculateRoute(vehicle.position, newDest);
              
              setVehicleRoutes(prev => ({
                ...prev,
                [vehicle.id]: {
                  destination: newDest,
                  route: newRoute,
                  currentIndex: 0,
                  isEmergency: false,
                  emergencyId: null,
                }
              }));
              return { ...vehicle, status: 'ACTIVE', emergency: null, destination: null };
            } else {
              // Normal vehicle - get new random destination
              const newDest = getRandomDestination(vehicle.position);
              const newRoute = calculateRoute(vehicle.position, newDest, reservedSegments);
              setVehicleRoutes(prev => ({
                ...prev,
                [vehicle.id]: {
                  destination: newDest,
                  route: newRoute,
                  currentIndex: 0,
                  isEmergency: false,
                }
              }));
              if (newRoute.length > 1) {
                return { ...vehicle, position: newRoute[1] };
              }
              return vehicle;
            }
          }

          const nextPos = routeInfo.route[nextIndex];
          if (!nextPos) return vehicle;

          // For non-emergency, check if next cell is reserved
          if (!isEmergencyVehicle && reservedSegments.has(`SEG_${nextPos.row}_${nextPos.col}`)) {
            const newRoute = calculateRoute(vehicle.position, routeInfo.destination, reservedSegments);
            setVehicleRoutes(prev => ({
              ...prev,
              [vehicle.id]: { ...routeInfo, route: newRoute, currentIndex: 0 }
            }));
            return vehicle;
          }

          // Move vehicle
          setVehicleRoutes(prev => ({
            ...prev,
            [vehicle.id]: { ...routeInfo, currentIndex: nextIndex }
          }));

          return { ...vehicle, position: nextPos };
        });
      });
    }, simulationSpeed);

    return () => clearInterval(interval);
  }, [isSimulationRunning, simulationSpeed, vehicleRoutes, getReservedSegments, localVehicles.length]);

  // Create grid cells
  const grid = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      grid.push({ row, col, id: `SEG_${row}_${col}` });
    }
  }

  const reservedSegments = getReservedSegments();

  // Get planned segments for visualization (exclude completed emergencies)
  const getPlannedSegments = () => {
    const planned = new Map();
    Object.entries(vehicleRoutes).forEach(([vehicleId, routeInfo]) => {
      if (routeInfo && routeInfo.route) {
        // Skip if this is a completed emergency
        if (routeInfo.isEmergency && routeInfo.emergencyId && completedEmergencies.has(routeInfo.emergencyId)) {
          return;
        }
        
        const vehicle = localVehicles.find(v => v.id === vehicleId);
        routeInfo.route.forEach((pos, idx) => {
          if (idx > (routeInfo.currentIndex || 0)) {
            const segId = `SEG_${pos.row}_${pos.col}`;
            if (!planned.has(segId)) {
              planned.set(segId, { 
                vehicleId, 
                type: vehicle?.type || 'NORMAL',
                isEmergency: routeInfo.isEmergency && !completedEmergencies.has(routeInfo.emergencyId) 
              });
            }
          }
        });
      }
    });
    return planned;
  };

  const plannedSegments = getPlannedSegments();

  const getVehicleAt = (row, col) => {
    return localVehicles.find(v => v.position?.row === row && v.position?.col === col);
  };

  const handleCellClick = (row, col) => {
    const vehicle = getVehicleAt(row, col);
    if (vehicle) {
      onSelectVehicle(vehicle);
    } else if (selectedVehicle) {
      const currentVehicle = localVehicles.find(v => v.id === selectedVehicle.id);
      if (currentVehicle) {
        const newRoute = calculateRoute(currentVehicle.position, { row, col }, reservedSegments);
        setVehicleRoutes(prev => ({
          ...prev,
          [selectedVehicle.id]: {
            destination: { row, col },
            route: newRoute,
            currentIndex: 0,
            isEmergency: false,
          }
        }));
      }
    }
  };

  const getCellColor = (row, col) => {
    const segId = `SEG_${row}_${col}`;
    const vehicle = getVehicleAt(row, col);
    
    if (vehicle) {
      // Emergency vehicle has pulsing effect handled by CSS
      return vehicle.status === 'EMERGENCY' 
        ? '#ff4757' 
        : vehicleColors[vehicle.type] || '#0984e3';
    }
    
    // Reserved by emergency (orange)
    if (reservedSegments.has(segId)) {
      return statusColors.RESERVED;
    }
    
    // Planned route
    const planned = plannedSegments.get(segId);
    if (planned) {
      if (planned.isEmergency) {
        return '#e1705580'; // Semi-transparent orange for emergency route
      }
      return `${vehicleColors[planned.type]}30`; // 30 = ~19% opacity
    }
    
    return statusColors.FREE;
  };

  // Count active emergencies
  const activeEmergencyCount = localVehicles.filter(v => v.status === 'EMERGENCY').length;

  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2, overflow: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="h6" sx={{ color: '#00d9ff' }}>
          🗺️ City Grid ({GRID_COLS}×{GRID_ROWS}) - {localVehicles.length} Vehicles
          {activeEmergencyCount > 0 && (
            <Typography component="span" sx={{ color: '#ff4757', ml: 2, fontSize: '0.9rem' }}>
              🚨 {activeEmergencyCount} Active Emergency
            </Typography>
          )}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" sx={{ color: isSimulationRunning ? '#00b894' : '#ff6b6b' }}>
            {isSimulationRunning ? '● LIVE' : '○ PAUSED'}
          </Typography>
          <IconButton 
            onClick={() => setIsSimulationRunning(!isSimulationRunning)}
            size="small"
            sx={{ color: isSimulationRunning ? '#00b894' : '#ff6b6b' }}
          >
            {isSimulationRunning ? <PauseIcon /> : <PlayArrowIcon />}
          </IconButton>
          <IconButton 
            onClick={() => setSimulationSpeed(prev => prev === 600 ? 300 : prev === 300 ? 150 : 600)}
            size="small"
            sx={{ color: '#feca57' }}
          >
            <SpeedIcon />
          </IconButton>
          <Typography variant="caption" sx={{ color: '#666', minWidth: 45 }}>
            {simulationSpeed}ms
          </Typography>
        </Box>
      </Box>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Vehicles auto-navigate • <span style={{color: '#e17055'}}>■ Orange = Emergency route</span> • Other vehicles reroute automatically
      </Typography>
      
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${GRID_COLS}, ${CELL_SIZE}px)`,
          gap: '1px',
          p: 1,
          bgcolor: '#0f0f23',
          borderRadius: 1,
          width: 'fit-content',
        }}
      >
        {grid.map(({ row, col, id }) => {
          const vehicle = getVehicleAt(row, col);
          const isSelected = selectedVehicle?.id === vehicle?.id;
          const isHovered = hoveredCell === id;
          const isReserved = reservedSegments.has(id);
          const planned = plannedSegments.get(id);
          const isEmergencyVehicle = vehicle?.status === 'EMERGENCY';
          
          return (
            <Tooltip
              key={id}
              title={
                vehicle
                  ? `${vehicle.id} (${vehicle.type}) - ${vehicle.status}${isEmergencyVehicle ? ' 🚨' : ''}`
                  : isReserved
                  ? `🚨 Emergency route reserved`
                  : planned
                  ? `Route: ${planned.vehicleId}${planned.isEmergency ? ' (EMERGENCY)' : ''}`
                  : `(${row}, ${col})`
              }
              arrow
              placement="top"
            >
              <Box
                onClick={() => handleCellClick(row, col)}
                onMouseEnter={() => setHoveredCell(id)}
                onMouseLeave={() => setHoveredCell(null)}
                sx={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  bgcolor: getCellColor(row, col),
                  borderRadius: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '14px',
                  border: isSelected
                    ? '2px solid #00d9ff'
                    : isEmergencyVehicle
                    ? '2px solid #ff4757'
                    : isHovered
                    ? '1px solid #00d9ff'
                    : isReserved
                    ? '1px solid #e17055'
                    : '1px solid #1a1a2e',
                  transition: 'all 0.1s ease',
                  animation: isEmergencyVehicle ? 'pulse 0.5s infinite alternate' : 'none',
                  '@keyframes pulse': {
                    '0%': { boxShadow: '0 0 5px #ff4757' },
                    '100%': { boxShadow: '0 0 15px #ff4757, 0 0 25px #ff4757' },
                  },
                  '&:hover': {
                    transform: 'scale(1.15)',
                    zIndex: 10,
                  },
                }}
              >
                {vehicle && vehicleIcons[vehicle.type]}
              </Box>
            </Tooltip>
          );
        })}
      </Box>

      {/* Legend */}
      <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 14, height: 14, bgcolor: statusColors.FREE, borderRadius: '2px' }} />
          <Typography variant="caption">Free</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 14, height: 14, bgcolor: '#74b9ff30', borderRadius: '2px' }} />
          <Typography variant="caption">Planned</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 14, height: 14, bgcolor: statusColors.RESERVED, borderRadius: '2px' }} />
          <Typography variant="caption">Emergency Route</Typography>
        </Box>
        {Object.entries(vehicleIcons).map(([type, icon]) => (
          <Box key={type} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ 
              width: 14, height: 14, 
              bgcolor: vehicleColors[type], 
              borderRadius: '2px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '9px'
            }}>
              {icon}
            </Box>
            <Typography variant="caption">{type}</Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

export default CityMap;
