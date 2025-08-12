import { z } from 'zod';

// CLI Configuration
export const CLIConfigSchema = z.object({
  verbose: z.boolean().default(false),
  quiet: z.boolean().default(false),
  streaming: z.boolean().default(true),
  mockData: z.boolean().default(true),
  userId: z.string().optional(),
  portfolioId: z.string().optional(),
});

export type CLIConfig = z.infer<typeof CLIConfigSchema>;

// Command response types
export interface CommandResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

// Streaming event types
export interface StreamingEvent {
  type: 'agent_start' | 'agent_thinking' | 'agent_action' | 'agent_complete' | 'error';
  agentName: string;
  message: string;
  data?: any;
  timestamp: Date;
}

// Financial command options
export interface PortfolioOptions {
  format?: 'table' | 'json' | 'summary';
  sortBy?: 'value' | 'change' | 'symbol';
  includeMetrics?: boolean;
}

export interface TradingOptions {
  dryRun?: boolean;
  force?: boolean;
  orderType?: 'market' | 'limit' | 'stop';
  limitPrice?: number;
  stopPrice?: number;
}

export interface AnalysisOptions {
  timeframe?: '1d' | '1w' | '1m' | '3m' | '1y';
  metrics?: string[];
  compareWith?: string[];
  includeNews?: boolean;
}

export interface ResearchOptions {
  sources?: string[];
  depth?: 'quick' | 'detailed' | 'comprehensive';
  includeAnalysis?: boolean;
  includeNews?: boolean;
}

// Display formatting options
export interface DisplayOptions {
  colors: boolean;
  compact: boolean;
  maxWidth: number;
}