import { 
  StreamingEvent, 
  StreamingEventType, 
  WorkflowProgress,
  SubscriptionPreferences,
  EVENT_PRIORITY_LEVELS 
} from '../streaming/eventTypes.js';
import { AgentEventType } from '../agents/base/AgentTypes.js';
import { agentEventEmitter } from './agentEventEmitter.js';

// Event handler interface
export interface EventHandler {
  canHandle(event: StreamingEvent): boolean;
  handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void>;
  priority: number;
}

// Event handler context
export interface EventHandlerContext {
  userId?: string;
  sessionId?: string;
  clientId?: string;
  subscriptions?: SubscriptionPreferences;
  metadata?: Record<string, any>;
}

// Base abstract event handler
abstract class BaseEventHandler implements EventHandler {
  public abstract priority: number;
  public abstract canHandle(event: StreamingEvent): boolean;
  public abstract handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void>;

  protected log(message: string, event?: StreamingEvent, context?: EventHandlerContext): void {
    const timestamp = new Date().toISOString();
    const eventInfo = event ? `[${event.type}:${event.agentName}]` : '';
    const contextInfo = context?.clientId ? `[${context.clientId}]` : '';
    console.log(`[${timestamp}] EventHandler ${eventInfo}${contextInfo}: ${message}`);
  }

  protected shouldProcessEvent(
    event: StreamingEvent, 
    subscriptions?: SubscriptionPreferences
  ): boolean {
    if (!subscriptions) return true;

    // Check event type filters
    if (subscriptions.eventTypes.length > 0) {
      if (!subscriptions.eventTypes.includes(event.type as any)) {
        return false;
      }
    }

    // Check agent filters
    if (subscriptions.agentFilter.length > 0) {
      if (!subscriptions.agentFilter.includes(event.agentName)) {
        return false;
      }
    }

    // Check priority filter
    const eventPriority = EVENT_PRIORITY_LEVELS[event.priority];
    const minPriority = EVENT_PRIORITY_LEVELS[subscriptions.minPriority];
    if (eventPriority < minPriority) {
      return false;
    }

    // Check event category filters
    if (event.type.startsWith('agent.') && !subscriptions.agentEvents) {
      return false;
    }
    if (event.type.startsWith('workflow.') && !subscriptions.workflowEvents) {
      return false;
    }
    if (event.type.startsWith('system.') && !subscriptions.systemEvents) {
      return false;
    }
    if (event.type === AgentEventType.ERROR || event.type === AgentEventType.FAILED) {
      if (!subscriptions.errorEvents) return false;
    }
    if (event.type === AgentEventType.PROGRESS || event.type.includes('progress')) {
      if (!subscriptions.progressEvents) return false;
    }

    return true;
  }
}

// Agent lifecycle event handler
export class AgentLifecycleHandler extends BaseEventHandler {
  public priority = 100;

  public canHandle(event: StreamingEvent): boolean {
    return [
      AgentEventType.STARTED,
      AgentEventType.COMPLETED,
      AgentEventType.FAILED,
    ].includes(event.type as AgentEventType);
  }

  public async handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void> {
    if (!this.shouldProcessEvent(event, context?.subscriptions)) {
      return;
    }

    this.log(`Processing agent lifecycle event: ${event.type}`, event, context);

    // Update agent status tracking
    this.updateAgentStatus(event);

    // Emit system-wide notifications for critical events
    if (event.type === AgentEventType.FAILED && event.priority === 'critical') {
      agentEventEmitter.emitSystemEvent(
        StreamingEventType.SYSTEM_ERROR,
        `Critical agent failure: ${event.agentName}`,
        { originalEvent: event },
        'critical'
      );
    }
  }

  private updateAgentStatus(event: StreamingEvent): void {
    // This could integrate with a status tracking system
    const status = event.type === AgentEventType.STARTED ? 'running' :
                  event.type === AgentEventType.COMPLETED ? 'completed' :
                  event.type === AgentEventType.FAILED ? 'failed' : 'unknown';
    
    // Store agent status (could be in Redis, database, or in-memory store)
    this.log(`Agent ${event.agentName} status: ${status}`);
  }
}

