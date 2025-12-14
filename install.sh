#!/bin/bash

#######################################################################
#  Smart City Emergency Routing - INSTALL SCRIPT
#  This script installs all dependencies including Docker, Node.js,
#  and sets up the Hyperledger Fabric network
#######################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo -e "${BLUE}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║       Smart City Emergency Routing - Installation             ║"
echo "║                                                               ║"
echo "║   This script will install:                                   ║"
echo "║   - Docker & Docker Compose                                   ║"
echo "║   - Node.js 18 LTS                                           ║"
echo "║   - Hyperledger Fabric binaries                              ║"
echo "║   - All project dependencies                                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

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

#######################################################################
# Step 1: Update system packages
#######################################################################
echo ""
echo -e "${BLUE}=== Step 1/7: Updating system packages ===${NC}"
sudo apt-get update -y
print_status "System packages updated"

#######################################################################
# Step 2: Install Docker
#######################################################################
echo ""
echo -e "${BLUE}=== Step 2/7: Installing Docker ===${NC}"

if command_exists docker; then
    print_warning "Docker is already installed"
    docker --version
else
    print_info "Installing Docker..."
    
    # Install prerequisites
    sudo apt-get install -y \
        ca-certificates \
        curl \
        gnupg \
        lsb-release

    # Add Docker's official GPG key
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg 2>/dev/null || true
    sudo chmod a+r /etc/apt/keyrings/docker.gpg

    # Add Docker repository
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
      sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

    # Install Docker
    sudo apt-get update -y
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

    # Add current user to docker group
    sudo usermod -aG docker $USER
    
    print_status "Docker installed successfully"
fi

# Start Docker service
sudo systemctl start docker 2>/dev/null || sudo service docker start 2>/dev/null || true
sudo systemctl enable docker 2>/dev/null || true

#######################################################################
# Step 3: Install Docker Compose (standalone)
#######################################################################
echo ""
echo -e "${BLUE}=== Step 3/7: Installing Docker Compose ===${NC}"

if command_exists docker-compose; then
    print_warning "Docker Compose is already installed"
    docker-compose --version
else
    print_info "Installing Docker Compose..."
    sudo curl -L "https://github.com/docker/compose/releases/download/v2.23.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    print_status "Docker Compose installed"
fi

#######################################################################
# Step 4: Install Node.js 18 LTS
#######################################################################
echo ""
echo -e "${BLUE}=== Step 4/7: Installing Node.js 18 LTS ===${NC}"

if command_exists node; then
    NODE_VERSION=$(node --version)
    print_warning "Node.js is already installed: $NODE_VERSION"
else
    print_info "Installing Node.js 18 LTS..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    print_status "Node.js installed"
fi

node --version
npm --version

#######################################################################
# Step 5: Install Hyperledger Fabric binaries
#######################################################################
echo ""
echo -e "${BLUE}=== Step 5/7: Installing Hyperledger Fabric binaries ===${NC}"

FABRIC_VERSION="2.5.4"
CA_VERSION="1.5.7"

if [ -d "$SCRIPT_DIR/bin" ] && [ -f "$SCRIPT_DIR/bin/peer" ]; then
    print_warning "Fabric binaries already exist"
else
    print_info "Downloading Hyperledger Fabric binaries..."
    
    # Create bin directory
    mkdir -p "$SCRIPT_DIR/bin"
    mkdir -p "$SCRIPT_DIR/config"
    
    # Download fabric binaries
    cd "$SCRIPT_DIR"
    curl -sSL https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh | bash -s -- binary docker
    
    print_status "Fabric binaries installed"
fi

# Add to PATH for this session
export PATH="$SCRIPT_DIR/bin:$PATH"

#######################################################################
# Step 6: Install project dependencies (npm)
#######################################################################
echo ""
echo -e "${BLUE}=== Step 6/7: Installing project dependencies ===${NC}"

# Install chaincode dependencies
print_info "Installing chaincode dependencies..."
cd "$SCRIPT_DIR/chaincode"
npm install
print_status "Chaincode dependencies installed"

# Install backend dependencies
print_info "Installing backend dependencies..."
cd "$SCRIPT_DIR/backend"
npm install
mkdir -p logs
print_status "Backend dependencies installed"

# Install frontend dependencies
print_info "Installing frontend dependencies..."
cd "$SCRIPT_DIR/frontend"
npm install
print_status "Frontend dependencies installed"

#######################################################################
# Step 7: Generate crypto materials and channel artifacts
#######################################################################
echo ""
echo -e "${BLUE}=== Step 7/7: Generating crypto materials ===${NC}"

cd "$SCRIPT_DIR/network"

