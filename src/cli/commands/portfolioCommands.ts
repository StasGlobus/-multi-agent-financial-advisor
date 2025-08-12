import { Command } from 'commander';
import chalk from 'chalk';
import { BaseCommand } from './baseCommand.js';
import { PortfolioOptions } from '../types.js';

export class PortfolioCommands extends BaseCommand {
  register(program: Command): void {
    const portfolio = program
      .command('portfolio')
      .alias('pf')
      .description('portfolio management commands');

    portfolio
      .command('show')
      .alias('s')
      .description('display current portfolio')
      .option('-f, --format <type>', 'output format (table|json|summary)', 'table')
      .option('--sort-by <field>', 'sort by field (value|change|symbol)', 'value')
      .option('--metrics', 'include performance metrics')
      .action(async (options: PortfolioOptions) => {
        await this.showPortfolio(options);
      });

    portfolio
      .command('summary')
      .description('show portfolio summary')
      .action(async () => {
        await this.showSummary();
      });

    portfolio
      .command('holdings')
      .alias('h')
      .description('list all holdings')
      .option('-f, --format <type>', 'output format (table|json)', 'table')
      .action(async (options: PortfolioOptions) => {
        await this.showHoldings(options);
      });

    portfolio
      .command('performance')
      .alias('perf')
      .description('show portfolio performance metrics')
      .option('--timeframe <period>', 'time period (1d|1w|1m|3m|1y)', '1m')
      .action(async (options: PortfolioOptions) => {
        await this.showPerformance(options);
      });

    portfolio
      .command('allocation')
      .alias('alloc')
      .description('show portfolio allocation breakdown')
      .action(async () => {
        await this.showAllocation();
      });
  }

  private async showPortfolio(options: PortfolioOptions): Promise<void> {
    this.verbose('Fetching portfolio data...');
    
    await this.simulateAgentWork('OrchestratorAgent', 'portfolio analysis');
    await this.simulateAgentWork('AnalysisAgent', 'calculating portfolio metrics');

    // Simulate portfolio data display
    const mockData = {
      totalValue: 125750.50,
      todayChange: 2347.80,
      todayChangePercent: 1.9,
      holdings: [
        { symbol: 'AAPL', shares: 100, value: 18450.00, change: 1.2 },
        { symbol: 'GOOGL', shares: 50, value: 16750.00, change: -0.8 },
        { symbol: 'MSFT', shares: 75, value: 32100.00, change: 2.3 },
      ]
    };

    console.log(chalk.blue.bold('\n📊 Portfolio Overview'));
    console.log(chalk.white('─'.repeat(50)));
    
    const changeColor = mockData.todayChange >= 0 ? chalk.green : chalk.red;
    const changeSymbol = mockData.todayChange >= 0 ? '↗' : '↘';
    
    console.log(chalk.white('Total Value:'), chalk.green.bold(`$${mockData.totalValue.toLocaleString()}`));
    console.log(chalk.white('Today\'s Change:'), changeColor(`${changeSymbol} $${Math.abs(mockData.todayChange).toLocaleString()} (${mockData.todayChangePercent}%)`));
    
    if (options.format === 'table') {
      console.log(chalk.blue.bold('\n💼 Holdings'));
      console.log(chalk.white('─'.repeat(50)));
      console.log(chalk.white('SYMBOL   SHARES    VALUE      CHANGE'));
      mockData.holdings.forEach(holding => {
        const changeColor = holding.change >= 0 ? chalk.green : chalk.red;
        console.log(
          `${chalk.cyan(holding.symbol.padEnd(8))} ${holding.shares.toString().padEnd(8)} $${holding.value.toLocaleString().padEnd(10)} ${changeColor(holding.change >= 0 ? '+' : '')}${changeColor(holding.change)}%`
        );
      });
    }

    this.formatResponse({
      success: true,
      message: 'Portfolio data retrieved successfully',
      data: options.format === 'json' ? mockData : undefined
    });
  }

  private async showSummary(): Promise<void> {
    await this.simulateAgentWork('AnalysisAgent', 'generating portfolio summary');

    console.log(chalk.blue.bold('\n📈 Portfolio Summary'));
    console.log(chalk.white('─'.repeat(40)));
    console.log(chalk.white('Account Balance:'), chalk.green('$125,750.50'));
    console.log(chalk.white('Available Cash:'), chalk.green('$15,249.50'));
    console.log(chalk.white('Total Holdings:'), chalk.cyan('12 positions'));
    console.log(chalk.white('Diversification:'), chalk.yellow('Good (8 sectors)'));
    console.log(chalk.white('Risk Level:'), chalk.yellow('Moderate'));

    this.formatResponse({
      success: true,
      message: 'Portfolio summary generated'
    });
  }

