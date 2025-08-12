#!/usr/bin/env node
/**
 * Streaming System Demo
 * Shows real-time event streaming capabilities
 */

import chalk from 'chalk';

console.log(chalk.blue.bold('🌐 Real-time Streaming System Demo\n'));

// Mock streaming events that would be generated
const streamingEvents = [
  {
    type: 'workflow_start',
    agentName: 'system',
    message: 'Portfolio analysis workflow initiated',
    timestamp: new Date(),
    data: { requestId: 'req_123', workflowType: 'portfolio_analysis' }
  },
  {
    type: 'agent_start',
    agentName: 'OrchestratorAgent',
    message: 'Orchestrator analyzing request type',
    timestamp: new Date(),
    data: { step: 1, totalSteps: 8 }
  },
  {
    type: 'agent_progress',
    agentName: 'OrchestratorAgent', 
    message: 'Request classification: portfolio_analysis (confidence: 95%)',
    timestamp: new Date(),
    data: { progress: 25, classification: 'portfolio_analysis' }
  },
  {
    type: 'agent_complete',
    agentName: 'OrchestratorAgent',
    message: 'Orchestrator routing to research and analysis agents',
    timestamp: new Date(),
    data: { nextAgents: ['ResearchAgent', 'AnalysisAgent'] }
  },
  {
    type: 'agent_start',
    agentName: 'ResearchAgent',
    message: 'Fetching market data for portfolio holdings',
    timestamp: new Date(),
    data: { symbols: ['AAPL', 'GOOGL', 'MSFT'] }
  },
  {
    type: 'agent_action',
    agentName: 'ResearchAgent',
    message: 'Retrieved AAPL data: $185.50 (+1.25%)',
    timestamp: new Date(),
    data: { symbol: 'AAPL', price: 185.50, change: 1.25 }
  },
  {
    type: 'agent_action',
    agentName: 'ResearchAgent', 
    message: 'Retrieved GOOGL data: $142.30 (-0.84%)',
    timestamp: new Date(),
    data: { symbol: 'GOOGL', price: 142.30, change: -0.84 }
  },
  {
    type: 'agent_action',
    agentName: 'ResearchAgent',
    message: 'Retrieved MSFT data: $415.20 (+1.39%)', 
    timestamp: new Date(),
    data: { symbol: 'MSFT', price: 415.20, change: 1.39 }
  },
  {
    type: 'agent_start',
    agentName: 'AnalysisAgent',
    message: 'Computing portfolio risk metrics',
    timestamp: new Date(),
    data: { metricsToCalculate: ['sharpe', 'beta', 'var', 'volatility'] }
  },
  {
    type: 'agent_progress',
    agentName: 'AnalysisAgent',
    message: 'Calculated Sharpe Ratio: 1.34 (Good)',
    timestamp: new Date(),
    data: { metric: 'sharpe_ratio', value: 1.34, rating: 'good' }
  },
  {
    type: 'agent_progress',
    agentName: 'AnalysisAgent',
    message: 'Calculated Portfolio Beta: 0.97 (Market-like risk)',
    timestamp: new Date(), 
    data: { metric: 'beta', value: 0.97, interpretation: 'market_like' }
  },
  {
    type: 'agent_complete',
    agentName: 'AnalysisAgent',
    message: 'Portfolio analysis complete - Generated 5 recommendations',
    timestamp: new Date(),
    data: { recommendationCount: 5, overallScore: 7.2 }
  },
  {
    type: 'agent_start',
    agentName: 'AlertAgent',
    message: 'Checking alert conditions and thresholds',
    timestamp: new Date(),
    data: { activeRules: 12, portfolioAlerts: 3 }
  },
  {
    type: 'agent_action',
    agentName: 'AlertAgent',
    message: 'TRIGGERED: AAPL price alert ($185 threshold exceeded)',
    timestamp: new Date(),
    data: { alertType: 'price_alert', symbol: 'AAPL', triggered: true }
  },
  {
    type: 'workflow_complete',
    agentName: 'system',
    message: 'Portfolio analysis workflow completed successfully',
    timestamp: new Date(),
    data: { duration: 9400, agentsExecuted: 4, recommendationsGenerated: 5 }
  }
];

