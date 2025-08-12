import { Command } from 'commander';
import chalk from 'chalk';
import { PortfolioCommands } from './commands/portfolioCommands.js';
import { TradingCommands } from './commands/tradingCommands.js';
import { AnalysisCommands } from './commands/analysisCommands.js';
import { ResearchCommands } from './commands/researchCommands.js';
import { CLIConfig } from './types.js';

export class FinancialCLI {
  private program: Command;
  private config: CLIConfig;

  constructor(config: CLIConfig) {
    this.config = config;
    this.program = new Command();
    this.setupProgram();
    this.registerCommands();
  }

  private setupProgram(): void {
    this.program
      .name('financial-advisor')
      .description('Multi-Agent Financial Investment Advisor')
      .version('1.0.0')
      .option('-v, --verbose', 'enable verbose output')
      .option('-q, --quiet', 'suppress non-essential output')
      .hook('preAction', (thisCommand) => {
        if (thisCommand.opts().verbose) {
          this.config.verbose = true;
        }
        if (thisCommand.opts().quiet) {
          this.config.quiet = true;
        }
      });
  }

  private registerCommands(): void {
    // Portfolio management commands
    const portfolioCommands = new PortfolioCommands(this.config);
    portfolioCommands.register(this.program);

    // Trading commands
    const tradingCommands = new TradingCommands(this.config);
    tradingCommands.register(this.program);

    // Analysis commands
    const analysisCommands = new AnalysisCommands(this.config);
    analysisCommands.register(this.program);

    // Research commands
    const researchCommands = new ResearchCommands(this.config);
    researchCommands.register(this.program);

    // Interactive mode
    this.program
      .command('interactive')
      .alias('i')
      .description('start interactive mode')
      .action(() => this.startInteractiveMode());

    // Status command
    this.program
      .command('status')
      .description('show system status')
      .action(() => this.showStatus());
  }

  public async run(args: string[]): Promise<void> {
    try {
      await this.program.parseAsync(args);
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  }

  private async startInteractiveMode(): Promise<void> {
    console.log(chalk.blue.bold('🔄 Starting Interactive Mode...'));
    const { InteractiveSession } = await import('./interactive/session.js');
    const session = new InteractiveSession(this.config);
    await session.start();
  }

  private showStatus(): void {
    console.log(chalk.blue.bold('📊 Financial Advisor System Status'));
    console.log('');
    console.log(chalk.green('✅ CLI System:'), 'Ready');
    console.log(chalk.yellow('⏳ Mock Data System:'), 'Initializing...');
    console.log(chalk.gray('⭕ Agent System:'), 'Not Ready');
    console.log(chalk.gray('⭕ Streaming System:'), 'Not Ready');
    console.log(chalk.gray('⭕ Graph System:'), 'Not Ready');
    console.log('');
    console.log(chalk.cyan('Use'), chalk.white.bold('financial-advisor --help'), chalk.cyan('to see available commands'));
  }
}

export * from './types.js';
export * from './commands/index.js';
export * from './interactive/index.js';
export * from './utils/index.js';