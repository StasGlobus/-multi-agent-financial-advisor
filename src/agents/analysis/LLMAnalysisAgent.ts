import { LLMBaseAgent, FinancialAnalysisResponseSchema, FinancialAnalysisResponse } from '../base/LLMBaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  AgentStateUpdate 
} from '../base/AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { MockData, Portfolio, MarketData } from '../../mock/index.js';

export class LLMAnalysisAgent extends LLMBaseAgent {
  constructor() {
    super({
      name: 'LLMAnalysisAgent',
      version: '2.0.0',
      description: 'AI-powered portfolio analysis agent using LLM reasoning',
      capabilities: [
        AgentCapability.FINANCIAL_ANALYSIS,
        AgentCapability.RISK_ASSESSMENT,
        AgentCapability.PERFORMANCE_CALCULATION,
        AgentCapability.PORTFOLIO_DATA_ACCESS,
      ],
      timeout: 60000, // 60 seconds for LLM calls
      retryAttempts: 2,
      enableLogging: true,
      useStructuredOutput: true,
      llmTemperature: 0.3, // Lower temperature for more consistent financial analysis
      llmMaxTokens: 1500,
    });
  }

  protected getDefaultSystemPrompt(): string {
    return `You are an expert financial portfolio analyst with deep knowledge of:

- Portfolio theory and modern portfolio optimization
- Risk management and risk-adjusted return metrics
- Financial statement analysis and valuation methods
- Market trends and economic indicators
- Asset allocation and diversification strategies

Your role is to analyze portfolio data and provide actionable investment insights. You have access to real-time market data and portfolio holdings information.

When analyzing portfolios, consider:
1. Risk-adjusted returns (Sharpe ratio, alpha, beta)
2. Diversification across sectors and asset classes
3. Portfolio concentration and position sizing
4. Performance attribution and benchmark comparison
5. Current market conditions and outlook

Always provide specific, actionable recommendations with clear reasoning based on the data provided.`;
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.FINANCIAL_ANALYSIS,
      AgentCapability.RISK_ASSESSMENT,
      AgentCapability.PERFORMANCE_CALCULATION,
      AgentCapability.PORTFOLIO_DATA_ACCESS,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    return (state.portfolios && state.portfolios.length > 0) || 
           (state.marketData && state.marketData.length > 0);
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting AI-powered portfolio analysis', {
      requestId: state.requestId,
      portfolioCount: state.portfolios?.length || 0,
      marketDataCount: state.marketData?.length || 0,
    });

    try {
      // Phase 1: Gather and prepare data
      this.reportProgress(10, 'Gathering portfolio and market data...');
      const analysisData = await this.prepareAnalysisData(state);
      
      // Phase 2: Perform LLM-powered analysis
      this.reportProgress(30, 'Performing AI analysis of portfolio performance...');
      const llmAnalysis = await this.performLLMAnalysis(analysisData, state.userQuery);
      
      // Phase 3: Generate detailed insights
      this.reportProgress(60, 'Generating detailed investment insights...');
      const detailedInsights = await this.generateDetailedInsights(analysisData, llmAnalysis);
      
      // Phase 4: Create actionable recommendations
      this.reportProgress(90, 'Creating actionable investment recommendations...');
      const finalRecommendations = await this.createActionableRecommendations(analysisData, llmAnalysis, detailedInsights);

      this.reportProgress(100, 'AI portfolio analysis complete');

      // Combine all analysis results
      const analysisResults = {
        llmAnalysis,
        detailedInsights,
        finalRecommendations,
        metadata: {
          analysisTimestamp: new Date().toISOString(),
          portfoliosAnalyzed: analysisData.portfolios.length,
          marketDataPoints: analysisData.marketData.length,
          llmModel: this.llmClient.getConfig().model,
          confidence: llmAnalysis.confidence,
        }
      };

      this.emitEvent(AgentEventType.DATA_PROCESSED, {
        type: 'llm_portfolio_analysis',
        portfolioCount: analysisData.portfolios.length,
        recommendationCount: llmAnalysis.recommendations.length,
        confidence: llmAnalysis.confidence,
      });

      return StateManager.updateAnalysisResults(state, analysisResults);

    } catch (error) {
      const agentError = this.handleError(error, 'LLM Analysis execution failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  private async prepareAnalysisData(state: AgentState): Promise<{
    portfolios: Portfolio[],
    marketData: MarketData[],
    userContext: any
  }> {
    let portfolios = state.portfolios || [];
    let marketData = state.marketData || [];

    // Enhance with additional data if needed
    if (portfolios.length === 0 && state.userId) {
      portfolios = MockData.store.getUserPortfolios(state.userId);
    }

    if (marketData.length === 0) {
      marketData = MockData.getPopularStockData();
    }

    return {
      portfolios,
      marketData,
      userContext: {
        requestType: state.requestType,
        userQuery: state.userQuery,
        userId: state.userId,
      }
    };
  }

  private async performLLMAnalysis(
    analysisData: { portfolios: Portfolio[], marketData: MarketData[] },
    userQuery: string
  ): Promise<FinancialAnalysisResponse> {
    const portfolioSummary = this.formatFinancialDataForLLM(analysisData.portfolios);
    const marketDataSummary = this.formatFinancialDataForLLM(analysisData.marketData);

    const userPrompt = `Please analyze the following portfolio data and provide comprehensive investment insights:

USER REQUEST: "${userQuery}"

PORTFOLIO DATA:
${portfolioSummary}

CURRENT MARKET DATA:
${marketDataSummary}

Please provide:
1. A comprehensive analysis summary
2. Key findings about portfolio performance and composition
3. Specific, actionable recommendations with priority levels
4. Risk factors to monitor
5. Your confidence level in this analysis (0-1 scale)

Focus on practical, actionable insights that would help optimize the portfolio's risk-adjusted returns.`;

    return await this.generateStructuredLLMResponse(
      userPrompt,
      FinancialAnalysisResponseSchema,
      {
        portfolioCount: analysisData.portfolios.length,
        marketDataCount: analysisData.marketData.length,
        analysisType: 'comprehensive_portfolio_analysis'
      }
    );
  }

  private async generateDetailedInsights(
    analysisData: { portfolios: Portfolio[], marketData: MarketData[] },
    llmAnalysis: FinancialAnalysisResponse
  ): Promise<{
    sectorAnalysis: string,
    riskMetrics: string,
    performanceAttribution: string,
    marketContext: string
  }> {
    // Generate sector analysis
    const sectorPrompt = `Based on the portfolio data and your initial analysis, provide detailed sector analysis:

PORTFOLIO DATA: ${this.formatFinancialDataForLLM(analysisData.portfolios)}
INITIAL ANALYSIS: ${llmAnalysis.summary}

Focus on:
- Sector concentration and diversification
- Sector performance relative to benchmarks
- Recommended sector allocation adjustments
- Emerging sector opportunities or risks`;

    const sectorAnalysis = await this.generateLLMResponse(sectorPrompt);

    // Generate risk metrics analysis
    const riskPrompt = `Provide detailed risk analysis for the portfolio:

PORTFOLIO DATA: ${this.formatFinancialDataForLLM(analysisData.portfolios)}
KEY FINDINGS: ${llmAnalysis.keyFindings.join('; ')}

Analyze:
- Portfolio volatility and correlation risks
- Concentration risk and position sizing
- Systematic vs. idiosyncratic risk exposure
- Tail risk considerations
- Recommended risk management strategies`;

    const riskMetrics = await this.generateLLMResponse(riskPrompt);

    // Generate performance attribution
    const performancePrompt = `Analyze portfolio performance attribution:

PORTFOLIO DATA: ${this.formatFinancialDataForLLM(analysisData.portfolios)}
MARKET DATA: ${this.formatFinancialDataForLLM(analysisData.marketData)}

Evaluate:
- Asset allocation vs. security selection contribution
- Individual holding performance impact
- Benchmark comparison and active return sources
- Performance consistency and drawdown analysis`;

    const performanceAttribution = await this.generateLLMResponse(performancePrompt);

    // Generate market context
    const marketPrompt = `Provide current market context and outlook:

MARKET DATA: ${this.formatFinancialDataForLLM(analysisData.marketData)}

Address:
- Current market environment and trends
- Macro-economic factors affecting portfolio
- Sector rotation opportunities
- Market timing considerations for recommendations`;

    const marketContext = await this.generateLLMResponse(marketPrompt);

    return {
      sectorAnalysis,
      riskMetrics,
      performanceAttribution,
      marketContext
    };
  }

  private async createActionableRecommendations(
    analysisData: { portfolios: Portfolio[], marketData: MarketData[] },
    llmAnalysis: FinancialAnalysisResponse,
    detailedInsights: any
  ): Promise<{
    immediateActions: string[],
    mediumTermStrategy: string[],
    longTermPlanning: string[],
    riskManagement: string[]
  }> {
    const recommendationPrompt = `Based on the comprehensive analysis, create specific actionable recommendations:

ANALYSIS SUMMARY: ${llmAnalysis.summary}
KEY RECOMMENDATIONS: ${llmAnalysis.recommendations.map(r => `${r.action} (${r.priority}): ${r.reasoning}`).join('; ')}
RISK FACTORS: ${llmAnalysis.riskFactors.join('; ')}

DETAILED INSIGHTS:
Sector Analysis: ${detailedInsights.sectorAnalysis}
Risk Analysis: ${detailedInsights.riskMetrics}

Create specific, executable action items categorized by timeframe:

1. IMMEDIATE ACTIONS (next 1-2 weeks):
2. MEDIUM-TERM STRATEGY (1-6 months):
3. LONG-TERM PLANNING (6+ months):
4. RISK MANAGEMENT (ongoing):

Each recommendation should include specific target amounts, percentages, or thresholds where applicable.`;

    const response = await this.generateLLMResponse(recommendationPrompt);

    // Parse the response into categories
    const sections = response.split(/\d+\.\s*(IMMEDIATE ACTIONS|MEDIUM-TERM STRATEGY|LONG-TERM PLANNING|RISK MANAGEMENT)/i);
    
    return {
      immediateActions: this.extractBulletPoints(sections[2] || ''),
      mediumTermStrategy: this.extractBulletPoints(sections[4] || ''),
      longTermPlanning: this.extractBulletPoints(sections[6] || ''),
      riskManagement: this.extractBulletPoints(sections[8] || '')
    };
  }

  private extractBulletPoints(text: string): string[] {
    return text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && (line.startsWith('-') || line.startsWith('•') || line.match(/^\d+\./)))
      .map(line => line.replace(/^[-•]\s*/, '').replace(/^\d+\.\s*/, ''))
      .filter(line => line.length > 10); // Filter out very short lines
  }

  // Override to add LLM-specific progress reporting
  protected reportProgress(percentage: number, message: string): void {
    super.reportProgress(percentage, `[AI Analysis] ${message}`);
  }
}