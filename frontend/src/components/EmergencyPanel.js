import React, { useState } from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';

const emergencyTypes = ['ACCIDENT', 'FIRE', 'MEDICAL', 'CRIME'];
const attackTypes = ['DOUBLE_RESERVATION', 'FAKE_EMERGENCY', 'ROUTE_HIJACK'];

function EmergencyPanel({ vehicles, emergencies, onDeclareEmergency, onSimulateAttack }) {
  const [emergencyDialog, setEmergencyDialog] = useState(false);
  const [attackDialog, setAttackDialog] = useState(false);
  
  const [newEmergency, setNewEmergency] = useState({
    vehicleId: '',
    emergencyType: 'MEDICAL',
    urgencyLevel: 5,
    destinationRow: 0,
    destinationCol: 0,
  });

  const [attack, setAttack] = useState({
    attackType: 'DOUBLE_RESERVATION',
    targetId: '',
  });

  const emergencyVehicles = vehicles.filter(v => v.type !== 'NORMAL');

  const handleDeclare = () => {
    onDeclareEmergency(newEmergency);
    setEmergencyDialog(false);
  };

  const handleAttack = () => {
    onSimulateAttack(attack.attackType, attack.targetId);
    setAttackDialog(false);
  };

  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2, height: '100%' }}>
      <Typography variant="subtitle1" sx={{ color: '#ff6b6b', mb: 1, fontWeight: 'bold' }}>
        🚨 Emergencies ({emergencies.length})
      </Typography>

      {/* Active Emergencies */}
      <Box sx={{ maxHeight: 100, overflow: 'auto', mb: 1.5 }}>
        {emergencies.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No active emergencies
          </Typography>
        ) : (
          emergencies.map((e) => (
            <Box
              key={e.id}
              sx={{
                p: 1,
                mb: 1,
                bgcolor: 'rgba(255, 107, 107, 0.1)',
                borderRadius: 1,
                border: '1px solid rgba(255, 107, 107, 0.3)',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                {e.emergencyType} - Level {e.urgencyLevel}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Vehicle: {e.vehicleId}
              </Typography>
              <Chip
                label={e.status}
                size="small"
                color={e.status === 'ACTIVE' ? 'error' : 'success'}
                sx={{ ml: 1, fontSize: '0.65rem' }}
              />
            </Box>
          ))
        )}
      </Box>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          variant="contained"
          color="error"
          size="small"
          onClick={() => setEmergencyDialog(true)}
          disabled={emergencyVehicles.length === 0}
          fullWidth
        >
          Declare Emergency
        </Button>
      </Box>

      <Divider sx={{ my: 1.5 }} />

      {/* Security Test */}
      <Typography variant="caption" sx={{ color: '#feca57', mb: 0.5, display: 'block', fontWeight: 'bold' }}>
        🔒 Security Test
      </Typography>
      <Button
        variant="outlined"
        size="small"
        onClick={() => setAttackDialog(true)}
        sx={{ borderColor: '#feca57', color: '#feca57', fontSize: '0.7rem', py: 0.5 }}
        fullWidth
      >
        Simulate Attack
      </Button>

      {/* Declare Emergency Dialog */}
      <Dialog open={emergencyDialog} onClose={() => setEmergencyDialog(false)}>
        <DialogTitle sx={{ color: '#ff6b6b' }}>🚨 Declare Emergency</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1, minWidth: 300 }}>
            <TextField
              select
              label="Vehicle"
              value={newEmergency.vehicleId}
              onChange={(e) => setNewEmergency({ ...newEmergency, vehicleId: e.target.value })}
              fullWidth
            >
              {emergencyVehicles.map((v) => (
                <MenuItem key={v.id} value={v.id}>
                  {v.id} ({v.type})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Emergency Type"
              value={newEmergency.emergencyType}
              onChange={(e) => setNewEmergency({ ...newEmergency, emergencyType: e.target.value })}
              fullWidth
            >
              {emergencyTypes.map((type) => (
                <MenuItem key={type} value={type}>{type}</MenuItem>
              ))}
            </TextField>
            <TextField
              type="number"
              label="Urgency Level (1-10)"
              value={newEmergency.urgencyLevel}
              onChange={(e) => setNewEmergency({ ...newEmergency, urgencyLevel: parseInt(e.target.value) })}
              inputProps={{ min: 1, max: 10 }}
              fullWidth
            />
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                select
                label="Destination X (Column)"
                value={newEmergency.destinationCol}
                onChange={(e) => setNewEmergency({ ...newEmergency, destinationCol: parseInt(e.target.value) })}
                fullWidth
                helperText="Left=0 → Right=12"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((val) => (
                  <MenuItem key={val} value={val}>
                    {val} {val === 0 ? '(Left)' : val === 12 ? '(Right)' : ''}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Destination Y (Row)"
                value={newEmergency.destinationRow}
                onChange={(e) => setNewEmergency({ ...newEmergency, destinationRow: parseInt(e.target.value) })}
                fullWidth
                helperText="Top=0 → Bottom=4"
              >
                {[0, 1, 2, 3, 4].map((val) => (
                  <MenuItem key={val} value={val}>
                    {val} {val === 0 ? '(Top)' : val === 4 ? '(Bottom)' : ''}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
            <Typography variant="caption" color="text.secondary">
              💡 Tip: X moves left-right, Y moves top-bottom on the map
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmergencyDialog(false)}>Cancel</Button>
          <Button onClick={handleDeclare} variant="contained" color="error">Declare</Button>
        </DialogActions>
      </Dialog>

      {/* Attack Simulation Dialog */}
      <Dialog open={attackDialog} onClose={() => setAttackDialog(false)}>
        <DialogTitle sx={{ color: '#feca57' }}>⚠️ Simulate Attack</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This demonstrates how the blockchain detects and blocks malicious activities.
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1, minWidth: 300 }}>
            <TextField
              select
              label="Attack Type"
              value={attack.attackType}
              onChange={(e) => setAttack({ ...attack, attackType: e.target.value })}
              fullWidth
            >
              {attackTypes.map((type) => (
                <MenuItem key={type} value={type}>{type}</MenuItem>
              ))}
            </TextField>
            <TextField
              label="Target ID"
              value={attack.targetId}
              onChange={(e) => setAttack({ ...attack, targetId: e.target.value })}
              placeholder="e.g., VEH_AMB_001 or SEG_5_5"
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAttackDialog(false)}>Cancel</Button>
          <Button onClick={handleAttack} variant="contained" sx={{ bgcolor: '#feca57', color: '#000' }}>
            Simulate
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}

export default EmergencyPanel;
