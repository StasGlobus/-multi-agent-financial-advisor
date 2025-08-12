import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { TestUtils, withTimeout } from '../../testUtils.js';
import { MockData } from '../../../src/mock/index.js';
import { StateManager, AgentState } from '../../../src/graph/stateManager.js';
import { agentEventEmitter } from '../../../src/events/agentEventEmitter.js';
import { StreamingEventType } from '../../../src/streaming/eventTypes.js';
import { AgentEventType } from '../../../src/agents/base/AgentTypes.js';
import { 
  TEST_SCENARIOS, 
  createTestAgentState, 
  TEST_USER, 
  BALANCED_PORTFOLIO 
} from '../../fixtures/index.js';

// Mock agents for integration testing
class MockResearchAgent {
  async execute(state: AgentState) {
    // Simulate research work
    await TestUtils.delay(100);
    
    agentEventEmitter.emitAgentEvent({
      type: AgentEventType.STARTED,
      agent: 'research',
      timestamp: new Date(),
      data: { message: 'Starting market research' }
    }, state.requestId, state.userId);

    // Add mock market data
    const marketData = await MockData.getPopularStockData(5);
    let updatedState = StateManager.addMarketData(state, marketData);
    
    // Update research results
    updatedState = StateManager.updateResearchResults(updatedState, {
      marketTrends: {
        'AAPL': 'bullish',
        'MSFT': 'neutral',
        'GOOGL': 'bullish'
      },
      sector_performance: {
        'Technology': 0.12,
        'Healthcare': 0.08,
        'Finance': 0.05
      },
      risk_indicators: {
        vix: 18.5,
        market_sentiment: 'positive'
      }
    });

    agentEventEmitter.emitAgentEvent({
      type: AgentEventType.COMPLETED,
      agent: 'research',
      timestamp: new Date(),
      data: { 
        message: 'Research completed',
        symbols_analyzed: 5,
        execution_time_ms: 100
      }
    }, state.requestId, state.userId);

    return updatedState;
  }
}

class MockAnalysisAgent {
  async execute(state: AgentState) {
    await TestUtils.delay(150);
    
    agentEventEmitter.emitAgentEvent({
      type: AgentEventType.STARTED,
      agent: 'analysis',
      timestamp: new Date(),
      data: { message: 'Starting portfolio analysis' }
    }, state.requestId, state.userId);

    // Perform analysis based on research data
    const portfolio = state.portfolios[0];
    if (!portfolio) {
      throw new Error('No portfolio found for analysis');
    }

    agentEventEmitter.emitAgentEvent({
      type: AgentEventType.PROGRESS,
      agent: 'analysis',
      timestamp: new Date(),
      data: { 
        percentage: 0.5, 
        message: 'Analyzing portfolio composition' 
      }
    }, state.requestId, state.userId);

    const analysisResults = {
      performance_metrics: {
        total_return: 0.12,
        annual_return: 0.15,
        volatility: 0.18,
        sharpe_ratio: 1.25,
        max_drawdown: -0.08
      },
      risk_assessment: {
        risk_level: 'moderate',
        beta: 1.1,
        value_at_risk: -0.05,
        concentration_risk: 'low'
      },
      recommendations: [
        'Consider rebalancing technology exposure',
        'Increase diversification in defensive sectors',
        'Review position sizing for individual holdings'
      ],
      comparison_to_benchmark: {
        sp500_return: 0.10,
        excess_return: 0.02,
        tracking_error: 0.04
      }
    };

    const updatedState = StateManager.updateAnalysisResults(state, analysisResults);

    agentEventEmitter.emitAgentEvent({
      type: AgentEventType.ANALYSIS_COMPLETE,
      agent: 'analysis',
      timestamp: new Date(),
      data: analysisResults
    }, state.requestId, state.userId);

    return updatedState;
  }
}

class MockWorkflowOrchestrator {
  private researchAgent = new MockResearchAgent();
  private analysisAgent = new MockAnalysisAgent();

