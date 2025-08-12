import { 
  StreamingEvent, 
  StreamingEventType, 
  WorkflowProgress,
  createStreamingEvent 
} from './eventTypes.js';
import { AgentEventType } from '../agents/base/AgentTypes.js';
import { agentEventEmitter } from '../events/agentEventEmitter.js';
import { EventFormatter, ProgressFormatter, createFormatter } from './formatters.js';

// Response streaming configuration
export interface ResponseStreamerConfig {
  enableFormatting: boolean;
  enableBatching: boolean;
  batchSize: number;
  batchTimeout: number;
  enableThrottling: boolean;
  throttleMs: number;
  formatType: 'default' | 'progress' | 'compact' | 'debug';
  showTimestamps: boolean;
  showAgentNames: boolean;
  enableColors: boolean;
  maxLineWidth: number;
}

export const DEFAULT_RESPONSE_STREAMER_CONFIG: ResponseStreamerConfig = {
  enableFormatting: true,
  enableBatching: false,
  batchSize: 5,
  batchTimeout: 100,
  enableThrottling: true,
  throttleMs: 50,
  formatType: 'default',
  showTimestamps: true,
  showAgentNames: true,
  enableColors: true,
  maxLineWidth: 120,
};

// Response streaming callback types
export type StreamingCallback = (formattedOutput: string) => void;
export type EventCallback = (event: StreamingEvent) => void;
export type ProgressCallback = (progress: WorkflowProgress) => void;
export type ErrorCallback = (error: Error, event?: StreamingEvent) => void;

// Response streamer class
export class ResponseStreamer {
  private config: ResponseStreamerConfig;
  private formatter: EventFormatter;
  private progressFormatter: ProgressFormatter;
  
  // Callback registrations
  private streamingCallbacks: StreamingCallback[] = [];
  private eventCallbacks: EventCallback[] = [];
  private progressCallbacks: ProgressCallback[] = [];
  private errorCallbacks: ErrorCallback[] = [];
  
  // Batching state
  private eventBatch: StreamingEvent[] = [];
  private batchTimeout?: NodeJS.Timeout;
  
  // Throttling state
  private throttleQueue: (() => void)[] = [];
  private lastOutput = 0;
  private isThrottling = false;
  
  // Filtering and routing
  private eventFilters: ((event: StreamingEvent) => boolean)[] = [];
  private agentFilters = new Set<string>();
  private eventTypeFilters = new Set<string>();
  
  // State tracking
  private isActive = false;
  private currentWorkflows = new Map<string, WorkflowProgress>();
  private eventHistory: StreamingEvent[] = [];
  private maxHistorySize = 1000;

  constructor(config: Partial<ResponseStreamerConfig> = {}) {
    this.config = { ...DEFAULT_RESPONSE_STREAMER_CONFIG, ...config };
    this.formatter = createFormatter(this.config.formatType, {
      colors: this.config.enableColors,
      showTimestamp: this.config.showTimestamps,
      showAgentName: this.config.showAgentNames,
      maxWidth: this.config.maxLineWidth,
    });
    this.progressFormatter = new ProgressFormatter({
      colors: this.config.enableColors,
      maxWidth: this.config.maxLineWidth,
    });
    
    this.setupEventListeners();
  }

  // Setup event listeners for agent events
  private setupEventListeners(): void {
    agentEventEmitter.on('agent_event', (event: StreamingEvent) => {
      if (this.isActive) {
        this.processEvent(event);
      }
    });

    agentEventEmitter.on('workflow_progress', (progress: WorkflowProgress) => {
      if (this.isActive) {
        this.processProgress(progress);
      }
    });

    agentEventEmitter.on('error', (error: Error) => {
      if (this.isActive) {
        this.processError(error);
      }
    });
  }

  // Start streaming
  public start(): void {
    this.isActive = true;
    this.emitToCallbacks(`🔴 Streaming started at ${new Date().toLocaleTimeString()}\n`);
  }

  // Stop streaming
  public stop(): void {
    this.isActive = false;
    this.flushBatch();
    this.emitToCallbacks(`⏹️  Streaming stopped at ${new Date().toLocaleTimeString()}\n`);
  }

