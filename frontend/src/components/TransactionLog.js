import React from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';

const typeColors = {
  VEHICLE_REGISTERED: '#00d9ff',
  POSITION_UPDATED: '#74b9ff',
  EMERGENCY_DECLARED: '#ff6b6b',
  ROUTE_RESERVED: '#feca57',
  ROUTE_RECALCULATED: '#ff9f43',
  ATTACK_BLOCKED: '#d63031',
  THREAT_ANALYZED: '#a55eea',
  ATTACK_MONITORED: '#f39c12',
  SECURITY_ANALYSIS: '#9b59b6',
};

function TransactionLog({ transactions }) {
  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2 }}>
      <Typography variant="h6" sx={{ color: '#a29bfe', mb: 2 }}>
        🔗 Blockchain Transaction Log
      </Typography>
      <Box
        sx={{
          maxHeight: 200,
          overflow: 'auto',
          bgcolor: '#0f0f23',
          borderRadius: 1,
          p: 1,
          fontFamily: 'monospace',
          fontSize: '0.75rem',
        }}
      >
        {transactions.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            Waiting for transactions...
          </Typography>
        ) : (
          transactions.map((tx) => (
            <Box
              key={tx.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                py: 0.5,
                borderBottom: '1px solid #222',
                '&:last-child': { borderBottom: 'none' },
              }}
            >
              <Typography
                component="span"
                sx={{ color: '#666', fontSize: '0.7rem', minWidth: 80 }}
              >
                {new Date(tx.timestamp).toLocaleTimeString()}
              </Typography>
              <Chip
                label={tx.type}
                size="small"
                sx={{
                  bgcolor: typeColors[tx.type] || '#666',
                  color: '#000',
                  fontSize: '0.65rem',
                  height: 20,
                  fontWeight: 'bold',
                }}
              />
              <Typography
                component="span"
                sx={{ color: '#aaa', fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis' }}
              >
                {tx.data?.id || tx.data?.vehicleId || JSON.stringify(tx.data).slice(0, 50)}
              </Typography>
            </Box>
          ))
        )}
      </Box>
    </Paper>
  );
}

export default TransactionLog;
