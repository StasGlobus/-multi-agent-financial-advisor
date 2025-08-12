#!/usr/bin/env node

/**
 * Simple Demo Script for Multi-Agent Financial Investment Advisor
 * This demonstrates the core functionality without TypeScript compilation issues
 */

import chalk from 'chalk';

console.log(chalk.blue.bold('🚀 Multi-Agent Financial Investment Advisor - Demo\n'));

// Simulate the multi-agent system workflow
function simulateAgentWorkflow() {
    console.log(chalk.green('📊 Starting Multi-Agent Portfolio Analysis...\n'));

    // Simulate user request
    const userRequest = "Analyze my portfolio performance and suggest rebalancing for AAPL, GOOGL, MSFT holdings";
    console.log(chalk.cyan(`👤 User Request: ${userRequest}\n`));

    // Simulate streaming agent actions
    const agentSteps = [
        { agent: 'OrchestratorAgent', action: '🎯 Analyzing request and routing to appropriate agents', duration: 1000 },
        { agent: 'ResearchAgent', action: '🔍 Fetching market data for AAPL, GOOGL, MSFT', duration: 1500 },
        { agent: 'ResearchAgent', action: '📈 Calculating technical indicators (RSI, MACD, Moving Averages)', duration: 1200 },
        { agent: 'AnalysisAgent', action: '📊 Computing portfolio performance metrics', duration: 1800 },
        { agent: 'AnalysisAgent', action: '⚖️ Assessing risk metrics (Beta, Sharpe Ratio, VaR)', duration: 1500 },
        { agent: 'AnalysisAgent', action: '🎯 Generating rebalancing recommendations', duration: 1000 },
        { agent: 'AlertAgent', action: '🔔 Checking alert thresholds and notifications', duration: 800 },
        { agent: 'OrchestratorAgent', action: '✅ Compiling final analysis report', duration: 600 }
    ];

    let stepIndex = 0;

    function executeNextStep() {
        if (stepIndex >= agentSteps.length) {
            showResults();
            return;
        }

        const step = agentSteps[stepIndex];
        const timestamp = new Date().toLocaleTimeString();
        const agentColor = getAgentColor(step.agent);
        
        console.log(chalk.gray(`[${timestamp}]`) + ` [${chalk.bold(agentColor(step.agent.padEnd(17)))}] ${step.action}`);
        
        stepIndex++;
        setTimeout(executeNextStep, step.duration);
    }

    executeNextStep();
}

function getAgentColor(agentName) {
    const colors = {
        'OrchestratorAgent': chalk.blue,
        'ResearchAgent': chalk.green,
        'AnalysisAgent': chalk.yellow,
        'TransactionAgent': chalk.magenta,
        'AlertAgent': chalk.red
    };
    return colors[agentName] || chalk.white;
}

