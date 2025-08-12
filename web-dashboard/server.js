#!/usr/bin/env node

/**
 * Web Dashboard Server for Multi-Agent Financial System
 * Serves the dashboard and provides real-time agent updates via WebSocket
 */

import express from 'express';
import { createServer } from 'http';
import { Server as SocketIO } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// OpenAI API key from environment variable
const API_KEY = process.env.OPENAI_API_KEY;

if (!API_KEY) {
    console.error('❌ OPENAI_API_KEY environment variable is required');
    process.exit(1);
}

// Initialize Express and Socket.IO
const app = express();
const server = createServer(app);
const io = new SocketIO(server);

// Initialize OpenAI
let openai;
try {
    openai = new OpenAI({ apiKey: API_KEY });
    console.log('✅ OpenAI client initialized');
} catch (error) {
    console.error('❌ OpenAI initialization failed:', error.message);
}

// Mock financial data
const mockPortfolio = {
    totalValue: 150000,
    cash: 25000,
    holdings: [
        { symbol: "AAPL", shares: 100, currentPrice: 185.50, marketValue: 18550, change: 2.3, unrealizedGain: 1020, allocation: 12.37 },
        { symbol: "GOOGL", shares: 50, currentPrice: 142.30, marketValue: 7115, change: -1.2, unrealizedGain: -175, allocation: 4.74 },
        { symbol: "MSFT", shares: 75, currentPrice: 415.20, marketValue: 31140, change: 5.7, unrealizedGain: 1500, allocation: 20.76 }
    ],
    performance: { daily: 1.59, weekly: -0.23, monthly: 4.81, yearly: 12.45 }
};

const mockMarketData = [
    { symbol: "AAPL", price: 185.50, change: 2.3, trend: "bullish", volume: 45234123, beta: 1.08 },
    { symbol: "GOOGL", price: 142.30, change: -1.2, trend: "bearish", volume: 32158974, beta: 1.15 },
    { symbol: "MSFT", price: 415.20, change: 5.7, trend: "bullish", volume: 28947651, beta: 0.97 }
];

// Serve static files
app.use(express.static(__dirname));
app.use(express.json());

// API endpoints
app.get('/api/portfolio', (req, res) => {
    res.json(mockPortfolio);
});

app.get('/api/market-data', (req, res) => {
    res.json(mockMarketData);
});