  async executeWorkflow(initialState: AgentState): Promise<AgentState> {
    let state = initialState;

    // Start workflow
    agentEventEmitter.emitWorkflowProgress({
      requestId: state.requestId,
      userId: state.userId,
      currentStep: 1,
      totalSteps: 3,
      currentAgent: 'orchestrator',
      message: 'Initializing portfolio analysis workflow',
      percentage: 0,
      timestamp: new Date(),
    });

    // Step 1: Research
    state = StateManager.updateAgent(state, 'research');
    agentEventEmitter.emitWorkflowProgress({
      requestId: state.requestId,
      userId: state.userId,
      currentStep: 2,
      totalSteps: 3,
      currentAgent: 'research',
      message: 'Gathering market data and trends',
      percentage: 0.33,
      timestamp: new Date(),
    });

    state = await this.researchAgent.execute(state);

    // Step 2: Analysis
    state = StateManager.updateAgent(state, 'analysis');
    agentEventEmitter.emitWorkflowProgress({
      requestId: state.requestId,
      userId: state.userId,
      currentStep: 3,
      totalSteps: 3,
      currentAgent: 'analysis',
      message: 'Analyzing portfolio performance and risk',
      percentage: 0.67,
      timestamp: new Date(),
    });

    state = await this.analysisAgent.execute(state);

    // Complete workflow
    state = StateManager.setComplete(state, 
      'Portfolio analysis completed successfully', 
      {
        summary: 'Your portfolio shows strong performance with moderate risk levels',
        key_insights: state.analysisResults.recommendations,
        next_steps: ['Review recommendations', 'Consider rebalancing', 'Monitor market conditions']
      }
    );

    agentEventEmitter.emitWorkflowProgress({
      requestId: state.requestId,
      userId: state.userId,
      currentStep: 3,
      totalSteps: 3,
      currentAgent: 'orchestrator',
      message: 'Portfolio analysis completed',
      percentage: 1.0,
      timestamp: new Date(),
    });

    return state;
  }
}

