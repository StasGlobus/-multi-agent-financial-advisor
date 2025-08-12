/**
 * Basic Usage Examples
 * 
 * This file demonstrates basic usage patterns for the Multi-Agent Financial System,
 * including application startup, agent execution, and data access.
 */

import { Application } from '../../src/index.js';
import { MockData } from '../../src/mock/index.js';
import { FinancialCLI } from '../../src/cli/index.js';
import { AgentEventEmitter } from '../../src/events/agentEventEmitter.js';
import { StateManager, AGENT_NAMES } from '../../src/graph/stateManager.js';
import { ResearchAgent } from '../../src/agents/research/ResearchAgent.js';
import { AnalysisAgent } from '../../src/agents/analysis/AnalysisAgent.js';
import { OrchestratorAgent } from '../../src/agents/orchestrator/OrchestratorAgent.js';

/**
 * Example 1: Basic Application Setup and Startup
 */
export async function basicApplicationSetup() {
  console.log('=== Basic Application Setup ===');
  
  // Create application with configuration
  const app = new Application({
    appName: 'My Financial Advisor',
    environment: 'development',
    port: 3000,
    enableStreaming: true,
    enableMockData: true,
  });
  
  // Start the application
  try {
    console.log('Starting application...');
    await app.start();
    console.log('Application started successfully!');
    
    // Get configuration
    const config = app.getConfig();
    console.log('Current configuration:', config);
    
    // Stop the application when done
    await app.stop();
    
  } catch (error) {
    console.error('Failed to start application:', error);
  }
}

/**
 * Example 2: Mock Data Generation and Usage
 */
export async function mockDataBasics() {
  console.log('\n=== Mock Data Basics ===');
  
  // Clear any existing data
  MockData.clearAll();
  
  // Generate sample data
  console.log('Generating sample data...');
  const result = await MockData.generateSampleData({
    userCount: 5,
    stockCount: 20,
    portfoliosPerUser: 2,
    transactionsPerPortfolio: 10,
    alertsPerUser: 3,
    historicalDays: 30,
    includeMarketAlerts: true,
  });
  
  console.log('Generation complete:', result);
  
  // Get data summary
  const summary = MockData.getSummary();
  console.log('Data summary:', summary);
  
  // Access specific data
  const testUser = await MockData.getTestUser();
  console.log('Test user:', {
    email: testUser.email,
    name: `${testUser.firstName} ${testUser.lastName}`,
    accountType: testUser.accountType,
    riskTolerance: testUser.preferences.riskTolerance,
  });
  
  // Get user's portfolios
  const portfolios = await MockData.getTestUserPortfolios();
  console.log(`Test user has ${portfolios.length} portfolios:`);
  portfolios.forEach(portfolio => {
    console.log(`  - ${portfolio.name}: $${portfolio.totalValue.toLocaleString()}`);
  });
  
  // Get market data
  const stocks = MockData.store.getAllMarketData({ limit: 5 });
  console.log('Sample stocks:');
  stocks.data.forEach(stock => {
    console.log(`  - ${stock.symbol} (${stock.companyName}): $${stock.currentPrice}`);
  });
}

/**
 * Example 3: Direct Agent Execution
 */
export async function directAgentExecution() {
  console.log('\n=== Direct Agent Execution ===');
  
  // Ensure we have test data
  await MockData.generateTestData();
  const testUser = await MockData.getTestUser();
  
  // Create initial state
  const state = StateManager.createInitialState(
    'req-001',
    'market_research',
    'Analyze AAPL stock performance and trends',
    testUser.userId
  );
  
  // Create and execute research agent
  console.log('Creating research agent...');
  const researchAgent = new ResearchAgent();
  
  console.log('Executing research agent...');
  const researchResult = await researchAgent.execute(state);
  
  console.log('Research completed:', {
    success: researchResult.researchResults ? Object.keys(researchResult.researchResults).length > 0 : false,
    symbols: researchResult.researchResults?.marketData?.map((d: any) => d.symbol) || [],
    trends: researchResult.researchResults?.trends?.length || 0,
    news: researchResult.researchResults?.newsImpact?.length || 0,
  });
  
  // Check agent metrics
  const metrics = researchAgent.getMetrics();
  console.log('Agent metrics:', {
    executionTime: metrics.executionTime,
    apiCalls: metrics.apiCalls,
    cacheHits: metrics.cacheHits,
    cacheMisses: metrics.cacheMisses,
  });
}

/**
 * Example 4: Orchestrated Workflow Execution  
 */
