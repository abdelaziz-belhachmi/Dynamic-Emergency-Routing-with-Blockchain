import React, { useState, useEffect, useRef, useCallback } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import SpeedIcon from '@mui/icons-material/Speed';

// Map dimensions
const MAP_WIDTH = 1400;
const MAP_HEIGHT = 560;
const ROAD_WIDTH = 32;
const VEHICLE_SIZE = 28;

// Grid-based road system - evenly spaced
const GRID_SPACING = 100;
const COLS = 14;
const ROWS = 5;

// Road positions (intersections)
const HORIZONTAL_ROADS = [100, 200, 300, 400, 500];
const VERTICAL_ROADS = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300];

// Buildings - placed in grid cells BETWEEN intersections
const BUILDINGS = [
  { id: 'hospital', name: 'Hôpital', icon: '🏥', cellX: 1.5, cellY: 0.5, color: '#ff6b6b' },
  { id: 'firestation', name: 'Caserne', icon: '🚒', cellX: 11.5, cellY: 0.5, color: '#feca57' },
  { id: 'police', name: 'Police', icon: '🚔', cellX: 11.5, cellY: 3.5, color: '#a29bfe' },
  { id: 'citycenter', name: 'Mairie', icon: '🏛️', cellX: 6.5, cellY: 2.5, color: '#74b9ff' },
  { id: 'school', name: 'École', icon: '🏫', cellX: 3.5, cellY: 0.5, color: '#81ecec' },
  { id: 'mall', name: 'Centre Commercial', icon: '🏬', cellX: 8.5, cellY: 3.5, color: '#fdcb6e' },
  { id: 'park', name: 'Parc', icon: '🌳', cellX: 4.5, cellY: 2.5, color: '#00b894' },
  { id: 'stadium', name: 'Stade', icon: '🏟️', cellX: 9.5, cellY: 1.5, color: '#6c5ce7' },
];

// Convert cell position to pixel position (center of cell)
const cellToPixel = (cellX, cellY) => ({
  x: (cellX + 0.5) * GRID_SPACING,
  y: (cellY + 0.5) * GRID_SPACING,
});

// Get a random intersection
const getRandomIntersection = () => {
  const x = VERTICAL_ROADS[Math.floor(Math.random() * VERTICAL_ROADS.length)];
  const y = HORIZONTAL_ROADS[Math.floor(Math.random() * HORIZONTAL_ROADS.length)];
  return { x, y };
};

// Find nearest intersection to a point
const snapToIntersection = (x, y) => {
  let nearestX = VERTICAL_ROADS[0];
  let nearestY = HORIZONTAL_ROADS[0];
  let minDistX = Infinity;
  let minDistY = Infinity;
  
  VERTICAL_ROADS.forEach(vx => {
    if (Math.abs(vx - x) < minDistX) {
      minDistX = Math.abs(vx - x);
      nearestX = vx;
    }
  });
  
  HORIZONTAL_ROADS.forEach(hy => {
    if (Math.abs(hy - y) < minDistY) {
      minDistY = Math.abs(hy - y);
      nearestY = hy;
    }
  });
  
  return { x: nearestX, y: nearestY };
};

// Calculate step-by-step path on roads
const calculatePath = (start, end) => {
  const startSnap = snapToIntersection(start.x, start.y);
  const endSnap = snapToIntersection(end.x, end.y);
  
  const path = [];
  let currentX = startSnap.x;
  let currentY = startSnap.y;
  
  // First move horizontally, then vertically (simple L-shaped path)
  // Move horizontally
  while (currentX !== endSnap.x) {
    if (currentX < endSnap.x) {
      currentX += GRID_SPACING;
    } else {
      currentX -= GRID_SPACING;
    }
    // Make sure we stay on valid roads
    if (VERTICAL_ROADS.includes(currentX)) {
      path.push({ x: currentX, y: currentY });
    }
  }
  
  // Move vertically
  while (currentY !== endSnap.y) {
    if (currentY < endSnap.y) {
      currentY += GRID_SPACING;
    } else {
      currentY -= GRID_SPACING;
    }
    // Make sure we stay on valid roads
    if (HORIZONTAL_ROADS.includes(currentY)) {
      path.push({ x: currentX, y: currentY });
    }
  }
  
  return path;
};

