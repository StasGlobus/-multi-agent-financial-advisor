import { UserGenerator } from './generators/userGenerator.js';
import { MarketDataGenerator } from './generators/marketDataGenerator.js';
import { PortfolioGenerator } from './generators/portfolioGenerator.js';
import { TransactionGenerator } from './generators/transactionGenerator.js';
import { AlertGenerator } from './generators/alertGenerator.js';
import { mockDataStore } from './dataStore.js';

export interface SampleDataConfig {
  userCount?: number;
  portfoliosPerUser?: number;
  transactionsPerPortfolio?: number;
  alertsPerUser?: number;
  alertRulesPerUser?: number;
  marketAlertsCount?: number;
  generateRealisticData?: boolean;
}

export class SampleDataService {
  private static readonly DEFAULT_CONFIG: Required<SampleDataConfig> = {
    userCount: 10,
    portfoliosPerUser: 2,
    transactionsPerPortfolio: 50,
    alertsPerUser: 15,
    alertRulesPerUser: 8,
    marketAlertsCount: 25,
    generateRealisticData: true,
  };

  static async generateSampleData(config: SampleDataConfig = {}): Promise<void> {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    
    console.log('Generating sample data with config:', finalConfig);
    
    // Clear existing data
    mockDataStore.clearAllData();

    // Generate market data first (needed for portfolios and transactions)
    await this.generateMarketData();
    
    // Generate users and their associated data
    const users = await this.generateUsers(finalConfig.userCount);
    
    for (const user of users) {
      await this.generateUserData(user.userId, finalConfig);
    }

    // Generate market alerts (global)
    await this.generateMarketAlerts(finalConfig.marketAlertsCount);

    console.log('Sample data generation completed:', mockDataStore.getDataSummary());
  }

  private static async generateMarketData(): Promise<void> {
    console.log('Generating market data...');
    
    // Generate data for all popular stocks
    const popularStocks = MarketDataGenerator.getPopularStocks();
    const marketDataArray = popularStocks.map(stock => 
      MarketDataGenerator.generateMarketData({
        symbol: stock.symbol,
        companyName: stock.name,
        sector: stock.sector as any,
        exchange: stock.exchange as any,
      })
    );

    // Store market data
    mockDataStore.bulkCreateMarketData(marketDataArray);

    // Generate stock quotes for each stock
    marketDataArray.forEach(marketData => {
      const quote = MarketDataGenerator.generateStockQuote(marketData.symbol, marketData.price);
      mockDataStore.updateStockQuote(quote);
    });

    // Generate price history for select stocks (to avoid too much data)
    const selectedStocks = popularStocks.slice(0, 10);
    selectedStocks.forEach(stock => {
      const history = MarketDataGenerator.generatePriceHistory(stock.symbol, 365);
      history.forEach(h => mockDataStore.addPriceHistory(h));
    });

    // Generate trend analysis
    selectedStocks.forEach(stock => {
      const marketData = mockDataStore.getMarketData(stock.symbol);
      if (marketData) {
        const analysis = MarketDataGenerator.generateTrendAnalysis(stock.symbol, marketData.price);
        mockDataStore.updateTrendAnalysis(analysis);
      }
    });
  }

  private static async generateUsers(count: number): Promise<any[]> {
    console.log(`Generating ${count} users...`);
    
    const users = [];
    
    // Create test user first
    const testUser = UserGenerator.generateTestUser();
    mockDataStore.createUser(testUser);
    users.push(testUser);
    
    // Generate additional users
    for (let i = 1; i < count; i++) {
      const user = UserGenerator.generateUser();
      mockDataStore.createUser(user);
      users.push(user);
    }

    return users;
  }

  private static async generateUserData(userId: string, config: Required<SampleDataConfig>): Promise<void> {
    // Generate portfolios for the user
    const portfolios = [];
    
    // First portfolio - diversified
    const diversifiedPortfolio = PortfolioGenerator.generateDiversifiedPortfolio(userId, 150000);
    mockDataStore.createPortfolio(diversifiedPortfolio);
    portfolios.push(diversifiedPortfolio);
    
    // Additional portfolios
    for (let i = 1; i < config.portfoliosPerUser; i++) {
      const portfolio = PortfolioGenerator.generatePortfolio(userId);
      mockDataStore.createPortfolio(portfolio);
      portfolios.push(portfolio);
    }

    // Generate transactions for each portfolio
    for (const portfolio of portfolios) {
      await this.generatePortfolioTransactions(portfolio, config.transactionsPerPortfolio);
    }

    // Generate alerts for the user
    await this.generateUserAlerts(userId, portfolios, config.alertsPerUser);
    
    // Generate alert rules
    await this.generateUserAlertRules(userId, config.alertRulesPerUser);
  }