  private async showHoldings(options: PortfolioOptions): Promise<void> {
    await this.simulateAgentWork('AnalysisAgent', 'retrieving holdings data');

    console.log(chalk.blue.bold('\n💼 Current Holdings'));
    console.log(chalk.white('─'.repeat(60)));

    const holdings = [
      { symbol: 'AAPL', name: 'Apple Inc.', shares: 100, avgCost: 175.50, currentPrice: 184.50 },
      { symbol: 'GOOGL', name: 'Alphabet Inc.', shares: 50, avgCost: 145.20, currentPrice: 167.50 },
      { symbol: 'MSFT', name: 'Microsoft Corp.', shares: 75, avgCost: 410.30, currentPrice: 428.00 },
      { symbol: 'TSLA', name: 'Tesla Inc.', shares: 25, avgCost: 245.80, currentPrice: 238.90 },
    ];

    holdings.forEach(holding => {
      const gainLoss = (holding.currentPrice - holding.avgCost) * holding.shares;
      const gainLossPercent = ((holding.currentPrice - holding.avgCost) / holding.avgCost) * 100;
      const color = gainLoss >= 0 ? chalk.green : chalk.red;
      
      console.log(chalk.cyan.bold(holding.symbol), chalk.white(`- ${holding.name}`));
      console.log(`  Shares: ${holding.shares} | Avg Cost: $${holding.avgCost} | Current: $${holding.currentPrice}`);
      console.log(`  P&L: ${color(`${gainLoss >= 0 ? '+' : ''}$${gainLoss.toFixed(2)} (${gainLossPercent.toFixed(2)}%)`)}`);
      console.log('');
    });

    this.formatResponse({
      success: true,
      message: 'Holdings data retrieved successfully'
    });
  }

  private async showPerformance(options: PortfolioOptions): Promise<void> {
    await this.simulateAgentWork('AnalysisAgent', 'calculating performance metrics');

    console.log(chalk.blue.bold('\n📊 Performance Metrics'));
    console.log(chalk.white('─'.repeat(40)));
    console.log(chalk.white('Total Return:'), chalk.green('+12.3%'));
    console.log(chalk.white('Annualized Return:'), chalk.green('+8.7%'));
    console.log(chalk.white('Sharpe Ratio:'), chalk.cyan('1.24'));
    console.log(chalk.white('Max Drawdown:'), chalk.red('-5.2%'));
    console.log(chalk.white('Beta:'), chalk.yellow('0.98'));
    console.log(chalk.white('Alpha:'), chalk.green('+2.1%'));

    this.formatResponse({
      success: true,
      message: 'Performance metrics calculated'
    });
  }

  private async showAllocation(): Promise<void> {
    await this.simulateAgentWork('AnalysisAgent', 'analyzing portfolio allocation');

    console.log(chalk.blue.bold('\n🥧 Portfolio Allocation'));
    console.log(chalk.white('─'.repeat(40)));
    
    const allocations = [
      { sector: 'Technology', percentage: 45.2, value: 56843.23 },
      { sector: 'Healthcare', percentage: 18.7, value: 23515.34 },
      { sector: 'Financial', percentage: 15.1, value: 18988.33 },
      { sector: 'Consumer', percentage: 12.3, value: 15467.31 },
      { sector: 'Energy', percentage: 5.9, value: 7418.45 },
      { sector: 'Cash', percentage: 2.8, value: 3517.84 }
    ];

    allocations.forEach(alloc => {
      const bar = '█'.repeat(Math.round(alloc.percentage / 2));
      const color = alloc.sector === 'Cash' ? chalk.green : 
                   alloc.percentage > 30 ? chalk.red :
                   alloc.percentage > 20 ? chalk.yellow : chalk.cyan;
      
      console.log(
        `${alloc.sector.padEnd(12)} ${color(bar.padEnd(25))} ${alloc.percentage.toFixed(1)}% ($${alloc.value.toLocaleString()})`
      );
    });

    this.formatResponse({
      success: true,
      message: 'Portfolio allocation analyzed'
    });
  }
}