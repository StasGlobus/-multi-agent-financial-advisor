import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { 
  BaseAgent, 
  AgentConfig, 
  AgentCapability, 
  AgentEventType, 
  AgentStatus,
  AgentError,
  AgentTimeoutError
} from '../../../src/agents/base/BaseAgent.js';
import { AgentState, StateManager } from '../../../src/graph/stateManager.js';
import { TestUtils } from '../../testUtils.js';
import { createTestAgentState } from '../../fixtures/index.js';

// Create a concrete test implementation of BaseAgent
class TestAgent extends BaseAgent {
  private shouldFail = false;
  private executionDelay = 0;
  private validationResult = true;

  constructor(config?: Partial<AgentConfig>) {
    super({
      name: 'TestAgent',
      description: 'A test implementation of BaseAgent',
      capabilities: [AgentCapability.MARKET_DATA_ACCESS, AgentCapability.FINANCIAL_ANALYSIS],
      ...config,
    });
  }

  // Configure test behavior
  public setExecutionDelay(ms: number): void {
    this.executionDelay = ms;
  }

  public setShouldFail(fail: boolean): void {
    this.shouldFail = fail;
  }

  public setValidationResult(valid: boolean): void {
    this.validationResult = valid;
  }

  // Get protected properties for testing
  public getInternalStatus(): AgentStatus {
    return this.status;
  }

  public getInternalEvents() {
    return this.events;
  }

  public getInternalMetrics() {
    return this.metrics;
  }

  // Required abstract method implementations
  protected async doExecute(state: AgentState) {
    if (this.executionDelay > 0) {
      await this.sleep(this.executionDelay);
    }

    if (this.shouldFail) {
      throw new Error('Test execution failure');
    }

    // Simulate some work
    this.reportProgress(0.5, 'Processing data');
    this.incrementApiCall();
    
    // Return state update
    return StateManager.updateAnalysisResults(state, {
      testResult: 'success',
      processedAt: new Date(),
    });
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    return this.validationResult;
  }

  public getCapabilities(): AgentCapability[] {
    return [AgentCapability.MARKET_DATA_ACCESS, AgentCapability.FINANCIAL_ANALYSIS];
  }

  // Expose protected methods for testing
  public testEmitEvent(type: AgentEventType, data: any) {
    this.emitEvent(type, data);
  }

  public testReportProgress(percentage: number, message: string, data?: any) {
    this.reportProgress(percentage, message, data);
  }

  public testReportWarning(message: string, data?: any) {
    this.reportWarning(message, data);
  }

  public testHandleError(error: any, context?: string) {
    return this.handleError(error, context);
  }

  public testExecuteWithRetry<T>(operation: () => Promise<T>, maxAttempts?: number) {
    return this.executeWithRetry(operation, maxAttempts);
  }
}

