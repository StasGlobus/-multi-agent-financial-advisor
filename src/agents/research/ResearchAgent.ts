import { BaseAgent } from '../base/BaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  MarketTrend,
  NewsImpact,
  AgentStateUpdate 
} from '../base/AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { MockData, MarketData, StockQuote, TrendAnalysis } from '../../mock/index.js';

export class ResearchAgent extends BaseAgent {
  constructor() {
    super({
      name: 'ResearchAgent',
      version: '1.0.0',
      description: 'Fetches market data, financial news, and performs trend analysis',
      capabilities: [
        AgentCapability.MARKET_DATA_ACCESS,
        AgentCapability.TREND_ANALYSIS,
      ],
      timeout: 30000, // 30 seconds for data fetching
      retryAttempts: 3,
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.MARKET_DATA_ACCESS,
      AgentCapability.TREND_ANALYSIS,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    // Research agent can handle most requests, but needs some context
    return true;
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting market research', {
      requestId: state.requestId,
      requestType: state.requestType,
      userQuery: state.userQuery,
    });

    const researchResults: Record<string, any> = {};

    try {
      // Phase 1: Determine what data to fetch
      this.reportProgress(10, 'Analyzing research requirements...');
      const researchPlan = await this.createResearchPlan(state);
      
      // Phase 2: Fetch market data
      this.reportProgress(30, 'Fetching market data...');
      if (researchPlan.includeMarketData) {
        const marketData = await this.fetchMarketData(state, researchPlan.symbols);
        researchResults.marketData = marketData;
        this.emitEvent(AgentEventType.DATA_FETCHED, {
          type: 'market_data',
          symbolCount: marketData.length,
          symbols: marketData.map(d => d.symbol),
        });
      }

      // Phase 3: Perform trend analysis
      this.reportProgress(50, 'Analyzing market trends...');
      if (researchPlan.includeTrendAnalysis && researchResults.marketData) {
        const trends = await this.analyzeTrends(researchResults.marketData);
        researchResults.trends = trends;
        this.emitEvent(AgentEventType.DATA_PROCESSED, {
          type: 'trend_analysis',
          trendCount: trends.length,
        });
      }

      // Phase 4: Fetch financial news simulation
      this.reportProgress(70, 'Gathering market news and sentiment...');
      if (researchPlan.includeNews) {
        const newsImpact = await this.simulateNewsImpact(researchPlan.symbols);
        researchResults.newsImpact = newsImpact;
        this.emitEvent(AgentEventType.DATA_FETCHED, {
          type: 'news_sentiment',
          newsCount: newsImpact.length,
        });
      }

      // Phase 5: Generate research summary
      this.reportProgress(90, 'Generating research summary...');
      const summary = await this.generateResearchSummary(researchResults);
      researchResults.summary = summary;

      this.reportProgress(100, 'Market research complete');

      // Emit completion event
      this.emitEvent(AgentEventType.RESEARCH_COMPLETE, {
        dataTypes: Object.keys(researchResults),
        symbolsAnalyzed: researchPlan.symbols,
        summary: summary.keyFindings,
      });

      // Update state with research results
      return StateManager.updateResearchResults(state, researchResults);

    } catch (error) {
      const agentError = this.handleError(error, 'Research execution failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  // Create a research plan based on the request
  private async createResearchPlan(state: AgentState): Promise<ResearchPlan> {
    const { requestType, userQuery, portfolios } = state;
    
    // Extract symbols from query or portfolios
    const extractedSymbols = this.extractSymbolsFromQuery(userQuery);
    const portfolioSymbols = this.getPortfolioSymbols(portfolios);
    
    // Combine and deduplicate symbols
    const allSymbols = [...new Set([...extractedSymbols, ...portfolioSymbols])];
    
    // If no symbols found, use popular stocks
    const symbols = allSymbols.length > 0 ? allSymbols.slice(0, 10) : ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN'];
    
    // Determine what data to include based on request type
    const includeMarketData = true; // Always include market data
    const includeTrendAnalysis = requestType !== 'execute_trade'; // Skip for quick trades
    const includeNews = requestType === 'market_research' || requestType === 'general_inquiry';
    
    return {
      symbols,
      includeMarketData,
      includeTrendAnalysis,
      includeNews,
      timeframe: this.determineTimeframe(userQuery),
      focusAreas: this.determineFocusAreas(requestType, userQuery),
    };
  }

  // Extract stock symbols from user query
  private extractSymbolsFromQuery(query: string): string[] {
    // Simple regex to find potential stock symbols (3-5 uppercase letters)
    const symbolRegex = /\b[A-Z]{3,5}\b/g;
    const matches = query.match(symbolRegex) || [];
    
    // Filter out common words that might match the pattern
    const excludedWords = ['USD', 'API', 'THE', 'AND', 'FOR', 'GET', 'SET', 'NEW', 'OLD'];
    return matches.filter(symbol => !excludedWords.includes(symbol));
  }

  // Get symbols from user's portfolios
  private getPortfolioSymbols(portfolios: any[]): string[] {
    const symbols: string[] = [];
    
    for (const portfolio of portfolios || []) {
      if (portfolio.holdings) {
        for (const holding of portfolio.holdings) {
          if (holding.symbol) {
            symbols.push(holding.symbol);
          }
        }
      }
    }
    
    return [...new Set(symbols)]; // Remove duplicates
  }

  // Fetch market data from mock data system
  private async fetchMarketData(state: AgentState, symbols: string[]): Promise<MarketData[]> {
    this.incrementApiCall();
    
    try {
      // Generate market data for the requested symbols
      const marketDataList: MarketData[] = [];
      
      for (const symbol of symbols) {
        // Check if we already have this data cached
        const cached = await MockData.store.getMarketData({ symbol });
        
        if (cached.data.length > 0) {
          this.incrementCacheHit();
          marketDataList.push(cached.data[0]);
        } else {
          this.incrementCacheMiss();
          // Generate new market data
          const marketData = MockData.generators.market.generateMarketData(symbol);
          marketDataList.push(marketData);
        }
      }
      
      this.log(`Fetched market data for ${symbols.length} symbols`);
      return marketDataList;
      
    } catch (error) {
      throw this.handleError(error, `Failed to fetch market data for symbols: ${symbols.join(', ')}`);
    }
  }

  // Analyze market trends
  private async analyzeTrends(marketDataList: MarketData[]): Promise<MarketTrend[]> {
    const trends: MarketTrend[] = [];
    
    for (const marketData of marketDataList) {
      const trend = this.calculateTrend(marketData);
      trends.push(trend);
    }
    
    this.log(`Analyzed trends for ${trends.length} symbols`);
    return trends;
  }

  // Calculate trend for a single stock
  private calculateTrend(marketData: MarketData): MarketTrend {
    const { symbol, currentPrice, priceHistory, trendAnalysis } = marketData;
    
    // Use the existing trend analysis from mock data
    const trend = trendAnalysis || {
      direction: 'sideways' as const,
      strength: 0.5,
      resistance: currentPrice * 1.05,
      support: currentPrice * 0.95,
      indicators: {
        rsi: 50,
        macd: 0,
        movingAverage50: currentPrice,
        movingAverage200: currentPrice,
      },
    };
    
    // Calculate additional indicators based on price history
    let direction: 'up' | 'down' | 'sideways' = 'sideways';
    let strength = 0.5;
    
    if (priceHistory && priceHistory.length >= 2) {
      const recent = priceHistory.slice(-5); // Last 5 days
      const older = priceHistory.slice(-10, -5); // Previous 5 days
      
      const recentAvg = recent.reduce((sum, p) => sum + p.close, 0) / recent.length;
      const olderAvg = older.length > 0 ? older.reduce((sum, p) => sum + p.close, 0) / older.length : recentAvg;
      
      if (recentAvg > olderAvg * 1.02) {
        direction = 'up';
        strength = Math.min((recentAvg - olderAvg) / olderAvg * 10, 1);
      } else if (recentAvg < olderAvg * 0.98) {
        direction = 'down';
        strength = Math.min((olderAvg - recentAvg) / olderAvg * 10, 1);
      }
    }
    
    return {
      symbol,
      direction,
      strength,
      timeframe: '1w' as const,
      confidence: Math.random() * 0.4 + 0.6, // 0.6-1.0
      indicators: {
        rsi: trend.indicators.rsi || 50,
        macd: trend.indicators.macd || 0,
        movingAverage50: trend.indicators.movingAverage50 || currentPrice,
        movingAverage200: trend.indicators.movingAverage200 || currentPrice,
        support: trend.support || currentPrice * 0.95,
        resistance: trend.resistance || currentPrice * 1.05,
      },
    };
  }

  // Simulate news impact analysis
  private async simulateNewsImpact(symbols: string[]): Promise<NewsImpact[]> {
    const newsImpacts: NewsImpact[] = [];
    
    // Simulate news for each symbol
    for (const symbol of symbols) {
      const newsCount = Math.floor(Math.random() * 3) + 1; // 1-3 news items per symbol
      
      for (let i = 0; i < newsCount; i++) {
        const sentiment = this.randomChoice(['positive', 'negative', 'neutral'], [0.4, 0.3, 0.3]);
        const impact = this.randomChoice(['low', 'medium', 'high'], [0.5, 0.3, 0.2]);
        
        const newsImpact: NewsImpact = {
          symbol,
          sentiment,
          impact,
          confidence: Math.random() * 0.3 + 0.7, // 0.7-1.0
          summary: this.generateNewsSummary(symbol, sentiment, impact),
          source: this.randomChoice(['Reuters', 'Bloomberg', 'MarketWatch', 'CNBC', 'Financial Times']),
          publishedAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000), // Last 24 hours
        };
        
        newsImpacts.push(newsImpact);
      }
    }
    
    this.log(`Generated ${newsImpacts.length} news impact analyses`);
    return newsImpacts;
  }

  // Generate research summary
  private async generateResearchSummary(results: Record<string, any>): Promise<ResearchSummary> {
    const { marketData, trends, newsImpact } = results;
    
    // Calculate overall market sentiment
    const overallSentiment = this.calculateOverallSentiment(trends, newsImpact);
    
    // Identify key findings
    const keyFindings = this.identifyKeyFindings(marketData, trends, newsImpact);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(trends, newsImpact);
    
    // Calculate risk factors
    const riskFactors = this.identifyRiskFactors(trends, newsImpact);
    
    return {
      timestamp: new Date(),
      symbolsAnalyzed: marketData?.map((d: any) => d.symbol) || [],
      overallSentiment,
      keyFindings,
      recommendations,
      riskFactors,
      dataQuality: {
        marketDataCompleteness: marketData ? 1.0 : 0.0,
        trendAnalysisCompleteness: trends ? 1.0 : 0.0,
        newsDataCompleteness: newsImpact ? 1.0 : 0.0,
      },
    };
  }

  // Helper methods
  private determineTimeframe(query: string): string {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('today') || lowerQuery.includes('intraday')) return '1d';
    if (lowerQuery.includes('week')) return '1w';
    if (lowerQuery.includes('month')) return '1m';
    if (lowerQuery.includes('quarter')) return '3m';
    if (lowerQuery.includes('year')) return '1y';
    
    return '1w'; // Default to 1 week
  }

  private determineFocusAreas(requestType: string, query: string): string[] {
    const areas: string[] = [];
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('price') || lowerQuery.includes('valuation')) areas.push('pricing');
    if (lowerQuery.includes('volume')) areas.push('volume');
    if (lowerQuery.includes('volatility') || lowerQuery.includes('risk')) areas.push('volatility');
    if (lowerQuery.includes('news') || lowerQuery.includes('sentiment')) areas.push('sentiment');
    if (lowerQuery.includes('technical') || lowerQuery.includes('chart')) areas.push('technical');
    if (lowerQuery.includes('fundamental')) areas.push('fundamental');
    
    // Default focus areas based on request type
    if (areas.length === 0) {
      switch (requestType) {
        case 'portfolio_analysis':
          areas.push('pricing', 'volatility', 'sentiment');
          break;
        case 'market_research':
          areas.push('pricing', 'technical', 'sentiment');
          break;
        case 'execute_trade':
          areas.push('pricing', 'volume');
          break;
        default:
          areas.push('pricing', 'sentiment');
      }
    }
    
    return areas;
  }

