import { z } from 'zod';
import { AgentState } from '../../graph/stateManager.js';

// Base agent configuration
export interface AgentConfig {
  name: string;
  version: string;
  description: string;
  capabilities: string[];
  timeout: number; // in milliseconds
  retryAttempts: number;
  enableLogging: boolean;
}

// Agent execution context
export interface AgentContext {
  requestId: string;
  userId?: string;
  timestamp: Date;
  sessionId?: string;
  metadata: Record<string, any>;
}

// Agent execution result
export interface AgentResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  warnings: string[];
  metrics: AgentMetrics;
  events: AgentEvent[];
}

// Agent performance metrics
export interface AgentMetrics {
  executionTime: number; // in milliseconds
  memoryUsage?: number; // in bytes
  apiCalls: number;
  cacheHits: number;
  cacheMisses: number;
}

// Agent event for streaming
export interface AgentEvent {
  type: AgentEventType;
  agent: string;
  timestamp: Date;
  data: any;
  metadata?: Record<string, any>;
}

// Agent event types
export enum AgentEventType {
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
  DATA_CACHED = 'agent.data_cached',
  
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

// Agent capability types
export enum AgentCapability {
  // Data capabilities
  MARKET_DATA_ACCESS = 'market_data_access',
  PORTFOLIO_DATA_ACCESS = 'portfolio_data_access',
  TRANSACTION_DATA_ACCESS = 'transaction_data_access',
  USER_DATA_ACCESS = 'user_data_access',
  
  // Analysis capabilities
  FINANCIAL_ANALYSIS = 'financial_analysis',
  RISK_ASSESSMENT = 'risk_assessment',
  PERFORMANCE_CALCULATION = 'performance_calculation',
  TREND_ANALYSIS = 'trend_analysis',
  
  // Transaction capabilities
  ORDER_EXECUTION = 'order_execution',
  ORDER_VALIDATION = 'order_validation',
  PORTFOLIO_REBALANCING = 'portfolio_rebalancing',
  
  // Alert capabilities
  THRESHOLD_MONITORING = 'threshold_monitoring',
  NOTIFICATION_SENDING = 'notification_sending',
  ALERT_MANAGEMENT = 'alert_management',
  
  // Coordination capabilities
  WORKFLOW_ROUTING = 'workflow_routing',
  AGENT_COORDINATION = 'agent_coordination',
  STATE_MANAGEMENT = 'state_management',
}

// Request types that agents can handle
export enum RequestType {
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

// Agent priorities for execution ordering
export enum AgentPriority {
  CRITICAL = 1,
  HIGH = 2,
  NORMAL = 3,
  LOW = 4,
  BACKGROUND = 5,
}

// Agent status during execution
export enum AgentStatus {
  IDLE = 'idle',
  INITIALIZING = 'initializing',
  EXECUTING = 'executing',
  WAITING = 'waiting',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

// Validation schemas for agent inputs and outputs
export const AgentInputSchema = z.object({
  requestId: z.string(),
  requestType: z.nativeEnum(RequestType),
  userQuery: z.string(),
  userId: z.string().optional(),
  context: z.record(z.any()).optional(),
  preferences: z.record(z.any()).optional(),
});

export const AgentOutputSchema = z.object({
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

export type AgentInput = z.infer<typeof AgentInputSchema>;
export type AgentOutput = z.infer<typeof AgentOutputSchema>;

// Financial data types for agents
export interface FinancialMetrics {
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

export interface RiskMetrics {
  valueAtRisk: number; // VaR
  expectedShortfall: number; // ES/CVaR
  maxDrawdown: number;
  volatility: number;
  beta: number;
  correlation: Record<string, number>;
  concentrationRisk: number;
}

export interface PerformanceMetrics extends FinancialMetrics {
  benchmarkReturn?: number;
  benchmarkReturnPercentage?: number;
  activeReturn?: number;
  trackingError?: number;
  informationRatio?: number;
  calmarRatio?: number;
  sortinoRatio?: number;
}

// Trading-related types
export interface TradeOrder {
  symbol: string;
  action: 'buy' | 'sell';
  quantity: number;
  orderType: 'market' | 'limit' | 'stop' | 'stop_limit';
  price?: number;
  stopPrice?: number;
  timeInForce: 'day' | 'gtc' | 'ioc' | 'fok';
  metadata?: Record<string, any>;
}

export interface TradeValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  estimatedCost: number;
  estimatedFees: number;
  marginImpact?: number;
  riskImpact?: number;
}

// Alert-related types
export interface AlertCondition {
  type: 'price' | 'percentage' | 'volume' | 'volatility' | 'news';
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'contains';
  value: number | string;
  threshold?: number;
}

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  symbol?: string;
  portfolioId?: string;
  conditions: AlertCondition[];
  isActive: boolean;
  priority: 'low' | 'medium' | 'high' | 'critical';
  notificationChannels: ('email' | 'sms' | 'push' | 'webhook')[];
}

// Research-related types
export interface MarketTrend {
  symbol: string;
  direction: 'up' | 'down' | 'sideways';
  strength: number; // 0-1
  timeframe: '1d' | '1w' | '1m' | '3m' | '6m' | '1y';
  confidence: number; // 0-1
  indicators: Record<string, number>;
}

export interface NewsImpact {
  symbol: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  impact: 'low' | 'medium' | 'high';
  confidence: number; // 0-1
  summary: string;
  source: string;
  publishedAt: Date;
}

// Error types for better error handling
export class AgentError extends Error {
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

export class AgentTimeoutError extends AgentError {
  constructor(agent: string, timeout: number) {
    super(`Agent ${agent} timed out after ${timeout}ms`, 'TIMEOUT', agent);
    this.name = 'AgentTimeoutError';
  }
}

export class AgentValidationError extends AgentError {
  constructor(agent: string, field: string, value: any) {
    super(`Validation failed for field '${field}' with value '${value}'`, 'VALIDATION', agent);
    this.name = 'AgentValidationError';
  }
}

// Utility type for agent state updates
export type AgentStateUpdate = Partial<AgentState>;

// Type guard functions
export const isAgentError = (error: any): error is AgentError => {
  return error instanceof AgentError;
};

export const isValidAgentInput = (input: any): input is AgentInput => {
  try {
    AgentInputSchema.parse(input);
    return true;
  } catch {
    return false;
  }
};

export const isValidAgentOutput = (output: any): output is AgentOutput => {
  try {
    AgentOutputSchema.parse(output);
    return true;
  } catch {
    return false;
  }
};