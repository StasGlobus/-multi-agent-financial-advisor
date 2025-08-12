#!/usr/bin/env node

import { 
  initializeStreaming, 
  startStreaming, 
  stopStreaming,
  getStreamingSystemStatus,
  streamingUtils
} from './streamingInitializer.js';
import { agentEventEmitter } from '../events/agentEventEmitter.js';
import { AgentEventType } from '../agents/base/AgentTypes.js';
import { StreamingEventType } from './eventTypes.js';

// Test configuration
const TEST_CONFIG = {
  socketServer: {
    port: 3002, // Different port for testing
    host: '127.0.0.1',
  },
  responseStreamer: {
    enableFormatting: true,
    enableColors: true,
    showTimestamps: true,
    showAgentNames: true,
  },
  enableSocketServer: true,
  enableResponseStreamer: true,
  enableEventHandling: true,
  autoStart: false,
};

async function runStreamingTest(): Promise<void> {
  console.log('🧪 Starting Streaming Infrastructure Test\n');

  try {
    // Test 1: Initialize streaming system
    console.log('Test 1: Initializing streaming system...');
    await initializeStreaming(TEST_CONFIG);
    
    const status = getStreamingSystemStatus();
    console.log('✅ Streaming system initialized');
    console.log('📊 Status:', {
      initialized: status.isInitialized,
      started: status.isStarted,
    });
    console.log('');

    // Test 2: Start streaming system
    console.log('Test 2: Starting streaming system...');
    await startStreaming();
    
    const startedStatus = getStreamingSystemStatus();
    console.log('✅ Streaming system started');
    console.log('📊 Status:', {
      initialized: startedStatus.isInitialized,
      started: startedStatus.isStarted,
      socketServer: startedStatus.socketServer,
      responseStreamer: startedStatus.responseStreamer,
    });
    console.log('');

    // Test 3: Setup console streaming
    console.log('Test 3: Setting up console streaming...');
    const unsubscribe = streamingUtils.createConsoleStreamer();
    console.log('✅ Console streamer registered');
    console.log('');

    // Test 4: Emit test events
    console.log('Test 4: Emitting test events...');
    await simulateAgentWorkflow();
    console.log('');

    // Test 5: Test workflow events
    console.log('Test 5: Testing workflow events...');
    await simulateWorkflowExecution();
    console.log('');

    // Test 6: Test error handling
    console.log('Test 6: Testing error handling...');
    await simulateErrorScenarios();
    console.log('');

    // Test 7: Test system events
    console.log('Test 7: Testing system events...');
    await simulateSystemEvents();
    console.log('');

    // Wait a bit for all events to process
    await sleep(2000);

    // Get final statistics
    console.log('📊 Final Statistics:');
    const finalStatus = getStreamingSystemStatus();
    const stats = agentEventEmitter.getStatistics();
    
    console.log('Streaming System:', {
      socketServer: finalStatus.socketServer,
      responseStreamer: finalStatus.responseStreamer,
    });
    
    console.log('Event Statistics:', {
      totalEvents: stats.totalEvents,
      eventsByType: stats.eventsByType,
      eventsByAgent: stats.eventsByAgent,
      activeWorkflows: stats.activeWorkflows,
    });
    console.log('');

    // Clean up
    console.log('🧹 Cleaning up...');
    unsubscribe();
    await stopStreaming();
    console.log('✅ Streaming system stopped');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Simulate agent workflow events
async function simulateAgentWorkflow(): Promise<void> {
  const requestId = `test_${Date.now()}`;
  const userId = 'test_user';

  // Simulate orchestrator agent
  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.STARTED,
    agent: 'OrchestratorAgent',
    timestamp: new Date(),
    data: { requestId, userId },
  }, requestId, userId);

  await sleep(500);

  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.PROGRESS,
    agent: 'OrchestratorAgent',
    timestamp: new Date(),
    data: { percentage: 50, message: 'Analyzing request type' },
  }, requestId, userId);

  await sleep(500);

  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.COMPLETED,
    agent: 'OrchestratorAgent',
    timestamp: new Date(),
    data: { result: 'Request routed to ResearchAgent' },
  }, requestId, userId);

  // Simulate research agent
  await sleep(300);

  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.STARTED,
    agent: 'ResearchAgent',
    timestamp: new Date(),
    data: { requestId, userId },
  }, requestId, userId);

  await sleep(700);

  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.DATA_FETCHED,
    agent: 'ResearchAgent',
    timestamp: new Date(),
    data: { dataPoints: 150, source: 'market_api' },
  }, requestId, userId);

  await sleep(500);

  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.COMPLETED,
    agent: 'ResearchAgent',
    timestamp: new Date(),
    data: { result: 'Market data analysis complete' },
  }, requestId, userId);
}