export async function orchestratedWorkflow() {
  console.log('\n=== Orchestrated Workflow Execution ===');
  
  // Setup test data
  await MockData.generateTestData();
  const testUser = await MockData.getTestUser();
  
  // Create initial state for portfolio analysis
  let state = StateManager.createInitialState(
    'req-002',
    'portfolio_analysis',
    'Analyze my portfolio performance and provide recommendations',
    testUser.userId
  );
  
  // Execute orchestrator agent
  console.log('Step 1: Orchestrator analysis...');
  const orchestrator = new OrchestratorAgent();
  state = await orchestrator.execute(state);
  
  console.log('Orchestrator routing:', {
    nextAgents: state.nextAgents,
    requiresApproval: state.requiresHumanApproval,
    warnings: state.warnings,
  });
  
  // Execute research agent (if routed)
  if (state.nextAgents?.includes(AGENT_NAMES.RESEARCH)) {
    console.log('Step 2: Research agent execution...');
    const researchAgent = new ResearchAgent();
    state = await researchAgent.execute(state);
    
    console.log('Research results:', {
      hasMarketData: !!state.researchResults?.marketData,
      hasTrends: !!state.researchResults?.trends,
      hasNews: !!state.researchResults?.newsImpact,
    });
  }
  
  // Execute analysis agent (if routed)
  if (state.nextAgents?.includes(AGENT_NAMES.ANALYSIS)) {
    console.log('Step 3: Analysis agent execution...');
    const analysisAgent = new AnalysisAgent();
    state = await analysisAgent.execute(state);
    
    console.log('Analysis results:', {
      hasPerformance: !!state.analysisResults?.performance,
      hasRisk: !!state.analysisResults?.risk,
      hasRecommendations: !!state.analysisResults?.recommendations,
    });
  }
  
  console.log('Workflow complete. Total events:', state.events?.length || 0);
}

/**
 * Example 5: Event Streaming and Monitoring
 */
export async function eventStreamingExample() {
  console.log('\n=== Event Streaming Example ===');
  
  // Set up event listener
  const eventEmitter = new AgentEventEmitter();
  
  // Listen for all agent events
  eventEmitter.on('agentEvent', (event) => {
    console.log(`[${event.type}] ${event.agent}: ${event.data?.message || 'Event triggered'}`);
  });
  
  // Listen for specific event types
  eventEmitter.on('agent.progress', (event) => {
    if (event.data?.percentage !== undefined) {
      console.log(`Progress: ${event.data.percentage}% - ${event.data.message}`);
    }
  });
  
  eventEmitter.on('agent.completed', (event) => {
    console.log(`✅ ${event.agent} completed in ${event.data?.executionTime || 'unknown'}ms`);
  });
  
  eventEmitter.on('agent.error', (event) => {
    console.log(`❌ ${event.agent} error: ${event.data?.error}`);
  });
  
  // Execute an agent to generate events
  console.log('Executing agent with event monitoring...');
  await MockData.generateTestData();
  const testUser = await MockData.getTestUser();
  
  const state = StateManager.createInitialState(
    'req-003',
    'market_research',
    'Research market trends for technology stocks',
    testUser.userId
  );
  
  const researchAgent = new ResearchAgent();
  await researchAgent.execute(state);
  
  // Get event statistics
  const stats = eventEmitter.getEventStats();
  console.log('Event statistics:', stats);
  
  // Get event history
  const recentEvents = eventEmitter.getRecentEvents(5);
  console.log('Recent events:', recentEvents.map(e => `${e.type} from ${e.agent}`));
}

/**
 * Example 6: CLI Integration
 */
export async function cliIntegration() {
  console.log('\n=== CLI Integration Example ===');
  
  // Create CLI instance
  const cli = new FinancialCLI({
    verbose: true,
    quiet: false,
    streaming: true,
    mockData: true,
    outputFormat: 'table',
    colorTheme: 'auto',
  });
  
  // Execute portfolio analysis command programmatically
  console.log('Executing portfolio analysis via CLI...');
  
  try {
    // Note: This would normally be called with process.argv
    // For demonstration, we'll simulate command execution
    const mockArgs = ['portfolio', 'analyze', '--user-id', 'test-user', '--detailed'];
    
    console.log('CLI command simulation:', mockArgs.join(' '));
    console.log('(In actual usage, this would execute the full CLI workflow)');
    
  } catch (error) {
    console.error('CLI execution error:', error);
  }
}

/**
 * Example 7: Data Querying and Filtering
 */
