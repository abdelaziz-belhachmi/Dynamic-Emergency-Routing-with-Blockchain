#!/bin/bash

# Create channel script

set -e

CHANNEL_NAME="routing"

export ORDERER_CA=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/smartcity.com/orderers/orderer.smartcity.com/msp/tlscacerts/tlsca.smartcity.com-cert.pem
export ORDERER_ADDRESS=orderer.smartcity.com:7050
export ORDERER_ADMIN_TLS_SIGN_CERT=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/smartcity.com/orderers/orderer.smartcity.com/tls/server.crt
export ORDERER_ADMIN_TLS_PRIVATE_KEY=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/smartcity.com/orderers/orderer.smartcity.com/tls/server.key

echo "========== Creating channel ${CHANNEL_NAME} =========="

# Create channel using osnadmin
osnadmin channel join \
    --channelID ${CHANNEL_NAME} \
    --config-block /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block \
    -o orderer.smartcity.com:7053 \
    --ca-file ${ORDERER_CA} \
    --client-cert ${ORDERER_ADMIN_TLS_SIGN_CERT} \
    --client-key ${ORDERER_ADMIN_TLS_PRIVATE_KEY}

echo "========== Channel created =========="

# Join CityOrg peers
echo "========== Joining CityOrg peers =========="
export CORE_PEER_LOCALMSPID="CityOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer0.city.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/users/Admin@city.smartcity.com/msp

export CORE_PEER_ADDRESS=peer0.city.smartcity.com:7051
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

export CORE_PEER_ADDRESS=peer1.city.smartcity.com:7151
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer1.city.smartcity.com/tls/ca.crt
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

# Join HospitalOrg peers
echo "========== Joining HospitalOrg peers =========="
export CORE_PEER_LOCALMSPID="HospitalOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/peers/peer0.hospital.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/users/Admin@hospital.smartcity.com/msp

export CORE_PEER_ADDRESS=peer0.hospital.smartcity.com:8051
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

export CORE_PEER_ADDRESS=peer1.hospital.smartcity.com:8151
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/peers/peer1.hospital.smartcity.com/tls/ca.crt
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

# Join FireOrg peers
echo "========== Joining FireOrg peers =========="
export CORE_PEER_LOCALMSPID="FireOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/peers/peer0.fire.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/users/Admin@fire.smartcity.com/msp

export CORE_PEER_ADDRESS=peer0.fire.smartcity.com:9051
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

export CORE_PEER_ADDRESS=peer1.fire.smartcity.com:9151
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/peers/peer1.fire.smartcity.com/tls/ca.crt
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

# Join PoliceOrg peers
echo "========== Joining PoliceOrg peers =========="
export CORE_PEER_LOCALMSPID="PoliceOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/peers/peer0.police.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/users/Admin@police.smartcity.com/msp

export CORE_PEER_ADDRESS=peer0.police.smartcity.com:10051
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

export CORE_PEER_ADDRESS=peer1.police.smartcity.com:10151
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/peers/peer1.police.smartcity.com/tls/ca.crt
peer channel join -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block

echo "========== All peers joined channel ${CHANNEL_NAME} =========="

# Update anchor peers
echo "========== Updating anchor peers =========="

# CityOrg anchor peer
export CORE_PEER_LOCALMSPID="CityOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/peers/peer0.city.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/city.smartcity.com/users/Admin@city.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.city.smartcity.com:7051

peer channel update -o ${ORDERER_ADDRESS} --ordererTLSHostnameOverride orderer.smartcity.com -c ${CHANNEL_NAME} -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/CityOrgMSPanchors.tx --tls --cafile ${ORDERER_CA}

# HospitalOrg anchor peer
export CORE_PEER_LOCALMSPID="HospitalOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/peers/peer0.hospital.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/hospital.smartcity.com/users/Admin@hospital.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.hospital.smartcity.com:8051

peer channel update -o ${ORDERER_ADDRESS} --ordererTLSHostnameOverride orderer.smartcity.com -c ${CHANNEL_NAME} -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/HospitalOrgMSPanchors.tx --tls --cafile ${ORDERER_CA}

# FireOrg anchor peer
export CORE_PEER_LOCALMSPID="FireOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/peers/peer0.fire.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/fire.smartcity.com/users/Admin@fire.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.fire.smartcity.com:9051

peer channel update -o ${ORDERER_ADDRESS} --ordererTLSHostnameOverride orderer.smartcity.com -c ${CHANNEL_NAME} -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/FireOrgMSPanchors.tx --tls --cafile ${ORDERER_CA}

# PoliceOrg anchor peer
export CORE_PEER_LOCALMSPID="PoliceOrgMSP"
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/peers/peer0.police.smartcity.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/police.smartcity.com/users/Admin@police.smartcity.com/msp
export CORE_PEER_ADDRESS=peer0.police.smartcity.com:10051

peer channel update -o ${ORDERER_ADDRESS} --ordererTLSHostnameOverride orderer.smartcity.com -c ${CHANNEL_NAME} -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/PoliceOrgMSPanchors.tx --tls --cafile ${ORDERER_CA}

echo "========== Channel setup complete =========="
