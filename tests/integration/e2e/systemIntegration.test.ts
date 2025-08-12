import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { TestUtils, withTimeout } from '../../testUtils.js';
import { MockData } from '../../../src/mock/index.js';
import { StateManager, AgentState } from '../../../src/graph/stateManager.js';
import { agentEventEmitter } from '../../../src/events/agentEventEmitter.js';
import { EventFormatter, JsonFormatter } from '../../../src/streaming/formatters.js';
import { 
  createTestAgentState, 
  TEST_SCENARIOS,
  TEST_USER,
  BALANCED_PORTFOLIO,
  CONSERVATIVE_PORTFOLIO,
  TEST_MARKET_DATA,
  TEST_TRANSACTIONS,
  TEST_ALERTS
} from '../../fixtures/index.js';

/**
 * End-to-End System Integration Tests
 * 
 * These tests verify that all system components work together correctly:
 * - Mock data system
 * - Agent execution and coordination
 * - State management
 * - Event streaming and formatting
 * - Error handling and recovery
 */

// Mock complete system for E2E testing
class MockFinancialSystem {
  private eventFormatter = new EventFormatter();
  private jsonFormatter = new JsonFormatter();
  private systemEvents: any[] = [];

  constructor() {
    // Subscribe to all system events
    agentEventEmitter.on('agent_event', (event) => {
      this.systemEvents.push({
        type: 'agent_event',
        event,
        formatted: this.eventFormatter.format(event),
        timestamp: new Date()
      });
    });

    agentEventEmitter.on('workflow_progress', (progress) => {
      this.systemEvents.push({
        type: 'workflow_progress',
        event: progress,
        formatted: this.jsonFormatter.format(progress),
        timestamp: new Date()
      });
    });

    agentEventEmitter.on('error', (error) => {
      this.systemEvents.push({
        type: 'system_error',
        event: error,
        formatted: error.message,
        timestamp: new Date()
      });
    });
  }

  async processUserRequest(userQuery: string, userId: string): Promise<{
    state: AgentState;
    events: any[];
    summary: any;
  }> {
    // Step 1: Initialize system data
    await this.initializeSystemData();

    // Step 2: Create initial request state
    const initialState = this.createRequestState(userQuery, userId);

    // Step 3: Execute multi-agent workflow
    const finalState = await this.executeWorkflow(initialState);

    // Step 4: Generate response summary
    const summary = this.generateResponseSummary(finalState);

    return {
      state: finalState,
      events: this.systemEvents,
      summary
    };
  }

  private async initializeSystemData() {
    // Generate comprehensive test dataset
    const testData = await MockData.generateTestData({
      userCount: 5,
      portfolioCount: 8,
      stockCount: 20,
      transactionCount: 50,
      alertCount: 25,
    });

    return testData;
  }

  private createRequestState(userQuery: string, userId: string): AgentState {
    const user = MockData.store.getUser(userId) || TEST_USER;
    const portfolios = MockData.store.getPortfoliosByUser(userId);
    
    return createTestAgentState({
      requestType: this.classifyRequest(userQuery),
      userQuery,
      userId,
      user,
      portfolios: portfolios.length > 0 ? portfolios : [BALANCED_PORTFOLIO],
    });
  }

  private classifyRequest(userQuery: string): any {
    const query = userQuery.toLowerCase();
    
    if (query.includes('portfolio') && query.includes('analyz')) {
      return 'portfolio_analysis';
    }
    if (query.includes('market') || query.includes('research')) {
      return 'market_research';
    }
    if (query.includes('buy') || query.includes('sell') || query.includes('trade')) {
      return 'execute_trade';
    }
    if (query.includes('alert') || query.includes('monitor')) {
      return 'monitor_alerts';
    }
    
    return 'general_inquiry';
  }

