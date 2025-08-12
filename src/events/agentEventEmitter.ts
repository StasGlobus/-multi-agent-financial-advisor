import { EventEmitter } from 'events';
import { 
  StreamingEvent, 
  StreamingEventType, 
  createStreamingEvent,
  WorkflowProgress 
} from '../streaming/eventTypes.js';
import { AgentEvent, AgentEventType } from '../agents/base/AgentTypes.js';

// Extended EventEmitter with type safety
export interface AgentEventEmitter extends EventEmitter {
  on(event: 'agent_event', listener: (event: StreamingEvent) => void): this;
  on(event: 'workflow_progress', listener: (progress: WorkflowProgress) => void): this;
  on(event: 'error', listener: (error: Error) => void): this;
  emit(event: 'agent_event', streamingEvent: StreamingEvent): boolean;
  emit(event: 'workflow_progress', progress: WorkflowProgress): boolean;
  emit(event: 'error', error: Error): boolean;
}

// Global agent event emitter instance
class GlobalAgentEventEmitter extends EventEmitter implements AgentEventEmitter {
  private static instance: GlobalAgentEventEmitter;
  private eventHistory: StreamingEvent[] = [];
  private maxHistorySize: number = 1000;
  private listeners: Map<string, Set<string>> = new Map(); // agentName -> Set<listener_id>
  private workflowStates: Map<string, WorkflowProgress> = new Map(); // requestId -> progress

  private constructor() {
    super();
    this.setMaxListeners(100); // Allow many listeners
  }

  public static getInstance(): GlobalAgentEventEmitter {
    if (!GlobalAgentEventEmitter.instance) {
      GlobalAgentEventEmitter.instance = new GlobalAgentEventEmitter();
    }
    return GlobalAgentEventEmitter.instance;
  }

  // Emit agent event - converts AgentEvent to StreamingEvent
  public emitAgentEvent(
    agentEvent: AgentEvent,
    requestId?: string,
    userId?: string,
    sessionId?: string
  ): void {
    const streamingEvent = this.convertAgentEventToStreamingEvent(
      agentEvent,
      requestId,
      userId,
      sessionId
    );

    this.addToHistory(streamingEvent);
    this.emit('agent_event', streamingEvent);
  }

  // Emit streaming event directly
  public emitStreamingEvent(event: StreamingEvent): void {
    this.addToHistory(event);
    this.emit('agent_event', event);
  }

  // Emit workflow started event
  public emitWorkflowStarted(
    requestId: string,
    workflowName: string,
    totalSteps: number,
    userId?: string,
    sessionId?: string
  ): void {
    const progress: WorkflowProgress = {
      workflowId: requestId,
      currentStep: 0,
      totalSteps,
      stepName: 'Starting workflow',
      stepDescription: `Initializing ${workflowName}`,
      percentage: 0,
      completedSteps: [],
      activeSteps: [],
      pendingSteps: Array.from({ length: totalSteps }, (_, i) => `step_${i + 1}`),
    };

    this.workflowStates.set(requestId, progress);

    const event = createStreamingEvent(
      StreamingEventType.WORKFLOW_STARTED,
      'workflow',
      `Started workflow: ${workflowName}`,
      {
        data: { workflowName, totalSteps },
        requestId,
        userId,
        sessionId,
        priority: 'normal',
      }
    );

    this.emitStreamingEvent(event);
    this.emit('workflow_progress', progress);
  }

  // Emit workflow step progress
  public emitWorkflowStep(
    requestId: string,
    stepNumber: number,
    stepName: string,
    stepDescription: string,
    userId?: string,
    sessionId?: string
  ): void {
    const progress = this.workflowStates.get(requestId);
    if (!progress) {
      console.warn(`No workflow state found for request: ${requestId}`);
      return;
    }

    // Update progress
    const updatedProgress: WorkflowProgress = {
      ...progress,
      currentStep: stepNumber,
      stepName,
      stepDescription,
      percentage: Math.round((stepNumber / progress.totalSteps) * 100),
      completedSteps: stepNumber > 1 ? 
        [...progress.completedSteps, progress.stepName] : 
        progress.completedSteps,
      activeSteps: [stepName],
      pendingSteps: progress.pendingSteps.filter(step => step !== stepName),
    };

    this.workflowStates.set(requestId, updatedProgress);

    const event = createStreamingEvent(
      StreamingEventType.WORKFLOW_PROGRESS,
      'workflow',
      `Step ${stepNumber}/${progress.totalSteps}: ${stepName}`,
      {
        data: updatedProgress,
        requestId,
        userId,
        sessionId,
        priority: 'normal',
      }
    );

    this.emitStreamingEvent(event);
    this.emit('workflow_progress', updatedProgress);
  }