// Progress tracking event handler
export class ProgressTrackingHandler extends BaseEventHandler {
  public priority = 90;
  private progressState = new Map<string, number>(); // requestId -> progress

  public canHandle(event: StreamingEvent): boolean {
    return [
      AgentEventType.PROGRESS,
      StreamingEventType.WORKFLOW_PROGRESS,
    ].includes(event.type as any);
  }

  public async handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void> {
    if (!this.shouldProcessEvent(event, context?.subscriptions)) {
      return;
    }

    this.log(`Processing progress event: ${event.type}`, event, context);

    if (event.requestId) {
      const progress = event.data?.percentage || 0;
      this.progressState.set(event.requestId, progress);

      // Emit consolidated progress updates at certain intervals
      if (progress % 25 === 0 || progress === 100) {
        this.emitProgressMilestone(event, progress);
      }
    }
  }

  private emitProgressMilestone(event: StreamingEvent, progress: number): void {
    let milestone = '';
    if (progress === 25) milestone = 'Quarter complete';
    else if (progress === 50) milestone = 'Half complete';
    else if (progress === 75) milestone = 'Three quarters complete';
    else if (progress === 100) milestone = 'Complete';

    if (milestone) {
      agentEventEmitter.emitSystemEvent(
        StreamingEventType.SYSTEM_STATUS,
        `${event.agentName}: ${milestone}`,
        { 
          requestId: event.requestId, 
          progress, 
          milestone,
          originalEvent: event 
        }
      );
    }
  }

  public getProgress(requestId: string): number {
    return this.progressState.get(requestId) || 0;
  }
}

// Error handling event handler
export class ErrorHandlingHandler extends BaseEventHandler {
  public priority = 120;
  private errorCounts = new Map<string, number>(); // agentName -> error count

  public canHandle(event: StreamingEvent): boolean {
    return [
      AgentEventType.ERROR,
      AgentEventType.FAILED,
      AgentEventType.WARNING,
      StreamingEventType.SYSTEM_ERROR,
    ].includes(event.type as any);
  }

  public async handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void> {
    if (!this.shouldProcessEvent(event, context?.subscriptions)) {
      return;
    }

    this.log(`Processing error event: ${event.type}`, event, context);

    // Track error counts
    const currentCount = this.errorCounts.get(event.agentName) || 0;
    this.errorCounts.set(event.agentName, currentCount + 1);

    // Escalate if error count is high
    if (currentCount > 5) {
      agentEventEmitter.emitSystemEvent(
        StreamingEventType.SYSTEM_ERROR,
        `High error rate detected for ${event.agentName}`,
        { 
          errorCount: currentCount + 1,
          agentName: event.agentName,
          originalEvent: event 
        },
        'high'
      );
    }

    // Log error details for monitoring
    this.logErrorDetails(event);
  }

  private logErrorDetails(event: StreamingEvent): void {
    const errorDetails = {
      timestamp: event.timestamp,
      agent: event.agentName,
      type: event.type,
      message: event.message,
      data: event.data,
      requestId: event.requestId,
      userId: event.userId,
    };

    // In a real application, this would send to monitoring/logging service
    console.error('Agent Error Details:', JSON.stringify(errorDetails, null, 2));
  }

  public getErrorCount(agentName: string): number {
    return this.errorCounts.get(agentName) || 0;
  }

  public resetErrorCount(agentName: string): void {
    this.errorCounts.set(agentName, 0);
  }
}

// Workflow coordination handler
export class WorkflowCoordinationHandler extends BaseEventHandler {
  public priority = 80;
  private workflowStates = new Map<string, WorkflowProgress>();

  public canHandle(event: StreamingEvent): boolean {
    return [
      StreamingEventType.WORKFLOW_STARTED,
      StreamingEventType.WORKFLOW_PROGRESS,
      StreamingEventType.WORKFLOW_COMPLETED,
      StreamingEventType.WORKFLOW_FAILED,
    ].includes(event.type as StreamingEventType);
  }

  public async handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void> {
    if (!this.shouldProcessEvent(event, context?.subscriptions)) {
      return;
    }

    this.log(`Processing workflow event: ${event.type}`, event, context);

    if (event.requestId) {
      this.updateWorkflowState(event);
    }
  }