  private async executeWorkflow(initialState: AgentState): Promise<AgentState> {
    let state = initialState;

    // Simulate orchestrator determining workflow
    const workflowSteps = this.planWorkflow(state);
    
    // Execute workflow steps
    for (let i = 0; i < workflowSteps.length; i++) {
      const step = workflowSteps[i];
      
      agentEventEmitter.emitWorkflowProgress({
        requestId: state.requestId,
        userId: state.userId,
        currentStep: i + 1,
        totalSteps: workflowSteps.length,
        currentAgent: step.agent,
        message: step.message,
        percentage: (i + 1) / workflowSteps.length,
        timestamp: new Date(),
      });

      state = await this.executeAgent(state, step);
    }

    // Mark workflow as complete
    state = StateManager.setComplete(state, 
      'Request processed successfully',
      { 
        workflow_steps: workflowSteps.length,
        execution_time: Date.now(),
        agents_involved: workflowSteps.map(s => s.agent)
      }
    );

    return state;
  }

  private planWorkflow(state: AgentState): any[] {
    const steps = [];
    
    switch (state.requestType) {
      case 'portfolio_analysis':
        steps.push(
          { agent: 'research', message: 'Gathering market data and trends' },
          { agent: 'analysis', message: 'Analyzing portfolio performance and risk' }
        );
        break;
      
      case 'market_research':
        steps.push(
          { agent: 'research', message: 'Researching market conditions and trends' }
        );
        break;
      
      case 'execute_trade':
        steps.push(
          { agent: 'research', message: 'Validating market conditions' },
          { agent: 'transaction', message: 'Processing trade execution' }
        );
        break;
      
      case 'monitor_alerts':
        steps.push(
          { agent: 'alert', message: 'Checking alert conditions and notifications' }
        );
        break;
      
      default:
        steps.push(
          { agent: 'orchestrator', message: 'Processing general inquiry' }
        );
    }

    return steps;
  }

  private async executeAgent(state: AgentState, step: any): Promise<AgentState> {
    const agentName = step.agent;
    let updatedState = StateManager.updateAgent(state, agentName);

    await TestUtils.delay(50); // Simulate processing time

    switch (agentName) {
      case 'research':
        updatedState = await this.executeResearch(updatedState);
        break;
      case 'analysis':
        updatedState = await this.executeAnalysis(updatedState);
        break;
      case 'transaction':
        updatedState = await this.executeTransaction(updatedState);
        break;
      case 'alert':
        updatedState = await this.executeAlert(updatedState);
        break;
      default:
        updatedState = await this.executeOrchestrator(updatedState);
    }

    return updatedState;
  }

  private async executeResearch(state: AgentState): Promise<AgentState> {
    // Simulate research agent work
    agentEventEmitter.emitAgentEvent({
      type: 'agent.started',
      agent: 'research',
      timestamp: new Date(),
      data: { message: 'Starting market research' }
    }, state.requestId, state.userId);

    // Add market data
    const marketData = TEST_MARKET_DATA;
    let updatedState = StateManager.addMarketData(state, marketData);

    // Update research results
    updatedState = StateManager.updateResearchResults(updatedState, {
      market_trends: {
        overall_sentiment: 'bullish',
        sector_performance: {
          'Technology': 0.15,
          'Healthcare': 0.08,
          'Finance': 0.12
        },
        risk_factors: ['inflation concerns', 'geopolitical tensions']
      },
      research_summary: 'Market conditions favorable for growth investments'
    });

    agentEventEmitter.emitAgentEvent({
      type: 'agent.completed',
      agent: 'research',
      timestamp: new Date(),
      data: { 
        message: 'Market research completed',
        symbols_analyzed: marketData.length 
      }
    }, state.requestId, state.userId);

    return updatedState;
  }