app.post('/api/run-analysis', async (req, res) => {
    const { userQuery } = req.body;
    
    try {
        console.log('🚀 Starting real-time agent analysis...');
        
        // Get client socket for real-time updates
        const clientSockets = Array.from(io.sockets.sockets.values());
        const socket = clientSockets[0]; // Use first connected client
        
        if (socket) {
            await runMultiAgentAnalysis(socket, userQuery || "Optimize portfolio for better risk-adjusted returns");
            res.json({ success: true, message: 'Analysis completed' });
        } else {
            res.json({ success: false, message: 'No clients connected' });
        }
        
    } catch (error) {
        console.error('Analysis failed:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// WebSocket connection handling
io.on('connection', (socket) => {
    console.log('🔌 Client connected to dashboard');
    
    // Send initial data
    socket.emit('portfolio-update', mockPortfolio);
    socket.emit('market-update', mockMarketData);
    
    // Handle analysis request
    socket.on('run-analysis', async (data) => {
        try {
            await runMultiAgentAnalysis(socket, data.query || "Optimize portfolio for better risk-adjusted returns");
        } catch (error) {
            socket.emit('analysis-error', { message: error.message });
        }
    });
    
    socket.on('disconnect', () => {
        console.log('🔌 Client disconnected');
    });
});

// Run real multi-agent analysis with LLM
async function runMultiAgentAnalysis(socket, userQuery) {
    const agents = [
        {
            name: 'orchestrator',
            title: 'Orchestrator Agent',
            icon: '🎯',
            prompt: `You are an orchestrator agent. Analyze this user request and plan the workflow:
            
            User Request: "${userQuery}"
            Portfolio: ${JSON.stringify(mockPortfolio)}
            
            Provide a brief analysis of what needs to be done and which agents to activate.
            Keep response under 100 words.`
        },
        {
            name: 'research',
            title: 'Research Agent', 
            icon: '🔍',
            prompt: `You are a research agent analyzing market conditions:
            
            Portfolio Holdings: ${JSON.stringify(mockPortfolio.holdings)}
            Market Data: ${JSON.stringify(mockMarketData)}
            
            Analyze current market conditions for each holding and identify opportunities/risks.
            Keep response under 150 words.`
        },
        {
            name: 'analysis',
            title: 'Analysis Agent',
            icon: '📊', 
            prompt: `You are an analysis agent optimizing the portfolio:
            
            Current Portfolio: ${JSON.stringify(mockPortfolio)}
            User Request: "${userQuery}"
            
            Provide specific optimization recommendations with target allocations.
            Keep response under 150 words.`
        },
        {
            name: 'transaction',
            title: 'Transaction Agent',
            icon: '💼',
            prompt: `You are a transaction agent planning trades:
            
            Current Holdings: ${JSON.stringify(mockPortfolio.holdings)}
            Available Cash: $${mockPortfolio.cash}
            
            Plan specific buy/sell orders needed for optimization. Include exact share quantities.
            Keep response under 100 words.`
        },
        {
            name: 'alert',
            title: 'Alert Agent',
            icon: '🔔',
            prompt: `You are an alert agent setting up monitoring:
            
            Portfolio: ${JSON.stringify(mockPortfolio)}
            
            Set up specific alerts and thresholds for monitoring the optimized portfolio.
            Keep response under 100 words.`
        }
    ];
    
    socket.emit('analysis-started', { totalSteps: agents.length });
    
    const results = {};
    
    for (let i = 0; i < agents.length; i++) {
        const agent = agents[i];
        
        // Notify client that agent is starting
        socket.emit('agent-started', {
            agent: agent.name,
            title: agent.title,
            icon: agent.icon,
            step: i + 1,
            totalSteps: agents.length,
            inputData: getAgentInputData(agent.name),
            prompt: agent.prompt
        });
        
        try {
            // Call real LLM
            const startTime = Date.now();
            
            const completion = await openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    { 
                        role: 'system', 
                        content: `You are a specialized financial ${agent.title.toLowerCase()}. Provide specific, actionable insights based on the data provided.` 
                    },
                    { role: 'user', content: agent.prompt }
                ],
                temperature: 0.3,
                max_tokens: 200
            });
            
            const executionTime = Date.now() - startTime;
            const response = completion.choices[0]?.message?.content || 'No response generated';
            
            results[agent.name] = {
                response,
                executionTime,
                tokens: completion.usage?.total_tokens || 0
            };
            
            // Send progress update
            socket.emit('agent-progress', {
                agent: agent.name,
                progress: Math.round(((i + 0.5) / agents.length) * 100),
                message: `Processing with ${agent.title}...`
            });
            
            // Small delay to show progress
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Notify client that agent completed
            socket.emit('agent-completed', {
                agent: agent.name,
                title: agent.title,
                icon: agent.icon,
                response: response,
                executionTime,
                tokens: completion.usage?.total_tokens || 0,
                step: i + 1,
                totalSteps: agents.length
            });
            
        } catch (error) {
            console.error(`${agent.title} failed:`, error);
            
            results[agent.name] = {
                response: `Error: ${error.message}`,
                executionTime: 0,
                tokens: 0,
                error: true
            };
            
            socket.emit('agent-error', {
                agent: agent.name,
                title: agent.title,
                error: error.message
            });
        }
        
        // Brief pause between agents
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // Send final analysis complete
    socket.emit('analysis-completed', {
        results,
        summary: generateAnalysisSummary(results),
        totalExecutionTime: Object.values(results).reduce((sum, r) => sum + (r.executionTime || 0), 0),
        totalTokens: Object.values(results).reduce((sum, r) => sum + (r.tokens || 0), 0)
    });
    
    // Update portfolio metrics (simulated)
    const updatedMetrics = {
        sharpeRatio: (1.34 + (Math.random() - 0.5) * 0.3).toFixed(2),
        portfolioBeta: (0.97 + (Math.random() - 0.5) * 0.2).toFixed(2),
        diversificationScore: (7.2 + (Math.random() - 0.5) * 1.5).toFixed(1),
        riskLevel: ['Low', 'Moderate-Low', 'Moderate', 'Moderate-High'][Math.floor(Math.random() * 4)]
    };
    
    socket.emit('metrics-update', updatedMetrics);
    
    console.log('✅ Multi-agent analysis completed');
}

// Get input data for each agent for transparency
function getAgentInputData(agentName) {
    switch(agentName) {
        case 'orchestrator':
            return {
                userRequest: "Optimize portfolio for better risk-adjusted returns",
                currentPortfolio: mockPortfolio,
                availableAgents: ["research", "analysis", "transaction", "alert"]
            };
        case 'research':
            return {
                portfolioHoldings: mockPortfolio.holdings,
                marketData: mockMarketData,
                researchScope: "Analyze market conditions and trends for each holding"
            };
        case 'analysis':
            return {
                currentPortfolio: mockPortfolio,
                marketInsights: "Market research results will be provided by Research Agent",
                optimizationGoal: "Better risk-adjusted returns while maintaining moderate risk"
            };
        case 'transaction':
            return {
                currentHoldings: mockPortfolio.holdings,
                availableCash: mockPortfolio.cash,
                optimizationRecommendations: "Portfolio optimization results from Analysis Agent"
            };
        case 'alert':
            return {
                portfolio: mockPortfolio,
                marketData: mockMarketData,
                monitoringRequirements: "Set up comprehensive alerts for optimized portfolio"
            };
        default:
            return { message: `Input data for ${agentName} agent` };
    }
}

// Generate analysis summary
function generateAnalysisSummary(results) {
    const successfulAgents = Object.values(results).filter(r => !r.error).length;
    const totalTokens = Object.values(results).reduce((sum, r) => sum + (r.tokens || 0), 0);
    const avgExecutionTime = Object.values(results).reduce((sum, r) => sum + (r.executionTime || 0), 0) / Object.keys(results).length;
    
    return {
        successfulAgents,
        totalAgents: Object.keys(results).length,
        totalTokens,
        avgExecutionTime: Math.round(avgExecutionTime),
        recommendation: successfulAgents >= 4 ? 'Portfolio optimization recommendations are ready for implementation' : 'Some analysis steps encountered issues - review individual agent outputs'
    };
}

// Start server
const PORT = 3001;
server.listen(PORT, () => {
    console.log(`🌐 Multi-Agent Dashboard running at http://localhost:${PORT}`);
    console.log(`📊 Real-time agent visualization available`);
    console.log(`🤖 Connected to OpenAI for real LLM agent behavior`);
    console.log(`📁 Dashboard files: ${__dirname}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('🛑 Shutting down dashboard server...');
    server.close();
});