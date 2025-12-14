#!/bin/bash

#######################################################################
#  Smart City Emergency Routing - START SCRIPT
#  This script starts the entire system:
#  - Hyperledger Fabric network (Docker containers)
#  - Backend API (Node.js)
#  - Frontend (React)
#######################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Add Fabric binaries to PATH
export PATH="$SCRIPT_DIR/bin:$PATH"
export FABRIC_CFG_PATH="$SCRIPT_DIR/network"

echo -e "${CYAN}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║       Smart City Emergency Routing - Starting System          ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Function to print status
print_status() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${BLUE}[i]${NC} $1"
}

# Check if Docker is running
check_docker() {
    # Try without sudo first, then with sudo
    if docker info > /dev/null 2>&1; then
        print_status "Docker is running"
        export DOCKER_CMD="docker"
        export DOCKER_COMPOSE_CMD="docker compose"
    elif sudo docker info > /dev/null 2>&1; then
        print_status "Docker is running (using sudo)"
        export DOCKER_CMD="sudo docker"
        export DOCKER_COMPOSE_CMD="sudo docker compose"
    else
        print_error "Docker is not running. Please start Docker first."
        print_info "Try: sudo systemctl start docker"
        exit 1
    fi
}

# Check if crypto materials exist
check_crypto() {
    if [ ! -d "$SCRIPT_DIR/network/crypto-config" ]; then
        print_warning "Crypto materials not found. Generating..."
        cd "$SCRIPT_DIR/network"
        "$SCRIPT_DIR/bin/cryptogen" generate --config=crypto-config.yaml --output=crypto-config
        print_status "Crypto materials generated"
    fi
}

# Check if channel artifacts exist
check_channel_artifacts() {
    if [ ! -f "$SCRIPT_DIR/network/channel-artifacts/routing.block" ]; then
        print_warning "Channel artifacts not found. Generating..."
        cd "$SCRIPT_DIR/network"
        mkdir -p channel-artifacts
        
        export FABRIC_CFG_PATH="$SCRIPT_DIR/network"
        
        "$SCRIPT_DIR/bin/configtxgen" -profile SmartCityGenesis -channelID system-channel -outputBlock ./channel-artifacts/genesis.block
        "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputBlock ./channel-artifacts/routing.block -channelID routing
        "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/CityOrgMSPanchors.tx -channelID routing -asOrg CityOrgMSP
        "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/HospitalOrgMSPanchors.tx -channelID routing -asOrg HospitalOrgMSP
        "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/FireOrgMSPanchors.tx -channelID routing -asOrg FireOrgMSP
        "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/PoliceOrgMSPanchors.tx -channelID routing -asOrg PoliceOrgMSP
        
        print_status "Channel artifacts generated"
    fi
}

# Start Fabric network
start_fabric_network() {
    print_info "Starting Hyperledger Fabric network..."
    cd "$SCRIPT_DIR/network"
    
    # Stop any existing containers
    $DOCKER_COMPOSE_CMD down --volumes --remove-orphans 2>/dev/null || true
    
    # Remove old chaincode containers
    $DOCKER_CMD rm -f $($DOCKER_CMD ps -a | grep "dev-peer" | awk '{print $1}') 2>/dev/null || true
    
    # Start containers
    $DOCKER_COMPOSE_CMD up -d
    
    print_status "Docker containers started"
    
    # Wait for containers to be ready
    print_info "Waiting for containers to be ready (30s)..."
    sleep 30
    
    # Check container status
    print_info "Container status:"
    $DOCKER_COMPOSE_CMD ps
}

# Create channel and join peers
setup_channel() {
    print_info "Setting up channel..."
    cd "$SCRIPT_DIR/network"
    
    # Execute channel creation script in CLI container
    $DOCKER_CMD exec cli /bin/bash -c "chmod +x /opt/gopath/src/github.com/hyperledger/fabric/peer/scripts/create-channel.sh && /opt/gopath/src/github.com/hyperledger/fabric/peer/scripts/create-channel.sh" 2>&1 || {
        print_warning "Channel may already exist or there was an issue. Continuing..."
    }
    
    print_status "Channel setup complete"
}

# Deploy chaincode
deploy_chaincode() {
    print_info "Deploying chaincode..."
    cd "$SCRIPT_DIR/network"
    
    $DOCKER_CMD exec cli /bin/bash -c "chmod +x /opt/gopath/src/github.com/hyperledger/fabric/peer/scripts/deploy-chaincode.sh && /opt/gopath/src/github.com/hyperledger/fabric/peer/scripts/deploy-chaincode.sh" 2>&1 || {
        print_warning "Chaincode may already be deployed. Continuing..."
    }
    
    print_status "Chaincode deployment complete"
}

