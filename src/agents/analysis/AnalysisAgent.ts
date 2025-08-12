import { BaseAgent } from '../base/BaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  FinancialMetrics,
  RiskMetrics,
  PerformanceMetrics,
  AgentStateUpdate 
} from '../base/AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { MockData, Portfolio, Holding, MarketData, PerformanceMetrics as MockPerformanceMetrics } from '../../mock/index.js';

export class AnalysisAgent extends BaseAgent {
  constructor() {
    super({
      name: 'AnalysisAgent',
      version: '1.0.0',
      description: 'Performs portfolio analysis, risk assessment, and performance calculations',
      capabilities: [
        AgentCapability.FINANCIAL_ANALYSIS,
        AgentCapability.RISK_ASSESSMENT,
        AgentCapability.PERFORMANCE_CALCULATION,
        AgentCapability.PORTFOLIO_DATA_ACCESS,
      ],
      timeout: 45000, // 45 seconds for complex calculations
      retryAttempts: 3,
      enableLogging: true,
    });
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
    // Analysis agent needs either portfolios or market data
    return (state.portfolios && state.portfolios.length > 0) || 
           (state.marketData && state.marketData.length > 0);
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting portfolio analysis', {
      requestId: state.requestId,
      portfolioCount: state.portfolios?.length || 0,
      marketDataCount: state.marketData?.length || 0,
    });

    const analysisResults: Record<string, any> = {};

    try {
      // Phase 1: Prepare analysis data
      this.reportProgress(10, 'Preparing analysis data...');
      const analysisData = await this.prepareAnalysisData(state);
      
      // Phase 2: Calculate portfolio metrics
      this.reportProgress(30, 'Calculating portfolio performance...');
      if (analysisData.portfolios.length > 0) {
        const portfolioMetrics = await this.calculatePortfolioMetrics(analysisData.portfolios, analysisData.marketData);
        analysisResults.portfolioMetrics = portfolioMetrics;
        this.emitEvent(AgentEventType.DATA_PROCESSED, {
          type: 'portfolio_metrics',
          portfolioCount: portfolioMetrics.length,
        });
      }

      // Phase 3: Perform risk assessment
      this.reportProgress(50, 'Performing risk assessment...');
      if (analysisData.portfolios.length > 0) {
        const riskAssessment = await this.performRiskAssessment(analysisData.portfolios, analysisData.marketData);
        analysisResults.riskAssessment = riskAssessment;
        this.emitEvent(AgentEventType.DATA_PROCESSED, {
          type: 'risk_assessment',
          riskLevel: riskAssessment.overallRiskLevel,
        });
      }

      // Phase 4: Calculate sector allocation
      this.reportProgress(70, 'Analyzing sector allocation...');
      if (analysisData.portfolios.length > 0) {
        const sectorAnalysis = await this.analyzeSectorAllocation(analysisData.portfolios);
        analysisResults.sectorAnalysis = sectorAnalysis;
        this.emitEvent(AgentEventType.DATA_PROCESSED, {
          type: 'sector_analysis',
          sectorCount: Object.keys(sectorAnalysis.allocation).length,
        });
      }

      // Phase 5: Generate recommendations
      this.reportProgress(90, 'Generating investment recommendations...');
      const recommendations = await this.generateRecommendations(analysisResults);
      analysisResults.recommendations = recommendations;

      this.reportProgress(100, 'Portfolio analysis complete');

      // Emit completion event
      this.emitEvent(AgentEventType.ANALYSIS_COMPLETE, {
        analysisTypes: Object.keys(analysisResults),
        portfoliosAnalyzed: analysisData.portfolios.length,
        recommendations: recommendations.summary,
      });

      // Update state with analysis results
      return StateManager.updateAnalysisResults(state, analysisResults);

    } catch (error) {
      const agentError = this.handleError(error, 'Analysis execution failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  // Prepare data for analysis
  private async prepareAnalysisData(state: AgentState): Promise<AnalysisData> {
    const { portfolios, marketData, researchResults } = state;
    
    // Use existing portfolios or create sample portfolio if none exist
    let analysisPortfolios = portfolios || [];
    
    if (analysisPortfolios.length === 0 && state.userId) {
      // Generate a sample portfolio for analysis
      this.reportWarning('No portfolios found, generating sample portfolio for analysis');
      const samplePortfolio = MockData.generators.portfolio.generatePortfolio(state.userId);
      analysisPortfolios = [samplePortfolio];
    }
    
    // Combine market data from state and research results
    let analysisMarketData = marketData || [];
    if (researchResults?.marketData) {
      analysisMarketData = [...analysisMarketData, ...researchResults.marketData];
    }
    
    // If we still don't have market data, fetch some
    if (analysisMarketData.length === 0 && analysisPortfolios.length > 0) {
      analysisMarketData = await this.fetchPortfolioMarketData(analysisPortfolios);
    }
    
    return {
      portfolios: analysisPortfolios,
      marketData: analysisMarketData,
      benchmarkData: await this.getBenchmarkData(),
    };
  }

  // Fetch market data for portfolio holdings
  private async fetchPortfolioMarketData(portfolios: Portfolio[]): Promise<MarketData[]> {
    const symbols = new Set<string>();
    
    // Extract all symbols from portfolios
    for (const portfolio of portfolios) {
      if (portfolio.holdings) {
        for (const holding of portfolio.holdings) {
          symbols.add(holding.symbol);
        }
      }
    }
    
    const marketData: MarketData[] = [];
    
    for (const symbol of Array.from(symbols)) {
      try {
        // Try to get existing data or generate new
        const cached = await MockData.store.getMarketData({ symbol });
        
        if (cached.data.length > 0) {
          this.incrementCacheHit();
          marketData.push(cached.data[0]);
        } else {
          this.incrementCacheMiss();
          const generated = MockData.generators.market.generateMarketData(symbol);
          marketData.push(generated);
        }
      } catch (error) {
        this.reportWarning(`Failed to fetch market data for ${symbol}: ${error}`);
      }
    }
    
    return marketData;
  }

  // Get benchmark data for comparison
  private async getBenchmarkData(): Promise<MarketData[]> {
    const benchmarkSymbols = ['SPY', 'QQQ', 'VTI']; // S&P 500, NASDAQ, Total Market
    const benchmarkData: MarketData[] = [];
    
    for (const symbol of benchmarkSymbols) {
      try {
        const marketData = MockData.generators.market.generateMarketData(symbol);
        benchmarkData.push(marketData);
      } catch (error) {
        this.reportWarning(`Failed to generate benchmark data for ${symbol}`);
      }
    }
    
    return benchmarkData;
  }

  // Calculate comprehensive portfolio metrics
  private async calculatePortfolioMetrics(portfolios: Portfolio[], marketData: MarketData[]): Promise<PortfolioAnalysis[]> {
    const analyses: PortfolioAnalysis[] = [];
    
    for (const portfolio of portfolios) {
      try {
        const analysis = await this.analyzePortfolio(portfolio, marketData);
        analyses.push(analysis);
      } catch (error) {
        this.reportWarning(`Failed to analyze portfolio ${portfolio.id}: ${error}`);
      }
    }
    
    return analyses;
  }

  // Analyze a single portfolio
  private async analyzePortfolio(portfolio: Portfolio, marketData: MarketData[]): Promise<PortfolioAnalysis> {
    const { id, name, holdings, totalValue, performance } = portfolio;
    
    // Create market data lookup
    const marketDataMap = new Map<string, MarketData>();
    marketData.forEach(data => marketDataMap.set(data.symbol, data));
    
    // Calculate current value and metrics
    let currentValue = 0;
    let totalCost = 0;
    const holdingAnalyses: HoldingAnalysis[] = [];
    
    for (const holding of holdings || []) {
      const analysis = this.analyzeHolding(holding, marketDataMap.get(holding.symbol));
      holdingAnalyses.push(analysis);
      currentValue += analysis.currentValue;
      totalCost += analysis.totalCost;
    }
    
    // Calculate portfolio-level metrics
    const totalReturn = currentValue - totalCost;
    const totalReturnPercentage = totalCost > 0 ? (totalReturn / totalCost) * 100 : 0;
    
    // Calculate risk metrics
    const riskMetrics = this.calculatePortfolioRisk(holdingAnalyses, marketData);
    
    // Calculate performance metrics
    const performanceMetrics = this.calculatePerformanceMetrics(
      portfolio,
      holdingAnalyses,
      marketData
    );
    
    return {
      portfolioId: id,
      portfolioName: name,
      currentValue,
      totalCost,
      totalReturn,
      totalReturnPercentage,
      holdingCount: holdings?.length || 0,
      holdings: holdingAnalyses,
      riskMetrics,
      performanceMetrics,
      diversification: this.calculateDiversificationScore(holdingAnalyses),
      lastUpdated: new Date(),
    };
  }

  // Analyze individual holding
  private analyzeHolding(holding: Holding, marketData?: MarketData): HoldingAnalysis {
    const { symbol, quantity, averageCost } = holding;
    const totalCost = quantity * averageCost;
    
    let currentPrice = averageCost; // Fallback to average cost
    let dayChange = 0;
    let dayChangePercentage = 0;
    
    if (marketData) {
      currentPrice = marketData.currentPrice;
      dayChange = marketData.dayChange || 0;
      dayChangePercentage = marketData.dayChangePercentage || 0;
    }
    
    const currentValue = quantity * currentPrice;
    const unrealizedGain = currentValue - totalCost;
    const unrealizedGainPercentage = totalCost > 0 ? (unrealizedGain / totalCost) * 100 : 0;
    
    return {
      symbol,
      quantity,
      averageCost,
      currentPrice,
      totalCost,
      currentValue,
      unrealizedGain,
      unrealizedGainPercentage,
      dayChange: dayChange * quantity,
      dayChangePercentage,
      weight: 0, // Will be calculated at portfolio level
    };
  }

  // Calculate portfolio risk metrics
  private calculatePortfolioRisk(holdings: HoldingAnalysis[], marketData: MarketData[]): RiskMetrics {
    const totalValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
    
    // Update weights
    holdings.forEach(holding => {
      holding.weight = totalValue > 0 ? (holding.currentValue / totalValue) * 100 : 0;
    });
    
    // Calculate portfolio volatility (simplified)
    const weights = holdings.map(h => h.weight / 100);
    const returns = holdings.map(h => h.unrealizedGainPercentage / 100);
    
    // Simple portfolio volatility calculation
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const volatility = Math.sqrt(variance) * 100;
    
    // Concentration risk (Herfindahl index)
    const concentrationRisk = weights.reduce((sum, w) => sum + Math.pow(w, 2), 0);
    
    // Simple VaR calculation (95% confidence, assuming normal distribution)
    const valueAtRisk = totalValue * (avgReturn - 1.645 * (volatility / 100));
    
    return {
      valueAtRisk: Math.abs(valueAtRisk),
      expectedShortfall: Math.abs(valueAtRisk * 1.5), // Simplified ES
      maxDrawdown: this.estimateMaxDrawdown(returns),
      volatility,
      beta: this.estimateBeta(returns),
      correlation: this.calculateCorrelations(holdings),
      concentrationRisk,
    };
  }

  // Calculate performance metrics
  private calculatePerformanceMetrics(
    portfolio: Portfolio,
    holdings: HoldingAnalysis[],
    marketData: MarketData[]
  ): PerformanceMetrics {
    const totalValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
    const totalCost = holdings.reduce((sum, h) => sum + h.totalCost, 0);
    const totalReturn = totalValue - totalCost;
    const totalReturnPercentage = totalCost > 0 ? (totalReturn / totalCost) * 100 : 0;
    const dayChange = holdings.reduce((sum, h) => sum + h.dayChange, 0);
    const dayChangePercentage = totalValue > 0 ? (dayChange / (totalValue - dayChange)) * 100 : 0;
    
    // Get benchmark return (using SPY as default benchmark)
    const benchmarkReturn = this.getBenchmarkReturn(marketData);
    const activeReturn = totalReturnPercentage - benchmarkReturn;
    
    // Risk-adjusted metrics
    const volatility = this.calculatePortfolioVolatility(holdings);
    const sharpeRatio = volatility > 0 ? (totalReturnPercentage - 2) / volatility : 0; // Assuming 2% risk-free rate
    const beta = this.estimateBeta(holdings.map(h => h.unrealizedGainPercentage / 100));
    const alpha = totalReturnPercentage - (2 + beta * (benchmarkReturn - 2)); // CAPM alpha
    
    return {
      totalValue,
      totalReturn,
      totalReturnPercentage,
      dayChange,
      dayChangePercentage,
      volatility,
      sharpeRatio,
      beta,
      alpha,
      benchmarkReturn,
      benchmarkReturnPercentage: benchmarkReturn,
      activeReturn,
      trackingError: Math.abs(activeReturn),
      informationRatio: Math.abs(activeReturn) > 0 ? activeReturn / Math.abs(activeReturn) : 0,
      calmarRatio: Math.abs(this.estimateMaxDrawdown(holdings.map(h => h.unrealizedGainPercentage / 100))) > 0 
        ? totalReturnPercentage / Math.abs(this.estimateMaxDrawdown(holdings.map(h => h.unrealizedGainPercentage / 100)))
        : 0,
      sortinoRatio: this.calculateSortinoRatio(holdings.map(h => h.unrealizedGainPercentage / 100)),
    };
  }

  // Perform comprehensive risk assessment
  private async performRiskAssessment(portfolios: Portfolio[], marketData: MarketData[]): Promise<RiskAssessment> {
    const portfolioRisks: PortfolioRisk[] = [];
    
    for (const portfolio of portfolios) {
      const analysis = await this.analyzePortfolio(portfolio, marketData);
      const risk = this.assessPortfolioRisk(analysis);
      portfolioRisks.push(risk);
    }
    
    // Calculate overall risk
    const overallRisk = this.calculateOverallRisk(portfolioRisks);
    
    return {
      overallRiskLevel: overallRisk.level,
      overallRiskScore: overallRisk.score,
      portfolioRisks,
      riskFactors: this.identifyRiskFactors(portfolioRisks),
      recommendations: this.generateRiskRecommendations(portfolioRisks),
      lastAssessed: new Date(),
    };
  }

  // Analyze sector allocation
  private async analyzeSectorAllocation(portfolios: Portfolio[]): Promise<SectorAnalysis> {
    const sectorAllocation = new Map<string, number>();
    let totalValue = 0;
    
    for (const portfolio of portfolios) {
      for (const holding of portfolio.holdings || []) {
        const sector = this.determineSector(holding.symbol);
        const value = holding.quantity * (holding.currentPrice || holding.averageCost);
        
        sectorAllocation.set(sector, (sectorAllocation.get(sector) || 0) + value);
        totalValue += value;
      }
    }
    
    // Convert to percentages
    const allocation: Record<string, number> = {};
    const recommendations: string[] = [];
    
    sectorAllocation.forEach((value, sector) => {
      const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;
      allocation[sector] = percentage;
      
      // Generate recommendations based on concentration
      if (percentage > 30) {
        recommendations.push(`Consider reducing ${sector} concentration (${percentage.toFixed(1)}%)`);
      } else if (percentage < 5) {
        recommendations.push(`Consider increasing ${sector} allocation (${percentage.toFixed(1)}%)`);
      }
    });
    
    return {
      allocation,
      diversificationScore: this.calculateSectorDiversificationScore(allocation),
      recommendations,
      lastAnalyzed: new Date(),
    };
  }

  // Generate investment recommendations
  private async generateRecommendations(analysisResults: Record<string, any>): Promise<InvestmentRecommendations> {
    const recommendations: string[] = [];
    const priorities: RecommendationPriority[] = [];
    
    // Portfolio-based recommendations
    if (analysisResults.portfolioMetrics) {
      for (const portfolio of analysisResults.portfolioMetrics) {
        // Diversification recommendations
        if (portfolio.diversification < 0.6) {
          recommendations.push(`Improve diversification in ${portfolio.portfolioName}`);
          priorities.push('medium');
        }
        
        // Performance recommendations
        if (portfolio.performanceMetrics.totalReturnPercentage < -10) {
          recommendations.push(`Review underperforming holdings in ${portfolio.portfolioName}`);
          priorities.push('high');
        }
        
        // Risk recommendations
        if (portfolio.riskMetrics.concentrationRisk > 0.3) {
          recommendations.push(`Reduce concentration risk in ${portfolio.portfolioName}`);
          priorities.push('high');
        }
      }
    }
    
    // Risk-based recommendations
    if (analysisResults.riskAssessment) {
      const riskAssessment = analysisResults.riskAssessment;
      if (riskAssessment.overallRiskLevel === 'high') {
        recommendations.push('Consider reducing overall portfolio risk exposure');
        priorities.push('high');
      }
      
      recommendations.push(...riskAssessment.recommendations);
      priorities.push(...riskAssessment.recommendations.map(() => 'medium' as RecommendationPriority));
    }
    
    // Sector-based recommendations
    if (analysisResults.sectorAnalysis) {
      recommendations.push(...analysisResults.sectorAnalysis.recommendations);
      priorities.push(...analysisResults.sectorAnalysis.recommendations.map(() => 'low' as RecommendationPriority));
    }
    
    // Default recommendation if none generated
    if (recommendations.length === 0) {
      recommendations.push('Continue monitoring portfolio performance and maintain current allocation');
      priorities.push('low');
    }
    
    return {
      summary: this.generateRecommendationSummary(analysisResults),
      recommendations: recommendations.slice(0, 10), // Limit to top 10
      priorities: priorities.slice(0, 10),
      actionItems: this.generateActionItems(recommendations.slice(0, 5)),
      generatedAt: new Date(),
    };
  }

  // Helper methods for calculations
  private estimateMaxDrawdown(returns: number[]): number {
    if (returns.length === 0) return 0;
    
    let maxDrawdown = 0;
    let peak = returns[0];
    
    for (const returnValue of returns) {
      if (returnValue > peak) {
        peak = returnValue;
      }
      const drawdown = (peak - returnValue) / peak;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
    
    return maxDrawdown * 100;
  }

  private estimateBeta(returns: number[]): number {
    // Simplified beta calculation - in practice, would compare to market returns
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    
    // Assuming market variance of 0.04 (20% volatility)
    return variance > 0 ? variance / 0.04 : 1;
  }

  private calculateCorrelations(holdings: HoldingAnalysis[]): Record<string, number> {
    const correlations: Record<string, number> = {};
    
    // Simplified correlation calculation
    for (let i = 0; i < holdings.length; i++) {
      for (let j = i + 1; j < holdings.length; j++) {
        const symbol1 = holdings[i].symbol;
        const symbol2 = holdings[j].symbol;
        
        // Simplified correlation based on sector similarity
        const sector1 = this.determineSector(symbol1);
        const sector2 = this.determineSector(symbol2);
        const correlation = sector1 === sector2 ? 0.7 : 0.3;
        
        correlations[`${symbol1}-${symbol2}`] = correlation;
      }
    }
    
    return correlations;
  }

  private calculatePortfolioVolatility(holdings: HoldingAnalysis[]): number {
    const returns = holdings.map(h => h.unrealizedGainPercentage / 100);
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    return Math.sqrt(variance) * 100;
  }

  private getBenchmarkReturn(marketData: MarketData[]): number {
    // Find SPY or use average of all market data
    const spy = marketData.find(data => data.symbol === 'SPY');
    if (spy && spy.priceHistory && spy.priceHistory.length >= 2) {
      const firstPrice = spy.priceHistory[0].close;
      const lastPrice = spy.priceHistory[spy.priceHistory.length - 1].close;
      return ((lastPrice - firstPrice) / firstPrice) * 100;
    }
    
    // Fallback to market average
    return 8; // Assume 8% market return
  }

  private calculateSortinoRatio(returns: number[]): number {
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const negativeReturns = returns.filter(r => r < 0);
    
    if (negativeReturns.length === 0) return avgReturn > 0 ? Infinity : 0;
    
    const downwardDeviation = Math.sqrt(
      negativeReturns.reduce((sum, r) => sum + Math.pow(r, 2), 0) / negativeReturns.length
    );
    
    return downwardDeviation > 0 ? (avgReturn - 0.02) / downwardDeviation : 0;
  }

  private calculateDiversificationScore(holdings: HoldingAnalysis[]): number {
    if (holdings.length <= 1) return 0;
    
    const weights = holdings.map(h => h.weight / 100);
    const herfindahl = weights.reduce((sum, w) => sum + Math.pow(w, 2), 0);
    
    return 1 - herfindahl;
  }

  private determineSector(symbol: string): string {
    // Simplified sector mapping
    const sectorMap: Record<string, string> = {
      'AAPL': 'Technology',
      'MSFT': 'Technology',
      'GOOGL': 'Technology',
      'AMZN': 'Consumer Discretionary',
      'TSLA': 'Consumer Discretionary',
      'NVDA': 'Technology',
      'META': 'Technology',
      'BRK.B': 'Financial Services',
      'JNJ': 'Healthcare',
      'PFE': 'Healthcare',
      'JPM': 'Financial Services',
      'BAC': 'Financial Services',
      'WMT': 'Consumer Staples',
      'PG': 'Consumer Staples',
      'KO': 'Consumer Staples',
      'XOM': 'Energy',
      'CVX': 'Energy',
      'VZ': 'Communication Services',
      'T': 'Communication Services',
    };
    
    return sectorMap[symbol] || 'Other';
  }

  private assessPortfolioRisk(analysis: PortfolioAnalysis): PortfolioRisk {
    const { riskMetrics, performanceMetrics } = analysis;
    
    let riskScore = 0;
    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    
    // Factor in volatility
    if (riskMetrics.volatility > 30) riskScore += 3;
    else if (riskMetrics.volatility > 20) riskScore += 2;
    else if (riskMetrics.volatility > 15) riskScore += 1;
    
    // Factor in concentration risk
    if (riskMetrics.concentrationRisk > 0.4) riskScore += 3;
    else if (riskMetrics.concentrationRisk > 0.25) riskScore += 2;
    else if (riskMetrics.concentrationRisk > 0.15) riskScore += 1;
    
    // Factor in beta
    if (Math.abs(performanceMetrics.beta) > 1.5) riskScore += 2;
    else if (Math.abs(performanceMetrics.beta) > 1.2) riskScore += 1;
    
    // Determine risk level
    if (riskScore >= 6) riskLevel = 'high';
    else if (riskScore >= 3) riskLevel = 'medium';
    else riskLevel = 'low';
    
    return {
      portfolioId: analysis.portfolioId,
      riskLevel,
      riskScore,
      keyRiskFactors: this.identifyKeyRiskFactors(analysis),
    };
  }

  private calculateOverallRisk(portfolioRisks: PortfolioRisk[]): { level: 'low' | 'medium' | 'high', score: number } {
    if (portfolioRisks.length === 0) return { level: 'low', score: 0 };
    
    const avgScore = portfolioRisks.reduce((sum, risk) => sum + risk.riskScore, 0) / portfolioRisks.length;
    
    let level: 'low' | 'medium' | 'high' = 'low';
    if (avgScore >= 6) level = 'high';
    else if (avgScore >= 3) level = 'medium';
    
    return { level, score: avgScore };
  }

  private identifyRiskFactors(portfolioRisks: PortfolioRisk[]): string[] {
    const factors = new Set<string>();
    
    portfolioRisks.forEach(risk => {
      risk.keyRiskFactors.forEach(factor => factors.add(factor));
    });
    
    return Array.from(factors);
  }

  private identifyKeyRiskFactors(analysis: PortfolioAnalysis): string[] {
    const factors: string[] = [];
    
    if (analysis.riskMetrics.volatility > 25) {
      factors.push('High volatility');
    }
    
    if (analysis.riskMetrics.concentrationRisk > 0.3) {
      factors.push('Poor diversification');
    }
    
    if (Math.abs(analysis.performanceMetrics.beta) > 1.5) {
      factors.push('High market sensitivity');
    }
    
    if (analysis.diversification < 0.5) {
      factors.push('Lack of diversification');
    }
    
    return factors;
  }

  private generateRiskRecommendations(portfolioRisks: PortfolioRisk[]): string[] {
    const recommendations: string[] = [];
    
    portfolioRisks.forEach(risk => {
      if (risk.riskLevel === 'high') {
        recommendations.push(`Address high risk factors in portfolio ${risk.portfolioId}`);
      }
    });
    
    return recommendations;
  }

  private calculateSectorDiversificationScore(allocation: Record<string, number>): number {
    const values = Object.values(allocation);
    const herfindahl = values.reduce((sum, v) => sum + Math.pow(v / 100, 2), 0);
    return 1 - herfindahl;
  }

  private generateRecommendationSummary(analysisResults: Record<string, any>): string {
    const portfolioCount = analysisResults.portfolioMetrics?.length || 0;
    const riskLevel = analysisResults.riskAssessment?.overallRiskLevel || 'medium';
    
    return `Analysis of ${portfolioCount} portfolio${portfolioCount !== 1 ? 's' : ''} shows ${riskLevel} risk level with recommendations for optimization.`;
  }

  private generateActionItems(recommendations: string[]): string[] {
    return recommendations.map((rec, index) => `${index + 1}. ${rec}`);
  }
}

// Type definitions for analysis-specific data structures
interface AnalysisData {
  portfolios: Portfolio[];
  marketData: MarketData[];
  benchmarkData: MarketData[];
}

interface PortfolioAnalysis {
  portfolioId: string;
  portfolioName: string;
  currentValue: number;
  totalCost: number;
  totalReturn: number;
  totalReturnPercentage: number;
  holdingCount: number;
  holdings: HoldingAnalysis[];
  riskMetrics: RiskMetrics;
  performanceMetrics: PerformanceMetrics;
  diversification: number;
  lastUpdated: Date;
}

interface HoldingAnalysis {
  symbol: string;
  quantity: number;
  averageCost: number;
  currentPrice: number;
  totalCost: number;
  currentValue: number;
  unrealizedGain: number;
  unrealizedGainPercentage: number;
  dayChange: number;
  dayChangePercentage: number;
  weight: number;
}

interface RiskAssessment {
  overallRiskLevel: 'low' | 'medium' | 'high';
  overallRiskScore: number;
  portfolioRisks: PortfolioRisk[];
  riskFactors: string[];
  recommendations: string[];
  lastAssessed: Date;
}

interface PortfolioRisk {
  portfolioId: string;
  riskLevel: 'low' | 'medium' | 'high';
  riskScore: number;
  keyRiskFactors: string[];
}

interface SectorAnalysis {
  allocation: Record<string, number>;
  diversificationScore: number;
  recommendations: string[];
  lastAnalyzed: Date;
}

interface InvestmentRecommendations {
  summary: string;
  recommendations: string[];
  priorities: RecommendationPriority[];
  actionItems: string[];
  generatedAt: Date;
}

type RecommendationPriority = 'low' | 'medium' | 'high';