// Show streaming features
console.log(chalk.cyan('🔧 Streaming System Features:'));
console.log(`  ${chalk.green('✓')} Real-time WebSocket connections`);
console.log(`  ${chalk.green('✓')} Event filtering and subscription management`);
console.log(`  ${chalk.green('✓')} Multi-client support with individual sessions`);
console.log(`  ${chalk.green('✓')} Event replay for reconnected clients`);
console.log(`  ${chalk.green('✓')} Rate limiting and throttling`);
console.log(`  ${chalk.green('✓')} Rich formatting with colors and progress bars`);
console.log(`  ${chalk.green('✓')} Multiple output channels (console, websocket, callbacks)\n`);

console.log(chalk.cyan('📡 Live Event Stream:'));
console.log(chalk.gray('─────────────────────────────────────────────────────────────────────────────\n'));

// Simulate real-time streaming
let eventIndex = 0;

function streamNextEvent() {
  if (eventIndex >= streamingEvents.length) {
    console.log('\n' + chalk.gray('─────────────────────────────────────────────────────────────────────────────'));
    console.log(chalk.green.bold('🎉 Streaming demo complete!\n'));
    
    // Show streaming statistics
    console.log(chalk.cyan('📊 Stream Statistics:'));
    console.log(`  Events streamed: ${streamingEvents.length}`);
    console.log(`  Agents involved: 4 (Orchestrator, Research, Analysis, Alert)`);
    console.log(`  Event types: ${new Set(streamingEvents.map(e => e.type)).size}`);
    console.log(`  Average event interval: ~600ms`);
    console.log();
    
    console.log(chalk.cyan('🔌 Integration Points:'));
    console.log(`  ${chalk.yellow('•')} Socket.io server on port 3001`);
    console.log(`  ${chalk.yellow('•')} Console streaming with rich formatting`);
    console.log(`  ${chalk.yellow('•')} Custom event handlers and callbacks`);
    console.log(`  ${chalk.yellow('•')} Event batching and throttling controls`);
    console.log(`  ${chalk.yellow('•')} WebSocket client subscriptions`);
    
    return;
  }

  const event = streamingEvents[eventIndex];
  const timestamp = new Date().toLocaleTimeString();
  
  // Color coding by agent
  const agentColors = {
    'system': chalk.magenta,
    'OrchestratorAgent': chalk.blue,
    'ResearchAgent': chalk.green,
    'AnalysisAgent': chalk.yellow,
    'AlertAgent': chalk.red
  };
  
  const agentColor = agentColors[event.agentName] || chalk.white;
  
  // Event type icons
  const eventIcons = {
    'workflow_start': '🚀',
    'workflow_complete': '✅',
    'agent_start': '▶️',
    'agent_complete': '✅', 
    'agent_progress': '📊',
    'agent_action': '⚡',
    'agent_error': '❌'
  };
  
  const icon = eventIcons[event.type] || '📝';
  
  // Format the streaming message
  console.log(
    chalk.gray(`[${timestamp}]`) + 
    ` [${agentColor(event.agentName.padEnd(17))}] ` +
    `${icon} ${event.message}`
  );
  
  // Show additional data for some events
  if (event.data && ['agent_progress', 'agent_action'].includes(event.type)) {
    if (event.data.progress !== undefined) {
      const progressBar = '█'.repeat(Math.floor(event.data.progress / 5)) + '░'.repeat(20 - Math.floor(event.data.progress / 5));
      console.log(chalk.gray(`${''.padStart(32)}├─ Progress: [${progressBar}] ${event.data.progress}%`));
    }
    
    if (event.data.symbols) {
      console.log(chalk.gray(`${''.padStart(32)}├─ Symbols: ${event.data.symbols.join(', ')}`));
    }
    
    if (event.data.value !== undefined) {
      console.log(chalk.gray(`${''.padStart(32)}├─ ${event.data.metric}: ${event.data.value} (${event.data.rating || event.data.interpretation || 'calculated'})`));
    }
  }
  
  eventIndex++;
  
  // Simulate realistic timing intervals
  const delay = Math.random() * 800 + 400; // 400-1200ms
  setTimeout(streamNextEvent, delay);
}

// Start the streaming demo
setTimeout(streamNextEvent, 1000);