describe('BaseAgent', () => {
  let testAgent: TestAgent;
  let testState: AgentState;

  beforeEach(() => {
    testAgent = new TestAgent();
    testState = createTestAgentState();
  });

  afterEach(async () => {
    await testAgent.cleanup();
  });

  describe('Initialization', () => {
    test('should create agent with default configuration', () => {
      const agent = new TestAgent();
      const config = agent.getConfig();
      
      expect(config.name).toBe('TestAgent');
      expect(config.version).toBe('1.0.0');
      expect(config.timeout).toBe(30000);
      expect(config.retryAttempts).toBe(3);
      expect(config.enableLogging).toBe(true);
    });

    test('should create agent with custom configuration', () => {
      const customConfig: Partial<AgentConfig> = {
        timeout: 10000,
        retryAttempts: 5,
        enableLogging: false,
        description: 'Custom test agent',
      };
      
      const agent = new TestAgent(customConfig);
      const config = agent.getConfig();
      
      expect(config.timeout).toBe(10000);
      expect(config.retryAttempts).toBe(5);
      expect(config.enableLogging).toBe(false);
      expect(config.description).toBe('Custom test agent');
    });

    test('should initialize with idle status', () => {
      expect(testAgent.getStatus()).toBe(AgentStatus.IDLE);
    });

    test('should have correct capabilities', () => {
      const capabilities = testAgent.getCapabilities();
      expect(capabilities).toContain(AgentCapability.MARKET_DATA_ACCESS);
      expect(capabilities).toContain(AgentCapability.FINANCIAL_ANALYSIS);
    });
  });

  describe('Agent Execution', () => {
    test('should execute successfully with valid state', async () => {
      const result = await testAgent.execute(testState);
      
      expect(result).toBeDefined();
      expect(result.analysisResults).toBeDefined();
      expect(result.analysisResults.testResult).toBe('success');
      expect(testAgent.getStatus()).toBe(AgentStatus.COMPLETED);
    });

    test('should update agent status during execution', async () => {
      // Start execution without waiting
      const executionPromise = testAgent.execute(testState);
      
      // Allow some time for status to change
      await TestUtils.delay(10);
      
      // Status should be executing (might be completed already for fast execution)
      const status = testAgent.getStatus();
      expect([AgentStatus.EXECUTING, AgentStatus.COMPLETED]).toContain(status);
      
      await executionPromise;
      expect(testAgent.getStatus()).toBe(AgentStatus.COMPLETED);
    });

    test('should track execution metrics', async () => {
      await testAgent.execute(testState);
      
      const metrics = testAgent.getMetrics();
      expect(metrics.executionTime).toBeGreaterThan(0);
      expect(metrics.apiCalls).toBe(1); // One API call was incremented in doExecute
      expect(metrics.cacheHits).toBe(0);
      expect(metrics.cacheMisses).toBe(0);
    });

    test('should emit lifecycle events', async () => {
      await testAgent.execute(testState);
      
      const events = testAgent.getInternalEvents();
      const eventTypes = events.map(e => e.type);
      
      expect(eventTypes).toContain(AgentEventType.STARTED);
      expect(eventTypes).toContain(AgentEventType.STATUS_UPDATE);
      expect(eventTypes).toContain(AgentEventType.PROGRESS);
      expect(eventTypes).toContain(AgentEventType.COMPLETED);
    });

    test('should add events to state', async () => {
      const result = await testAgent.execute(testState);
      
      expect(result.events).toBeDefined();
      expect(result.events.length).toBeGreaterThan(0);
      
      // Should include original events plus new ones
      const eventTypes = result.events.map((e: any) => e.type);
      expect(eventTypes).toContain(AgentEventType.STARTED);
    });

    test('should update current agent in state', async () => {
      const result = await testAgent.execute(testState);
      expect(result.currentAgent).toBe('TestAgent');
    });
  });

  describe('Input Validation', () => {
    test('should fail with missing requestId', async () => {
      const invalidState = { ...testState, requestId: '' };
      
      const result = await testAgent.execute(invalidState);
      
      expect(result.errors).toBeDefined();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Missing requestId');
      expect(testAgent.getStatus()).toBe(AgentStatus.FAILED);
    });

    test('should fail with missing requestType', async () => {
      const invalidState = { ...testState, requestType: undefined as any };
      
      const result = await testAgent.execute(invalidState);
      
      expect(result.errors).toBeDefined();
      expect(result.errors.some(e => e.includes('Missing requestType'))).toBe(true);
    });

    test('should fail with missing userQuery', async () => {
      const invalidState = { ...testState, userQuery: '' };
      
      const result = await testAgent.execute(invalidState);
      
      expect(result.errors).toBeDefined();
      expect(result.errors.some(e => e.includes('Missing userQuery'))).toBe(true);
    });

    test('should fail with agent-specific validation failure', async () => {
      testAgent.setValidationResult(false);
      
      const result = await testAgent.execute(testState);
      
      expect(result.errors).toBeDefined();
      expect(result.errors.some(e => e.includes('Agent-specific validation failed'))).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('should handle execution errors gracefully', async () => {
      testAgent.setShouldFail(true);
      
      const result = await testAgent.execute(testState);
      
      expect(result.errors).toBeDefined();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Test execution failure');
      expect(testAgent.getStatus()).toBe(AgentStatus.FAILED);
    });

    test('should emit error events on failure', async () => {
      testAgent.setShouldFail(true);
      
      await testAgent.execute(testState);
      
      const events = testAgent.getInternalEvents();
      const errorEvents = events.filter(e => e.type === AgentEventType.FAILED);
      
      expect(errorEvents.length).toBeGreaterThan(0);
      expect(errorEvents[0].data.error).toContain('Test execution failure');
    });

    test('should handle timeout errors', async () => {
      const shortTimeoutAgent = new TestAgent({ timeout: 100 });
      shortTimeoutAgent.setExecutionDelay(200); // Longer than timeout
      
      const result = await shortTimeoutAgent.execute(testState);
      
      expect(result.errors).toBeDefined();
      expect(result.errors.some(e => e.includes('timed out'))).toBe(true);
      expect(shortTimeoutAgent.getStatus()).toBe(AgentStatus.FAILED);
    });

    test('should create proper AgentError instances', () => {
      const originalError = new Error('Original error message');
      const agentError = testAgent.testHandleError(originalError, 'Test context');
      
      expect(agentError).toBeInstanceOf(AgentError);
      expect(agentError.message).toBe('Test context: Original error message');
      expect(agentError.agent).toBe('TestAgent');
    });
  });

  describe('Event System', () => {
    test('should emit custom events', () => {
      const eventData = { message: 'Test event data' };
      testAgent.testEmitEvent(AgentEventType.DATA_PROCESSED, eventData);
      
      const events = testAgent.getInternalEvents();
      const dataProcessedEvents = events.filter(e => e.type === AgentEventType.DATA_PROCESSED);
      
      expect(dataProcessedEvents).toHaveLength(1);
      expect(dataProcessedEvents[0].data).toEqual(eventData);
      expect(dataProcessedEvents[0].agent).toBe('TestAgent');
      expect(dataProcessedEvents[0].timestamp).toBeInstanceOf(Date);
    });

    test('should report progress events', () => {
      testAgent.testReportProgress(0.75, 'Processing data', { step: 3 });
      
      const events = testAgent.getInternalEvents();
      const progressEvents = events.filter(e => e.type === AgentEventType.PROGRESS);
      
      expect(progressEvents).toHaveLength(1);
      expect(progressEvents[0].data.percentage).toBe(0.75);
      expect(progressEvents[0].data.message).toBe('Processing data');
      expect(progressEvents[0].data.data.step).toBe(3);
    });

    test('should report warning events', () => {
      testAgent.testReportWarning('Test warning message', { severity: 'low' });
      
      const events = testAgent.getInternalEvents();
      const warningEvents = events.filter(e => e.type === AgentEventType.WARNING);
      
      expect(warningEvents).toHaveLength(1);
      expect(warningEvents[0].data.message).toBe('Test warning message');
      expect(warningEvents[0].data.data.severity).toBe('low');
    });
  });

  describe('Retry Logic', () => {
    test('should retry failed operations', async () => {
      let attemptCount = 0;
      const operation = jest.fn(async () => {
        attemptCount++;
        if (attemptCount < 3) {
          throw new Error('Temporary failure');
        }
        return 'success';
      });
      
      const result = await testAgent.testExecuteWithRetry(operation, 3);
      
      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(3);
    });

    test('should fail after max retry attempts', async () => {
      const operation = jest.fn(async () => {
        throw new Error('Permanent failure');
      });
      
      await expect(testAgent.testExecuteWithRetry(operation, 2))
        .rejects.toThrow('Permanent failure');
      
      expect(operation).toHaveBeenCalledTimes(2);
    });

    test('should emit retry events', async () => {
      let attemptCount = 0;
      const operation = async () => {
        attemptCount++;
        if (attemptCount < 2) {
          throw new Error('Retry test');
        }
        return 'success';
      };
      
      await testAgent.testExecuteWithRetry(operation, 3);
      
      const events = testAgent.getInternalEvents();
      const retryEvents = events.filter(e => e.type === AgentEventType.RETRY);
      
      expect(retryEvents).toHaveLength(1);
      expect(retryEvents[0].data.attempt).toBe(2);
      expect(retryEvents[0].data.maxAttempts).toBe(3);
    });
  });

  describe('Capability System', () => {
    test('should check for specific capabilities', () => {
      expect(testAgent.hasCapability(AgentCapability.MARKET_DATA_ACCESS)).toBe(true);
      expect(testAgent.hasCapability(AgentCapability.FINANCIAL_ANALYSIS)).toBe(true);
      expect(testAgent.hasCapability(AgentCapability.ORDER_EXECUTION)).toBe(false);
    });

    test('should return all required capabilities', () => {
      const capabilities = testAgent.getRequiredCapabilities();
      expect(capabilities).toContain(AgentCapability.MARKET_DATA_ACCESS);
      expect(capabilities).toContain(AgentCapability.FINANCIAL_ANALYSIS);
    });
  });

  describe('Health Check', () => {
    test('should return healthy status for properly configured agent', async () => {
      const health = await testAgent.healthCheck();
      
      expect(health.healthy).toBe(true);
      expect(health.issues).toHaveLength(0);
      expect(health.metrics).toBeDefined();
    });

    test('should detect configuration issues', async () => {
      const badAgent = new TestAgent({
        name: '', // Missing name
        timeout: -1000, // Invalid timeout
        retryAttempts: -5, // Invalid retry attempts
      });
      
      const health = await badAgent.healthCheck();
      
      expect(health.healthy).toBe(false);
      expect(health.issues.length).toBeGreaterThan(0);
      expect(health.issues).toContain('Missing agent name');
      expect(health.issues).toContain('Invalid timeout configuration');
      expect(health.issues).toContain('Invalid retry attempts configuration');
    });
  });

  describe('Resource Management', () => {
    test('should cleanup resources properly', async () => {
      // Generate some events and metrics
      await testAgent.execute(testState);
      
      expect(testAgent.getInternalEvents().length).toBeGreaterThan(0);
      expect(testAgent.getMetrics().executionTime).toBeGreaterThan(0);
      
      // Cleanup
      await testAgent.cleanup();
      
      expect(testAgent.getStatus()).toBe(AgentStatus.IDLE);
      expect(testAgent.getInternalEvents()).toHaveLength(0);
      expect(testAgent.getContext()).toBeUndefined();
      
      const cleanMetrics = testAgent.getMetrics();
      expect(cleanMetrics.executionTime).toBe(0);
      expect(cleanMetrics.apiCalls).toBe(0);
    });
  });

  describe('Metrics Tracking', () => {
    test('should track API calls', () => {
      expect(testAgent.getMetrics().apiCalls).toBe(0);
      
      testAgent['incrementApiCall']();
      testAgent['incrementApiCall']();
      
      expect(testAgent.getMetrics().apiCalls).toBe(2);
    });

    test('should track cache hits and misses', () => {
      const metrics = testAgent.getMetrics();
      expect(metrics.cacheHits).toBe(0);
      expect(metrics.cacheMisses).toBe(0);
      
      testAgent['incrementCacheHit']();
      testAgent['incrementCacheMiss']();
      testAgent['incrementCacheMiss']();
      
      const updatedMetrics = testAgent.getMetrics();
      expect(updatedMetrics.cacheHits).toBe(1);
      expect(updatedMetrics.cacheMisses).toBe(2);
    });
  });

  describe('Context Management', () => {
    test('should create execution context during execution', async () => {
      await testAgent.execute(testState);
      
      const context = testAgent.getContext();
      expect(context).toBeDefined();
      expect(context!.requestId).toBe(testState.requestId);
      expect(context!.userId).toBe(testState.userId);
      expect(context!.timestamp).toBeInstanceOf(Date);
    });

    test('should maintain context throughout execution', async () => {
      testState.userId = 'test-user-456';
      
      await testAgent.execute(testState);
      
      const context = testAgent.getContext();
      expect(context!.userId).toBe('test-user-456');
    });
  });
});