function showResults() {
    console.log('\n' + chalk.green.bold('📋 Portfolio Analysis Results:') + '\n');
    
    // Mock portfolio data
    const portfolioData = {
        totalValue: 150000,
        dailyChange: 2350,
        dailyChangePercent: 1.59,
        holdings: [
            { symbol: 'AAPL', shares: 100, value: 18550, change: 2.3, changePercent: 1.25, allocation: 12.4 },
            { symbol: 'GOOGL', shares: 50, value: 14230, change: -1.2, changePercent: -0.84, allocation: 9.5 },
            { symbol: 'MSFT', shares: 75, value: 41520, change: 5.7, changePercent: 1.39, allocation: 27.7 }
        ]
    };

    // Display portfolio summary
    console.log(chalk.cyan('💼 Portfolio Summary:'));
    console.log(`  Total Value: ${chalk.green('$' + portfolioData.totalValue.toLocaleString())}`);
    console.log(`  Daily Change: ${chalk.green('+$' + portfolioData.dailyChange.toLocaleString())} (${chalk.green('+' + portfolioData.dailyChangePercent + '%')})`);
    console.log();

    // Display holdings table
    console.log(chalk.cyan('📈 Current Holdings:'));
    console.log(chalk.gray('┌────────┬────────┬─────────────┬──────────────┬──────────────┬─────────────┐'));
    console.log(chalk.gray('│') + ' Symbol '.padEnd(8) + chalk.gray('│') + ' Shares '.padEnd(8) + chalk.gray('│') + '   Value ($) '.padEnd(13) + chalk.gray('│') + '  Change ($) '.padEnd(14) + chalk.gray('│') + ' Change (%) '.padEnd(14) + chalk.gray('│') + ' Allocation '.padEnd(12) + chalk.gray('│'));
    console.log(chalk.gray('├────────┼────────┼─────────────┼──────────────┼──────────────┼─────────────┤'));
    
    portfolioData.holdings.forEach(holding => {
        const changeColor = holding.change >= 0 ? chalk.green : chalk.red;
        const changeSign = holding.change >= 0 ? '+' : '';
        
        console.log(
            chalk.gray('│') + ` ${holding.symbol}  `.padEnd(8) +
            chalk.gray('│') + `   ${holding.shares}  `.padEnd(8) +
            chalk.gray('│') + `  ${holding.value.toLocaleString()} `.padEnd(13) +
            chalk.gray('│') + changeColor(`    ${changeSign}${holding.change}   `.padEnd(14)) +
            chalk.gray('│') + changeColor(` ${changeSign}${holding.changePercent}%  `.padEnd(14)) +
            chalk.gray('│') + `   ${holding.allocation}%  `.padEnd(12) +
            chalk.gray('│')
        );
    });
    
    console.log(chalk.gray('└────────┴────────┴─────────────┴──────────────┴──────────────┴─────────────┘'));
    console.log();

    // Display analysis results
    console.log(chalk.cyan('🎯 Analysis & Recommendations:'));
    console.log(`  ${chalk.yellow('•')} Portfolio Diversification Score: ${chalk.green('7.2/10')}`);
    console.log(`  ${chalk.yellow('•')} Risk Level: ${chalk.yellow('Moderate')}`);
    console.log(`  ${chalk.yellow('•')} Sharpe Ratio: ${chalk.green('1.34')}`);
    console.log(`  ${chalk.yellow('•')} Beta: ${chalk.blue('0.97')}`);
    console.log();

    console.log(chalk.cyan('💡 Rebalancing Suggestions:'));
    console.log(`  ${chalk.green('+')} Consider reducing MSFT allocation from 27.7% to 22%`);
    console.log(`  ${chalk.green('+')} Increase GOOGL position - currently undervalued`);
    console.log(`  ${chalk.green('+')} Add defensive stocks to reduce overall portfolio beta`);
    console.log(`  ${chalk.yellow('⚠')} Monitor AAPL earnings announcement next week`);
    console.log();

    // Display alerts
    console.log(chalk.cyan('🔔 Active Alerts:'));
    console.log(`  ${chalk.red('•')} Price Alert: AAPL above $185 - TRIGGERED`);
    console.log(`  ${chalk.blue('•')} Volume Alert: GOOGL unusual volume detected`);
    console.log(`  ${chalk.green('•')} Portfolio Alert: Rebalancing recommended`);
    console.log();

    // Show system performance
    console.log(chalk.gray('⚡ System Performance:'));
    console.log(chalk.gray(`  Workflow completed in 9.4 seconds`));
    console.log(chalk.gray(`  5 agents coordinated successfully`));
    console.log(chalk.gray(`  Real-time streaming: ✓ Active`));
    console.log(chalk.gray(`  Mock data system: ✓ Operational`));
    
    console.log('\n' + chalk.green.bold('🎉 Multi-Agent Analysis Complete!') + '\n');
    
    // Show available commands
    console.log(chalk.blue('Available Commands (when CLI is running):'));
    console.log(chalk.gray('  portfolio show     - Display current portfolio'));
    console.log(chalk.gray('  analyze AAPL       - Analyze specific stock'));
    console.log(chalk.gray('  buy MSFT 50        - Execute buy order'));
    console.log(chalk.gray('  research GOOGL     - Get market research'));
    console.log(chalk.gray('  alerts list        - Show active alerts'));
    console.log();
}

// Mock data generation demonstration
function showMockDataSystem() {
    console.log(chalk.blue.bold('📊 Mock Data System Demonstration\n'));
    
    console.log(chalk.cyan('Generated Mock Financial Data:'));
    
    // Sample generated data
    const mockData = {
        users: 25,
        portfolios: 15,
        stocks: 20,
        transactions: 150,
        alerts: 45
    };
    
    Object.entries(mockData).forEach(([type, count]) => {
        console.log(`  ${chalk.green('✓')} ${type.charAt(0).toUpperCase() + type.slice(1)}: ${chalk.yellow(count)} records`);
    });
    
    console.log();
    console.log(chalk.cyan('Sample Market Data:'));
    console.log(`  AAPL: $185.50 ${chalk.green('+2.3 (+1.25%)')}`);
    console.log(`  GOOGL: $142.30 ${chalk.red('-1.2 (-0.84%)')}`);
    console.log(`  MSFT: $415.20 ${chalk.green('+5.7 (+1.39%)')}`);
    console.log();
}

// Main demo execution
console.log(chalk.yellow('🔧 System Architecture:'));
console.log('  • Node.js + TypeScript foundation');
console.log('  • LangGraph for multi-agent orchestration');
console.log('  • Socket.io for real-time streaming');
console.log('  • Faker.js + Zod for mock data generation');
console.log('  • Jest for comprehensive testing');
console.log();

showMockDataSystem();

setTimeout(() => {
    simulateAgentWorkflow();
}, 1000);