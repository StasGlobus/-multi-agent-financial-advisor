import { BaseAgent } from '../base/BaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  TradeOrder,
  TradeValidation,
  AgentStateUpdate 
} from '../base/AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { MockData, Transaction, Order, Trade, Portfolio, MarketData } from '../../mock/index.js';

export class TransactionAgent extends BaseAgent {
  constructor() {
    super({
      name: 'TransactionAgent',
      version: '1.0.0',
      description: 'Executes trades, validates orders, and manages portfolio transactions',
      capabilities: [
        AgentCapability.ORDER_EXECUTION,
        AgentCapability.ORDER_VALIDATION,
        AgentCapability.PORTFOLIO_REBALANCING,
        AgentCapability.TRANSACTION_DATA_ACCESS,
      ],
      timeout: 60000, // 60 seconds for transaction processing
      retryAttempts: 2, // Lower retry for financial operations
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.ORDER_EXECUTION,
      AgentCapability.ORDER_VALIDATION,
      AgentCapability.PORTFOLIO_REBALANCING,
      AgentCapability.TRANSACTION_DATA_ACCESS,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    // Transaction agent needs user context and market data
    return !!(state.user || state.userId) && state.portfolios !== undefined;
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting transaction processing', {
      requestId: state.requestId,
      requestType: state.requestType,
      userQuery: state.userQuery,
      requiresApproval: state.requiresHumanApproval,
    });

    const transactionResults: Record<string, any> = {};

    try {
      // Phase 1: Parse transaction request
      this.reportProgress(10, 'Parsing transaction request...');
      const transactionPlan = await this.parseTransactionRequest(state);
      
      // Phase 2: Validate transactions
      this.reportProgress(30, 'Validating transactions...');
      const validationResults = await this.validateTransactions(transactionPlan, state);
      transactionResults.validations = validationResults;
      
      // Phase 3: Check human approval requirement
      if (state.requiresHumanApproval) {
        this.reportProgress(50, 'Awaiting human approval...');
        const approvalResult = await this.simulateHumanApproval(transactionPlan, validationResults);
        transactionResults.approval = approvalResult;
        
        if (!approvalResult.approved) {
          this.reportWarning('Transactions not approved by user');
          transactionResults.status = 'rejected';
          return StateManager.updateTransactionResults(state, transactionResults);
        }
      }

      // Phase 4: Execute transactions
      this.reportProgress(70, 'Executing transactions...');
      const executionResults = await this.executeTransactions(transactionPlan, state);
      transactionResults.executions = executionResults;
      
      // Phase 5: Update portfolios
      this.reportProgress(90, 'Updating portfolio positions...');
      const updatedPortfolios = await this.updatePortfolios(executionResults, state.portfolios);
      transactionResults.updatedPortfolios = updatedPortfolios;

      this.reportProgress(100, 'Transaction processing complete');

      // Emit completion event
      this.emitEvent(AgentEventType.TRANSACTION_EXECUTED, {
        transactionCount: executionResults.length,
        totalValue: executionResults.reduce((sum, t) => sum + (t.totalValue || 0), 0),
        status: 'completed',
      });

      transactionResults.status = 'completed';
      return StateManager.updateTransactionResults(state, transactionResults);

    } catch (error) {
      const agentError = this.handleError(error, 'Transaction execution failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  // Parse transaction request from user query
  private async parseTransactionRequest(state: AgentState): Promise<TransactionPlan> {
    const { userQuery, researchResults, analysisResults } = state;
    
    this.log('Parsing transaction request', { userQuery });
    
    // Extract trade orders from user query
    const orders = this.extractTradeOrders(userQuery);
    
    // Enhance with research data if available
    if (researchResults?.marketData) {
      this.enhanceOrdersWithMarketData(orders, researchResults.marketData);
    }
    
    // Add analysis insights if available
    let riskAssessment;
    if (analysisResults?.riskAssessment) {
      riskAssessment = this.assessTransactionRisk(orders, analysisResults);
    }
    
    return {
      orders,
      requestType: this.determineTransactionType(userQuery),
      estimatedValue: this.calculateEstimatedValue(orders, researchResults?.marketData),
      riskAssessment,
      requiresApproval: this.requiresApproval(orders),
      portfolioId: this.determineTargetPortfolio(state.portfolios),
    };
  }

  // Extract trade orders from user query
  private extractTradeOrders(query: string): TradeOrder[] {
    const orders: TradeOrder[] = [];
    const lowerQuery = query.toLowerCase();
    
    // Simple pattern matching for trade requests
    const buyMatches = query.match(/buy\s+(\d+)\s+(?:shares?\s+of\s+)?([A-Z]{1,5})(?:\s+at\s+\$?(\d+(?:\.\d{2})?))?/gi);
    const sellMatches = query.match(/sell\s+(\d+)\s+(?:shares?\s+of\s+)?([A-Z]{1,5})(?:\s+at\s+\$?(\d+(?:\.\d{2})?))?/gi);
    
    // Process buy orders
    if (buyMatches) {
      for (const match of buyMatches) {
        const parts = match.match(/buy\s+(\d+)\s+(?:shares?\s+of\s+)?([A-Z]{1,5})(?:\s+at\s+\$?(\d+(?:\.\d{2})?))?/i);
        if (parts) {
          orders.push({
            symbol: parts[2],
            action: 'buy',
            quantity: parseInt(parts[1]),
            orderType: parts[3] ? 'limit' : 'market',
            price: parts[3] ? parseFloat(parts[3]) : undefined,
            timeInForce: 'day',
          });
        }
      }
    }
    
    // Process sell orders
    if (sellMatches) {
      for (const match of sellMatches) {
        const parts = match.match(/sell\s+(\d+)\s+(?:shares?\s+of\s+)?([A-Z]{1,5})(?:\s+at\s+\$?(\d+(?:\.\d{2})?))?/i);
        if (parts) {
          orders.push({
            symbol: parts[2],
            action: 'sell',
            quantity: parseInt(parts[1]),
            orderType: parts[3] ? 'limit' : 'market',
            price: parts[3] ? parseFloat(parts[3]) : undefined,
            timeInForce: 'day',
          });
        }
      }
    }
    
    // If no explicit orders found, try to infer from general instructions
    if (orders.length === 0) {
      const inferredOrders = this.inferOrdersFromQuery(query);
      orders.push(...inferredOrders);
    }
    
    return orders;
  }

  // Infer orders from general query patterns
  private inferOrdersFromQuery(query: string): TradeOrder[] {
    const orders: TradeOrder[] = [];
    const lowerQuery = query.toLowerCase();
    
    // Extract symbols
    const symbols = query.match(/\b[A-Z]{1,5}\b/g) || [];
    
    if (symbols.length > 0) {
      // Determine action based on keywords
      let action: 'buy' | 'sell' = 'buy';
      if (lowerQuery.includes('sell') || lowerQuery.includes('liquidate') || lowerQuery.includes('dispose')) {
        action = 'sell';
      }
      
      // Create sample orders for each symbol
      for (const symbol of symbols.slice(0, 3)) { // Limit to 3 symbols
        orders.push({
          symbol,
          action,
          quantity: 10, // Default small quantity for demo
          orderType: 'market',
          timeInForce: 'day',
          metadata: { inferred: true, originalQuery: query },
        });
      }
    }
    
    return orders;
  }

  // Enhance orders with current market data
  private enhanceOrdersWithMarketData(orders: TradeOrder[], marketData: MarketData[]): void {
    const marketDataMap = new Map<string, MarketData>();
    marketData.forEach(data => marketDataMap.set(data.symbol, data));
    
    for (const order of orders) {
      const data = marketDataMap.get(order.symbol);
      if (data) {
        // Set market price if not specified
        if (!order.price && order.orderType === 'market') {
          order.price = data.currentPrice;
        }
        
        // Add market context to metadata
        order.metadata = {
          ...order.metadata,
          currentPrice: data.currentPrice,
          dayChange: data.dayChange,
          dayChangePercentage: data.dayChangePercentage,
        };
      }
    }
  }

  // Validate all transactions
  private async validateTransactions(plan: TransactionPlan, state: AgentState): Promise<TransactionValidation[]> {
    const validations: TransactionValidation[] = [];
    
    for (const order of plan.orders) {
      const validation = await this.validateSingleTransaction(order, state);
      validations.push(validation);
    }
    
    this.log('Transaction validations completed', {
      total: validations.length,
      valid: validations.filter(v => v.isValid).length,
      invalid: validations.filter(v => !v.isValid).length,
    });
    
    return validations;
  }

  // Validate a single transaction
  private async validateSingleTransaction(order: TradeOrder, state: AgentState): Promise<TransactionValidation> {
    const validation: TransactionValidation = {
      isValid: true,
      errors: [],
      warnings: [],
      estimatedCost: 0,
      estimatedFees: 0,
    };
    
    // Basic order validation
    if (!order.symbol || order.symbol.length < 1 || order.symbol.length > 5) {
      validation.isValid = false;
      validation.errors.push('Invalid symbol format');
    }
    
    if (order.quantity <= 0) {
      validation.isValid = false;
      validation.errors.push('Quantity must be positive');
    }
    
    if (order.orderType === 'limit' && (!order.price || order.price <= 0)) {
      validation.isValid = false;
      validation.errors.push('Limit orders must have a valid price');
    }
    
    // Portfolio validation for sell orders
    if (order.action === 'sell') {
      const hasPosition = this.checkPosition(order.symbol, order.quantity, state.portfolios);
      if (!hasPosition.sufficient) {
        validation.isValid = false;
        validation.errors.push(`Insufficient position in ${order.symbol}. Available: ${hasPosition.available}, Requested: ${order.quantity}`);
      }
    }
    
    // Cost calculations
    const currentPrice = order.price || order.metadata?.currentPrice || 100; // Fallback price
    validation.estimatedCost = order.quantity * currentPrice;
    validation.estimatedFees = this.calculateFees(validation.estimatedCost);
    
    // Risk assessment
    if (validation.estimatedCost > 50000) {
      validation.warnings.push('Large transaction size - consider splitting order');
    }
    
    if (order.orderType === 'market') {
      validation.warnings.push('Market order may execute at unexpected price due to volatility');
    }
    
    return validation;
  }

  // Check if user has sufficient position for sell order
  private checkPosition(symbol: string, requestedQuantity: number, portfolios: Portfolio[]): {
    sufficient: boolean;
    available: number;
  } {
    let totalAvailable = 0;
    
    for (const portfolio of portfolios || []) {
      for (const holding of portfolio.holdings || []) {
        if (holding.symbol === symbol) {
          totalAvailable += holding.quantity;
        }
      }
    }
    
    return {
      sufficient: totalAvailable >= requestedQuantity,
      available: totalAvailable,
    };
  }

  // Simulate human approval process
  private async simulateHumanApproval(
    plan: TransactionPlan, 
    validations: TransactionValidation[]
  ): Promise<ApprovalResult> {
    // Simulate approval logic based on transaction characteristics
    const totalValue = validations.reduce((sum, v) => sum + v.estimatedCost, 0);
    const hasErrors = validations.some(v => !v.isValid);
    const hasWarnings = validations.some(v => v.warnings.length > 0);
    
    // Auto-reject if there are errors
    if (hasErrors) {
      return {
        approved: false,
        reason: 'Transactions contain validation errors',
        approver: 'system',
        timestamp: new Date(),
      };
    }
    
    // Simulate different approval scenarios
    let approved = true;
    let reason = 'Transactions approved automatically';
    
    // Large transactions need manual approval
    if (totalValue > 100000) {
      approved = Math.random() > 0.3; // 70% approval rate for large transactions
      reason = approved ? 'Large transaction approved' : 'Large transaction requires additional review';
    }
    
    // High-risk transactions
    if (hasWarnings) {
      approved = Math.random() > 0.2; // 80% approval rate with warnings
      reason = approved ? 'Transaction approved with warnings noted' : 'Transaction rejected due to risk concerns';
    }
    
    this.log('Approval simulation result', { approved, reason, totalValue });
    
    return {
      approved,
      reason,
      approver: 'simulated_user',
      timestamp: new Date(),
      conditions: approved && hasWarnings ? ['Monitor execution closely'] : undefined,
    };
  }

  // Execute validated transactions
  private async executeTransactions(plan: TransactionPlan, state: AgentState): Promise<TransactionExecution[]> {
    const executions: TransactionExecution[] = [];
    
    for (const order of plan.orders) {
      try {
        const execution = await this.executeSingleTransaction(order, state);
        executions.push(execution);
        
        // Brief delay between executions
        await this.sleep(100);
      } catch (error) {
        const errorExecution: TransactionExecution = {
          orderId: this.generateOrderId(),
          status: 'failed',
          error: error instanceof Error ? error.message : 'Execution failed',
          timestamp: new Date(),
          order,
        };
        executions.push(errorExecution);
      }
    }
    
    return executions;
  }

  // Execute a single transaction
  private async executeSingleTransaction(order: TradeOrder, state: AgentState): Promise<TransactionExecution> {
    this.incrementApiCall();
    
    // Simulate market execution
    const marketPrice = order.metadata?.currentPrice || order.price || 100;
    const executionPrice = this.simulateExecutionPrice(order, marketPrice);
    const totalValue = order.quantity * executionPrice;
    const fees = this.calculateFees(totalValue);
    
    // Create transaction record
    const transaction: Transaction = MockData.generators.transaction.generateTransaction(
      state.userId || 'demo-user',
      plan.portfolioId || 'demo-portfolio'
    );
    
    // Customize transaction based on order
    transaction.amount = order.action === 'buy' ? totalValue + fees : totalValue - fees;
    transaction.description = `${order.action.toUpperCase()} ${order.quantity} shares of ${order.symbol}`;
    transaction.type = order.action === 'buy' ? 'buy' : 'sell';
    transaction.status = 'completed';
    
    // Store transaction
    await MockData.store.addTransactions([transaction]);
    
    const execution: TransactionExecution = {
      orderId: this.generateOrderId(),
      transactionId: transaction.id,
      status: 'completed',
      executionPrice,
      executedQuantity: order.quantity,
      totalValue,
      fees,
      timestamp: new Date(),
      order,
    };
    
    this.log('Transaction executed', {
      symbol: order.symbol,
      action: order.action,
      quantity: order.quantity,
      price: executionPrice,
      totalValue,
    });
    
    return execution;
  }

  // Simulate realistic execution price
  private simulateExecutionPrice(order: TradeOrder, marketPrice: number): number {
    if (order.orderType === 'limit' && order.price) {
      // Limit orders execute at limit price or better
      return order.action === 'buy' 
        ? Math.min(order.price, marketPrice)
        : Math.max(order.price, marketPrice);
    }
    
    // Market orders have slight slippage
    const slippage = (Math.random() - 0.5) * 0.02; // ±1% slippage
    return marketPrice * (1 + slippage);
  }

  // Update portfolio positions after execution
  private async updatePortfolios(executions: TransactionExecution[], portfolios: Portfolio[]): Promise<Portfolio[]> {
    const updatedPortfolios = [...portfolios];
    
    for (const execution of executions) {
      if (execution.status === 'completed') {
        await this.updatePortfolioPosition(execution, updatedPortfolios);
      }
    }
    
    return updatedPortfolios;
  }

  // Update a specific portfolio position
  private async updatePortfolioPosition(execution: TransactionExecution, portfolios: Portfolio[]): Promise<void> {
    const { order, executionPrice, executedQuantity } = execution;
    
    // Find the target portfolio (use first one for demo)
    const portfolio = portfolios[0];
    if (!portfolio) return;
    
    // Find existing holding or create new one
    let holding = portfolio.holdings?.find(h => h.symbol === order.symbol);
    
    if (!holding && order.action === 'buy') {
      // Create new holding
      holding = {
        symbol: order.symbol,
        quantity: 0,
        averageCost: 0,
        currentPrice: executionPrice,
        totalValue: 0,
        dayChange: 0,
        dayChangePercentage: 0,
      };
      portfolio.holdings = portfolio.holdings || [];
      portfolio.holdings.push(holding);
    }
    
    if (holding) {
      if (order.action === 'buy') {
        // Update for buy
        const newTotalCost = (holding.quantity * holding.averageCost) + (executedQuantity * executionPrice);
        const newQuantity = holding.quantity + executedQuantity;
        
        holding.quantity = newQuantity;
        holding.averageCost = newTotalCost / newQuantity;
        holding.currentPrice = executionPrice;
        holding.totalValue = newQuantity * executionPrice;
      } else if (order.action === 'sell') {
        // Update for sell
        holding.quantity = Math.max(0, holding.quantity - executedQuantity);
        holding.currentPrice = executionPrice;
        holding.totalValue = holding.quantity * executionPrice;
        
        // Remove holding if quantity is zero
        if (holding.quantity === 0) {
          const index = portfolio.holdings!.indexOf(holding);
          if (index > -1) {
            portfolio.holdings!.splice(index, 1);
          }
        }
      }
    }
    
    // Update portfolio total value
    portfolio.totalValue = (portfolio.holdings || []).reduce(
      (sum, h) => sum + h.totalValue, 0
    );
  }

  // Helper methods
  private determineTransactionType(query: string): TransactionType {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('rebalance')) return 'rebalance';
    if (lowerQuery.includes('liquidate')) return 'liquidate';
    if (lowerQuery.includes('buy') && lowerQuery.includes('sell')) return 'swap';
    if (lowerQuery.includes('buy')) return 'buy';
    if (lowerQuery.includes('sell')) return 'sell';
    
    return 'general';
  }

  private calculateEstimatedValue(orders: TradeOrder[], marketData?: MarketData[]): number {
    const marketDataMap = new Map<string, number>();
    marketData?.forEach(data => marketDataMap.set(data.symbol, data.currentPrice));
    
    return orders.reduce((sum, order) => {
      const price = order.price || marketDataMap.get(order.symbol) || 100;
      return sum + (order.quantity * price);
    }, 0);
  }

  private assessTransactionRisk(orders: TradeOrder[], analysisResults: any): TransactionRiskAssessment {
    const portfolioRisk = analysisResults.riskAssessment?.overallRiskLevel || 'medium';
    const orderRisk = orders.length > 3 ? 'high' : orders.length > 1 ? 'medium' : 'low';
    
    return {
      portfolioRisk,
      orderRisk,
      overallRisk: this.combineRiskLevels(portfolioRisk, orderRisk),
      factors: this.identifyTransactionRiskFactors(orders),
    };
  }

  private combineRiskLevels(risk1: string, risk2: string): 'low' | 'medium' | 'high' {
    const riskLevels = { low: 1, medium: 2, high: 3 };
    const combined = Math.max(riskLevels[risk1 as keyof typeof riskLevels] || 2, 
                             riskLevels[risk2 as keyof typeof riskLevels] || 2);
    
    if (combined >= 3) return 'high';
    if (combined >= 2) return 'medium';
    return 'low';
  }

  private identifyTransactionRiskFactors(orders: TradeOrder[]): string[] {
    const factors: string[] = [];
    
    const totalValue = orders.reduce((sum, order) => {
      return sum + (order.quantity * (order.price || 100));
    }, 0);
    
    if (totalValue > 100000) factors.push('Large transaction value');
    if (orders.length > 5) factors.push('Multiple simultaneous orders');
    if (orders.some(o => o.orderType === 'market')) factors.push('Market order slippage risk');
    
    return factors;
  }

  private requiresApproval(orders: TradeOrder[]): boolean {
    const totalValue = orders.reduce((sum, order) => {
      return sum + (order.quantity * (order.price || 100));
    }, 0);
    
    return totalValue > 10000 || orders.length > 3;
  }

  private determineTargetPortfolio(portfolios: Portfolio[]): string | undefined {
    return portfolios?.[0]?.id;
  }

  private calculateFees(transactionValue: number): number {
    // Simulate broker fees: $0 for demo, real brokers might charge $0-$10 per transaction
    return 0;
  }

  private generateOrderId(): string {
    return `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Type definitions for transaction-specific data structures
interface TransactionPlan {
  orders: TradeOrder[];
  requestType: TransactionType;
  estimatedValue: number;
  riskAssessment?: TransactionRiskAssessment;
  requiresApproval: boolean;
  portfolioId?: string;
}

interface TransactionValidation extends TradeValidation {
  // Additional validation fields specific to our implementation
}

interface ApprovalResult {
  approved: boolean;
  reason: string;
  approver: string;
  timestamp: Date;
  conditions?: string[];
}

interface TransactionExecution {
  orderId: string;
  transactionId?: string;
  status: 'completed' | 'failed' | 'pending';
  executionPrice?: number;
  executedQuantity?: number;
  totalValue?: number;
  fees?: number;
  timestamp: Date;
  order: TradeOrder;
  error?: string;
}

interface TransactionRiskAssessment {
  portfolioRisk: string;
  orderRisk: string;
  overallRisk: 'low' | 'medium' | 'high';
  factors: string[];
}

type TransactionType = 'buy' | 'sell' | 'swap' | 'rebalance' | 'liquidate' | 'general';