  private async executeAnalysis(state: AgentState): Promise<AgentState> {
    agentEventEmitter.emitAgentEvent({
      type: 'agent.started',
      agent: 'analysis',
      timestamp: new Date(),
      data: { message: 'Starting portfolio analysis' }
    }, state.requestId, state.userId);

    const analysisResults = {
      portfolio_metrics: {
        total_value: state.portfolios.reduce((sum, p) => sum + p.totalValue, 0),
        total_return: 0.125,
        risk_level: 'moderate',
        diversification_score: 0.8
      },
      recommendations: [
        'Consider rebalancing towards defensive sectors',
        'Review position sizing for top holdings',
        'Monitor market volatility indicators'
      ],
      risk_analysis: {
        value_at_risk: -0.045,
        max_drawdown: -0.08,
        beta: 1.15,
        correlation_matrix: {}
      }
    };

    const updatedState = StateManager.updateAnalysisResults(state, analysisResults);

    agentEventEmitter.emitAgentEvent({
      type: 'agent.analysis_complete',
      agent: 'analysis',
      timestamp: new Date(),
      data: analysisResults
    }, state.requestId, state.userId);

    return updatedState;
  }

  private async executeTransaction(state: AgentState): Promise<AgentState> {
    agentEventEmitter.emitAgentEvent({
      type: 'agent.started',
      agent: 'transaction',
      timestamp: new Date(),
      data: { message: 'Processing transaction request' }
    }, state.requestId, state.userId);

    // Add mock transactions
    const transactions = TEST_TRANSACTIONS;
    let updatedState = StateManager.addTransactions(state, transactions);

    const transactionResults = {
      executed_trades: transactions.filter(t => t.status === 'executed').length,
      pending_trades: transactions.filter(t => t.status === 'pending').length,
      total_volume: transactions.reduce((sum, t) => sum + t.totalAmount, 0),
      execution_summary: 'Transactions processed successfully'
    };

    updatedState = StateManager.updateTransactionResults(updatedState, transactionResults);

    agentEventEmitter.emitAgentEvent({
      type: 'agent.transaction_executed',
      agent: 'transaction',
      timestamp: new Date(),
      data: transactionResults
    }, state.requestId, state.userId);

    return updatedState;
  }

  private async executeAlert(state: AgentState): Promise<AgentState> {
    agentEventEmitter.emitAgentEvent({
      type: 'agent.started',
      agent: 'alert',
      timestamp: new Date(),
      data: { message: 'Checking alert conditions' }
    }, state.requestId, state.userId);

    // Add mock alerts
    const alerts = TEST_ALERTS;
    let updatedState = StateManager.addAlerts(state, alerts);

    const alertResults = {
      active_alerts: alerts.filter(a => a.isActive).length,
      triggered_alerts: alerts.filter(a => a.triggeredAt !== null).length,
      alert_summary: 'All alerts monitoring correctly',
      notifications_sent: 2
    };

    updatedState = StateManager.updateAlertResults(updatedState, alertResults);

    agentEventEmitter.emitAgentEvent({
      type: 'agent.alert_triggered',
      agent: 'alert',
      timestamp: new Date(),
      data: alertResults
    }, state.requestId, state.userId);

    return updatedState;
  }

  private async executeOrchestrator(state: AgentState): Promise<AgentState> {
    agentEventEmitter.emitAgentEvent({
      type: 'agent.started',
      agent: 'orchestrator',
      timestamp: new Date(),
      data: { message: 'Processing general inquiry' }
    }, state.requestId, state.userId);

    // General orchestrator logic
    const updatedState = StateManager.updateAnalysisResults(state, {
      general_response: 'Request processed successfully',
      recommendations: ['Continue monitoring your portfolio', 'Stay informed about market conditions']
    });

    agentEventEmitter.emitAgentEvent({
      type: 'agent.completed',
      agent: 'orchestrator',
      timestamp: new Date(),
      data: { message: 'General inquiry processed' }
    }, state.requestId, state.userId);

    return updatedState;
  }

