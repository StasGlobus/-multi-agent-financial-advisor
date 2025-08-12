# Workflow Definitions and Execution

This document provides comprehensive information about workflow management in the Multi-Agent Financial System, including workflow definitions, execution patterns, and state management.

## Table of Contents

- [Workflow System Overview](#workflow-system-overview)
- [State Management](#state-management)
- [Workflow Definitions](#workflow-definitions)
- [Execution Patterns](#execution-patterns)
- [Routing Logic](#routing-logic)
- [Error Handling and Recovery](#error-handling-and-recovery)
- [Performance Optimization](#performance-optimization)
- [Monitoring and Observability](#monitoring-and-observability)
- [Custom Workflow Development](#custom-workflow-development)

## Workflow System Overview

The Multi-Agent Financial System uses LangGraph to orchestrate complex financial workflows through coordinated agent interactions. The workflow system provides dynamic routing, parallel execution, error recovery, and comprehensive state management.

### Key Components

1. **State Management**: Centralized state tracking for all workflow executions
2. **Workflow Definitions**: Rule-based routing and execution logic
3. **Agent Coordination**: Seamless handoffs between specialized agents
4. **Event Streaming**: Real-time progress and status updates
5. **Error Recovery**: Robust error handling and recovery mechanisms

### Workflow Architecture

```
┌─────────────────┐
│   User Request  │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│  Initial State  │
│   Creation      │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐    ┌──────────────────┐
│  Orchestrator   │───▶│  Request Analysis │
│     Agent       │    │  • Intent Detection │
└─────────┬───────┘    │  • Entity Extraction│
          │            │  • Complexity Assess│
          │            │  • Route Decision   │
          ▼            └──────────────────┘
┌─────────────────┐
│ Dynamic Routing │
└─────────┬───────┘
          │
    ┌─────┼─────┐
    │     │     │
    ▼     ▼     ▼
┌────────┐ ┌────────┐ ┌────────┐
│Research│ │Analysis│ │  Alert │
│ Agent  │ │ Agent  │ │ Agent  │
└───┬────┘ └────┬───┘ └───┬────┘
    │           │         │
    └─────┬─────┘         │
          │               │
          ▼               │
    ┌────────────┐        │
    │Transaction │        │
    │   Agent    │        │
    └─────┬──────┘        │
          │               │
          └───────┬───────┘
                  │
                  ▼
            ┌─────────────┐
            │ Final State │
            │   & Response│
            └─────────────┘
```

## State Management

### Agent State Schema

The workflow state is managed through a centralized `AgentState` structure:

```typescript
interface AgentState {
  // Core entities
  userId?: string;
  user?: User;
  portfolios: Portfolio[];
  marketData: MarketData[];
  transactions: Transaction[];
  alerts: Alert[];
  
  // Request context
  requestId: string;
  requestType: 'portfolio_analysis' | 'market_research' | 'execute_trade' | 'monitor_alerts' | 'general_inquiry';
  userQuery: string;
  
  // Agent workflow state
  currentAgent?: string;
  agentHistory: string[];
  nextAgents: string[];
  
  // Processing results
  researchResults: Record<string, any>;
  analysisResults: Record<string, any>;
  transactionResults: Record<string, any>;
  alertResults: Record<string, any>;
  
  // Workflow control
  isComplete: boolean;
  requiresHumanApproval: boolean;
  errors: string[];
  warnings: string[];
  
  // Event streaming
  events: AgentEvent[];
  
  // Final response
  response?: string;
  responseData: Record<string, any>;
}
```

### State Management Operations

The `StateManager` class provides comprehensive state management utilities:

```typescript
class StateManager {
  // State creation
  static createInitialState(requestId: string, requestType: string, userQuery: string, userId?: string): AgentState;
  
  // State updates
  static updateAgent(state: AgentState, newAgent: string): AgentState;
  static addEvent(state: AgentState, type: string, agent: string, data: any): AgentState;
  static addError(state: AgentState, error: string): AgentState;
  static addWarning(state: AgentState, warning: string): AgentState;
  
  // Result management
  static updateResearchResults(state: AgentState, results: Record<string, any>): AgentState;
  static updateAnalysisResults(state: AgentState, results: Record<string, any>): AgentState;
  static updateTransactionResults(state: AgentState, results: Record<string, any>): AgentState;
  static updateAlertResults(state: AgentState, results: Record<string, any>): AgentState;
  
  // Data management
  static setUserData(state: AgentState, user: User, portfolios: Portfolio[]): AgentState;
  static addMarketData(state: AgentState, marketData: MarketData[]): AgentState;
  
  // Workflow control
  static setComplete(state: AgentState, response: string, responseData?: Record<string, any>): AgentState;
  static requireHumanApproval(state: AgentState, reason: string): AgentState;
  
  // Utilities
  static validate(state: any): AgentState;
  static getSummary(state: AgentState): Record<string, any>;
}
```

### State Immutability

All state updates follow immutability patterns to ensure predictable behavior:

```typescript
// Example: Adding research results
static updateResearchResults(state: AgentState, results: Record<string, any>): AgentState {
  return {
    ...state,
    researchResults: { ...state.researchResults, ...results },
    lastUpdated: new Date(),
  };
}
```

## Workflow Definitions

### Request Type Routing

The system supports five primary request types with specific routing logic:

#### 1. Portfolio Analysis Workflow

**Flow**: `Orchestrator → [Research, Analysis] → (Optional: Transaction/Alert)`

```typescript
RequestType.PORTFOLIO_ANALYSIS:
  Initial Agents: [RESEARCH, ANALYSIS]
  Execution: Parallel
  Duration: ~30 seconds
  Approval Required: No
```

**Process**:
1. Research agent fetches market data for portfolio holdings
2. Analysis agent calculates performance metrics and risk assessment
3. Results combined into comprehensive portfolio analysis
4. Optional routing to transaction agent for rebalancing recommendations
5. Optional routing to alert agent for monitoring setup

#### 2. Market Research Workflow

**Flow**: `Orchestrator → Research → Complete`

```typescript
RequestType.MARKET_RESEARCH:
  Initial Agents: [RESEARCH]
  Execution: Single agent
  Duration: ~15 seconds
  Approval Required: No
```

**Process**:
1. Extract symbols from user query
2. Fetch market data and quotes
3. Perform trend analysis
4. Generate news impact simulation
5. Create research summary with recommendations

#### 3. Trade Execution Workflow

**Flow**: `Orchestrator → Research → Transaction → (Optional: Alert)`

```typescript
RequestType.EXECUTE_TRADE:
  Initial Agents: [RESEARCH, TRANSACTION]
  Execution: Sequential
  Duration: ~45 seconds
  Approval Required: Yes
```

**Process**:
1. Research agent analyzes current market conditions
2. Transaction agent validates trade parameters
3. Risk assessment and portfolio impact analysis
4. Human approval required for execution
5. Optional alert setup for trade monitoring

#### 4. Alert Monitoring Workflow

**Flow**: `Orchestrator → Alert → Complete`

```typescript
RequestType.MONITOR_ALERTS:
  Initial Agents: [ALERT]
  Execution: Single agent
  Duration: ~10 seconds
  Approval Required: No
```

**Process**:
1. Retrieve user's existing alert rules
2. Check for triggered conditions
3. Send notifications for triggered alerts
4. Update alert statuses

#### 5. General Inquiry Workflow

**Flow**: `Dynamic routing based on query analysis`

```typescript
RequestType.GENERAL_INQUIRY:
  Initial Agents: Determined by query parsing
  Execution: Context-dependent
  Duration: ~20 seconds
  Approval Required: Context-dependent
```

**Process**:
1. Parse user query for intent and entities
2. Route to appropriate agent(s) based on content
3. Execute relevant analysis
4. Return contextual response

### Workflow Metadata

Each workflow type has associated metadata for optimization and monitoring:

```typescript
interface WorkflowMetadata {
  estimatedDuration: number;      // Expected duration in seconds
  complexity: 'low' | 'medium' | 'high';
  requiresApproval: boolean;      // Human approval required
  parallelizable: boolean;        // Can agents run in parallel
}

const WORKFLOW_METADATA = {
  'portfolio_analysis': {
    estimatedDuration: 30,
    complexity: 'medium',
    requiresApproval: false,
    parallelizable: true,
  },
  'execute_trade': {
    estimatedDuration: 45,
    complexity: 'high',
    requiresApproval: true,
    parallelizable: false,
  },
  // ... other workflows
};
```

## Execution Patterns

### Sequential Execution

Agents execute one after another, with each agent waiting for the previous to complete:

```typescript
// Sequential execution pattern
Research Agent (fetch market data) 
    ↓
Analysis Agent (analyze data)
    ↓
Transaction Agent (execute trades)
    ↓
Alert Agent (setup monitoring)
```

**Use Cases**:
- Trade execution workflows
- When agents have strict dependencies
- Complex multi-step processes requiring ordered execution

### Parallel Execution

Multiple agents execute simultaneously for improved performance:

```typescript
// Parallel execution pattern
                Research Agent
               /              \
Orchestrator ←                  → Combined Results
               \              /
                Analysis Agent
```

**Use Cases**:
- Portfolio analysis (research + analysis can run together)
- Independent data gathering operations
- When agents don't have interdependencies

**Parallel Execution Determination**:
```typescript
static canExecuteInParallel(agents: string[]): boolean {
  const parallelAgents = [AGENT_NAMES.RESEARCH, AGENT_NAMES.ALERT];
  const sequentialAgents = [AGENT_NAMES.ANALYSIS, AGENT_NAMES.TRANSACTION];
  
  // If any sequential agent is present, run sequentially
  if (agents.some(agent => sequentialAgents.includes(agent))) {
    return false;
  }
  
  // If only parallel agents, can run in parallel
  return agents.every(agent => parallelAgents.includes(agent));
}
```

### Conditional Routing

Dynamic routing based on workflow state and results:

```typescript
// Analysis agent conditional routing
static getAnalysisRoute(state: AgentState): string | string[] | null {
  const { analysisResults, userQuery } = state;
  
  if (Object.keys(analysisResults).length > 0) {
    const lowerQuery = userQuery.toLowerCase();
    
    // Route to transaction if user wants to take action
    if (lowerQuery.includes('buy') || lowerQuery.includes('sell') || 
        lowerQuery.includes('rebalance')) {
      return AGENT_NAMES.TRANSACTION;
    }
    
    // Route to alerts if user wants monitoring
    if (lowerQuery.includes('alert') || lowerQuery.includes('monitor')) {
      return AGENT_NAMES.ALERT;
    }
  }
  
  return null; // Complete workflow
}
```

## Routing Logic

### Orchestrator Routing

The orchestrator agent analyzes incoming requests and determines initial routing:

```typescript
class WorkflowDefinitions {
  static getOrchestratorRoute(state: AgentState): string | string[] {
    const { requestType, userQuery } = state;
    
    switch (requestType) {
      case 'portfolio_analysis':
        return [AGENT_NAMES.RESEARCH, AGENT_NAMES.ANALYSIS];
      
      case 'market_research':
        return AGENT_NAMES.RESEARCH;
      
      case 'execute_trade':
        return [AGENT_NAMES.RESEARCH, AGENT_NAMES.TRANSACTION];
      
      case 'monitor_alerts':
        return AGENT_NAMES.ALERT;
      
      case 'general_inquiry':
        return this.parseGeneralInquiry(userQuery);
      
      default:
        return AGENT_NAMES.RESEARCH;
    }
  }
}
```

### Query Analysis for General Inquiries

The system parses natural language queries to determine appropriate routing:

```typescript
private static parseGeneralInquiry(query: string): string | string[] {
  const lowerQuery = query.toLowerCase();
  
  // Portfolio-related keywords
  if (lowerQuery.includes('portfolio') || lowerQuery.includes('performance')) {
    return [AGENT_NAMES.RESEARCH, AGENT_NAMES.ANALYSIS];
  }
  
  // Trading-related keywords  
  if (lowerQuery.includes('buy') || lowerQuery.includes('sell')) {
    return [AGENT_NAMES.RESEARCH, AGENT_NAMES.TRANSACTION];
  }
  
  // Alert-related keywords
  if (lowerQuery.includes('alert') || lowerQuery.includes('monitor')) {
    return AGENT_NAMES.ALERT;
  }
  
  // Market research keywords
  if (lowerQuery.includes('market') || lowerQuery.includes('stock')) {
    return AGENT_NAMES.RESEARCH;
  }
  
  return AGENT_NAMES.RESEARCH; // Default
}
```

### Transition Validation

The system validates agent transitions to ensure logical workflow progression:

```typescript
static isValidTransition(fromAgent: string, toAgent: string, state: AgentState): boolean {
  // Orchestrator can route to any agent
  if (fromAgent === AGENT_NAMES.ORCHESTRATOR) {
    return true;
  }
  
  // Define valid transitions
  const validTransitions: Record<string, string[]> = {
    [AGENT_NAMES.RESEARCH]: [AGENT_NAMES.ANALYSIS, AGENT_NAMES.TRANSACTION, AGENT_NAMES.ALERT],
    [AGENT_NAMES.ANALYSIS]: [AGENT_NAMES.TRANSACTION, AGENT_NAMES.ALERT],
    [AGENT_NAMES.TRANSACTION]: [AGENT_NAMES.ALERT],
    [AGENT_NAMES.ALERT]: [], // Terminal agent
  };
  
  return validTransitions[fromAgent]?.includes(toAgent) || false;
}
```

### Workflow Completion Conditions

Each workflow type has specific completion criteria:

```typescript
static isWorkflowComplete(state: AgentState): boolean {
  const { requestType, researchResults, analysisResults, transactionResults, alertResults } = state;
  
  switch (requestType) {
    case 'portfolio_analysis':
      return Object.keys(researchResults).length > 0 && Object.keys(analysisResults).length > 0;
    
    case 'market_research':
      return Object.keys(researchResults).length > 0;
    
    case 'execute_trade':
      return Object.keys(researchResults).length > 0 && Object.keys(transactionResults).length > 0;
    
    case 'monitor_alerts':
      return Object.keys(alertResults).length > 0;
    
    case 'general_inquiry':
      return Object.keys(researchResults).length > 0 || 
             Object.keys(analysisResults).length > 0 || 
             Object.keys(transactionResults).length > 0 || 
             Object.keys(alertResults).length > 0;
    
    default:
      return true;
  }
}
```

## Error Handling and Recovery

### Error Classification

The workflow system handles different types of errors with appropriate recovery strategies:

```typescript
enum ErrorType {
  VALIDATION_ERROR = 'validation_error',
  TIMEOUT_ERROR = 'timeout_error',
  EXECUTION_ERROR = 'execution_error',
  COMMUNICATION_ERROR = 'communication_error',
  BUSINESS_LOGIC_ERROR = 'business_logic_error',
}
```

### Error Recovery Routing

```typescript
static getErrorRoute(state: AgentState, error: string): string | null {
  const { errors, currentAgent } = state;
  
  // If too many errors, complete the workflow with error status
  if (errors.length >= 3) {
    return null; // End workflow
  }
  
  // Route to orchestrator to determine recovery strategy
  if (currentAgent !== AGENT_NAMES.ORCHESTRATOR) {
    return AGENT_NAMES.ORCHESTRATOR;
  }
  
  return null;
}
```

### Retry Logic

Agents implement retry logic with exponential backoff:

```typescript
protected async executeWithRetry<T>(
  operation: () => Promise<T>,
  maxAttempts: number = this.config.retryAttempts,
  context?: string
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (attempt > 1) {
        // Exponential backoff: 1s, 2s, 4s, up to 5s max
        const delay = Math.min(1000 * Math.pow(2, attempt - 2), 5000);
        await this.sleep(delay);
      }
      
      return await operation();
    } catch (error) {
      lastError = error;
      
      if (attempt === maxAttempts) break;
      
      this.emitEvent(AgentEventType.RETRY, {
        attempt,
        maxAttempts,
        context,
        error: error.message,
      });
    }
  }
  
  throw this.handleError(lastError, context);
}
```

### Graceful Degradation

When agents fail, the system provides graceful degradation:

```typescript
// Example: If research agent fails, continue with cached data
if (researchFailed && hasCachedData) {
  this.reportWarning('Using cached data due to research agent failure');
  return await this.processCachedData();
}
```

## Performance Optimization

### Caching Strategy

The workflow system implements caching at multiple levels:

```typescript
interface CacheStrategy {
  // Agent result caching
  agentResults: {
    ttl: number;              // Time to live in seconds
    keyPattern: string;       // Cache key pattern
    dependencies: string[];   // Cache dependencies
  };
  
  // Market data caching
  marketData: {
    ttl: 300;                // 5 minutes for market data
    keyPattern: 'market_data_{symbol}';
    dependencies: ['market_hours', 'trading_session'];
  };
  
  // User data caching
  userData: {
    ttl: 3600;               // 1 hour for user data
    keyPattern: 'user_data_{userId}';
    dependencies: ['user_preferences', 'portfolio_updates'];
  };
}
```

### Parallel Execution Optimization

```typescript
// Execute independent agents in parallel
const parallelResults = await Promise.allSettled([
  researchAgent.execute(state),
  alertAgent.execute(state),
]);

// Process results and handle any failures
const successfulResults = parallelResults
  .filter(result => result.status === 'fulfilled')
  .map(result => (result as PromiseFulfilledResult<any>).value);
```

### Resource Management

```typescript
interface ResourceLimits {
  maxConcurrentAgents: 5;
  maxWorkflowDuration: 300000; // 5 minutes
  maxMemoryUsage: 500 * 1024 * 1024; // 500MB
  maxApiCallsPerWorkflow: 100;
}
```

## Monitoring and Observability

### Workflow Metrics

```typescript
interface WorkflowMetrics {
  executionTime: number;
  agentExecutionTimes: Record<string, number>;
  totalApiCalls: number;
  cacheHitRatio: number;
  errorCount: number;
  retryCount: number;
  memoryPeakUsage: number;
}
```

### Event Tracking

The workflow system emits comprehensive events for monitoring:

```typescript
enum WorkflowEventType {
  WORKFLOW_STARTED = 'workflow.started',
  WORKFLOW_COMPLETED = 'workflow.completed',
  WORKFLOW_FAILED = 'workflow.failed',
  AGENT_TRANSITION = 'workflow.agent_transition',
  PARALLEL_EXECUTION_STARTED = 'workflow.parallel_started',
  PARALLEL_EXECUTION_COMPLETED = 'workflow.parallel_completed',
  ERROR_RECOVERY_ATTEMPTED = 'workflow.error_recovery',
}
```

### Performance Monitoring

```typescript
class WorkflowMonitor {
  // Track workflow performance
  trackWorkflowStart(requestId: string, requestType: string): void;
  trackWorkflowComplete(requestId: string, metrics: WorkflowMetrics): void;
  
  // Monitor resource usage
  trackMemoryUsage(requestId: string, usage: number): void;
  trackApiCall(requestId: string, endpoint: string, duration: number): void;
  
  // Alert on performance issues
  checkPerformanceThresholds(metrics: WorkflowMetrics): void;
}
```

## Custom Workflow Development

### Creating Custom Workflows

1. **Define Request Type**:
```typescript
enum CustomRequestType {
  CUSTOM_ANALYSIS = 'custom_analysis',
  COMPLIANCE_CHECK = 'compliance_check',
}
```

2. **Add Routing Logic**:
```typescript
static getCustomRoute(state: AgentState): string | string[] {
  const { requestType, userQuery } = state;
  
  switch (requestType) {
    case 'custom_analysis':
      return [CUSTOM_AGENT_NAMES.DATA_PROCESSOR, CUSTOM_AGENT_NAMES.ANALYZER];
    
    case 'compliance_check':
      return CUSTOM_AGENT_NAMES.COMPLIANCE_CHECKER;
    
    default:
      return AGENT_NAMES.RESEARCH;
  }
}
```

3. **Add Completion Conditions**:
```typescript
static isCustomWorkflowComplete(state: AgentState): boolean {
  const { requestType } = state;
  
  switch (requestType) {
    case 'custom_analysis':
      return state.customResults?.analysis && state.customResults?.processing;
    
    default:
      return false;
  }
}
```

### Workflow Testing

```typescript
describe('Custom Workflow', () => {
  it('should execute custom analysis workflow', async () => {
    const state = StateManager.createInitialState(
      'req-123',
      'custom_analysis',
      'Perform custom analysis on portfolio',
      'user-456'
    );
    
    // Execute workflow
    const result = await executeWorkflow(state);
    
    expect(result.isComplete).toBe(true);
    expect(result.customResults).toBeDefined();
    expect(result.errors).toHaveLength(0);
  });
});
```

### Best Practices

1. **State Immutability**: Always return new state objects
2. **Error Handling**: Implement comprehensive error handling
3. **Progress Reporting**: Emit progress events for long operations
4. **Resource Cleanup**: Clean up resources after execution
5. **Validation**: Validate state transitions and inputs
6. **Testing**: Write comprehensive tests for all workflows
7. **Documentation**: Document workflow logic and dependencies

This comprehensive workflow system provides the foundation for building sophisticated financial AI applications with reliable, scalable, and observable agent coordination.