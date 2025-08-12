/**
 * Advanced Financial Scenarios Examples
 * 
 * This file demonstrates advanced use cases for the Multi-Agent Financial System,
 * including complex portfolio analysis, risk management, algorithmic trading strategies,
 * and institutional-grade financial operations.
 */

import { BaseAgent } from '../../src/agents/base/BaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  AgentStateUpdate,
  PerformanceMetrics,
  RiskMetrics
} from '../../src/agents/base/AgentTypes.js';
import { AgentState, StateManager } from '../../src/graph/stateManager.js';
import { MockData } from '../../src/mock/index.js';

/**
 * Example 1: Advanced Portfolio Risk Management
 */
class RiskManagementAgent extends BaseAgent {
  constructor() {
    super({
      name: 'RiskManagementAgent',
      version: '1.0.0',
      description: 'Advanced portfolio risk analysis and management strategies',
      capabilities: [
        AgentCapability.PORTFOLIO_DATA_ACCESS,
        AgentCapability.RISK_ASSESSMENT,
        AgentCapability.FINANCIAL_ANALYSIS,
      ],
      timeout: 60000,
      retryAttempts: 3,
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.PORTFOLIO_DATA_ACCESS,
      AgentCapability.RISK_ASSESSMENT,
      AgentCapability.FINANCIAL_ANALYSIS,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    return state.portfolios && state.portfolios.length > 0;
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting advanced risk management analysis');
    
    const riskResults: Record<string, any> = {};

    try {
      // Phase 1: Value at Risk (VaR) Calculation
      this.reportProgress(15, 'Calculating Value at Risk metrics...');
      const varAnalysis = await this.calculateVaR(state.portfolios || []);
      riskResults.varAnalysis = varAnalysis;

      // Phase 2: Stress Testing
      this.reportProgress(30, 'Performing stress test scenarios...');
      const stressTests = await this.performStressTests(state.portfolios || []);
      riskResults.stressTests = stressTests;

      // Phase 3: Correlation Analysis
      this.reportProgress(45, 'Analyzing asset correlations...');
      const correlationAnalysis = await this.analyzeCorrelations(state.portfolios || []);
      riskResults.correlationAnalysis = correlationAnalysis;

      // Phase 4: Tail Risk Assessment
      this.reportProgress(60, 'Assessing tail risk exposure...');
      const tailRisk = await this.assessTailRisk(state.portfolios || []);
      riskResults.tailRisk = tailRisk;

      // Phase 5: Risk-Adjusted Performance
      this.reportProgress(75, 'Calculating risk-adjusted performance metrics...');
      const riskAdjustedMetrics = await this.calculateRiskAdjustedPerformance(state.portfolios || []);
      riskResults.riskAdjustedMetrics = riskAdjustedMetrics;

      // Phase 6: Risk Management Recommendations
      this.reportProgress(90, 'Generating risk management recommendations...');
      const recommendations = await this.generateRiskRecommendations(riskResults);
      riskResults.recommendations = recommendations;

      this.reportProgress(100, 'Risk management analysis complete');

      this.emitEvent(AgentEventType.ANALYSIS_COMPLETE, {
        type: 'risk_management',
        portfolioVar: varAnalysis.portfolioVar,
        maxDrawdown: tailRisk.maxDrawdown,
        sharpeRatio: riskAdjustedMetrics.sharpeRatio,
        recommendationCount: recommendations.length,
      });

      return {
        riskManagementResults: riskResults,
        responseData: {
          riskSummary: {
            overallRiskLevel: this.categorizeRiskLevel(varAnalysis.portfolioVar),
            keyMetrics: {
              var95: varAnalysis.portfolioVar,
              expectedShortfall: varAnalysis.expectedShortfall,
              sharpeRatio: riskAdjustedMetrics.sharpeRatio,
              maxDrawdown: tailRisk.maxDrawdown,
            },
            criticalRisks: recommendations.filter((r: any) => r.priority === 'Critical').length,
          },
        },
      };

    } catch (error) {
      const agentError = this.handleError(error, 'Risk management analysis failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  private async calculateVaR(portfolios: any[]): Promise<VaRAnalysis> {
    const results: PortfolioVaR[] = [];
    let totalValue = 0;
    let portfolioVar = 0;

    for (const portfolio of portfolios) {
      const value = portfolio.totalValue || 0;
      totalValue += value;

      // Simulate VaR calculation (simplified Monte Carlo approach)
      const volatility = this.estimatePortfolioVolatility(portfolio);
      const var95 = value * volatility * 1.645; // 95% confidence level
      const var99 = value * volatility * 2.33;  // 99% confidence level
      const expectedShortfall = var95 * 1.3; // Approximate ES

      results.push({
        portfolioId: portfolio.portfolioId,
        portfolioName: portfolio.name,
        value,
        volatility,
        var95,
        var99,
        expectedShortfall,
        confidenceLevel: 0.95,
      });

      portfolioVar += var95;
    }

    return {
      portfolioVar: Math.sqrt(portfolioVar), // Portfolio diversification effect
      expectedShortfall: portfolioVar * 1.3,
      confidenceLevel: 0.95,
      timeHorizon: 1, // 1 day
      methodology: 'Historical Simulation with Monte Carlo',
      portfolios: results,
    };
  }

  private estimatePortfolioVolatility(portfolio: any): number {
    if (!portfolio.holdings) return 0.15; // Default 15% volatility

    // Estimate based on sector diversification
    const sectorWeights: Record<string, number> = {};
    portfolio.holdings.forEach((holding: any) => {
      const marketData = MockData.store.getMarketData(holding.symbol);
      const sector = marketData?.sector || 'Technology';
      sectorWeights[sector] = (sectorWeights[sector] || 0) + (holding.weight || 0);
    });

    // Sector volatilities (historical approximations)
    const sectorVolatility: Record<string, number> = {
      'Technology': 0.25,
      'Healthcare': 0.18,
      'Financial Services': 0.20,
      'Consumer Discretionary': 0.22,
      'Consumer Staples': 0.12,
      'Energy': 0.30,
      'Materials': 0.25,
      'Industrials': 0.18,
      'Utilities': 0.14,
      'Real Estate': 0.20,
    };

    let portfolioVolatility = 0;
    Object.entries(sectorWeights).forEach(([sector, weight]) => {
      const vol = sectorVolatility[sector] || 0.20;
      portfolioVolatility += (weight / 100) ** 2 * vol ** 2;
    });

    return Math.sqrt(portfolioVolatility);
  }

  private async performStressTests(portfolios: any[]): Promise<StressTestResults> {
    const scenarios: StressScenario[] = [
      {
        name: 'Market Crash (-20%)',
        description: 'Broad market decline of 20%',
        marketShock: -0.20,
        sectorImpacts: {
          'Technology': -0.25,
          'Financial Services': -0.30,
          'Energy': -0.35,
          'Consumer Discretionary': -0.25,
          'Healthcare': -0.10,
          'Consumer Staples': -0.08,
          'Utilities': -0.05,
        }
      },
      {
        name: 'Tech Bubble Burst',
        description: 'Technology sector crash (-40%)',
        marketShock: -0.05,
        sectorImpacts: {
          'Technology': -0.40,
          'Communication Services': -0.30,
          'Consumer Discretionary': -0.15,
        }
      },
      {
        name: 'Interest Rate Spike',
        description: 'Federal funds rate increases by 200 bps',
        marketShock: -0.08,
        sectorImpacts: {
          'Real Estate': -0.25,
          'Utilities': -0.20,
          'Financial Services': 0.10, // Banks benefit
          'Technology': -0.15,
        }
      },
      {
        name: 'Inflation Surge',
        description: 'Inflation rises to 8%',
        marketShock: -0.12,
        sectorImpacts: {
          'Energy': 0.15,
          'Materials': 0.10,
          'Consumer Staples': -0.05,
          'Technology': -0.20,
          'Real Estate': 0.05,
        }
      }
    ];

    const results: StressTestResult[] = [];

    for (const scenario of scenarios) {
      let totalImpact = 0;
      let totalValue = 0;

      for (const portfolio of portfolios) {
        let portfolioImpact = 0;
        const portfolioValue = portfolio.totalValue || 0;
        totalValue += portfolioValue;

        if (portfolio.holdings) {
          for (const holding of portfolio.holdings) {
            const marketData = MockData.store.getMarketData(holding.symbol);
            const sector = marketData?.sector || 'Technology';
            const sectorImpact = scenario.sectorImpacts[sector] || scenario.marketShock;
            const holdingValue = holding.marketValue || 0;
            portfolioImpact += holdingValue * sectorImpact;
          }
        }

        totalImpact += portfolioImpact;
      }

      results.push({
        scenario: scenario.name,
        description: scenario.description,
        totalValue,
        absoluteImpact: totalImpact,
        percentageImpact: totalValue > 0 ? (totalImpact / totalValue) * 100 : 0,
        recoveryTimeEstimate: Math.abs(totalImpact / totalValue) * 18, // Months to recover
      });
    }

    return {
      scenarios: results,
      worstCase: results.reduce((worst, current) => 
        current.absoluteImpact < worst.absoluteImpact ? current : worst
      ),
      averageImpact: results.reduce((sum, r) => sum + r.percentageImpact, 0) / results.length,
    };
  }

  private async analyzeCorrelations(portfolios: any[]): Promise<CorrelationAnalysis> {
    // Simulate correlation matrix for major asset classes
    const assetClasses = ['Stocks', 'Bonds', 'Real Estate', 'Commodities', 'Cash'];
    const correlations: Record<string, Record<string, number>> = {};

    // Populate correlation matrix (simplified example)
    assetClasses.forEach(asset1 => {
      correlations[asset1] = {};
      assetClasses.forEach(asset2 => {
        if (asset1 === asset2) {
          correlations[asset1][asset2] = 1.0;
        } else {
          // Simulate realistic correlations
          let correlation = 0;
          if ((asset1 === 'Stocks' && asset2 === 'Real Estate') || 
              (asset1 === 'Real Estate' && asset2 === 'Stocks')) {
            correlation = 0.6;
          } else if ((asset1 === 'Stocks' && asset2 === 'Bonds') || 
                     (asset1 === 'Bonds' && asset2 === 'Stocks')) {
            correlation = -0.2;
          } else if (asset2 === 'Cash') {
            correlation = 0.1;
          } else {
            correlation = 0.3 + (Math.random() - 0.5) * 0.4;
          }
          correlations[asset1][asset2] = correlation;
        }
      });
    });

    // Analyze portfolio diversification
    const diversificationMetrics = this.calculateDiversificationMetrics(portfolios);

    return {
      correlationMatrix: correlations,
      diversificationRatio: diversificationMetrics.diversificationRatio,
      concentrationRisk: diversificationMetrics.concentrationRisk,
      effectiveNumberOfPositions: diversificationMetrics.effectiveNumberOfPositions,
      recommendations: this.generateDiversificationRecommendations(diversificationMetrics),
    };
  }

  private calculateDiversificationMetrics(portfolios: any[]): DiversificationMetrics {
    let totalHoldings = 0;
    let weightedVariance = 0;
    const sectorConcentration: Record<string, number> = {};

    portfolios.forEach(portfolio => {
      if (portfolio.holdings) {
        portfolio.holdings.forEach((holding: any) => {
          totalHoldings++;
          const weight = holding.weight || 0;
          weightedVariance += (weight / 100) ** 2;

          const marketData = MockData.store.getMarketData(holding.symbol);
          const sector = marketData?.sector || 'Technology';
          sectorConcentration[sector] = (sectorConcentration[sector] || 0) + (weight || 0);
        });
      }
    });

    const effectiveNumberOfPositions = totalHoldings > 0 ? 1 / weightedVariance : 0;
    const maxConcentration = Math.max(...Object.values(sectorConcentration));
    const diversificationRatio = effectiveNumberOfPositions / Math.max(totalHoldings, 1);

    return {
      totalPositions: totalHoldings,
      effectiveNumberOfPositions,
      diversificationRatio,
      concentrationRisk: maxConcentration,
      sectorConcentration,
    };
  }

  private generateDiversificationRecommendations(metrics: DiversificationMetrics): string[] {
    const recommendations: string[] = [];

    if (metrics.diversificationRatio < 0.3) {
      recommendations.push('Portfolio is highly concentrated. Consider adding more diversified positions.');
    }

    if (metrics.concentrationRisk > 30) {
      recommendations.push(`High sector concentration risk (${metrics.concentrationRisk.toFixed(1)}%). Reduce exposure to dominant sectors.`);
    }

    if (metrics.effectiveNumberOfPositions < 10) {
      recommendations.push('Consider increasing the number of effective positions for better diversification.');
    }

    return recommendations;
  }

  private async assessTailRisk(portfolios: any[]): Promise<TailRiskAnalysis> {
    // Simulate tail risk metrics
    const totalValue = portfolios.reduce((sum, p) => sum + (p.totalValue || 0), 0);
    
    // Estimate maximum drawdown based on portfolio composition
    const avgVolatility = portfolios.reduce((sum, p) => sum + this.estimatePortfolioVolatility(p), 0) / portfolios.length;
    const maxDrawdown = avgVolatility * 2.5; // Simplified estimation
    
    return {
      maxDrawdown: maxDrawdown * 100, // Convert to percentage
      timeToRecovery: maxDrawdown * 24, // Months
      tailRiskRatio: avgVolatility / 0.15, // Relative to market average
      extremeEventProbability: Math.min(avgVolatility * 100, 5), // Max 5%
      downwardDeviation: avgVolatility * 0.7,
    };
  }

  private async calculateRiskAdjustedPerformance(portfolios: any[]): Promise<RiskAdjustedMetrics> {
    let totalValue = 0;
    let weightedReturn = 0;
    let weightedVolatility = 0;

    portfolios.forEach(portfolio => {
      const value = portfolio.totalValue || 0;
      const returns = (portfolio.totalReturnPercent || 0) / 100;
      const volatility = this.estimatePortfolioVolatility(portfolio);
      
      totalValue += value;
      weightedReturn += returns * value;
      weightedVolatility += volatility * value;
    });

    if (totalValue === 0) {
      return {
        sharpeRatio: 0,
        sortinoRatio: 0,
        calmarRatio: 0,
        informationRatio: 0,
        treynorRatio: 0,
        beta: 1,
        alpha: 0,
        trackingError: 0,
      };
    }

    const avgReturn = weightedReturn / totalValue;
    const avgVolatility = weightedVolatility / totalValue;
    const riskFreeRate = 0.02; // 2% risk-free rate

    return {
      sharpeRatio: avgVolatility > 0 ? (avgReturn - riskFreeRate) / avgVolatility : 0,
      sortinoRatio: avgVolatility > 0 ? (avgReturn - riskFreeRate) / (avgVolatility * 0.7) : 0, // Simplified
      calmarRatio: avgReturn / (avgVolatility * 2.5), // Using estimated max drawdown
      informationRatio: 0.5 + Math.random() * 0.5, // Simulate vs benchmark
      treynorRatio: (avgReturn - riskFreeRate) / 1.0, // Assuming beta = 1
      beta: 0.8 + Math.random() * 0.4, // Beta between 0.8 and 1.2
      alpha: avgReturn - (riskFreeRate + 1.0 * (0.08 - riskFreeRate)), // Market return = 8%
      trackingError: avgVolatility * 0.3,
    };
  }

  private async generateRiskRecommendations(riskResults: any): Promise<RiskRecommendation[]> {
    const recommendations: RiskRecommendation[] = [];
    
    // VaR-based recommendations
    if (riskResults.varAnalysis.portfolioVar > 100000) { // > $100k VaR
      recommendations.push({
        priority: 'High',
        category: 'Value at Risk',
        recommendation: 'Reduce position sizes or add hedging instruments',
        rationale: `Portfolio VaR of $${(riskResults.varAnalysis.portfolioVar / 1000).toFixed(0)}k exceeds recommended limits`,
        timeframe: '1-2 weeks',
        estimatedImpact: 'Could reduce VaR by 20-30%',
      });
    }

    // Stress test recommendations
    if (riskResults.stressTests.worstCase.percentageImpact < -25) {
      recommendations.push({
        priority: 'Critical',
        category: 'Stress Testing',
        recommendation: 'Implement tail risk hedging strategy',
        rationale: `Worst-case scenario shows ${riskResults.stressTests.worstCase.percentageImpact.toFixed(1)}% potential loss`,
        timeframe: 'Immediate',
        estimatedImpact: 'Could limit losses to -15% in stress scenarios',
      });
    }

    // Correlation recommendations
    if (riskResults.correlationAnalysis.concentrationRisk > 30) {
      recommendations.push({
        priority: 'Medium',
        category: 'Diversification',
        recommendation: 'Reduce sector concentration risk',
        rationale: `${riskResults.correlationAnalysis.concentrationRisk.toFixed(1)}% concentration in single sector creates correlation risk`,
        timeframe: '1-3 months',
        estimatedImpact: 'Improved diversification ratio by 40%',
      });
    }

    // Risk-adjusted performance recommendations
    if (riskResults.riskAdjustedMetrics.sharpeRatio < 0.5) {
      recommendations.push({
        priority: 'Medium',
        category: 'Risk-Adjusted Returns',
        recommendation: 'Optimize risk-return profile',
        rationale: `Sharpe ratio of ${riskResults.riskAdjustedMetrics.sharpeRatio.toFixed(2)} indicates suboptimal risk-adjusted returns`,
        timeframe: '3-6 months',
        estimatedImpact: 'Target Sharpe ratio improvement to >0.8',
      });
    }

    return recommendations;
  }

  private categorizeRiskLevel(var95: number): 'Low' | 'Medium' | 'High' | 'Critical' {
    if (var95 < 10000) return 'Low';
    if (var95 < 50000) return 'Medium';
    if (var95 < 100000) return 'High';
    return 'Critical';
  }
}

/**
 * Example 2: Algorithmic Trading Strategy Agent
 */
class AlgorithmicTradingAgent extends BaseAgent {
  constructor() {
    super({
      name: 'AlgorithmicTradingAgent',
      version: '1.0.0',
      description: 'Advanced algorithmic trading strategies and signal generation',
      capabilities: [
        AgentCapability.MARKET_DATA_ACCESS,
        AgentCapability.TREND_ANALYSIS,
        AgentCapability.ORDER_EXECUTION,
      ],
      timeout: 90000,
      retryAttempts: 3,
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.MARKET_DATA_ACCESS,
      AgentCapability.TREND_ANALYSIS,
      AgentCapability.ORDER_EXECUTION,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    return true; // Can work with any market conditions
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting algorithmic trading analysis');
    
    const tradingResults: Record<string, any> = {};

    try {
      // Phase 1: Market Data Collection and Processing
      this.reportProgress(15, 'Collecting and processing market data...');
      const marketData = await this.collectMarketData();
      tradingResults.marketData = marketData;

      // Phase 2: Technical Signal Generation
      this.reportProgress(30, 'Generating technical trading signals...');
      const technicalSignals = await this.generateTechnicalSignals(marketData);
      tradingResults.technicalSignals = technicalSignals;

      // Phase 3: Quantitative Strategy Execution
      this.reportProgress(50, 'Executing quantitative strategies...');
      const quantStrategies = await this.executeQuantitativeStrategies(marketData);
      tradingResults.quantStrategies = quantStrategies;

      // Phase 4: Risk Management and Position Sizing
      this.reportProgress(70, 'Calculating optimal position sizes...');
      const positionSizing = await this.calculatePositionSizing(technicalSignals, quantStrategies);
      tradingResults.positionSizing = positionSizing;

      // Phase 5: Trade Execution Recommendations
      this.reportProgress(90, 'Generating trade execution recommendations...');
      const tradeRecommendations = await this.generateTradeRecommendations(tradingResults);
      tradingResults.tradeRecommendations = tradeRecommendations;

      this.reportProgress(100, 'Algorithmic trading analysis complete');

      this.emitEvent(AgentEventType.ANALYSIS_COMPLETE, {
        type: 'algorithmic_trading',
        signalCount: technicalSignals.signals.length,
        buySignals: technicalSignals.signals.filter((s: any) => s.action === 'BUY').length,
        sellSignals: technicalSignals.signals.filter((s: any) => s.action === 'SELL').length,
        averageConfidence: technicalSignals.signals.reduce((sum: number, s: any) => sum + s.confidence, 0) / technicalSignals.signals.length,
      });

      return {
        algorithmicTradingResults: tradingResults,
        responseData: {
          tradingSummary: {
            totalSignals: technicalSignals.signals.length,
            highConfidenceSignals: technicalSignals.signals.filter((s: any) => s.confidence > 0.8).length,
            recommendedTrades: tradeRecommendations.length,
            totalPositionValue: positionSizing.totalPositionValue,
            riskLevel: positionSizing.overallRisk,
          },
        },
      };

    } catch (error) {
      const agentError = this.handleError(error, 'Algorithmic trading analysis failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  private async collectMarketData(): Promise<AlgorithmicMarketData> {
    // Get market data for top liquid stocks
    const symbols = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA', 'JPM', 'V', 'UNH'];
    const marketData: any[] = [];

    for (const symbol of symbols) {
      const data = MockData.store.getMarketData(symbol);
      if (data) {
        // Enhance with additional technical data
        const technicalData = this.generateTechnicalIndicators(data);
        marketData.push({
          ...data,
          technical: technicalData,
        });
      }
    }

    return {
      timestamp: new Date(),
      symbols: marketData.map(d => d.symbol),
      data: marketData,
      marketCondition: this.assessMarketCondition(marketData),
      volatilityRegime: this.assessVolatilityRegime(marketData),
    };
  }

  private generateTechnicalIndicators(marketData: any): TechnicalIndicators {
    // Simulate technical indicators
    const price = marketData.currentPrice;
    
    return {
      sma20: price * (0.98 + Math.random() * 0.04), // Within 2% of current price
      sma50: price * (0.95 + Math.random() * 0.10),
      ema12: price * (0.99 + Math.random() * 0.02),
      ema26: price * (0.97 + Math.random() * 0.06),
      rsi: Math.random() * 100,
      macd: (Math.random() - 0.5) * 2,
      macdSignal: (Math.random() - 0.5) * 2,
      macdHistogram: (Math.random() - 0.5),
      bollingerUpper: price * 1.1,
      bollingerLower: price * 0.9,
      bollingerPercent: Math.random(),
      atr: price * (0.02 + Math.random() * 0.03), // 2-5% ATR
      adx: Math.random() * 100,
      stochK: Math.random() * 100,
      stochD: Math.random() * 100,
      williamsR: -Math.random() * 100,
      cci: (Math.random() - 0.5) * 400,
    };
  }

  private assessMarketCondition(marketData: any[]): 'Bullish' | 'Bearish' | 'Sideways' {
    const positiveTrends = marketData.filter(d => d.dayChangePercent > 0).length;
    const ratio = positiveTrends / marketData.length;
    
    if (ratio > 0.6) return 'Bullish';
    if (ratio < 0.4) return 'Bearish';
    return 'Sideways';
  }

  private assessVolatilityRegime(marketData: any[]): 'Low' | 'Medium' | 'High' {
    const avgVolatility = marketData.reduce((sum, d) => {
      const vol = Math.abs(d.dayChangePercent);
      return sum + vol;
    }, 0) / marketData.length;

    if (avgVolatility < 1) return 'Low';
    if (avgVolatility < 3) return 'Medium';
    return 'High';
  }

  private async generateTechnicalSignals(marketData: AlgorithmicMarketData): Promise<TechnicalSignalResults> {
    const signals: TradingSignal[] = [];

    for (const stock of marketData.data) {
      const signal = this.analyzeTechnicalSignal(stock);
      if (signal) {
        signals.push(signal);
      }
    }

    return {
      signals,
      signalSummary: {
        totalSignals: signals.length,
        buySignals: signals.filter(s => s.action === 'BUY').length,
        sellSignals: signals.filter(s => s.action === 'SELL').length,
        averageConfidence: signals.reduce((sum, s) => sum + s.confidence, 0) / signals.length,
      },
      marketCondition: marketData.marketCondition,
      volatilityRegime: marketData.volatilityRegime,
    };
  }

  private analyzeTechnicalSignal(stock: any): TradingSignal | null {
    const tech = stock.technical;
    const price = stock.currentPrice;
    
    let score = 0;
    const signals: string[] = [];
    
    // Moving Average Signals
    if (tech.ema12 > tech.ema26) {
      score += 15;
      signals.push('EMA12 > EMA26 (Bullish)');
    } else {
      score -= 15;
      signals.push('EMA12 < EMA26 (Bearish)');
    }

    if (price > tech.sma20) {
      score += 10;
      signals.push('Price > SMA20');
    } else {
      score -= 10;
      signals.push('Price < SMA20');
    }

    // RSI Signals
    if (tech.rsi < 30) {
      score += 20;
      signals.push('RSI Oversold');
    } else if (tech.rsi > 70) {
      score -= 20;
      signals.push('RSI Overbought');
    }

    // MACD Signals
    if (tech.macd > tech.macdSignal && tech.macd > 0) {
      score += 15;
      signals.push('MACD Bullish Crossover');
    } else if (tech.macd < tech.macdSignal && tech.macd < 0) {
      score -= 15;
      signals.push('MACD Bearish Crossover');
    }

    // Bollinger Band Signals
    if (tech.bollingerPercent < 0.1) {
      score += 12;
      signals.push('Bollinger Band Squeeze');
    } else if (tech.bollingerPercent > 0.9) {
      score -= 12;
      signals.push('Bollinger Band Extension');
    }

    // Determine action and confidence
    let action: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
    if (score >= 25) action = 'BUY';
    else if (score <= -25) action = 'SELL';

    if (action === 'HOLD') return null;

    const confidence = Math.min(Math.abs(score) / 50, 1); // Normalize to 0-1

    return {
      symbol: stock.symbol,
      action,
      confidence,
      score,
      signals,
      currentPrice: price,
      targetPrice: action === 'BUY' ? price * 1.05 : price * 0.95,
      stopLoss: action === 'BUY' ? price * 0.97 : price * 1.03,
      timeframe: '1-5 days',
    };
  }

  private async executeQuantitativeStrategies(marketData: AlgorithmicMarketData): Promise<QuantitativeStrategyResults> {
    const strategies: QuantStrategy[] = [];

    // Mean Reversion Strategy
    const meanReversionResults = await this.executeMeanReversionStrategy(marketData);
    strategies.push(meanReversionResults);

    // Momentum Strategy
    const momentumResults = await this.executeMomentumStrategy(marketData);
    strategies.push(momentumResults);

    // Statistical Arbitrage
    const statArbResults = await this.executeStatisticalArbitrage(marketData);
    strategies.push(statArbResults);

    return {
      strategies,
      combinedScore: strategies.reduce((sum, s) => sum + s.score, 0) / strategies.length,
      recommendedStrategy: strategies.reduce((best, current) => 
        current.score > best.score ? current : best
      ),
    };
  }

  private async executeMeanReversionStrategy(marketData: AlgorithmicMarketData): Promise<QuantStrategy> {
    const signals: any[] = [];
    
    marketData.data.forEach(stock => {
      const tech = stock.technical;
      const price = stock.currentPrice;
      
      // Calculate z-score relative to moving average
      const zScore = (price - tech.sma20) / (tech.atr || 1);
      
      if (Math.abs(zScore) > 2) { // More than 2 standard deviations
        signals.push({
          symbol: stock.symbol,
          zScore,
          action: zScore > 0 ? 'SELL' : 'BUY',
          confidence: Math.min(Math.abs(zScore) / 3, 1),
        });
      }
    });

    return {
      name: 'Mean Reversion',
      description: 'Identifies stocks that have moved too far from their mean',
      score: signals.length > 0 ? signals.reduce((sum, s) => sum + s.confidence, 0) / signals.length : 0,
      signals,
      performance: {
        expectedReturn: 0.02 + Math.random() * 0.03, // 2-5% expected return
        volatility: 0.08 + Math.random() * 0.04, // 8-12% volatility
        sharpeRatio: 0.5 + Math.random() * 0.7,
        maxDrawdown: 0.05 + Math.random() * 0.10,
      },
    };
  }

  private async executeMomentumStrategy(marketData: AlgorithmicMarketData): Promise<QuantStrategy> {
    const signals: any[] = [];
    
    marketData.data.forEach(stock => {
      const tech = stock.technical;
      const momentumScore = (tech.rsi - 50) / 50 + (tech.macd || 0);
      
      if (Math.abs(momentumScore) > 0.5) {
        signals.push({
          symbol: stock.symbol,
          momentumScore,
          action: momentumScore > 0 ? 'BUY' : 'SELL',
          confidence: Math.min(Math.abs(momentumScore), 1),
        });
      }
    });

    return {
      name: 'Momentum',
      description: 'Follows trending stocks with strong price momentum',
      score: signals.length > 0 ? signals.reduce((sum, s) => sum + s.confidence, 0) / signals.length : 0,
      signals,
      performance: {
        expectedReturn: 0.04 + Math.random() * 0.06, // 4-10% expected return
        volatility: 0.12 + Math.random() * 0.08, // 12-20% volatility
        sharpeRatio: 0.3 + Math.random() * 0.5,
        maxDrawdown: 0.08 + Math.random() * 0.15,
      },
    };
  }

  private async executeStatisticalArbitrage(marketData: AlgorithmicMarketData): Promise<QuantStrategy> {
    // Simplified statistical arbitrage - look for correlation breaks
    const signals: any[] = [];
    const techStocks = marketData.data.filter(d => d.sector === 'Technology');
    
    if (techStocks.length >= 2) {
      // Find pairs with historical correlation
      for (let i = 0; i < techStocks.length - 1; i++) {
        const stock1 = techStocks[i];
        const stock2 = techStocks[i + 1];
        
        const spread = stock1.dayChangePercent - stock2.dayChangePercent;
        
        if (Math.abs(spread) > 3) { // 3% spread
          signals.push({
            pair: [stock1.symbol, stock2.symbol],
            spread,
            action: spread > 0 ? `SELL ${stock1.symbol}, BUY ${stock2.symbol}` : `BUY ${stock1.symbol}, SELL ${stock2.symbol}`,
            confidence: Math.min(Math.abs(spread) / 5, 1),
          });
        }
      }
    }

    return {
      name: 'Statistical Arbitrage',
      description: 'Exploits temporary price differences between correlated securities',
      score: signals.length > 0 ? signals.reduce((sum, s) => sum + s.confidence, 0) / signals.length : 0,
      signals,
      performance: {
        expectedReturn: 0.01 + Math.random() * 0.02, // 1-3% expected return
        volatility: 0.03 + Math.random() * 0.02, // 3-5% volatility
        sharpeRatio: 1.0 + Math.random() * 0.5,
        maxDrawdown: 0.02 + Math.random() * 0.03,
      },
    };
  }

  private async calculatePositionSizing(technicalSignals: TechnicalSignalResults, quantStrategies: QuantitativeStrategyResults): Promise<PositionSizingResults> {
    const positions: PositionSize[] = [];
    let totalValue = 0;
    const riskPerTrade = 0.02; // 2% risk per trade

    // Combine signals from technical and quantitative analysis
    const allSignals = [
      ...technicalSignals.signals,
      ...quantStrategies.strategies.flatMap(s => s.signals)
    ];

    allSignals.forEach(signal => {
      if (signal.confidence > 0.6) { // Only high confidence signals
        const basePosition = 10000; // $10,000 base position
        const confidenceMultiplier = signal.confidence;
        const volatilityAdjustment = 1 / (1 + (signal.atr || 0.02) * 50); // Reduce size for high volatility
        
        const positionSize = basePosition * confidenceMultiplier * volatilityAdjustment;
        
        positions.push({
          symbol: signal.symbol,
          action: signal.action,
          positionSize,
          confidence: signal.confidence,
          riskAmount: positionSize * riskPerTrade,
          stopLoss: signal.stopLoss || 0,
          targetProfit: signal.targetPrice || 0,
        });
        
        totalValue += positionSize;
      }
    });

    const overallRisk = this.calculateOverallRisk(positions);

    return {
      positions,
      totalPositionValue: totalValue,
      averagePositionSize: positions.length > 0 ? totalValue / positions.length : 0,
      overallRisk,
      riskMetrics: {
        totalRiskAmount: positions.reduce((sum, p) => sum + p.riskAmount, 0),
        maxSingleRisk: Math.max(...positions.map(p => p.riskAmount)),
        riskConcentration: this.calculateRiskConcentration(positions),
      },
    };
  }

  private calculateOverallRisk(positions: PositionSize[]): 'Low' | 'Medium' | 'High' {
    const totalRisk = positions.reduce((sum, p) => sum + p.riskAmount, 0);
    const portfolioValue = 1000000; // Assume $1M portfolio
    const riskPercentage = (totalRisk / portfolioValue) * 100;
    
    if (riskPercentage < 5) return 'Low';
    if (riskPercentage < 10) return 'Medium';
    return 'High';
  }

  private calculateRiskConcentration(positions: PositionSize[]): number {
    if (positions.length === 0) return 0;
    const maxRisk = Math.max(...positions.map(p => p.riskAmount));
    const totalRisk = positions.reduce((sum, p) => sum + p.riskAmount, 0);
    return totalRisk > 0 ? (maxRisk / totalRisk) * 100 : 0;
  }

  private async generateTradeRecommendations(tradingResults: any): Promise<TradeRecommendation[]> {
    const recommendations: TradeRecommendation[] = [];
    
    if (tradingResults.positionSizing && tradingResults.positionSizing.positions) {
      tradingResults.positionSizing.positions.forEach((position: PositionSize) => {
        recommendations.push({
          symbol: position.symbol,
          action: position.action,
          quantity: Math.floor(position.positionSize / 100), // Assuming $100 per share average
          orderType: position.confidence > 0.8 ? 'market' : 'limit',
          limitPrice: position.confidence > 0.8 ? undefined : position.targetProfit * 0.99,
          stopLoss: position.stopLoss,
          targetPrice: position.targetProfit,
          confidence: position.confidence,
          timeframe: '1-5 days',
          rationale: `Technical analysis confidence: ${(position.confidence * 100).toFixed(1)}%`,
          riskAmount: position.riskAmount,
        });
      });
    }

    return recommendations.sort((a, b) => b.confidence - a.confidence);
  }
}

/**
 * Example 3: Advanced Portfolio Optimization
 */
export async function executeAdvancedRiskManagement() {
  console.log('=== Advanced Risk Management Analysis ===');
  
  // Setup comprehensive portfolio data
  await MockData.generateSampleData({
    userCount: 2,
    stockCount: 50,
    portfoliosPerUser: 3,
    transactionsPerPortfolio: 30,
    alertsPerUser: 5,
    historicalDays: 90,
    includeMarketAlerts: true,
  });

  const testUser = await MockData.getTestUser();
  const portfolios = await MockData.getTestUserPortfolios();

  let state = StateManager.createInitialState(
    'risk-req-001',
    'portfolio_analysis',
    'Perform comprehensive risk management analysis with advanced metrics',
    testUser.userId
  );

  state = StateManager.setUserData(state, testUser, portfolios);

  console.log('Executing advanced risk management analysis...');
  
  const riskAgent = new RiskManagementAgent();
  const riskResult = await riskAgent.execute(state);

  console.log('Risk Management Results:', {
    hasResults: !!(riskResult as any).riskManagementResults,
    overallRiskLevel: (riskResult as any).responseData?.riskSummary?.overallRiskLevel,
    var95: `$${((riskResult as any).responseData?.riskSummary?.keyMetrics?.var95 / 1000 || 0).toFixed(0)}k`,
    sharpeRatio: (riskResult as any).responseData?.riskSummary?.keyMetrics?.sharpeRatio?.toFixed(2),
    maxDrawdown: `${((riskResult as any).responseData?.riskSummary?.keyMetrics?.maxDrawdown || 0).toFixed(1)}%`,
    criticalRisks: (riskResult as any).responseData?.riskSummary?.criticalRisks,
  });

  // Show detailed analysis
  if ((riskResult as any).riskManagementResults) {
    const results = (riskResult as any).riskManagementResults;
    
    console.log('\nDetailed Risk Analysis:');
    if (results.stressTests) {
      console.log('Stress Test Results:');
      console.log(`  Worst Case: ${results.stressTests.worstCase.scenario}`);
      console.log(`  Impact: ${results.stressTests.worstCase.percentageImpact.toFixed(1)}%`);
      console.log(`  Recovery Time: ${results.stressTests.worstCase.recoveryTimeEstimate.toFixed(0)} months`);
    }
    
    if (results.correlationAnalysis) {
      console.log('\nDiversification Metrics:');
      console.log(`  Diversification Ratio: ${results.correlationAnalysis.diversificationRatio.toFixed(2)}`);
      console.log(`  Concentration Risk: ${results.correlationAnalysis.concentrationRisk.toFixed(1)}%`);
      console.log(`  Effective Positions: ${results.correlationAnalysis.effectiveNumberOfPositions.toFixed(1)}`);
    }

    if (results.recommendations) {
      console.log('\nTop Risk Recommendations:');
      results.recommendations.slice(0, 3).forEach((rec: any, index: number) => {
        console.log(`  ${index + 1}. [${rec.priority}] ${rec.recommendation}`);
        console.log(`     ${rec.rationale}`);
        console.log(`     Timeframe: ${rec.timeframe}`);
      });
    }
  }
}

/**
 * Example 4: Algorithmic Trading Strategies
 */
export async function executeAlgorithmicTradingAnalysis() {
  console.log('\n=== Algorithmic Trading Analysis ===');
  
  // Generate market data
  await MockData.generateSampleData({
    userCount: 1,
    stockCount: 20,
    portfoliosPerUser: 1,
    transactionsPerPortfolio: 10,
    alertsPerUser: 2,
    historicalDays: 30,
    includeMarketAlerts: true,
  });

  const testUser = await MockData.getTestUser();
  
  let state = StateManager.createInitialState(
    'algo-req-001',
    'general_inquiry',
    'Generate algorithmic trading signals and strategies for current market conditions',
    testUser.userId
  );

  console.log('Executing algorithmic trading analysis...');
  
  const algoAgent = new AlgorithmicTradingAgent();
  const algoResult = await algoAgent.execute(state);

  console.log('Algorithmic Trading Results:', {
    hasResults: !!(algoResult as any).algorithmicTradingResults,
    totalSignals: (algoResult as any).responseData?.tradingSummary?.totalSignals,
    highConfidenceSignals: (algoResult as any).responseData?.tradingSummary?.highConfidenceSignals,
    recommendedTrades: (algoResult as any).responseData?.tradingSummary?.recommendedTrades,
    totalPositionValue: `$${((algoResult as any).responseData?.tradingSummary?.totalPositionValue / 1000 || 0).toFixed(0)}k`,
    riskLevel: (algoResult as any).responseData?.tradingSummary?.riskLevel,
  });

  // Show detailed results
  if ((algoResult as any).algorithmicTradingResults) {
    const results = (algoResult as any).algorithmicTradingResults;
    
    console.log('\nDetailed Trading Analysis:');
    if (results.technicalSignals) {
      console.log('Technical Signals:');
      console.log(`  Market Condition: ${results.technicalSignals.marketCondition}`);
      console.log(`  Volatility Regime: ${results.technicalSignals.volatilityRegime}`);
      console.log(`  Buy Signals: ${results.technicalSignals.signalSummary.buySignals}`);
      console.log(`  Sell Signals: ${results.technicalSignals.signalSummary.sellSignals}`);
      console.log(`  Average Confidence: ${(results.technicalSignals.signalSummary.averageConfidence * 100).toFixed(1)}%`);
    }

    if (results.quantStrategies) {
      console.log('\nQuantitative Strategies:');
      results.quantStrategies.strategies.forEach((strategy: any) => {
        console.log(`  ${strategy.name}: Score ${strategy.score.toFixed(2)}`);
        console.log(`    Expected Return: ${(strategy.performance.expectedReturn * 100).toFixed(1)}%`);
        console.log(`    Sharpe Ratio: ${strategy.performance.sharpeRatio.toFixed(2)}`);
        console.log(`    Signals: ${strategy.signals.length}`);
      });
    }

    if (results.tradeRecommendations) {
      console.log('\nTop Trade Recommendations:');
      results.tradeRecommendations.slice(0, 5).forEach((trade: any, index: number) => {
        console.log(`  ${index + 1}. ${trade.action} ${trade.symbol}`);
        console.log(`     Confidence: ${(trade.confidence * 100).toFixed(1)}%`);
        console.log(`     Target: $${trade.targetPrice?.toFixed(2) || 'N/A'}`);
        console.log(`     Stop Loss: $${trade.stopLoss?.toFixed(2) || 'N/A'}`);
      });
    }
  }
}

/**
 * Main execution function for advanced scenarios
 */
export async function runAdvancedScenariosExamples() {
  console.log('🚀 Multi-Agent Financial System - Advanced Scenarios Examples\n');
  
  try {
    await executeAdvancedRiskManagement();
    await executeAlgorithmicTradingAnalysis();
    
    console.log('\n✅ All advanced scenario examples completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Advanced scenario examples failed:', error);
  } finally {
    // Cleanup
    MockData.clearAll();
  }
}

// Type definitions for advanced scenarios
interface VaRAnalysis {
  portfolioVar: number;
  expectedShortfall: number;
  confidenceLevel: number;
  timeHorizon: number;
  methodology: string;
  portfolios: PortfolioVaR[];
}

interface PortfolioVaR {
  portfolioId: string;
  portfolioName: string;
  value: number;
  volatility: number;
  var95: number;
  var99: number;
  expectedShortfall: number;
  confidenceLevel: number;
}

interface StressTestResults {
  scenarios: StressTestResult[];
  worstCase: StressTestResult;
  averageImpact: number;
}

interface StressTestResult {
  scenario: string;
  description: string;
  totalValue: number;
  absoluteImpact: number;
  percentageImpact: number;
  recoveryTimeEstimate: number;
}

interface StressScenario {
  name: string;
  description: string;
  marketShock: number;
  sectorImpacts: Record<string, number>;
}

interface CorrelationAnalysis {
  correlationMatrix: Record<string, Record<string, number>>;
  diversificationRatio: number;
  concentrationRisk: number;
  effectiveNumberOfPositions: number;
  recommendations: string[];
}

interface DiversificationMetrics {
  totalPositions: number;
  effectiveNumberOfPositions: number;
  diversificationRatio: number;
  concentrationRisk: number;
  sectorConcentration: Record<string, number>;
}

interface TailRiskAnalysis {
  maxDrawdown: number;
  timeToRecovery: number;
  tailRiskRatio: number;
  extremeEventProbability: number;
  downwardDeviation: number;
}

interface RiskAdjustedMetrics {
  sharpeRatio: number;
  sortinoRatio: number;
  calmarRatio: number;
  informationRatio: number;
  treynorRatio: number;
  beta: number;
  alpha: number;
  trackingError: number;
}

interface RiskRecommendation {
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  category: string;
  recommendation: string;
  rationale: string;
  timeframe: string;
  estimatedImpact: string;
}

interface AlgorithmicMarketData {
  timestamp: Date;
  symbols: string[];
  data: any[];
  marketCondition: 'Bullish' | 'Bearish' | 'Sideways';
  volatilityRegime: 'Low' | 'Medium' | 'High';
}

interface TechnicalIndicators {
  sma20: number;
  sma50: number;
  ema12: number;
  ema26: number;
  rsi: number;
  macd: number;
  macdSignal: number;
  macdHistogram: number;
  bollingerUpper: number;
  bollingerLower: number;
  bollingerPercent: number;
  atr: number;
  adx: number;
  stochK: number;
  stochD: number;
  williamsR: number;
  cci: number;
}

interface TechnicalSignalResults {
  signals: TradingSignal[];
  signalSummary: {
    totalSignals: number;
    buySignals: number;
    sellSignals: number;
    averageConfidence: number;
  };
  marketCondition: 'Bullish' | 'Bearish' | 'Sideways';
  volatilityRegime: 'Low' | 'Medium' | 'High';
}

interface TradingSignal {
  symbol: string;
  action: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  score: number;
  signals: string[];
  currentPrice: number;
  targetPrice: number;
  stopLoss: number;
  timeframe: string;
}

interface QuantitativeStrategyResults {
  strategies: QuantStrategy[];
  combinedScore: number;
  recommendedStrategy: QuantStrategy;
}

interface QuantStrategy {
  name: string;
  description: string;
  score: number;
  signals: any[];
  performance: {
    expectedReturn: number;
    volatility: number;
    sharpeRatio: number;
    maxDrawdown: number;
  };
}

interface PositionSizingResults {
  positions: PositionSize[];
  totalPositionValue: number;
  averagePositionSize: number;
  overallRisk: 'Low' | 'Medium' | 'High';
  riskMetrics: {
    totalRiskAmount: number;
    maxSingleRisk: number;
    riskConcentration: number;
  };
}

interface PositionSize {
  symbol: string;
  action: 'BUY' | 'SELL';
  positionSize: number;
  confidence: number;
  riskAmount: number;
  stopLoss: number;
  targetProfit: number;
}

interface TradeRecommendation {
  symbol: string;
  action: 'BUY' | 'SELL';
  quantity: number;
  orderType: 'market' | 'limit';
  limitPrice?: number;
  stopLoss: number;
  targetPrice: number;
  confidence: number;
  timeframe: string;
  rationale: string;
  riskAmount: number;
}

// Run examples if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAdvancedScenariosExamples().catch(console.error);
}