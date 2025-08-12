#!/usr/bin/env tsx

/**
 * Multi-Agent Financial System Demo
 * 
 * This demo showcases the LangGraph-based multi-agent system for financial analysis.
 * It demonstrates how different agents coordinate to handle various financial requests.
 */

import { MockData } from '../mock/index.js';
import { executeWorkflow, streamWorkflow, getWorkflowVisualization } from '../graph/index.js';
import { getSystemStatus } from '../agents/index.js';

// Demo scenarios
const demoScenarios = [
  {
    name: 'Portfolio Analysis',
    requestType: 'portfolio_analysis' as const,
    userQuery: 'Analyze my portfolio performance and provide investment recommendations for AAPL, GOOGL, and MSFT.',
    userId: 'demo-user-1',
  },
  {
    name: 'Market Research',
    requestType: 'market_research' as const,
    userQuery: 'Research current market trends for TSLA and NVDA, including technical analysis and news sentiment.',
    userId: 'demo-user-1',
  },
  {
    name: 'Trade Execution',
    requestType: 'execute_trade' as const,
    userQuery: 'Buy 100 shares of AAPL at market price and sell 50 shares of GOOGL.',
    userId: 'demo-user-1',
  },
  {
    name: 'Alert Setup',
    requestType: 'monitor_alerts' as const,
    userQuery: 'Set up alerts for TSLA if price goes above $250 or drops below $200.',
    userId: 'demo-user-1',
  },
  {
    name: 'General Inquiry',
    requestType: 'general_inquiry' as const,
    userQuery: 'What are the current market conditions and how should I position my portfolio for the next quarter?',
    userId: 'demo-user-1',
  },
];

async function runDemo() {
  console.log('🚀 Multi-Agent Financial System Demo');
  console.log('=====================================\n');
  
  try {
    // 1. Initialize mock data
    console.log('📊 Initializing mock financial data...');
    await MockData.generateDemoData();
    
    const summary = MockData.getSummary();
    console.log(`✅ Generated data: ${summary.users} users, ${summary.portfolios} portfolios, ${summary.marketData} market data points\n`);
    
    // 2. Check system status
    console.log('🔍 Checking multi-agent system status...');
    const systemStatus = await getSystemStatus();
    console.log(`✅ System Status: ${systemStatus.systemHealth}`);
    console.log(`   Available Agents: ${systemStatus.availableAgents.join(', ')}\n`);
    
    // 3. Display workflow visualization
    console.log('🗺️ Workflow Architecture:');
    console.log(getWorkflowVisualization());
    
    // 4. Run demo scenarios
    for (const [index, scenario] of demoScenarios.entries()) {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`📋 Demo ${index + 1}: ${scenario.name}`);
      console.log(`${'='.repeat(60)}`);
      console.log(`Query: "${scenario.userQuery}"`);
      console.log(`Request Type: ${scenario.requestType}`);
      console.log(`User ID: ${scenario.userId}\n`);
      
      const requestId = `demo_${index + 1}_${Date.now()}`;
      
      if (process.argv.includes('--stream')) {
        // Stream execution for real-time updates
        console.log('🔄 Streaming workflow execution...\n');
        
        for await (const update of streamWorkflow(
          requestId,
          scenario.requestType,
          scenario.userQuery,
          scenario.userId
        )) {
          console.log(`📍 Agent: ${update.node}`);
          console.log(`   Events: ${update.state.events?.length || 0}`);
          console.log(`   Errors: ${update.state.errors?.length || 0}`);
          console.log(`   Complete: ${update.isComplete}`);
          
          if (update.isComplete) {
            console.log(`   Response: ${update.state.response || 'Workflow completed successfully'}`);
          }
          console.log('');
        }
      } else {
        // Execute workflow normally
        console.log('⚡ Executing workflow...\n');
        
        const startTime = Date.now();
        const result = await executeWorkflow(
          requestId,
          scenario.requestType,
          scenario.userQuery,
          scenario.userId
        );
        const executionTime = Date.now() - startTime;
        
        console.log('📊 Execution Results:');
        console.log(`   ⏱️  Execution Time: ${executionTime}ms`);
        console.log(`   🤖 Agents Used: ${result.agentHistory?.join(' → ') || 'None'}`);
        console.log(`   📡 Events Generated: ${result.events?.length || 0}`);
        console.log(`   ⚠️  Errors: ${result.errors?.length || 0}`);
        console.log(`   ✅ Completed: ${result.isComplete}`);
        
        if (result.errors && result.errors.length > 0) {
          console.log(`   🚨 Error Details: ${result.errors.join('; ')}`);
        }
        
        if (result.warnings && result.warnings.length > 0) {
          console.log(`   ⚠️  Warnings: ${result.warnings.join('; ')}`);
        }
        
        // Show specific results based on request type
        if (result.researchResults && Object.keys(result.researchResults).length > 0) {
          console.log(`   🔍 Research Data: ${Object.keys(result.researchResults).join(', ')}`);
        }
        
        if (result.analysisResults && Object.keys(result.analysisResults).length > 0) {
          console.log(`   📈 Analysis Results: ${Object.keys(result.analysisResults).join(', ')}`);
        }
        
        if (result.transactionResults && Object.keys(result.transactionResults).length > 0) {
          console.log(`   💼 Transaction Status: ${result.transactionResults.status || 'Unknown'}`);
        }
        
        if (result.alertResults && Object.keys(result.alertResults).length > 0) {
          console.log(`   🚨 Alert Operations: ${Object.keys(result.alertResults).join(', ')}`);
        }
        
        if (result.response) {
          console.log(`   💬 Agent Response: "${result.response}"`);
        }
      }
      
      // Brief pause between scenarios
      if (index < demoScenarios.length - 1) {
        console.log('\n⏳ Pausing before next scenario...');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.log(`\n${'='.repeat(60)}`);
    console.log('🎉 Demo completed successfully!');
    console.log(`${'='.repeat(60)}`);
    console.log('Key Features Demonstrated:');
    console.log('• 🎯 Orchestrator-based request routing');
    console.log('• 🔍 Market research and data analysis');
    console.log('• 📊 Portfolio performance analysis');
    console.log('• 💼 Transaction processing and validation');
    console.log('• 🚨 Alert monitoring and management');
    console.log('• 📡 Event streaming for real-time updates');
    console.log('• 🔗 Multi-agent coordination via LangGraph');
    console.log('• 🧪 Mock data integration for testing\n');
    
  } catch (error) {
    console.error('❌ Demo failed:', error);
    process.exit(1);
  }
}

// Command line interface
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('📖 Usage:');
  console.log('  npm run demo              # Run complete demo');
  console.log('  npm run demo -- --stream  # Run with streaming updates');
  console.log('');
  
  runDemo().catch(error => {
    console.error('❌ Unhandled error:', error);
    process.exit(1);
  });
}

export { runDemo };