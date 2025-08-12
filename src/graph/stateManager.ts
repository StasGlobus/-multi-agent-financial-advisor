import { z } from 'zod';
import { User, Portfolio, MarketData, Transaction, Alert } from '../mock/index.js';

// Shared state schema for the multi-agent workflow
export const AgentStateSchema = z.object({
  // Core entities
  userId: z.string().optional(),
  user: z.custom<User>().optional(),
  portfolios: z.array(z.custom<Portfolio>()).default([]),
  marketData: z.array(z.custom<MarketData>()).default([]),
  transactions: z.array(z.custom<Transaction>()).default([]),
  alerts: z.array(z.custom<Alert>()).default([]),
  
  // Request context
  requestId: z.string(),
  requestType: z.enum(['portfolio_analysis', 'market_research', 'execute_trade', 'monitor_alerts', 'general_inquiry']),
  userQuery: z.string(),
  
  // Agent workflow state
  currentAgent: z.string().optional(),
  agentHistory: z.array(z.string()).default([]),
  nextAgents: z.array(z.string()).default([]),
  
  // Processing results
  researchResults: z.record(z.any()).default({}),
  analysisResults: z.record(z.any()).default({}),
  transactionResults: z.record(z.any()).default({}),
  alertResults: z.record(z.any()).default({}),
  
  // Workflow control
  isComplete: z.boolean().default(false),
  requiresHumanApproval: z.boolean().default(false),
  errors: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  
  // Event streaming
  events: z.array(z.object({
    type: z.string(),
    agent: z.string(),
    timestamp: z.date(),
    data: z.any(),
  })).default([]),
  
  // Final response
  response: z.string().optional(),
  responseData: z.record(z.any()).default({}),
});

export type AgentState = z.infer<typeof AgentStateSchema>;

// State management utility class
export class StateManager {
  static createInitialState(requestId: string, requestType: AgentState['requestType'], userQuery: string, userId?: string): AgentState {
    return AgentStateSchema.parse({
      requestId,
      requestType,
      userQuery,
      userId,
      user: undefined,
      portfolios: [],
      marketData: [],
      transactions: [],
      alerts: [],
      currentAgent: undefined,
      agentHistory: [],
      nextAgents: [],
      researchResults: {},
      analysisResults: {},
      transactionResults: {},
      alertResults: {},
      isComplete: false,
      requiresHumanApproval: false,
      errors: [],
      warnings: [],
      events: [],
      response: undefined,
      responseData: {},
    });
  }

  static addEvent(state: AgentState, type: string, agent: string, data: any): AgentState {
    const event = {
      type,
      agent,
      timestamp: new Date(),
      data,
    };
    
    return {
      ...state,
      events: [...state.events, event],
    };
  }

  static updateAgent(state: AgentState, newAgent: string): AgentState {
    const agentHistory = state.currentAgent 
      ? [...state.agentHistory, state.currentAgent]
      : state.agentHistory;

    return {
      ...state,
      currentAgent: newAgent,
      agentHistory,
    };
  }

  static addError(state: AgentState, error: string): AgentState {
    return {
      ...state,
      errors: [...state.errors, error],
    };
  }

  static addWarning(state: AgentState, warning: string): AgentState {
    return {
      ...state,
      warnings: [...state.warnings, warning],
    };
  }

  static setComplete(state: AgentState, response: string, responseData: Record<string, any> = {}): AgentState {
    return {
      ...state,
      isComplete: true,
      response,
      responseData,
    };
  }

  static requireHumanApproval(state: AgentState, reason: string): AgentState {
    return {
      ...state,
      requiresHumanApproval: true,
      warnings: [...state.warnings, `Human approval required: ${reason}`],
    };
  }

  static updateResearchResults(state: AgentState, results: Record<string, any>): AgentState {
    return {
      ...state,
      researchResults: { ...state.researchResults, ...results },
    };
  }

  static updateAnalysisResults(state: AgentState, results: Record<string, any>): AgentState {
    return {
      ...state,
      analysisResults: { ...state.analysisResults, ...results },
    };
  }

  static updateTransactionResults(state: AgentState, results: Record<string, any>): AgentState {
    return {
      ...state,
      transactionResults: { ...state.transactionResults, ...results },
    };
  }

  static updateAlertResults(state: AgentState, results: Record<string, any>): AgentState {
    return {
      ...state,
      alertResults: { ...state.alertResults, ...results },
    };
  }

  static setUserData(state: AgentState, user: User, portfolios: Portfolio[]): AgentState {
    return {
      ...state,
      user,
      portfolios,
    };
  }

  static addMarketData(state: AgentState, marketData: MarketData[]): AgentState {
    return {
      ...state,
      marketData: [...state.marketData, ...marketData],
    };
  }

  static addTransactions(state: AgentState, transactions: Transaction[]): AgentState {
    return {
      ...state,
      transactions: [...state.transactions, ...transactions],
    };
  }

  static addAlerts(state: AgentState, alerts: Alert[]): AgentState {
    return {
      ...state,
      alerts: [...state.alerts, ...alerts],
    };
  }

  // Validation helper
  static validate(state: any): AgentState {
    return AgentStateSchema.parse(state);
  }

  // Get state summary for debugging
  static getSummary(state: AgentState): Record<string, any> {
    return {
      requestId: state.requestId,
      requestType: state.requestType,
      currentAgent: state.currentAgent,
      agentHistory: state.agentHistory,
      isComplete: state.isComplete,
      requiresHumanApproval: state.requiresHumanApproval,
      errorCount: state.errors.length,
      warningCount: state.warnings.length,
      eventCount: state.events.length,
      hasUser: !!state.user,
      portfolioCount: state.portfolios.length,
      marketDataCount: state.marketData.length,
      transactionCount: state.transactions.length,
      alertCount: state.alerts.length,
    };
  }
}

// Type guards for state validation
export const isValidAgentState = (state: any): state is AgentState => {
  try {
    AgentStateSchema.parse(state);
    return true;
  } catch {
    return false;
  }
};

// Constants for agent names
export const AGENT_NAMES = {
  ORCHESTRATOR: 'orchestrator',
  RESEARCH: 'research',
  ANALYSIS: 'analysis',
  TRANSACTION: 'transaction',
  ALERT: 'alert',
} as const;

export type AgentName = typeof AGENT_NAMES[keyof typeof AGENT_NAMES];