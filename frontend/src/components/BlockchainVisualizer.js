import React, { useState, useEffect } from 'react';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stepper from '@mui/material/Stepper';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import StepContent from '@mui/material/StepContent';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LinearProgress from '@mui/material/LinearProgress';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SecurityIcon from '@mui/icons-material/Security';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import StorageIcon from '@mui/icons-material/Storage';

// Transaction lifecycle steps in Hyperledger Fabric
const FABRIC_STEPS = [
  {
    label: '1. Client Proposal',
    description: 'Application submits transaction proposal to endorsing peers',
    icon: '📤',
    detail: 'SDK sends proposal to peers specified in endorsement policy'
  },
  {
    label: '2. Simulation & Endorsement',
    description: 'Peers simulate transaction and sign endorsement',
    icon: '✍️',
    detail: 'Chaincode executes in isolated container, generates Read/Write set'
  },
  {
    label: '3. Endorsement Collection',
    description: 'Client collects required endorsements',
    icon: '📋',
    detail: 'Policy requires: CityOrg AND (HospitalOrg OR FireOrg OR PoliceOrg)'
  },
  {
    label: '4. Submit to Orderer',
    description: 'Transaction submitted to ordering service (RAFT)',
    icon: '📨',
    detail: 'Orderer batches transactions into blocks using RAFT consensus'
  },
  {
    label: '5. Block Creation',
    description: 'Orderer creates block with transactions',
    icon: '📦',
    detail: 'Block includes: transactions, previous hash, timestamp, signatures'
  },
  {
    label: '6. Block Distribution',
    description: 'Block distributed to all peers on channel',
    icon: '🌐',
    detail: 'Gossip protocol propagates block to all 8 peers across 4 orgs'
  },
  {
    label: '7. Validation & Commit',
    description: 'Peers validate and commit to ledger',
    icon: '✅',
    detail: 'MVCC check, endorsement validation, commit to LevelDB + blockchain'
  }
];

const ORGANIZATIONS = [
  { name: 'CityOrg', icon: '🏛️', peers: ['peer0', 'peer1'], color: '#00d9ff' },
  { name: 'HospitalOrg', icon: '🏥', peers: ['peer0', 'peer1'], color: '#ff6b6b' },
  { name: 'FireOrg', icon: '🚒', peers: ['peer0', 'peer1'], color: '#feca57' },
  { name: 'PoliceOrg', icon: '🚔', peers: ['peer0', 'peer1'], color: '#a29bfe' },
];

