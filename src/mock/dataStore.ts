import { User } from './schemas/user.schema.js';
import { MarketData, StockQuote, PriceHistory, TrendAnalysis } from './schemas/stock.schema.js';
import { Portfolio, PortfolioSummary } from './schemas/portfolio.schema.js';
import { Transaction, Order, Trade, Dividend, TransactionSummary } from './schemas/transaction.schema.js';
import { Alert, AlertRule, Notification, MarketAlert, AlertSummary } from './schemas/alert.schema.js';

export interface QueryOptions {
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filter?: Record<string, any>;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export class MockDataStore {
  private users = new Map<string, User>();
  private marketData = new Map<string, MarketData>();
  private stockQuotes = new Map<string, StockQuote>();
  private priceHistory = new Map<string, PriceHistory[]>();
  private trendAnalysis = new Map<string, TrendAnalysis>();
  private portfolios = new Map<string, Portfolio>();
  private transactions = new Map<string, Transaction>();
  private orders = new Map<string, Order>();
  private trades = new Map<string, Trade>();
  private dividends = new Map<string, Dividend>();
  private alerts = new Map<string, Alert>();
  private alertRules = new Map<string, AlertRule>();
  private notifications = new Map<string, Notification>();
  private marketAlerts = new Map<string, MarketAlert>();

  // User CRUD Operations
  createUser(user: User): User {
    this.users.set(user.userId, { ...user });
    return user;
  }

  getUser(userId: string): User | undefined {
    return this.users.get(userId);
  }

  updateUser(userId: string, updates: Partial<User>): User | undefined {
    const user = this.users.get(userId);
    if (user) {
      const updatedUser = { ...user, ...updates, updatedAt: new Date() };
      this.users.set(userId, updatedUser);
      return updatedUser;
    }
    return undefined;
  }

  deleteUser(userId: string): boolean {
    return this.users.delete(userId);
  }

  getAllUsers(options: QueryOptions = {}): PaginatedResult<User> {
    return this.paginateResults(Array.from(this.users.values()), options);
  }

  // Market Data CRUD Operations
  createMarketData(data: MarketData): MarketData {
    this.marketData.set(data.symbol, { ...data });
    return data;
  }

  getMarketData(symbol: string): MarketData | undefined {
    return this.marketData.get(symbol);
  }

  updateMarketData(symbol: string, updates: Partial<MarketData>): MarketData | undefined {
    const data = this.marketData.get(symbol);
    if (data) {
      const updatedData = { ...data, ...updates, timestamp: new Date() };
      this.marketData.set(symbol, updatedData);
      return updatedData;
    }
    return undefined;
  }

  deleteMarketData(symbol: string): boolean {
    return this.marketData.delete(symbol);
  }

  getAllMarketData(options: QueryOptions = {}): PaginatedResult<MarketData> {
    return this.paginateResults(Array.from(this.marketData.values()), options);
  }

  getMarketDataBySector(sector: string): MarketData[] {
    return Array.from(this.marketData.values()).filter(data => data.sector === sector);
  }

  // Stock Quote Operations
  updateStockQuote(quote: StockQuote): StockQuote {
    this.stockQuotes.set(quote.symbol, { ...quote });
    return quote;
  }

  getStockQuote(symbol: string): StockQuote | undefined {
    return this.stockQuotes.get(symbol);
  }

  getAllStockQuotes(): StockQuote[] {
    return Array.from(this.stockQuotes.values());
  }

  // Price History Operations
  addPriceHistory(history: PriceHistory): void {
    const existing = this.priceHistory.get(history.symbol) || [];
    existing.push(history);
    existing.sort((a, b) => a.date.getTime() - b.date.getTime());
    this.priceHistory.set(history.symbol, existing);
  }

  getPriceHistory(symbol: string, days?: number): PriceHistory[] {
    const history = this.priceHistory.get(symbol) || [];
    if (days) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      return history.filter(h => h.date >= cutoffDate);
    }
    return history;
  }

  // Trend Analysis Operations
  updateTrendAnalysis(analysis: TrendAnalysis): TrendAnalysis {
    this.trendAnalysis.set(analysis.symbol, { ...analysis });
    return analysis;
  }

  getTrendAnalysis(symbol: string): TrendAnalysis | undefined {
    return this.trendAnalysis.get(symbol);
  }

  // Portfolio CRUD Operations
  createPortfolio(portfolio: Portfolio): Portfolio {
    this.portfolios.set(portfolio.portfolioId, { ...portfolio });
    return portfolio;
  }

  getPortfolio(portfolioId: string): Portfolio | undefined {
    return this.portfolios.get(portfolioId);
  }

  updatePortfolio(portfolioId: string, updates: Partial<Portfolio>): Portfolio | undefined {
    const portfolio = this.portfolios.get(portfolioId);
    if (portfolio) {
      const updatedPortfolio = { ...portfolio, ...updates, updatedAt: new Date() };
      this.portfolios.set(portfolioId, updatedPortfolio);
      return updatedPortfolio;
    }
    return undefined;
  }

