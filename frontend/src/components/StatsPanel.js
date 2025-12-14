import React from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';

const statItems = [
  { key: 'totalVehicles', label: 'Vehicles', icon: '🚗', color: '#00d9ff' },
  { key: 'totalEmergencies', label: 'Emergencies', icon: '🚨', color: '#ff6b6b' },
  { key: 'totalReservations', label: 'Reservations', icon: '📍', color: '#feca57' },
  { key: 'totalConflicts', label: 'Conflicts', icon: '⚠️', color: '#ff9f43' },
  { key: 'totalTransactions', label: 'Transactions', icon: '🔗', color: '#a29bfe' },
];

function StatsPanel({ stats }) {
  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2 }}>
      <Typography variant="h6" sx={{ color: '#00d9ff', mb: 2 }}>
        📊 System Statistics
      </Typography>
      <Grid container spacing={1}>
        {statItems.map((item) => (
          <Grid item xs={6} key={item.key}>
            <Box
              sx={{
                p: 1.5,
                bgcolor: 'rgba(255, 255, 255, 0.03)',
                borderRadius: 1,
                textAlign: 'center',
                border: `1px solid ${item.color}22`,
              }}
            >
              <Typography sx={{ fontSize: 24 }}>{item.icon}</Typography>
              <Typography variant="h5" sx={{ color: item.color, fontWeight: 'bold' }}>
                {stats[item.key] || 0}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {item.label}
              </Typography>
            </Box>
          </Grid>
        ))}
        <Grid item xs={12}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1 }}>
            Last Update: {stats.lastUpdate ? new Date(stats.lastUpdate).toLocaleTimeString() : 'N/A'}
          </Typography>
        </Grid>
      </Grid>
    </Paper>
  );
}

export default StatsPanel;
