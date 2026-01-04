import React, { useState, useEffect } from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import api from '../services/api';

const attackTypes = [
  { value: 'DOUBLE_RESERVATION', label: '🔄 Double Reservation', desc: 'Attempt to reserve same route twice' },
  { value: 'FAKE_EMERGENCY', label: '🚨 Fake Emergency', desc: 'False emergency declaration' },
  { value: 'ROUTE_HIJACK', label: '🛣️ Route Hijack', desc: 'Unauthorized route modification' },
  { value: 'INJECTION', label: '💉 Injection Attack', desc: 'Malicious data injection' },
  { value: 'BRUTE_FORCE', label: '🔨 Brute Force', desc: 'Repeated unauthorized access' },
];

function SecurityPanel({ onAttackResult }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [llmStatus, setLlmStatus] = useState(null);
  const [attackDialog, setAttackDialog] = useState(false);
  const [attack, setAttack] = useState({
    attackType: 'DOUBLE_RESERVATION',
    targetId: 'VEH_AMB_001',
  });
  const [lastAnalysis, setLastAnalysis] = useState(null);

  // Fetch SOC dashboard data
  const fetchDashboard = async () => {
    try {
      const response = await api.get('/security/dashboard');
      setDashboard(response.data);
    } catch (error) {
      console.error('Failed to fetch security dashboard:', error);
    }
    setLoading(false);
  };

  // Check LLM status
  const checkLLMStatus = async () => {
    try {
      const response = await api.get('/security/status');
      setLlmStatus(response.data);
    } catch (error) {
      setLlmStatus({ ollamaConnected: false, mode: 'OFFLINE' });
    }
  };

  useEffect(() => {
    fetchDashboard();
    checkLLMStatus();
    const interval = setInterval(fetchDashboard, 10000);
    return () => clearInterval(interval);
  }, []);

  // Simulate attack with LLM analysis
  const handleSimulateAttack = async () => {
    setAnalyzing(true);
    setAttackDialog(false);
    
    try {
      const response = await api.post('/system/attack', {
        attackType: attack.attackType,
        targetId: attack.targetId
      });
      
      setLastAnalysis(response.data);
      if (onAttackResult) {
        onAttackResult(response.data);
      }
      fetchDashboard();
    } catch (error) {
      console.error('Attack simulation failed:', error);
    }
    
    setAnalyzing(false);
  };

  const getThreatColor = (level) => {
    if (level >= 0.8) return '#ff4757';
    if (level >= 0.6) return '#ffa502';
    if (level >= 0.4) return '#fffa65';
    return '#2ed573';
  };

  const getAlertColor = (level) => {
    const colors = {
      CRITICAL: 'error',
      HIGH: 'warning',
      MEDIUM: 'info',
      LOW: 'success'
    };
    return colors[level] || 'default';
  };

  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2, height: '100%' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" sx={{ color: '#a55eea' }}>
          🛡️ SOC Security Monitor
        </Typography>
        <Chip
          label={llmStatus?.ollamaConnected ? '🤖 LLM Active' : '⚙️ Rule-based'}
          size="small"
          color={llmStatus?.ollamaConnected ? 'success' : 'warning'}
        />
      </Box>

      {/* LLM Status */}
      {llmStatus && (
        <Alert 
          severity={llmStatus.ollamaConnected ? 'success' : 'info'} 
          sx={{ mb: 2, py: 0.5 }}
        >
          {llmStatus.ollamaConnected 
            ? `🤖 Ollama ${llmStatus.model} monitoring threats with AI`
            : '⚙️ Using rule-based threat detection (start Ollama for AI analysis)'}
        </Alert>
      )}

      {/* Quick Stats */}
      {dashboard && (
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
            <Chip
              label={`🚨 ${dashboard.summary.last24h.blocked} Blocked`}
              size="small"
              color="error"
              variant="outlined"
            />
            <Chip
              label={`👁️ ${dashboard.summary.last24h.monitored} Monitored`}
              size="small"
              color="warning"
              variant="outlined"
            />
            <Chip
              label={`✅ ${dashboard.summary.last24h.allowed} Allowed`}
              size="small"
              color="success"
              variant="outlined"
            />
          </Box>
          
          {/* Alert Breakdown */}
          <Box sx={{ display: 'flex', gap: 0.5, mt: 1 }}>
            {dashboard.summary.alertBreakdown.critical > 0 && (
              <Chip label={`${dashboard.summary.alertBreakdown.critical} CRITICAL`} size="small" color="error" />
            )}
            {dashboard.summary.alertBreakdown.high > 0 && (
              <Chip label={`${dashboard.summary.alertBreakdown.high} HIGH`} size="small" color="warning" />
            )}
          </Box>
        </Box>
      )}

      <Divider sx={{ my: 2 }} />

      {/* Attack Simulation */}
      <Typography variant="subtitle2" sx={{ color: '#feca57', mb: 1 }}>
        🎯 Threat Simulation (LLM Analyzed)
      </Typography>
      
      <Button
        variant="contained"
        size="small"
        onClick={() => setAttackDialog(true)}
        disabled={analyzing}
        fullWidth
        sx={{ 
          bgcolor: '#a55eea', 
          '&:hover': { bgcolor: '#8854d0' },
          mb: 2
        }}
      >
        {analyzing ? <CircularProgress size={20} /> : '🔬 Simulate Attack'}
      </Button>

      {/* Last Analysis Result */}
      {lastAnalysis && (
        <Box sx={{ 
          p: 1.5, 
          bgcolor: 'rgba(165, 94, 234, 0.1)', 
          borderRadius: 1,
          border: '1px solid rgba(165, 94, 234, 0.3)',
          mb: 2
        }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            📊 Last LLM Analysis
          </Typography>
          
          {lastAnalysis.llmAnalysis && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="caption">Threat Level:</Typography>
                <Box sx={{ flexGrow: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={lastAnalysis.llmAnalysis.threatLevel * 100}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      bgcolor: 'rgba(255,255,255,0.1)',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: getThreatColor(lastAnalysis.llmAnalysis.threatLevel)
                      }
                    }}
                  />
                </Box>
                <Typography variant="caption" sx={{ 
                  color: getThreatColor(lastAnalysis.llmAnalysis.threatLevel),
                  fontWeight: 'bold'
                }}>
                  {(lastAnalysis.llmAnalysis.threatLevel * 100).toFixed(0)}%
                </Typography>
              </Box>
              
              <Chip
                label={lastAnalysis.blocked ? '🚫 BLOCKED' : '👁️ MONITORED'}
                size="small"
                color={lastAnalysis.blocked ? 'error' : 'warning'}
                sx={{ mb: 1 }}
              />
              
              {lastAnalysis.llmAnalysis.usedLLM && (
                <Chip
                  label="🤖 AI Analyzed"
                  size="small"
                  variant="outlined"
                  sx={{ ml: 1, mb: 1 }}
                />
              )}
              
              <Typography variant="caption" display="block" sx={{ mt: 1, color: 'text.secondary' }}>
                {lastAnalysis.llmAnalysis.decision?.reason || lastAnalysis.reason}
              </Typography>
              
              {lastAnalysis.llmAnalysis.analysis && (
                <Box sx={{ 
                  mt: 1, 
                  p: 1, 
                  bgcolor: 'rgba(0,0,0,0.2)', 
                  borderRadius: 1,
                  maxHeight: 100,
                  overflow: 'auto'
                }}>
                  <Typography variant="caption" sx={{ fontFamily: 'monospace', fontSize: '0.7rem' }}>
                    {lastAnalysis.llmAnalysis.analysis.substring(0, 300)}
                    {lastAnalysis.llmAnalysis.analysis.length > 300 && '...'}
                  </Typography>
                </Box>
              )}
            </>
          )}
        </Box>
      )}

      {/* Recent Threats */}
      {dashboard?.recentThreats?.length > 0 && (
        <>
          <Typography variant="subtitle2" sx={{ color: '#ff6b6b', mb: 1 }}>
            📋 Recent Threats ({dashboard.recentThreats.length})
          </Typography>
          <Box sx={{ maxHeight: 150, overflow: 'auto' }}>
            {dashboard.recentThreats.slice(0, 5).map((threat, idx) => (
              <Box
                key={threat.id || idx}
                sx={{
                  p: 1,
                  mb: 0.5,
                  bgcolor: 'rgba(255, 107, 107, 0.1)',
                  borderRadius: 1,
                  borderLeft: `3px solid ${getThreatColor(threat.finalThreatLevel)}`
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                    {threat.attackData?.attackType}
                  </Typography>
                  <Chip
                    label={threat.decision?.alertLevel}
                    size="small"
                    color={getAlertColor(threat.decision?.alertLevel)}
                    sx={{ fontSize: '0.6rem', height: 18 }}
                  />
                </Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Target: {threat.attackData?.targetId}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}

      {/* Attack Dialog */}
      <Dialog open={attackDialog} onClose={() => setAttackDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ color: '#a55eea' }}>
          🔬 Simulate Security Threat
        </DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            The LLM will analyze this threat in real-time and decide whether to block it based on AI-powered threat assessment.
          </Alert>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              select
              label="Attack Type"
              value={attack.attackType}
              onChange={(e) => setAttack({ ...attack, attackType: e.target.value })}
              fullWidth
            >
              {attackTypes.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  <Box>
                    <Typography>{type.label}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {type.desc}
                    </Typography>
                  </Box>
                </MenuItem>
              ))}
            </TextField>
            
            <TextField
              label="Target ID"
              value={attack.targetId}
              onChange={(e) => setAttack({ ...attack, targetId: e.target.value })}
              placeholder="e.g., VEH_AMB_001, SEG_5_5"
              fullWidth
              helperText="Enter a vehicle ID (VEH_*) or segment ID (SEG_*)"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAttackDialog(false)}>Cancel</Button>
          <Button 
            onClick={handleSimulateAttack} 
            variant="contained"
            sx={{ bgcolor: '#a55eea' }}
          >
            🤖 Analyze & Simulate
          </Button>
        </DialogActions>
      </Dialog>

      {loading && <LinearProgress sx={{ mt: 2 }} />}
    </Paper>
  );
}

export default SecurityPanel;
