import chalk from 'chalk';
import { StreamingEvent } from '../types.js';

interface StreamingOptions {
  showTimestamp?: boolean;
  showAgentName?: boolean;
  compact?: boolean;
  maxWidth?: number;
}

export class StreamingDisplay {
  private options: StreamingOptions;
  private activeAgents: Set<string> = new Set();

  constructor(options: StreamingOptions = {}) {
    this.options = {
      showTimestamp: true,
      showAgentName: true,
      compact: false,
      maxWidth: 80,
      ...options
    };
  }

  public displayEvent(event: StreamingEvent): void {
    const timestamp = this.options.showTimestamp ? 
      chalk.gray(`[${event.timestamp.toLocaleTimeString()}] `) : '';
    
    const agentName = this.options.showAgentName ? 
      this.formatAgentName(event.agentName) : '';

    const message = this.formatMessage(event.message, event.type);

    const line = `${timestamp}${agentName}${message}`;
    console.log(this.wrapLine(line));

    this.updateActiveAgents(event);
  }

  public displayProgress(agentName: string, progress: number, total: number, description: string = ''): void {
    const percentage = Math.round((progress / total) * 100);
    const progressBar = this.createProgressBar(percentage);
    const agentDisplay = this.formatAgentName(agentName);
    
    const line = `${agentDisplay}${progressBar} ${percentage}% ${description}`;
    process.stdout.write(`\r${this.wrapLine(line)}`);
    
    if (progress === total) {
      console.log(); // New line when complete
    }
  }

  public displayTable(headers: string[], rows: string[][], title?: string): void {
    if (title) {
      console.log(chalk.blue.bold(`\n${title}`));
      console.log(chalk.white('─'.repeat(Math.min(title.length + 4, this.options.maxWidth || 80))));
    }

    // Calculate column widths
    const colWidths = headers.map((header, index) => 
      Math.max(
        header.length,
        ...rows.map(row => row[index]?.length || 0)
      )
    );

    // Display headers
    const headerRow = headers.map((header, index) => 
      chalk.cyan.bold(header.padEnd(colWidths[index]))
    ).join('  ');
    console.log(headerRow);

    // Display separator
    const separator = colWidths.map(width => '─'.repeat(width)).join('──');
    console.log(chalk.gray(separator));

    // Display rows
    rows.forEach(row => {
      const formattedRow = row.map((cell, index) => 
        cell.padEnd(colWidths[index])
      ).join('  ');
      console.log(formattedRow);
    });

    console.log('');
  }

  public displayCard(title: string, data: Record<string, any>): void {
    const maxKeyLength = Math.max(...Object.keys(data).map(key => key.length));
    
    console.log(chalk.blue.bold(`\n📋 ${title}`));
    console.log(chalk.white('─'.repeat(Math.min(title.length + 6, this.options.maxWidth || 80))));
    
    Object.entries(data).forEach(([key, value]) => {
      const formattedKey = chalk.white(`${key}:`).padEnd(maxKeyLength + 1);
      const formattedValue = this.formatValue(value);
      console.log(`${formattedKey} ${formattedValue}`);
    });
    
    console.log('');
  }

  public displayAlert(type: 'info' | 'success' | 'warning' | 'error', message: string, details?: string): void {
    let icon: string;
    let color: (text: string) => string;

    switch (type) {
      case 'success':
        icon = '✅';
        color = chalk.green;
        break;
      case 'warning':
        icon = '⚠️ ';
        color = chalk.yellow;
        break;
      case 'error':
        icon = '❌';
        color = chalk.red;
        break;
      default:
        icon = 'ℹ️ ';
        color = chalk.blue;
    }

    console.log(color(`${icon} ${message}`));
    
    if (details) {
      console.log(chalk.gray(`   ${details}`));
    }
    
    console.log('');
  }

  public clearLine(): void {
    process.stdout.write('\r\x1b[K');
  }

  public showSpinner(message: string): () => void {
    const spinnerChars = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let index = 0;
    
    const interval = setInterval(() => {
      process.stdout.write(`\r${chalk.cyan(spinnerChars[index])} ${message}`);
      index = (index + 1) % spinnerChars.length;
    }, 100);

    return () => {
      clearInterval(interval);
      process.stdout.write('\r\x1b[K');
    };
  }

