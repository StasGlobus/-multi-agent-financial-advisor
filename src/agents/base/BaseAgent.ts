import { 
  AgentConfig, 
  AgentContext, 
  AgentResult, 
  AgentEvent, 
  AgentEventType, 
  AgentMetrics, 
  AgentCapability, 
  AgentStatus, 
  AgentError,
  AgentTimeoutError,
  AgentInput,
  AgentOutput,
  AgentStateUpdate
} from './AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { agentEventEmitter } from '../../events/agentEventEmitter.js';

// Abstract base class for all agents
export abstract class BaseAgent {
  protected config: AgentConfig;
  protected context?: AgentContext;
  protected status: AgentStatus = AgentStatus.IDLE;
  protected events: AgentEvent[] = [];
  protected metrics: AgentMetrics = {
    executionTime: 0,
    apiCalls: 0,
    cacheHits: 0,
    cacheMisses: 0,
  };
  private startTime: number = 0;

  constructor(config: Partial<AgentConfig> = {}) {
    this.config = {
      name: this.constructor.name,
      version: '1.0.0',
      description: 'Base agent implementation',
      capabilities: [],
      timeout: 30000, // 30 seconds default
      retryAttempts: 3,
      enableLogging: true,
      ...config,
    };
  }

  // Abstract methods that subclasses must implement
  protected abstract doExecute(state: AgentState): Promise<AgentStateUpdate>;
  protected abstract validateInput(state: AgentState): Promise<boolean>;
  public abstract getCapabilities(): AgentCapability[];

  // Main execution method called by LangGraph
  async execute(state: AgentState): Promise<AgentStateUpdate> {
    this.startTime = Date.now();
    this.status = AgentStatus.INITIALIZING;
    
    // Create execution context
    this.context = {
      requestId: state.requestId,
      userId: state.userId,
      timestamp: new Date(),
      metadata: {},
    };

    this.emitEvent(AgentEventType.STARTED, {
      agent: this.config.name,
      requestId: state.requestId,
      userId: state.userId,
    });

    try {
      // Validate input
      await this.validateAgentInput(state);
      
      // Set execution status
      this.status = AgentStatus.EXECUTING;
      this.emitEvent(AgentEventType.STATUS_UPDATE, { status: this.status });

      // Execute with timeout
      const result = await this.executeWithTimeout(state);
      
      // Update metrics
      this.metrics.executionTime = Date.now() - this.startTime;
      
      // Set completion status
      this.status = AgentStatus.COMPLETED;
      this.emitEvent(AgentEventType.COMPLETED, {
        executionTime: this.metrics.executionTime,
        result: result,
      });

      // Merge events into state update
      const stateUpdate = StateManager.addEvent(result, AgentEventType.COMPLETED, this.config.name, {
        agent: this.config.name,
        metrics: this.metrics,
        events: this.events,
      });

      return {
        ...stateUpdate,
        currentAgent: this.config.name,
        events: [...(state.events || []), ...this.events],
      };

    } catch (error) {
      this.status = AgentStatus.FAILED;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.emitEvent(AgentEventType.FAILED, {
        error: errorMessage,
        executionTime: Date.now() - this.startTime,
      });

      // Add error to state
      const errorState = StateManager.addError(state, `${this.config.name}: ${errorMessage}`);
      
      return {
        ...errorState,
        currentAgent: this.config.name,
        events: [...(state.events || []), ...this.events],
      };
    }
  }

  // Execute with timeout protection
  private async executeWithTimeout(state: AgentState): Promise<AgentStateUpdate> {
    return new Promise(async (resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new AgentTimeoutError(this.config.name, this.config.timeout));
      }, this.config.timeout);

