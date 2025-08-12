import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { TestUtils, withTimeout } from '../testUtils.js';
import { MockData } from '../../src/mock/index.js';
import { StateManager, AgentState } from '../../src/graph/stateManager.js';
import { agentEventEmitter } from '../../src/events/agentEventEmitter.js';
import { EventFormatter, JsonFormatter } from '../../src/streaming/formatters.js';
import { createTestAgentState, TEST_USER } from '../fixtures/index.js';

/**
 * Performance and Load Tests
 * 
 * These tests verify system performance under various load conditions:
 * - Response times under normal and heavy load
 * - Memory usage and cleanup
 * - Concurrent request handling
 * - Data generation and processing performance
 * - Event streaming performance
 */

describe('Performance and Load Tests', () => {
  beforeEach(async () => {
    await TestUtils.setupMockData();
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();
  });

  afterEach(async () => {
    await TestUtils.cleanupMockData();
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();
  });

  describe('Mock Data Generation Performance', () => {
    test('should generate small dataset quickly', async () => {
      const startTime = Date.now();
      
      const testData = await MockData.generateTestData({
        userCount: 10,
        portfolioCount: 20,
        stockCount: 50,
        transactionCount: 100,
        alertCount: 50,
      });
      
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(1000); // Less than 1 second
      expect(testData.users).toHaveLength(10);
      expect(testData.portfolios).toHaveLength(20);
      expect(testData.marketData).toHaveLength(50);
      expect(testData.transactions).toHaveLength(100);
      expect(testData.alerts).toHaveLength(50);
    });

    test('should generate large dataset within acceptable time', async () => {
      const startTime = Date.now();
      
      const largeData = await MockData.generateLargeDataset();
      
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(10000); // Less than 10 seconds
      expect(largeData.users.length).toBeGreaterThan(100);
      expect(largeData.portfolios.length).toBeGreaterThan(200);
      expect(largeData.marketData.length).toBeGreaterThan(500);
    });

    test('should handle concurrent data generation efficiently', async () => {
      const concurrentGenerations = 5;
      const startTime = Date.now();
      
      const promises = Array.from({ length: concurrentGenerations }, () =>
        MockData.generateTestData({
          userCount: 5,
          portfolioCount: 10,
          stockCount: 20,
          transactionCount: 30,
          alertCount: 15,
        })
      );
      
      const results = await Promise.all(promises);
      const duration = Date.now() - startTime;
      
      // Should complete faster than sequential execution
      expect(duration).toBeLessThan(3000); // Less than 3 seconds for 5 concurrent
      expect(results).toHaveLength(concurrentGenerations);
      
      results.forEach(data => {
        expect(data.users).toHaveLength(5);
        expect(data.portfolios).toHaveLength(10);
      });
    });
  });

  describe('State Management Performance', () => {
    test('should handle state updates efficiently', () => {
      const initialState = createTestAgentState();
      const startTime = Date.now();
      
      // Perform many state updates
      let state = initialState;
      for (let i = 0; i < 1000; i++) {
        state = StateManager.addEvent(state, `event-${i}`, 'test-agent', { iteration: i });
        state = StateManager.addWarning(state, `Warning ${i}`);
        state = StateManager.updateResearchResults(state, { [`key-${i}`]: `value-${i}` });
      }
      
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(500); // Less than 500ms for 1000 updates
      expect(state.events).toHaveLength(1000);
      expect(state.warnings).toHaveLength(1000);
      expect(Object.keys(state.researchResults)).toHaveLength(1000);
    });

    test('should maintain performance with large state objects', () => {
      const largePortfolios = Array.from({ length: 100 }, (_, i) =>
        TestUtils.createTestPortfolio({ 
          id: `portfolio-${i}`,
          userId: TEST_USER.id,
        })
      );
      
      const largeMarketData = Array.from({ length: 500 }, (_, i) =>
        TestUtils.createTestMarketData(`SYM${i}`)
      );
      
      const startTime = Date.now();
      
      let state = createTestAgentState({
        portfolios: largePortfolios,
        marketData: largeMarketData,
      });
      
      // Perform operations on large state
      state = StateManager.updateAnalysisResults(state, {
        large_calculation: largePortfolios.map(p => ({
          portfolioId: p.id,
          metrics: { return: Math.random(), risk: Math.random() }
        }))
      });
      
      const summary = StateManager.getSummary(state);
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(100); // Should handle large state quickly
      expect(summary.portfolioCount).toBe(100);
      expect(summary.marketDataCount).toBe(500);
    });

    test('should validate large states efficiently', () => {
      const largeState = createTestAgentState({
        portfolios: Array.from({ length: 50 }, (_, i) => 
          TestUtils.createTestPortfolio({ id: `portfolio-${i}` })
        ),
        marketData: Array.from({ length: 200 }, (_, i) => 
          TestUtils.createTestMarketData(`SYM${i}`)
        ),
        transactions: Array.from({ length: 300 }, (_, i) => 
          TestUtils.createTestTransaction({ id: `txn-${i}` })
        ),
        alerts: Array.from({ length: 100 }, (_, i) => 
          TestUtils.createTestAlert({ id: `alert-${i}` })
        ),
      });
      
      const startTime = Date.now();
      
      const isValid = TestUtils.validateAgentState(largeState);
      
      const duration = Date.now() - startTime;
      
      expect(isValid).toBe(true);
      expect(duration).toBeLessThan(200); // Validation should be fast
    });
  });

  describe('Event System Performance', () => {
    test('should handle high-frequency event emission', () => {
      const eventCount = 5000;
      const events: any[] = [];
      
      agentEventEmitter.on('agent_event', (event) => {
        events.push(event);
      });
      
      const startTime = Date.now();
      
      for (let i = 0; i < eventCount; i++) {
        agentEventEmitter.emitAgentEvent({
          type: 'agent.progress',
          agent: 'perf-test-agent',
          timestamp: new Date(),
          data: { iteration: i },
        }, `request-${i % 10}`, `user-${i % 5}`);
      }
      
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(1000); // Less than 1 second for 5000 events
      expect(events).toHaveLength(eventCount);
    });

    test('should maintain performance with many concurrent listeners', () => {
      const listenerCount = 100;
      const listeners = [];
      
      // Add many listeners
      for (let i = 0; i < listenerCount; i++) {
        const listener = jest.fn();
        listeners.push(listener);
        agentEventEmitter.on('agent_event', listener);
      }
      
      const startTime = Date.now();
      
      // Emit events
      for (let i = 0; i < 100; i++) {
        agentEventEmitter.emitAgentEvent({
          type: 'agent.progress',
          agent: 'test-agent',
          timestamp: new Date(),
          data: { iteration: i },
        });
      }
      
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(500); // Should handle many listeners efficiently
      
      // All listeners should be called for each event
      listeners.forEach(listener => {
        expect(listener).toHaveBeenCalledTimes(100);
      });
    });

    test('should manage event history memory efficiently', () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Generate many events to test memory management
      for (let i = 0; i < 10000; i++) {
        agentEventEmitter.emitAgentEvent({
          type: 'agent.progress',
          agent: 'memory-test-agent',
          timestamp: new Date(),
          data: { iteration: i, largeData: new Array(100).fill(`data-${i}`) },
        });
      }
      
      const afterEvents = process.memoryUsage().heapUsed;
      const memoryIncrease = afterEvents - initialMemory;
      
      // Memory increase should be reasonable (less than 50MB)
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
      
      // Event history should be capped
      const history = agentEventEmitter.getEventHistory();
      expect(history.length).toBeLessThan(2000); // Should be capped at reasonable size
    });
  });

  describe('Event Formatting Performance', () => {
    test('should format events quickly', () => {
      const formatter = new EventFormatter();
      const jsonFormatter = new JsonFormatter();
      
      const testEvent = {
        type: 'agent.progress',
        agent: 'test-agent',
        timestamp: new Date(),
        data: {
          percentage: 0.75,
          message: 'Processing large dataset with complex calculations',
          details: {
            recordsProcessed: 50000,
            estimatedTimeRemaining: 120,
            memoryUsage: 256 * 1024 * 1024,
            cacheStats: { hits: 45000, misses: 5000 }
          }
        }
      };
      
      const iterations = 1000;
      
      // Test standard formatting
      const startStandard = Date.now();
      for (let i = 0; i < iterations; i++) {
        formatter.format({ ...testEvent, data: { ...testEvent.data, iteration: i } });
      }
      const standardDuration = Date.now() - startStandard;
      
      // Test JSON formatting
      const startJson = Date.now();
      for (let i = 0; i < iterations; i++) {
        jsonFormatter.format({ ...testEvent, data: { ...testEvent.data, iteration: i } });
      }
      const jsonDuration = Date.now() - startJson;
      
      expect(standardDuration).toBeLessThan(200); // Less than 200ms for 1000 formats
      expect(jsonDuration).toBeLessThan(500); // JSON formatting can be slower but reasonable
    });

    test('should handle large event objects efficiently', () => {
      const formatter = new EventFormatter();
      
      const largeEvent = {
        type: 'agent.analysis_complete',
        agent: 'analysis-agent',
        timestamp: new Date(),
        data: {
          analysis: {
            portfolios: Array.from({ length: 100 }, (_, i) => ({
              id: `portfolio-${i}`,
              metrics: {
                return: Math.random(),
                risk: Math.random(),
                holdings: Array.from({ length: 50 }, (_, j) => ({
                  symbol: `SYM${j}`,
                  value: Math.random() * 10000,
                  allocation: Math.random()
                }))
              }
            })),
            marketData: Array.from({ length: 200 }, (_, i) => ({
              symbol: `SYM${i}`,
              price: Math.random() * 1000,
              volume: Math.random() * 1000000
            }))
          }
        }
      };
      
      const startTime = Date.now();
      const formatted = formatter.format(largeEvent);
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(100); // Should handle large objects quickly
      expect(formatted).toBeDefined();
      expect(formatted.length).toBeGreaterThan(0);
    });
  });

  describe('Concurrent Operations Performance', () => {
    test('should handle multiple concurrent workflows', async () => {
      const concurrentWorkflows = 10;
      const workflowPromises = [];
      
      const startTime = Date.now();
      
      for (let i = 0; i < concurrentWorkflows; i++) {
        const promise = new Promise<void>((resolve) => {
          const state = createTestAgentState({
            requestId: `concurrent-request-${i}`,
            userId: `user-${i}`,
          });
          
          // Simulate workflow steps
          setTimeout(async () => {
            let updatedState = StateManager.updateAgent(state, 'research');
            updatedState = StateManager.addMarketData(updatedState, [
              TestUtils.createTestMarketData(`SYM${i}`)
            ]);
            updatedState = StateManager.updateAnalysisResults(updatedState, {
              result: `Analysis ${i}`
            });
            
            // Emit some events
            agentEventEmitter.emitAgentEvent({
              type: 'agent.completed',
              agent: 'analysis',
              timestamp: new Date(),
              data: { workflowId: i },
            }, state.requestId, state.userId);
            
            resolve();
          }, Math.random() * 100); // Random delay 0-100ms
        });
        
        workflowPromises.push(promise);
      }
      
      await Promise.all(workflowPromises);
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(1000); // Should complete quickly with concurrency
      
      // Verify all workflows emitted events
      const history = agentEventEmitter.getEventHistory();
      expect(history.length).toBe(concurrentWorkflows);
    });

    test('should maintain performance under sustained load', async () => {
      const duration = 2000; // 2 seconds of sustained load
      const startTime = Date.now();
      const endTime = startTime + duration;
      const operations: Promise<void>[] = [];
      
      let operationCount = 0;
      
      // Create sustained load
      const loadGenerator = async () => {
        while (Date.now() < endTime) {
          const operation = new Promise<void>((resolve) => {
            operationCount++;
            const state = createTestAgentState({
              requestId: `load-test-${operationCount}`,
            });
            
            // Perform various operations
            StateManager.addEvent(state, 'test-event', 'load-agent', { count: operationCount });
            agentEventEmitter.emitAgentEvent({
              type: 'agent.progress',
              agent: 'load-test-agent',
              timestamp: new Date(),
              data: { operation: operationCount },
            });
            
            resolve();
          });
          
          operations.push(operation);
          
          // Small delay to prevent overwhelming the system
          await TestUtils.delay(1);
        }
      };
      
      // Start load generators
      const generators = Array.from({ length: 5 }, () => loadGenerator());
      await Promise.all(generators);
      
      // Wait for all operations to complete
      await Promise.all(operations);
      
      const actualDuration = Date.now() - startTime;
      
      expect(operationCount).toBeGreaterThan(1000); // Should handle many operations
      expect(actualDuration).toBeLessThan(duration + 500); // Should not take much longer
      
      // System should still be responsive
      const testState = createTestAgentState();
      const quickOperation = StateManager.addEvent(testState, 'post-load-test', 'test', {});
      expect(quickOperation).toBeDefined();
    });
  });

  describe('Memory Management', () => {
    test('should clean up resources properly', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Generate and clean up data multiple times
      for (let cycle = 0; cycle < 5; cycle++) {
        // Generate large dataset
        await MockData.generateTestData({
          userCount: 50,
          portfolioCount: 100,
          stockCount: 200,
          transactionCount: 300,
          alertCount: 150,
        });
        
        // Generate many events
        for (let i = 0; i < 1000; i++) {
          agentEventEmitter.emitAgentEvent({
            type: 'agent.progress',
            agent: 'memory-test',
            timestamp: new Date(),
            data: { cycle, iteration: i },
          });
        }
        
        // Clean up
        MockData.clearAll();
        agentEventEmitter.clearHistory();
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory should not increase significantly after cleanup
      expect(memoryIncrease).toBeLessThan(20 * 1024 * 1024); // Less than 20MB increase
    });

    test('should handle large datasets without memory leaks', async () => {
      const iterations = 10;
      const memoryReadings = [];
      
      for (let i = 0; i < iterations; i++) {
        // Generate large dataset
        const largeData = await MockData.generateLargeDataset();
        
        // Process data
        const states = largeData.users.map(user =>
          createTestAgentState({
            userId: user.id,
            portfolios: largeData.portfolios.filter(p => p.userId === user.id),
          })
        );
        
        // Perform operations
        states.forEach((state, index) => {
          StateManager.addMarketData(state, largeData.marketData.slice(0, 10));
          StateManager.updateAnalysisResults(state, { iteration: i, index });
        });
        
        memoryReadings.push(process.memoryUsage().heapUsed);
        
        // Clean up
        MockData.clearAll();
      }
      
      // Memory usage should not consistently increase
      const memoryTrend = memoryReadings[memoryReadings.length - 1] - memoryReadings[0];
      expect(memoryTrend).toBeLessThan(50 * 1024 * 1024); // Less than 50MB net increase
    });
  });

  describe('Scalability Tests', () => {
    test('should scale with user count', async () => {
      const userCounts = [10, 50, 100, 500];
      const results = [];
      
      for (const userCount of userCounts) {
        const startTime = Date.now();
        
        const testData = await MockData.generateTestData({
          userCount,
          portfolioCount: userCount * 2,
          stockCount: Math.min(userCount * 5, 1000),
          transactionCount: userCount * 10,
          alertCount: userCount * 3,
        });
        
        const duration = Date.now() - startTime;
        results.push({ userCount, duration, dataSize: testData.users.length });
        
        MockData.clearAll();
      }
      
      // Performance should scale reasonably (not exponentially)
      const efficiencies = results.map(r => r.duration / r.userCount);
      
      // Efficiency should not degrade dramatically with scale
      const minEfficiency = Math.min(...efficiencies);
      const maxEfficiency = Math.max(...efficiencies);
      
      expect(maxEfficiency / minEfficiency).toBeLessThan(10); // Less than 10x degradation
    });

    test('should handle increasing event throughput', () => {
      const eventCounts = [100, 500, 1000, 5000];
      const results = [];
      
      eventCounts.forEach(eventCount => {
        agentEventEmitter.removeAllListeners();
        
        const events: any[] = [];
        agentEventEmitter.on('agent_event', event => events.push(event));
        
        const startTime = Date.now();
        
        for (let i = 0; i < eventCount; i++) {
          agentEventEmitter.emitAgentEvent({
            type: 'agent.progress',
            agent: 'throughput-test',
            timestamp: new Date(),
            data: { iteration: i },
          });
        }
        
        const duration = Date.now() - startTime;
        results.push({ eventCount, duration, eventsPerSecond: eventCount / (duration / 1000) });
        
        expect(events).toHaveLength(eventCount);
        agentEventEmitter.clearHistory();
      });
      
      // Throughput should remain reasonable across scales
      const throughputs = results.map(r => r.eventsPerSecond);
      const minThroughput = Math.min(...throughputs);
      
      expect(minThroughput).toBeGreaterThan(1000); // At least 1000 events/second
    });
  });
});