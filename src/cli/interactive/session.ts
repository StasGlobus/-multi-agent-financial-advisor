import inquirer from 'inquirer';
import chalk from 'chalk';
import { CLIConfig } from '../types.js';
import { MenuSystem } from './menus.js';
import { PromptHandlers } from './prompts.js';

export class InteractiveSession {
  private config: CLIConfig;
  private menuSystem: MenuSystem;
  private promptHandlers: PromptHandlers;
  private isRunning: boolean = false;

  constructor(config: CLIConfig) {
    this.config = config;
    this.menuSystem = new MenuSystem(config);
    this.promptHandlers = new PromptHandlers(config);
  }

  public async start(): Promise<void> {
    this.isRunning = true;
    
    console.log(chalk.blue.bold('🎯 Interactive Financial Advisor'));
    console.log(chalk.white('─'.repeat(40)));
    console.log(chalk.cyan('Welcome to the Multi-Agent Financial Investment Advisor'));
    console.log(chalk.gray('Type "help" for available commands or "exit" to quit'));
    console.log('');

    await this.showWelcomeOptions();

    while (this.isRunning) {
      try {
        const action = await this.promptForAction();
        await this.handleAction(action);
      } catch (error) {
        if (error instanceof Error && error.name === 'ExitPromptError') {
          break;
        }
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      }
    }

    console.log(chalk.green.bold('👋 Goodbye! Thanks for using Financial Advisor'));
  }

  private async showWelcomeOptions(): Promise<void> {
    const { quickAction } = await inquirer.prompt([
      {
        type: 'list',
        name: 'quickAction',
        message: 'What would you like to do first?',
        choices: [
          { name: '📊 View Portfolio Overview', value: 'portfolio' },
          { name: '🔍 Research a Stock', value: 'research' },
          { name: '📈 Analyze Market Conditions', value: 'market' },
          { name: '💼 Execute a Trade', value: 'trade' },
          { name: '⚙️  System Status', value: 'status' },
          { name: '📋 Show Main Menu', value: 'menu' },
        ]
      }
    ]);

    await this.handleAction(quickAction);
  }

  private async promptForAction(): Promise<string> {
    const { action } = await inquirer.prompt([
      {
        type: 'input',
        name: 'action',
        message: chalk.cyan('financial-advisor>'),
        validate: (input: string) => {
          if (!input.trim()) {
            return 'Please enter a command';
          }
          return true;
        }
      }
    ]);

    return action.trim().toLowerCase();
  }

  private async handleAction(action: string): Promise<void> {
    const args = action.split(' ');
    const command = args[0];

    switch (command) {
      case 'help':
        await this.showHelp();
        break;
      case 'menu':
        await this.menuSystem.showMainMenu();
        break;
      case 'portfolio':
      case 'pf':
        await this.promptHandlers.handlePortfolioPrompts();
        break;
      case 'research':
      case 'r':
        await this.promptHandlers.handleResearchPrompts();
        break;
      case 'analyze':
      case 'a':
        await this.promptHandlers.handleAnalysisPrompts();
        break;
      case 'trade':
      case 't':
        await this.promptHandlers.handleTradingPrompts();
        break;
      case 'market':
        await this.promptHandlers.handleMarketResearch();
        break;
      case 'status':
        await this.showSystemStatus();
        break;
      case 'config':
        await this.showConfiguration();
        break;
      case 'clear':
        console.clear();
        break;
      case 'exit':
      case 'quit':
      case 'q':
        this.isRunning = false;
        break;
      default:
        console.log(chalk.red(`Unknown command: ${command}`));
        console.log(chalk.gray('Type "help" to see available commands'));
    }
  }

  private async showHelp(): Promise<void> {
    console.log(chalk.blue.bold('\n📚 Available Commands'));
    console.log(chalk.white('─'.repeat(50)));
    
    const commands = [
      { cmd: 'portfolio, pf', desc: 'Portfolio management and viewing' },
      { cmd: 'research, r', desc: 'Stock and market research' },
      { cmd: 'analyze, a', desc: 'Financial analysis tools' },
      { cmd: 'trade, t', desc: 'Trading operations' },
      { cmd: 'market', desc: 'Market overview and conditions' },
      { cmd: 'menu', desc: 'Show interactive main menu' },
      { cmd: 'status', desc: 'System status and health' },
      { cmd: 'config', desc: 'Show current configuration' },
      { cmd: 'clear', desc: 'Clear the console' },
      { cmd: 'help', desc: 'Show this help message' },
      { cmd: 'exit, quit, q', desc: 'Exit the program' },
    ];

    commands.forEach(({ cmd, desc }) => {
      console.log(chalk.cyan(cmd.padEnd(18)), chalk.white(desc));
    });

    console.log('');
    console.log(chalk.yellow('💡 Tips:'));
    console.log(chalk.gray('• Commands can be abbreviated (e.g., "pf" for "portfolio")'));
    console.log(chalk.gray('• Use the menu system for guided interactions'));
    console.log(chalk.gray('• All operations use mock data (Phase 1)'));
  }

  private async showSystemStatus(): Promise<void> {
    console.log(chalk.blue.bold('\n📊 System Status'));
    console.log(chalk.white('─'.repeat(30)));
    
    const components = [
      { name: 'CLI System', status: 'Ready', color: chalk.green },
      { name: 'Mock Data System', status: 'Ready', color: chalk.green },
      { name: 'Interactive Mode', status: 'Active', color: chalk.green },
      { name: 'Agent System', status: 'Not Ready', color: chalk.gray },
      { name: 'Streaming System', status: 'Not Ready', color: chalk.gray },
      { name: 'Graph System', status: 'Not Ready', color: chalk.gray },
    ];

    components.forEach(({ name, status, color }) => {
      const statusIcon = status === 'Ready' ? '✅' : 
                        status === 'Active' ? '🔄' : '⭕';
      console.log(`${statusIcon} ${name}: ${color(status)}`);
    });

    console.log('');
    console.log(chalk.cyan('Environment:'), this.config.mockData ? 'Mock Data Mode' : 'Live Mode');
    console.log(chalk.cyan('Streaming:'), this.config.streaming ? 'Enabled' : 'Disabled');
    console.log(chalk.cyan('Verbose:'), this.config.verbose ? 'Enabled' : 'Disabled');
  }

  private async showConfiguration(): Promise<void> {
    console.log(chalk.blue.bold('\n⚙️  Configuration'));
    console.log(chalk.white('─'.repeat(25)));
    
    Object.entries(this.config).forEach(([key, value]) => {
      const displayValue = typeof value === 'boolean' ? 
        (value ? chalk.green('enabled') : chalk.red('disabled')) :
        chalk.white(String(value));
      
      console.log(chalk.cyan(`${key}:`), displayValue);
    });
  }

  public stop(): void {
    this.isRunning = false;
  }
}