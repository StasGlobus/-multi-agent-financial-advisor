import { describe, test, expect, beforeEach } from '@jest/globals';
import { StateManager, AgentState, AgentStateSchema, isValidAgentState, AGENT_NAMES } from '../../../src/graph/stateManager.js';
import { TestUtils } from '../../testUtils.js';
import { createTestAgentState, TEST_USER, BALANCED_PORTFOLIO, TEST_MARKET_DATA, TEST_TRANSACTIONS, TEST_ALERTS } from '../../fixtures/index.js';

describe('StateManager', () => {
  let initialState: AgentState;
  let testUserId: string;

  beforeEach(() => {
    testUserId = 'test-user-123';
    initialState = StateManager.createInitialState(
      'request-123',
      'portfolio_analysis',
      'Analyze my portfolio performance',
      testUserId
    );
  });

  describe('Initial State Creation', () => {
    test('should create valid initial state', () => {
      expect(isValidAgentState(initialState)).toBe(true);
      expect(initialState.requestId).toBe('request-123');
      expect(initialState.requestType).toBe('portfolio_analysis');
      expect(initialState.userQuery).toBe('Analyze my portfolio performance');
      expect(initialState.userId).toBe(testUserId);
    });

    test('should create state with default values', () => {
      expect(initialState.currentAgent).toBeNull();
      expect(initialState.agentHistory).toEqual([]);
      expect(initialState.nextAgents).toEqual([]);
      expect(initialState.portfolios).toEqual([]);
      expect(initialState.marketData).toEqual([]);
      expect(initialState.transactions).toEqual([]);
      expect(initialState.alerts).toEqual([]);
      expect(initialState.isComplete).toBe(false);
      expect(initialState.requiresHumanApproval).toBe(false);
      expect(initialState.errors).toEqual([]);
      expect(initialState.warnings).toEqual([]);
      expect(initialState.events).toEqual([]);
    });

    test('should create state with optional user ID', () => {
      const stateWithoutUser = StateManager.createInitialState(
        'request-124',
        'market_research',
        'Research Apple stock'
      );

      expect(stateWithoutUser.userId).toBeUndefined();
      expect(isValidAgentState(stateWithoutUser)).toBe(true);
    });

    test('should validate created state against schema', () => {
      const result = AgentStateSchema.safeParse(initialState);
      expect(result.success).toBe(true);
    });
  });

  describe('Event Management', () => {
    test('should add event to state', () => {
      const eventData = { message: 'Test event', timestamp: new Date() };
      const updatedState = StateManager.addEvent(
        initialState,
        'agent.started',
        'orchestrator',
        eventData
      );

      expect(updatedState.events).toHaveLength(1);
      expect(updatedState.events[0].type).toBe('agent.started');
      expect(updatedState.events[0].agent).toBe('orchestrator');
      expect(updatedState.events[0].data).toEqual(eventData);
      expect(updatedState.events[0].timestamp).toBeInstanceOf(Date);
    });

    test('should preserve existing events when adding new ones', () => {
      let state = StateManager.addEvent(initialState, 'event1', 'agent1', { data: 1 });
      state = StateManager.addEvent(state, 'event2', 'agent2', { data: 2 });
      state = StateManager.addEvent(state, 'event3', 'agent3', { data: 3 });

      expect(state.events).toHaveLength(3);
      expect(state.events.map(e => e.type)).toEqual(['event1', 'event2', 'event3']);
      expect(state.events.map(e => e.agent)).toEqual(['agent1', 'agent2', 'agent3']);
    });

    test('should maintain original state immutability', () => {
      const originalEventsLength = initialState.events.length;
      const updatedState = StateManager.addEvent(initialState, 'test', 'agent', {});

      expect(initialState.events).toHaveLength(originalEventsLength);
      expect(updatedState.events).toHaveLength(originalEventsLength + 1);
      expect(updatedState).not.toBe(initialState);
    });
  });

  describe('Agent Management', () => {
    test('should update current agent', () => {
      const updatedState = StateManager.updateAgent(initialState, AGENT_NAMES.RESEARCH);

      expect(updatedState.currentAgent).toBe(AGENT_NAMES.RESEARCH);
      expect(updatedState.agentHistory).toEqual([]);
    });

    test('should move previous agent to history', () => {
      let state = StateManager.updateAgent(initialState, AGENT_NAMES.ORCHESTRATOR);
      state = StateManager.updateAgent(state, AGENT_NAMES.RESEARCH);

      expect(state.currentAgent).toBe(AGENT_NAMES.RESEARCH);
      expect(state.agentHistory).toEqual([AGENT_NAMES.ORCHESTRATOR]);
    });

    test('should build complete agent history', () => {
      let state = initialState;
      const agents = [
        AGENT_NAMES.ORCHESTRATOR,
        AGENT_NAMES.RESEARCH,
        AGENT_NAMES.ANALYSIS,
        AGENT_NAMES.TRANSACTION
      ];

      for (const agent of agents) {
        state = StateManager.updateAgent(state, agent);
      }

      expect(state.currentAgent).toBe(AGENT_NAMES.TRANSACTION);
      expect(state.agentHistory).toEqual([
        AGENT_NAMES.ORCHESTRATOR,
        AGENT_NAMES.RESEARCH,
        AGENT_NAMES.ANALYSIS
      ]);
    });
  });

  describe('Error and Warning Management', () => {
    test('should add error to state', () => {
      const errorMessage = 'Test error message';
      const updatedState = StateManager.addError(initialState, errorMessage);

      expect(updatedState.errors).toHaveLength(1);
      expect(updatedState.errors[0]).toBe(errorMessage);
    });

    test('should add warning to state', () => {
      const warningMessage = 'Test warning message';
      const updatedState = StateManager.addWarning(initialState, warningMessage);

      expect(updatedState.warnings).toHaveLength(1);
      expect(updatedState.warnings[0]).toBe(warningMessage);
    });

    test('should accumulate multiple errors and warnings', () => {
      let state = initialState;
      state = StateManager.addError(state, 'Error 1');
      state = StateManager.addError(state, 'Error 2');
      state = StateManager.addWarning(state, 'Warning 1');
      state = StateManager.addWarning(state, 'Warning 2');

      expect(state.errors).toEqual(['Error 1', 'Error 2']);
      expect(state.warnings).toEqual(['Warning 1', 'Warning 2']);
    });
  });

  describe('Completion Management', () => {
    test('should set state as complete', () => {
      const response = 'Portfolio analysis complete';
      const responseData = { totalValue: 50000, performance: 0.15 };
      
      const updatedState = StateManager.setComplete(initialState, response, responseData);

      expect(updatedState.isComplete).toBe(true);
      expect(updatedState.response).toBe(response);
      expect(updatedState.responseData).toEqual(responseData);
    });

    test('should require human approval', () => {
      const reason = 'Large transaction requires approval';
      const updatedState = StateManager.requireHumanApproval(initialState, reason);

      expect(updatedState.requiresHumanApproval).toBe(true);
      expect(updatedState.warnings).toContain(`Human approval required: ${reason}`);
    });
  });

  describe('Results Management', () => {
    test('should update research results', () => {
      const researchData = {
        marketTrends: { AAPL: 'bullish', MSFT: 'neutral' },
        newsAnalysis: { sentiment: 'positive', confidence: 0.8 },
      };

      const updatedState = StateManager.updateResearchResults(initialState, researchData);

      expect(updatedState.researchResults).toEqual(researchData);
    });

    test('should merge research results', () => {
      let state = StateManager.updateResearchResults(initialState, { data1: 'value1' });
      state = StateManager.updateResearchResults(state, { data2: 'value2' });

      expect(state.researchResults).toEqual({
        data1: 'value1',
        data2: 'value2',
      });
    });

    test('should update analysis results', () => {
      const analysisData = {
        riskMetrics: { volatility: 0.15, beta: 1.2 },
        performance: { totalReturn: 0.12, sharpeRatio: 1.5 },
      };

      const updatedState = StateManager.updateAnalysisResults(initialState, analysisData);

      expect(updatedState.analysisResults).toEqual(analysisData);
    });

    test('should update transaction results', () => {
      const transactionData = {
        executedTrades: 3,
        totalVolume: 15000,
        averagePrice: 175.50,
      };

      const updatedState = StateManager.updateTransactionResults(initialState, transactionData);

      expect(updatedState.transactionResults).toEqual(transactionData);
    });

    test('should update alert results', () => {
      const alertData = {
        triggeredAlerts: 2,
        activeAlerts: 5,
        newAlerts: 1,
      };

      const updatedState = StateManager.updateAlertResults(initialState, alertData);

      expect(updatedState.alertResults).toEqual(alertData);
    });
  });

  describe('Data Management', () => {
    test('should set user data', () => {
      const portfolios = [BALANCED_PORTFOLIO];
      const updatedState = StateManager.setUserData(initialState, TEST_USER, portfolios);

      expect(updatedState.user).toEqual(TEST_USER);
      expect(updatedState.portfolios).toEqual(portfolios);
    });

    test('should add market data', () => {
      const marketData = TEST_MARKET_DATA;
      const updatedState = StateManager.addMarketData(initialState, marketData);

      expect(updatedState.marketData).toEqual(marketData);
    });

    test('should append to existing market data', () => {
      let state = StateManager.addMarketData(initialState, [TEST_MARKET_DATA[0]]);
      state = StateManager.addMarketData(state, [TEST_MARKET_DATA[1]]);

      expect(state.marketData).toHaveLength(2);
      expect(state.marketData).toEqual(TEST_MARKET_DATA);
    });

    test('should add transactions', () => {
      const transactions = TEST_TRANSACTIONS;
      const updatedState = StateManager.addTransactions(initialState, transactions);

      expect(updatedState.transactions).toEqual(transactions);
    });

    test('should add alerts', () => {
      const alerts = TEST_ALERTS;
      const updatedState = StateManager.addAlerts(initialState, alerts);

      expect(updatedState.alerts).toEqual(alerts);
    });
  });

  describe('State Validation', () => {
    test('should validate complete state', () => {
      const completeState = createTestAgentState({
        user: TEST_USER,
        portfolios: [BALANCED_PORTFOLIO],
        marketData: TEST_MARKET_DATA,
        transactions: TEST_TRANSACTIONS,
        alerts: TEST_ALERTS,
      });

      expect(isValidAgentState(completeState)).toBe(true);
      
      const validatedState = StateManager.validate(completeState);
      expect(validatedState).toEqual(completeState);
    });

    test('should reject invalid state', () => {
      const invalidState = {
        ...initialState,
        requestId: null, // Required field
      };

      expect(isValidAgentState(invalidState)).toBe(false);
      
      expect(() => StateManager.validate(invalidState)).toThrow();
    });

    test('should validate state structure with TestUtils', () => {
      const isValid = TestUtils.validateAgentState(initialState);
      expect(isValid).toBe(true);
    });
  });

  describe('State Summary', () => {
    test('should generate basic state summary', () => {
      const summary = StateManager.getSummary(initialState);

      expect(summary).toHaveProperty('requestId');
      expect(summary).toHaveProperty('requestType');
      expect(summary).toHaveProperty('currentAgent');
      expect(summary).toHaveProperty('isComplete');
      expect(summary).toHaveProperty('errorCount');
      expect(summary).toHaveProperty('warningCount');
      expect(summary).toHaveProperty('eventCount');

      expect(summary.requestId).toBe(initialState.requestId);
      expect(summary.requestType).toBe(initialState.requestType);
      expect(summary.errorCount).toBe(0);
      expect(summary.warningCount).toBe(0);
      expect(summary.eventCount).toBe(0);
    });

    test('should generate complete state summary', () => {
      const completeState = createTestAgentState({
        user: TEST_USER,
        portfolios: [BALANCED_PORTFOLIO],
        marketData: TEST_MARKET_DATA,
        transactions: TEST_TRANSACTIONS,
        alerts: TEST_ALERTS,
        errors: ['Error 1', 'Error 2'],
        warnings: ['Warning 1'],
        events: [
          { type: 'test', agent: 'test', timestamp: new Date(), data: {} },
        ],
      });

      const summary = StateManager.getSummary(completeState);

      expect(summary.hasUser).toBe(true);
      expect(summary.portfolioCount).toBe(1);
      expect(summary.marketDataCount).toBe(2);
      expect(summary.transactionCount).toBe(3);
      expect(summary.alertCount).toBe(2);
      expect(summary.errorCount).toBe(2);
      expect(summary.warningCount).toBe(1);
      expect(summary.eventCount).toBe(1);
    });
  });

  describe('State Immutability', () => {
    test('should not mutate original state in updates', () => {
      const originalState = { ...initialState };
      
      StateManager.addError(initialState, 'Test error');
      StateManager.updateAgent(initialState, AGENT_NAMES.RESEARCH);
      StateManager.setComplete(initialState, 'Done');

      // Original state should be unchanged
      expect(initialState).toEqual(originalState);
      expect(initialState.errors).toHaveLength(0);
      expect(initialState.currentAgent).toBeNull();
      expect(initialState.isComplete).toBe(false);
    });

    test('should create new state objects on updates', () => {
      const updatedState1 = StateManager.addError(initialState, 'Error');
      const updatedState2 = StateManager.updateAgent(updatedState1, AGENT_NAMES.RESEARCH);

      expect(updatedState1).not.toBe(initialState);
      expect(updatedState2).not.toBe(updatedState1);
      expect(updatedState2).not.toBe(initialState);
    });
  });

  describe('Complex State Operations', () => {
    test('should handle complete workflow state transitions', () => {
      let state = initialState;

      // Simulate a complete workflow
      state = StateManager.updateAgent(state, AGENT_NAMES.ORCHESTRATOR);
      state = StateManager.setUserData(state, TEST_USER, [BALANCED_PORTFOLIO]);
      state = StateManager.updateAgent(state, AGENT_NAMES.RESEARCH);
      state = StateManager.addMarketData(state, TEST_MARKET_DATA);
      state = StateManager.updateResearchResults(state, { trend: 'bullish' });
      state = StateManager.updateAgent(state, AGENT_NAMES.ANALYSIS);
      state = StateManager.updateAnalysisResults(state, { risk: 'moderate' });
      state = StateManager.addWarning(state, 'Portfolio concentration risk');
      state = StateManager.setComplete(state, 'Analysis complete', { summary: 'positive' });

      expect(state.currentAgent).toBe(AGENT_NAMES.ANALYSIS);
      expect(state.agentHistory).toEqual([AGENT_NAMES.ORCHESTRATOR, AGENT_NAMES.RESEARCH]);
      expect(state.user).toEqual(TEST_USER);
      expect(state.portfolios).toHaveLength(1);
      expect(state.marketData).toHaveLength(2);
      expect(state.researchResults.trend).toBe('bullish');
      expect(state.analysisResults.risk).toBe('moderate');
      expect(state.warnings).toHaveLength(1);
      expect(state.isComplete).toBe(true);
      expect(state.response).toBe('Analysis complete');
      expect(state.responseData.summary).toBe('positive');
    });

    test('should handle error scenarios in workflow', () => {
      let state = initialState;

      state = StateManager.updateAgent(state, AGENT_NAMES.ORCHESTRATOR);
      state = StateManager.addError(state, 'Failed to load user data');
      state = StateManager.addError(state, 'Market data unavailable');
      state = StateManager.addWarning(state, 'Using cached data');

      expect(state.errors).toHaveLength(2);
      expect(state.warnings).toHaveLength(1);
      expect(state.isComplete).toBe(false);

      // Even with errors, state should remain valid
      expect(isValidAgentState(state)).toBe(true);
    });
  });

  describe('State Schema Validation Edge Cases', () => {
    test('should handle state with all optional fields undefined', () => {
      const minimalState = {
        requestId: 'test-123',
        requestType: 'general_inquiry' as const,
        userQuery: 'Test query',
        currentAgent: null,
        agentHistory: [],
        nextAgents: [],
        portfolios: [],
        marketData: [],
        transactions: [],
        alerts: [],
        researchResults: {},
        analysisResults: {},
        transactionResults: {},
        alertResults: {},
        isComplete: false,
        requiresHumanApproval: false,
        errors: [],
        warnings: [],
        events: [],
        responseData: {},
      };

      const result = AgentStateSchema.safeParse(minimalState);
      expect(result.success).toBe(true);
    });

    test('should validate state with custom data types', () => {
      const stateWithCustomData = {
        ...initialState,
        responseData: {
          customField: 'value',
          nestedObject: { key: 'value' },
          array: [1, 2, 3],
          nullValue: null,
        },
        researchResults: {
          complexData: { nested: { deeply: 'value' } },
        },
      };

      expect(isValidAgentState(stateWithCustomData)).toBe(true);
    });
  });
});