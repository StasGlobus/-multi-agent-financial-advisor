import { LLMBaseAgent, MarketResearchResponseSchema, MarketResearchResponse } from '../base/LLMBaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  AgentStateUpdate 
} from '../base/AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { MockData, MarketData } from '../../mock/index.js';

export class LLMResearchAgent extends LLMBaseAgent {
  constructor() {
    super({
      name: 'LLMResearchAgent',
      version: '2.0.0',
      description: 'AI-powered market research agent with intelligent analysis capabilities',
      capabilities: [
        AgentCapability.MARKET_DATA_ACCESS,
        AgentCapability.TREND_ANALYSIS,
        AgentCapability.NEWS_ANALYSIS,
        AgentCapability.EXTERNAL_API_ACCESS,
      ],
      timeout: 45000, // 45 seconds for research
      retryAttempts: 2,
      enableLogging: true,
      useStructuredOutput: true,
      llmTemperature: 0.4, // Balanced for creative yet reliable research
      llmMaxTokens: 1200,
    });
  }

  protected getDefaultSystemPrompt(): string {
    return `You are an expert financial market researcher and analyst with expertise in:

- Technical analysis and chart pattern recognition
- Fundamental analysis and company valuation
- Macroeconomic trends and market cycles
- Sector analysis and industry dynamics
- News sentiment analysis and market psychology
- Risk assessment and opportunity identification

Your role is to research market conditions, analyze trends, and identify investment opportunities and risks. You work with real market data to provide actionable insights for investment decision-making.

When conducting research, focus on:
1. Current market trends and momentum indicators
2. Fundamental drivers and economic factors
3. Technical signals and chart patterns
4. Sector rotation and relative strength
5. Risk factors and potential catalysts
6. News sentiment and market psychology

Provide clear, data-driven insights with specific reasoning and confidence levels.`;
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.MARKET_DATA_ACCESS,
      AgentCapability.TREND_ANALYSIS,
      AgentCapability.NEWS_ANALYSIS,
      AgentCapability.EXTERNAL_API_ACCESS,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    // Research agent can work with minimal input, will fetch market data as needed
    return true;
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting AI-powered market research', {
      requestId: state.requestId,
      userQuery: state.userQuery,
      requestType: state.requestType,
    });

    try {
      // Phase 1: Gather research targets
      this.reportProgress(10, 'Identifying research targets...');
      const researchTargets = await this.identifyResearchTargets(state);
      
      // Phase 2: Collect market data
      this.reportProgress(30, 'Collecting market data and indicators...');
      const marketData = await this.collectMarketData(researchTargets);
      
      // Phase 3: Perform LLM-powered market analysis
      this.reportProgress(50, 'Performing AI market analysis...');
      const marketAnalysis = await this.performMarketAnalysis(marketData, state.userQuery, researchTargets);
      
      // Phase 4: Generate technical insights
      this.reportProgress(70, 'Analyzing technical indicators...');
      const technicalAnalysis = await this.generateTechnicalAnalysis(marketData, marketAnalysis);
      
      // Phase 5: Assess market sentiment and risks
      this.reportProgress(90, 'Assessing market sentiment and risk factors...');
      const sentimentAnalysis = await this.analyzeSentimentAndRisks(marketData, marketAnalysis);

      this.reportProgress(100, 'AI market research complete');

      // Combine all research results
      const researchResults = {
        marketAnalysis,
        technicalAnalysis,
        sentimentAnalysis,
        researchTargets,
        marketData,
        metadata: {
          researchTimestamp: new Date().toISOString(),
          symbolsAnalyzed: researchTargets.symbols.length,
          llmModel: this.llmClient.getConfig().model,
          confidence: marketAnalysis.marketTrends.reduce((avg, trend) => avg + trend.confidence, 0) / marketAnalysis.marketTrends.length,
        }
      };

      this.emitEvent(AgentEventType.DATA_PROCESSED, {
        type: 'llm_market_research',
        symbolCount: researchTargets.symbols.length,
        trendsIdentified: marketAnalysis.marketTrends.length,
        avgConfidence: researchResults.metadata.confidence,
      });

      return StateManager.updateResearchResults(state, researchResults);

    } catch (error) {
      const agentError = this.handleError(error, 'LLM Research execution failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  private async identifyResearchTargets(state: AgentState): Promise<{
    symbols: string[],
    focusAreas: string[],
    timeframe: string,
    researchType: string
  }> {
    const targetPrompt = `Based on the user's request, identify the specific research targets and focus areas:

USER REQUEST: "${state.userQuery}"
REQUEST TYPE: ${state.requestType}

Extract and determine:
1. Specific stock symbols to research (if mentioned)
2. Focus areas (technical analysis, fundamental analysis, sector trends, etc.)
3. Time horizon for the research (short-term, medium-term, long-term)
4. Type of research needed (individual stocks, sector analysis, market overview, etc.)

If no specific symbols are mentioned, suggest 3-5 relevant symbols based on the context.`;

    const response = await this.generateLLMResponse(targetPrompt);
    
    // Parse the response and extract symbols using regex
    const symbolMatches = response.match(/\b[A-Z]{1,5}\b/g) || [];
    const symbols = [...new Set(symbolMatches)].filter(s => 
      s.length >= 2 && s.length <= 5 && !['USD', 'API', 'THE', 'AND', 'FOR'].includes(s)
    ).slice(0, 5);

    // If no symbols found, use default popular stocks
    if (symbols.length === 0) {
      symbols.push(...['AAPL', 'MSFT', 'GOOGL']);
    }

    return {
      symbols,
      focusAreas: this.extractFocusAreas(response),
      timeframe: this.extractTimeframe(response),
      researchType: state.requestType || 'market_research'
    };
  }

  private async collectMarketData(targets: { symbols: string[] }): Promise<MarketData[]> {
    const marketData: MarketData[] = [];
    
    for (const symbol of targets.symbols) {
      const data = MockData.store.getStockQuote(symbol);
      if (data) {
        marketData.push(data);
      }
    }

    // If specific symbols not found, get popular stock data
    if (marketData.length === 0) {
      marketData.push(...MockData.getPopularStockData().slice(0, 5));
    }

    return marketData;
  }

  private async performMarketAnalysis(
    marketData: MarketData[],
    userQuery: string,
    targets: any
  ): Promise<MarketResearchResponse> {
    const marketDataSummary = this.formatFinancialDataForLLM(marketData);

    const analysisPrompt = `Conduct comprehensive market research and analysis:

USER REQUEST: "${userQuery}"
RESEARCH FOCUS: ${targets.focusAreas.join(', ')}
TIME HORIZON: ${targets.timeframe}

MARKET DATA:
${marketDataSummary}

Provide detailed market analysis including:
1. Overall market summary and key insights
2. Individual stock/symbol trend analysis with confidence levels
3. Major risk factors affecting the market
4. Investment opportunities and catalysts

Focus on actionable insights that would inform investment decisions.`;

    return await this.generateStructuredLLMResponse(
      analysisPrompt,
      MarketResearchResponseSchema,
      {
        symbolCount: marketData.length,
        focusAreas: targets.focusAreas,
        timeframe: targets.timeframe
      }
    );
  }

  private async generateTechnicalAnalysis(
    marketData: MarketData[],
    marketAnalysis: MarketResearchResponse
  ): Promise<{
    technicalSummary: string,
    keyIndicators: string[],
    chartPatterns: string[],
    support_resistance: string[]
  }> {
    const technicalPrompt = `Provide detailed technical analysis for the securities:

MARKET DATA: ${this.formatFinancialDataForLLM(marketData)}
MARKET TRENDS: ${marketAnalysis.marketTrends.map(t => `${t.symbol}: ${t.trend} (${Math.round(t.confidence * 100)}% confidence) - ${t.reasoning}`).join('; ')}

Focus on:
1. Technical indicator analysis (RSI, MACD, Moving Averages, etc.)
2. Chart pattern identification
3. Support and resistance levels
4. Volume analysis and momentum indicators
5. Technical signals for entry/exit points

Provide specific levels and timeframes where possible.`;

    const response = await this.generateLLMResponse(technicalPrompt);
    
    return {
      technicalSummary: response,
      keyIndicators: this.extractBulletPoints(response, 'indicator'),
      chartPatterns: this.extractBulletPoints(response, 'pattern'),
      support_resistance: this.extractBulletPoints(response, 'level')
    };
  }

  private async analyzeSentimentAndRisks(
    marketData: MarketData[],
    marketAnalysis: MarketResearchResponse
  ): Promise<{
    sentimentSummary: string,
    newsImpact: string[],
    riskAssessment: string,
    catalysts: string[]
  }> {
    const sentimentPrompt = `Analyze market sentiment and risk factors:

MARKET DATA: ${this.formatFinancialDataForLLM(marketData)}
IDENTIFIED RISKS: ${marketAnalysis.risks.join('; ')}
OPPORTUNITIES: ${marketAnalysis.opportunities.join('; ')}

Evaluate:
1. Overall market sentiment and investor psychology
2. News flow impact and earnings expectations
3. Systematic and idiosyncratic risk factors
4. Potential catalysts (positive and negative)
5. Market positioning and contrarian indicators

Provide specific insights on sentiment drivers and risk mitigation strategies.`;

    const response = await this.generateLLMResponse(sentimentPrompt);
    
    return {
      sentimentSummary: response,
      newsImpact: this.extractBulletPoints(response, 'news|earning|announce'),
      riskAssessment: this.extractRiskSection(response),
      catalysts: this.extractBulletPoints(response, 'catalyst|driver|event')
    };
  }

  private extractFocusAreas(text: string): string[] {
    const focusKeywords = [
      'technical analysis', 'fundamental analysis', 'sector analysis',
      'trend analysis', 'sentiment analysis', 'risk analysis',
      'valuation', 'earnings', 'momentum', 'volatility'
    ];
    
    return focusKeywords.filter(keyword => 
      text.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  private extractTimeframe(text: string): string {
    if (text.toLowerCase().includes('long-term') || text.toLowerCase().includes('long term')) {
      return 'long-term';
    } else if (text.toLowerCase().includes('short-term') || text.toLowerCase().includes('short term')) {
      return 'short-term';
    } else {
      return 'medium-term';
    }
  }

  private extractBulletPoints(text: string, filter?: string): string[] {
    const points = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && (line.startsWith('-') || line.startsWith('•') || line.match(/^\d+\./)))
      .map(line => line.replace(/^[-•]\s*/, '').replace(/^\d+\.\s*/, ''))
      .filter(line => line.length > 5);

    if (filter) {
      const regex = new RegExp(filter, 'i');
      return points.filter(point => regex.test(point));
    }

    return points;
  }

  private extractRiskSection(text: string): string {
    const riskSection = text.split(/risk/i)[1];
    return riskSection ? riskSection.substring(0, 500) : text.substring(0, 500);
  }

  // Override to add LLM-specific progress reporting
  protected reportProgress(percentage: number, message: string): void {
    super.reportProgress(percentage, `[AI Research] ${message}`);
  }
}