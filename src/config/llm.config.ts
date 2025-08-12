import { z } from 'zod';
import OpenAI from 'openai';

// LLM Configuration Schema
export const LLMConfigSchema = z.object({
  provider: z.enum(['openai']).default('openai'),
  model: z.string().default('gpt-4o-mini'), // Cost-efficient model for agents
  apiKey: z.string(),
  maxTokens: z.number().default(1000),
  temperature: z.number().min(0).max(2).default(0.7),
  timeout: z.number().default(30000), // 30 seconds
});

export type LLMConfig = z.infer<typeof LLMConfigSchema>;

// LLM Client Manager
export class LLMClient {
  private static instance: LLMClient;
  private openai: OpenAI;
  private config: LLMConfig;

  private constructor(config: LLMConfig) {
    this.config = LLMConfigSchema.parse(config);
    this.openai = new OpenAI({
      apiKey: this.config.apiKey,
      timeout: this.config.timeout,
    });
  }

  public static initialize(config: LLMConfig): LLMClient {
    if (!LLMClient.instance) {
      LLMClient.instance = new LLMClient(config);
    }
    return LLMClient.instance;
  }

  public static getInstance(): LLMClient {
    if (!LLMClient.instance) {
      throw new Error('LLMClient not initialized. Call initialize() first.');
    }
    return LLMClient.instance;
  }

  // Generate completion with system prompt and user message
  public async generateCompletion(
    systemPrompt: string,
    userMessage: string,
    options?: {
      temperature?: number;
      maxTokens?: number;
      responseFormat?: 'text' | 'json';
    }
  ): Promise<string> {
    try {
      const completion = await this.openai.chat.completions.create({
        model: this.config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        temperature: options?.temperature ?? this.config.temperature,
        max_tokens: options?.maxTokens ?? this.config.maxTokens,
        response_format: options?.responseFormat === 'json' 
          ? { type: 'json_object' }
          : undefined,
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response content from LLM');
      }

      return content;
    } catch (error) {
      console.error('LLM API Error:', error);
      throw new Error(`LLM generation failed: ${error}`);
    }
  }

  // Generate structured JSON response
  public async generateStructuredResponse<T>(
    systemPrompt: string,
    userMessage: string,
    schema: z.ZodSchema<T>,
    options?: {
      temperature?: number;
      maxTokens?: number;
    }
  ): Promise<T> {
    const response = await this.generateCompletion(
      systemPrompt + '\n\nYou must respond with valid JSON only.',
      userMessage,
      { ...options, responseFormat: 'json' }
    );

    try {
      const parsed = JSON.parse(response);
      return schema.parse(parsed);
    } catch (error) {
      throw new Error(`Failed to parse structured response: ${error}`);
    }
  }

  // Get configuration
  public getConfig(): LLMConfig {
    return { ...this.config };
  }

  // Health check
  public async healthCheck(): Promise<boolean> {
    try {
      await this.generateCompletion(
        'You are a test system.',
        'Respond with "OK" if you can process this message.',
        { maxTokens: 10, temperature: 0 }
      );
      return true;
    } catch (error) {
      console.error('LLM Health Check Failed:', error);
      return false;
    }
  }
}

// Helper function to get API key from environment or prompt
export function getApiKeyFromEnv(): string | undefined {
  return process.env.OPENAI_API_KEY || process.env.OPENAI_KEY;
}

// Validate API key format
export function validateApiKey(apiKey: string): boolean {
  return apiKey.startsWith('sk-') && apiKey.length > 20;
}