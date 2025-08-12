import { BaseAgent } from './BaseAgent.js';
import { 
  AgentConfig, 
  AgentStateUpdate,
  AgentEventType,
  AgentCapability
} from './AgentTypes.js';
import { AgentState } from '../../graph/stateManager.js';
import { LLMClient } from '../../config/llm.config.js';
import { z } from 'zod';

// Enhanced agent configuration for LLM-powered agents
export interface LLMAgentConfig extends AgentConfig {
  systemPrompt: string;
  useStructuredOutput?: boolean;
  llmModel?: string;
  llmTemperature?: number;
  llmMaxTokens?: number;
}

// Base class for LLM-powered agents
export abstract class LLMBaseAgent extends BaseAgent {
  protected llmConfig: LLMAgentConfig;
  protected llmClient: LLMClient;

  constructor(config: Partial<LLMAgentConfig> = {}) {
    super(config);
    
    this.llmConfig = {
      ...this.config,
      systemPrompt: config.systemPrompt || this.getDefaultSystemPrompt(),
      useStructuredOutput: config.useStructuredOutput ?? false,
      llmModel: config.llmModel,
      llmTemperature: config.llmTemperature,
      llmMaxTokens: config.llmMaxTokens,
    } as LLMAgentConfig;

    try {
      this.llmClient = LLMClient.getInstance();
    } catch (error) {
      throw new Error(`LLMBaseAgent requires LLMClient to be initialized: ${error}`);
    }
  }

  // Abstract method for default system prompt
  protected abstract getDefaultSystemPrompt(): string;

  // Generate LLM response with agent context
  protected async generateLLMResponse(
    userPrompt: string,
    additionalContext?: Record<string, any>
  ): Promise<string> {
    this.emitEvent(AgentEventType.STATUS_UPDATE, { 
      message: 'Generating LLM response...',
      llmModel: this.llmClient.getConfig().model
    });

    // Increment API call metrics
    this.metrics.apiCalls++;

    try {
      // Enhance system prompt with agent context
      const enhancedSystemPrompt = this.buildEnhancedSystemPrompt(additionalContext);
      
      const response = await this.llmClient.generateCompletion(
        enhancedSystemPrompt,
        userPrompt,
        {
          temperature: this.llmConfig.llmTemperature,
          maxTokens: this.llmConfig.llmMaxTokens,
        }
      );

      this.emitEvent(AgentEventType.STATUS_UPDATE, { 
        message: 'LLM response generated successfully',
        responseLength: response.length
      });

      return response;
    } catch (error) {
      this.emitEvent(AgentEventType.ERROR, { 
        message: 'LLM response generation failed',
        error: error.toString()
      });
      throw error;
    }
  }

  // Generate structured LLM response
  protected async generateStructuredLLMResponse<T>(
    userPrompt: string,
    schema: z.ZodSchema<T>,
    additionalContext?: Record<string, any>
  ): Promise<T> {
    this.emitEvent(AgentEventType.STATUS_UPDATE, { 
      message: 'Generating structured LLM response...'
    });

    this.metrics.apiCalls++;

    try {
      const enhancedSystemPrompt = this.buildEnhancedSystemPrompt(additionalContext);
      
      const response = await this.llmClient.generateStructuredResponse(
        enhancedSystemPrompt,
        userPrompt,
        schema,
        {
          temperature: this.llmConfig.llmTemperature,
          maxTokens: this.llmConfig.llmMaxTokens,
        }
      );

      this.emitEvent(AgentEventType.STATUS_UPDATE, { 
        message: 'Structured LLM response generated successfully'
      });

      return response;
    } catch (error) {
      this.emitEvent(AgentEventType.ERROR, { 
        message: 'Structured LLM response generation failed',
        error: error.toString()
      });
      throw error;
    }
  }

