# Agent Architecture and Development Guide

This document provides comprehensive information about the agent system in the Multi-Agent Financial System, including architecture, capabilities, and development guidelines.

## Table of Contents

- [Agent System Overview](#agent-system-overview)
- [Base Agent Architecture](#base-agent-architecture)
- [Agent Types and Capabilities](#agent-types-and-capabilities)
- [Agent Lifecycle](#agent-lifecycle)
- [Event System](#event-system)
- [State Management](#state-management)
- [Error Handling](#error-handling)
- [Performance and Monitoring](#performance-and-monitoring)
- [Development Guidelines](#development-guidelines)
- [Testing Agents](#testing-agents)

## Agent System Overview

The Multi-Agent Financial System uses specialized agents that work together to provide comprehensive financial analysis and advisory services. Each agent focuses on specific domains while coordinating through a shared state management system and event-driven communication.

### Key Principles

- **Specialization**: Each agent focuses on specific financial domains
- **Autonomy**: Agents make independent decisions within their scope
- **Coordination**: Agents coordinate through shared state and events
- **Reliability**: Built-in error handling, retries, and timeouts
- **Observability**: Comprehensive metrics and event tracking
- **Type Safety**: Full TypeScript support with runtime validation

### Agent Network Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 Orchestrator Agent                      │
│           (Workflow Coordination)                       │
└─────────────┬───────────────────────────────────────────┘
              │
              ▼
┌─────────────┴─────────────┐
│     Request Analysis      │
│   ┌─────────────────────┐ │
│   │ • Intent Detection  │ │
│   │ • Entity Extraction │ │
│   │ • Complexity Assess │ │
│   │ • Approval Required │ │
│   └─────────────────────┘ │
└─────────────┬─────────────┘
              │
              ▼
┌─────────────┴─────────────┐
│      Agent Routing        │
│                           │
├─────────┬─────────┬───────┤
▼         ▼         ▼       ▼
Research  Analysis  Trans   Alert
Agent     Agent     Agent   Agent
```

## Base Agent Architecture

### BaseAgent Class

All agents extend the `BaseAgent` abstract class, which provides core functionality:

```typescript
abstract class BaseAgent {
  // Core methods that all agents inherit
  async execute(state: AgentState): Promise<AgentStateUpdate>;
  
  // Abstract methods that subclasses must implement
  protected abstract doExecute(state: AgentState): Promise<AgentStateUpdate>;
  protected abstract validateInput(state: AgentState): Promise<boolean>;
  public abstract getCapabilities(): AgentCapability[];
}
```

### Agent Configuration

```typescript
interface AgentConfig {
  name: string;          // Agent identifier
  version: string;       // Version for tracking
  description: string;   // Human-readable description
  capabilities: string[];// List of agent capabilities
  timeout: number;       // Execution timeout in milliseconds
  retryAttempts: number; // Number of retry attempts
  enableLogging: boolean;// Enable/disable logging
}
```

### Execution Flow

1. **Input Validation**: Validate incoming state and parameters
2. **Context Creation**: Set up execution context with request metadata
3. **Timeout Protection**: Execute with configurable timeout
4. **Progress Reporting**: Emit progress events during execution
5. **Result Processing**: Process and validate execution results
6. **State Update**: Update shared state with results
7. **Event Emission**: Emit completion/failure events
8. **Cleanup**: Clean up resources and update metrics

## Agent Types and Capabilities

### 1. Orchestrator Agent

**Primary Role**: Request analysis, workflow routing, and agent coordination.

**Capabilities**:
- `WORKFLOW_ROUTING`: Route requests to appropriate agents
- `AGENT_COORDINATION`: Coordinate multi-agent workflows
- `STATE_MANAGEMENT`: Manage workflow state transitions

**Key Functions**:
```typescript
class OrchestratorAgent extends BaseAgent {
  // Analyze incoming requests
  private async analyzeRequest(state: AgentState): Promise<RequestAnalysis>
  
  // Parse user queries for intent and entities
  private parseUserQuery(query: string): QueryAnalysis
  
  // Determine routing to other agents
  private async determineRouting(state: AgentState): Promise<RoutingDecision>
  
  // Load user context and preferences
  private async loadUserContext(state: AgentState): Promise<Partial<AgentState>>
}
```

**Request Analysis Features**:
- Intent detection (buy/sell/analyze/monitor)
- Entity extraction (symbols, amounts, percentages)
- Complexity assessment (low/medium/high)
- Human approval requirements
- Resource estimation

**Routing Logic**:
- Portfolio analysis → Research + Analysis agents
- Market research → Research agent
- Trade execution → Research + Transaction agents
- Alert setup → Alert agent
- General inquiry → Contextual routing based on query analysis

### 2. Research Agent

**Primary Role**: Market data fetching, trend analysis, and financial news processing.

**Capabilities**:
- `MARKET_DATA_ACCESS`: Access to market data and quotes
- `TREND_ANALYSIS`: Technical analysis and trend identification

**Key Functions**:
```typescript
class ResearchAgent extends BaseAgent {
  // Create research plan based on request
  private async createResearchPlan(state: AgentState): Promise<ResearchPlan>
  
  // Fetch market data from multiple sources
  private async fetchMarketData(symbols: string[]): Promise<MarketData[]>
  
  // Perform trend analysis
  private async analyzeTrends(marketData: MarketData[]): Promise<MarketTrend[]>
  
  // Simulate news impact analysis
  private async simulateNewsImpact(symbols: string[]): Promise<NewsImpact[]>
  
  // Generate comprehensive research summary
  private async generateResearchSummary(results: any): Promise<ResearchSummary>
}
```

**Research Process**:
1. **Symbol Extraction**: From user query and portfolios
2. **Market Data Fetching**: Current prices, volume, historical data
3. **Trend Analysis**: Technical indicators, support/resistance
4. **News Simulation**: Sentiment analysis and impact assessment
5. **Summary Generation**: Key findings and recommendations

**Output Data**:
```typescript
interface ResearchSummary {
  timestamp: Date;
  symbolsAnalyzed: string[];
  overallSentiment: 'bullish' | 'bearish' | 'neutral';
  keyFindings: string[];
  recommendations: string[];
  riskFactors: string[];
  dataQuality: {
    marketDataCompleteness: number;
    trendAnalysisCompleteness: number;
    newsDataCompleteness: number;
  };
}
```

### 3. Analysis Agent

**Primary Role**: Portfolio analysis, risk assessment, and performance calculations.

**Capabilities**:
- `PORTFOLIO_DATA_ACCESS`: Access to portfolio holdings and history
- `FINANCIAL_ANALYSIS`: Portfolio performance calculations
- `RISK_ASSESSMENT`: Risk metrics and assessment
- `PERFORMANCE_CALCULATION`: Return and performance analysis

**Key Functions**:
```typescript
class AnalysisAgent extends BaseAgent {
  // Analyze portfolio performance
  private async analyzePortfolioPerformance(portfolio: Portfolio): Promise<PerformanceMetrics>
  
  // Calculate risk metrics
  private async calculateRiskMetrics(portfolio: Portfolio): Promise<RiskMetrics>
  
  // Generate allocation recommendations
  private async generateAllocationRecommendations(portfolio: Portfolio): Promise<AllocationRecommendation[]>
  
  // Assess portfolio optimization opportunities
  private async assessOptimizationOpportunities(portfolio: Portfolio): Promise<OptimizationSuggestion[]>
}
```

**Analysis Areas**:
- Performance metrics (returns, Sharpe ratio, alpha, beta)
- Risk assessment (VaR, drawdown, volatility)
- Portfolio optimization (allocation recommendations)
- Diversification analysis
- Benchmark comparisons

### 4. Transaction Agent

**Primary Role**: Trade validation, execution simulation, and portfolio rebalancing.

**Capabilities**:
- `TRANSACTION_DATA_ACCESS`: Access to transaction history
- `ORDER_EXECUTION`: Trade execution and simulation
- `ORDER_VALIDATION`: Trade validation and risk checks
- `PORTFOLIO_REBALANCING`: Portfolio rebalancing logic

**Key Functions**:
```typescript
class TransactionAgent extends BaseAgent {
  // Validate proposed trades
  private async validateTradeOrder(order: TradeOrder): Promise<TradeValidation>
  
  // Execute trade simulation
  private async executeTradeSimulation(order: TradeOrder): Promise<ExecutionResult>
  
  // Calculate portfolio impact
  private async calculatePortfolioImpact(order: TradeOrder, portfolio: Portfolio): Promise<PortfolioImpact>
  
  // Generate rebalancing recommendations
  private async generateRebalancingPlan(portfolio: Portfolio): Promise<RebalancingPlan>
}
```

**Transaction Process**:
1. **Order Validation**: Validate trade parameters and constraints
2. **Risk Assessment**: Assess impact on portfolio risk
3. **Execution Simulation**: Simulate trade execution
4. **Impact Analysis**: Calculate effects on portfolio
5. **Documentation**: Record transaction details and rationale

### 5. Alert Agent

**Primary Role**: Monitoring conditions, managing alerts, and sending notifications.

**Capabilities**:
- `THRESHOLD_MONITORING`: Monitor price and portfolio thresholds
- `NOTIFICATION_SENDING`: Send notifications through various channels
- `ALERT_MANAGEMENT`: Create, update, and manage alert rules

**Key Functions**:
```typescript
class AlertAgent extends BaseAgent {
  // Create new alert rules
  private async createAlertRule(rule: AlertRule): Promise<AlertRule>
  
  // Monitor existing alerts
  private async monitorAlerts(rules: AlertRule[]): Promise<AlertTrigger[]>
  
  // Send notifications
  private async sendNotifications(triggers: AlertTrigger[]): Promise<NotificationResult[]>
  
  // Manage alert lifecycle
  private async manageAlertLifecycle(rules: AlertRule[]): Promise<AlertRule[]>
}
```

**Alert Types**:
- Price alerts (above/below thresholds)
- Portfolio value alerts
- Percentage change alerts
- Volume spike alerts
- News-based alerts

## Agent Lifecycle

### Execution States

```typescript
enum AgentStatus {
  IDLE = 'idle',
  INITIALIZING = 'initializing',
  EXECUTING = 'executing',
  WAITING = 'waiting',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}
```

### Lifecycle Methods

```typescript
class BaseAgent {
  // Main execution entry point
  async execute(state: AgentState): Promise<AgentStateUpdate> {
    // 1. Initialize execution context
    // 2. Validate input
    // 3. Execute with timeout protection
    // 4. Process results
    // 5. Update state and emit events
    // 6. Handle errors and cleanup
  }
  
  // Health check
  async healthCheck(): Promise<HealthStatus>
  
  // Resource cleanup
  async cleanup(): Promise<void>
}
```

### Timeout and Retry Logic

```typescript
// Timeout protection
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

// Retry with exponential backoff
protected async executeWithRetry<T>(
  operation: () => Promise<T>,
  maxAttempts: number = this.config.retryAttempts
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (attempt > 1) {
        const delay = Math.min(1000 * Math.pow(2, attempt - 2), 5000);
        await this.sleep(delay);
      }
      
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts) break;
    }
  }
  
  throw this.handleError(lastError);
}
```

## Event System

### Agent Events

```typescript
enum AgentEventType {
  // Lifecycle events
  STARTED = 'agent.started',
  COMPLETED = 'agent.completed',
  FAILED = 'agent.failed',
  
  // Progress events
  PROGRESS = 'agent.progress',
  STATUS_UPDATE = 'agent.status_update',
  
  // Data events
  DATA_FETCHED = 'agent.data_fetched',
  DATA_PROCESSED = 'agent.data_processed',
  
  // Business events
  ANALYSIS_COMPLETE = 'agent.analysis_complete',
  TRANSACTION_EXECUTED = 'agent.transaction_executed',
  ALERT_TRIGGERED = 'agent.alert_triggered',
  RESEARCH_COMPLETE = 'agent.research_complete',
  
  // Error events
  WARNING = 'agent.warning',
  ERROR = 'agent.error',
  RETRY = 'agent.retry',
}
```

### Event Emission

```typescript
class BaseAgent {
  // Emit agent events
  protected emitEvent(type: AgentEventType, data: any, metadata?: Record<string, any>): void {
    const event: AgentEvent = {
      type,
      agent: this.config.name,
      timestamp: new Date(),
      data,
      metadata,
    };
    
    this.events.push(event);
    agentEventEmitter.emitAgentEvent(event, this.context?.requestId);
  }
  
  // Report progress with percentage
  protected reportProgress(percentage: number, message: string, data?: any): void {
    this.emitEvent(AgentEventType.PROGRESS, {
      percentage,
      message,
      data,
    });
  }
  
  // Report warnings
  protected reportWarning(message: string, data?: any): void {
    this.emitEvent(AgentEventType.WARNING, {
      message,
      data,
    });
  }
}
```

## State Management

### Agent State Structure

```typescript
interface AgentState {
  // Request context
  requestId: string;
  requestType: RequestType;
  userQuery: string;
  userId?: string;
  
  // User data (loaded by orchestrator)
  user?: User;
  portfolios?: Portfolio[];
  
  // Agent results
  researchResults: Record<string, any>;
  analysisResults: Record<string, any>;
  transactionResults: Record<string, any>;
  alertResults: Record<string, any>;
  
  // Workflow management
  currentAgent?: string;
  nextAgents?: string[];
  completedAgents: string[];
  errors: string[];
  warnings: string[];
  events: AgentEvent[];
  
  // Metadata
  timestamp: Date;
  lastUpdated: Date;
  metadata: Record<string, any>;
}
```

### State Updates

```typescript
class StateManager {
  // Add agent results to state
  static updateResearchResults(state: AgentState, results: any): AgentStateUpdate {
    return {
      researchResults: { ...state.researchResults, ...results },
      completedAgents: [...state.completedAgents, 'research'],
      lastUpdated: new Date(),
    };
  }
  
  // Add errors and warnings
  static addError(state: AgentState, error: string): AgentStateUpdate {
    return {
      errors: [...state.errors, error],
      lastUpdated: new Date(),
    };
  }
  
  // Set user data
  static setUserData(state: AgentState, user: User, portfolios: Portfolio[]): Partial<AgentState> {
    return {
      user,
      portfolios,
      lastUpdated: new Date(),
    };
  }
}
```

## Error Handling

### Error Types

```typescript
class AgentError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly agent: string,
    public readonly context?: Record<string, any>
  ) {
    super(message);
    this.name = 'AgentError';
  }
}

class AgentTimeoutError extends AgentError {
  constructor(agent: string, timeout: number) {
    super(`Agent ${agent} timed out after ${timeout}ms`, 'TIMEOUT', agent);
  }
}

class AgentValidationError extends AgentError {
  constructor(agent: string, field: string, value: any) {
    super(`Validation failed for field '${field}' with value '${value}'`, 'VALIDATION', agent);
  }
}
```

### Error Handling Strategy

```typescript
class BaseAgent {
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
}
```

## Performance and Monitoring

### Metrics Collection

```typescript
interface AgentMetrics {
  executionTime: number;    // Total execution time in ms
  memoryUsage?: number;     // Peak memory usage in bytes
  apiCalls: number;         // Number of external API calls
  cacheHits: number;        // Number of cache hits
  cacheMisses: number;      // Number of cache misses
}

class BaseAgent {
  // Track metrics during execution
  protected incrementApiCall(): void { this.metrics.apiCalls++; }
  protected incrementCacheHit(): void { this.metrics.cacheHits++; }
  protected incrementCacheMiss(): void { this.metrics.cacheMisses++; }
}
```

### Health Checks

```typescript
class BaseAgent {
  public async healthCheck(): Promise<{
    healthy: boolean;
    issues: string[];
    metrics: AgentMetrics;
  }> {
    const issues: string[] = [];
    
    // Check configuration
    if (!this.config.name) issues.push('Missing agent name');
    if (this.config.timeout <= 0) issues.push('Invalid timeout');
    if (this.config.retryAttempts < 0) issues.push('Invalid retry attempts');
    
    // Check capabilities
    const capabilities = this.getCapabilities();
    if (capabilities.length === 0) issues.push('No capabilities defined');
    
    return {
      healthy: issues.length === 0,
      issues,
      metrics: this.getMetrics(),
    };
  }
}
```

## Development Guidelines

### Creating New Agents

1. **Extend BaseAgent**:
```typescript
export class MyCustomAgent extends BaseAgent {
  constructor() {
    super({
      name: 'MyCustomAgent',
      version: '1.0.0',
      description: 'Description of agent functionality',
      capabilities: [AgentCapability.CUSTOM_CAPABILITY],
      timeout: 30000,
      retryAttempts: 3,
      enableLogging: true,
    });
  }
  
  public getCapabilities(): AgentCapability[] {
    return [AgentCapability.CUSTOM_CAPABILITY];
  }
  
  protected async validateInput(state: AgentState): Promise<boolean> {
    // Implement input validation
    return true;
  }
  
  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    // Implement main execution logic
    return {};
  }
}
```

2. **Implement Required Methods**:
   - `getCapabilities()`: Define agent capabilities
   - `validateInput()`: Validate input parameters
   - `doExecute()`: Main execution logic

3. **Follow Best Practices**:
   - Use progress reporting for long operations
   - Implement proper error handling
   - Emit relevant events
   - Update metrics
   - Validate outputs

### Agent Registration

```typescript
// Register agent in agent index
export { MyCustomAgent } from './MyCustomAgent.js';

// Add to workflow definitions
const AGENT_NAMES = {
  ORCHESTRATOR: 'orchestrator',
  RESEARCH: 'research',
  ANALYSIS: 'analysis',
  TRANSACTION: 'transaction',
  ALERT: 'alert',
  CUSTOM: 'custom',
};
```

### Testing Guidelines

1. **Unit Testing**:
```typescript
describe('MyCustomAgent', () => {
  let agent: MyCustomAgent;
  
  beforeEach(() => {
    agent = new MyCustomAgent();
  });
  
  it('should execute successfully with valid input', async () => {
    const state = createMockAgentState();
    const result = await agent.execute(state);
    
    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
  });
  
  it('should handle errors gracefully', async () => {
    const invalidState = createInvalidMockState();
    const result = await agent.execute(invalidState);
    
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});
```

2. **Integration Testing**:
   - Test agent coordination
   - Test state management
   - Test event emission
   - Test error propagation

3. **Performance Testing**:
   - Measure execution time
   - Monitor memory usage
   - Test timeout behavior
   - Test retry logic

## Agent Coordination Patterns

### Sequential Execution

```
Research Agent → Analysis Agent → Transaction Agent → Alert Agent
```

Each agent waits for the previous agent to complete before starting.

### Parallel Execution

```
    ┌─ Research Agent ─┐
    │                  ▼
    ├─ Analysis Agent ─┤─→ Final Result
    │                  ▲
    └─ Alert Agent ────┘
```

Multiple agents execute simultaneously when dependencies allow.

### Conditional Routing

```typescript
// Workflow definitions determine routing based on state
static getAnalysisRoute(state: AgentState): string | string[] | null {
  const { analysisResults, userQuery } = state;
  
  if (Object.keys(analysisResults).length > 0) {
    const lowerQuery = userQuery.toLowerCase();
    
    if (lowerQuery.includes('buy') || lowerQuery.includes('sell')) {
      return AGENT_NAMES.TRANSACTION;
    }
    
    if (lowerQuery.includes('alert') || lowerQuery.includes('monitor')) {
      return AGENT_NAMES.ALERT;
    }
  }
  
  return null; // Complete workflow
}
```

### Error Recovery

```typescript
// Error handling routes back to orchestrator for recovery
static getErrorRoute(state: AgentState, error: string): string | null {
  const { errors, currentAgent } = state;
  
  // If too many errors, end workflow
  if (errors.length >= 3) {
    return null;
  }
  
  // Route back to orchestrator for recovery strategy
  if (currentAgent !== AGENT_NAMES.ORCHESTRATOR) {
    return AGENT_NAMES.ORCHESTRATOR;
  }
  
  return null;
}
```

## Extending the Agent System

### Adding Custom Capabilities

```typescript
enum CustomAgentCapability {
  SENTIMENT_ANALYSIS = 'sentiment_analysis',
  REGULATORY_COMPLIANCE = 'regulatory_compliance',
  ALGORITHMIC_TRADING = 'algorithmic_trading',
}
```

### Custom Event Types

```typescript
enum CustomEventType {
  COMPLIANCE_CHECK = 'custom.compliance_check',
  SENTIMENT_UPDATED = 'custom.sentiment_updated',
  ALGORITHM_TRIGGERED = 'custom.algorithm_triggered',
}
```

### Plugin Architecture

```typescript
interface AgentPlugin {
  name: string;
  version: string;
  capabilities: AgentCapability[];
  
  initialize(agent: BaseAgent): Promise<void>;
  execute(context: PluginContext): Promise<PluginResult>;
  cleanup(): Promise<void>;
}
```

This comprehensive agent system provides a robust foundation for building sophisticated financial AI applications with coordinated multi-agent workflows, comprehensive monitoring, and extensible architecture.