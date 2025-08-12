// @ts-ignore
import faker from 'faker';
import { 
  Portfolio, 
  Holding, 
  PerformanceMetrics, 
  PortfolioAllocation, 
  SectorAllocation,
  PortfolioSummary 
} from '../schemas/portfolio.schema.js';
import { MarketDataGenerator } from './marketDataGenerator.js';

export class PortfolioGenerator {
  static generateHolding(symbol?: string, companyName?: string, sector?: string): Holding {
    const shares = faker.number.float({ min: 1, max: 1000, fractionDigits: 2 });
    const averageCost = faker.number.float({ min: 20, max: 300, fractionDigits: 2 });
    const costBasis = shares * averageCost;
    
    // Generate current price with some realistic movement from average cost
    const priceChange = faker.number.float({ min: -0.3, max: 0.5 }); // -30% to +50%
    const currentPrice = averageCost * (1 + priceChange);
    const marketValue = shares * currentPrice;
    const unrealizedGain = marketValue - costBasis;
    const unrealizedGainPercent = (unrealizedGain / costBasis) * 100;
    
    const dayChange = faker.number.float({ min: -0.05, max: 0.05 }); // Daily change -5% to +5%
    const dayChangeValue = marketValue * dayChange;
    const dayChangePercent = dayChange * 100;
    
    const purchaseDate = faker.date.past({ years: 2 });
    
    return {
      symbol: symbol || faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks()).symbol,
      companyName: companyName || faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks()).name,
      shares: parseFloat(shares.toFixed(2)),
      averageCost: parseFloat(averageCost.toFixed(2)),
      currentPrice: parseFloat(currentPrice.toFixed(2)),
      marketValue: parseFloat(marketValue.toFixed(2)),
      costBasis: parseFloat(costBasis.toFixed(2)),
      unrealizedGain: parseFloat(unrealizedGain.toFixed(2)),
      unrealizedGainPercent: parseFloat(unrealizedGainPercent.toFixed(2)),
      dayChange: parseFloat(dayChangeValue.toFixed(2)),
      dayChangePercent: parseFloat(dayChangePercent.toFixed(2)),
      sector: sector || faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks()).sector,
      purchaseDate,
      lastUpdated: new Date(),
    };
  }

  static generatePerformanceMetrics(totalValue: number, totalCost: number): PerformanceMetrics {
    const totalReturn = totalValue - totalCost;
    const totalReturnPercent = totalCost > 0 ? (totalReturn / totalCost) * 100 : 0;
    
    return {
      totalReturn: parseFloat(totalReturn.toFixed(2)),
      totalReturnPercent: parseFloat(totalReturnPercent.toFixed(2)),
      dayReturn: faker.number.float({ min: -totalValue * 0.05, max: totalValue * 0.05, fractionDigits: 2 }),
      dayReturnPercent: faker.number.float({ min: -5, max: 5, fractionDigits: 2 }),
      weekReturn: faker.number.float({ min: -totalValue * 0.1, max: totalValue * 0.1, fractionDigits: 2 }),
      weekReturnPercent: faker.number.float({ min: -10, max: 10, fractionDigits: 2 }),
      monthReturn: faker.number.float({ min: -totalValue * 0.15, max: totalValue * 0.15, fractionDigits: 2 }),
      monthReturnPercent: faker.number.float({ min: -15, max: 15, fractionDigits: 2 }),
      yearReturn: faker.number.float({ min: -totalValue * 0.3, max: totalValue * 0.4, fractionDigits: 2 }),
      yearReturnPercent: faker.number.float({ min: -30, max: 40, fractionDigits: 2 }),
      annualizedReturn: faker.number.float({ min: -10, max: 25, fractionDigits: 2 }),
      volatility: faker.number.float({ min: 0.05, max: 0.4, fractionDigits: 3 }),
      sharpeRatio: faker.datatype.boolean({ probability: 0.8 })
        ? faker.number.float({ min: -0.5, max: 2.5, fractionDigits: 2 })
        : undefined,
      maxDrawdown: faker.number.float({ min: -0.5, max: -0.01, fractionDigits: 3 }),
      beta: faker.datatype.boolean({ probability: 0.8 })
        ? faker.number.float({ min: 0.3, max: 2.0, fractionDigits: 2 })
        : undefined,
      alpha: faker.datatype.boolean({ probability: 0.7 })
        ? faker.number.float({ min: -5, max: 10, fractionDigits: 2 })
        : undefined,
    };
  }

  static generatePortfolioAllocation(totalValue: number, cashBalance: number): PortfolioAllocation {
    const stocksValue = totalValue - cashBalance;
    
    return {
      cash: parseFloat(((cashBalance / totalValue) * 100).toFixed(2)),
      stocks: parseFloat(((stocksValue / totalValue) * 100).toFixed(2)),
      bonds: 0,
      commodities: 0,
      crypto: 0,
      other: 0,
    };
  }

  static generateSectorAllocation(holdings: Holding[]): SectorAllocation {
    const totalValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
    const sectorValues: { [key: string]: number } = {};
    
    holdings.forEach(holding => {
      const sectorKey = holding.sector.toLowerCase().replace(/\s+/g, '');
      const mappedSector = this.mapSectorName(sectorKey);
      sectorValues[mappedSector] = (sectorValues[mappedSector] || 0) + holding.marketValue;
    });
    
    return {
      technology: parseFloat(((sectorValues.technology || 0) / totalValue * 100).toFixed(2)),
      healthcare: parseFloat(((sectorValues.healthcare || 0) / totalValue * 100).toFixed(2)),
      financials: parseFloat(((sectorValues.financials || 0) / totalValue * 100).toFixed(2)),
      consumerDiscretionary: parseFloat(((sectorValues.consumerDiscretionary || 0) / totalValue * 100).toFixed(2)),
      communicationServices: parseFloat(((sectorValues.communicationServices || 0) / totalValue * 100).toFixed(2)),
      industrials: parseFloat(((sectorValues.industrials || 0) / totalValue * 100).toFixed(2)),
      consumerStaples: parseFloat(((sectorValues.consumerStaples || 0) / totalValue * 100).toFixed(2)),
      energy: parseFloat(((sectorValues.energy || 0) / totalValue * 100).toFixed(2)),
      utilities: parseFloat(((sectorValues.utilities || 0) / totalValue * 100).toFixed(2)),
      realEstate: parseFloat(((sectorValues.realEstate || 0) / totalValue * 100).toFixed(2)),
      materials: parseFloat(((sectorValues.materials || 0) / totalValue * 100).toFixed(2)),
    };
  }

  private static mapSectorName(sector: string): string {
    const mapping: { [key: string]: string } = {
      'technology': 'technology',
      'healthcare': 'healthcare',
      'financials': 'financials',
      'consumerdiscretionary': 'consumerDiscretionary',
      'communicationservices': 'communicationServices',
      'industrials': 'industrials',
      'consumerstaples': 'consumerStaples',
      'energy': 'energy',
      'utilities': 'utilities',
      'realestate': 'realEstate',
      'materials': 'materials',
    };
    return mapping[sector] || 'technology';
  }

  static generatePortfolio(userId: string, overrides: Partial<Portfolio> = {}): Portfolio {
    const portfolioId = faker.string.uuid();
    const name = overrides.name || faker.helpers.arrayElement([
      'Growth Portfolio',
      'Dividend Income',
      'Tech Focus',
      'Conservative Mix',
      'Aggressive Growth',
      'Blue Chip Holdings',
      'Retirement Fund',
      'Trading Account'
    ]);
    
    // Generate 3-15 holdings
    const holdingsCount = faker.number.int({ min: 3, max: 15 });
    const holdings = Array.from({ length: holdingsCount }, () => {
      const stockInfo = faker.helpers.arrayElement(MarketDataGenerator.getPopularStocks());
      return this.generateHolding(stockInfo.symbol, stockInfo.name, stockInfo.sector);
    });
    
    // Calculate portfolio totals
    const investedAmount = holdings.reduce((sum, holding) => sum + holding.costBasis, 0);
    const currentStockValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
    const cashBalance = faker.number.float({ min: 1000, max: 50000, fractionDigits: 2 });
    const totalValue = currentStockValue + cashBalance;
    
    const createdAt = faker.date.past({ years: 2 });
    const updatedAt = faker.date.between({ from: createdAt, to: new Date() });
    
    return {
      portfolioId,
      userId,
      name,
      description: faker.datatype.boolean({ probability: 0.6 })
        ? faker.lorem.sentence()
        : undefined,
      totalValue: parseFloat(totalValue.toFixed(2)),
      cashBalance: parseFloat(cashBalance.toFixed(2)),
      investedAmount: parseFloat(investedAmount.toFixed(2)),
      holdings,
      performance: this.generatePerformanceMetrics(totalValue, investedAmount + cashBalance),
      allocation: this.generatePortfolioAllocation(totalValue, cashBalance),
      sectorAllocation: this.generateSectorAllocation(holdings),
      riskLevel: faker.helpers.weightedArrayElement([
        { weight: 25, value: 'low' },
        { weight: 50, value: 'medium' },
        { weight: 25, value: 'high' }
      ]),
      objective: faker.helpers.arrayElement([
        'growth',
        'income',
        'balanced',
        'conservative',
        'aggressive'
      ]),
      createdAt,
      updatedAt,
      isActive: faker.datatype.boolean({ probability: 0.95 }),
      rebalanceNeeded: faker.datatype.boolean({ probability: 0.2 }),
      lastRebalanceDate: faker.datatype.boolean({ probability: 0.7 })
        ? faker.date.between({ from: createdAt, to: updatedAt })
        : undefined,
      ...overrides,
    };
  }

  static generatePortfolioSummary(portfolio: Portfolio): PortfolioSummary {
    return {
      portfolioId: portfolio.portfolioId,
      name: portfolio.name,
      totalValue: portfolio.totalValue,
      dayChange: portfolio.performance.dayReturn,
      dayChangePercent: portfolio.performance.dayReturnPercent,
      totalReturn: portfolio.performance.totalReturn,
      totalReturnPercent: portfolio.performance.totalReturnPercent,
      holdingsCount: portfolio.holdings.length,
      lastUpdated: portfolio.updatedAt,
    };
  }

  static generateMultiplePortfolios(userId: string, count: number): Portfolio[] {
    return Array.from({ length: count }, () => this.generatePortfolio(userId));
  }

  static generateDiversifiedPortfolio(userId: string, targetValue: number = 100000): Portfolio {
    // Create a well-diversified portfolio
    const techStocks = MarketDataGenerator.getPopularStocks().filter(s => s.sector === 'Technology');
    const healthcareStocks = MarketDataGenerator.getPopularStocks().filter(s => s.sector === 'Healthcare');
    const financeStocks = MarketDataGenerator.getPopularStocks().filter(s => s.sector === 'Financials');
    const otherStocks = MarketDataGenerator.getPopularStocks().filter(s => 
      !['Technology', 'Healthcare', 'Financials'].includes(s.sector)
    );
    
    const holdings: Holding[] = [
      // Tech allocation (40%)
      ...faker.helpers.arrayElements(techStocks, 3).map((stock: any) => 
        this.generateHolding(stock.symbol, stock.name, stock.sector)
      ),
      // Healthcare allocation (20%)
      ...faker.helpers.arrayElements(healthcareStocks, 2).map((stock: any) => 
        this.generateHolding(stock.symbol, stock.name, stock.sector)
      ),
      // Finance allocation (20%)
      ...faker.helpers.arrayElements(financeStocks, 2).map((stock: any) => 
        this.generateHolding(stock.symbol, stock.name, stock.sector)
      ),
      // Other sectors (20%)
      ...faker.helpers.arrayElements(otherStocks, 3).map((stock: any) => 
        this.generateHolding(stock.symbol, stock.name, stock.sector)
      ),
    ];
    
    // Adjust holdings to match target value
    const currentValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
    const scaleFactor = (targetValue * 0.9) / currentValue; // 90% invested, 10% cash
    
    holdings.forEach(holding => {
      holding.shares = parseFloat((holding.shares * scaleFactor).toFixed(2));
      holding.marketValue = parseFloat((holding.shares * holding.currentPrice).toFixed(2));
      holding.costBasis = parseFloat((holding.shares * holding.averageCost).toFixed(2));
      holding.unrealizedGain = holding.marketValue - holding.costBasis;
      holding.unrealizedGainPercent = parseFloat(((holding.unrealizedGain / holding.costBasis) * 100).toFixed(2));
    });
    
    const totalStockValue = holdings.reduce((sum, holding) => sum + holding.marketValue, 0);
    const cashBalance = targetValue - totalStockValue;
    
    return this.generatePortfolio(userId, {
      name: 'Diversified Growth Portfolio',
      description: 'A well-balanced portfolio across multiple sectors for long-term growth',
      holdings,
      totalValue: targetValue,
      cashBalance,
      investedAmount: totalStockValue,
      objective: 'balanced',
      riskLevel: 'medium',
    });
  }
}