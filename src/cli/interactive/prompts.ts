import inquirer from 'inquirer';
import chalk from 'chalk';
import { CLIConfig } from '../types.js';

export class PromptHandlers {
  private config: CLIConfig;

  constructor(config: CLIConfig) {
    this.config = config;
  }

  public async handlePortfolioPrompts(): Promise<void> {
    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'Portfolio action:',
        choices: [
          { name: '📊 Show Overview', value: 'overview' },
          { name: '💼 Show Holdings', value: 'holdings' },
          { name: '📈 Show Performance', value: 'performance' },
          { name: '🥧 Show Allocation', value: 'allocation' },
          { name: '📋 Show Summary', value: 'summary' },
        ]
      }
    ]);

    if (action === 'overview') {
      const { format } = await inquirer.prompt([
        {
          type: 'list',
          name: 'format',
          message: 'Display format:',
          choices: ['table', 'json', 'summary']
        }
      ]);
      console.log(chalk.blue(`\nShowing portfolio overview in ${format} format...\n`));
    } else {
      console.log(chalk.blue(`\nShowing portfolio ${action}...\n`));
    }
  }

  public async handleTradingPrompts(): Promise<void> {
    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'Trading action:',
        choices: [
          { name: '📈 Buy Stock', value: 'buy' },
          { name: '📉 Sell Stock', value: 'sell' },
          { name: '📋 View Orders', value: 'orders' },
          { name: '📜 Trading History', value: 'history' },
        ]
      }
    ]);

    switch (action) {
      case 'buy':
        await this.promptBuyOrder();
        break;
      case 'sell':
        await this.promptSellOrder();
        break;
      case 'orders':
        console.log(chalk.blue('\nRetrieving open orders...\n'));
        break;
      case 'history':
        await this.promptTradingHistory();
        break;
    }
  }

  public async handleResearchPrompts(): Promise<void> {
    const { type } = await inquirer.prompt([
      {
        type: 'list',
        name: 'type',
        message: 'Research type:',
        choices: [
          { name: '🔍 Stock Research', value: 'stock' },
          { name: '🌍 Market Research', value: 'market' },
          { name: '📰 Financial News', value: 'news' },
          { name: '📊 Earnings Calendar', value: 'earnings' },
          { name: '📈 Market Trends', value: 'trends' },
          { name: '👥 Insider Activity', value: 'insider' },
        ]
      }
    ]);

    switch (type) {
      case 'stock':
        await this.promptStockResearch();
        break;
      case 'market':
        await this.handleMarketResearch();
        break;
      case 'news':
        await this.promptNewsResearch();
        break;
      default:
        console.log(chalk.blue(`\nGathering ${type} data...\n`));
    }
  }

  public async handleAnalysisPrompts(): Promise<void> {
    const { type } = await inquirer.prompt([
      {
        type: 'list',
        name: 'type',
        message: 'Analysis type:',
        choices: [
          { name: '📊 Stock Analysis', value: 'stock' },
          { name: '🏦 Portfolio Analysis', value: 'portfolio' },
          { name: '⚖️  Risk Analysis', value: 'risk' },
          { name: '🏭 Sector Analysis', value: 'sector' },
          { name: '🔄 Stock Comparison', value: 'compare' },
        ]
      }
    ]);

    switch (type) {
      case 'stock':
        await this.promptStockAnalysis();
        break;
      case 'portfolio':
        await this.promptPortfolioAnalysis();
        break;
      case 'compare':
        await this.promptStockComparison();
        break;
      case 'sector':
        await this.promptSectorAnalysis();
        break;
      default:
        console.log(chalk.blue(`\nPerforming ${type} analysis...\n`));
    }
  }

  public async handleMarketResearch(): Promise<void> {
    const options = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'includes',
        message: 'Include in market research:',
        choices: [
          { name: 'Market Indices (S&P 500, NASDAQ, DOW)', value: 'indices', checked: true },
          { name: 'Economic Indicators', value: 'economic', checked: true },
          { name: 'Sector Performance', value: 'sectors' },
          { name: 'Global Markets', value: 'global' },
          { name: 'Market Sentiment', value: 'sentiment' },
        ]
      }
    ]);

    console.log(chalk.blue('\nResearching market conditions...\n'));
    console.log(chalk.gray(`Including: ${options.includes.join(', ')}`));
  }

  private async promptBuyOrder(): Promise<void> {
    const order = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbol',
        message: 'Stock symbol:',
        validate: this.validateSymbol,
        filter: (input: string) => input.toUpperCase()
      },
      {
        type: 'number',
        name: 'quantity',
        message: 'Quantity:',
        validate: (input: number) => input > 0 || 'Must be greater than 0'
      },
      {
        type: 'list',
        name: 'orderType',
        message: 'Order type:',
        choices: [
          { name: 'Market (Execute at current price)', value: 'market' },
          { name: 'Limit (Execute at specific price)', value: 'limit' },
          { name: 'Stop (Execute when price reached)', value: 'stop' },
        ]
      },
      {
        type: 'number',
        name: 'limitPrice',
        message: 'Limit price:',
        when: (answers) => answers.orderType === 'limit',
        validate: (input: number) => input > 0 || 'Price must be greater than 0'
      },
      {
        type: 'confirm',
        name: 'confirmOrder',
        message: (answers) => `Confirm buy ${answers.quantity} shares of ${answers.symbol}?`,
        default: false
      }
    ]);

    if (order.confirmOrder) {
      console.log(chalk.blue('\nExecuting buy order...\n'));
      console.log(chalk.green('✅ Order placed successfully'));
    } else {
      console.log(chalk.yellow('Order cancelled'));
    }
  }

  private async promptSellOrder(): Promise<void> {
    const order = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbol',
        message: 'Stock symbol:',
        validate: this.validateSymbol,
        filter: (input: string) => input.toUpperCase()
      },
      {
        type: 'number',
        name: 'quantity',
        message: 'Quantity to sell:',
        validate: (input: number) => input > 0 || 'Must be greater than 0'
      },
      {
        type: 'confirm',
        name: 'confirmOrder',
        message: (answers) => `Confirm sell ${answers.quantity} shares of ${answers.symbol}?`,
        default: false
      }
    ]);

    if (order.confirmOrder) {
      console.log(chalk.blue('\nExecuting sell order...\n'));
      console.log(chalk.green('✅ Order placed successfully'));
    } else {
      console.log(chalk.yellow('Order cancelled'));
    }
  }

  private async promptStockResearch(): Promise<void> {
    const research = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbol',
        message: 'Stock symbol to research:',
        validate: this.validateSymbol,
        filter: (input: string) => input.toUpperCase()
      },
      {
        type: 'list',
        name: 'depth',
        message: 'Research depth:',
        choices: [
          { name: 'Quick (Basic info)', value: 'quick' },
          { name: 'Detailed (Comprehensive)', value: 'detailed' },
          { name: 'Comprehensive (All data)', value: 'comprehensive' },
        ]
      },
      {
        type: 'checkbox',
        name: 'options',
        message: 'Additional options:',
        choices: [
          { name: 'Include recent news', value: 'includeNews' },
          { name: 'Include analyst ratings', value: 'includeAnalysis' },
        ]
      }
    ]);

    console.log(chalk.blue(`\nResearching ${research.symbol} (${research.depth})...\n`));
  }

  private async promptStockAnalysis(): Promise<void> {
    const analysis = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbol',
        message: 'Stock symbol to analyze:',
        validate: this.validateSymbol,
        filter: (input: string) => input.toUpperCase()
      },
      {
        type: 'list',
        name: 'timeframe',
        message: 'Analysis timeframe:',
        choices: ['1d', '1w', '1m', '3m', '1y']
      },
      {
        type: 'checkbox',
        name: 'metrics',
        message: 'Include metrics:',
        choices: [
          { name: 'Technical indicators', value: 'technical', checked: true },
          { name: 'Fundamental analysis', value: 'fundamental', checked: true },
          { name: 'Recent news impact', value: 'news' },
        ]
      }
    ]);

    console.log(chalk.blue(`\nAnalyzing ${analysis.symbol} (${analysis.timeframe})...\n`));
  }

  private async promptPortfolioAnalysis(): Promise<void> {
    const options = await inquirer.prompt([
      {
        type: 'list',
        name: 'timeframe',
        message: 'Analysis timeframe:',
        choices: ['1d', '1w', '1m', '3m', '1y']
      },
      {
        type: 'confirm',
        name: 'includeRecommendations',
        message: 'Include rebalancing recommendations?',
        default: true
      }
    ]);

    console.log(chalk.blue(`\nAnalyzing portfolio (${options.timeframe})...\n`));
  }

  private async promptStockComparison(): Promise<void> {
    const comparison = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbols',
        message: 'Stock symbols to compare (comma-separated):',
        validate: (input: string) => {
          const symbols = input.split(',').map(s => s.trim());
          if (symbols.length < 2) return 'Please enter at least 2 symbols';
          return symbols.every(s => this.validateSymbol(s)) || 'All symbols must be valid';
        },
        filter: (input: string) => input.split(',').map(s => s.trim().toUpperCase()).join(',')
      },
      {
        type: 'list',
        name: 'timeframe',
        message: 'Comparison timeframe:',
        choices: ['1d', '1w', '1m', '3m', '1y']
      }
    ]);

    console.log(chalk.blue(`\nComparing stocks: ${comparison.symbols} (${comparison.timeframe})...\n`));
  }

  private async promptSectorAnalysis(): Promise<void> {
    const sector = await inquirer.prompt([
      {
        type: 'list',
        name: 'sector',
        message: 'Select sector:',
        choices: [
          'Technology',
          'Healthcare', 
          'Financial',
          'Consumer',
          'Energy',
          'Industrial',
          'Materials',
          'Utilities',
        ]
      },
      {
        type: 'list',
        name: 'timeframe',
        message: 'Analysis timeframe:',
        choices: ['1d', '1w', '1m', '3m', '1y']
      }
    ]);

    console.log(chalk.blue(`\nAnalyzing ${sector.sector} sector (${sector.timeframe})...\n`));
  }

  private async promptTradingHistory(): Promise<void> {
    const options = await inquirer.prompt([
      {
        type: 'number',
        name: 'days',
        message: 'Number of days to show:',
        default: 30,
        validate: (input: number) => input > 0 || 'Must be greater than 0'
      },
      {
        type: 'input',
        name: 'symbol',
        message: 'Filter by symbol (optional):',
        validate: (input: string) => {
          if (!input.trim()) return true; // Optional field
          return this.validateSymbol(input) || 'Invalid symbol format';
        }
      }
    ]);

    console.log(chalk.blue(`\nRetrieving trading history (${options.days} days)...\n`));
  }

  private async promptNewsResearch(): Promise<void> {
    const options = await inquirer.prompt([
      {
        type: 'list',
        name: 'category',
        message: 'News category:',
        choices: [
          { name: 'All Financial News', value: 'all' },
          { name: 'Earnings Reports', value: 'earnings' },
          { name: 'Mergers & Acquisitions', value: 'mergers' },
          { name: 'Analyst Updates', value: 'analyst' },
          { name: 'Market News', value: 'market' },
        ]
      },
      {
        type: 'input',
        name: 'symbol',
        message: 'Filter by stock symbol (optional):',
        validate: (input: string) => {
          if (!input.trim()) return true;
          return this.validateSymbol(input) || 'Invalid symbol format';
        }
      },
      {
        type: 'number',
        name: 'limit',
        message: 'Number of articles:',
        default: 10,
        validate: (input: number) => input > 0 && input <= 50 || 'Must be between 1 and 50'
      }
    ]);

    console.log(chalk.blue(`\nGathering ${options.category} news...\n`));
  }

  private validateSymbol(input: string): boolean | string {
    const symbolRegex = /^[A-Z]{1,5}$/i;
    return symbolRegex.test(input) || 'Please enter a valid stock symbol (1-5 letters)';
  }
}