      try {
        const result = await this.doExecute(state);
        clearTimeout(timeoutId);
        resolve(result);
      } catch (error) {
        clearTimeout(timeoutId);
        reject(error);
      }
    });
  }

  // Validate agent-specific input
  private async validateAgentInput(state: AgentState): Promise<void> {
    // Basic validation
    if (!state.requestId) {
      throw new AgentError('Missing requestId', 'VALIDATION', this.config.name);
    }
    
    if (!state.requestType) {
      throw new AgentError('Missing requestType', 'VALIDATION', this.config.name);
    }
    
    if (!state.userQuery) {
      throw new AgentError('Missing userQuery', 'VALIDATION', this.config.name);
    }

    // Agent-specific validation
    const isValid = await this.validateInput(state);
    if (!isValid) {
      throw new AgentError('Agent-specific validation failed', 'VALIDATION', this.config.name);
    }
  }

  // Event emission
  protected emitEvent(type: AgentEventType, data: any, metadata?: Record<string, any>): void {
    const event: AgentEvent = {
      type,
      agent: this.config.name,
      timestamp: new Date(),
      data,
      metadata,
    };
    
    this.events.push(event);
    
    // Emit to streaming system with context
    agentEventEmitter.emitAgentEvent(
      event,
      this.context?.requestId,
      this.context?.userId,
      this.context?.sessionId
    );
    
    if (this.config.enableLogging) {
      this.log(`Event: ${type}`, data);
    }
  }

  // Progress reporting
  protected reportProgress(percentage: number, message: string, data?: any): void {
    this.emitEvent(AgentEventType.PROGRESS, {
      percentage,
      message,
      data,
    });
  }

  // Warning reporting
  protected reportWarning(message: string, data?: any): void {
    this.emitEvent(AgentEventType.WARNING, {
      message,
      data,
    });
  }

  // Status update
  protected updateStatus(status: AgentStatus, data?: any): void {
    this.status = status;
    this.emitEvent(AgentEventType.STATUS_UPDATE, {
      status,
      data,
    });
  }

  // Logging utility
  protected log(message: string, data?: any): void {
    if (this.config.enableLogging) {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] ${this.config.name}: ${message}`;
      
      if (data) {
        console.log(logMessage, data);
      } else {
        console.log(logMessage);
      }
    }
  }

  // Error handling
  protected handleError(error: any, context?: string): AgentError {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const fullMessage = context ? `${context}: ${errorMessage}` : errorMessage;
    
    const agentError = new AgentError(
      fullMessage,
      error.code || 'UNKNOWN',
      this.config.name,
      { originalError: error, context }
    );
    
    this.emitEvent(AgentEventType.ERROR, {
      error: fullMessage,
      context,
      originalError: error instanceof Error ? error.stack : error,
    });
    
    return agentError;
  }

  // Retry logic
  protected async executeWithRetry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = this.config.retryAttempts,
    context?: string
  ): Promise<T> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        if (attempt > 1) {
          this.emitEvent(AgentEventType.RETRY, {
            attempt,
            maxAttempts,
            context,
          });
          
          // Exponential backoff
          const delay = Math.min(1000 * Math.pow(2, attempt - 2), 5000);
          await this.sleep(delay);
        }
        
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (attempt === maxAttempts) {
          break;
        }
        
        this.log(`Attempt ${attempt} failed, retrying...`, { error: error.message });
      }
    }
    
    throw this.handleError(lastError, context);
  }

  // Utility methods
  protected async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  protected incrementApiCall(): void {
    this.metrics.apiCalls++;
  }

  protected incrementCacheHit(): void {
    this.metrics.cacheHits++;
  }

  protected incrementCacheMiss(): void {
    this.metrics.cacheMisses++;
  }

  // Getters
  public getConfig(): AgentConfig {
    return { ...this.config };
  }

  public getStatus(): AgentStatus {
    return this.status;
  }

  public getMetrics(): AgentMetrics {
    return { ...this.metrics };
  }

  public getEvents(): AgentEvent[] {
    return [...this.events];
  }

  public getContext(): AgentContext | undefined {
    return this.context ? { ...this.context } : undefined;
  }

  // Capability checking
  public hasCapability(capability: AgentCapability): boolean {
    return this.getCapabilities().includes(capability);
  }

  public getRequiredCapabilities(): AgentCapability[] {
    return this.getCapabilities();
  }

  // Health check
  public async healthCheck(): Promise<{
    healthy: boolean;
    issues: string[];
    metrics: AgentMetrics;
  }> {
    const issues: string[] = [];
    
    // Check basic configuration
    if (!this.config.name) {
      issues.push('Missing agent name');
    }
    
    if (this.config.timeout <= 0) {
      issues.push('Invalid timeout configuration');
    }
    
    if (this.config.retryAttempts < 0) {
      issues.push('Invalid retry attempts configuration');
    }
    
    // Check capabilities
    const capabilities = this.getCapabilities();
    if (capabilities.length === 0) {
      issues.push('No capabilities defined');
    }
    
    return {
      healthy: issues.length === 0,
      issues,
      metrics: this.getMetrics(),
    };
  }

  // Cleanup resources
  public async cleanup(): Promise<void> {
    this.status = AgentStatus.IDLE;
    this.events = [];
    this.context = undefined;
    this.metrics = {
      executionTime: 0,
      apiCalls: 0,
      cacheHits: 0,
      cacheMisses: 0,
    };
  }
}

// Utility function to create agent instances
export function createAgent<T extends BaseAgent>(
  AgentClass: new (config?: Partial<AgentConfig>) => T,
  config?: Partial<AgentConfig>
): T {
  return new AgentClass(config);
}