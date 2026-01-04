import React from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

const statItems = [
  { key: 'totalVehicles', label: 'Vehicles', icon: '🚗', color: '#00d9ff' },
  { key: 'totalEmergencies', label: 'Emergencies', icon: '🚨', color: '#ff6b6b' },
  { key: 'totalReservations', label: 'Reservations', icon: '📍', color: '#feca57' },
  { key: 'totalConflicts', label: 'Conflicts', icon: '⚠️', color: '#ff9f43' },
  { key: 'totalTransactions', label: 'Transactions', icon: '🔗', color: '#a29bfe' },
];

function StatsPanel({ stats }) {
  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2, height: '100%' }}>
      <Typography variant="subtitle1" sx={{ color: '#00d9ff', mb: 1.5, fontWeight: 'bold' }}>
        📊 System Statistics
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {statItems.map((item) => (
          <Box
            key={item.key}
            sx={{
              flex: '1 1 80px',
              minWidth: 70,
              p: 1,
              bgcolor: 'rgba(255, 255, 255, 0.03)',
              borderRadius: 1,
              textAlign: 'center',
              border: `1px solid ${item.color}22`,
            }}
          >
            <Typography sx={{ fontSize: 18, lineHeight: 1 }}>{item.icon}</Typography>
            <Typography variant="h6" sx={{ color: item.color, fontWeight: 'bold', lineHeight: 1.2 }}>
              {stats[item.key] || 0}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
              {item.label}
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1, fontSize: '0.65rem' }}>
        Last Update: {stats.lastUpdate ? new Date(stats.lastUpdate).toLocaleTimeString() : new Date().toLocaleTimeString()}
      </Typography>
    </Paper>
  );
}

export default StatsPanel;