  private updateWorkflowState(event: StreamingEvent): void {
    const requestId = event.requestId!;

    switch (event.type) {
      case StreamingEventType.WORKFLOW_STARTED:
        this.workflowStates.set(requestId, {
          workflowId: requestId,
          currentStep: 0,
          totalSteps: event.data?.totalSteps || 1,
          stepName: 'Starting',
          stepDescription: event.message,
          percentage: 0,
          completedSteps: [],
          activeSteps: [],
          pendingSteps: [],
        });
        break;

      case StreamingEventType.WORKFLOW_PROGRESS:
        if (event.data && typeof event.data === 'object') {
          this.workflowStates.set(requestId, event.data as WorkflowProgress);
        }
        break;

      case StreamingEventType.WORKFLOW_COMPLETED:
      case StreamingEventType.WORKFLOW_FAILED:
        // Clean up completed/failed workflows after a delay
        setTimeout(() => {
          this.workflowStates.delete(requestId);
        }, 60000); // 1 minute
        break;
    }
  }

  public getWorkflowState(requestId: string): WorkflowProgress | undefined {
    return this.workflowStates.get(requestId);
  }

  public getAllWorkflowStates(): WorkflowProgress[] {
    return Array.from(this.workflowStates.values());
  }
}

// Data processing event handler
export class DataProcessingHandler extends BaseEventHandler {
  public priority = 70;

  public canHandle(event: StreamingEvent): boolean {
    return [
      AgentEventType.DATA_FETCHED,
      AgentEventType.DATA_PROCESSED,
      AgentEventType.DATA_CACHED,
      AgentEventType.ANALYSIS_COMPLETE,
      AgentEventType.RESEARCH_COMPLETE,
    ].includes(event.type as AgentEventType);
  }

  public async handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void> {
    if (!this.shouldProcessEvent(event, context?.subscriptions)) {
      return;
    }

    this.log(`Processing data event: ${event.type}`, event, context);

    // Track data processing metrics
    this.updateDataMetrics(event);

    // Cache important results
    if (event.type === AgentEventType.ANALYSIS_COMPLETE && event.data) {
      this.cacheAnalysisResult(event);
    }
  }

  private updateDataMetrics(event: StreamingEvent): void {
    // Track metrics like data volume, processing time, cache hits/misses
    const metrics = {
      timestamp: event.timestamp,
      agent: event.agentName,
      type: event.type,
      dataSize: event.data?.size || 0,
      processingTime: event.data?.processingTime || 0,
    };

    this.log(`Data metrics updated: ${JSON.stringify(metrics)}`);
  }

  private cacheAnalysisResult(event: StreamingEvent): void {
    // In a real application, this would cache to Redis or similar
    this.log(`Caching analysis result from ${event.agentName}`, event);
  }
}

// Business event handler for financial operations
export class BusinessEventHandler extends BaseEventHandler {
  public priority = 60;

  public canHandle(event: StreamingEvent): boolean {
    return [
      AgentEventType.TRANSACTION_EXECUTED,
      AgentEventType.ALERT_TRIGGERED,
    ].includes(event.type as AgentEventType);
  }

  public async handle(event: StreamingEvent, context?: EventHandlerContext): Promise<void> {
    if (!this.shouldProcessEvent(event, context?.subscriptions)) {
      return;
    }

    this.log(`Processing business event: ${event.type}`, event, context);

    if (event.type === AgentEventType.TRANSACTION_EXECUTED) {
      this.handleTransactionExecuted(event, context);
    } else if (event.type === AgentEventType.ALERT_TRIGGERED) {
      this.handleAlertTriggered(event, context);
    }
  }

  private handleTransactionExecuted(event: StreamingEvent, context?: EventHandlerContext): void {
    // Log transaction for compliance and auditing
    const transaction = {
      timestamp: event.timestamp,
      userId: event.userId || context?.userId,
      agentName: event.agentName,
      transactionData: event.data,
      requestId: event.requestId,
    };

    this.log(`Transaction logged: ${JSON.stringify(transaction)}`);

    // Emit notification for high-value transactions
    if (event.data?.amount && event.data.amount > 10000) {
      agentEventEmitter.emitSystemEvent(
        StreamingEventType.SYSTEM_STATUS,
        `High-value transaction executed: $${event.data.amount}`,
        transaction,
        'high'
      );
    }
  }

