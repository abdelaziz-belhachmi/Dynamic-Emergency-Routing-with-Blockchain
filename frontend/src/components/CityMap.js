import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';

const GRID_SIZE = 10;
const CELL_SIZE = 50;

const vehicleIcons = {
  NORMAL: '🚗',
  AMBULANCE: '🚑',
  FIRE: '🚒',
  POLICE: '🚓',
};

const statusColors = {
  FREE: '#2d3436',
  OCCUPIED: '#636e72',
  RESERVED: '#e17055',
  BLOCKED: '#d63031',
};

function CityMap({ vehicles, emergencies, selectedVehicle, onSelectVehicle, onUpdatePosition }) {
  const [hoveredCell, setHoveredCell] = useState(null);

  // Create grid
  const grid = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      grid.push({ row, col, id: `SEG_${row}_${col}` });
    }
  }

  // Get reserved segments from emergencies
  const reservedSegments = new Set();
  emergencies.forEach(e => {
    if (e.reservedSegments) {
      e.reservedSegments.forEach(s => reservedSegments.add(s));
    }
    if (e.route) {
      e.route.forEach(p => reservedSegments.add(`SEG_${p.row}_${p.col}`));
    }
  });

  // Get vehicle at position
  const getVehicleAt = (row, col) => {
    return vehicles.find(v => v.position?.row === row && v.position?.col === col);
  };

  // Handle cell click
  const handleCellClick = (row, col) => {
    const vehicle = getVehicleAt(row, col);
    if (vehicle) {
      onSelectVehicle(vehicle);
    } else if (selectedVehicle) {
      onUpdatePosition(selectedVehicle.id, row, col);
    }
  };

  // Get cell background color
  const getCellColor = (row, col) => {
    const segId = `SEG_${row}_${col}`;
    if (reservedSegments.has(segId)) {
      return statusColors.RESERVED;
    }
    const vehicle = getVehicleAt(row, col);
    if (vehicle) {
      return vehicle.status === 'EMERGENCY' ? '#e17055' : '#0984e3';
    }
    return statusColors.FREE;
  };

  return (
    <Paper
      sx={{
        p: 2,
        bgcolor: 'background.paper',
        borderRadius: 2,
      }}
    >
      <Typography variant="h6" gutterBottom sx={{ color: '#00d9ff' }}>
        🗺️ City Grid Map (10×10)
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Click a vehicle to select it, then click a cell to move it
      </Typography>
      
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${GRID_SIZE}, ${CELL_SIZE}px)`,
          gap: '2px',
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
          
          return (
            <Tooltip
              key={id}
              title={
                vehicle
                  ? `${vehicle.id} (${vehicle.type}) - ${vehicle.status}`
                  : `Row: ${row}, Col: ${col}`
              }
              arrow
            >
              <Box
                onClick={() => handleCellClick(row, col)}
                onMouseEnter={() => setHoveredCell(id)}
                onMouseLeave={() => setHoveredCell(null)}
                sx={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  bgcolor: getCellColor(row, col),
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '24px',
                  border: isSelected
                    ? '3px solid #00d9ff'
                    : isHovered
                    ? '2px solid #00d9ff'
                    : '1px solid #333',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'scale(1.05)',
                    zIndex: 1,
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
      <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 20, height: 20, bgcolor: statusColors.FREE, borderRadius: '4px' }} />
          <Typography variant="caption">Free</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 20, height: 20, bgcolor: '#0984e3', borderRadius: '4px' }} />
          <Typography variant="caption">Vehicle</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 20, height: 20, bgcolor: statusColors.RESERVED, borderRadius: '4px' }} />
          <Typography variant="caption">Reserved/Emergency</Typography>
        </Box>
        {Object.entries(vehicleIcons).map(([type, icon]) => (
          <Box key={type} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography>{icon}</Typography>
            <Typography variant="caption">{type}</Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

export default CityMap;