# Clean previous materials
rm -rf crypto-config channel-artifacts
mkdir -p channel-artifacts

# Add bin to PATH
export PATH="$SCRIPT_DIR/bin:$PATH"
export FABRIC_CFG_PATH="$SCRIPT_DIR/network"

# Generate crypto materials
print_info "Generating crypto materials..."
if command_exists cryptogen || [ -f "$SCRIPT_DIR/bin/cryptogen" ]; then
    "$SCRIPT_DIR/bin/cryptogen" generate --config=crypto-config.yaml --output=crypto-config
    print_status "Crypto materials generated"
else
    print_warning "cryptogen not found, will be generated on first start"
fi

# Generate genesis block and channel transaction
print_info "Generating channel artifacts..."
if command_exists configtxgen || [ -f "$SCRIPT_DIR/bin/configtxgen" ]; then
    export FABRIC_CFG_PATH="$SCRIPT_DIR/network"
    
    # Generate genesis block
    "$SCRIPT_DIR/bin/configtxgen" -profile SmartCityGenesis -channelID system-channel -outputBlock ./channel-artifacts/genesis.block
    
    # Generate channel creation transaction
    "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputCreateChannelTx ./channel-artifacts/routing.tx -channelID routing
    
    # Generate channel block for osnadmin
    "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputBlock ./channel-artifacts/routing.block -channelID routing
    
    # Generate anchor peer updates
    "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/CityOrgMSPanchors.tx -channelID routing -asOrg CityOrgMSP
    "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/HospitalOrgMSPanchors.tx -channelID routing -asOrg HospitalOrgMSP
    "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/FireOrgMSPanchors.tx -channelID routing -asOrg FireOrgMSP
    "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputAnchorPeersUpdate ./channel-artifacts/PoliceOrgMSPanchors.tx -channelID routing -asOrg PoliceOrgMSP
    
    print_status "Channel artifacts generated"
else
    print_warning "configtxgen not found, will be generated on first start"
fi

# Pull Docker images
print_info "Pulling Hyperledger Fabric Docker images..."
docker pull hyperledger/fabric-peer:2.5 || true
docker pull hyperledger/fabric-orderer:2.5 || true
docker pull hyperledger/fabric-tools:2.5 || true
docker pull hyperledger/fabric-ccenv:2.5 || true
docker pull hyperledger/fabric-nodeenv:2.5 || true
print_status "Docker images pulled"

#######################################################################
# Create connection profile for backend
#######################################################################
echo ""
print_info "Creating connection profile..."

cat > "$SCRIPT_DIR/backend/connection-profile.json" << 'EOF'
{
    "name": "smartcity-network",
    "version": "1.0.0",
    "client": {
        "organization": "CityOrg",
        "connection": {
            "timeout": {
                "peer": {
                    "endorser": "300"
                }
            }
        }
    },
    "organizations": {
        "CityOrg": {
            "mspid": "CityOrgMSP",
            "peers": [
                "peer0.city.smartcity.com"
            ],
            "certificateAuthorities": []
        }
    },
    "peers": {
        "peer0.city.smartcity.com": {
            "url": "grpcs://localhost:7051",
            "tlsCACerts": {
                "path": "../network/crypto-config/peerOrganizations/city.smartcity.com/tlsca/tlsca.city.smartcity.com-cert.pem"
            },
            "grpcOptions": {
                "ssl-target-name-override": "peer0.city.smartcity.com",
                "hostnameOverride": "peer0.city.smartcity.com"
            }
        }
    },
    "orderers": {
        "orderer.smartcity.com": {
            "url": "grpcs://localhost:7050",
            "tlsCACerts": {
                "path": "../network/crypto-config/ordererOrganizations/smartcity.com/tlsca/tlsca.smartcity.com-cert.pem"
            },
            "grpcOptions": {
                "ssl-target-name-override": "orderer.smartcity.com",
                "hostnameOverride": "orderer.smartcity.com"
            }
        }
    }
}
EOF
print_status "Connection profile created"

#######################################################################
# Done
#######################################################################
cd "$SCRIPT_DIR"

echo ""
echo -e "${GREEN}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║              Installation Complete!                           ║"
echo "╠═══════════════════════════════════════════════════════════════╣"
echo "║                                                               ║"
echo "║   NOTE: If this is a fresh Docker installation, please        ║"
echo "║   logout and login again (or run: newgrp docker)              ║"
echo "║   to apply Docker group permissions.                          ║"
echo "║                                                               ║"
echo "║   To start the system:  ./start.sh                           ║"
echo "║   To stop the system:   ./stop.sh                            ║"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

print_status "Installation complete!"
