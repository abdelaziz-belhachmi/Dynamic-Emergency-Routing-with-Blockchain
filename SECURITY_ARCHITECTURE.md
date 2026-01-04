# LLM Security Operations Center Architecture

## Smart City Emergency Routing System: Security Monitoring with Local LLM

This document explains how the Security Operations Center (SOC), enhanced with artificial intelligence, monitors, analyzes, and blocks attacks in the blockchain smart city traffic routing system.

---

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND (React)                                   │
│                         http://localhost:3001                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌──────────────────┐   │
│  │  City Map   │  │  Vehicles   │  │ Emergencies │  │  SOC Security   │   │
│  │   Panel     │  │   Panel     │  │    Panel    │  │     Panel        │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ WebSocket + REST API
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          BACKEND (Node.js)                                   │
│                         http://localhost:3000                                │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     Security Middleware                              │   │
│  │           (All requests pass through SOC monitoring)                 │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                      │                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌──────────────────┐   │
│  │  Vehicles   │  │ Emergencies │  │   Routing   │  │    Security      │   │
│  │   Routes    │  │   Routes    │  │   Routes    │  │     Routes       │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └──────────────────┘   │
│                                      │                        │              │
│                                      │                        ▼              │
│                          ┌───────────────────────────────────────────┐      │
│                          │      Ollama Security Service              │      │
│                          │    (ollamaSecurity.js)                    │      │
│                          │                                           │      │
│                          │  * LLM Threat Analysis                    │      │
│                          │  * Rule Based Scoring                     │      │
│                          │  * Blocking Decisions                     │      │
│                          │  * Threat Logging                         │      │
│                          └───────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────────────────┘
           │                                              │
           │                                              │
           ▼                                              ▼
┌─────────────────────────┐              ┌─────────────────────────────────────┐
│   HYPERLEDGER FABRIC    │              │         OLLAMA LLM                  │
│   Blockchain Network    │              │    http://localhost:11434           │
│                         │              │                                     │
│  * Immutable Ledger     │              │  * qwen2:0.5b Model                 │
│  * Smart Contracts      │              │  * GPU Acceleration (Quadro M2200) │
│  * Attack Logs          │              │  * Threat Classification            │
│  * Consensus Validation │              │  * Real Time Analysis               │
└─────────────────────────┘              └─────────────────────────────────────┘
```

---

## Attack Flow: How an Attack is Detected and Blocked

### Step by Step Flow

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│   ATTACKER   │ ──── │   FRONTEND   │ ──── │   BACKEND    │ ──── │  LLM (SOC)   │
│              │      │              │      │              │      │              │
│ Simulate     │      │ Send attack  │      │ Intercept    │      │ Analyze      │
│ Attack       │      │ request      │      │ request      │      │ threat       │
└──────────────┘      └──────────────┘      └──────────────┘      └──────────────┘
                                                   │
                                                   ▼
                            ┌──────────────────────────────────────────────────┐
                            │              DECISION MATRIX                      │
                            │                                                   │
                            │  Threat Level >= 0.8  ->  BLOCK (CRITICAL)       │
                            │  Threat Level >= 0.6  ->  BLOCK (HIGH)           │
                            │  Threat Level >= 0.4  ->  MONITOR (MEDIUM)       │
                            │  Threat Level <  0.4  ->  ALLOW (LOW)            │
                            └──────────────────────────────────────────────────┘
                                                   │
                                                   ▼
                            ┌──────────────────────────────────────────────────┐
                            │              IF BLOCKED                           │
                            │                                                   │
                            │  1. Log to Blockchain (immutable record)         │
                            │  2. Emit WebSocket event to all clients          │
                            │  3. Update SOC Dashboard                         │
                            │  4. Return block reason to attacker              │
                            └──────────────────────────────────────────────────┘
```

---

## Attack Types Supported

| Attack Type | Description | Default Threat Level | LLM Analysis |
|-------------|-------------|---------------------|--------------|
| `DOUBLE_RESERVATION` | Attempting to reserve the same route segment twice (DoS attack) | 0.7 | Analyzed for frequency and pattern |
| `FAKE_EMERGENCY` | Falsely declaring emergency to get priority routing | 0.9 | High priority - immediately blocked |
| `ROUTE_HIJACK` | Unauthorized modification of reserved routes | 0.85 | Checked against permissions |
| `INJECTION` | Malicious data injection attempt | 0.95 | Scanned for SQL/XSS patterns |
| `BRUTE_FORCE` | Repeated unauthorized access attempts | 0.8 | Rate limiting applied |
| `ANOMALY` | Unusual traffic pattern detected | 0.5 | Deep analysis by LLM |

---

## LLM Analysis Process

### 1. Prompt Construction
When an attack is detected, the system constructs a security prompt:

```
SOC Alert: {ATTACK_TYPE} attack on {TARGET_ID}.
Attack types: DOUBLE_RESERVATION=DoS, FAKE_EMERGENCY=fraud, ROUTE_HIJACK=unauthorized access.
Rate threat 0.0-1.0. Reply: THREAT_LEVEL: X.X | ACTION: BLOCK/MONITOR/ALLOW | REASON: brief
```

### 2. LLM Processing
- **Model**: phi3:mini (3.8B parameters)
- **GPU**: Quadro M2200 (4GB VRAM) - 81% GPU / 19% CPU
- **Response Time**: 3-10 seconds
- **Output Tokens**: 150 (concise for speed)