  // Emit workflow completion
  public emitWorkflowCompleted(
    requestId: string,
    workflowName: string,
    duration: number,
    result?: any,
    userId?: string,
    sessionId?: string
  ): void {
    const progress = this.workflowStates.get(requestId);
    if (progress) {
      const completedProgress: WorkflowProgress = {
        ...progress,
        currentStep: progress.totalSteps,
        stepName: 'Completed',
        stepDescription: 'Workflow completed successfully',
        percentage: 100,
        completedSteps: [...progress.completedSteps, progress.stepName],
        activeSteps: [],
        pendingSteps: [],
      };

      this.emit('workflow_progress', completedProgress);
    }

    const event = createStreamingEvent(
      StreamingEventType.WORKFLOW_COMPLETED,
      'workflow',
      `Completed workflow: ${workflowName} (${duration}ms)`,
      {
        data: { workflowName, duration, result },
        requestId,
        userId,
        sessionId,
        priority: 'high',
      }
    );

    this.emitStreamingEvent(event);
    this.workflowStates.delete(requestId); // Clean up
  }

  // Emit workflow failure
  public emitWorkflowFailed(
    requestId: string,
    workflowName: string,
    error: string | Error,
    userId?: string,
    sessionId?: string
  ): void {
    const errorMessage = error instanceof Error ? error.message : error;
    
    const event = createStreamingEvent(
      StreamingEventType.WORKFLOW_FAILED,
      'workflow',
      `Failed workflow: ${workflowName} - ${errorMessage}`,
      {
        data: { workflowName, error: errorMessage },
        requestId,
        userId,
        sessionId,
        priority: 'critical',
      }
    );

    this.emitStreamingEvent(event);
    this.workflowStates.delete(requestId); // Clean up
  }

  // Emit system events
  public emitSystemEvent(
    type: StreamingEventType,
    message: string,
    data?: any,
    priority: StreamingEvent['priority'] = 'normal'
  ): void {
    const event = createStreamingEvent(type, 'system', message, {
      data,
      priority,
    });

    this.emitStreamingEvent(event);
  }

  // Add agent-specific listener
  public addAgentListener(
    agentName: string, 
    listenerId: string,
    callback: (event: StreamingEvent) => void
  ): void {
    if (!this.listeners.has(agentName)) {
      this.listeners.set(agentName, new Set());
    }
    this.listeners.get(agentName)!.add(listenerId);

    // Filter events for specific agent
    this.on('agent_event', (event) => {
      if (event.agentName === agentName || agentName === '*') {
        callback(event);
      }
    });
  }

  // Remove agent-specific listener
  public removeAgentListener(agentName: string, listenerId: string): void {
    const agentListeners = this.listeners.get(agentName);
    if (agentListeners) {
      agentListeners.delete(listenerId);
      if (agentListeners.size === 0) {
        this.listeners.delete(agentName);
      }
    }
  }

  // Get event history
  public getEventHistory(
    agentName?: string,
    eventType?: string,
    requestId?: string,
    limit: number = 100
  ): StreamingEvent[] {
    let filtered = [...this.eventHistory];

    if (agentName) {
      filtered = filtered.filter(event => event.agentName === agentName);
    }

    if (eventType) {
      filtered = filtered.filter(event => event.type === eventType);
    }

    if (requestId) {
      filtered = filtered.filter(event => event.requestId === requestId);
    }

    return filtered.slice(-limit);
  }

  // Get workflow progress
  public getWorkflowProgress(requestId: string): WorkflowProgress | undefined {
    return this.workflowStates.get(requestId);
  }

  // Get all active workflows
  public getActiveWorkflows(): WorkflowProgress[] {
    return Array.from(this.workflowStates.values());
  }

  // Clear event history
  public clearHistory(): void {
    this.eventHistory = [];
  }

  // Get statistics
  public getStatistics(): {
    totalEvents: number;
    eventsByType: Record<string, number>;
    eventsByAgent: Record<string, number>;
    activeWorkflows: number;
    historySize: number;
  } {
    const eventsByType: Record<string, number> = {};
    const eventsByAgent: Record<string, number> = {};

    this.eventHistory.forEach(event => {
      eventsByType[event.type] = (eventsByType[event.type] || 0) + 1;
      eventsByAgent[event.agentName] = (eventsByAgent[event.agentName] || 0) + 1;
    });

    return {
      totalEvents: this.eventHistory.length,
      eventsByType,
      eventsByAgent,
      activeWorkflows: this.workflowStates.size,
      historySize: this.maxHistorySize,
    };
  }

