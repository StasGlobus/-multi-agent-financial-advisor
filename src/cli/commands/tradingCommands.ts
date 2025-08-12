import { Command } from 'commander';
import chalk from 'chalk';
import { BaseCommand } from './baseCommand.js';
import { TradingOptions } from '../types.js';

export class TradingCommands extends BaseCommand {
  register(program: Command): void {
    const trading = program
      .command('trade')
      .alias('t')
      .description('trading operations');

    trading
      .command('buy <symbol> <quantity>')
      .description('buy shares of a stock')
      .option('--dry-run', 'simulate the trade without executing')
      .option('--type <type>', 'order type (market|limit|stop)', 'market')
      .option('--limit-price <price>', 'limit price for limit orders')
      .option('--force', 'force execution without confirmation')
      .action(async (symbol: string, quantity: string, options: TradingOptions) => {
        await this.buyStock(symbol, quantity, options);
      });

    trading
      .command('sell <symbol> <quantity>')
      .description('sell shares of a stock')
      .option('--dry-run', 'simulate the trade without executing')
      .option('--type <type>', 'order type (market|limit|stop)', 'market')
      .option('--limit-price <price>', 'limit price for limit orders')
      .option('--force', 'force execution without confirmation')
      .action(async (symbol: string, quantity: string, options: TradingOptions) => {
        await this.sellStock(symbol, quantity, options);
      });

    trading
      .command('orders')
      .alias('o')
      .description('show open orders')
      .option('-a, --all', 'show all orders including closed')
      .action(async (options: any) => {
        await this.showOrders(options);
      });

    trading
      .command('history')
      .alias('h')
      .description('show trading history')
      .option('--days <days>', 'number of days to show', '30')
      .option('--symbol <symbol>', 'filter by symbol')
      .action(async (options: any) => {
        await this.showHistory(options);
      });

    trading
      .command('cancel <orderId>')
      .description('cancel an open order')
      .action(async (orderId: string) => {
        await this.cancelOrder(orderId);
      });
  }

  private async buyStock(symbol: string, quantity: string, options: TradingOptions): Promise<void> {
    if (!this.validateSymbol(symbol)) {
      this.formatResponse({
        success: false,
        message: 'Invalid stock symbol format',
        error: 'Symbol must be 1-5 uppercase letters'
      });
      return;
    }

    if (!this.validateQuantity(quantity)) {
      this.formatResponse({
        success: false,
        message: 'Invalid quantity',
        error: 'Quantity must be a positive number'
      });
      return;
    }

    const symbolUpper = symbol.toUpperCase();
    const qty = parseInt(quantity);

    this.verbose(`Initiating buy order: ${qty} shares of ${symbolUpper}`);

    if (options.dryRun) {
      this.log('DRY RUN MODE - No actual trade will be executed', 'warning');
    }

    await this.simulateAgentWork('OrchestratorAgent', 'routing buy order');
    await this.simulateAgentWork('ResearchAgent', 'fetching current market data');
    await this.simulateAgentWork('TransactionAgent', 'validating buy order');

    // Simulate current price
    const currentPrice = 184.50 + (Math.random() - 0.5) * 5; // Mock price with small variation
    const totalCost = currentPrice * qty;
    const estimatedFees = totalCost * 0.001; // 0.1% fee

    console.log(chalk.blue.bold(`\n📈 Buy Order Preview`));
    console.log(chalk.white('─'.repeat(40)));
    console.log(chalk.white('Symbol:'), chalk.cyan.bold(symbolUpper));
    console.log(chalk.white('Quantity:'), chalk.white(qty.toLocaleString()));
    console.log(chalk.white('Current Price:'), chalk.green(`$${currentPrice.toFixed(2)}`));
    console.log(chalk.white('Order Type:'), chalk.yellow(options.orderType || 'market'));
    console.log(chalk.white('Estimated Cost:'), chalk.white(`$${totalCost.toFixed(2)}`));
    console.log(chalk.white('Estimated Fees:'), chalk.gray(`$${estimatedFees.toFixed(2)}`));
    console.log(chalk.white('Total:'), chalk.green.bold(`$${(totalCost + estimatedFees).toFixed(2)}`));

    if (!options.dryRun && !options.force) {
      console.log(chalk.yellow('\nUse --force to execute this order, or --dry-run to simulate'));
      return;
    }

    if (options.dryRun) {
      this.formatResponse({
        success: true,
        message: `DRY RUN: Buy order for ${qty} shares of ${symbolUpper} would be placed`
      });
    } else {
      await this.simulateAgentWork('TransactionAgent', 'executing buy order');
      
      const orderId = `BUY-${symbolUpper}-${Date.now()}`;
      this.formatResponse({
        success: true,
        message: `Buy order executed successfully - Order ID: ${orderId}`,
        data: { orderId, symbol: symbolUpper, quantity: qty, price: currentPrice }
      });
    }
  }