  private static async generatePortfolioTransactions(portfolio: any, transactionCount: number): Promise<void> {
    const transactions = [];
    
    // Generate some realistic transaction sequences for portfolio holdings
    for (const holding of portfolio.holdings.slice(0, 5)) { // Limit to avoid too much data
      const sequenceTransactions = TransactionGenerator.generateRealisticTransactionSequence(
        portfolio.portfolioId,
        portfolio.userId,
        holding.symbol,
        365
      );
      transactions.push(...sequenceTransactions);
    }
    
    // Fill up to desired count with random transactions
    while (transactions.length < transactionCount) {
      const transaction = TransactionGenerator.generateTransaction(
        portfolio.portfolioId,
        portfolio.userId
      );
      transactions.push(transaction);
    }

    // Store transactions
    mockDataStore.bulkCreateTransactions(transactions.slice(0, transactionCount));

    // Generate some orders
    const orderCount = Math.floor(transactionCount * 0.3);
    for (let i = 0; i < orderCount; i++) {
      const order = TransactionGenerator.generateOrder(portfolio.portfolioId, portfolio.userId);
      mockDataStore.createOrder(order);
    }

    // Generate some dividends
    const dividendCount = Math.floor(transactionCount * 0.1);
    for (let i = 0; i < dividendCount; i++) {
      const dividend = TransactionGenerator.generateDividend(portfolio.portfolioId);
      mockDataStore.createTransaction({
        transactionId: dividend.dividendId,
        portfolioId: portfolio.portfolioId,
        userId: portfolio.userId,
        type: 'dividend',
        symbol: dividend.symbol,
        companyName: dividend.companyName,
        quantity: dividend.sharesHeld,
        price: dividend.dividendPerShare,
        totalAmount: dividend.totalDividend,
        fees: 0,
        netAmount: dividend.netDividend,
        executedAt: dividend.paymentDate,
        settlementDate: dividend.paymentDate,
        status: 'executed',
        createdAt: dividend.createdAt,
        updatedAt: dividend.createdAt,
      });
    }
  }

  private static async generateUserAlerts(userId: string, portfolios: any[], alertCount: number): Promise<void> {
    const alerts = [];
    
    // Generate alerts for each portfolio
    for (const portfolio of portfolios) {
      const portfolioAlerts = AlertGenerator.generateMultipleAlerts(
        userId,
        Math.floor(alertCount / portfolios.length),
        portfolio.portfolioId
      );
      alerts.push(...portfolioAlerts);
    }
    
    // Generate additional general alerts
    while (alerts.length < alertCount) {
      const alert = AlertGenerator.generateAlert(userId);
      alerts.push(alert);
    }

    // Store alerts
    alerts.forEach(alert => mockDataStore.createAlert(alert));
  }

  private static async generateUserAlertRules(userId: string, ruleCount: number): Promise<void> {
    const rules = AlertGenerator.generateAlertRules(userId, ruleCount);
    rules.forEach(rule => mockDataStore.createAlertRule(rule));
  }

  private static async generateMarketAlerts(count: number): Promise<void> {
    console.log(`Generating ${count} market alerts...`);
    
    const marketAlerts = AlertGenerator.generateMarketAlerts(count);
    marketAlerts.forEach(alert => mockDataStore.createMarketAlert(alert));
  }

  // Preset data generation methods
  static async generateDemoData(): Promise<void> {
    await this.generateSampleData({
      userCount: 5,
      portfoliosPerUser: 2,
      transactionsPerPortfolio: 30,
      alertsPerUser: 10,
      alertRulesPerUser: 5,
      marketAlertsCount: 15,
      generateRealisticData: true,
    });
  }

  static async generateTestData(): Promise<void> {
    await this.generateSampleData({
      userCount: 3,
      portfoliosPerUser: 1,
      transactionsPerPortfolio: 10,
      alertsPerUser: 5,
      alertRulesPerUser: 3,
      marketAlertsCount: 5,
      generateRealisticData: true,
    });
  }

  static async generateLargeDataset(): Promise<void> {
    await this.generateSampleData({
      userCount: 50,
      portfoliosPerUser: 3,
      transactionsPerPortfolio: 100,
      alertsPerUser: 25,
      alertRulesPerUser: 12,
      marketAlertsCount: 50,
      generateRealisticData: true,
    });
  }

  // Utility method to get specific test data
  static getTestUser() {
    const users = mockDataStore.getAllUsers({ limit: 100 });
    return users.data.find(user => user.email === 'test.user@example.com');
  }

  static getTestUserPortfolios() {
    const testUser = this.getTestUser();
    if (!testUser) return [];
    return mockDataStore.getUserPortfolios(testUser.userId);
  }

  static getPopularStockData() {
    const popularSymbols = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA'];
    return popularSymbols.map(symbol => mockDataStore.getMarketData(symbol)).filter(Boolean);
  }

  // Data validation and health check
  static validateSampleData(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const summary = mockDataStore.getDataSummary();

    if (summary.users === 0) {
      errors.push('No users found');
    }

    if (summary.marketData === 0) {
      errors.push('No market data found');
    }

    if (summary.portfolios === 0) {
      errors.push('No portfolios found');
    }

    // Check data relationships
    const users = mockDataStore.getAllUsers({ limit: 10 });
    for (const user of users.data) {
      const userPortfolios = mockDataStore.getUserPortfolios(user.userId);
      if (userPortfolios.length === 0) {
        errors.push(`User ${user.userId} has no portfolios`);
      }

      for (const portfolio of userPortfolios) {
        if (portfolio.holdings.length === 0) {
          errors.push(`Portfolio ${portfolio.portfolioId} has no holdings`);
        }

        // Check if holdings reference valid market data
        for (const holding of portfolio.holdings) {
          const marketData = mockDataStore.getMarketData(holding.symbol);
          if (!marketData) {
            errors.push(`Holding ${holding.symbol} in portfolio ${portfolio.portfolioId} has no market data`);
          }
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}