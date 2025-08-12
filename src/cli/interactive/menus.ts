import inquirer from 'inquirer';
import chalk from 'chalk';
import { CLIConfig } from '../types.js';

export class MenuSystem {
  private config: CLIConfig;

  constructor(config: CLIConfig) {
    this.config = config;
  }

  public async showMainMenu(): Promise<void> {
    const { choice } = await inquirer.prompt([
      {
        type: 'list',
        name: 'choice',
        message: 'Select an action:',
        choices: [
          new inquirer.Separator(chalk.blue.bold('📊 Portfolio Management')),
          { name: 'View Portfolio Overview', value: 'portfolio_overview' },
          { name: 'Show Holdings Details', value: 'portfolio_holdings' },
          { name: 'Portfolio Performance Analysis', value: 'portfolio_performance' },
          { name: 'Asset Allocation Breakdown', value: 'portfolio_allocation' },
          
          new inquirer.Separator(chalk.green.bold('💼 Trading Operations')),
          { name: 'Buy Stock', value: 'trade_buy' },
          { name: 'Sell Stock', value: 'trade_sell' },
          { name: 'View Open Orders', value: 'trade_orders' },
          { name: 'Trading History', value: 'trade_history' },
          
          new inquirer.Separator(chalk.cyan.bold('🔍 Research & Analysis')),
          { name: 'Research Stock', value: 'research_stock' },
          { name: 'Market Overview', value: 'research_market' },
          { name: 'Analyze Stock', value: 'analyze_stock' },
          { name: 'Compare Stocks', value: 'analyze_compare' },
          { name: 'Latest Financial News', value: 'research_news' },
          
          new inquirer.Separator(chalk.yellow.bold('⚙️  System & Settings')),
          { name: 'System Status', value: 'system_status' },
          { name: 'Configuration', value: 'system_config' },
          
          new inquirer.Separator(),
          { name: 'Return to Command Mode', value: 'exit_menu' },
        ]
      }
    ]);

    await this.handleMenuChoice(choice);
  }

  private async handleMenuChoice(choice: string): Promise<void> {
    switch (choice) {
      case 'portfolio_overview':
        await this.showPortfolioMenu();
        break;
      case 'trade_buy':
        await this.showBuyMenu();
        break;
      case 'trade_sell':
        await this.showSellMenu();
        break;
      case 'research_stock':
        await this.showStockResearchMenu();
        break;
      case 'analyze_stock':
        await this.showStockAnalysisMenu();
        break;
      case 'research_market':
        await this.showMarketResearchMenu();
        break;
      case 'system_status':
        await this.showSystemStatus();
        break;
      case 'exit_menu':
        console.log(chalk.cyan('Returning to command mode...'));
        break;
      default:
        console.log(chalk.yellow(`Menu option "${choice}" not yet implemented`));
    }
  }

  private async showPortfolioMenu(): Promise<void> {
    const { format } = await inquirer.prompt([
      {
        type: 'list',
        name: 'format',
        message: 'How would you like to view your portfolio?',
        choices: [
          { name: '📊 Summary View (Key metrics only)', value: 'summary' },
          { name: '📋 Table View (Detailed holdings)', value: 'table' },
          { name: '📈 Performance View (Charts and metrics)', value: 'performance' },
          { name: '🥧 Allocation View (Sector breakdown)', value: 'allocation' },
        ]
      }
    ]);

    console.log(chalk.blue(`\nDisplaying portfolio in ${format} format...\n`));
    // This would integrate with the actual portfolio commands
    console.log(chalk.gray('(This would call the actual portfolio command with the selected format)'));
  }

