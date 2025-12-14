import React from 'react';
import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';

function Layout({ children }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static" sx={{ background: 'linear-gradient(90deg, #16213e 0%, #1a1a2e 100%)' }}>
        <Toolbar>
          <LocalShippingIcon sx={{ mr: 2, color: '#00d9ff' }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            🏙️ Smart City - Dynamic Emergency Routing
          </Typography>
          <Typography variant="body2" sx={{ color: '#888' }}>
            Powered by Hyperledger Fabric
          </Typography>
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ flexGrow: 1, bgcolor: 'background.default' }}>
        {children}
      </Box>
      <Box
        component="footer"
        sx={{
          py: 1,
          px: 2,
          mt: 'auto',
          bgcolor: 'background.paper',
          textAlign: 'center',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Smart City Emergency Routing System © 2025 | 4 Organizations | Blockchain Secured
        </Typography>
      </Box>
    </Box>
  );
}

export default Layout;