  // Process individual streaming event
  private processEvent(event: StreamingEvent): void {
    try {
      // Apply filters
      if (!this.shouldProcessEvent(event)) {
        return;
      }

      // Add to history
      this.addToHistory(event);

      // Notify event callbacks
      this.eventCallbacks.forEach(callback => {
        try {
          callback(event);
        } catch (error) {
          console.error('Error in event callback:', error);
        }
      });

      // Format and emit
      if (this.config.enableFormatting) {
        this.formatAndEmitEvent(event);
      } else {
        this.emitRawEvent(event);
      }
    } catch (error) {
      this.handleError(error as Error, event);
    }
  }

  // Process workflow progress
  private processProgress(progress: WorkflowProgress): void {
    try {
      this.currentWorkflows.set(progress.workflowId, progress);

      // Notify progress callbacks
      this.progressCallbacks.forEach(callback => {
        try {
          callback(progress);
        } catch (error) {
          console.error('Error in progress callback:', error);
        }
      });

      // Format and emit progress
      if (this.config.enableFormatting) {
        const formatted = this.progressFormatter.formatProgress(progress);
        this.emitToCallbacks(`${formatted}\n`);
      }
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  // Process error
  private processError(error: Error): void {
    this.errorCallbacks.forEach(callback => {
      try {
        callback(error);
      } catch (callbackError) {
        console.error('Error in error callback:', callbackError);
      }
    });

    // Format and emit error
    const errorEvent = createStreamingEvent(
      StreamingEventType.SYSTEM_ERROR,
      'system',
      `Error: ${error.message}`,
      { 
        data: { error: error.message, stack: error.stack },
        priority: 'high' 
      }
    );

    this.formatAndEmitEvent(errorEvent);
  }

  // Format and emit event
  private formatAndEmitEvent(event: StreamingEvent): void {
    const formatted = this.formatter.formatEvent(event);
    
    if (this.config.enableBatching) {
      this.addToBatch(event, formatted);
    } else {
      this.emitFormatted(formatted);
    }
  }

  // Emit raw event without formatting
  private emitRawEvent(event: StreamingEvent): void {
    const raw = JSON.stringify(event, null, 2);
    this.emitFormatted(raw);
  }

  // Add event to batch
  private addToBatch(event: StreamingEvent, formatted: string): void {
    this.eventBatch.push(event);

    // Clear existing timeout
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
    }

    // Emit if batch is full
    if (this.eventBatch.length >= this.config.batchSize) {
      this.flushBatch();
    } else {
      // Set timeout to flush batch
      this.batchTimeout = setTimeout(() => {
        this.flushBatch();
      }, this.config.batchTimeout);
    }
  }

  // Flush event batch
  private flushBatch(): void {
    if (this.eventBatch.length === 0) return;

    const batchFormatted = this.eventBatch
      .map(event => this.formatter.formatEvent(event))
      .join('\n');

    this.emitFormatted(batchFormatted);
    this.eventBatch = [];

    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
      this.batchTimeout = undefined as any;
    }
  }

  // Emit formatted output with throttling
  private emitFormatted(formatted: string): void {
    const emitFn = () => this.emitToCallbacks(formatted + '\n');

    if (this.config.enableThrottling) {
      this.throttledEmit(emitFn);
    } else {
      emitFn();
    }
  }

  // Throttled emit to prevent overwhelming output
  private throttledEmit(emitFn: () => void): void {
    const now = Date.now();
    
    if (now - this.lastOutput >= this.config.throttleMs) {
      emitFn();
      this.lastOutput = now;
      
      // Process queued emissions
      this.processThrottleQueue();
    } else {
      this.throttleQueue.push(emitFn);
      this.scheduleThrottleProcessing();
    }
  }

  // Schedule processing of throttle queue
  private scheduleThrottleProcessing(): void {
    if (this.isThrottling) return;
    
    this.isThrottling = true;
    const delay = this.config.throttleMs - (Date.now() - this.lastOutput);
    
    setTimeout(() => {
      this.processThrottleQueue();
      this.isThrottling = false;
    }, Math.max(0, delay));
  }