  private async showBuyMenu(): Promise<void> {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbol',
        message: 'Enter stock symbol:',
        validate: (input: string) => {
          const symbolRegex = /^[A-Z]{1,5}$/i;
          return symbolRegex.test(input) || 'Please enter a valid stock symbol (1-5 letters)';
        },
        filter: (input: string) => input.toUpperCase()
      },
      {
        type: 'number',
        name: 'quantity',
        message: 'Enter quantity to buy:',
        validate: (input: number) => {
          return input > 0 || 'Quantity must be greater than 0';
        }
      },
      {
        type: 'list',
        name: 'orderType',
        message: 'Select order type:',
        choices: [
          { name: 'Market Order (Execute immediately at current price)', value: 'market' },
          { name: 'Limit Order (Execute at specific price)', value: 'limit' },
          { name: 'Stop Order (Execute when price reaches stop price)', value: 'stop' },
        ]
      },
      {
        type: 'number',
        name: 'limitPrice',
        message: 'Enter limit price:',
        when: (answers) => answers.orderType === 'limit',
        validate: (input: number) => input > 0 || 'Price must be greater than 0'
      },
      {
        type: 'confirm',
        name: 'dryRun',
        message: 'Execute as dry run (simulation only)?',
        default: true
      },
    ]);

    console.log(chalk.blue('\nProcessing buy order...\n'));
    console.log(chalk.gray('(This would execute the actual buy command with these parameters)'));
    console.log(chalk.cyan('Parameters:'), JSON.stringify(answers, null, 2));
  }

  private async showSellMenu(): Promise<void> {
    // First, show current holdings
    console.log(chalk.blue.bold('📊 Current Holdings:'));
    console.log(chalk.gray('AAPL: 100 shares'));
    console.log(chalk.gray('GOOGL: 50 shares'));
    console.log(chalk.gray('MSFT: 75 shares'));
    console.log('');

    const answers = await inquirer.prompt([
      {
        type: 'list',
        name: 'symbol',
        message: 'Select stock to sell:',
        choices: [
          { name: 'AAPL (100 shares available)', value: 'AAPL' },
          { name: 'GOOGL (50 shares available)', value: 'GOOGL' },
          { name: 'MSFT (75 shares available)', value: 'MSFT' },
          { name: 'Enter different symbol', value: 'other' },
        ]
      },
      {
        type: 'input',
        name: 'customSymbol',
        message: 'Enter stock symbol:',
        when: (answers) => answers.symbol === 'other',
        validate: (input: string) => {
          const symbolRegex = /^[A-Z]{1,5}$/i;
          return symbolRegex.test(input) || 'Please enter a valid stock symbol';
        }
      },
      {
        type: 'number',
        name: 'quantity',
        message: 'Enter quantity to sell:',
        validate: (input: number) => input > 0 || 'Quantity must be greater than 0'
      },
      {
        type: 'confirm',
        name: 'dryRun',
        message: 'Execute as dry run (simulation only)?',
        default: true
      }
    ]);

    console.log(chalk.blue('\nProcessing sell order...\n'));
    console.log(chalk.gray('(This would execute the actual sell command)'));
  }

  private async showStockResearchMenu(): Promise<void> {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbol',
        message: 'Enter stock symbol to research:',
        validate: (input: string) => {
          const symbolRegex = /^[A-Z]{1,5}$/i;
          return symbolRegex.test(input) || 'Please enter a valid stock symbol';
        },
        filter: (input: string) => input.toUpperCase()
      },
      {
        type: 'list',
        name: 'depth',
        message: 'Select research depth:',
        choices: [
          { name: 'Quick Overview (Key metrics only)', value: 'quick' },
          { name: 'Detailed Analysis (Comprehensive data)', value: 'detailed' },
          { name: 'Comprehensive Report (All available data)', value: 'comprehensive' },
        ]
      },
      {
        type: 'checkbox',
        name: 'options',
        message: 'Include additional information:',
        choices: [
          { name: 'Recent News & Events', value: 'includeNews' },
          { name: 'Analyst Recommendations', value: 'includeAnalysis' },
          { name: 'Insider Trading Activity', value: 'includeInsider' },
        ]
      }
    ]);

    console.log(chalk.blue(`\nResearching ${answers.symbol}...\n`));
    console.log(chalk.gray('(This would execute the research command with selected options)'));
  }

  private async showStockAnalysisMenu(): Promise<void> {
    const { analysisType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'analysisType',
        message: 'Select analysis type:',
        choices: [
          { name: 'Individual Stock Analysis', value: 'stock' },
          { name: 'Portfolio Analysis', value: 'portfolio' },
          { name: 'Stock Comparison', value: 'compare' },
          { name: 'Sector Analysis', value: 'sector' },
          { name: 'Risk Analysis', value: 'risk' },
        ]
      }
    ]);

    switch (analysisType) {
      case 'stock':
        await this.promptStockAnalysis();
        break;
      case 'compare':
        await this.promptStockComparison();
        break;
      case 'sector':
        await this.promptSectorAnalysis();
        break;
      default:
        console.log(chalk.blue(`\nExecuting ${analysisType} analysis...\n`));
    }
  }

  private async promptStockAnalysis(): Promise<void> {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbol',
        message: 'Enter stock symbol:',
        validate: (input: string) => {
          const symbolRegex = /^[A-Z]{1,5}$/i;
          return symbolRegex.test(input) || 'Please enter a valid stock symbol';
        }
      },
      {
        type: 'list',
        name: 'timeframe',
        message: 'Select timeframe:',
        choices: ['1d', '1w', '1m', '3m', '1y']
      }
    ]);

    console.log(chalk.blue(`\nAnalyzing ${answers.symbol} (${answers.timeframe})...\n`));
  }

  private async promptStockComparison(): Promise<void> {
    const { symbols } = await inquirer.prompt([
      {
        type: 'input',
        name: 'symbols',
        message: 'Enter stock symbols to compare (comma-separated):',
        validate: (input: string) => {
          const symbols = input.split(',').map(s => s.trim());
          const symbolRegex = /^[A-Z]{1,5}$/;
          return symbols.every(s => symbolRegex.test(s)) || 'All symbols must be valid (1-5 letters each)';
        },
        filter: (input: string) => input.split(',').map(s => s.trim().toUpperCase()).join(',')
      }
    ]);

    console.log(chalk.blue(`\nComparing stocks: ${symbols}...\n`));
  }

  private async promptSectorAnalysis(): Promise<void> {
    const { sector } = await inquirer.prompt([
      {
        type: 'list',
        name: 'sector',
        message: 'Select sector to analyze:',
        choices: [
          'Technology',
          'Healthcare',
          'Financial',
          'Consumer',
          'Energy',
          'Industrial',
          'Materials',
          'Utilities',
          'Real Estate',
        ]
      }
    ]);

    console.log(chalk.blue(`\nAnalyzing ${sector} sector...\n`));
  }

  private async showMarketResearchMenu(): Promise<void> {
    const options = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'includes',
        message: 'Select information to include:',
        choices: [
          { name: 'Market Overview (Indices, VIX)', value: 'overview', checked: true },
          { name: 'Economic Indicators', value: 'economic', checked: true },
          { name: 'Sector Performance', value: 'sectors' },
          { name: 'Global Markets', value: 'global' },
          { name: 'Market News', value: 'news' },
          { name: 'Earnings Calendar', value: 'earnings' },
        ]
      }
    ]);

    console.log(chalk.blue('\nGathering market research...\n'));
    console.log(chalk.gray(`Including: ${options.includes.join(', ')}`));
  }

  private async showSystemStatus(): Promise<void> {
    console.log(chalk.blue.bold('\n📊 System Status'));
    console.log(chalk.white('─'.repeat(30)));
    console.log(chalk.green('✅ CLI System: Ready'));
    console.log(chalk.green('✅ Mock Data: Ready'));
    console.log(chalk.yellow('⏳ Agent System: Initializing'));
    console.log(chalk.gray('⭕ Streaming: Not Ready'));
    console.log('');
    console.log(chalk.cyan('Phase 1: Mock Data Implementation (Active)'));
    console.log(chalk.gray('Phase 2: Agent Integration (Pending)'));
    console.log(chalk.gray('Phase 3: Streaming System (Pending)'));
  }
}