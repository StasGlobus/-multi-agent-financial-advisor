# API Reference

This document provides comprehensive API documentation for the Multi-Agent Financial System, including interfaces, types, and usage examples.

## Table of Contents

- [Core Types](#core-types)
- [Agent System API](#agent-system-api)
- [Workflow Management API](#workflow-management-api)
- [Mock Data API](#mock-data-api)
- [Streaming API](#streaming-api)
- [CLI API](#cli-api)
- [Error Handling](#error-handling)
- [Usage Examples](#usage-examples)

## Core Types

### Configuration

```typescript
interface Config {
  appName: string;
  environment: 'development' | 'production' | 'test';
  port: number;
  enableStreaming: boolean;
  enableMockData: boolean;
}

const ConfigSchema = z.object({
  appName: z.string().default('Multi-Agent System'),
  environment: z.enum(['development', 'production', 'test']).default('development'),
  port: z.number().int().positive().default(3000),
  enableStreaming: z.boolean().default(true),
  enableMockData: z.boolean().default(true),
});
```

### Financial Types

```typescript
interface FinancialMetrics {
  totalValue: number;
  totalReturn: number;
  totalReturnPercentage: number;
  dayChange: number;
  dayChangePercentage: number;
  volatility?: number;
  sharpeRatio?: number;
  beta?: number;
  alpha?: number;
}

interface RiskMetrics {
  valueAtRisk: number;        // VaR
  expectedShortfall: number;  // ES/CVaR
  maxDrawdown: number;
  volatility: number;
  beta: number;
  correlation: Record<string, number>;
  concentrationRisk: number;
}

interface PerformanceMetrics extends FinancialMetrics {
  benchmarkReturn?: number;
  benchmarkReturnPercentage?: number;
  activeReturn?: number;
  trackingError?: number;
  informationRatio?: number;
  calmarRatio?: number;
  sortinoRatio?: number;
}
```

### Trading Types

```typescript
interface TradeOrder {
  symbol: string;
  action: 'buy' | 'sell';
  quantity: number;
  orderType: 'market' | 'limit' | 'stop' | 'stop_limit';
  price?: number;
  stopPrice?: number;
  timeInForce: 'day' | 'gtc' | 'ioc' | 'fok';
  metadata?: Record<string, any>;
}

interface TradeValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  estimatedCost: number;
  estimatedFees: number;
  marginImpact?: number;
  riskImpact?: number;
}
```

## Agent System API

### Base Agent Interface

```typescript
abstract class BaseAgent {
  protected config: AgentConfig;
  protected eventEmitter: AgentEventEmitter;

  constructor(config: AgentConfig);
  
  // Main execution method
  abstract execute(input: AgentInput): Promise<AgentResult>;
  
  // Configuration
  getCapabilities(): string[];
  getConfig(): AgentConfig;
  
  // Event handling
  protected emit(event: AgentEvent): void;
  
  // Metrics
  protected startTimer(): () => number;
  protected trackMetrics(): AgentMetrics;
  
  // Validation
  protected validateInput(input: AgentInput): void;
  protected validateOutput(output: AgentResult): void;
}
```

### Agent Configuration

```typescript
interface AgentConfig {
  name: string;
  version: string;
  description: string;
  capabilities: string[];
  timeout: number;
  retryAttempts: number;
  enableLogging: boolean;
}

// Agent capabilities
enum AgentCapability {
  MARKET_DATA_ACCESS = 'market_data_access',
  PORTFOLIO_DATA_ACCESS = 'portfolio_data_access',
  FINANCIAL_ANALYSIS = 'financial_analysis',
  RISK_ASSESSMENT = 'risk_assessment',
  ORDER_EXECUTION = 'order_execution',
  THRESHOLD_MONITORING = 'threshold_monitoring',
  WORKFLOW_ROUTING = 'workflow_routing',
  // ... more capabilities
}
```

### Agent Input/Output

```typescript
// Input schema
const AgentInputSchema = z.object({
  requestId: z.string(),
  requestType: z.nativeEnum(RequestType),
  userQuery: z.string(),
  userId: z.string().optional(),
  context: z.record(z.any()).optional(),
  preferences: z.record(z.any()).optional(),
});

type AgentInput = z.infer<typeof AgentInputSchema>;

// Output schema
const AgentOutputSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional(),
  warnings: z.array(z.string()).default([]),
  events: z.array(z.object({
    type: z.nativeEnum(AgentEventType),
    agent: z.string(),
    timestamp: z.date(),
    data: z.any(),
    metadata: z.record(z.any()).optional(),
  })).default([]),
  metrics: z.object({
    executionTime: z.number(),
    memoryUsage: z.number().optional(),
    apiCalls: z.number().default(0),
    cacheHits: z.number().default(0),
    cacheMisses: z.number().default(0),
  }),
});

type AgentOutput = z.infer<typeof AgentOutputSchema>;
```

### Request Types

```typescript
enum RequestType {
  PORTFOLIO_ANALYSIS = 'portfolio_analysis',
  MARKET_RESEARCH = 'market_research',
  EXECUTE_TRADE = 'execute_trade',
  MONITOR_ALERTS = 'monitor_alerts',
  GENERAL_INQUIRY = 'general_inquiry',
  RISK_ASSESSMENT = 'risk_assessment',
  PERFORMANCE_REVIEW = 'performance_review',
  REBALANCE_PORTFOLIO = 'rebalance_portfolio',
  SET_ALERTS = 'set_alerts',
}
```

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
  
  // Error events
  WARNING = 'agent.warning',
  ERROR = 'agent.error',
  RETRY = 'agent.retry',
}

interface AgentEvent {
  type: AgentEventType;
  agent: string;
  timestamp: Date;
  data: any;
  metadata?: Record<string, any>;
}
```

## Workflow Management API

### State Management

```typescript
interface AgentState {
  // Request context
  requestId: string;
  requestType: RequestType;
  userQuery: string;
  userId?: string;
  sessionId?: string;
  preferences?: Record<string, any>;
  
  // Agent results
  researchResults: Record<string, any>;
  analysisResults: Record<string, any>;
  transactionResults: Record<string, any>;
  alertResults: Record<string, any>;
  
  // Workflow management
  currentAgent?: string;
  completedAgents: string[];
  errors: string[];
  warnings: string[];
  
  // Metadata
  timestamp: Date;
  lastUpdated: Date;
  metadata: Record<string, any>;
}

class StateManager {
  // State creation
  createState(requestId: string, initialData: Partial<AgentState>): AgentState;
  
  // State updates
  updateState(requestId: string, updates: Partial<AgentState>): AgentState;
  addAgentResult(requestId: string, agentName: string, result: any): AgentState;
  addError(requestId: string, error: string): AgentState;
  addWarning(requestId: string, warning: string): AgentState;
  
  // State retrieval
  getState(requestId: string): AgentState | null;
  getAllStates(): AgentState[];
  getActiveStates(): AgentState[];
  
  // State cleanup
  cleanup(requestId: string): void;
  cleanupOldStates(maxAge: number): number;
  
  // Validation
  validateState(state: AgentState): boolean;
}
```

### Workflow Definitions

```typescript
class WorkflowDefinitions {
  // Routing methods
  static getOrchestratorRoute(state: AgentState): string | string[];
  static getResearchRoute(state: AgentState): string | string[] | null;
  static getAnalysisRoute(state: AgentState): string | string[] | null;
  static getTransactionRoute(state: AgentState): string | string[] | null;
  static getAlertRoute(state: AgentState): string | string[] | null;
  
  // Workflow control
  static isWorkflowComplete(state: AgentState): boolean;
  static getNextAgents(state: AgentState): string[];
  static canExecuteInParallel(agents: string[]): boolean;
  
  // Validation
  static isValidTransition(fromAgent: string, toAgent: string, state: AgentState): boolean;
  
  // Error handling
  static getErrorRoute(state: AgentState, error: string): string | null;
}

interface WorkflowMetadata {
  estimatedDuration: number;
  complexity: 'low' | 'medium' | 'high';
  requiresApproval: boolean;
  parallelizable: boolean;
}
```

### Graph Execution

```typescript
interface GraphExecutor {
  executeWorkflow(input: WorkflowInput): Promise<WorkflowResult>;
  getExecutionStatus(requestId: string): ExecutionStatus;
  cancelExecution(requestId: string): Promise<void>;
}

interface WorkflowInput {
  requestId: string;
  requestType: RequestType;
  userQuery: string;
  userId?: string;
  context?: Record<string, any>;
}

interface WorkflowResult {
  requestId: string;
  success: boolean;
  results: Record<string, any>;
  errors: string[];
  warnings: string[];
  metrics: ExecutionMetrics;
  events: AgentEvent[];
}
```

## Mock Data API

### Data Store Interface

```typescript
class DataStore {
  // User management
  createUser(userData?: Partial<User>): User;
  getUser(id: string): User | null;
  getAllUsers(): User[];
  updateUser(id: string, updates: Partial<User>): User | null;
  deleteUser(id: string): boolean;
  
  // Portfolio management
  createPortfolio(userId: string, portfolioData?: Partial<Portfolio>): Portfolio;
  getPortfolio(id: string): Portfolio | null;
  getPortfoliosByUser(userId: string): Portfolio[];
  updatePortfolio(id: string, updates: Partial<Portfolio>): Portfolio | null;
  
  // Stock data
  createStock(stockData?: Partial<Stock>): Stock;
  getStock(symbol: string): Stock | null;
  getAllStocks(): Stock[];
  updateStockPrice(symbol: string, price: number): Stock | null;
  
  // Transaction management
  createTransaction(transactionData: Partial<Transaction>): Transaction;
  getTransaction(id: string): Transaction | null;
  getTransactionsByUser(userId: string): Transaction[];
  getTransactionsByPortfolio(portfolioId: string): Transaction[];
  
  // Alert management
  createAlert(alertData: Partial<Alert>): Alert;
  getAlert(id: string): Alert | null;
  getAlertsByUser(userId: string): Alert[];
  updateAlert(id: string, updates: Partial<Alert>): Alert | null;
  
  // Bulk operations
  generateSampleData(options: GenerationOptions): GenerationResult;
  clearAllData(): void;
  
  // Query operations
  query<T>(collection: string, predicate: (item: T) => boolean): T[];
  count(collection: string): number;
}
```

### Data Schemas

```typescript
// User schema
const UserSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  phone: z.string().optional(),
  riskTolerance: z.enum(['conservative', 'moderate', 'aggressive']),
  investmentGoals: z.array(z.string()),
  preferences: z.object({
    notifications: z.boolean().default(true),
    theme: z.enum(['light', 'dark']).default('light'),
    language: z.string().default('en'),
  }),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Stock schema
const StockSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  sector: z.string(),
  industry: z.string(),
  marketCap: z.number(),
  currentPrice: z.number(),
  previousClose: z.number(),
  dayChange: z.number(),
  dayChangePercentage: z.number(),
  volume: z.number(),
  averageVolume: z.number(),
  high52Week: z.number(),
  low52Week: z.number(),
  marketData: z.object({
    pe: z.number().optional(),
    eps: z.number().optional(),
    dividend: z.number().optional(),
    dividendYield: z.number().optional(),
    beta: z.number().optional(),
  }),
  updatedAt: z.date(),
});
```

### Data Generators

```typescript
interface DataGenerator<T> {
  generate(options?: GenerationOptions): T;
  generateBatch(count: number, options?: GenerationOptions): T[];
}

class UserGenerator implements DataGenerator<User> {
  generate(options?: { riskTolerance?: RiskTolerance }): User;
  generateBatch(count: number, options?: GenerationOptions): User[];
}

class PortfolioGenerator implements DataGenerator<Portfolio> {
  generate(userId: string, options?: { type?: PortfolioType }): Portfolio;
  generateBatch(count: number, userId: string): Portfolio[];
}

class StockGenerator implements DataGenerator<Stock> {
  generate(options?: { sector?: string; symbol?: string }): Stock;
  generateBatch(count: number, options?: GenerationOptions): Stock[];
}
```

## Streaming API

### Event Types

```typescript
enum StreamingEventType {
  // Workflow events
  WORKFLOW_STARTED = 'workflow.started',
  WORKFLOW_COMPLETED = 'workflow.completed',
  WORKFLOW_FAILED = 'workflow.failed',
  WORKFLOW_PROGRESS = 'workflow.progress',
  
  // Connection events
  CLIENT_CONNECTED = 'client.connected',
  CLIENT_DISCONNECTED = 'client.disconnected',
  
  // Stream events
  STREAM_STARTED = 'stream.started',
  STREAM_ENDED = 'stream.ended',
  
  // System events
  SYSTEM_STATUS = 'system.status',
  SYSTEM_ERROR = 'system.error',
}

interface StreamingEvent {
  id: string;
  type: AgentEventType | StreamingEventType;
  agentName: string;
  message: string;
  data?: any;
  metadata?: Record<string, any>;
  timestamp: Date;
  requestId?: string;
  userId?: string;
  sessionId?: string;
  priority: 'low' | 'normal' | 'high' | 'critical';
}
```

### Event Management

```typescript
class AgentEventEmitter extends EventEmitter {
  // Event emission
  emitAgentEvent(event: AgentEvent): void;
  emitStreamingEvent(event: StreamingEvent): void;
  
  // Event history
  getEventHistory(agentName?: string): AgentEvent[];
  getRecentEvents(limit: number): AgentEvent[];
  clearHistory(): void;
  
  // Metrics
  getEventStats(): EventStats;
  
  // Lifecycle
  dispose(): void;
}

interface EventStats {
  totalEvents: number;
  eventsByType: Record<string, number>;
  eventsByAgent: Record<string, number>;
  averageEventsPerMinute: number;
}
```

### Response Streaming

```typescript
class ResponseStreamer {
  constructor(eventEmitter: AgentEventEmitter, options?: StreamingOptions);
  
  // Stream management
  startStream(requestId: string, userId?: string): StreamSession;
  stopStream(sessionId: string): void;
  
  // Event formatting
  formatEvent(event: AgentEvent, format: EventFormat): FormattedEvent;
  
  // Stream configuration
  setFormat(format: EventFormat): void;
  setFilter(filter: EventFilter): void;
}

interface StreamingOptions {
  format: EventFormat;
  bufferSize: number;
  flushInterval: number;
}

type EventFormat = 'json' | 'text' | 'compact';
```

## CLI API

### Command Interface

```typescript
interface Command {
  name: string;
  description: string;
  options: CommandOption[];
  action: (args: any, options: any) => Promise<void>;
}

interface CommandOption {
  flags: string;
  description: string;
  defaultValue?: any;
  required?: boolean;
  choices?: string[];
}

// Base command class
abstract class BaseCommand {
  protected cli: FinancialCLI;
  
  abstract name: string;
  abstract description: string;
  abstract options: CommandOption[];
  
  abstract execute(args: any, options: any): Promise<void>;
  
  // Utility methods
  protected validateOptions(options: any): void;
  protected formatOutput(data: any): string;
  protected handleError(error: Error): void;
}
```

### CLI Configuration

```typescript
interface CLIConfig {
  verbose: boolean;
  quiet: boolean;
  streaming: boolean;
  mockData: boolean;
  outputFormat: 'table' | 'json' | 'csv';
  colorTheme: 'auto' | 'light' | 'dark';
}

const CLIConfigSchema = z.object({
  verbose: z.boolean().default(false),
  quiet: z.boolean().default(false),
  streaming: z.boolean().default(true),
  mockData: z.boolean().default(true),
  outputFormat: z.enum(['table', 'json', 'csv']).default('table'),
  colorTheme: z.enum(['auto', 'light', 'dark']).default('auto'),
});
```

### Interactive Session

```typescript
class InteractiveSession {
  constructor(config: CLIConfig);
  
  // Session management
  start(): Promise<void>;
  stop(): void;
  
  // Menu system
  showMainMenu(): Promise<void>;
  showPortfolioMenu(): Promise<void>;
  showResearchMenu(): Promise<void>;
  showTradingMenu(): Promise<void>;
  
  // Prompts
  promptForUserInput(): Promise<string>;
  promptForConfirmation(message: string): Promise<boolean>;
  promptForSelection(choices: string[]): Promise<string>;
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

### Error Response Format

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: Date;
    requestId?: string;
  };
  warnings?: string[];
}
```

### Type Guards

```typescript
// Type guard functions
function isAgentError(error: any): error is AgentError {
  return error instanceof AgentError;
}

function isValidAgentInput(input: any): input is AgentInput {
  try {
    AgentInputSchema.parse(input);
    return true;
  } catch {
    return false;
  }
}

function isValidAgentOutput(output: any): output is AgentOutput {
  try {
    AgentOutputSchema.parse(output);
    return true;
  } catch {
    return false;
  }
}
```

## Usage Examples

### Basic Agent Execution

```typescript
import { ResearchAgent } from './agents/research/ResearchAgent.js';

// Create agent
const agent = new ResearchAgent({
  name: 'research-agent',
  version: '1.0.0',
  description: 'Market research agent',
  capabilities: ['market_data_access', 'trend_analysis'],
  timeout: 30000,
  retryAttempts: 3,
  enableLogging: true,
});

// Execute research
const result = await agent.execute({
  requestId: 'req-123',
  requestType: RequestType.MARKET_RESEARCH,
  userQuery: 'Analyze AAPL stock performance',
  userId: 'user-456',
});

console.log('Research result:', result.data);
```

### Workflow Execution

```typescript
import { StateManager } from './graph/stateManager.js';
import { WorkflowDefinitions } from './graph/workflowDefinitions.js';

// Create state
const stateManager = new StateManager();
const state = stateManager.createState('req-123', {
  requestType: RequestType.PORTFOLIO_ANALYSIS,
  userQuery: 'Analyze my portfolio performance',
  userId: 'user-456',
});

// Execute workflow
const nextAgents = WorkflowDefinitions.getNextAgents(state);
console.log('Next agents:', nextAgents);

// Update state with results
stateManager.updateState('req-123', {
  researchResults: { /* research data */ },
});
```

### Mock Data Generation

```typescript
import { DataStore } from './mock/dataStore.js';

const dataStore = new DataStore();

// Generate sample data
const result = dataStore.generateSampleData({
  userCount: 10,
  stockCount: 50,
  portfoliosPerUser: 2,
  transactionsPerPortfolio: 20,
});

console.log(`Generated ${result.users} users with ${result.portfolios} portfolios`);

// Query data
const users = dataStore.getAllUsers();
const stocks = dataStore.query('stocks', stock => stock.sector === 'Technology');
```

### Event Streaming

```typescript
import { AgentEventEmitter } from './events/agentEventEmitter.js';
import { ResponseStreamer } from './streaming/responseStreamer.js';

// Create event emitter
const eventEmitter = new AgentEventEmitter();

// Set up streaming
const streamer = new ResponseStreamer(eventEmitter, {
  format: 'json',
  bufferSize: 100,
  flushInterval: 1000,
});

// Listen for events
eventEmitter.on('agentEvent', (event) => {
  console.log('Agent event:', event);
});

// Start stream
const session = streamer.startStream('req-123', 'user-456');
```

### CLI Integration

```typescript
import { FinancialCLI } from './cli/index.js';

const cli = new FinancialCLI({
  verbose: true,
  streaming: true,
  mockData: true,
  outputFormat: 'table',
});

// Execute command programmatically
await cli.executeCommand('portfolio', 'analyze', {
  userId: 'user-456',
  detailed: true,
});
```

This API reference provides comprehensive documentation for integrating with and extending the Multi-Agent Financial System. Each interface is designed to be type-safe, well-documented, and extensible for future enhancements.