  // Process throttle queue
  private processThrottleQueue(): void {
    const now = Date.now();
    
    while (this.throttleQueue.length > 0 && now - this.lastOutput >= this.config.throttleMs) {
      const emitFn = this.throttleQueue.shift();
      if (emitFn) {
        emitFn();
        this.lastOutput = now;
      }
    }
  }

  // Emit to all streaming callbacks
  private emitToCallbacks(output: string): void {
    this.streamingCallbacks.forEach(callback => {
      try {
        callback(output);
      } catch (error) {
        console.error('Error in streaming callback:', error);
      }
    });
  }

  // Check if event should be processed
  private shouldProcessEvent(event: StreamingEvent): boolean {
    // Apply custom filters
    for (const filter of this.eventFilters) {
      if (!filter(event)) {
        return false;
      }
    }

    // Apply agent filters
    if (this.agentFilters.size > 0 && !this.agentFilters.has(event.agentName)) {
      return false;
    }

    // Apply event type filters
    if (this.eventTypeFilters.size > 0 && !this.eventTypeFilters.has(event.type)) {
      return false;
    }

    return true;
  }

  // Add event to history
  private addToHistory(event: StreamingEvent): void {
    this.eventHistory.push(event);
    
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  // Handle errors
  private handleError(error: Error, event?: StreamingEvent): void {
    console.error('ResponseStreamer error:', error);
    
    this.errorCallbacks.forEach(callback => {
      try {
        callback(error, event);
      } catch (callbackError) {
        console.error('Error in error callback:', callbackError);
      }
    });
  }

  // Public API methods for registering callbacks
  public onStreaming(callback: StreamingCallback): () => void {
    this.streamingCallbacks.push(callback);
    return () => {
      const index = this.streamingCallbacks.indexOf(callback);
      if (index !== -1) {
        this.streamingCallbacks.splice(index, 1);
      }
    };
  }

  public onEvent(callback: EventCallback): () => void {
    this.eventCallbacks.push(callback);
    return () => {
      const index = this.eventCallbacks.indexOf(callback);
      if (index !== -1) {
        this.eventCallbacks.splice(index, 1);
      }
    };
  }

  public onProgress(callback: ProgressCallback): () => void {
    this.progressCallbacks.push(callback);
    return () => {
      const index = this.progressCallbacks.indexOf(callback);
      if (index !== -1) {
        this.progressCallbacks.splice(index, 1);
      }
    };
  }

  public onError(callback: ErrorCallback): () => void {
    this.errorCallbacks.push(callback);
    return () => {
      const index = this.errorCallbacks.indexOf(callback);
      if (index !== -1) {
        this.errorCallbacks.splice(index, 1);
      }
    };
  }

  // Filtering methods
  public addEventFilter(filter: (event: StreamingEvent) => boolean): void {
    this.eventFilters.push(filter);
  }

  public removeEventFilter(filter: (event: StreamingEvent) => boolean): void {
    const index = this.eventFilters.indexOf(filter);
    if (index !== -1) {
      this.eventFilters.splice(index, 1);
    }
  }

  public filterByAgent(...agents: string[]): void {
    agents.forEach(agent => this.agentFilters.add(agent));
  }

  public filterByEventType(...types: string[]): void {
    types.forEach(type => this.eventTypeFilters.add(type));
  }

  public clearAgentFilters(): void {
    this.agentFilters.clear();
  }

  public clearEventTypeFilters(): void {
    this.eventTypeFilters.clear();
  }

  public clearAllFilters(): void {
    this.eventFilters = [];
    this.agentFilters.clear();
    this.eventTypeFilters.clear();
  }

  // Configuration methods
  public updateConfig(config: Partial<ResponseStreamerConfig>): void {
    this.config = { ...this.config, ...config };
    
    // Update formatter if relevant options changed
    this.formatter.updateOptions({
      colors: this.config.enableColors,
      showTimestamp: this.config.showTimestamps,
      showAgentName: this.config.showAgentNames,
      maxWidth: this.config.maxLineWidth,
    });
  }

  public getConfig(): ResponseStreamerConfig {
    return { ...this.config };
  }

  // State access methods
  public isStreaming(): boolean {
    return this.isActive;
  }

  public getCurrentWorkflows(): WorkflowProgress[] {
    return Array.from(this.currentWorkflows.values());
  }

  public getEventHistory(limit?: number): StreamingEvent[] {
    if (limit) {
      return this.eventHistory.slice(-limit);
    }
    return [...this.eventHistory];
  }

  public getStatistics(): {
    totalEvents: number;
    isActive: boolean;
    queuedEvents: number;
    activeWorkflows: number;
    callbackCounts: {
      streaming: number;
      event: number;
      progress: number;
      error: number;
    };
  } {
    return {
      totalEvents: this.eventHistory.length,
      isActive: this.isActive,
      queuedEvents: this.throttleQueue.length,
      activeWorkflows: this.currentWorkflows.size,
      callbackCounts: {
        streaming: this.streamingCallbacks.length,
        event: this.eventCallbacks.length,
        progress: this.progressCallbacks.length,
        error: this.errorCallbacks.length,
      },
    };
  }

  // Utility methods
  public emitCustomEvent(
    type: AgentEventType | StreamingEventType,
    agentName: string,
    message: string,
    data?: any
  ): void {
    const event = createStreamingEvent(type, agentName, message, { data });
    this.processEvent(event);
  }

  public emitSystemMessage(message: string, data?: any): void {
    this.emitCustomEvent(
      StreamingEventType.SYSTEM_STATUS,
      'system',
      message,
      data
    );
  }

  public clearHistory(): void {
    this.eventHistory = [];
  }

  public clearWorkflows(): void {
    this.currentWorkflows.clear();
  }

  // Cleanup method
  public dispose(): void {
    this.stop();
    this.streamingCallbacks = [];
    this.eventCallbacks = [];
    this.progressCallbacks = [];
    this.errorCallbacks = [];
    this.eventHistory = [];
    this.currentWorkflows.clear();
    this.clearAllFilters();
    
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
    }
  }
}