// Simulate workflow execution
async function simulateWorkflowExecution(): Promise<void> {
  const requestId = `workflow_${Date.now()}`;
  const workflowName = 'portfolio_analysis_workflow';
  const totalSteps = 3;

  // Start workflow
  agentEventEmitter.emitWorkflowStarted(requestId, workflowName, totalSteps);

  await sleep(500);

  // Step 1
  agentEventEmitter.emitWorkflowStep(
    requestId,
    1,
    'Data Collection',
    'Fetching portfolio and market data'
  );

  await sleep(800);

  // Step 2
  agentEventEmitter.emitWorkflowStep(
    requestId,
    2,
    'Analysis',
    'Calculating metrics and risk assessment'
  );

  await sleep(1000);

  // Step 3
  agentEventEmitter.emitWorkflowStep(
    requestId,
    3,
    'Report Generation',
    'Generating final analysis report'
  );

  await sleep(500);

  // Complete workflow
  agentEventEmitter.emitWorkflowCompleted(
    requestId,
    workflowName,
    2800, // duration
    { reportGenerated: true, insights: 5 }
  );
}

// Simulate error scenarios
async function simulateErrorScenarios(): Promise<void> {
  const requestId = `error_test_${Date.now()}`;

  // Agent warning
  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.WARNING,
    agent: 'AnalysisAgent',
    timestamp: new Date(),
    data: { message: 'Low data quality detected', confidence: 0.6 },
  }, requestId);

  await sleep(300);

  // Agent error
  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.ERROR,
    agent: 'TransactionAgent',
    timestamp: new Date(),
    data: { error: 'Insufficient funds for trade execution', code: 'INSUFFICIENT_FUNDS' },
  }, requestId);

  await sleep(500);

  // Workflow failure
  agentEventEmitter.emitWorkflowFailed(
    requestId,
    'trade_execution_workflow',
    'Transaction validation failed'
  );

  await sleep(300);

  // Agent retry
  agentEventEmitter.emitAgentEvent({
    type: AgentEventType.RETRY,
    agent: 'TransactionAgent',
    timestamp: new Date(),
    data: { attempt: 2, maxAttempts: 3, reason: 'Temporary API error' },
  }, requestId);
}

// Simulate system events
async function simulateSystemEvents(): Promise<void> {
  // System status
  agentEventEmitter.emitSystemEvent(
    StreamingEventType.SYSTEM_STATUS,
    'System health check complete',
    { 
      uptime: 3600000, // 1 hour
      memoryUsage: '256MB',
      activeConnections: 5 
    }
  );

  await sleep(300);

  // System maintenance
  agentEventEmitter.emitSystemEvent(
    StreamingEventType.SYSTEM_MAINTENANCE,
    'Scheduled maintenance starting',
    { 
      estimatedDuration: '10 minutes',
      affectedServices: ['market_data_api'] 
    }
  );

  await sleep(500);

  // System error (low priority)
  agentEventEmitter.emitSystemEvent(
    StreamingEventType.SYSTEM_ERROR,
    'Cache invalidation warning',
    { 
      service: 'data_cache',
      impact: 'minimal'
    },
    'normal'
  );
}

// Utility function for delays
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Run the test if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runStreamingTest()
    .then(() => {
      console.log('🎉 All streaming tests completed successfully!');
      process.exit(0);
    })
    .catch(error => {
      console.error('💥 Streaming test failed:', error);
      process.exit(1);
    });
}

export { runStreamingTest };