  private async sellStock(symbol: string, quantity: string, options: TradingOptions): Promise<void> {
    if (!this.validateSymbol(symbol)) {
      this.formatResponse({
        success: false,
        message: 'Invalid stock symbol format',
        error: 'Symbol must be 1-5 uppercase letters'
      });
      return;
    }

    if (!this.validateQuantity(quantity)) {
      this.formatResponse({
        success: false,
        message: 'Invalid quantity',
        error: 'Quantity must be a positive number'
      });
      return;
    }

    const symbolUpper = symbol.toUpperCase();
    const qty = parseInt(quantity);

    this.verbose(`Initiating sell order: ${qty} shares of ${symbolUpper}`);

    if (options.dryRun) {
      this.log('DRY RUN MODE - No actual trade will be executed', 'warning');
    }

    await this.simulateAgentWork('OrchestratorAgent', 'routing sell order');
    await this.simulateAgentWork('AnalysisAgent', 'checking portfolio holdings');
    await this.simulateAgentWork('TransactionAgent', 'validating sell order');

    // Simulate current price and holdings check
    const currentPrice = 184.50 + (Math.random() - 0.5) * 5;
    const currentHoldings = 150; // Mock current holdings
    const totalValue = currentPrice * qty;
    const estimatedFees = totalValue * 0.001;

    if (qty > currentHoldings) {
      this.formatResponse({
        success: false,
        message: 'Insufficient holdings',
        error: `You only have ${currentHoldings} shares of ${symbolUpper}`
      });
      return;
    }

    console.log(chalk.blue.bold(`\n📉 Sell Order Preview`));
    console.log(chalk.white('─'.repeat(40)));
    console.log(chalk.white('Symbol:'), chalk.cyan.bold(symbolUpper));
    console.log(chalk.white('Quantity:'), chalk.white(qty.toLocaleString()));
    console.log(chalk.white('Current Holdings:'), chalk.cyan(`${currentHoldings} shares`));
    console.log(chalk.white('Current Price:'), chalk.green(`$${currentPrice.toFixed(2)}`));
    console.log(chalk.white('Order Type:'), chalk.yellow(options.orderType || 'market'));
    console.log(chalk.white('Estimated Proceeds:'), chalk.white(`$${totalValue.toFixed(2)}`));
    console.log(chalk.white('Estimated Fees:'), chalk.gray(`$${estimatedFees.toFixed(2)}`));
    console.log(chalk.white('Net Proceeds:'), chalk.green.bold(`$${(totalValue - estimatedFees).toFixed(2)}`));

    if (!options.dryRun && !options.force) {
      console.log(chalk.yellow('\nUse --force to execute this order, or --dry-run to simulate'));
      return;
    }

    if (options.dryRun) {
      this.formatResponse({
        success: true,
        message: `DRY RUN: Sell order for ${qty} shares of ${symbolUpper} would be placed`
      });
    } else {
      await this.simulateAgentWork('TransactionAgent', 'executing sell order');
      
      const orderId = `SELL-${symbolUpper}-${Date.now()}`;
      this.formatResponse({
        success: true,
        message: `Sell order executed successfully - Order ID: ${orderId}`,
        data: { orderId, symbol: symbolUpper, quantity: qty, price: currentPrice }
      });
    }
  }

  private async showOrders(options: any): Promise<void> {
    await this.simulateAgentWork('TransactionAgent', 'retrieving order data');

    console.log(chalk.blue.bold('\n📋 Open Orders'));
    console.log(chalk.white('─'.repeat(60)));

    const mockOrders = [
      { id: 'ORD-001', symbol: 'AAPL', type: 'BUY', quantity: 50, price: 180.00, status: 'PENDING' },
      { id: 'ORD-002', symbol: 'GOOGL', type: 'SELL', quantity: 25, price: 170.00, status: 'PARTIAL' },
    ];

    if (mockOrders.length === 0) {
      console.log(chalk.gray('No open orders'));
    } else {
      console.log(chalk.white('ID       SYMBOL  TYPE  QTY   PRICE    STATUS'));
      mockOrders.forEach(order => {
        const typeColor = order.type === 'BUY' ? chalk.green : chalk.red;
        const statusColor = order.status === 'PENDING' ? chalk.yellow : 
                           order.status === 'PARTIAL' ? chalk.cyan : chalk.green;
        
        console.log(
          `${order.id.padEnd(8)} ${chalk.cyan(order.symbol.padEnd(6))} ${typeColor(order.type.padEnd(4))} ${order.quantity.toString().padEnd(5)} $${order.price.toFixed(2).padEnd(7)} ${statusColor(order.status)}`
        );
      });
    }

    this.formatResponse({
      success: true,
      message: 'Orders retrieved successfully'
    });
  }

  private async showHistory(options: any): Promise<void> {
    await this.simulateAgentWork('TransactionAgent', 'retrieving trading history');

    const days = parseInt(options.days) || 30;
    console.log(chalk.blue.bold(`\n📜 Trading History (Last ${days} days)`));
    console.log(chalk.white('─'.repeat(70)));

    const mockHistory = [
      { date: '2024-01-15', symbol: 'AAPL', type: 'BUY', quantity: 100, price: 175.50, fees: 1.75 },
      { date: '2024-01-10', symbol: 'MSFT', type: 'BUY', quantity: 75, price: 410.30, fees: 3.08 },
      { date: '2024-01-08', symbol: 'GOOGL', type: 'SELL', quantity: 25, price: 142.80, fees: 0.36 },
    ];

    console.log(chalk.white('DATE       SYMBOL  TYPE  QTY   PRICE    FEES    TOTAL'));
    mockHistory.forEach(trade => {
      const typeColor = trade.type === 'BUY' ? chalk.green : chalk.red;
      const total = trade.quantity * trade.price + (trade.type === 'BUY' ? trade.fees : -trade.fees);
      
      console.log(
        `${trade.date} ${chalk.cyan(trade.symbol.padEnd(6))} ${typeColor(trade.type.padEnd(4))} ${trade.quantity.toString().padEnd(5)} $${trade.price.toFixed(2).padEnd(7)} $${trade.fees.toFixed(2).padEnd(6)} $${total.toFixed(2)}`
      );
    });

    this.formatResponse({
      success: true,
      message: 'Trading history retrieved successfully'
    });
  }

  private async cancelOrder(orderId: string): Promise<void> {
    await this.simulateAgentWork('TransactionAgent', 'cancelling order');

    this.formatResponse({
      success: true,
      message: `Order ${orderId} cancelled successfully`
    });
  }
}