// Factory functions
export const createResponseStreamer = (config?: Partial<ResponseStreamerConfig>): ResponseStreamer => {
  return new ResponseStreamer(config);
};

// Default streamer instance
let defaultStreamer: ResponseStreamer | null = null;

export const getDefaultResponseStreamer = (): ResponseStreamer => {
  if (!defaultStreamer) {
    defaultStreamer = new ResponseStreamer();
  }
  return defaultStreamer;
};

// Convenience functions for common operations
export const streamToConsole = (config?: Partial<ResponseStreamerConfig>): ResponseStreamer => {
  const streamer = createResponseStreamer(config);
  
  streamer.onStreaming((output) => {
    process.stdout.write(output);
  });
  
  streamer.onError((error) => {
    console.error('Streaming error:', error.message);
  });
  
  return streamer;
};

export const streamToCallback = (
  callback: StreamingCallback,
  config?: Partial<ResponseStreamerConfig>
): ResponseStreamer => {
  const streamer = createResponseStreamer(config);
  streamer.onStreaming(callback);
  return streamer;
};

// Pre-configured streamers
export const createProgressOnlyStreamer = (): ResponseStreamer => {
  const streamer = createResponseStreamer({
    formatType: 'progress',
    enableColors: true,
    showTimestamps: false,
    showAgentNames: true,
  });
  
  // Filter to only show progress events
  streamer.filterByEventType(
    AgentEventType.PROGRESS,
    StreamingEventType.WORKFLOW_PROGRESS,
    AgentEventType.STATUS_UPDATE
  );
  
  return streamer;
};

export const createCompactStreamer = (): ResponseStreamer => {
  return createResponseStreamer({
    formatType: 'compact',
    enableColors: true,
    showTimestamps: false,
    showAgentNames: true,
    maxLineWidth: 80,
    enableThrottling: true,
    throttleMs: 100,
  });
};

export const createDebugStreamer = (): ResponseStreamer => {
  return createResponseStreamer({
    formatType: 'debug',
    enableColors: true,
    showTimestamps: true,
    showAgentNames: true,
    enableBatching: false,
    enableThrottling: false,
  });
};