  private randomChoice<T>(choices: T[], weights?: number[]): T {
    if (!weights) {
      return choices[Math.floor(Math.random() * choices.length)];
    }
    
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let random = Math.random() * totalWeight;
    
    for (let i = 0; i < choices.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return choices[i];
      }
    }
    
    return choices[choices.length - 1];
  }

  private generateNewsSummary(symbol: string, sentiment: string, impact: string): string {
    const templates = {
      positive: {
        low: [`${symbol} shows steady growth in Q3 earnings report`, `${symbol} announces new partnership agreement`],
        medium: [`${symbol} beats earnings expectations by 5%`, `${symbol} launches new product line with strong market reception`],
        high: [`${symbol} reports record quarterly revenue growth`, `${symbol} announces major acquisition deal`],
      },
      negative: {
        low: [`${symbol} faces minor supply chain disruption`, `${symbol} sees slight decline in market share`],
        medium: [`${symbol} misses earnings expectations`, `${symbol} announces cost-cutting measures`],
        high: [`${symbol} faces regulatory investigation`, `${symbol} reports significant quarterly losses`],
      },
      neutral: {
        low: [`${symbol} maintains steady performance in volatile market`, `${symbol} announces routine management changes`],
        medium: [`${symbol} reports mixed quarterly results`, `${symbol} provides cautious outlook for next quarter`],
        high: [`${symbol} announces major strategic review`, `${symbol} undertakes comprehensive restructuring`],
      },
    };
    
    const sentimentTemplates = templates[sentiment as keyof typeof templates];
    const impactTemplates = sentimentTemplates[impact as keyof typeof sentimentTemplates];
    
    return this.randomChoice(impactTemplates);
  }

  private calculateOverallSentiment(trends: MarketTrend[], newsImpacts: NewsImpact[]): 'bullish' | 'bearish' | 'neutral' {
    let bullishScore = 0;
    let bearishScore = 0;
    
    // Factor in trends
    if (trends) {
      for (const trend of trends) {
        if (trend.direction === 'up') {
          bullishScore += trend.strength;
        } else if (trend.direction === 'down') {
          bearishScore += trend.strength;
        }
      }
    }
    
    // Factor in news sentiment
    if (newsImpacts) {
      for (const news of newsImpacts) {
        const impactWeight = news.impact === 'high' ? 3 : news.impact === 'medium' ? 2 : 1;
        
        if (news.sentiment === 'positive') {
          bullishScore += impactWeight * news.confidence;
        } else if (news.sentiment === 'negative') {
          bearishScore += impactWeight * news.confidence;
        }
      }
    }
    
    if (bullishScore > bearishScore * 1.2) {
      return 'bullish';
    } else if (bearishScore > bullishScore * 1.2) {
      return 'bearish';
    } else {
      return 'neutral';
    }
  }

  private identifyKeyFindings(marketData: any[], trends: MarketTrend[], newsImpacts: NewsImpact[]): string[] {
    const findings: string[] = [];
    
    if (trends) {
      const strongUptrends = trends.filter(t => t.direction === 'up' && t.strength > 0.7);
      const strongDowntrends = trends.filter(t => t.direction === 'down' && t.strength > 0.7);
      
      if (strongUptrends.length > 0) {
        findings.push(`Strong upward trends identified in ${strongUptrends.map(t => t.symbol).join(', ')}`);
      }
      
      if (strongDowntrends.length > 0) {
        findings.push(`Concerning downward trends in ${strongDowntrends.map(t => t.symbol).join(', ')}`);
      }
    }
    
    if (newsImpacts) {
      const highImpactNews = newsImpacts.filter(n => n.impact === 'high');
      if (highImpactNews.length > 0) {
        findings.push(`High-impact news events affecting ${highImpactNews.map(n => n.symbol).join(', ')}`);
      }
    }
    
    if (findings.length === 0) {
      findings.push('Market conditions appear stable with no significant anomalies detected');
    }
    
    return findings;
  }

  private generateRecommendations(trends: MarketTrend[], newsImpacts: NewsImpact[]): string[] {
    const recommendations: string[] = [];
    
    if (trends) {
      const highConfidenceUptrends = trends.filter(t => t.direction === 'up' && t.confidence > 0.8);
      const highConfidenceDowntrends = trends.filter(t => t.direction === 'down' && t.confidence > 0.8);
      
      if (highConfidenceUptrends.length > 0) {
        recommendations.push(`Consider monitoring ${highConfidenceUptrends.map(t => t.symbol).join(', ')} for potential opportunities`);
      }
      
      if (highConfidenceDowntrends.length > 0) {
        recommendations.push(`Exercise caution with positions in ${highConfidenceDowntrends.map(t => t.symbol).join(', ')}`);
      }
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Continue monitoring market conditions and maintain current strategy');
    }
    
    return recommendations;
  }

  private identifyRiskFactors(trends: MarketTrend[], newsImpacts: NewsImpact[]): string[] {
    const risks: string[] = [];
    
    if (trends) {
      const highVolatilitySymbols = trends.filter(t => t.strength > 0.8);
      if (highVolatilitySymbols.length > 0) {
        risks.push(`High volatility detected in ${highVolatilitySymbols.map(t => t.symbol).join(', ')}`);
      }
    }
    
    if (newsImpacts) {
      const negativeNews = newsImpacts.filter(n => n.sentiment === 'negative' && n.impact !== 'low');
      if (negativeNews.length > 0) {
        risks.push(`Negative sentiment concerns for ${negativeNews.map(n => n.symbol).join(', ')}`);
      }
    }
    
    return risks;
  }
}

// Type definitions for research-specific data structures
interface ResearchPlan {
  symbols: string[];
  includeMarketData: boolean;
  includeTrendAnalysis: boolean;
  includeNews: boolean;
  timeframe: string;
  focusAreas: string[];
}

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