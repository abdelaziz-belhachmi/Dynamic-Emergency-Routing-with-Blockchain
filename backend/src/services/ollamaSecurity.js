'use strict';

/**
 * Ollama LLM-based Security Operations Center (SOC) Service
 * Uses local Ollama with phi3 model to analyze threats and make blocking decisions
 */

const http = require('http');

class OllamaSecurityService {
    constructor() {
        this.ollamaHost = process.env.OLLAMA_HOST || 'http://localhost:11434';
        this.model = process.env.OLLAMA_MODEL || 'qwen2:0.5b';
        this.threatLog = [];
        this.blockedIPs = new Set();
        this.anomalyPatterns = [];
        this.isConnected = false;
        
        // Security thresholds
        this.thresholds = {
            maxRequestsPerMinute: 100,
            maxFailedAttempts: 5,
            suspiciousPatternScore: 7,
            llmThreatThreshold: 0.7
        };

        // Initialize connection check
        this.checkConnection();
    }

    /**
     * Check if Ollama is running and accessible
     */
    async checkConnection() {
        try {
            const response = await this.makeRequest('GET', '/api/tags');
            const models = JSON.parse(response);
            this.isConnected = true;
            console.log('✅ Ollama Security Service connected. Available models:', 
                models.models?.map(m => m.name).join(', ') || 'none');
            return true;
        } catch (error) {
            this.isConnected = false;
            console.log('⚠️ Ollama not available. Running in fallback mode.');
            return false;
        }
    }

    /**
     * Make HTTP request to Ollama
     */
    makeRequest(method, path, data = null) {
        return new Promise((resolve, reject) => {
            const url = new URL(this.ollamaHost);
            const options = {
                hostname: url.hostname,
                port: url.port || 11434,
                path: path,
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                }
            };

            const req = http.request(options, (res) => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => resolve(body));
            });

            // Set socket timeout (5 minutes for LLM generation - GPU should be fast but give plenty of time)
            req.setTimeout(300000, () => {
                req.destroy();
                reject(new Error('Request timeout'));
            });

            req.on('error', (err) => {
                console.error('Ollama request error:', err.message);
                reject(err);
            });