  private handleAlertTriggered(event: StreamingEvent, context?: EventHandlerContext): void {
    // Process alert based on severity
    const alertData = event.data;
    const severity = alertData?.severity || 'medium';

    if (severity === 'critical') {
      // Immediately notify all relevant parties
      agentEventEmitter.emitSystemEvent(
        StreamingEventType.SYSTEM_ERROR,
        `Critical alert: ${event.message}`,
        alertData,
        'critical'
      );
    }

    this.log(`Alert processed with severity: ${severity}`, event);
  }
}

// Event handler registry and manager
export class EventHandlerRegistry {
  private handlers: EventHandler[] = [];
  private isInitialized = false;

  constructor() {
    this.initializeDefaultHandlers();
  }

  private initializeDefaultHandlers(): void {
    if (this.isInitialized) return;

    // Register default handlers in priority order
    this.registerHandler(new ErrorHandlingHandler());
    this.registerHandler(new AgentLifecycleHandler());
    this.registerHandler(new ProgressTrackingHandler());
    this.registerHandler(new WorkflowCoordinationHandler());
    this.registerHandler(new DataProcessingHandler());
    this.registerHandler(new BusinessEventHandler());

    this.isInitialized = true;
  }

  public registerHandler(handler: EventHandler): void {
    this.handlers.push(handler);
    // Sort by priority (higher priority first)
    this.handlers.sort((a, b) => b.priority - a.priority);
  }

  public unregisterHandler(handler: EventHandler): void {
    const index = this.handlers.indexOf(handler);
    if (index !== -1) {
      this.handlers.splice(index, 1);
    }
  }

  public async processEvent(
    event: StreamingEvent, 
    context?: EventHandlerContext
  ): Promise<void> {
    const applicableHandlers = this.handlers.filter(handler => handler.canHandle(event));

    // Process with all applicable handlers
    const promises = applicableHandlers.map(handler => 
      handler.handle(event, context).catch(error => {
        console.error(`Handler error for ${event.type}:`, error);
      })
    );

    await Promise.all(promises);
  }

  public getHandlers(): EventHandler[] {
    return [...this.handlers];
  }

  public getHandlerCount(): number {
    return this.handlers.length;
  }
}

// Global registry instance
export const eventHandlerRegistry = new EventHandlerRegistry();

// Initialize event processing
export const initializeEventHandling = (): void => {
  agentEventEmitter.on('agent_event', async (event: StreamingEvent) => {
    await eventHandlerRegistry.processEvent(event);
  });

  agentEventEmitter.on('workflow_progress', async (progress: WorkflowProgress) => {
    // Convert workflow progress to streaming event for consistent processing
    const event = {
      id: `progress_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: StreamingEventType.WORKFLOW_PROGRESS,
      agentName: 'workflow',
      message: `Step ${progress.currentStep}/${progress.totalSteps}: ${progress.stepName}`,
      data: progress,
      timestamp: new Date(),
      requestId: progress.workflowId,
      priority: 'normal' as const,
    };

    await eventHandlerRegistry.processEvent(event);
  });
};

// Utility functions
export const createCustomHandler = (
  priority: number,
  canHandle: (event: StreamingEvent) => boolean,
  handle: (event: StreamingEvent, context?: EventHandlerContext) => Promise<void>
): EventHandler => {
  return {
    priority,
    canHandle,
    handle,
  };
};

export const getEventHandlerStats = (): {
  handlerCount: number;
  totalEventsProcessed: number;
  handlersByPriority: Record<number, number>;
} => {
  const handlers = eventHandlerRegistry.getHandlers();
  const handlersByPriority: Record<number, number> = {};

  handlers.forEach(handler => {
    handlersByPriority[handler.priority] = (handlersByPriority[handler.priority] || 0) + 1;
  });

  return {
    handlerCount: handlers.length,
    totalEventsProcessed: 0, // Could be tracked if needed
    handlersByPriority,
  };
};