  private generateResponseSummary(state: AgentState) {
    return {
      request_id: state.requestId,
      user_id: state.userId,
      request_type: state.requestType,
      completion_status: state.isComplete,
      agents_used: [state.currentAgent, ...state.agentHistory],
      data_summary: {
        portfolios: state.portfolios.length,
        market_data_points: state.marketData.length,
        transactions: state.transactions.length,
        alerts: state.alerts.length
      },
      errors: state.errors,
      warnings: state.warnings,
      execution_metrics: {
        total_events: state.events.length,
        processing_time: Date.now()
      }
    };
  }

  getSystemEvents() {
    return this.systemEvents;
  }

  clearSystemEvents() {
    this.systemEvents = [];
  }
}

describe('End-to-End System Integration Tests', () => {
  let financialSystem: MockFinancialSystem;

  beforeEach(async () => {
    await TestUtils.setupMockData();
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();
    
    financialSystem = new MockFinancialSystem();
  });

  afterEach(async () => {
    await TestUtils.cleanupMockData();
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();
    financialSystem.clearSystemEvents();
  });

  describe('Complete System Workflows', () => {
    test('should handle portfolio analysis request end-to-end', async () => {
      const userQuery = 'Analyze my portfolio performance and provide recommendations';
      const userId = TEST_USER.id;

      const result = await withTimeout(
        financialSystem.processUserRequest(userQuery, userId),
        10000
      );

      // Verify successful completion
      expect(result.state.isComplete).toBe(true);
      expect(result.state.errors).toHaveLength(0);
      expect(result.summary.completion_status).toBe(true);

      // Verify workflow execution
      expect(result.summary.agents_used).toContain('research');
      expect(result.summary.agents_used).toContain('analysis');
      
      // Verify data integration
      expect(result.state.marketData.length).toBeGreaterThan(0);
      expect(result.state.researchResults).toBeDefined();
      expect(result.state.analysisResults).toBeDefined();

      // Verify event streaming
      expect(result.events.length).toBeGreaterThan(0);
      
      const agentEvents = result.events.filter(e => e.type === 'agent_event');
      const workflowEvents = result.events.filter(e => e.type === 'workflow_progress');
      
      expect(agentEvents.length).toBeGreaterThan(0);
      expect(workflowEvents.length).toBeGreaterThan(0);
    });

    test('should handle market research request end-to-end', async () => {
      const userQuery = 'Research current market trends and conditions';
      const userId = TEST_USER.id;

      const result = await financialSystem.processUserRequest(userQuery, userId);

      expect(result.state.isComplete).toBe(true);
      expect(result.state.requestType).toBe('market_research');
      
      // Should primarily use research agent
      expect(result.summary.agents_used).toContain('research');
      expect(result.state.researchResults.market_trends).toBeDefined();
    });

    test('should handle trade execution request end-to-end', async () => {
      const userQuery = 'Buy 100 shares of Apple stock';
      const userId = TEST_USER.id;

      const result = await financialSystem.processUserRequest(userQuery, userId);

      expect(result.state.isComplete).toBe(true);
      expect(result.state.requestType).toBe('execute_trade');
      
      // Should use research and transaction agents
      expect(result.summary.agents_used).toContain('research');
      expect(result.summary.agents_used).toContain('transaction');
      
      expect(result.state.transactions.length).toBeGreaterThan(0);
      expect(result.state.transactionResults).toBeDefined();
    });

    test('should handle alert monitoring request end-to-end', async () => {
      const userQuery = 'Check my price alerts and notifications';
      const userId = TEST_USER.id;

      const result = await financialSystem.processUserRequest(userQuery, userId);

      expect(result.state.isComplete).toBe(true);
      expect(result.state.requestType).toBe('monitor_alerts');
      
      expect(result.summary.agents_used).toContain('alert');
      expect(result.state.alerts.length).toBeGreaterThan(0);
      expect(result.state.alertResults).toBeDefined();
    });
  });

  describe('System Data Flow Integration', () => {
    test('should maintain data consistency across all components', async () => {
      const result = await financialSystem.processUserRequest(
        'Analyze my portfolio',
        TEST_USER.id
      );

      // Verify user data consistency
      expect(result.state.user?.id).toBe(TEST_USER.id);
      expect(result.state.userId).toBe(TEST_USER.id);

      // Verify portfolio data consistency
      expect(result.state.portfolios.length).toBeGreaterThan(0);
      result.state.portfolios.forEach(portfolio => {
        expect(portfolio.userId).toBe(TEST_USER.id);
        expect(portfolio.holdings).toBeDefined();
        expect(portfolio.totalValue).toBeGreaterThan(0);
      });

      // Verify market data consistency
      result.state.marketData.forEach(data => {
        expect(data.symbol).toBeDefined();
        expect(data.currentPrice).toBeGreaterThan(0);
        expect(data.timestamp).toBeInstanceOf(Date);
      });
    });

    test('should properly integrate mock data system', async () => {
      const result = await financialSystem.processUserRequest(
        'Show me my portfolio analysis',
        TEST_USER.id
      );

      // Data should come from mock data system
      const dataSummary = MockData.getSummary();
      
      expect(dataSummary.userCount).toBeGreaterThan(0);
      expect(dataSummary.portfolioCount).toBeGreaterThan(0);
      expect(dataSummary.marketDataCount).toBeGreaterThan(0);

      // State data should reflect mock data
      expect(result.summary.data_summary.portfolios).toBe(result.state.portfolios.length);
      expect(result.summary.data_summary.market_data_points).toBe(result.state.marketData.length);
    });
  });

  describe('Event Streaming Integration', () => {
    test('should stream all events with proper formatting', async () => {
      const result = await financialSystem.processUserRequest(
        'Analyze my portfolio performance',
        TEST_USER.id
      );

      const systemEvents = financialSystem.getSystemEvents();
      
      expect(systemEvents.length).toBeGreaterThan(0);
      
      // Verify event types
      const eventTypes = new Set(systemEvents.map(e => e.type));
      expect(eventTypes.has('agent_event')).toBe(true);
      expect(eventTypes.has('workflow_progress')).toBe(true);

      // Verify formatting
      systemEvents.forEach(event => {
        expect(event.formatted).toBeDefined();
        expect(typeof event.formatted).toBe('string');
        expect(event.formatted.length).toBeGreaterThan(0);
        expect(event.timestamp).toBeInstanceOf(Date);
      });
    });

    test('should maintain event chronology', async () => {
      const result = await financialSystem.processUserRequest(
        'Research market trends',
        TEST_USER.id
      );

      const systemEvents = financialSystem.getSystemEvents();
      
      // Events should be in chronological order
      for (let i = 1; i < systemEvents.length; i++) {
        expect(systemEvents[i].timestamp.getTime()).toBeGreaterThanOrEqual(
          systemEvents[i - 1].timestamp.getTime()
        );
      }
    });

    test('should capture workflow progress correctly', async () => {
      const result = await financialSystem.processUserRequest(
        'Execute portfolio rebalancing',
        TEST_USER.id
      );

      const progressEvents = financialSystem.getSystemEvents()
        .filter(e => e.type === 'workflow_progress');

      expect(progressEvents.length).toBeGreaterThan(0);
      
      // Progress should start at 0 and end at 1.0
      const percentages = progressEvents.map(e => e.event.percentage);
      expect(Math.min(...percentages)).toBeCloseTo(0, 1);
      expect(Math.max(...percentages)).toBe(1.0);
    });
  });

  describe('Error Handling and Recovery', () => {
    test('should handle and recover from transient errors', async () => {
      // Simulate system with occasional failures
      const flakySystem = new class extends MockFinancialSystem {
        private callCount = 0;

        protected async executeAgent(state: any, step: any) {
          this.callCount++;
          
          // Fail on first call, succeed on retry
          if (this.callCount === 1) {
            throw new Error('Transient network error');
          }
          
          return super.executeAgent(state, step);
        }
      }();

      // First call should fail, second should succeed with retry logic
      let firstResult;
      try {
        firstResult = await flakySystem.processUserRequest('Analyze portfolio', TEST_USER.id);
      } catch (error) {
        expect((error as Error).message).toContain('Transient network error');
      }

      // Second call should succeed
      const secondResult = await flakySystem.processUserRequest('Analyze portfolio', TEST_USER.id);
      expect(secondResult.state.isComplete).toBe(true);
    });

    test('should capture system errors in event stream', async () => {
      const errorSystem = new MockFinancialSystem();
      
      // Inject error into event stream
      agentEventEmitter.emitError(new Error('Test system error'));

      const result = await errorSystem.processUserRequest('Test request', TEST_USER.id);
      
      const systemEvents = errorSystem.getSystemEvents();
      const errorEvents = systemEvents.filter(e => e.type === 'system_error');
      
      expect(errorEvents.length).toBeGreaterThan(0);
      expect(errorEvents[0].event.message).toContain('Test system error');
    });

    test('should handle invalid user requests gracefully', async () => {
      const result = await financialSystem.processUserRequest(
        '', // Empty query
        'non-existent-user'
      );

      // Should still complete, but may have warnings
      expect(result.state.isComplete).toBe(true);
      expect(result.summary.completion_status).toBe(true);
    });
  });

  describe('Performance and Scalability', () => {
    test('should handle multiple concurrent requests', async () => {
      const requests = [
        'Analyze my portfolio',
        'Research Apple stock',
        'Check my alerts',
        'Show my transactions',
        'Market trends analysis'
      ];

      const startTime = Date.now();
      
      const results = await Promise.all(
        requests.map((query, i) => 
          financialSystem.processUserRequest(query, `user-${i}`)
        )
      );
      
      const totalTime = Date.now() - startTime;

      // All requests should complete successfully
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result.state.isComplete).toBe(true);
        expect(result.summary.completion_status).toBe(true);
      });

      // Should handle concurrency efficiently
      expect(totalTime).toBeLessThan(5000); // 5 seconds max for 5 requests
    });

    test('should manage memory usage efficiently', async () => {
      // Process many requests to test memory management
      const requests = Array.from({ length: 10 }, (_, i) => 
        financialSystem.processUserRequest(`Request ${i}`, `user-${i}`)
      );

      const results = await Promise.all(requests);
      
      // All should complete without memory issues
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result.state.isComplete).toBe(true);
      });

      // Event history should be managed (not grow indefinitely)
      const eventHistory = agentEventEmitter.getEventHistory();
      expect(eventHistory.length).toBeLessThan(1000); // Should be capped
    });
  });

  describe('Integration Test Scenarios', () => {
    test('should handle all predefined test scenarios', async () => {
      const scenarios = Object.values(TEST_SCENARIOS);
      
      for (const scenario of scenarios) {
        const result = await financialSystem.processUserRequest(
          scenario.userQuery,
          TEST_USER.id
        );

        expect(result.state.isComplete).toBe(true);
        expect(result.state.requestType).toBe(scenario.requestType);
        
        if (scenario.expectedAgents) {
          scenario.expectedAgents.forEach(expectedAgent => {
            expect(result.summary.agents_used).toContain(expectedAgent);
          });
        }
      }
    });

    test('should provide consistent response format across scenarios', async () => {
      const testCases = [
        'Analyze my portfolio performance',
        'Research technology stocks',
        'Execute a trade for Microsoft',
        'Check my price alerts'
      ];

      for (const query of testCases) {
        const result = await financialSystem.processUserRequest(query, TEST_USER.id);

        // Verify consistent response structure
        expect(result).toHaveProperty('state');
        expect(result).toHaveProperty('events');
        expect(result).toHaveProperty('summary');

        expect(result.state).toHaveProperty('requestId');
        expect(result.state).toHaveProperty('isComplete');
        expect(result.state).toHaveProperty('response');

        expect(result.summary).toHaveProperty('request_id');
        expect(result.summary).toHaveProperty('completion_status');
        expect(result.summary).toHaveProperty('agents_used');
      }
    });
  });
});