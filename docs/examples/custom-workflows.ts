/**
 * Custom Workflows Examples
 * 
 * This file demonstrates how to create and implement custom workflows
 * in the Multi-Agent Financial System, including custom agents, routing logic,
 * and specialized business processes.
 */

import { BaseAgent } from '../../src/agents/base/BaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  AgentStateUpdate,
  AgentConfig
} from '../../src/agents/base/AgentTypes.js';
import { AgentState, StateManager } from '../../src/graph/stateManager.js';
import { WorkflowDefinitions } from '../../src/graph/workflowDefinitions.js';
import { MockData } from '../../src/mock/index.js';

/**
 * Example 1: Custom Agent - ESG Compliance Agent
 * 
 * This agent analyzes portfolios for Environmental, Social, and Governance compliance
 */
class ESGComplianceAgent extends BaseAgent {
  constructor() {
    super({
      name: 'ESGComplianceAgent',
      version: '1.0.0',
      description: 'Analyzes portfolios for ESG compliance and sustainability metrics',
      capabilities: [
        AgentCapability.PORTFOLIO_DATA_ACCESS,
        AgentCapability.FINANCIAL_ANALYSIS,
      ],
      timeout: 45000, // 45 seconds for ESG analysis
      retryAttempts: 3,
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.PORTFOLIO_DATA_ACCESS,
      AgentCapability.FINANCIAL_ANALYSIS,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    // Validate that we have portfolios to analyze
    return state.portfolios && state.portfolios.length > 0;
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting ESG compliance analysis', {
      portfolioCount: state.portfolios?.length || 0,
      requestId: state.requestId,
    });

    const esgResults: Record<string, any> = {};

    try {
      // Phase 1: ESG Scoring
      this.reportProgress(20, 'Calculating ESG scores for portfolio holdings...');
      const esgScores = await this.calculateESGScores(state.portfolios || []);
      esgResults.esgScores = esgScores;

      // Phase 2: Sustainability Metrics
      this.reportProgress(40, 'Analyzing sustainability metrics...');
      const sustainabilityMetrics = await this.analyzeSustainabilityMetrics(esgScores);
      esgResults.sustainabilityMetrics = sustainabilityMetrics;

      // Phase 3: Compliance Assessment
      this.reportProgress(60, 'Assessing compliance with ESG standards...');
      const complianceAssessment = await this.assessCompliance(esgScores);
      esgResults.compliance = complianceAssessment;

      // Phase 4: Improvement Recommendations
      this.reportProgress(80, 'Generating improvement recommendations...');
      const recommendations = await this.generateESGRecommendations(esgScores, complianceAssessment);
      esgResults.recommendations = recommendations;

      this.reportProgress(100, 'ESG compliance analysis complete');

      // Emit completion event
      this.emitEvent(AgentEventType.ANALYSIS_COMPLETE, {
        type: 'esg_compliance',
        overallScore: sustainabilityMetrics.overallScore,
        complianceLevel: complianceAssessment.level,
        recommendationCount: recommendations.length,
      });

      return {
        esgResults,
        responseData: {
          esgSummary: {
            overallScore: sustainabilityMetrics.overallScore,
            complianceLevel: complianceAssessment.level,
            keyRecommendations: recommendations.slice(0, 3),
          },
        },
      };

    } catch (error) {
      const agentError = this.handleError(error, 'ESG compliance analysis failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  private async calculateESGScores(portfolios: any[]): Promise<ESGScoreResult[]> {
    const scores: ESGScoreResult[] = [];

    for (const portfolio of portfolios) {
      if (!portfolio.holdings) continue;

      const portfolioScore: ESGScoreResult = {
        portfolioId: portfolio.portfolioId,
        portfolioName: portfolio.name,
        holdings: [],
        overallScore: 0,
        environmentalScore: 0,
        socialScore: 0,
        governanceScore: 0,
      };

      for (const holding of portfolio.holdings) {
        // Simulate ESG scoring based on sector and market cap
        const holdingScore = this.simulateESGScore(holding);
        portfolioScore.holdings.push(holdingScore);
      }

      // Calculate weighted portfolio scores
      portfolioScore.overallScore = this.calculateWeightedScore(portfolioScore.holdings, 'overallScore');
      portfolioScore.environmentalScore = this.calculateWeightedScore(portfolioScore.holdings, 'environmentalScore');
      portfolioScore.socialScore = this.calculateWeightedScore(portfolioScore.holdings, 'socialScore');
      portfolioScore.governanceScore = this.calculateWeightedScore(portfolioScore.holdings, 'governanceScore');

      scores.push(portfolioScore);
    }

    return scores;
  }

  private simulateESGScore(holding: any): HoldingESGScore {
    // Simulate ESG scores based on sector (in reality, this would come from ESG data providers)
    const sectorESGProfiles: Record<string, { e: number, s: number, g: number }> = {
      'Technology': { e: 75, s: 80, g: 85 },
      'Healthcare': { e: 70, s: 90, g: 80 },
      'Financial Services': { e: 60, s: 75, g: 90 },
      'Energy': { e: 40, s: 60, g: 70 },
      'Industrials': { e: 55, s: 70, g: 75 },
      'Consumer Discretionary': { e: 65, s: 70, g: 75 },
      'Consumer Staples': { e: 70, s: 75, g: 80 },
      'Utilities': { e: 50, s: 80, g: 85 },
      'Materials': { e: 45, s: 65, g: 70 },
      'Real Estate': { e: 60, s: 70, g: 75 },
      'Communication Services': { e: 70, s: 65, g: 70 },
    };

    // Get sector from mock market data (simplified)
    const symbol = holding.symbol;
    const marketData = MockData.store.getMarketData(symbol);
    const sector = marketData?.sector || 'Technology';

    const profile = sectorESGProfiles[sector] || sectorESGProfiles['Technology'];
    
    // Add some randomness to simulate real scores
    const variance = 0.15; // 15% variance
    const environmentalScore = Math.max(0, Math.min(100, profile.e + (Math.random() - 0.5) * 2 * profile.e * variance));
    const socialScore = Math.max(0, Math.min(100, profile.s + (Math.random() - 0.5) * 2 * profile.s * variance));
    const governanceScore = Math.max(0, Math.min(100, profile.g + (Math.random() - 0.5) * 2 * profile.g * variance));
    const overallScore = (environmentalScore + socialScore + governanceScore) / 3;

    return {
      symbol,
      weight: holding.weight || 0,
      marketValue: holding.marketValue || 0,
      sector,
      overallScore,
      environmentalScore,
      socialScore,
      governanceScore,
      riskLevel: overallScore > 70 ? 'Low' : overallScore > 50 ? 'Medium' : 'High',
    };
  }

  private calculateWeightedScore(holdings: HoldingESGScore[], scoreType: keyof HoldingESGScore): number {
    const totalWeight = holdings.reduce((sum, h) => sum + h.weight, 0);
    if (totalWeight === 0) return 0;

    return holdings.reduce((sum, holding) => {
      const score = holding[scoreType] as number;
      return sum + (score * holding.weight / totalWeight);
    }, 0);
  }

  private async analyzeSustainabilityMetrics(esgScores: ESGScoreResult[]): Promise<SustainabilityMetrics> {
    const allScores = esgScores.flatMap(p => p.holdings);
    
    return {
      overallScore: esgScores.reduce((sum, p) => sum + p.overallScore, 0) / esgScores.length,
      environmentalScore: esgScores.reduce((sum, p) => sum + p.environmentalScore, 0) / esgScores.length,
      socialScore: esgScores.reduce((sum, p) => sum + p.socialScore, 0) / esgScores.length,
      governanceScore: esgScores.reduce((sum, p) => sum + p.governanceScore, 0) / esgScores.length,
      carbonFootprint: this.estimateCarbonFootprint(allScores),
      sustainabilityRating: this.calculateSustainabilityRating(esgScores),
      improvementPotential: this.calculateImprovementPotential(esgScores),
    };
  }

  private estimateCarbonFootprint(holdings: HoldingESGScore[]): number {
    // Simulate carbon footprint calculation based on sector weights
    const carbonIntensity: Record<string, number> = {
      'Energy': 1000,
      'Materials': 800,
      'Industrials': 600,
      'Utilities': 500,
      'Consumer Discretionary': 300,
      'Consumer Staples': 250,
      'Technology': 150,
      'Healthcare': 200,
      'Financial Services': 100,
      'Communication Services': 150,
      'Real Estate': 400,
    };

    return holdings.reduce((total, holding) => {
      const intensity = carbonIntensity[holding.sector] || 300;
      return total + (intensity * holding.weight / 100);
    }, 0);
  }

  private calculateSustainabilityRating(esgScores: ESGScoreResult[]): string {
    const avgScore = esgScores.reduce((sum, p) => sum + p.overallScore, 0) / esgScores.length;
    
    if (avgScore >= 80) return 'AAA';
    if (avgScore >= 70) return 'AA';
    if (avgScore >= 60) return 'A';
    if (avgScore >= 50) return 'BBB';
    if (avgScore >= 40) return 'BB';
    if (avgScore >= 30) return 'B';
    return 'CCC';
  }

  private calculateImprovementPotential(esgScores: ESGScoreResult[]): number {
    const avgScore = esgScores.reduce((sum, p) => sum + p.overallScore, 0) / esgScores.length;
    return Math.max(0, 100 - avgScore);
  }

  private async assessCompliance(esgScores: ESGScoreResult[]): Promise<ComplianceAssessment> {
    const avgScore = esgScores.reduce((sum, p) => sum + p.overallScore, 0) / esgScores.length;
    
    return {
      level: avgScore >= 70 ? 'High' : avgScore >= 50 ? 'Medium' : 'Low',
      score: avgScore,
      standards: this.assessAgainstStandards(esgScores),
      risks: this.identifyESGRisks(esgScores),
      opportunities: this.identifyESGOpportunities(esgScores),
    };
  }

  private assessAgainstStandards(esgScores: ESGScoreResult[]): StandardCompliance[] {
    return [
      {
        standard: 'UN Global Compact',
        compliant: esgScores.every(p => p.overallScore > 60),
        score: esgScores.reduce((sum, p) => sum + p.overallScore, 0) / esgScores.length,
      },
      {
        standard: 'EU Taxonomy',
        compliant: esgScores.every(p => p.environmentalScore > 65),
        score: esgScores.reduce((sum, p) => sum + p.environmentalScore, 0) / esgScores.length,
      },
      {
        standard: 'SASB Standards',
        compliant: esgScores.every(p => p.socialScore > 60 && p.governanceScore > 70),
        score: Math.min(
          esgScores.reduce((sum, p) => sum + p.socialScore, 0) / esgScores.length,
          esgScores.reduce((sum, p) => sum + p.governanceScore, 0) / esgScores.length
        ),
      },
    ];
  }

  private identifyESGRisks(esgScores: ESGScoreResult[]): string[] {
    const risks: string[] = [];
    
    const avgEnvironmental = esgScores.reduce((sum, p) => sum + p.environmentalScore, 0) / esgScores.length;
    const avgSocial = esgScores.reduce((sum, p) => sum + p.socialScore, 0) / esgScores.length;
    const avgGovernance = esgScores.reduce((sum, p) => sum + p.governanceScore, 0) / esgScores.length;

    if (avgEnvironmental < 50) risks.push('High environmental impact and climate risks');
    if (avgSocial < 50) risks.push('Social responsibility and stakeholder risks');
    if (avgGovernance < 60) risks.push('Corporate governance and transparency risks');
    
    // Identify sector concentration risks
    const sectorConcentration: Record<string, number> = {};
    esgScores.forEach(p => {
      p.holdings.forEach(h => {
        sectorConcentration[h.sector] = (sectorConcentration[h.sector] || 0) + h.weight;
      });
    });
    
    Object.entries(sectorConcentration).forEach(([sector, weight]) => {
      if (weight > 30) { // More than 30% in one sector
        risks.push(`High concentration in ${sector} sector (${weight.toFixed(1)}%)`);
      }
    });

    return risks;
  }

  private identifyESGOpportunities(esgScores: ESGScoreResult[]): string[] {
    return [
      'Transition to renewable energy investments',
      'Increase allocation to sustainable technology companies',
      'Improve board diversity through governance screening',
      'Engage in shareholder advocacy for ESG improvements',
      'Consider green bonds and sustainable fixed income',
    ];
  }

  private async generateESGRecommendations(esgScores: ESGScoreResult[], compliance: ComplianceAssessment): Promise<ESGRecommendation[]> {
    const recommendations: ESGRecommendation[] = [];
    
    // Generate recommendations based on scores and compliance
    if (compliance.score < 70) {
      recommendations.push({
        priority: 'High',
        category: 'Portfolio Optimization',
        action: 'Reduce allocation to low ESG-scoring holdings',
        description: 'Consider reducing positions in companies with ESG scores below 50 to improve overall portfolio sustainability',
        impact: 'Could improve overall ESG score by 10-15 points',
        timeframe: '3-6 months',
      });
    }

    const avgEnvironmental = esgScores.reduce((sum, p) => sum + p.environmentalScore, 0) / esgScores.length;
    if (avgEnvironmental < 60) {
      recommendations.push({
        priority: 'High',
        category: 'Environmental',
        action: 'Increase green technology allocation',
        description: 'Add positions in renewable energy, clean technology, and sustainable materials companies',
        impact: 'Could reduce portfolio carbon footprint by 20-30%',
        timeframe: '6-12 months',
      });
    }

    const avgGovernance = esgScores.reduce((sum, p) => sum + p.governanceScore, 0) / esgScores.length;
    if (avgGovernance < 75) {
      recommendations.push({
        priority: 'Medium',
        category: 'Governance',
        action: 'Enhance governance screening',
        description: 'Implement stricter governance criteria focusing on board independence and transparency',
        impact: 'Improved risk management and long-term performance',
        timeframe: '1-3 months',
      });
    }

    return recommendations;
  }
}

/**
 * Example 2: Custom Workflow - ESG Portfolio Analysis
 */
export class CustomWorkflowDefinitions extends WorkflowDefinitions {
  // Custom routing for ESG analysis workflows
  static getESGAnalysisRoute(state: AgentState): string | string[] {
    const { userQuery } = state;
    const lowerQuery = userQuery.toLowerCase();
    
    if (lowerQuery.includes('esg') || lowerQuery.includes('sustainability') || lowerQuery.includes('compliance')) {
      // Route to research first, then ESG analysis
      return ['research', 'esg_compliance'];
    }
    
    // Fallback to standard routing
    return this.getOrchestratorRoute(state);
  }
  
  // Custom completion condition for ESG workflows
  static isESGWorkflowComplete(state: AgentState): boolean {
    return !!(state as any).esgResults && Object.keys((state as any).esgResults).length > 0;
  }
}

/**
 * Example 3: Sector Rotation Strategy Agent
 */
class SectorRotationAgent extends BaseAgent {
  constructor() {
    super({
      name: 'SectorRotationAgent',
      version: '1.0.0', 
      description: 'Analyzes market cycles and recommends sector rotation strategies',
      capabilities: [
        AgentCapability.MARKET_DATA_ACCESS,
        AgentCapability.FINANCIAL_ANALYSIS,
        AgentCapability.TREND_ANALYSIS,
      ],
      timeout: 60000,
      retryAttempts: 3,
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.MARKET_DATA_ACCESS,
      AgentCapability.FINANCIAL_ANALYSIS,
      AgentCapability.TREND_ANALYSIS,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    return true; // Can work with any market conditions
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting sector rotation analysis');
    
    const sectorRotationResults: Record<string, any> = {};

    try {
      // Phase 1: Market Cycle Analysis
      this.reportProgress(25, 'Analyzing current market cycle...');
      const marketCycle = await this.analyzeMarketCycle();
      sectorRotationResults.marketCycle = marketCycle;

      // Phase 2: Sector Performance Analysis
      this.reportProgress(50, 'Analyzing sector performance trends...');
      const sectorAnalysis = await this.analyzeSectorPerformance();
      sectorRotationResults.sectorAnalysis = sectorAnalysis;

      // Phase 3: Rotation Recommendations
      this.reportProgress(75, 'Generating sector rotation recommendations...');
      const rotationStrategy = await this.generateRotationStrategy(marketCycle, sectorAnalysis);
      sectorRotationResults.rotationStrategy = rotationStrategy;

      this.reportProgress(100, 'Sector rotation analysis complete');

      this.emitEvent(AgentEventType.ANALYSIS_COMPLETE, {
        type: 'sector_rotation',
        currentCycle: marketCycle.phase,
        recommendedSectors: rotationStrategy.buyRecommendations.map((r: any) => r.sector),
        avoidSectors: rotationStrategy.sellRecommendations.map((r: any) => r.sector),
      });

      return {
        sectorRotationResults,
        responseData: {
          rotationSummary: {
            marketPhase: marketCycle.phase,
            confidence: marketCycle.confidence,
            topSectors: rotationStrategy.buyRecommendations.slice(0, 3),
            avoidSectors: rotationStrategy.sellRecommendations.slice(0, 3),
          },
        },
      };

    } catch (error) {
      const agentError = this.handleError(error, 'Sector rotation analysis failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  private async analyzeMarketCycle(): Promise<MarketCycle> {
    // Simulate market cycle analysis
    const phases = ['Early Cycle', 'Mid Cycle', 'Late Cycle', 'Recession'];
    const currentPhase = phases[Math.floor(Math.random() * phases.length)];
    
    return {
      phase: currentPhase,
      confidence: Math.random() * 0.3 + 0.7, // 70-100%
      duration: Math.floor(Math.random() * 12) + 1, // 1-12 months
      indicators: {
        economicGrowth: Math.random() * 6 - 1, // -1% to 5%
        inflation: Math.random() * 5 + 1, // 1% to 6%
        interestRates: Math.random() * 5, // 0% to 5%
        unemploymentRate: Math.random() * 8 + 3, // 3% to 11%
      },
    };
  }

  private async analyzeSectorPerformance(): Promise<SectorPerformance[]> {
    const sectors = [
      'Technology', 'Healthcare', 'Financial Services', 'Consumer Discretionary',
      'Consumer Staples', 'Energy', 'Materials', 'Industrials', 'Utilities', 'Real Estate'
    ];

    return sectors.map(sector => {
      const performance = (Math.random() - 0.5) * 40; // -20% to +20%
      const momentum = (Math.random() - 0.5) * 20; // -10% to +10%
      
      return {
        sector,
        ytdReturn: performance,
        momentum,
        volatility: Math.random() * 30 + 10, // 10% to 40%
        relativeStrength: Math.random() * 100,
        outlook: performance > 0 ? (momentum > 0 ? 'Positive' : 'Neutral') : 'Negative',
        allocation: Math.random() * 15 + 5, // 5% to 20%
      };
    });
  }

  private async generateRotationStrategy(cycle: MarketCycle, sectors: SectorPerformance[]): Promise<RotationStrategy> {
    // Define sector preferences by market cycle phase
    const cyclePreferences: Record<string, { buy: string[], sell: string[] }> = {
      'Early Cycle': {
        buy: ['Technology', 'Consumer Discretionary', 'Financial Services'],
        sell: ['Utilities', 'Consumer Staples', 'Real Estate'],
      },
      'Mid Cycle': {
        buy: ['Industrials', 'Materials', 'Energy'],
        sell: ['Technology', 'Healthcare'],
      },
      'Late Cycle': {
        buy: ['Energy', 'Materials', 'Financial Services'],
        sell: ['Technology', 'Consumer Discretionary'],
      },
      'Recession': {
        buy: ['Consumer Staples', 'Utilities', 'Healthcare'],
        sell: ['Energy', 'Materials', 'Consumer Discretionary'],
      },
    };

    const preferences = cyclePreferences[cycle.phase] || cyclePreferences['Mid Cycle'];
    
    const buyRecommendations = preferences.buy.map(sector => {
      const sectorData = sectors.find(s => s.sector === sector);
      return {
        sector,
        rationale: `Historically outperforms during ${cycle.phase} phase`,
        currentReturn: sectorData?.ytdReturn || 0,
        targetAllocation: 15 + Math.random() * 10, // 15-25%
        timeHorizon: '3-6 months',
      };
    });

    const sellRecommendations = preferences.sell.map(sector => {
      const sectorData = sectors.find(s => s.sector === sector);
      return {
        sector,
        rationale: `Typically underperforms during ${cycle.phase} phase`,
        currentReturn: sectorData?.ytdReturn || 0,
        currentAllocation: sectorData?.allocation || 0,
        reduceBy: 25 + Math.random() * 50, // Reduce by 25-75%
      };
    });

    return {
      marketPhase: cycle.phase,
      confidence: cycle.confidence,
      timeHorizon: `${cycle.duration} months`,
      buyRecommendations,
      sellRecommendations,
      riskManagement: [
        'Monitor market cycle transitions closely',
        'Implement gradual position changes to reduce timing risk',
        'Maintain diversification within recommended sectors',
        'Set stop-losses for momentum-based positions',
      ],
    };
  }
}

/**
 * Example 4: Multi-Agent Custom Workflow Execution
 */
export async function executeCustomESGWorkflow() {
  console.log('=== Custom ESG Analysis Workflow ===');
  
  // Setup test data
  await MockData.generateSampleData({
    userCount: 3,
    stockCount: 30,
    portfoliosPerUser: 2,
    transactionsPerPortfolio: 15,
    alertsPerUser: 2,
    historicalDays: 60,
    includeMarketAlerts: true,
  });

  const testUser = await MockData.getTestUser();
  const portfolios = await MockData.getTestUserPortfolios();

  // Create initial state
  let state = StateManager.createInitialState(
    'esg-req-001',
    'portfolio_analysis',
    'Analyze my portfolio for ESG compliance and sustainability metrics',
    testUser.userId
  );

  // Set portfolios in state
  state = StateManager.setUserData(state, testUser, portfolios);

  console.log('Step 1: ESG Compliance Analysis');
  
  // Execute ESG compliance agent
  const esgAgent = new ESGComplianceAgent();
  const esgResult = await esgAgent.execute(state);
  
  console.log('ESG Analysis Results:', {
    hasESGResults: !!(esgResult as any).esgResults,
    overallScore: (esgResult as any).responseData?.esgSummary?.overallScore,
    complianceLevel: (esgResult as any).responseData?.esgSummary?.complianceLevel,
    recommendationCount: (esgResult as any).responseData?.esgSummary?.keyRecommendations?.length || 0,
  });

  // Show detailed results
  if ((esgResult as any).esgResults) {
    const results = (esgResult as any).esgResults;
    console.log('\nDetailed ESG Analysis:');
    console.log('- Sustainability Rating:', results.sustainabilityMetrics?.sustainabilityRating);
    console.log('- Carbon Footprint:', results.sustainabilityMetrics?.carbonFootprint?.toFixed(2), 'tons CO2e');
    console.log('- Improvement Potential:', results.sustainabilityMetrics?.improvementPotential?.toFixed(1), 'points');
    
    if (results.recommendations?.length > 0) {
      console.log('\nTop Recommendations:');
      results.recommendations.slice(0, 3).forEach((rec: any, index: number) => {
        console.log(`  ${index + 1}. [${rec.priority}] ${rec.action}`);
        console.log(`     ${rec.description}`);
      });
    }
  }
}

/**
 * Example 5: Sector Rotation Strategy Workflow
 */
export async function executeSectorRotationWorkflow() {
  console.log('\n=== Sector Rotation Strategy Workflow ===');
  
  const testUser = await MockData.getTestUser();
  
  let state = StateManager.createInitialState(
    'sector-req-001',
    'general_inquiry',
    'Analyze current market cycle and recommend sector rotation strategy',
    testUser.userId
  );

  console.log('Executing sector rotation analysis...');
  
  const sectorAgent = new SectorRotationAgent();
  const rotationResult = await sectorAgent.execute(state);
  
  console.log('Sector Rotation Results:', {
    hasResults: !!(rotationResult as any).sectorRotationResults,
    marketPhase: (rotationResult as any).responseData?.rotationSummary?.marketPhase,
    confidence: ((rotationResult as any).responseData?.rotationSummary?.confidence * 100)?.toFixed(1) + '%',
  });

  // Show detailed results
  if ((rotationResult as any).sectorRotationResults) {
    const results = (rotationResult as any).sectorRotationResults;
    
    console.log('\nMarket Cycle Analysis:');
    console.log('- Current Phase:', results.marketCycle.phase);
    console.log('- Confidence:', (results.marketCycle.confidence * 100).toFixed(1) + '%');
    console.log('- Expected Duration:', results.marketCycle.duration, 'months');
    
    console.log('\nSector Recommendations:');
    console.log('Buy Recommendations:');
    results.rotationStrategy.buyRecommendations.forEach((rec: any) => {
      console.log(`  - ${rec.sector}: Target ${rec.targetAllocation.toFixed(1)}% allocation`);
      console.log(`    Rationale: ${rec.rationale}`);
    });
    
    console.log('\nReduce/Sell Recommendations:');
    results.rotationStrategy.sellRecommendations.forEach((rec: any) => {
      console.log(`  - ${rec.sector}: Reduce by ${rec.reduceBy.toFixed(1)}%`);
      console.log(`    Rationale: ${rec.rationale}`);
    });
  }
}

/**
 * Example 6: Custom Agent Registry and Factory
 */
class CustomAgentRegistry {
  private static agents = new Map<string, new () => BaseAgent>();

  static register(name: string, agentClass: new () => BaseAgent): void {
    this.agents.set(name, agentClass);
  }

  static create(name: string): BaseAgent | null {
    const AgentClass = this.agents.get(name);
    return AgentClass ? new AgentClass() : null;
  }

  static getRegisteredAgents(): string[] {
    return Array.from(this.agents.keys());
  }
}

// Register custom agents
CustomAgentRegistry.register('esg_compliance', ESGComplianceAgent);
CustomAgentRegistry.register('sector_rotation', SectorRotationAgent);

export async function demonstrateAgentRegistry() {
  console.log('\n=== Custom Agent Registry Demo ===');
  
  console.log('Registered custom agents:', CustomAgentRegistry.getRegisteredAgents());
  
  // Create agents dynamically
  const esgAgent = CustomAgentRegistry.create('esg_compliance');
  const sectorAgent = CustomAgentRegistry.create('sector_rotation');
  
  console.log('Created agents:', {
    esg: esgAgent?.getConfig().name,
    sector: sectorAgent?.getConfig().name,
  });

  if (esgAgent) {
    console.log('ESG Agent capabilities:', esgAgent.getCapabilities());
  }
  
  if (sectorAgent) {
    console.log('Sector Agent capabilities:', sectorAgent.getCapabilities());
  }
}

/**
 * Main execution function for custom workflow examples
 */
export async function runCustomWorkflowExamples() {
  console.log('🎯 Multi-Agent Financial System - Custom Workflows Examples\n');
  
  try {
    await executeCustomESGWorkflow();
    await executeSectorRotationWorkflow();
    await demonstrateAgentRegistry();
    
    console.log('\n✅ All custom workflow examples completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Custom workflow examples failed:', error);
  } finally {
    // Cleanup
    MockData.clearAll();
  }
}

// Type definitions for custom workflow data structures
interface ESGScoreResult {
  portfolioId: string;
  portfolioName: string;
  holdings: HoldingESGScore[];
  overallScore: number;
  environmentalScore: number;
  socialScore: number;
  governanceScore: number;
}

interface HoldingESGScore {
  symbol: string;
  weight: number;
  marketValue: number;
  sector: string;
  overallScore: number;
  environmentalScore: number;
  socialScore: number;
  governanceScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
}

interface SustainabilityMetrics {
  overallScore: number;
  environmentalScore: number;
  socialScore: number;
  governanceScore: number;
  carbonFootprint: number;
  sustainabilityRating: string;
  improvementPotential: number;
}

interface ComplianceAssessment {
  level: 'Low' | 'Medium' | 'High';
  score: number;
  standards: StandardCompliance[];
  risks: string[];
  opportunities: string[];
}

interface StandardCompliance {
  standard: string;
  compliant: boolean;
  score: number;
}

interface ESGRecommendation {
  priority: 'Low' | 'Medium' | 'High';
  category: string;
  action: string;
  description: string;
  impact: string;
  timeframe: string;
}

interface MarketCycle {
  phase: string;
  confidence: number;
  duration: number;
  indicators: {
    economicGrowth: number;
    inflation: number;
    interestRates: number;
    unemploymentRate: number;
  };
}

interface SectorPerformance {
  sector: string;
  ytdReturn: number;
  momentum: number;
  volatility: number;
  relativeStrength: number;
  outlook: 'Positive' | 'Neutral' | 'Negative';
  allocation: number;
}

interface RotationStrategy {
  marketPhase: string;
  confidence: number;
  timeHorizon: string;
  buyRecommendations: SectorRecommendation[];
  sellRecommendations: SectorRecommendation[];
  riskManagement: string[];
}

interface SectorRecommendation {
  sector: string;
  rationale: string;
  currentReturn: number;
  targetAllocation?: number;
  currentAllocation?: number;
  reduceBy?: number;
  timeHorizon?: string;
}

// Run examples if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runCustomWorkflowExamples().catch(console.error);
}