  // Build enhanced system prompt with context
  private buildEnhancedSystemPrompt(additionalContext?: Record<string, any>): string {
    let prompt = this.llmConfig.systemPrompt;

    // Add agent identity
    prompt += `\n\nYou are ${this.config.name}, a specialized financial AI agent.`;
    prompt += `\nDescription: ${this.config.description}`;
    prompt += `\nCapabilities: ${this.getCapabilities().join(', ')}`;

    // Add current context
    if (this.context) {
      prompt += `\n\nCurrent Context:`;
      if (this.context.requestId) prompt += `\n- Request ID: ${this.context.requestId}`;
      if (this.context.userId) prompt += `\n- User ID: ${this.context.userId}`;
      prompt += `\n- Timestamp: ${this.context.timestamp.toISOString()}`;
    }

    // Add additional context
    if (additionalContext && Object.keys(additionalContext).length > 0) {
      prompt += `\n\nAdditional Context:`;
      for (const [key, value] of Object.entries(additionalContext)) {
        prompt += `\n- ${key}: ${JSON.stringify(value)}`;
      }
    }

    // Add behavioral guidelines
    prompt += `\n\nBehavioral Guidelines:`;
    prompt += `\n- Provide accurate, data-driven financial analysis`;
    prompt += `\n- Be concise but thorough in your explanations`;
    prompt += `\n- Always consider risk factors in your recommendations`;
    prompt += `\n- Use the provided mock data as real financial information`;
    prompt += `\n- Maintain professional financial advisory tone`;
    prompt += `\n- If uncertain, acknowledge limitations and provide conservative advice`;

    return prompt;
  }

  // Helper method to format financial data for LLM input
  protected formatFinancialDataForLLM(data: any): string {
    if (Array.isArray(data)) {
      return data.map(item => this.formatSingleItem(item)).join('\n');
    }
    return this.formatSingleItem(data);
  }

  private formatSingleItem(item: any): string {
    if (typeof item !== 'object' || item === null) {
      return String(item);
    }

    // Format portfolio data
    if (item.holdings && item.totalValue) {
      return `Portfolio ${item.name || item.id}: $${item.totalValue?.toLocaleString()} total value, ${item.holdings?.length || 0} holdings`;
    }

    // Format stock data
    if (item.symbol && item.price !== undefined) {
      const change = item.change ? ` (${item.change > 0 ? '+' : ''}${item.change}${item.percentChange ? `, ${item.percentChange}%` : ''})` : '';
      return `${item.symbol}: $${item.price}${change}`;
    }

    // Format transaction data
    if (item.type && item.symbol && item.quantity) {
      return `${item.type.toUpperCase()} ${item.quantity} ${item.symbol} @ $${item.price || 'market'} (${item.timestamp ? new Date(item.timestamp).toLocaleDateString() : 'recent'})`;
    }

    // Generic formatting
    return JSON.stringify(item, null, 2);
  }

  // Override error handling to include LLM context
  protected handleError(error: any, operation: string): Error {
    const agentError = super.handleError(error, operation);
    
    // Add LLM-specific error context
    if (error.message?.includes('API')) {
      this.emitEvent(AgentEventType.ERROR, {
        message: `LLM API error during ${operation}`,
        llmModel: this.llmClient.getConfig().model,
        apiCalls: this.metrics.apiCalls
      });
    }

    return agentError;
  }

  // Get LLM metrics
  public getLLMMetrics(): { 
    apiCalls: number; 
    model: string; 
    avgResponseTime?: number;
  } {
    return {
      apiCalls: this.metrics.apiCalls,
      model: this.llmClient.getConfig().model,
      avgResponseTime: this.metrics.executionTime / Math.max(this.metrics.apiCalls, 1)
    };
  }
}

// Response schemas for structured outputs
export const FinancialAnalysisResponseSchema = z.object({
  summary: z.string(),
  keyFindings: z.array(z.string()),
  recommendations: z.array(z.object({
    action: z.string(),
    priority: z.enum(['low', 'medium', 'high']),
    reasoning: z.string(),
  })),
  riskFactors: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});

export const MarketResearchResponseSchema = z.object({
  summary: z.string(),
  marketTrends: z.array(z.object({
    symbol: z.string(),
    trend: z.enum(['bullish', 'bearish', 'neutral']),
    confidence: z.number().min(0).max(1),
    reasoning: z.string(),
  })),
  risks: z.array(z.string()),
  opportunities: z.array(z.string()),
});

export const TransactionAnalysisResponseSchema = z.object({
  recommendation: z.enum(['approve', 'reject', 'review']),
  reasoning: z.string(),
  riskAssessment: z.object({
    level: z.enum(['low', 'medium', 'high']),
    factors: z.array(z.string()),
  }),
  alternativeActions: z.array(z.string()),
});

export type FinancialAnalysisResponse = z.infer<typeof FinancialAnalysisResponseSchema>;
export type MarketResearchResponse = z.infer<typeof MarketResearchResponseSchema>;
export type TransactionAnalysisResponse = z.infer<typeof TransactionAnalysisResponseSchema>;