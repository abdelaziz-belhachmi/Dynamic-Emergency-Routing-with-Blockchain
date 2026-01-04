#!/bin/bash

#######################################################################
#  Smart City Emergency Routing - STOP SCRIPT
#  This script stops the entire system cleanly
#######################################################################

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo -e "${YELLOW}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║       Smart City Emergency Routing - Stopping System          ║"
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

# Detect if we need sudo for docker
detect_docker() {
    if docker info > /dev/null 2>&1; then
        export DOCKER_CMD="docker"
        export DOCKER_COMPOSE_CMD="docker compose"
    elif sudo docker info > /dev/null 2>&1; then
        export DOCKER_CMD="sudo docker"
        export DOCKER_COMPOSE_CMD="sudo docker compose"
    else
        export DOCKER_CMD="docker"
        export DOCKER_COMPOSE_CMD="docker compose"
    fi
}

detect_docker

#######################################################################
# Stop Frontend
#######################################################################
echo ""
echo -e "${BLUE}=== Stopping Frontend ===${NC}"

if [ -f "$SCRIPT_DIR/frontend/frontend.pid" ]; then
    FRONTEND_PID=$(cat "$SCRIPT_DIR/frontend/frontend.pid")
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        kill $FRONTEND_PID 2>/dev/null
        print_status "Frontend stopped (PID: $FRONTEND_PID)"
    else
        print_warning "Frontend process not running"
    fi
    rm -f "$SCRIPT_DIR/frontend/frontend.pid"
else
    print_warning "Frontend PID file not found"
fi

# Kill any react-scripts processes
pkill -f "react-scripts start" 2>/dev/null && print_info "Killed react-scripts processes" || true

#######################################################################
# Stop Backend
#######################################################################
echo ""
echo -e "${BLUE}=== Stopping Backend ===${NC}"

if [ -f "$SCRIPT_DIR/backend/backend.pid" ]; then
    BACKEND_PID=$(cat "$SCRIPT_DIR/backend/backend.pid")
    if kill -0 $BACKEND_PID 2>/dev/null; then
        kill $BACKEND_PID 2>/dev/null
        print_status "Backend stopped (PID: $BACKEND_PID)"
    else
        print_warning "Backend process not running"
    fi
    rm -f "$SCRIPT_DIR/backend/backend.pid"
else
    print_warning "Backend PID file not found"
fi

# Kill any node server processes
pkill -f "node src/server.js" 2>/dev/null && print_info "Killed node server processes" || true

#######################################################################
# Stop Ollama LLM
#######################################################################
echo ""
echo -e "${BLUE}=== Stopping Ollama LLM ===${NC}"

if [ -f "$SCRIPT_DIR/backend/ollama.pid" ]; then
    OLLAMA_PID=$(cat "$SCRIPT_DIR/backend/ollama.pid")
    if kill -0 $OLLAMA_PID 2>/dev/null; then
        kill $OLLAMA_PID 2>/dev/null
        print_status "Ollama stopped (PID: $OLLAMA_PID)"
    else
        print_warning "Ollama process not running"
    fi
    rm -f "$SCRIPT_DIR/backend/ollama.pid"
else
    # Try to kill ollama serve if running
    pkill -f "ollama serve" 2>/dev/null && print_info "Killed ollama serve process" || print_warning "Ollama was not running"
fi

#######################################################################
# Stop Fabric Network
#######################################################################
echo ""
echo -e "${BLUE}=== Stopping Hyperledger Fabric Network ===${NC}"

cd "$SCRIPT_DIR/network"

if $DOCKER_COMPOSE_CMD ps 2>/dev/null | grep -q "Up"; then
    print_info "Stopping Docker containers..."
    $DOCKER_COMPOSE_CMD down --volumes --remove-orphans
    print_status "Fabric network stopped"
else
    print_warning "No running Fabric containers found"
fi

# Remove chaincode containers
print_info "Removing chaincode containers..."
$DOCKER_CMD rm -f $($DOCKER_CMD ps -a | grep "dev-peer" | awk '{print $1}') 2>/dev/null || true
print_status "Chaincode containers removed"

# Optional: Remove chaincode images (uncomment if needed)
# docker rmi -f $(docker images | grep "dev-peer" | awk '{print $3}') 2>/dev/null || true

#######################################################################
# Clean up (optional)
#######################################################################
echo ""
echo -e "${BLUE}=== Cleanup ===${NC}"

# Ask if user wants to clean up data
read -p "Do you want to clean up blockchain data? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    print_info "Cleaning up blockchain data..."
    
    # Remove crypto materials
    rm -rf "$SCRIPT_DIR/network/crypto-config"
    
    # Remove channel artifacts
    rm -rf "$SCRIPT_DIR/network/channel-artifacts"
    
    # Remove wallet
    rm -rf "$SCRIPT_DIR/backend/wallet"
    
    # Remove Docker volumes
    $DOCKER_CMD volume prune -f 2>/dev/null || true
    
    print_status "Blockchain data cleaned"
else
    print_info "Keeping blockchain data for next start"
fi

#######################################################################
# Done
#######################################################################
echo ""
echo -e "${GREEN}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║                 System Stopped Successfully!                  ║"
echo "╠═══════════════════════════════════════════════════════════════╣"
echo "║                                                               ║"
echo "║   All services have been stopped.                            ║"
echo "║                                                               ║"
echo "║   To start again: ./start.sh                                 ║"
echo "║   To reinstall:   ./install.sh                               ║"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

print_status "System stopped!"