# Setup wallet for backend
setup_wallet() {
    print_info "Setting up wallet for backend..."
    
    WALLET_DIR="$SCRIPT_DIR/backend/wallet"
    mkdir -p "$WALLET_DIR"
    
    # Create identity file from crypto materials
    CERT_PATH="$SCRIPT_DIR/network/crypto-config/peerOrganizations/city.smartcity.com/users/Admin@city.smartcity.com/msp/signcerts/Admin@city.smartcity.com-cert.pem"
    KEY_DIR="$SCRIPT_DIR/network/crypto-config/peerOrganizations/city.smartcity.com/users/Admin@city.smartcity.com/msp/keystore"
    
    if [ -f "$CERT_PATH" ] && [ -d "$KEY_DIR" ]; then
        KEY_FILE=$(ls "$KEY_DIR" | head -1)
        
        # Create wallet identity
        cat > "$WALLET_DIR/appUser.id" << EOF
{
    "credentials": {
        "certificate": "$(cat "$CERT_PATH" | awk 'NF {sub(/\r/, ""); printf "%s\\n",$0;}')",
        "privateKey": "$(cat "$KEY_DIR/$KEY_FILE" | awk 'NF {sub(/\r/, ""); printf "%s\\n",$0;}')"
    },
    "mspId": "CityOrgMSP",
    "type": "X.509",
    "version": 1
}
EOF
        print_status "Wallet identity created"
    else
        print_warning "Crypto materials not found. Backend will run in mock mode."
    fi
}

# Start backend
start_backend() {
    print_info "Starting backend API..."
    cd "$SCRIPT_DIR/backend"
    
    # Kill any existing backend process
    pkill -f "node src/server.js" 2>/dev/null || true
    
    # Start backend in background
    nohup npm start > "$SCRIPT_DIR/backend/logs/backend.log" 2>&1 &
    BACKEND_PID=$!
    echo $BACKEND_PID > "$SCRIPT_DIR/backend/backend.pid"
    
    print_status "Backend started (PID: $BACKEND_PID)"
    print_info "Backend logs: $SCRIPT_DIR/backend/logs/backend.log"
}

# Start frontend
start_frontend() {
    print_info "Starting frontend..."
    cd "$SCRIPT_DIR/frontend"
    
    # Kill any existing frontend process
    pkill -f "react-scripts start" 2>/dev/null || true
    
    # Start frontend in background
    nohup npm start > "$SCRIPT_DIR/frontend/frontend.log" 2>&1 &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > "$SCRIPT_DIR/frontend/frontend.pid"
    
    print_status "Frontend started (PID: $FRONTEND_PID)"
    print_info "Frontend logs: $SCRIPT_DIR/frontend/frontend.log"
}

# Wait for services
wait_for_services() {
    print_info "Waiting for services to be ready..."
    
    # Wait for backend
    for i in {1..30}; do
        if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
            print_status "Backend is ready"
            break
        fi
        sleep 1
    done
    
    # Wait for frontend
    print_info "Frontend is starting on port 3001..."
    sleep 5
}

#######################################################################
# Main execution
#######################################################################

echo ""
echo -e "${BLUE}=== Step 1/7: Checking Docker ===${NC}"
check_docker

echo ""
echo -e "${BLUE}=== Step 2/7: Checking crypto materials ===${NC}"
check_crypto

echo ""
echo -e "${BLUE}=== Step 3/7: Checking channel artifacts ===${NC}"
check_channel_artifacts

echo ""
echo -e "${BLUE}=== Step 4/7: Starting Fabric network ===${NC}"
start_fabric_network

echo ""
echo -e "${BLUE}=== Step 5/7: Setting up channel ===${NC}"
setup_channel

echo ""
echo -e "${BLUE}=== Step 6/7: Deploying chaincode ===${NC}"
deploy_chaincode

echo ""
echo -e "${BLUE}=== Step 7/7: Starting applications ===${NC}"
setup_wallet
start_backend
sleep 2
start_frontend

echo ""
wait_for_services

echo ""
echo -e "${GREEN}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║                System Started Successfully!                   ║"
echo "╠═══════════════════════════════════════════════════════════════╣"
echo "║                                                               ║"
echo "║   Frontend:  http://localhost:3001                           ║"
echo "║   Backend:   http://localhost:3000                           ║"
echo "║   API Docs:  http://localhost:3000/api/health                ║"
echo "║                                                               ║"
echo "║   Fabric Network:                                             ║"
echo "║   - Orderer:       localhost:7050                            ║"
echo "║   - CityOrg:       localhost:7051                            ║"
echo "║   - HospitalOrg:   localhost:8051                            ║"
echo "║   - FireOrg:       localhost:9051                            ║"
echo "║   - PoliceOrg:     localhost:10051                           ║"
echo "║                                                               ║"
echo "║   To stop:  ./stop.sh                                        ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Show container status
echo ""
print_info "Running containers:"
$DOCKER_CMD ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | head -15

echo ""
print_status "System is ready! Open http://localhost:3001 in your browser."
