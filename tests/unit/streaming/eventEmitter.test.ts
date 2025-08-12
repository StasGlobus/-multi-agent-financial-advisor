import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { agentEventEmitter } from '../../../src/events/agentEventEmitter.js';
import { StreamingEventType, WorkflowProgress } from '../../../src/streaming/eventTypes.js';
import { AgentEventType } from '../../../src/agents/base/AgentTypes.js';
import { TestUtils } from '../../testUtils.js';

describe('AgentEventEmitter', () => {
  beforeEach(() => {
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();
  });

  afterEach(() => {
    agentEventEmitter.clearHistory();
    agentEventEmitter.removeAllListeners();
  });

  describe('Basic Event Emission', () => {
    test('should emit agent events', (done) => {
      const testEvent = {
        type: AgentEventType.STARTED,
        agent: 'test-agent',
        timestamp: new Date(),
        data: { message: 'Test started' },
      };

      agentEventEmitter.on('agent_event', (streamingEvent) => {
        expect(streamingEvent.type).toBe(StreamingEventType.WORKFLOW_PROGRESS);
        expect(streamingEvent.data.originalEvent).toEqual(testEvent);
        expect(streamingEvent.requestId).toBe('test-request');
        expect(streamingEvent.userId).toBe('test-user');
        done();
      });

      agentEventEmitter.emitAgentEvent(testEvent, 'test-request', 'test-user');
    });

    test('should emit workflow progress events', (done) => {
      const progress: WorkflowProgress = {
        requestId: 'test-request',
        userId: 'test-user',
        currentStep: 2,
        totalSteps: 5,
        currentAgent: 'research-agent',
        message: 'Processing data',
        percentage: 0.4,
        timestamp: new Date(),
      };

      agentEventEmitter.on('workflow_progress', (receivedProgress) => {
        expect(receivedProgress).toEqual(progress);
        done();
      });

      agentEventEmitter.emitWorkflowProgress(progress);
    });

    test('should emit error events', (done) => {
      const testError = new Error('Test error message');

      agentEventEmitter.on('error', (error) => {
        expect(error).toEqual(testError);
        done();
      });

      agentEventEmitter.emitError(testError);
    });
  });

  describe('Event History Management', () => {
    test('should maintain event history', () => {
      const events = [
        {
          type: AgentEventType.STARTED,
          agent: 'agent1',
          timestamp: new Date(),
          data: { step: 1 },
        },
        {
          type: AgentEventType.PROGRESS,
          agent: 'agent1',
          timestamp: new Date(),
          data: { step: 2 },
        },
        {
          type: AgentEventType.COMPLETED,
          agent: 'agent1',
          timestamp: new Date(),
          data: { step: 3 },
        },
      ];

      events.forEach((event, index) => {
        agentEventEmitter.emitAgentEvent(event, `request-${index}`);
      });

      const history = agentEventEmitter.getEventHistory();
      expect(history).toHaveLength(3);
      
      // Events should be in chronological order
      events.forEach((originalEvent, index) => {
        expect(history[index].data.originalEvent).toEqual(originalEvent);
      });
    });

    test('should limit event history size', () => {
      // Set small history size for testing
      const originalMaxSize = agentEventEmitter['maxHistorySize'];
      agentEventEmitter['maxHistorySize'] = 3;

      // Emit more events than the limit
      for (let i = 0; i < 5; i++) {
        agentEventEmitter.emitAgentEvent({
          type: AgentEventType.PROGRESS,
          agent: 'test-agent',
          timestamp: new Date(),
          data: { step: i },
        }, `request-${i}`);
      }

      const history = agentEventEmitter.getEventHistory();
      expect(history).toHaveLength(3);

      // Should keep the most recent events
      expect(history[0].data.originalEvent.data.step).toBe(2);
      expect(history[1].data.originalEvent.data.step).toBe(3);
      expect(history[2].data.originalEvent.data.step).toBe(4);

      // Restore original size
      agentEventEmitter['maxHistorySize'] = originalMaxSize;
    });

    test('should clear event history', () => {
      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: 'test-agent',
        timestamp: new Date(),
        data: {},
      });

      expect(agentEventEmitter.getEventHistory()).toHaveLength(1);
      
      agentEventEmitter.clearHistory();
      
      expect(agentEventEmitter.getEventHistory()).toHaveLength(0);
    });

    test('should filter history by request ID', () => {
      const events = [
        { requestId: 'request-1', agent: 'agent1' },
        { requestId: 'request-2', agent: 'agent2' },
        { requestId: 'request-1', agent: 'agent1' },
        { requestId: 'request-3', agent: 'agent3' },
      ];

      events.forEach(({ requestId, agent }) => {
        agentEventEmitter.emitAgentEvent({
          type: AgentEventType.PROGRESS,
          agent,
          timestamp: new Date(),
          data: {},
        }, requestId);
      });

      const request1History = agentEventEmitter.getEventHistory('request-1');
      expect(request1History).toHaveLength(2);
      expect(request1History.every(e => e.requestId === 'request-1')).toBe(true);
    });

    test('should filter history by user ID', () => {
      const events = [
        { requestId: 'req1', userId: 'user-1' },
        { requestId: 'req2', userId: 'user-2' },
        { requestId: 'req3', userId: 'user-1' },
      ];

      events.forEach(({ requestId, userId }) => {
        agentEventEmitter.emitAgentEvent({
          type: AgentEventType.PROGRESS,
          agent: 'test-agent',
          timestamp: new Date(),
          data: {},
        }, requestId, userId);
      });

      const user1History = agentEventEmitter.getEventHistory(undefined, 'user-1');
      expect(user1History).toHaveLength(2);
      expect(user1History.every(e => e.userId === 'user-1')).toBe(true);
    });
  });

  describe('Workflow Progress Tracking', () => {
    test('should track workflow progress by request ID', () => {
      const requestId = 'test-workflow';
      const progressUpdates: WorkflowProgress[] = [
        {
          requestId,
          currentStep: 1,
          totalSteps: 3,
          currentAgent: 'orchestrator',
          message: 'Starting workflow',
          percentage: 0.33,
          timestamp: new Date(),
        },
        {
          requestId,
          currentStep: 2,
          totalSteps: 3,
          currentAgent: 'research',
          message: 'Researching data',
          percentage: 0.67,
          timestamp: new Date(),
        },
        {
          requestId,
          currentStep: 3,
          totalSteps: 3,
          currentAgent: 'analysis',
          message: 'Analyzing results',
          percentage: 1.0,
          timestamp: new Date(),
        },
      ];

      progressUpdates.forEach(progress => {
        agentEventEmitter.emitWorkflowProgress(progress);
      });

      const currentProgress = agentEventEmitter.getWorkflowProgress(requestId);
      expect(currentProgress).toEqual(progressUpdates[2]); // Should be the latest
    });

    test('should return undefined for non-existent workflow', () => {
      const progress = agentEventEmitter.getWorkflowProgress('non-existent');
      expect(progress).toBeUndefined();
    });

    test('should handle multiple concurrent workflows', () => {
      const workflows = [
        {
          requestId: 'workflow-1',
          currentAgent: 'agent-1',
          percentage: 0.5,
        },
        {
          requestId: 'workflow-2',
          currentAgent: 'agent-2',
          percentage: 0.8,
        },
      ];

      workflows.forEach(({ requestId, currentAgent, percentage }) => {
        agentEventEmitter.emitWorkflowProgress({
          requestId,
          currentStep: 1,
          totalSteps: 2,
          currentAgent,
          message: 'Processing',
          percentage,
          timestamp: new Date(),
        });
      });

      expect(agentEventEmitter.getWorkflowProgress('workflow-1')?.percentage).toBe(0.5);
      expect(agentEventEmitter.getWorkflowProgress('workflow-2')?.percentage).toBe(0.8);
    });
  });

  describe('Listener Management', () => {
    test('should support multiple listeners for same event', (done) => {
      let listener1Called = false;
      let listener2Called = false;

      agentEventEmitter.on('agent_event', () => {
        listener1Called = true;
        checkBothCalled();
      });

      agentEventEmitter.on('agent_event', () => {
        listener2Called = true;
        checkBothCalled();
      });

      function checkBothCalled() {
        if (listener1Called && listener2Called) {
          done();
        }
      }

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: 'test-agent',
        timestamp: new Date(),
        data: {},
      });
    });

    test('should handle listener registration and cleanup', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      agentEventEmitter.on('agent_event', listener1);
      agentEventEmitter.on('workflow_progress', listener2);

      expect(agentEventEmitter.listenerCount('agent_event')).toBe(1);
      expect(agentEventEmitter.listenerCount('workflow_progress')).toBe(1);

      agentEventEmitter.removeListener('agent_event', listener1);
      expect(agentEventEmitter.listenerCount('agent_event')).toBe(0);
      expect(agentEventEmitter.listenerCount('workflow_progress')).toBe(1);

      agentEventEmitter.removeAllListeners();
      expect(agentEventEmitter.listenerCount('workflow_progress')).toBe(0);
    });
  });

  describe('Agent-Specific Listening', () => {
    test('should subscribe to specific agent events', (done) => {
      const targetAgent = 'target-agent';
      let eventCount = 0;

      const unsubscribe = agentEventEmitter.subscribeToAgent(targetAgent, (event) => {
        expect(event.data.originalEvent.agent).toBe(targetAgent);
        eventCount++;
        if (eventCount === 2) {
          unsubscribe();
          done();
        }
      });

      // Emit events from different agents
      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: 'other-agent',
        timestamp: new Date(),
        data: {},
      });

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: targetAgent,
        timestamp: new Date(),
        data: {},
      });

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.PROGRESS,
        agent: targetAgent,
        timestamp: new Date(),
        data: {},
      });

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.COMPLETED,
        agent: 'other-agent',
        timestamp: new Date(),
        data: {},
      });
    });

    test('should unsubscribe from agent events', () => {
      const listener = jest.fn();
      const unsubscribe = agentEventEmitter.subscribeToAgent('test-agent', listener);

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: 'test-agent',
        timestamp: new Date(),
        data: {},
      });

      expect(listener).toHaveBeenCalledTimes(1);

      unsubscribe();

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.PROGRESS,
        agent: 'test-agent',
        timestamp: new Date(),
        data: {},
      });

      expect(listener).toHaveBeenCalledTimes(1); // Should not be called again
    });
  });

  describe('Request-Specific Listening', () => {
    test('should subscribe to specific request events', (done) => {
      const targetRequestId = 'target-request';
      let eventCount = 0;

      const unsubscribe = agentEventEmitter.subscribeToRequest(targetRequestId, (event) => {
        expect(event.requestId).toBe(targetRequestId);
        eventCount++;
        if (eventCount === 2) {
          unsubscribe();
          done();
        }
      });

      // Emit events for different requests
      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: 'agent1',
        timestamp: new Date(),
        data: {},
      }, 'other-request');

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: 'agent1',
        timestamp: new Date(),
        data: {},
      }, targetRequestId);

      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.PROGRESS,
        agent: 'agent2',
        timestamp: new Date(),
        data: {},
      }, targetRequestId);
    });
  });

  describe('Error Handling', () => {
    test('should handle listener errors gracefully', () => {
      const errorListener = () => {
        throw new Error('Listener error');
      };

      const goodListener = jest.fn();

      agentEventEmitter.on('agent_event', errorListener);
      agentEventEmitter.on('agent_event', goodListener);

      // Should not throw despite the error in one listener
      expect(() => {
        agentEventEmitter.emitAgentEvent({
          type: AgentEventType.STARTED,
          agent: 'test-agent',
          timestamp: new Date(),
          data: {},
        });
      }).not.toThrow();

      // Good listener should still be called
      expect(goodListener).toHaveBeenCalledTimes(1);
    });

    test('should emit system errors', (done) => {
      const systemError = new Error('System failure');

      agentEventEmitter.on('error', (error) => {
        expect(error).toEqual(systemError);
        done();
      });

      agentEventEmitter.emitError(systemError);
    });
  });

  describe('Singleton Behavior', () => {
    test('should maintain singleton instance', () => {
      const { agentEventEmitter: emitter1 } = require('../../../src/events/agentEventEmitter.js');
      const { agentEventEmitter: emitter2 } = require('../../../src/events/agentEventEmitter.js');

      expect(emitter1).toBe(emitter2);
      expect(emitter1).toBe(agentEventEmitter);
    });
  });

  describe('Performance and Memory', () => {
    test('should handle many events without memory leaks', () => {
      const initialHistorySize = agentEventEmitter.getEventHistory().length;
      
      // Emit many events
      for (let i = 0; i < 2000; i++) {
        agentEventEmitter.emitAgentEvent({
          type: AgentEventType.PROGRESS,
          agent: 'perf-test-agent',
          timestamp: new Date(),
          data: { iteration: i },
        }, `request-${i % 10}`); // Use 10 different request IDs
      }

      const finalHistorySize = agentEventEmitter.getEventHistory().length;
      
      // History should be capped at maxHistorySize
      expect(finalHistorySize).toBeLessThanOrEqual(1000); // Default max history size
      expect(finalHistorySize).toBeGreaterThan(initialHistorySize);
    });

    test('should handle many listeners efficiently', () => {
      const listeners: (() => void)[] = [];
      
      // Add many listeners
      for (let i = 0; i < 50; i++) {
        const listener = jest.fn();
        listeners.push(listener);
        agentEventEmitter.on('agent_event', listener);
      }

      // Emit an event
      agentEventEmitter.emitAgentEvent({
        type: AgentEventType.STARTED,
        agent: 'stress-test-agent',
        timestamp: new Date(),
        data: {},
      });

      // All listeners should be called
      listeners.forEach(listener => {
        expect(listener).toHaveBeenCalledTimes(1);
      });

      // Cleanup
      agentEventEmitter.removeAllListeners('agent_event');
    });
  });
});