  deletePortfolio(portfolioId: string): boolean {
    return this.portfolios.delete(portfolioId);
  }

  getUserPortfolios(userId: string): Portfolio[] {
    return Array.from(this.portfolios.values()).filter(p => p.userId === userId);
  }

  getAllPortfolios(options: QueryOptions = {}): PaginatedResult<Portfolio> {
    return this.paginateResults(Array.from(this.portfolios.values()), options);
  }

  // Transaction CRUD Operations
  createTransaction(transaction: Transaction): Transaction {
    this.transactions.set(transaction.transactionId, { ...transaction });
    return transaction;
  }

  getTransaction(transactionId: string): Transaction | undefined {
    return this.transactions.get(transactionId);
  }

  updateTransaction(transactionId: string, updates: Partial<Transaction>): Transaction | undefined {
    const transaction = this.transactions.get(transactionId);
    if (transaction) {
      const updatedTransaction = { ...transaction, ...updates, updatedAt: new Date() };
      this.transactions.set(transactionId, updatedTransaction);
      return updatedTransaction;
    }
    return undefined;
  }

  deleteTransaction(transactionId: string): boolean {
    return this.transactions.delete(transactionId);
  }

  getPortfolioTransactions(portfolioId: string, options: QueryOptions = {}): PaginatedResult<Transaction> {
    const transactions = Array.from(this.transactions.values())
      .filter(t => t.portfolioId === portfolioId)
      .sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime());
    return this.paginateResults(transactions, options);
  }

  getUserTransactions(userId: string, options: QueryOptions = {}): PaginatedResult<Transaction> {
    const transactions = Array.from(this.transactions.values())
      .filter(t => t.userId === userId)
      .sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime());
    return this.paginateResults(transactions, options);
  }

  getTransactionsBySymbol(symbol: string): Transaction[] {
    return Array.from(this.transactions.values()).filter(t => t.symbol === symbol);
  }

  // Order CRUD Operations
  createOrder(order: Order): Order {
    this.orders.set(order.orderId, { ...order });
    return order;
  }

  getOrder(orderId: string): Order | undefined {
    return this.orders.get(orderId);
  }

  updateOrder(orderId: string, updates: Partial<Order>): Order | undefined {
    const order = this.orders.get(orderId);
    if (order) {
      const updatedOrder = { ...order, ...updates, updatedAt: new Date() };
      this.orders.set(orderId, updatedOrder);
      return updatedOrder;
    }
    return undefined;
  }

  deleteOrder(orderId: string): boolean {
    return this.orders.delete(orderId);
  }

  getPortfolioOrders(portfolioId: string): Order[] {
    return Array.from(this.orders.values())
      .filter(o => o.portfolioId === portfolioId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // Alert CRUD Operations
  createAlert(alert: Alert): Alert {
    this.alerts.set(alert.alertId, { ...alert });
    return alert;
  }

  getAlert(alertId: string): Alert | undefined {
    return this.alerts.get(alertId);
  }

  updateAlert(alertId: string, updates: Partial<Alert>): Alert | undefined {
    const alert = this.alerts.get(alertId);
    if (alert) {
      const updatedAlert = { ...alert, ...updates, updatedAt: new Date() };
      this.alerts.set(alertId, updatedAlert);
      return updatedAlert;
    }
    return undefined;
  }

  deleteAlert(alertId: string): boolean {
    return this.alerts.delete(alertId);
  }

  getUserAlerts(userId: string, options: QueryOptions = {}): PaginatedResult<Alert> {
    const alerts = Array.from(this.alerts.values())
      .filter(a => a.userId === userId)
      .sort((a, b) => b.triggeredAt.getTime() - a.triggeredAt.getTime());
    return this.paginateResults(alerts, options);
  }

  getUnreadAlerts(userId: string): Alert[] {
    return Array.from(this.alerts.values())
      .filter(a => a.userId === userId && !a.isRead)
      .sort((a, b) => b.triggeredAt.getTime() - a.triggeredAt.getTime());
  }

  markAlertAsRead(alertId: string): Alert | undefined {
    return this.updateAlert(alertId, { isRead: true, acknowledgedAt: new Date() });
  }

  // Alert Rule CRUD Operations
  createAlertRule(rule: AlertRule): AlertRule {
    this.alertRules.set(rule.ruleId, { ...rule });
    return rule;
  }

  getAlertRule(ruleId: string): AlertRule | undefined {
    return this.alertRules.get(ruleId);
  }

  updateAlertRule(ruleId: string, updates: Partial<AlertRule>): AlertRule | undefined {
    const rule = this.alertRules.get(ruleId);
    if (rule) {
      const updatedRule = { ...rule, ...updates, updatedAt: new Date() };
      this.alertRules.set(ruleId, updatedRule);
      return updatedRule;
    }
    return undefined;
  }

  deleteAlertRule(ruleId: string): boolean {
    return this.alertRules.delete(ruleId);
  }

  getUserAlertRules(userId: string): AlertRule[] {
    return Array.from(this.alertRules.values()).filter(r => r.userId === userId);
  }

  getEnabledAlertRules(userId: string): AlertRule[] {
    return Array.from(this.alertRules.values())
      .filter(r => r.userId === userId && r.isEnabled);
  }

  // Market Alert Operations
  createMarketAlert(alert: MarketAlert): MarketAlert {
    this.marketAlerts.set(alert.marketAlertId, { ...alert });
    return alert;
  }

  getMarketAlert(marketAlertId: string): MarketAlert | undefined {
    return this.marketAlerts.get(marketAlertId);
  }

  getAllMarketAlerts(options: QueryOptions = {}): PaginatedResult<MarketAlert> {
    const alerts = Array.from(this.marketAlerts.values())
      .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
    return this.paginateResults(alerts, options);
  }

  getMarketAlertsByType(type: string): MarketAlert[] {
    return Array.from(this.marketAlerts.values()).filter(a => a.type === type);
  }

  // Utility Methods
  private paginateResults<T>(data: T[], options: QueryOptions): PaginatedResult<T> {
    const { limit = 50, offset = 0, sortBy, sortOrder = 'desc' } = options;
    
    // Apply sorting if specified
    if (sortBy) {
      data.sort((a, b) => {
        const aValue = (a as any)[sortBy];
        const bValue = (b as any)[sortBy];
        const comparison = aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
        return sortOrder === 'asc' ? comparison : -comparison;
      });
    }

    const total = data.length;
    const pageSize = limit;
    const page = Math.floor(offset / limit) + 1;
    const totalPages = Math.ceil(total / pageSize);
    const paginatedData = data.slice(offset, offset + limit);

    return {
      data: paginatedData,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  // Search Methods
  searchStocks(query: string): MarketData[] {
    const normalizedQuery = query.toLowerCase();
    return Array.from(this.marketData.values()).filter(
      stock =>
        stock.symbol.toLowerCase().includes(normalizedQuery) ||
        stock.companyName.toLowerCase().includes(normalizedQuery)
    );
  }

  searchPortfolios(userId: string, query: string): Portfolio[] {
    const normalizedQuery = query.toLowerCase();
    return this.getUserPortfolios(userId).filter(
      portfolio =>
        portfolio.name.toLowerCase().includes(normalizedQuery) ||
        portfolio.description?.toLowerCase().includes(normalizedQuery)
    );
  }

  // Bulk Operations
  bulkCreateTransactions(transactions: Transaction[]): Transaction[] {
    transactions.forEach(transaction => {
      this.transactions.set(transaction.transactionId, { ...transaction });
    });
    return transactions;
  }

  bulkCreateMarketData(dataArray: MarketData[]): MarketData[] {
    dataArray.forEach(data => {
      this.marketData.set(data.symbol, { ...data });
    });
    return dataArray;
  }

  // Data Reset and Management
  clearAllData(): void {
    this.users.clear();
    this.marketData.clear();
    this.stockQuotes.clear();
    this.priceHistory.clear();
    this.trendAnalysis.clear();
    this.portfolios.clear();
    this.transactions.clear();
    this.orders.clear();
    this.trades.clear();
    this.dividends.clear();
    this.alerts.clear();
    this.alertRules.clear();
    this.notifications.clear();
    this.marketAlerts.clear();
  }

  getDataSummary() {
    return {
      users: this.users.size,
      marketData: this.marketData.size,
      portfolios: this.portfolios.size,
      transactions: this.transactions.size,
      orders: this.orders.size,
      alerts: this.alerts.size,
      alertRules: this.alertRules.size,
      marketAlerts: this.marketAlerts.size,
    };
  }

  // Export data for persistence
  exportData() {
    return {
      users: Array.from(this.users.entries()),
      marketData: Array.from(this.marketData.entries()),
      portfolios: Array.from(this.portfolios.entries()),
      transactions: Array.from(this.transactions.entries()),
      orders: Array.from(this.orders.entries()),
      alerts: Array.from(this.alerts.entries()),
      alertRules: Array.from(this.alertRules.entries()),
      marketAlerts: Array.from(this.marketAlerts.entries()),
    };
  }

  // Import data from backup
  importData(data: ReturnType<MockDataStore['exportData']>) {
    this.clearAllData();
    
    data.users?.forEach(([key, value]) => this.users.set(key, value));
    data.marketData?.forEach(([key, value]) => this.marketData.set(key, value));
    data.portfolios?.forEach(([key, value]) => this.portfolios.set(key, value));
    data.transactions?.forEach(([key, value]) => this.transactions.set(key, value));
    data.orders?.forEach(([key, value]) => this.orders.set(key, value));
    data.alerts?.forEach(([key, value]) => this.alerts.set(key, value));
    data.alertRules?.forEach(([key, value]) => this.alertRules.set(key, value));
    data.marketAlerts?.forEach(([key, value]) => this.marketAlerts.set(key, value));
  }
}

// Singleton instance
export const mockDataStore = new MockDataStore();