  public displaySummary(agents: string[], actions: string[], duration: number): void {
    console.log(chalk.blue.bold('\n📊 Operation Summary'));
    console.log(chalk.white('─'.repeat(30)));
    console.log(chalk.white('Agents Involved:'), chalk.cyan(agents.join(', ')));
    console.log(chalk.white('Actions Performed:'), chalk.gray(actions.length.toString()));
    console.log(chalk.white('Duration:'), chalk.green(`${duration}ms`));
    
    if (actions.length > 0) {
      console.log(chalk.white('Actions:'));
      actions.forEach(action => {
        console.log(chalk.gray(`  • ${action}`));
      });
    }
    
    console.log('');
  }

  private formatAgentName(agentName: string): string {
    if (!this.options.showAgentName) return '';
    
    const colors: Record<string, (text: string) => string> = {
      'OrchestratorAgent': chalk.magenta,
      'ResearchAgent': chalk.blue,
      'AnalysisAgent': chalk.green,
      'TransactionAgent': chalk.yellow,
      'AlertAgent': chalk.red,
    };

    const color = colors[agentName] || chalk.cyan;
    const shortName = agentName.replace('Agent', '');
    
    return this.options.compact ? 
      `${color(`[${shortName}]`)} ` : 
      `${color(`[${shortName.padEnd(12)}]`)} `;
  }

  private formatMessage(message: string, type: StreamingEvent['type']): string {
    switch (type) {
      case 'agent_start':
        return chalk.blue(`🚀 ${message}`);
      case 'agent_thinking':
        return chalk.yellow(`🤔 ${message}`);
      case 'agent_action':
        return chalk.green(`⚡ ${message}`);
      case 'agent_complete':
        return chalk.green(`✅ ${message}`);
      case 'error':
        return chalk.red(`❌ ${message}`);
      default:
        return chalk.white(message);
    }
  }

  private formatValue(value: any): string {
    if (typeof value === 'number') {
      if (value < 0) {
        return chalk.red(value.toLocaleString());
      } else if (value > 0) {
        return chalk.green(value.toLocaleString());
      }
      return chalk.white(value.toLocaleString());
    }
    
    if (typeof value === 'boolean') {
      return value ? chalk.green('✓') : chalk.red('✗');
    }
    
    if (typeof value === 'string') {
      // Check if it's a percentage or currency
      if (value.includes('%')) {
        const num = parseFloat(value);
        return num >= 0 ? chalk.green(value) : chalk.red(value);
      }
      if (value.startsWith('$')) {
        return chalk.green(value);
      }
    }
    
    return chalk.white(String(value));
  }

  private createProgressBar(percentage: number, width: number = 20): string {
    const filled = Math.round((percentage / 100) * width);
    const empty = width - filled;
    
    const filledChars = '█'.repeat(filled);
    const emptyChars = '░'.repeat(empty);
    
    return chalk.green(filledChars) + chalk.gray(emptyChars);
  }

  private updateActiveAgents(event: StreamingEvent): void {
    switch (event.type) {
      case 'agent_start':
        this.activeAgents.add(event.agentName);
        break;
      case 'agent_complete':
      case 'error':
        this.activeAgents.delete(event.agentName);
        break;
    }
  }

  private wrapLine(line: string, maxWidth?: number): string {
    const width = maxWidth || this.options.maxWidth || 80;
    
    // Remove ANSI escape codes for length calculation
    const cleanLine = line.replace(/\u001b\[[0-9;]*m/g, '');
    
    if (cleanLine.length <= width) {
      return line;
    }
    
    // Simple word wrap (doesn't preserve colors perfectly, but good enough)
    const words = line.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    
    for (const word of words) {
      const cleanCurrentLine = currentLine.replace(/\u001b\[[0-9;]*m/g, '');
      const cleanWord = word.replace(/\u001b\[[0-9;]*m/g, '');
      
      if (cleanCurrentLine.length + cleanWord.length + 1 <= width) {
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    
    if (currentLine) lines.push(currentLine);
    
    return lines.join('\n');
  }
}