// Vehicle component
const Vehicle = ({ vehicle, isEmergency, speed }) => {
  const icons = {
    NORMAL: '🚗',
    AMBULANCE: '🚑',
    FIRE: '🚒',
    POLICE: '🚓',
  };
  
  const colors = {
    NORMAL: '#3498db',
    AMBULANCE: '#e74c3c',
    FIRE: '#f39c12',
    POLICE: '#9b59b6',
  };

  // Transition time should match the simulation speed
  const transitionTime = (speed / 1000) * 0.9; // Slightly less for smooth handoff

  return (
    <Box
      sx={{
        position: 'absolute',
        left: vehicle.x - VEHICLE_SIZE / 2,
        top: vehicle.y - VEHICLE_SIZE / 2,
        width: VEHICLE_SIZE,
        height: VEHICLE_SIZE,
        transition: `left ${transitionTime}s linear, top ${transitionTime}s linear`,
        zIndex: isEmergency ? 100 : 10,
        pointerEvents: 'none',
      }}
    >
      <Box
        sx={{
          width: VEHICLE_SIZE,
          height: VEHICLE_SIZE,
          borderRadius: '50%',
          bgcolor: isEmergency ? colors[vehicle.type] : colors[vehicle.type] + '90',
          border: `2px solid ${isEmergency ? '#fff' : colors[vehicle.type]}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '14px',
          boxShadow: isEmergency 
            ? `0 0 12px ${colors[vehicle.type]}, 0 0 24px ${colors[vehicle.type]}50`
            : '0 2px 6px rgba(0,0,0,0.4)',
          animation: isEmergency ? 'pulse 0.5s infinite alternate' : 'none',
          '@keyframes pulse': {
            '0%': { transform: 'scale(1)' },
            '100%': { transform: 'scale(1.15)' },
          },
        }}
      >
        {icons[vehicle.type]}
      </Box>
    </Box>
  );
};

// Route path line
const RoutePath = ({ path, currentPos, isEmergency, color, destination }) => {
  // For emergency with empty path but with destination, draw line to destination
  if ((!path || path.length === 0) && isEmergency && destination) {
    const pathD = `M ${currentPos.x} ${currentPos.y} L ${destination.x} ${destination.y}`;
    return (
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 8px ${color})` }}
      />
    );
  }
  
  if (!path || path.length === 0) return null;
  
  const fullPath = [currentPos, ...path];
  let pathD = `M ${fullPath[0].x} ${fullPath[0].y}`;
  for (let i = 1; i < fullPath.length; i++) {
    pathD += ` L ${fullPath[i].x} ${fullPath[i].y}`;
  }
  
  return (
    <path
      d={pathD}
      fill="none"
      stroke={isEmergency ? color : color + '40'}
      strokeWidth={isEmergency ? 6 : 2}
      strokeDasharray={isEmergency ? "none" : "8 4"}
      strokeLinecap="round"
      style={{ filter: isEmergency ? `drop-shadow(0 0 8px ${color})` : 'none' }}
    />
  );
};

// Emergency destination marker
const DestinationMarker = ({ x, y, color, label }) => {
  return (
    <g>
      {/* Outer pulsing ring */}
      <circle
        cx={x}
        cy={y}
        r={25}
        fill="none"
        stroke={color}
        strokeWidth={3}
        opacity={0.6}
        style={{
          animation: 'destPulse 1s infinite',
        }}
      />
      {/* Inner ring */}
      <circle
        cx={x}
        cy={y}
        r={18}
        fill={color + '30'}
        stroke={color}
        strokeWidth={3}
      />
      {/* Target crosshair */}
      <line x1={x - 12} y1={y} x2={x + 12} y2={y} stroke={color} strokeWidth={2} />
      <line x1={x} y1={y - 12} x2={x} y2={y + 12} stroke={color} strokeWidth={2} />
      {/* Center dot */}
      <circle cx={x} cy={y} r={4} fill={color} />
      {/* Label */}
      <text
        x={x}
        y={y - 32}
        textAnchor="middle"
        fill={color}
        fontSize="11"
        fontWeight="bold"
        style={{ textShadow: '0 0 4px rgba(0,0,0,0.8)' }}
      >
        🎯 {label}
      </text>
      <style>
        {`
          @keyframes destPulse {
            0% { r: 20; opacity: 0.8; }
            50% { r: 30; opacity: 0.3; }
            100% { r: 20; opacity: 0.8; }
          }
        `}
      </style>
    </g>
  );
};