### 3. Threat Level Extraction
The system extracts threat level from LLM response using:
1. Explicit score parsing (e.g., "THREAT_LEVEL: 0.9")
2. Keyword scoring (fallback):
   - High threat words: `critical`, `severe`, `malicious`, `attack`, `exploit`
   - Medium threat words: `suspicious`, `anomaly`, `unusual`, `warning`
   - Low threat words: `safe`, `normal`, `legitimate`, `authorized`

### 4. Combined Scoring
```javascript
finalThreatLevel = (llmThreatLevel * 0.6) + (ruleScore * 0.4)
```

---

## Key Files

| File | Purpose |
|------|---------|
| `backend/src/services/ollamaSecurity.js` | Main SOC service - LLM integration, threat analysis |
| `backend/src/routes/security.js` | Security API endpoints |
| `backend/src/routes/system.js` | Attack simulation endpoint (enhanced with LLM) |
| `frontend/src/components/SecurityPanel.js` | SOC Dashboard UI |
| `chaincode/lib/dynamicRouting.js` | Blockchain smart contract with attack logging |

---

## API Endpoints

### Security Monitoring API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/security/status` | Check LLM connection status |
| `GET` | `/api/security/dashboard` | Get SOC dashboard data |
| `GET` | `/api/security/threats?minutes=60` | Get threat log |
| `POST` | `/api/security/analyze` | Analyze attack with LLM |
| `POST` | `/api/system/attack` | Simulate attack (goes through LLM) |

### Example: Check Security Status
```bash
curl http://localhost:3000/api/security/status
```
Response:
```json
{
  "ollamaConnected": true,
  "model": "phi3:mini",
  "mode": "LLM_ACTIVE",
  "message": "Ollama LLM is active and monitoring threats"
}
```

### Example: Simulate Attack
```bash
curl -X POST http://localhost:3000/api/system/attack \
  -H "Content-Type: application/json" \
  -d '{"attackType": "FAKE_EMERGENCY", "targetId": "VEH_AMB_001"}'
```
Response:
```json
{
  "attackType": "FAKE_EMERGENCY",
  "targetId": "VEH_AMB_001",
  "blocked": true,
  "reason": "FAKE_EMERGENCY attack detected and blocked",
  "llmAnalysis": {
    "threatLevel": 0.9,
    "analysis": "THREAT_LEVEL: 0.9 | ACTION: BLOCK | High severity fraud attempt",
    "decision": {
      "action": "BLOCK",
      "reason": "High threat level - immediate blocking required",
      "alertLevel": "CRITICAL"
    },
    "usedLLM": true,
    "confidence": 0.9
  }
}
```

---

## Running the System

### Start Everything (including LLM)
```bash
./start.sh
```

This will:
1. Check and start Docker
2. Start Ollama LLM server
3. Preload qwen2:0.5b model
4. Start Hyperledger Fabric network
5. Deploy smart contracts
6. Start backend API
7. Start frontend

### Stop Everything
```bash
./stop.sh
```

---

## Frontend Security Panel

The SOC Security Panel displays:

1. **LLM Status Badge**: Shows if AI monitoring is active
2. **Threat Statistics**: Blocked, Monitored, Allowed counts
3. **Alert Breakdown**: Critical, High, Medium, Low
4. **Attack Simulation Button**: Test the security system
5. **Recent Threats List**: Last analyzed threats with details
6. **LLM Analysis Results**: Threat level, decision, reasoning

---

## Blockchain Integration

When an attack is blocked:

1. **Smart Contract** (`SimulateAttack` function) logs the attack
2. **Immutable Record** stored on Hyperledger Fabric
3. **Event Emitted** (`AttackBlocked`) to all subscribers
4. **Statistics Updated** (totalConflicts, totalTransactions)

This creates an audit trail that cannot be tampered with.

---

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama server URL |
| `OLLAMA_MODEL` | `phi3:mini` | LLM model to use |
| `FORCE_MOCK_MODE` | `false` | Run without blockchain |

### Security Thresholds

```javascript
thresholds: {
    maxRequestsPerMinute: 100,
    maxFailedAttempts: 5,
    suspiciousPatternScore: 7,
    llmThreatThreshold: 0.7
}
```

---

## Performance

| Metric | Value |
|--------|-------|
| LLM Model | qwen2:0.5b (0.5B params) |
| GPU | Quadro M2200 (4GB VRAM) |
| GPU/CPU Split | 81% / 19% |
| Average Response | 4-10 seconds |
| Timeout | 5 minutes (generous for demos) |

---

## For Professor Demo

1. **Open**: http://localhost:3001
2. **Look for**: "SOC Security Monitor" panel (right side)
3. **Click**: "Simulate Attack" button
4. **Select**: Attack type (e.g., FAKE_EMERGENCY)
5. **Enter**: Target ID (e.g., VEH_AMB_001)
6. **Click**: "Analyze and Simulate"
7. **Watch**: 
   - LLM analyzes the threat
   - Threat level bar fills up
   - Decision is made (BLOCK/MONITOR)
   - Toast notification appears
   - Transaction logged to blockchain

---

## Summary

This system demonstrates:

- **Local LLM Integration** (Ollama with qwen2)
- **Real Time Threat Analysis** (GPU accelerated)
- **Intelligent Blocking Decisions** (AI plus Rules)
- **Blockchain Audit Trail** (Hyperledger Fabric)
- **SOC Dashboard** (React frontend)
- **WebSocket Events** (Real time updates)

The combination of AI threat analysis with blockchain immutability creates a robust security monitoring system for the smart city infrastructure.
