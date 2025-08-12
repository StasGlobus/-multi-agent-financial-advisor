import { Command } from 'commander';
import chalk from 'chalk';
import { CLIConfig, CommandResponse, StreamingEvent } from '../types.js';

export abstract class BaseCommand {
  protected config: CLIConfig;

  constructor(config: CLIConfig) {
    this.config = config;
  }

  abstract register(program: Command): void;

  protected log(message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info'): void {
    if (this.config.quiet) return;

    const timestamp = new Date().toLocaleTimeString();
    const prefix = this.config.verbose ? `[${timestamp}] ` : '';

    switch (type) {
      case 'success':
        console.log(chalk.green(`${prefix}✅ ${message}`));
        break;
      case 'warning':
        console.log(chalk.yellow(`${prefix}⚠️  ${message}`));
        break;
      case 'error':
        console.log(chalk.red(`${prefix}❌ ${message}`));
        break;
      default:
        console.log(chalk.blue(`${prefix}ℹ️  ${message}`));
    }
  }

  protected verbose(message: string): void {
    if (this.config.verbose) {
      console.log(chalk.gray(`[DEBUG] ${message}`));
    }
  }

  protected async simulateAgentWork(agentName: string, action: string): Promise<void> {
    if (!this.config.streaming) return;

    this.emitStreamingEvent({
      type: 'agent_start',
      agentName,
      message: `Starting ${action}...`,
      timestamp: new Date(),
    });

    await new Promise(resolve => setTimeout(resolve, 500));

    this.emitStreamingEvent({
      type: 'agent_thinking',
      agentName,
      message: `Processing ${action}...`,
      timestamp: new Date(),
    });

    await new Promise(resolve => setTimeout(resolve, 800));

    this.emitStreamingEvent({
      type: 'agent_complete',
      agentName,
      message: `Completed ${action}`,
      timestamp: new Date(),
    });
  }

  private emitStreamingEvent(event: StreamingEvent): void {
    if (this.config.streaming) {
      console.log(chalk.cyan(`[${event.agentName}]`), event.message);
    }
  }

  protected formatResponse(response: CommandResponse): void {
    if (response.success) {
      this.log(response.message, 'success');
      if (response.data && this.config.verbose) {
        console.log(chalk.gray(JSON.stringify(response.data, null, 2)));
      }
    } else {
      this.log(response.error || response.message, 'error');
    }
  }

  protected validateSymbol(symbol: string): boolean {
    const symbolRegex = /^[A-Z]{1,5}$/;
    return symbolRegex.test(symbol.toUpperCase());
  }

  protected validateQuantity(quantity: string | number): boolean {
    const num = typeof quantity === 'string' ? parseFloat(quantity) : quantity;
    return !isNaN(num) && num > 0;
  }

  protected validatePrice(price: string | number): boolean {
    const num = typeof price === 'string' ? parseFloat(price) : price;
    return !isNaN(num) && num > 0;
  }
}