export async function dataQueryingExample() {
  console.log('\n=== Data Querying Example ===');
  
  // Generate larger dataset for querying
  await MockData.generateSampleData({
    userCount: 20,
    stockCount: 100,
    portfoliosPerUser: 3,
    transactionsPerPortfolio: 25,
    alertsPerUser: 5,
    historicalDays: 60,
    includeMarketAlerts: true,
  });
  
  console.log('Generated sample data for querying');
  
  // Query users with pagination
  const users = MockData.store.getAllUsers({
    limit: 5,
    offset: 0,
    sortBy: 'lastLoginAt',
    sortOrder: 'desc'
  });
  
  console.log(`Users query result: ${users.data.length} of ${users.total} users (page ${users.page}/${users.totalPages})`);
  users.data.forEach(user => {
    console.log(`  - ${user.email} (${user.accountType}, last login: ${user.lastLoginAt?.toLocaleDateString() || 'never'})`);
  });
  
  // Query stocks by sector
  const techStocks = MockData.store.getMarketDataBySector('Technology');
  console.log(`\nTechnology stocks: ${techStocks.length}`);
  techStocks.slice(0, 3).forEach(stock => {
    console.log(`  - ${stock.symbol}: $${stock.currentPrice} (${stock.dayChangePercent > 0 ? '+' : ''}${stock.dayChangePercent.toFixed(2)}%)`);
  });
  
  // Search stocks
  const searchResults = MockData.store.searchStocks('apple');
  console.log(`\nSearch results for 'apple': ${searchResults.length} matches`);
  searchResults.forEach(stock => {
    console.log(`  - ${stock.symbol}: ${stock.companyName}`);
  });
  
  // Get user transactions
  const testUser = await MockData.getTestUser();
  const transactions = MockData.store.getUserTransactions(testUser.userId, {
    limit: 5,
    sortBy: 'executedAt',
    sortOrder: 'desc'
  });
  
  console.log(`\nRecent transactions for ${testUser.email}: ${transactions.data.length}`);
  transactions.data.forEach(tx => {
    console.log(`  - ${tx.type} ${tx.quantity} ${tx.symbol} @ $${tx.price} (${tx.executedAt.toLocaleDateString()})`);
  });
}

/**
 * Example 8: Error Handling and Recovery
 */
export async function errorHandlingExample() {
  console.log('\n=== Error Handling Example ===');
  
  // Create state with invalid data to trigger errors
  const state = StateManager.createInitialState(
    'req-004',
    'portfolio_analysis',
    '', // Empty query to potentially trigger validation error
    'invalid-user-id'
  );
  
  try {
    const researchAgent = new ResearchAgent();
    const result = await researchAgent.execute(state);
    
    if (result.errors && result.errors.length > 0) {
      console.log('Agent execution had errors:', result.errors);
    } else {
      console.log('Agent execution completed successfully despite invalid inputs');
    }
    
  } catch (error) {
    console.log('Caught error during agent execution:', error.message);
    
    // Demonstrate error recovery
    console.log('Attempting recovery with valid data...');
    
    await MockData.generateTestData();
    const testUser = await MockData.getTestUser();
    
    const recoveryState = StateManager.createInitialState(
      'req-005',
      'market_research',
      'Analyze AAPL stock',
      testUser.userId
    );
    
    const recoveryResult = await researchAgent.execute(recoveryState);
    console.log('Recovery attempt successful:', !!recoveryResult.researchResults);
  }
}

/**
 * Example 9: Performance Monitoring
 */
export async function performanceMonitoringExample() {
  console.log('\n=== Performance Monitoring Example ===');
  
  // Generate data and measure performance
  const startTime = Date.now();
  
  await MockData.generateSampleData({
    userCount: 50,
    stockCount: 200,
    portfoliosPerUser: 2,
    transactionsPerPortfolio: 30,
    alertsPerUser: 8,
    historicalDays: 90,
    includeMarketAlerts: true,
  });
  
  const generationTime = Date.now() - startTime;
  console.log(`Data generation completed in ${generationTime}ms`);
  
  // Measure query performance
  const queryStart = Date.now();
  const results = MockData.store.getAllUsers({ limit: 100 });
  const queryTime = Date.now() - queryStart;
  
  console.log(`Query for ${results.data.length} users completed in ${queryTime}ms`);
  
  // Monitor agent execution performance
  const agentStart = Date.now();
  
  const testUser = await MockData.getTestUser();
  const state = StateManager.createInitialState(
    'req-006',
    'portfolio_analysis',
    'Comprehensive portfolio analysis',
    testUser.userId
  );
  
  const orchestrator = new OrchestratorAgent();
  const result = await orchestrator.execute(state);
  
  const agentTime = Date.now() - agentStart;
  console.log(`Agent execution completed in ${agentTime}ms`);
  
  // Show memory usage (approximation)
  const summary = MockData.getSummary();
  console.log('Data summary:', summary);
  
  const estimatedMemory = (
    summary.users * 1000 +      // ~1KB per user
    summary.portfolios * 2000 + // ~2KB per portfolio  
    summary.transactions * 500 + // ~500B per transaction
    summary.alerts * 300        // ~300B per alert
  );
  
  console.log(`Estimated memory usage: ${(estimatedMemory / 1024 / 1024).toFixed(2)}MB`);
}

/**
 * Main execution function - runs all examples
 */
export async function runAllExamples() {
  console.log('🚀 Multi-Agent Financial System - Basic Usage Examples\n');
  
  try {
    await basicApplicationSetup();
    await mockDataBasics();
    await directAgentExecution();
    await orchestratedWorkflow();
    await eventStreamingExample();
    await cliIntegration();
    await dataQueryingExample();
    await errorHandlingExample();
    await performanceMonitoringExample();
    
    console.log('\n✅ All examples completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Example execution failed:', error);
  } finally {
    // Cleanup
    MockData.clearAll();
  }
}

// Run examples if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllExamples().catch(console.error);
}