function CityMap({ vehicles, emergencies }) {
  const [isRunning, setIsRunning] = useState(true);
  const [speed, setSpeed] = useState(1200); // milliseconds per step
  const [localVehicles, setLocalVehicles] = useState([]);
  const [routes, setRoutes] = useState({});
  const [initialized, setInitialized] = useState(false);
  const processedEmergencies = useRef(new Set());
  const [completedEmergencies, setCompletedEmergencies] = useState(new Set());
  const pendingEmergencies = useRef([]);

  // Initialize vehicles
  useEffect(() => {
    if (vehicles.length > 0 && !initialized) {
      console.log('[CityMap] Initializing vehicles:', vehicles.map(v => v.id));
      const initVehicles = vehicles.map(v => {
        const pos = getRandomIntersection();
        return { ...v, x: pos.x, y: pos.y, status: v.status || 'ACTIVE' };
      });
      
      const initRoutes = {};
      initVehicles.forEach(v => {
        const dest = getRandomIntersection();
        initRoutes[v.id] = {
          path: calculatePath(v, dest),
          isEmergency: false,
          emergencyId: null,
        };
      });
      
      setLocalVehicles(initVehicles);
      setRoutes(initRoutes);
      setInitialized(true);
      console.log('[CityMap] Initialization complete, vehicles:', initVehicles.length);
    }
  }, [vehicles, initialized]);

  // Process a single emergency
  const processEmergency = useCallback((emergency, currentVehicles) => {
    if (!emergency.destination) {
      console.log('[CityMap] Emergency has no destination:', emergency);
      return null;
    }
    
    const colIndex = emergency.destination.col ?? 0;
    const rowIndex = emergency.destination.row ?? 0;
    const destX = VERTICAL_ROADS[Math.min(colIndex, VERTICAL_ROADS.length - 1)];
    const destY = HORIZONTAL_ROADS[Math.min(rowIndex, HORIZONTAL_ROADS.length - 1)];
    
    console.log('[CityMap] Looking for vehicle:', emergency.vehicleId, 'in', currentVehicles.map(v => v.id));
    const vehicle = currentVehicles.find(v => v.id === emergency.vehicleId);
    if (!vehicle) {
      console.log('[CityMap] Vehicle not found:', emergency.vehicleId);
      return null;
    }
    
    console.log('[CityMap] Vehicle found at:', vehicle.x, vehicle.y, '-> dest:', destX, destY);
    const newPath = calculatePath(vehicle, { x: destX, y: destY });
    console.log('[CityMap] Calculated path length:', newPath.length);
    
    return {
      vehicleId: emergency.vehicleId,
      emergencyId: emergency.id,
      path: newPath,
      destination: { x: destX, y: destY },
    };
  }, []);

  // Handle new emergencies
  useEffect(() => {
    // Store emergencies if not yet initialized
    if (!initialized || localVehicles.length === 0) {
      emergencies.forEach(e => {
        if (!processedEmergencies.current.has(e.id)) {
          console.log('[CityMap] Queuing emergency (not initialized):', e.id);
          pendingEmergencies.current.push(e);
        }
      });
      return;
    }

    // Process pending emergencies first
    const toProcess = [...pendingEmergencies.current, ...emergencies];
    pendingEmergencies.current = [];

    console.log('[CityMap] Processing emergencies:', toProcess.length, 'total,', 
      'initialized:', initialized, 'vehicles:', localVehicles.length);

    toProcess.forEach(emergency => {
      if (processedEmergencies.current.has(emergency.id)) {
        console.log('[CityMap] Already processed:', emergency.id);
        return;
      }
      if (completedEmergencies.has(emergency.id)) {
        console.log('[CityMap] Already completed:', emergency.id);
        return;
      }
      
      console.log('[CityMap] Processing emergency:', emergency.id, 'for vehicle:', emergency.vehicleId);
      console.log('[CityMap] Emergency destination:', emergency.destination);
      
      const result = processEmergency(emergency, localVehicles);
      if (!result) {
        console.log('[CityMap] processEmergency returned null for:', emergency.id);
        return;
      }
      
      console.log('[CityMap] Emergency processed, path length:', result.path.length, 'destination:', result.destination);
      
      processedEmergencies.current.add(emergency.id);

      // Update routes
      setRoutes(prevRoutes => ({
        ...prevRoutes,
        [result.vehicleId]: {
          path: result.path,
          isEmergency: true,
          emergencyId: result.emergencyId,
          destination: result.destination,
        }
      }));
      
      // Update vehicle status
      setLocalVehicles(prev => prev.map(v =>
        v.id === result.vehicleId ? { ...v, status: 'EMERGENCY', emergency: result.emergencyId } : v
      ));
    });
  }, [emergencies, initialized, localVehicles, completedEmergencies, processEmergency]);

  // Animation loop - one step per interval
  useEffect(() => {
    if (!isRunning || localVehicles.length === 0) return;

    const interval = setInterval(() => {
      setLocalVehicles(prev => prev.map(vehicle => {
        const route = routes[vehicle.id];
        if (!route) return vehicle;

        // If path is empty or done, get new destination
        if (!route.path || route.path.length === 0) {
          // If was emergency, mark completed
          if (route.isEmergency && route.emergencyId) {
            setCompletedEmergencies(prevSet => new Set([...prevSet, route.emergencyId]));
          }
          
          const newDest = getRandomIntersection();
          const newPath = calculatePath(vehicle, newDest);
          setRoutes(prevRoutes => ({
            ...prevRoutes,
            [vehicle.id]: {
              path: newPath,
              isEmergency: false,
              emergencyId: null,
              destination: null,
            }
          }));
          
          return route.isEmergency 
            ? { ...vehicle, status: 'ACTIVE', emergency: null }
            : vehicle;
        }

        // Move to next point
        const nextPos = route.path[0];
        const remainingPath = route.path.slice(1);
        
        setRoutes(prevRoutes => ({
          ...prevRoutes,
          [vehicle.id]: { ...route, path: remainingPath }
        }));

        return { ...vehicle, x: nextPos.x, y: nextPos.y };
      }));
    }, speed);

    return () => clearInterval(interval);
  }, [isRunning, speed, routes, localVehicles.length]);

  const getVehicleColor = (type) => {
    const colors = { NORMAL: '#3498db', AMBULANCE: '#e74c3c', FIRE: '#f39c12', POLICE: '#9b59b6' };
    return colors[type] || '#3498db';
  };

  const activeEmergencies = localVehicles.filter(v => v.status === 'EMERGENCY').length;

  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2, overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="h6" sx={{ color: '#00d9ff' }}>
          🗺️ City Map - {localVehicles.length} Vehicles
          {activeEmergencies > 0 && (
            <Typography component="span" sx={{ color: '#ff4757', ml: 2, fontSize: '0.9rem' }}>
              🚨 {activeEmergencies} Emergency
            </Typography>
          )}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" sx={{ color: isRunning ? '#00b894' : '#ff6b6b' }}>
            {isRunning ? '● LIVE' : '○ PAUSED'}
          </Typography>
          <IconButton onClick={() => setIsRunning(!isRunning)} size="small" sx={{ color: isRunning ? '#00b894' : '#ff6b6b' }}>
            {isRunning ? <PauseIcon /> : <PlayArrowIcon />}
          </IconButton>
          <IconButton 
            onClick={() => setSpeed(prev => prev === 1200 ? 800 : prev === 800 ? 500 : 1200)}
            size="small"
            sx={{ color: '#feca57' }}
            title="Change speed"
          >
            <SpeedIcon />
          </IconButton>
          <Typography variant="caption" sx={{ color: '#666' }}>{speed}ms</Typography>
        </Box>
      </Box>

      <Box
        sx={{
          position: 'relative',
          width: MAP_WIDTH,
          height: MAP_HEIGHT,
          bgcolor: '#1a1a2e',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <svg width={MAP_WIDTH} height={MAP_HEIGHT} style={{ position: 'absolute', top: 0, left: 0 }}>
          {/* City blocks (areas between roads) */}
          {Array.from({ length: VERTICAL_ROADS.length - 1 }, (_, col) =>
            Array.from({ length: HORIZONTAL_ROADS.length - 1 }, (_, row) => (
              <rect
                key={`block-${col}-${row}`}
                x={VERTICAL_ROADS[col] + ROAD_WIDTH / 2}
                y={HORIZONTAL_ROADS[row] + ROAD_WIDTH / 2}
                width={GRID_SPACING - ROAD_WIDTH}
                height={GRID_SPACING - ROAD_WIDTH}
                fill="#2d3436"
                rx={6}
              />
            ))
          )}

          {/* Horizontal roads */}
          {HORIZONTAL_ROADS.map(y => (
            <g key={`hroad-${y}`}>
              <rect x={0} y={y - ROAD_WIDTH / 2} width={MAP_WIDTH} height={ROAD_WIDTH} fill="#4a5568" />
              <line x1={0} y1={y} x2={MAP_WIDTH} y2={y} stroke="#718096" strokeWidth={2} strokeDasharray="12 8" />
            </g>
          ))}

          {/* Vertical roads */}
          {VERTICAL_ROADS.map(x => (
            <g key={`vroad-${x}`}>
              <rect x={x - ROAD_WIDTH / 2} y={0} width={ROAD_WIDTH} height={MAP_HEIGHT} fill="#4a5568" />
              <line x1={x} y1={0} x2={x} y2={MAP_HEIGHT} stroke="#718096" strokeWidth={2} strokeDasharray="12 8" />
            </g>
          ))}

          {/* Intersections */}
          {HORIZONTAL_ROADS.map(y =>
            VERTICAL_ROADS.map(x => (
              <circle key={`int-${x}-${y}`} cx={x} cy={y} r={ROAD_WIDTH / 2 + 3} fill="#5a6578" />
            ))
          )}

          {/* Route paths */}
          {Object.entries(routes).map(([vehicleId, route]) => {
            const vehicle = localVehicles.find(v => v.id === vehicleId);
            if (!vehicle || !route.path) return null;
            // For non-emergencies, skip if path is empty
            if (route.path.length === 0 && !route.isEmergency) return null;
            
            const isActive = route.isEmergency && !completedEmergencies.has(route.emergencyId);
            
            return (
              <RoutePath
                key={vehicleId}
                path={route.path}
                currentPos={{ x: vehicle.x, y: vehicle.y }}
                isEmergency={isActive}
                color={getVehicleColor(vehicle.type)}
                destination={route.destination}
              />
            );
          })}

          {/* Emergency destination markers */}
          {Object.entries(routes).map(([vehicleId, route]) => {
            // Show destination marker for active emergencies
            const isActiveEmergency = route.isEmergency && route.destination && !completedEmergencies.has(route.emergencyId);
            if (!isActiveEmergency) return null;
            
            const vehicle = localVehicles.find(v => v.id === vehicleId);
            if (!vehicle || vehicle.status !== 'EMERGENCY') return null;
            
            return (
              <DestinationMarker
                key={`dest-${vehicleId}`}
                x={route.destination.x}
                y={route.destination.y}
                color={getVehicleColor(vehicle.type)}
                label={`🚨 ${vehicle.type} TARGET`}
              />
            );
          })}
        </svg>

        {/* Buildings */}
        {BUILDINGS.map(building => {
          const pos = cellToPixel(building.cellX, building.cellY);
          return (
            <Box
              key={building.id}
              sx={{
                position: 'absolute',
                left: pos.x - 35,
                top: pos.y - 30,
                width: 70,
                height: 60,
                borderRadius: '8px',
                bgcolor: building.color + '25',
                border: `2px solid ${building.color}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: `0 4px 12px ${building.color}30`,
                zIndex: 5,
              }}
            >
              <Typography sx={{ fontSize: '22px', lineHeight: 1 }}>{building.icon}</Typography>
              <Typography sx={{ 
                fontSize: '8px', 
                color: building.color, 
                fontWeight: 'bold',
                textAlign: 'center',
                mt: 0.3,
              }}>
                {building.name}
              </Typography>
            </Box>
          );
        })}

        {/* Vehicles */}
        {localVehicles.map(vehicle => (
          <Vehicle
            key={vehicle.id}
            vehicle={vehicle}
            isEmergency={vehicle.status === 'EMERGENCY'}
            speed={speed}
          />
        ))}
      </Box>

      {/* Legend */}
      <Box sx={{ mt: 1.5, display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#3498db' }} />
          <Typography variant="caption">Normal</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#e74c3c', boxShadow: '0 0 6px #e74c3c' }} />
          <Typography variant="caption">Emergency</Typography>
        </Box>
        <Typography variant="caption" sx={{ color: '#666' }}>
          🚗 Car | 🚑 Ambulance | 🚒 Fire | 🚓 Police
        </Typography>
      </Box>
    </Paper>
  );
}

export default CityMap;