  // Private helper methods
  private convertAgentEventToStreamingEvent(
    agentEvent: AgentEvent,
    requestId?: string,
    userId?: string,
    sessionId?: string
  ): StreamingEvent {
    // Determine priority based on event type
    let priority: StreamingEvent['priority'] = 'normal';
    if (agentEvent.type === AgentEventType.ERROR || agentEvent.type === AgentEventType.FAILED) {
      priority = 'high';
    } else if (agentEvent.type === AgentEventType.WARNING) {
      priority = 'normal';
    } else if (agentEvent.type === AgentEventType.COMPLETED) {
      priority = 'normal';
    }

    // Generate appropriate message
    let message = this.generateMessageFromAgentEvent(agentEvent);

    return createStreamingEvent(
      agentEvent.type as AgentEventType,
      agentEvent.agent,
      message,
      {
        data: agentEvent.data,
        metadata: agentEvent.metadata,
        requestId,
        userId,
        sessionId,
        priority,
      }
    );
  }

  private generateMessageFromAgentEvent(agentEvent: AgentEvent): string {
    const agent = agentEvent.agent;
    
    switch (agentEvent.type) {
      case AgentEventType.STARTED:
        return `${agent} started processing request`;
      case AgentEventType.COMPLETED:
        return `${agent} completed successfully`;
      case AgentEventType.FAILED:
        return `${agent} failed to complete`;
      case AgentEventType.PROGRESS:
        const progress = agentEvent.data?.percentage;
        const desc = agentEvent.data?.message || 'Processing';
        return progress ? `${agent} - ${desc} (${progress}%)` : `${agent} - ${desc}`;
      case AgentEventType.STATUS_UPDATE:
        const status = agentEvent.data?.status || 'unknown';
        return `${agent} status: ${status}`;
      case AgentEventType.DATA_FETCHED:
        return `${agent} fetched data`;
      case AgentEventType.DATA_PROCESSED:
        return `${agent} processed data`;
      case AgentEventType.DATA_CACHED:
        return `${agent} cached data`;
      case AgentEventType.ANALYSIS_COMPLETE:
        return `${agent} completed analysis`;
      case AgentEventType.TRANSACTION_EXECUTED:
        return `${agent} executed transaction`;
      case AgentEventType.ALERT_TRIGGERED:
        return `${agent} triggered alert`;
      case AgentEventType.RESEARCH_COMPLETE:
        return `${agent} completed research`;
      case AgentEventType.WARNING:
        const warning = agentEvent.data?.message || 'Warning occurred';
        return `${agent} warning: ${warning}`;
      case AgentEventType.ERROR:
        const error = agentEvent.data?.error || 'Error occurred';
        return `${agent} error: ${error}`;
      case AgentEventType.RETRY:
        const attempt = agentEvent.data?.attempt || 'unknown';
        return `${agent} retrying (attempt ${attempt})`;
      default:
        return `${agent} - ${agentEvent.type}`;
    }
  }

  private addToHistory(event: StreamingEvent): void {
    this.eventHistory.push(event);
    
    // Trim history if it exceeds max size
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory = this.eventHistory.slice(-this.maxHistorySize);
    }
  }
}

// Singleton instance
export const agentEventEmitter = GlobalAgentEventEmitter.getInstance();

// Convenience functions for common operations
export const emitAgentStarted = (
  agentName: string, 
  requestId?: string, 
  userId?: string, 
  sessionId?: string
): void => {
  const event = createStreamingEvent(
    AgentEventType.STARTED,
    agentName,
    `${agentName} started processing`,
    { requestId, userId, sessionId, priority: 'normal' }
  );
  agentEventEmitter.emitStreamingEvent(event);
};

export const emitAgentCompleted = (
  agentName: string,
  result?: any,
  requestId?: string, 
  userId?: string, 
  sessionId?: string
): void => {
  const event = createStreamingEvent(
    AgentEventType.COMPLETED,
    agentName,
    `${agentName} completed successfully`,
    { data: result, requestId, userId, sessionId, priority: 'normal' }
  );
  agentEventEmitter.emitStreamingEvent(event);
};

export const emitAgentProgress = (
  agentName: string,
  percentage: number,
  message: string,
  requestId?: string,
  userId?: string,
  sessionId?: string
): void => {
  const event = createStreamingEvent(
    AgentEventType.PROGRESS,
    agentName,
    `${agentName} - ${message} (${percentage}%)`,
    { 
      data: { percentage, message },
      requestId, 
      userId, 
      sessionId, 
      priority: 'normal' 
    }
  );
  agentEventEmitter.emitStreamingEvent(event);
};

export const emitAgentError = (
  agentName: string,
  error: string | Error,
  requestId?: string,
  userId?: string,
  sessionId?: string
): void => {
  const errorMessage = error instanceof Error ? error.message : error;
  const event = createStreamingEvent(
    AgentEventType.ERROR,
    agentName,
    `${agentName} error: ${errorMessage}`,
    { 
      data: { error: errorMessage },
      requestId, 
      userId, 
      sessionId, 
      priority: 'high' 
    }
  );
  agentEventEmitter.emitStreamingEvent(event);
};

// Export types and interfaces
export type { AgentEventEmitter };
export { GlobalAgentEventEmitter };