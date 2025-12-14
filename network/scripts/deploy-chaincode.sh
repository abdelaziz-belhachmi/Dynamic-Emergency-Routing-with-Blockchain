#!/bin/bash

# Deploy chaincode script for SmartCity network

set -e

CHANNEL_NAME="routing"
CHAINCODE_NAME="DynamicRoutingCC"
CHAINCODE_VERSION="1.0"
CHAINCODE_PATH="/opt/gopath/src/github.com/chaincode"
SEQUENCE=1

export ORDERER_CA=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/smartcity.com/orderers/orderer.smartcity.com/msp/tlscacerts/tlsca.smartcity.com-cert.pem
export ORDERER_ADDRESS=orderer.smartcity.com:7050

# Package chaincode
echo "========== Packaging chaincode =========="
peer lifecycle chaincode package ${CHAINCODE_NAME}.tar.gz \
    --path ${CHAINCODE_PATH} \
    --lang node \
    --label ${CHAINCODE_NAME}_${CHAINCODE_VERSION}

# Install on CityOrg peer0
echo "========== Installing on CityOrg =========="
export CORE_PEER_LOCALMSPID="CityOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer0.city.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/users/Admin@city.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.city.smartcity.com:7051

peer lifecycle chaincode install ${CHAINCODE_NAME}.tar.gz

# Install on HospitalOrg peer0
echo "========== Installing on HospitalOrg =========="
export CORE_PEER_LOCALMSPID="HospitalOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/peers/peer0.hospital.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/users/Admin@hospital.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.hospital.smartcity.com:8051

peer lifecycle chaincode install ${CHAINCODE_NAME}.tar.gz

# Install on FireOrg peer0
echo "========== Installing on FireOrg =========="
export CORE_PEER_LOCALMSPID="FireOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/peers/peer0.fire.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/users/Admin@fire.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.fire.smartcity.com:9051

peer lifecycle chaincode install ${CHAINCODE_NAME}.tar.gz

# Install on PoliceOrg peer0
echo "========== Installing on PoliceOrg =========="
export CORE_PEER_LOCALMSPID="PoliceOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/peers/peer0.police.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/users/Admin@police.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.police.smartcity.com:10051

peer lifecycle chaincode install ${CHAINCODE_NAME}.tar.gz

# Get package ID
echo "========== Getting package ID =========="
export CORE_PEER_LOCALMSPID="CityOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer0.city.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/users/Admin@city.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.city.smartcity.com:7051

PACKAGE_ID=$(peer lifecycle chaincode queryinstalled | grep ${CHAINCODE_NAME}_${CHAINCODE_VERSION} | awk -F '[, ]+' '{print $3}')
echo "Package ID: ${PACKAGE_ID}"

# Approve for CityOrg
echo "========== Approving for CityOrg =========="
peer lifecycle chaincode approveformyorg \
    -o ${ORDERER_ADDRESS} \
    --tls --cafile ${ORDERER_CA} \
    --channelID ${CHANNEL_NAME} \
    --name ${CHAINCODE_NAME} \
    --version ${CHAINCODE_VERSION} \
    --package-id ${PACKAGE_ID} \
    --sequence ${SEQUENCE}

# Approve for HospitalOrg
echo "========== Approving for HospitalOrg =========="
export CORE_PEER_LOCALMSPID="HospitalOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/peers/peer0.hospital.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/users/Admin@hospital.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.hospital.smartcity.com:8051

peer lifecycle chaincode approveformyorg \
    -o ${ORDERER_ADDRESS} \
    --tls --cafile ${ORDERER_CA} \
    --channelID ${CHANNEL_NAME} \
    --name ${CHAINCODE_NAME} \
    --version ${CHAINCODE_VERSION} \
    --package-id ${PACKAGE_ID} \
    --sequence ${SEQUENCE}

# Approve for FireOrg
echo "========== Approving for FireOrg =========="
export CORE_PEER_LOCALMSPID="FireOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/peers/peer0.fire.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/users/Admin@fire.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.fire.smartcity.com:9051

peer lifecycle chaincode approveformyorg \
    -o ${ORDERER_ADDRESS} \
    --tls --cafile ${ORDERER_CA} \
    --channelID ${CHANNEL_NAME} \
    --name ${CHAINCODE_NAME} \
    --version ${CHAINCODE_VERSION} \
    --package-id ${PACKAGE_ID} \
    --sequence ${SEQUENCE}

# Approve for PoliceOrg
echo "========== Approving for PoliceOrg =========="
export CORE_PEER_LOCALMSPID="PoliceOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/peers/peer0.police.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/users/Admin@police.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.police.smartcity.com:10051

peer lifecycle chaincode approveformyorg \
    -o ${ORDERER_ADDRESS} \
    --tls --cafile ${ORDERER_CA} \
    --channelID ${CHANNEL_NAME} \
    --name ${CHAINCODE_NAME} \
    --version ${CHAINCODE_VERSION} \
    --package-id ${PACKAGE_ID} \
    --sequence ${SEQUENCE}

# Check commit readiness
echo "========== Checking commit readiness =========="
export CORE_PEER_LOCALMSPID="CityOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer0.city.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/users/Admin@city.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.city.smartcity.com:7051

peer lifecycle chaincode checkcommitreadiness \
    --channelID ${CHANNEL_NAME} \
    --name ${CHAINCODE_NAME} \
    --version ${CHAINCODE_VERSION} \
    --sequence ${SEQUENCE} \
    --output json

# Commit chaincode
echo "========== Committing chaincode =========="
peer lifecycle chaincode commit \
    -o ${ORDERER_ADDRESS} \
    --tls --cafile ${ORDERER_CA} \
    --channelID ${CHANNEL_NAME} \
    --name ${CHAINCODE_NAME} \
    --version ${CHAINCODE_VERSION} \
    --sequence ${SEQUENCE} \
    --peerAddresses peer0.city.smartcity.com:7051 \
    --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer0.city.smartcity.com/tls/ca.crt \
    --peerAddresses peer0.hospital.smartcity.com:8051 \
    --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/peers/peer0.hospital.smartcity.com/tls/ca.crt \
    --peerAddresses peer0.fire.smartcity.com:9051 \
    --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/peers/peer0.fire.smartcity.com/tls/ca.crt \
    --peerAddresses peer0.police.smartcity.com:10051 \
    --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/peers/peer0.police.smartcity.com/tls/ca.crt

# Query committed
echo "========== Querying committed chaincode =========="
peer lifecycle chaincode querycommitted --channelID ${CHANNEL_NAME} --name ${CHAINCODE_NAME}

# Initialize ledger
echo "========== Initializing Ledger =========="
sleep 5
peer chaincode invoke \
    -o ${ORDERER_ADDRESS} \
    --tls --cafile ${ORDERER_CA} \
    -C ${CHANNEL_NAME} \
    -n ${CHAINCODE_NAME} \
    --peerAddresses peer0.city.smartcity.com:7051 \
    --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer0.city.smartcity.com/tls/ca.crt \
    -c '{"function":"InitLedger","Args":[]}'

echo "========== Chaincode deployed and initialized successfully =========="
