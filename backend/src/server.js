'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const winston = require('winston');

const vehicleRoutes = require('./routes/vehicles');
const emergencyRoutes = require('./routes/emergencies');
const routingRoutes = require('./routes/routing');
const systemRoutes = require('./routes/system');
const securityRoutes = require('./routes/security');
const securityService = require('./services/ollamaSecurity');

// Logger setup
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            )
        }),
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' })
    ]
});

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:3001", "http://127.0.0.1:3001"],
        methods: ["GET", "POST"]
    }
});

// Make io available to routes
app.set('io', io);
app.set('logger', logger);

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`, {
        body: req.body,
        query: req.query
    });
    next();
});

// Routes
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/emergencies', emergencyRoutes);
app.use('/api/routing', routingRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/security', securityRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        security: {
            llmActive: securityService.isConnected,
            model: securityService.model
        }
    });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
    logger.info('Client connected', { socketId: socket.id });

    socket.on('subscribe', (channel) => {
        socket.join(channel);
        logger.info('Client subscribed to channel', { socketId: socket.id, channel });
    });

    socket.on('unsubscribe', (channel) => {
        socket.leave(channel);
        logger.info('Client unsubscribed from channel', { socketId: socket.id, channel });
    });

    socket.on('disconnect', () => {
        logger.info('Client disconnected', { socketId: socket.id });
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    logger.error('Error occurred', { error: err.message, stack: err.stack });
    res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║       Smart City Emergency Routing Backend API            ║
║                                                           ║
║   REST API:    http://localhost:${PORT}                      ║
║   WebSocket:   ws://localhost:${PORT}                        ║
║   Health:      http://localhost:${PORT}/api/health           ║
╚═══════════════════════════════════════════════════════════╝
    `);
});

module.exports = { app, io };
