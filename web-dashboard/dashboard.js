// Multi-Agent Dashboard JavaScript
let portfolioChart;
let currentAnalysis = null;
let socket;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeCharts();
    initializeWebSocket();
    
    // Add click handlers for agent steps
    document.querySelectorAll('.agent-step').forEach(step => {
        step.addEventListener('click', () => showAgentDetails(step.dataset.agent));
    });
});

// Initialize portfolio chart
function initializeCharts() {
    const ctx = document.getElementById('portfolioChart');
    if (!ctx) {
        console.error('Portfolio chart canvas not found');
        return;
    }
    
    try {
        portfolioChart = new Chart(ctx.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['AAPL', 'GOOGL', 'MSFT', 'Cash'],
                datasets: [{
                    data: [12.37, 4.74, 20.76, 16.67],
                    backgroundColor: [
                        '#007AFF',  // Apple Blue
                        '#FF3B30',  // Google Red
                        '#30D158',  // Microsoft Green
                        '#FF9500'   // Cash Orange
                    ],
                    borderWidth: 4,
                    borderColor: '#FFFFFF',
                    hoverBorderWidth: 6,
                    hoverBorderColor: '#FFFFFF'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 14,
                                weight: '600',
                                family: "'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                            },
                            color: '#2D3748',
                            boxWidth: 12,
                            boxHeight: 12
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(45, 55, 72, 0.95)',
                        titleFont: {
                            size: 16,
                            weight: '700'
                        },
                        bodyFont: {
                            size: 14,
                            weight: '600'
                        },
                        cornerRadius: 8,
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${percentage}% ($${(value * 1000).toLocaleString()})`;
                            }
                        }
                    }
                },
                animation: {
                    animateRotate: true,
                    duration: 1200,
                    easing: 'easeOutQuart'
                },
                hover: {
                    animationDuration: 300
                }
            }
        });
        
        console.log('✅ Portfolio chart initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize portfolio chart:', error);
    }
}

// Initialize WebSocket for real-time updates
function initializeWebSocket() {
    socket = io();
    
    socket.on('connect', () => {
        console.log('✅ Connected to agent server');
        addLogEntry('success', 'Connected to real-time agent server');
    });
    
    socket.on('analysis-started', (data) => {
        addLogEntry('info', `Starting analysis with ${data.totalSteps} agents...`);
        showDataTransparency();
        initializeAgentDataCards(data.totalSteps);
    });
    
    socket.on('agent-started', (data) => {
        const step = document.querySelector(`[data-agent="${data.agent}"]`);
        step.classList.add('active');
        step.querySelector('.agent-status').textContent = 'Processing...';
        addLogEntry('info', `${data.icon} ${data.title} started (Step ${data.step}/${data.totalSteps})`);
        
        // Update data transparency card
        updateAgentDataCard(data.agent, 'started', data);
    });
    
    socket.on('agent-progress', (data) => {
        const step = document.querySelector(`[data-agent="${data.agent}"]`);
        step.querySelector('.agent-status').textContent = `${data.message} (${data.progress}%)`;
    });
    
    socket.on('agent-completed', (data) => {
        const step = document.querySelector(`[data-agent="${data.agent}"]`);
        step.classList.remove('active');
        step.classList.add('completed');
        step.querySelector('.agent-status').textContent = 'Completed ✓';
        
        addLogEntry('success', `${data.icon} ${data.title} completed in ${data.executionTime}ms`);
        addLogEntry('info', `AI Response: ${data.response.substring(0, 150)}...`);
        
        // Update data transparency card with full response
        updateAgentDataCard(data.agent, 'completed', data);
    });
    
    socket.on('agent-error', (data) => {
        const step = document.querySelector(`[data-agent="${data.agent}"]`);
        step.classList.remove('active');
        step.querySelector('.agent-status').textContent = 'Error ❌';
        addLogEntry('error', `${data.title} failed: ${data.error}`);
    });
    
    socket.on('analysis-completed', (data) => {
        addLogEntry('success', `Analysis completed! ${data.summary.successfulAgents}/${data.summary.totalAgents} agents succeeded`);
        addLogEntry('info', `Total execution: ${data.totalExecutionTime}ms | Tokens used: ${data.totalTokens}`);
        addLogEntry('info', `Recommendation: ${data.summary.recommendation}`);
        
        // Update metrics and enable button
        updateMetricsFromServer(data.metrics);
        updatePortfolioChart();
        
        const button = document.querySelector('.run-analysis-btn');
        button.textContent = '✅ Analysis Complete';
        setTimeout(() => {
            button.textContent = '🚀 Run AI Analysis';
            button.disabled = false;
        }, 3000);
    });
    
    socket.on('metrics-update', (data) => {
        updateMetricsFromServer(data);
    });
    
    socket.on('disconnect', () => {
        addLogEntry('warning', 'Disconnected from agent server');
    });
}

// Run real agent analysis via WebSocket
async function runAgentAnalysis() {
    const button = document.querySelector('.run-analysis-btn');
    
    button.disabled = true;
    button.textContent = '🔄 Analyzing...';
    
    // Clear previous logs
    const logContainer = document.getElementById('decisionLog');
    logContainer.innerHTML = '';
    
    // Reset agent steps
    document.querySelectorAll('.agent-step').forEach(step => {
        step.classList.remove('active', 'completed');
    });
    
    // Send analysis request to server
    if (socket && socket.connected) {
        socket.emit('run-analysis', {
            query: 'Optimize my portfolio for better risk-adjusted returns while maintaining moderate risk'
        });
    } else {
        addLogEntry('error', 'Not connected to agent server');
        button.textContent = '❌ Connection Error';
        setTimeout(() => {
            button.textContent = '🚀 Run AI Analysis';
            button.disabled = false;
        }, 3000);
    }
}

// Simulate agent workflow with real API calls
async function simulateAgentWorkflow() {
    const agents = [
        { name: 'orchestrator', title: 'Orchestrator', duration: 2000, query: 'Analyze user request and coordinate agents' },
        { name: 'research', title: 'Research Agent', duration: 3000, query: 'Research market conditions for AAPL, GOOGL, MSFT' },
        { name: 'analysis', title: 'Analysis Agent', duration: 4000, query: 'Optimize portfolio allocation for risk-adjusted returns' },
        { name: 'transaction', title: 'Transaction Agent', duration: 3000, query: 'Plan specific trades and validate feasibility' },
        { name: 'alert', title: 'Alert Agent', duration: 2000, query: 'Monitor thresholds and generate notifications' }
    ];
    
    for (const agent of agents) {
        await executeAgent(agent);
    }
    
    // Update metrics after analysis
    updateMetrics();
    updatePortfolioChart();
    
    addLogEntry('success', 'Multi-agent analysis completed successfully!');
}

// Execute individual agent with real-time updates
async function executeAgent(agent) {
    const step = document.querySelector(`[data-agent="${agent.name}"]`);
    const statusElement = step.querySelector('.agent-status');
    
    // Mark as active
    step.classList.add('active');
    statusElement.textContent = 'Processing...';
    addLogEntry('info', `${agent.title} started: ${agent.query}`);
    
    // Simulate processing time with progress updates
    await new Promise(resolve => {
        let progress = 0;
        const interval = setInterval(() => {
            progress += 20;
            statusElement.textContent = `Processing... ${progress}%`;
            
            if (progress >= 100) {
                clearInterval(interval);
                resolve();
            }
        }, agent.duration / 5);
    });
    
    // Mark as completed
    step.classList.remove('active');
    step.classList.add('completed');
    statusElement.textContent = 'Completed ✓';
    
    // Add agent-specific results
    const results = generateAgentResults(agent.name);
    addLogEntry('success', `${agent.title} completed: ${results}`);
    
    // Small delay between agents
    await new Promise(resolve => setTimeout(resolve, 500));
}

// Generate realistic agent results
function generateAgentResults(agentName) {
    const results = {
        orchestrator: 'Identified portfolio optimization request, activated Research → Analysis → Transaction → Alert workflow',
        research: 'Found AAPL bullish (+1.25%), GOOGL bearish (-0.84%), MSFT bullish (+1.39%). Tech sector concentration risk identified.',
        analysis: 'Calculated portfolio beta: 0.97, Sharpe ratio: 1.34. Recommends reducing GOOGL (4.74% → 2%), increasing diversification.',
        transaction: 'Planned: Sell 25 GOOGL shares ($3,557), Buy 8 AAPL shares ($1,484). Estimated fees: $19.98. Net cash: $2,053.',
        alert: 'Set alerts: AAPL >$190 (bullish breakout), GOOGL <$140 (stop loss), Portfolio rebalancing reminder in 30 days.'
    };
    
    return results[agentName] || 'Processing completed';
}

// Add log entry with timestamp
function addLogEntry(type, message) {
    const logContainer = document.getElementById('decisionLog');
    const timestamp = new Date().toLocaleTimeString();
    
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `
        <div class="log-timestamp">${timestamp}</div>
        <div>${message}</div>
    `;
    
    logContainer.appendChild(entry);
    // NO AUTO-SCROLLING - let user control their view
}

// Show detailed agent information
function showAgentDetails(agentName) {
    const details = {
        orchestrator: {
            description: 'Coordinates multi-agent workflows and manages task routing',
            capabilities: ['Request Analysis', 'Agent Coordination', 'Workflow Management'],
            status: 'Ready'
        },
        research: {
            description: 'Analyzes market conditions and gathers financial intelligence',
            capabilities: ['Market Data Analysis', 'Trend Identification', 'Risk Assessment'],
            status: 'Connected to market feeds'
        },
        analysis: {
            description: 'Performs portfolio optimization and risk calculations',
            capabilities: ['Portfolio Analytics', 'Risk Metrics', 'Optimization Algorithms'],
            status: 'Models loaded'
        },
        transaction: {
            description: 'Plans and validates trade execution strategies',
            capabilities: ['Trade Planning', 'Cost Analysis', 'Risk Validation'],
            status: 'Trading systems ready'
        },
        alert: {
            description: 'Monitors thresholds and manages notifications',
            capabilities: ['Threshold Monitoring', 'Alert Generation', 'Notification Delivery'],
            status: 'Monitoring active'
        }
    };
    
    const detail = details[agentName];
    if (detail) {
        addLogEntry('info', `${agentName.charAt(0).toUpperCase() + agentName.slice(1)} Agent: ${detail.description}. Capabilities: ${detail.capabilities.join(', ')}`);
    }
}

// Update metrics after analysis
function updateMetrics() {
    // Simulate updated metrics after analysis
    const metrics = {
        sharpeRatio: (1.34 + (Math.random() - 0.5) * 0.2).toFixed(2),
        portfolioBeta: (0.97 + (Math.random() - 0.5) * 0.1).toFixed(2),
        diversificationScore: (7.2 + (Math.random() - 0.5) * 1.0).toFixed(1),
        riskLevel: Math.random() > 0.5 ? 'Moderate' : 'Moderate-Low'
    };
    
    updateMetricsFromServer(metrics);
}

// Update metrics from server data
function updateMetricsFromServer(metrics) {
    Object.keys(metrics).forEach(key => {
        const element = document.getElementById(key);
        if (element) {
            // Animate the value change
            element.style.transform = 'scale(1.2)';
            element.style.color = '#3182CE';
            
            setTimeout(() => {
                element.textContent = metrics[key];
                element.style.transform = 'scale(1)';
                element.style.color = '#2D3748';
            }, 300);
        }
    });
}

// Update portfolio chart with new allocations
function updatePortfolioChart() {
    if (portfolioChart && portfolioChart.data) {
        try {
            // Simulate optimized allocations based on agent recommendations
            const newData = [18.5, 3.2, 28.3, 15.0]; // AAPL, GOOGL, MSFT, Cash
            
            portfolioChart.data.datasets[0].data = newData;
            // Ensure high-contrast colors are maintained
            portfolioChart.data.datasets[0].backgroundColor = [
                '#007AFF',  // Apple Blue
                '#FF3B30',  // Google Red  
                '#30D158',  // Microsoft Green
                '#FF9500'   // Cash Orange
            ];
            portfolioChart.update('active');
            
            addLogEntry('success', `📊 Portfolio allocation optimized: AAPL ${newData[0]}%, GOOGL ${newData[1]}%, MSFT ${newData[2]}%, Cash ${newData[3]}%`);
            console.log('✅ Portfolio chart updated successfully');
        } catch (error) {
            console.error('❌ Failed to update portfolio chart:', error);
        }
    } else {
        console.warn('⚠️ Portfolio chart not initialized, attempting to reinitialize...');
        initializeCharts();
    }
}

// Real-time data updates (simulated)
function simulateRealTimeUpdates() {
    setInterval(() => {
        // Simulate small price movements
        const holdings = document.querySelectorAll('.holding-item');
        holdings.forEach((holding, index) => {
            const changeElement = holding.querySelector('.holding-change');
            if (changeElement) {
                const isPositive = Math.random() > 0.4; // 60% chance of positive
                const change = (Math.random() * 50 + 10).toFixed(0); // $10-$60 change
                const sign = isPositive ? '+' : '-';
                
                changeElement.textContent = `${sign}$${change}`;
                changeElement.className = `holding-change ${isPositive ? 'positive' : 'negative'}`;
            }
        });
    }, 10000); // Update every 10 seconds
}

// Start real-time updates
simulateRealTimeUpdates();

// Show data transparency panel
function showDataTransparency() {
    const panel = document.getElementById('dataTransparency');
    panel.classList.add('visible');
    
    // NO SCROLLING - just notify
    addLogEntry('info', '🔍 Agent transparency panel is now visible on the right side');
}

// Initialize agent data cards for transparency
function initializeAgentDataCards(totalSteps) {
    const container = document.getElementById('agentDataContainer');
    container.innerHTML = '';
    
    const agents = ['orchestrator', 'research', 'analysis', 'transaction', 'alert'];
    const agentIcons = { 
        orchestrator: '🎯', 
        research: '🔍', 
        analysis: '📊', 
        transaction: '💼', 
        alert: '🔔' 
    };
    const agentTitles = {
        orchestrator: 'Orchestrator Agent',
        research: 'Research Agent',
        analysis: 'Analysis Agent', 
        transaction: 'Transaction Agent',
        alert: 'Alert Agent'
    };
    
    agents.forEach((agent, index) => {
        const card = document.createElement('div');
        card.className = 'agent-data-card';
        card.id = `data-card-${agent}`;
        
        card.innerHTML = `
            <div class="agent-data-header">
                <span style="font-size: 24px;">${agentIcons[agent]}</span>
                <span>${agentTitles[agent]}</span>
            </div>
            
            <div class="data-section">
                <div class="data-section-title">📥 Input Data</div>
                <div class="data-content" id="input-${agent}">Waiting for agent to start...</div>
            </div>
            
            <div class="data-section">
                <div class="data-section-title">🤖 AI Processing</div>
                <div class="data-content" id="processing-${agent}">Not started</div>
            </div>
            
            <div class="data-section">
                <div class="data-section-title">📤 Output & Decision</div>
                <div class="data-content" id="output-${agent}">Pending...</div>
            </div>
            
            ${index < agents.length - 1 ? '<div class="data-flow-arrow">→</div>' : ''}
        `;
        
        container.appendChild(card);
    });
}

// Update agent data card with transparency info
function updateAgentDataCard(agentName, status, data) {
    const card = document.getElementById(`data-card-${agentName}`);
    const inputElement = document.getElementById(`input-${agentName}`);
    const processingElement = document.getElementById(`processing-${agentName}`);
    const outputElement = document.getElementById(`output-${agentName}`);
    
    if (!card) return;
    
    if (status === 'started') {
        card.classList.add('active');
        
        // Show readable input data
        const inputData = data.inputData || getAgentInputData(agentName);
        const readableInput = formatDataForDisplay(inputData);
        inputElement.innerHTML = readableInput;
        
        // Show processing status
        processingElement.innerHTML = `
            <div><strong>🤖 ${data.title}</strong></div>
            <div style="margin: 8px 0;">Model: GPT-4o-mini</div>
            <div style="font-size: 13px; color: #666;">Analyzing input data...</div>
        `;
        
    } else if (status === 'completed') {
        card.classList.remove('active');
        card.classList.add('completed');
        
        // Show processing completion
        processingElement.innerHTML = `
            <div><strong>✅ Completed</strong></div>
            <div style="margin: 4px 0;">⏱️ ${data.executionTime}ms</div>
            <div style="margin: 4px 0;">🔢 ${data.tokens} tokens</div>
            <div style="margin: 4px 0;">🧠 GPT-4o-mini</div>
        `;
        
        // Show readable output
        outputElement.innerHTML = `
            <div style="margin-bottom: 12px; font-weight: bold; color: #2D3748;">🎯 AI Decision:</div>
            <div style="white-space: pre-wrap; line-height: 1.6;">${data.response}</div>
        `;
        
        // Show detailed handover information
        if (agentName !== 'alert') {
            const handoverDiv = card.querySelector('.handover-arrow');
            if (handoverDiv) {
                const handoverData = generateHandoverData(agentName, data.response);
                handoverDiv.innerHTML = `
                    <div style="text-align: center; font-size: 18px; margin-bottom: 8px;">⬇️</div>
                    <div class="data-handover">
                        <strong>Passing to Next Agent:</strong><br>
                        ${handoverData}
                    </div>
                `;
            }
        }
    }
}

// Get input data for each agent
function getAgentInputData(agentName) {
    const mockPortfolio = {
        totalValue: 150000,
        cash: 25000,
        holdings: [
            { symbol: "AAPL", shares: 100, currentPrice: 185.50, marketValue: 18550, change: 2.3, allocation: 12.37 },
            { symbol: "GOOGL", shares: 50, currentPrice: 142.30, marketValue: 7115, change: -1.2, allocation: 4.74 },
            { symbol: "MSFT", shares: 75, currentPrice: 415.20, marketValue: 31140, change: 5.7, allocation: 20.76 }
        ]
    };
    
    const mockMarketData = [
        { symbol: "AAPL", price: 185.50, change: 2.3, trend: "bullish", volume: 45234123, beta: 1.08 },
        { symbol: "GOOGL", price: 142.30, change: -1.2, trend: "bearish", volume: 32158974, beta: 1.15 },
        { symbol: "MSFT", price: 415.20, change: 5.7, trend: "bullish", volume: 28947651, beta: 0.97 }
    ];
    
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
                researchScope: "Analyze market conditions and trends"
            };
        case 'analysis':
            return {
                currentPortfolio: mockPortfolio,
                marketInsights: "From Research Agent",
                optimizationGoal: "Better risk-adjusted returns"
            };
        case 'transaction':
            return {
                currentHoldings: mockPortfolio.holdings,
                availableCash: mockPortfolio.cash,
                optimizationRecommendations: "From Analysis Agent"
            };
        case 'alert':
            return {
                portfolio: mockPortfolio,
                marketData: mockMarketData,
                monitoringRequirements: "Set up alerts for portfolio"
            };
        default:
            return { message: "Agent input data" };
    }
}

// Summarize input data for compact display
function summarizeInputData(inputData) {
    if (inputData.userRequest) return `User: ${inputData.userRequest}`;
    if (inputData.portfolioHoldings) return `Holdings: ${inputData.portfolioHoldings.length} stocks`;
    if (inputData.currentPortfolio) return `Portfolio: $${inputData.currentPortfolio.totalValue.toLocaleString()}`;
    if (inputData.currentHoldings) return `Cash: $${inputData.availableCash.toLocaleString()}`;
    if (inputData.portfolio) return `Monitor: ${inputData.portfolio.holdings.length} assets`;
    return "Processing input data...";
}

// Generate compact handover description
function generateCompactHandover(fromAgent) {
    const handovers = {
        orchestrator: "Plan & priorities",
        research: "Market analysis",
        analysis: "Optimization plan",
        transaction: "Trade orders"
    };
    
    return handovers[fromAgent] || "Results";
}

// Format data for readable display
function formatDataForDisplay(data) {
    if (typeof data === 'string') return data;
    if (!data) return 'No data available';
    
    let formatted = '<div>';
    
    Object.keys(data).forEach(key => {
        const value = data[key];
        formatted += `<div style="margin: 8px 0;"><strong>${key}:</strong> `;
        
        if (Array.isArray(value)) {
            formatted += `<div style="margin-left: 16px;">`;
            value.forEach((item, i) => {
                if (typeof item === 'object') {
                    const itemKeys = Object.keys(item).slice(0, 3); // Show first 3 properties
                    const itemStr = itemKeys.map(k => `${k}: ${item[k]}`).join(', ');
                    formatted += `<div>• ${itemStr}${Object.keys(item).length > 3 ? '...' : ''}</div>`;
                } else {
                    formatted += `<div>• ${item}</div>`;
                }
            });
            formatted += `</div>`;
        } else if (typeof value === 'object') {
            const keys = Object.keys(value).slice(0, 2);
            const summary = keys.map(k => `${k}: ${value[k]}`).join(', ');
            formatted += `${summary}${Object.keys(value).length > 2 ? '...' : ''}`;
        } else {
            formatted += value;
        }
        formatted += '</div>';
    });
    
    formatted += '</div>';
    return formatted;
}

// Generate handover data description (legacy)
function generateHandoverData(fromAgent, response) {
    const handovers = {
        orchestrator: "Analysis plan, workflow coordination, and agent priorities",
        research: "Market conditions, trends, risks and opportunities for each holding",
        analysis: "Portfolio optimization recommendations, target allocations, and risk metrics",
        transaction: "Specific trade orders, quantities, costs, and execution plan"
    };
    
    return handovers[fromAgent] || "Analysis results and recommendations";
}

// Export functions for external use
window.runAgentAnalysis = runAgentAnalysis;
window.showAgentDetails = showAgentDetails;