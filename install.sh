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
echo "║   - Ollama LLM for SOC Security Monitoring                   ║"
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
echo -e "${BLUE}=== Step 1/8: Updating system packages ===${NC}"
sudo apt-get update -y
print_status "System packages updated"

#######################################################################
# Step 2: Install Docker
#######################################################################
echo ""
echo -e "${BLUE}=== Step 2/8: Installing Docker ===${NC}"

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
echo -e "${BLUE}=== Step 3/8: Installing Docker Compose ===${NC}"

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
echo -e "${BLUE}=== Step 4/8: Installing Node.js 18 LTS ===${NC}"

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
echo -e "${BLUE}=== Step 5/8: Installing Hyperledger Fabric binaries ===${NC}"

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
echo -e "${BLUE}=== Step 6/8: Installing project dependencies ===${NC}"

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
echo -e "${BLUE}=== Step 7/8: Generating crypto materials ===${NC}"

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
    
    # Generate system channel genesis block
    "$SCRIPT_DIR/bin/configtxgen" -profile SmartCityGenesis -channelID system-channel -outputBlock ./channel-artifacts/genesis.block
    
    # Generate application channel genesis block (for osnadmin in Fabric 2.3+)
    "$SCRIPT_DIR/bin/configtxgen" -profile RoutingChannel -outputBlock ./channel-artifacts/routing.block -channelID routing
    
    # Note: Anchor peer updates are now handled dynamically during channel creation in Fabric 2.x
    # The anchor peers are defined in the configtx.yaml and will be applied when the channel is created
    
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
# Step 8: Install Ollama LLM for SOC Security Monitoring
#######################################################################
echo ""
echo -e "${BLUE}=== Step 8/8: Installing Ollama LLM for Security Monitoring ===${NC}"

echo ""
echo -e "${YELLOW}╔═══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${YELLOW}║           Ollama LLM for SOC Security Monitoring              ║${NC}"
echo -e "${YELLOW}╠═══════════════════════════════════════════════════════════════╣${NC}"
echo -e "${YELLOW}║                                                               ║${NC}"
echo -e "${YELLOW}║   The system uses a local LLM to analyze security threats.    ║${NC}"
echo -e "${YELLOW}║   This provides AI-powered attack detection and blocking.     ║${NC}"
echo -e "${YELLOW}║                                                               ║${NC}"
echo -e "${YELLOW}╚═══════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Ask about CPU vs GPU
echo -e "${CYAN}Do you have a NVIDIA GPU and want to use it for faster LLM inference?${NC}"
echo ""
echo "  [1] GPU mode - Faster (requires NVIDIA GPU with 4GB+ VRAM)"
echo "  [2] CPU mode - Slower but works on any hardware"
echo "  [3] Skip     - Don't install Ollama (security will use rule-based fallback)"
echo ""
read -p "Select option [1/2/3] (default: 2): " OLLAMA_MODE
OLLAMA_MODE=${OLLAMA_MODE:-2}

if [ "$OLLAMA_MODE" = "3" ]; then
    print_warning "Skipping Ollama installation. Security monitoring will use rule-based analysis."
else
    # Install Ollama
    if command_exists ollama; then
        print_warning "Ollama is already installed"
        ollama --version
    else
        print_info "Installing Ollama..."
        curl -fsSL https://ollama.com/install.sh | sh
        print_status "Ollama installed"
    fi

    # Configure for GPU or CPU mode
    if [ "$OLLAMA_MODE" = "1" ]; then
        print_info "Configuring for GPU mode..."
        # Check for NVIDIA GPU
        if command_exists nvidia-smi; then
            nvidia-smi --query-gpu=name,memory.total --format=csv,noheader 2>/dev/null || true
            print_status "GPU detected and will be used"
            
            # Set environment for GPU
            echo "# Ollama GPU Configuration" >> ~/.bashrc
            echo "export OLLAMA_NUM_GPU=999" >> ~/.bashrc
        else
            print_warning "NVIDIA GPU not detected. Ollama will auto-detect available hardware."
        fi
    else
        print_info "Configuring for CPU mode..."
        # Force CPU mode
        echo "# Ollama CPU Configuration" >> ~/.bashrc
        echo "export OLLAMA_NUM_GPU=0" >> ~/.bashrc
        print_status "CPU mode configured"
    fi

    # Start Ollama service temporarily to pull model
    print_info "Starting Ollama service..."
    ollama serve > /dev/null 2>&1 &
    OLLAMA_PID=$!
    sleep 5

    # Pull a lightweight model - qwen2:0.5b is very fast and lightweight
    print_info "Downloading lightweight LLM model (qwen2:0.5b - 350MB)..."
    print_info "This model is optimized for speed and works well on both CPU and GPU."
    echo ""
    
    if ollama pull qwen2:0.5b; then
        print_status "Model qwen2:0.5b downloaded successfully"
        
        # Update the security service to use this model
        print_info "Configuring security service to use qwen2:0.5b..."
        sed -i "s/phi3:mini/qwen2:0.5b/g" "$SCRIPT_DIR/backend/src/services/ollamaSecurity.js" 2>/dev/null || true
        
        # Also set in start.sh
        sed -i "s/phi3:mini/qwen2:0.5b/g" "$SCRIPT_DIR/start.sh" 2>/dev/null || true
        sed -i "s/phi3/qwen2:0.5b/g" "$SCRIPT_DIR/start.sh" 2>/dev/null || true
        
    else
        print_warning "Failed to download qwen2:0.5b. Trying phi3:mini as fallback..."
        if ollama pull phi3:mini; then
            print_status "Model phi3:mini downloaded successfully"
        else
            print_warning "Could not download model. You can manually run: ollama pull qwen2:0.5b"
        fi
    fi

    # Stop temporary Ollama service
    kill $OLLAMA_PID 2>/dev/null || true

    # Show model info
    echo ""
    print_info "Installed models:"
    ollama list 2>/dev/null || true

    print_status "Ollama LLM setup complete"
fi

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
echo "║   🛡️  SOC Security Monitoring:                                 ║"
echo "║   - Ollama LLM is installed for AI-powered threat detection  ║"
echo "║   - Model: qwen2:0.5b (lightweight & fast)                   ║"
echo "║   - The LLM will auto-start with ./start.sh                  ║"
echo "║                                                               ║"
echo "║   To start the system:  ./start.sh                           ║"
echo "║   To stop the system:   ./stop.sh                            ║"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

print_status "Installation complete!"