function BlockchainVisualizer({ transactions }) {
  const [activeStep, setActiveStep] = useState(-1);
  const [currentTx, setCurrentTx] = useState(null);
  const [blockNumber, setBlockNumber] = useState(100);
  const [isProcessing, setIsProcessing] = useState(false);

  // Simulate transaction flow when new transaction arrives
  useEffect(() => {
    if (transactions.length > 0 && transactions[0] !== currentTx) {
      setCurrentTx(transactions[0]);
      simulateTransactionFlow(transactions[0]);
    }
  }, [transactions]);

  const simulateTransactionFlow = async (tx) => {
    setIsProcessing(true);
    setActiveStep(0);

    for (let i = 0; i <= FABRIC_STEPS.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 400));
      setActiveStep(i);
    }

    setBlockNumber(prev => prev + 1);
    setIsProcessing(false);
  };

  const generateTxId = () => {
    const chars = '0123456789abcdef';
    return Array(64).fill(0).map(() => chars[Math.floor(Math.random() * 16)]).join('');
  };

  const generateBlockHash = () => {
    const chars = '0123456789abcdef';
    return Array(64).fill(0).map(() => chars[Math.floor(Math.random() * 16)]).join('');
  };

  return (
    <Paper sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2 }}>
      <Typography variant="h6" sx={{ color: '#00d9ff', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <SecurityIcon /> Hyperledger Fabric - Blockchain Transaction Flow
      </Typography>

      {/* Network Overview */}
      <Accordion defaultExpanded sx={{ bgcolor: '#1a1a2e', mb: 2 }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#fff' }} />}>
          <Typography sx={{ color: '#feca57', display: 'flex', alignItems: 'center', gap: 1 }}>
            <StorageIcon /> Network: 4 Organizations, 8 Peers, RAFT Orderer
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {ORGANIZATIONS.map((org) => (
              <Paper
                key={org.name}
                sx={{
                  p: 1.5,
                  bgcolor: '#0f0f23',
                  borderLeft: `4px solid ${org.color}`,
                  flex: '1 1 200px',
                }}
              >
                <Typography sx={{ color: org.color, fontWeight: 'bold', mb: 1 }}>
                  {org.icon} {org.name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {org.peers.map((peer) => (
                    <Chip
                      key={peer}
                      label={peer}
                      size="small"
                      icon={<CheckCircleIcon sx={{ color: '#00b894 !important' }} />}
                      sx={{ bgcolor: '#2d3436', color: '#fff', fontSize: '0.7rem' }}
                    />
                  ))}
                </Box>
              </Paper>
            ))}
          </Box>
          <Box sx={{ mt: 2, p: 1.5, bgcolor: '#0f0f23', borderRadius: 1 }}>
            <Typography sx={{ color: '#ff6b6b', fontWeight: 'bold' }}>
              🔗 Channel: routing | Chaincode: DynamicRoutingCC
            </Typography>
            <Typography sx={{ color: '#74b9ff', fontSize: '0.8rem', mt: 0.5 }}>
              Endorsement Policy: AND('CityOrgMSP.peer', OR('HospitalOrgMSP.peer', 'FireOrgMSP.peer', 'PoliceOrgMSP.peer'))
            </Typography>
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Current Transaction */}
      {currentTx && (
        <Accordion defaultExpanded sx={{ bgcolor: '#1a1a2e', mb: 2 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#fff' }} />}>
            <Typography sx={{ color: '#a29bfe', display: 'flex', alignItems: 'center', gap: 1 }}>
              <HowToVoteIcon /> Current Transaction Processing
              {isProcessing && <LinearProgress sx={{ width: 100, ml: 2 }} />}
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ bgcolor: '#0f0f23', p: 2, borderRadius: 1, fontFamily: 'monospace', fontSize: '0.75rem' }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 1 }}>
                <Typography sx={{ color: '#666' }}>Transaction ID:</Typography>
                <Typography sx={{ color: '#00d9ff', wordBreak: 'break-all' }}>{generateTxId()}</Typography>
                
                <Typography sx={{ color: '#666' }}>Function:</Typography>
                <Typography sx={{ color: '#feca57' }}>{currentTx.type}</Typography>
                
                <Typography sx={{ color: '#666' }}>Timestamp:</Typography>
                <Typography sx={{ color: '#fff' }}>{currentTx.timestamp}</Typography>
                
                <Typography sx={{ color: '#666' }}>Channel:</Typography>
                <Typography sx={{ color: '#74b9ff' }}>routing</Typography>
                
                <Typography sx={{ color: '#666' }}>Chaincode:</Typography>
                <Typography sx={{ color: '#74b9ff' }}>DynamicRoutingCC</Typography>
                
                <Typography sx={{ color: '#666' }}>Data:</Typography>
                <Typography sx={{ color: '#dfe6e9', wordBreak: 'break-all' }}>
                  {JSON.stringify(currentTx.data, null, 0)}
                </Typography>
              </Box>
            </Box>

            {/* Transaction Flow Steps */}
            <Box sx={{ mt: 2 }}>
              <Stepper activeStep={activeStep} orientation="vertical">
                {FABRIC_STEPS.map((step, index) => (
                  <Step key={step.label}>
                    <StepLabel
                      StepIconComponent={() => (
                        <Box
                          sx={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            bgcolor: activeStep >= index ? '#00b894' : '#636e72',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '14px',
                          }}
                        >
                          {activeStep > index ? '✓' : step.icon}
                        </Box>
                      )}
                    >
                      <Typography sx={{ color: activeStep >= index ? '#00d9ff' : '#636e72', fontWeight: 'bold' }}>
                        {step.label}
                      </Typography>
                    </StepLabel>
                    <StepContent>
                      <Typography sx={{ color: '#b2bec3', fontSize: '0.85rem' }}>
                        {step.description}
                      </Typography>
                      <Typography sx={{ color: '#636e72', fontSize: '0.75rem', fontStyle: 'italic', mt: 0.5 }}>
                        {step.detail}
                      </Typography>
                      {index === 1 && activeStep >= 1 && (
                        <Box sx={{ mt: 1, p: 1, bgcolor: '#0f0f23', borderRadius: 1, fontSize: '0.7rem' }}>
                          <Typography sx={{ color: '#00b894' }}>✓ peer0.city.smartcity.com - Endorsed</Typography>
                          <Typography sx={{ color: '#00b894' }}>✓ peer0.hospital.smartcity.com - Endorsed</Typography>
                          <Typography sx={{ color: '#636e72' }}>  peer0.fire.smartcity.com - Not required</Typography>
                          <Typography sx={{ color: '#636e72' }}>  peer0.police.smartcity.com - Not required</Typography>
                        </Box>
                      )}
                      {index === 4 && activeStep >= 4 && (
                        <Box sx={{ mt: 1, p: 1, bgcolor: '#0f0f23', borderRadius: 1, fontSize: '0.7rem' }}>
                          <Typography sx={{ color: '#feca57' }}>Block #{blockNumber}</Typography>
                          <Typography sx={{ color: '#74b9ff', wordBreak: 'break-all' }}>
                            Previous Hash: {generateBlockHash().slice(0, 32)}...
                          </Typography>
                          <Typography sx={{ color: '#74b9ff', wordBreak: 'break-all' }}>
                            Block Hash: {generateBlockHash().slice(0, 32)}...
                          </Typography>
                        </Box>
                      )}
                    </StepContent>
                  </Step>
                ))}
              </Stepper>
            </Box>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Committed Blocks */}
      <Accordion sx={{ bgcolor: '#1a1a2e' }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#fff' }} />}>
          <Typography sx={{ color: '#00b894', display: 'flex', alignItems: 'center', gap: 1 }}>
            📦 Committed Blocks (Latest: #{blockNumber})
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {Array.from({ length: Math.min(10, blockNumber - 95) }, (_, i) => blockNumber - i).map((num) => (
              <Paper
                key={num}
                sx={{
                  p: 1,
                  bgcolor: '#0f0f23',
                  borderRadius: 1,
                  minWidth: 80,
                  textAlign: 'center',
                  border: num === blockNumber ? '2px solid #00b894' : '1px solid #2d3436',
                }}
              >
                <Typography sx={{ color: '#feca57', fontWeight: 'bold', fontSize: '0.9rem' }}>
                  #{num}
                </Typography>
                <Typography sx={{ color: '#636e72', fontSize: '0.65rem' }}>
                  {Math.floor(Math.random() * 3) + 1} txs
                </Typography>
              </Paper>
            ))}
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Recent Transactions List */}
      <Box sx={{ mt: 2 }}>
        <Typography variant="subtitle2" sx={{ color: '#a29bfe', mb: 1 }}>
          📜 Recent Validated Transactions
        </Typography>
        <Box
          sx={{
            maxHeight: 150,
            overflow: 'auto',
            bgcolor: '#0f0f23',
            borderRadius: 1,
            p: 1,
            fontFamily: 'monospace',
            fontSize: '0.7rem',
          }}
        >
          {transactions.slice(0, 10).map((tx, idx) => (
            <Box
              key={tx.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                py: 0.5,
                borderBottom: '1px solid #222',
              }}
            >
              <CheckCircleIcon sx={{ color: '#00b894', fontSize: 14 }} />
              <Typography sx={{ color: '#636e72', minWidth: 70 }}>
                {new Date(tx.timestamp).toLocaleTimeString()}
              </Typography>
              <Chip
                label={tx.type.replace(/_/g, ' ')}
                size="small"
                sx={{ bgcolor: '#2d3436', color: '#00d9ff', fontSize: '0.6rem', height: 18 }}
              />
              <Typography sx={{ color: '#74b9ff', fontSize: '0.65rem' }}>
                Block #{blockNumber - idx}
              </Typography>
              <Typography sx={{ color: '#666', fontSize: '0.6rem', ml: 'auto' }}>
                tx: {generateTxId().slice(0, 16)}...
              </Typography>
            </Box>
          ))}
          {transactions.length === 0 && (
            <Typography sx={{ color: '#636e72' }}>
              No transactions yet. Register a vehicle or declare an emergency to see blockchain activity.
            </Typography>
          )}
        </Box>
      </Box>
    </Paper>
  );
}

export default BlockchainVisualizer;