describe('Portfolio Analysis Workflow Integration Tests', () => {
  let orchestrator: MockWorkflowOrchestrator;
  let initialState: AgentState;

  beforeEach(async () => {
    // Setup test environment
    await TestUtils.setupMockData();
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();

    orchestrator = new MockWorkflowOrchestrator();

    // Create initial state with user and portfolio data
    initialState = createTestAgentState({
      requestType: 'portfolio_analysis',
      userQuery: 'Analyze my portfolio performance and risk levels',
      user: TEST_USER,
      portfolios: [BALANCED_PORTFOLIO],
    });
  });

  afterEach(async () => {
    await TestUtils.cleanupMockData();
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();
  });

  describe('End-to-End Workflow Execution', () => {
    test('should complete full portfolio analysis workflow', async () => {
      const result = await withTimeout(
        orchestrator.executeWorkflow(initialState),
        15000
      );

      // Verify workflow completion
      expect(result.isComplete).toBe(true);
      expect(result.response).toContain('completed successfully');
      expect(result.responseData.summary).toBeDefined();

      // Verify agent execution history
      expect(result.agentHistory).toContain('research');
      expect(result.currentAgent).toBe('analysis');

      // Verify data was added
      expect(result.marketData.length).toBeGreaterThan(0);
      expect(result.researchResults).toBeDefined();
      expect(result.analysisResults).toBeDefined();

      // Verify research results
      expect(result.researchResults.marketTrends).toBeDefined();
      expect(result.researchResults.marketTrends['AAPL']).toBe('bullish');

      // Verify analysis results
      expect(result.analysisResults.performance_metrics).toBeDefined();
      expect(result.analysisResults.risk_assessment).toBeDefined();
      expect(result.analysisResults.recommendations).toBeInstanceOf(Array);
      expect(result.analysisResults.recommendations.length).toBeGreaterThan(0);
    });

    test('should emit correct event sequence', async () => {
      const events: any[] = [];
      
      agentEventEmitter.on('agent_event', (event) => {
        events.push(event);
      });

      await orchestrator.executeWorkflow(initialState);

      // Verify event sequence
      const eventTypes = events.map(e => e.data.originalEvent.type);
      
      expect(eventTypes).toContain(AgentEventType.STARTED);
      expect(eventTypes).toContain(AgentEventType.COMPLETED);
      expect(eventTypes).toContain(AgentEventType.ANALYSIS_COMPLETE);

      // Verify events came from correct agents
      const agents = events.map(e => e.data.originalEvent.agent);
      expect(agents).toContain('research');
      expect(agents).toContain('analysis');

      // Verify progress events
      const progressEvents = events.filter(e => 
        e.data.originalEvent.type === AgentEventType.PROGRESS
      );
      expect(progressEvents.length).toBeGreaterThan(0);
    });

    test('should emit workflow progress updates', async () => {
      const progressUpdates: any[] = [];
      
      agentEventEmitter.on('workflow_progress', (progress) => {
        progressUpdates.push(progress);
      });

      await orchestrator.executeWorkflow(initialState);

      expect(progressUpdates.length).toBeGreaterThan(0);
      
      // Verify progress sequence
      expect(progressUpdates[0].percentage).toBe(0);
      expect(progressUpdates[progressUpdates.length - 1].percentage).toBe(1.0);
      
      // Verify progress is monotonically increasing
      for (let i = 1; i < progressUpdates.length; i++) {
        expect(progressUpdates[i].percentage).toBeGreaterThanOrEqual(
          progressUpdates[i - 1].percentage
        );
      }
    });
  });

  describe('Workflow State Management', () => {
    test('should maintain state consistency throughout workflow', async () => {
      const result = await orchestrator.executeWorkflow(initialState);

      // Original state should be preserved
      expect(result.requestId).toBe(initialState.requestId);
      expect(result.userId).toBe(initialState.userId);
      expect(result.userQuery).toBe(initialState.userQuery);
      expect(result.user).toEqual(initialState.user);

      // New data should be added
      expect(result.marketData.length).toBeGreaterThan(initialState.marketData.length);
      expect(Object.keys(result.researchResults)).toContain('marketTrends');
      expect(Object.keys(result.analysisResults)).toContain('performance_metrics');
    });

    test('should track agent execution sequence', async () => {
      const result = await orchestrator.executeWorkflow(initialState);

      expect(result.agentHistory).toEqual(['research']);
      expect(result.currentAgent).toBe('analysis');
    });

    test('should accumulate events from all agents', async () => {
      const result = await orchestrator.executeWorkflow(initialState);

      expect(result.events).toBeDefined();
      expect(result.events.length).toBeGreaterThan(0);

      // Should have events from both research and analysis agents
      const agentNames = result.events.map((e: any) => e.agent);
      expect(new Set(agentNames).size).toBeGreaterThan(1);
    });
  });

  describe('Error Handling in Workflows', () => {
    test('should handle research agent failures gracefully', async () => {
      // Create a failing research agent
      const failingOrchestrator = new class extends MockWorkflowOrchestrator {
        constructor() {
          super();
          this['researchAgent'] = {
            execute: async () => {
              throw new Error('Market data service unavailable');
            }
          };
        }
      }();

      const stateWithoutPortfolio = createTestAgentState({
        portfolios: [], // No portfolios will cause analysis to fail
      });

      const result = await failingOrchestrator.executeWorkflow(stateWithoutPortfolio);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Market data service unavailable');
      expect(result.isComplete).toBe(false);
    });

    test('should handle analysis agent failures gracefully', async () => {
      const failingOrchestrator = new class extends MockWorkflowOrchestrator {
        constructor() {
          super();
          this['analysisAgent'] = {
            execute: async () => {
              throw new Error('Portfolio analysis failed');
            }
          };
        }
      }();

      let errorCaught = false;
      try {
        await failingOrchestrator.executeWorkflow(initialState);
      } catch (error) {
        errorCaught = true;
        expect((error as Error).message).toContain('Portfolio analysis failed');
      }

      expect(errorCaught).toBe(true);
    });

    test('should handle missing portfolio data', async () => {
      const stateWithoutPortfolio = createTestAgentState({
        portfolios: [],
        user: TEST_USER,
      });

      let errorCaught = false;
      try {
        await orchestrator.executeWorkflow(stateWithoutPortfolio);
      } catch (error) {
        errorCaught = true;
        expect((error as Error).message).toContain('No portfolio found');
      }

      expect(errorCaught).toBe(true);
    });
  });

  describe('Performance and Timing', () => {
    test('should complete workflow within reasonable time', async () => {
      const startTime = Date.now();
      
      await orchestrator.executeWorkflow(initialState);
      
      const executionTime = Date.now() - startTime;
      
      // Should complete within 5 seconds (generous for testing environment)
      expect(executionTime).toBeLessThan(5000);
    });

    test('should handle concurrent workflow requests', async () => {
      const workflows = Array.from({ length: 3 }, (_, i) => 
        createTestAgentState({
          requestId: `request-${i}`,
          userId: `user-${i}`,
          portfolios: [{ ...BALANCED_PORTFOLIO, id: `portfolio-${i}` }]
        })
      );

      const startTime = Date.now();
      
      const results = await Promise.all(
        workflows.map(state => orchestrator.executeWorkflow(state))
      );
      
      const totalTime = Date.now() - startTime;

      // All workflows should complete
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result.isComplete).toBe(true);
      });

      // Concurrent execution should be faster than sequential
      expect(totalTime).toBeLessThan(1000); // Should complete in parallel
    });
  });

  describe('Event System Integration', () => {
    test('should allow subscription to specific workflow events', async () => {
      const requestId = initialState.requestId;
      const requestEvents: any[] = [];

      const unsubscribe = agentEventEmitter.subscribeToRequest(requestId, (event) => {
        requestEvents.push(event);
      });

      await orchestrator.executeWorkflow(initialState);

      unsubscribe();

      expect(requestEvents.length).toBeGreaterThan(0);
      requestEvents.forEach(event => {
        expect(event.requestId).toBe(requestId);
      });
    });

    test('should track workflow progress throughout execution', async () => {
      const requestId = initialState.requestId;

      await orchestrator.executeWorkflow(initialState);

      const finalProgress = agentEventEmitter.getWorkflowProgress(requestId);
      
      expect(finalProgress).toBeDefined();
      expect(finalProgress!.percentage).toBe(1.0);
      expect(finalProgress!.currentStep).toBe(3);
      expect(finalProgress!.totalSteps).toBe(3);
    });

    test('should maintain event history for workflow', async () => {
      const requestId = initialState.requestId;

      await orchestrator.executeWorkflow(initialState);

      const eventHistory = agentEventEmitter.getEventHistory(requestId);
      
      expect(eventHistory.length).toBeGreaterThan(0);
      
      // Should have events in chronological order
      for (let i = 1; i < eventHistory.length; i++) {
        expect(eventHistory[i].timestamp.getTime()).toBeGreaterThanOrEqual(
          eventHistory[i - 1].timestamp.getTime()
        );
      }
    });
  });

  describe('Data Integration', () => {
    test('should integrate with mock data system', async () => {
      const result = await orchestrator.executeWorkflow(initialState);

      // Verify market data was fetched from mock system
      expect(result.marketData.length).toBeGreaterThan(0);
      
      result.marketData.forEach(data => {
        expect(data.symbol).toBeDefined();
        expect(data.currentPrice).toBeGreaterThan(0);
        expect(data.timestamp).toBeInstanceOf(Date);
      });
    });

    test('should preserve user and portfolio data integrity', async () => {
      const result = await orchestrator.executeWorkflow(initialState);

      // User data should be unchanged
      expect(result.user).toEqual(initialState.user);
      
      // Portfolio data should be unchanged
      expect(result.portfolios).toEqual(initialState.portfolios);
      expect(result.portfolios[0].holdings.length).toBe(
        initialState.portfolios[0].holdings.length
      );
    });
  });

  describe('Scenario-Based Testing', () => {
    test('should handle portfolio analysis scenario', async () => {
      const scenario = TEST_SCENARIOS.PORTFOLIO_ANALYSIS;
      const scenarioState = createTestAgentState({
        requestType: scenario.requestType,
        userQuery: scenario.userQuery,
        user: TEST_USER,
        portfolios: [BALANCED_PORTFOLIO],
      });

      const result = await orchestrator.executeWorkflow(scenarioState);

      expect(result.isComplete).toBe(true);
      expect(result.agentHistory).toContain('research');
      expect(result.analysisResults).toBeDefined();
    });

    test('should provide meaningful analysis insights', async () => {
      const result = await orchestrator.executeWorkflow(initialState);

      expect(result.analysisResults.recommendations).toBeDefined();
      expect(result.analysisResults.recommendations.length).toBeGreaterThan(0);
      
      // Each recommendation should be a meaningful string
      result.analysisResults.recommendations.forEach((rec: string) => {
        expect(typeof rec).toBe('string');
        expect(rec.length).toBeGreaterThan(10);
      });

      expect(result.responseData.key_insights).toBeDefined();
      expect(result.responseData.next_steps).toBeDefined();
    });
  });
});