            if (data) {
                req.write(JSON.stringify(data));
            }
            req.end();
        });
    }

    /**
     * Query Ollama LLM for threat analysis
     */
    async queryLLM(prompt) {
        if (!this.isConnected) {
            await this.checkConnection();
        }

        if (!this.isConnected) {
            return { 
                analysis: 'LLM unavailable - using rule-based analysis',
                threatLevel: 0.5,
                fallback: true
            };
        }

        try {
            console.log('🤖 Querying LLM for threat analysis...');
            const startTime = Date.now();
            
            const response = await this.makeRequest('POST', '/api/generate', {
                model: this.model,
                prompt: prompt,
                stream: false,
                options: {
                    temperature: 0.3,
                    num_predict: 150,  // Enough for analysis
                    num_gpu: 99,       // Use all GPU layers available
                    num_thread: 4      // CPU threads as fallback
                }
            });

            const result = JSON.parse(response);
            const elapsed = Date.now() - startTime;
            const llmResponse = result.response || '';
            console.log(`✅ LLM analysis completed in ${elapsed}ms: "${llmResponse.substring(0, 100)}..."`);
            
            return {
                analysis: llmResponse,
                threatLevel: this.extractThreatLevel(llmResponse),
                fallback: false,
                responseTime: elapsed
            };
        } catch (error) {
            console.error('LLM query failed:', error.message);
            return {
                analysis: 'LLM query failed - using rule-based analysis',
                threatLevel: 0.5,
                fallback: true
            };
        }
    }

    /**
     * Extract threat level from LLM response
     */
    extractThreatLevel(response) {
        // Safety check for undefined/null response
        if (!response || typeof response !== 'string') {
            return 0.5;
        }
        
        const lowerResponse = response.toLowerCase();
        
        // Look for explicit threat scores
        const scoreMatch = response.match(/threat[_\s]?(?:level|score)?[:\s]*(\d+(?:\.\d+)?)/i);
        if (scoreMatch) {
            const score = parseFloat(scoreMatch[1]);
            return score > 1 ? score / 10 : score; // Normalize to 0-1
        }

        // Keyword-based scoring
        let score = 0.5;
        
        const highThreatWords = ['critical', 'severe', 'malicious', 'attack', 'exploit', 'breach', 'compromised', 'block'];
        const mediumThreatWords = ['suspicious', 'anomaly', 'unusual', 'warning', 'potential', 'monitor'];
        const lowThreatWords = ['safe', 'normal', 'legitimate', 'authorized', 'valid', 'allow'];

        highThreatWords.forEach(word => {
            if (lowerResponse.includes(word)) score += 0.15;
        });
        mediumThreatWords.forEach(word => {
            if (lowerResponse.includes(word)) score += 0.08;
        });
        lowThreatWords.forEach(word => {
            if (lowerResponse.includes(word)) score -= 0.1;
        });

        return Math.max(0, Math.min(1, score));
    }

    /**
     * Analyze attack attempt using LLM
     */
    async analyzeAttack(attackData) {
        const { attackType, targetId, sourceInfo, timestamp } = attackData;

        // Use a concise prompt for faster LLM response
        const prompt = `SOC Alert: ${attackType} attack on ${targetId}.
Attack types: DOUBLE_RESERVATION=DoS, FAKE_EMERGENCY=fraud, ROUTE_HIJACK=unauthorized access, INJECTION=data attack.
Rate threat 0.0-1.0. Reply format: "THREAT_LEVEL: X.X | ACTION: BLOCK/MONITOR/ALLOW | REASON: brief reason"`;

        const llmResult = await this.queryLLM(prompt);
        
        // Combine LLM analysis with rule-based detection
        const ruleBasedScore = this.calculateRuleBasedScore(attackData);
        
        const finalThreatLevel = llmResult.fallback 
            ? ruleBasedScore 
            : (llmResult.threatLevel * 0.6 + ruleBasedScore * 0.4);

        const decision = this.makeBlockingDecision(finalThreatLevel, attackData);

        const analysis = {
            id: `SOC_${Date.now()}`,
            timestamp: new Date().toISOString(),
            attackData: attackData,
            llmAnalysis: llmResult.analysis,
            llmThreatLevel: llmResult.threatLevel,
            ruleBasedScore: ruleBasedScore,
            finalThreatLevel: finalThreatLevel,
            decision: decision,
            blocked: decision.action === 'BLOCK',
            confidence: llmResult.fallback ? 0.6 : 0.9,
            usedLLM: !llmResult.fallback
        };

        // Log the threat
        this.threatLog.push(analysis);
        if (this.threatLog.length > 1000) {
            this.threatLog = this.threatLog.slice(-500);
        }

        return analysis;
    }

    /**
     * Calculate rule-based threat score
     */
    calculateRuleBasedScore(attackData) {
        let score = 0;
        const { attackType, targetId } = attackData;

        // Base scores by attack type
        const typeScores = {
            'DOUBLE_RESERVATION': 0.7,
            'FAKE_EMERGENCY': 0.9,
            'ROUTE_HIJACK': 0.85,
            'INJECTION': 0.95,
            'BRUTE_FORCE': 0.8,
            'ANOMALY': 0.5
        };

        score = typeScores[attackType] || 0.6;

        // Check for repeated attacks
        const recentSimilar = this.threatLog.filter(t => 
            t.attackData.attackType === attackType &&
            Date.now() - new Date(t.timestamp).getTime() < 300000 // Last 5 minutes
        ).length;

        if (recentSimilar > 2) score += 0.1;
        if (recentSimilar > 5) score += 0.15;

        // Check for targeted attacks
        const targetedAttempts = this.threatLog.filter(t => 
            t.attackData.targetId === targetId &&
            Date.now() - new Date(t.timestamp).getTime() < 600000 // Last 10 minutes
        ).length;

        if (targetedAttempts > 3) score += 0.1;

        return Math.min(1, score);
    }

    /**
     * Make blocking decision based on threat level
     */
    makeBlockingDecision(threatLevel, attackData) {
        if (threatLevel >= 0.8) {
            return {
                action: 'BLOCK',
                reason: 'High threat level - immediate blocking required',
                duration: 3600000, // 1 hour
                alertLevel: 'CRITICAL'
            };
        } else if (threatLevel >= 0.6) {
            return {
                action: 'BLOCK',
                reason: 'Medium-high threat level - blocking as precaution',
                duration: 1800000, // 30 minutes
                alertLevel: 'HIGH'
            };
        } else if (threatLevel >= 0.4) {
            return {
                action: 'MONITOR',
                reason: 'Suspicious activity - increased monitoring enabled',
                duration: 600000, // 10 minutes monitoring
                alertLevel: 'MEDIUM'
            };
        } else {
            return {
                action: 'ALLOW',
                reason: 'Low threat level - activity appears legitimate',
                duration: 0,
                alertLevel: 'LOW'
            };
        }
    }

    /**
     * Analyze traffic pattern for anomalies using LLM
     */
    async analyzeTrafficPattern(trafficData) {
        const prompt = `You are a SOC analyst. Analyze this traffic pattern for anomalies:

Traffic Data (last 5 minutes):
- Total Requests: ${trafficData.totalRequests}
- Unique Sources: ${trafficData.uniqueSources}
- Emergency Declarations: ${trafficData.emergencyCount}
- Route Reservations: ${trafficData.routeReservations}
- Failed Attempts: ${trafficData.failedAttempts}
- Average Response Time: ${trafficData.avgResponseTime}ms

Baseline (normal operation):
- Expected Requests: 20-50 per 5 minutes
- Expected Emergencies: 0-3 per 5 minutes
- Expected Failed Attempts: 0-2 per 5 minutes

Is this traffic pattern normal or anomalous? 
Respond with: THREAT_LEVEL: X.X followed by brief explanation.`;

        return await this.queryLLM(prompt);
    }

    /**
     * Get security dashboard data
     */
    getSecurityDashboard() {
        const last24h = this.threatLog.filter(t => 
            Date.now() - new Date(t.timestamp).getTime() < 86400000
        );
        const lastHour = last24h.filter(t => 
            Date.now() - new Date(t.timestamp).getTime() < 3600000
        );

        const blockedCount = last24h.filter(t => t.blocked).length;
        const criticalAlerts = last24h.filter(t => t.decision.alertLevel === 'CRITICAL').length;
        const highAlerts = last24h.filter(t => t.decision.alertLevel === 'HIGH').length;

        return {
            status: this.isConnected ? 'LLM_ACTIVE' : 'RULE_BASED',
            ollamaModel: this.model,
            summary: {
                last24h: {
                    totalThreats: last24h.length,
                    blocked: blockedCount,
                    monitored: last24h.filter(t => t.decision.action === 'MONITOR').length,
                    allowed: last24h.filter(t => t.decision.action === 'ALLOW').length
                },
                lastHour: {
                    totalThreats: lastHour.length,
                    blocked: lastHour.filter(t => t.blocked).length
                },
                alertBreakdown: {
                    critical: criticalAlerts,
                    high: highAlerts,
                    medium: last24h.filter(t => t.decision.alertLevel === 'MEDIUM').length,
                    low: last24h.filter(t => t.decision.alertLevel === 'LOW').length
                }
            },
            recentThreats: this.threatLog.slice(-20).reverse(),
            blockedSources: Array.from(this.blockedIPs),
            thresholds: this.thresholds
        };
    }

    /**
     * Real-time monitoring - analyze request pattern
     */
    async monitorRequest(requestData) {
        const { method, path, body, sourceIP, userAgent } = requestData;

        // Quick rule-based checks first
        let suspicionScore = 0;
        const flags = [];

        // Check for suspicious patterns
        if (path.includes('attack') && method === 'POST') {
            suspicionScore += 0.3;
            flags.push('Attack endpoint accessed');
        }

        if (body && typeof body === 'object') {
            // Check for injection patterns
            const bodyStr = JSON.stringify(body);
            if (bodyStr.includes('<script') || bodyStr.includes('DROP TABLE')) {
                suspicionScore += 0.8;
                flags.push('Potential injection detected');
            }
        }

        // Check request frequency from this source
        const recentFromSource = this.threatLog.filter(t => 
            t.attackData?.sourceInfo?.ip === sourceIP &&
            Date.now() - new Date(t.timestamp).getTime() < 60000
        ).length;

        if (recentFromSource > 10) {
            suspicionScore += 0.4;
            flags.push('High request frequency');
        }

        // If suspicion is high, use LLM for deeper analysis
        if (suspicionScore > 0.3) {
            const llmResult = await this.analyzeAttack({
                attackType: 'ANOMALY',
                targetId: path,
                sourceInfo: { ip: sourceIP, userAgent },
                flags: flags
            });
            return llmResult;
        }

        return {
            blocked: false,
            suspicionScore,
            flags,
            action: 'ALLOW'
        };
    }

    /**
     * Get threat log for specific time range
     */
    getThreatLog(minutes = 60) {
        const cutoff = Date.now() - (minutes * 60000);
        return this.threatLog.filter(t => 
            new Date(t.timestamp).getTime() > cutoff
        );
    }

    /**
     * Update security thresholds
     */
    updateThresholds(newThresholds) {
        this.thresholds = { ...this.thresholds, ...newThresholds };
        return this.thresholds;
    }

    /**
     * Clear blocked sources (admin function)
     */
    clearBlockedSources() {
        const count = this.blockedIPs.size;
        this.blockedIPs.clear();
        return { cleared: count };
    }
}

// Singleton instance
const securityService = new OllamaSecurityService();

module.exports = securityService;
