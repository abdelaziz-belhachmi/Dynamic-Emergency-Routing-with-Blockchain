import React, { useState } from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Chip from '@mui/material/Chip';

const vehicleIcons = {
  NORMAL: '🚗',
  AMBULANCE: '🚑',
  FIRE: '🚒',
  POLICE: '🚓',
};

const vehicleTypes = ['NORMAL', 'AMBULANCE', 'FIRE', 'POLICE'];

function VehiclePanel({ vehicles, selectedVehicle, onSelectVehicle, onRegisterVehicle }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    vehicleId: '',
    type: 'AMBULANCE',
    positionRow: 0,
    positionCol: 0,
  });

  const handleSubmit = () => {
    onRegisterVehicle(newVehicle);
    setDialogOpen(false);
    setNewVehicle({
      vehicleId: '',
      type: 'AMBULANCE',
      positionRow: 0,
      positionCol: 0,
    });
  };

  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2, height: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="subtitle1" sx={{ color: '#00d9ff', fontWeight: 'bold' }}>
          🚗 Vehicles ({vehicles.length})
        </Typography>
        <Button
          variant="contained"
          size="small"
          onClick={() => setDialogOpen(true)}
          sx={{ bgcolor: '#00d9ff', '&:hover': { bgcolor: '#00b8d4' }, fontSize: '0.7rem', py: 0.5 }}
        >
          + Add
        </Button>
      </Box>

      <List dense sx={{ maxHeight: 150, overflow: 'auto' }}>
        {vehicles.map((vehicle) => (
          <ListItem
            key={vehicle.id}
            button
            selected={selectedVehicle?.id === vehicle.id}
            onClick={() => onSelectVehicle(vehicle)}
            sx={{
              borderRadius: 1,
              mb: 0.5,
              bgcolor: selectedVehicle?.id === vehicle.id ? 'rgba(0, 217, 255, 0.1)' : 'transparent',
              '&:hover': { bgcolor: 'rgba(0, 217, 255, 0.05)' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36, fontSize: 20 }}>
              {vehicleIcons[vehicle.type]}
            </ListItemIcon>
            <ListItemText
              primary={vehicle.id}
              secondary={`Pos: (${vehicle.position?.row}, ${vehicle.position?.col})`}
            />
            <Chip
              label={vehicle.status}
              size="small"
              color={vehicle.status === 'EMERGENCY' ? 'error' : 'default'}
              sx={{ fontSize: '0.7rem' }}
            />
          </ListItem>
        ))}
      </List>

      {/* Add Vehicle Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
        <DialogTitle>Register New Vehicle</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1, minWidth: 300 }}>
            <TextField
              label="Vehicle ID"
              value={newVehicle.vehicleId}
              onChange={(e) => setNewVehicle({ ...newVehicle, vehicleId: e.target.value })}
              placeholder="e.g., VEH_AMB_002"
              fullWidth
            />
            <TextField
              select
              label="Type"
              value={newVehicle.type}
              onChange={(e) => setNewVehicle({ ...newVehicle, type: e.target.value })}
              fullWidth
            >
              {vehicleTypes.map((type) => (
                <MenuItem key={type} value={type}>
                  {vehicleIcons[type]} {type}
                </MenuItem>
              ))}
            </TextField>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                type="number"
                label="Row"
                value={newVehicle.positionRow}
                onChange={(e) => setNewVehicle({ ...newVehicle, positionRow: parseInt(e.target.value) })}
                inputProps={{ min: 0, max: 9 }}
                fullWidth
              />
              <TextField
                type="number"
                label="Col"
                value={newVehicle.positionCol}
                onChange={(e) => setNewVehicle({ ...newVehicle, positionCol: parseInt(e.target.value) })}
                inputProps={{ min: 0, max: 9 }}
                fullWidth
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">Register</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}

export default VehiclePanel;
