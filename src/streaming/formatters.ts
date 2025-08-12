import chalk from 'chalk';
import { StreamingEvent, StreamingEventType, WorkflowProgress } from './eventTypes.js';
import { AgentEventType } from '../agents/base/AgentTypes.js';

// Display formatting options
export interface FormatterOptions {
  colors: boolean;
  compact: boolean;
  showTimestamp: boolean;
  showAgentName: boolean;
  showEventType: boolean;
  showMetadata: boolean;
  maxWidth: number;
  indentLevel: number;
}

export const DEFAULT_FORMATTER_OPTIONS: FormatterOptions = {
  colors: true,
  compact: false,
  showTimestamp: true,
  showAgentName: true,
  showEventType: false,
  showMetadata: false,
  maxWidth: 120,
  indentLevel: 0,
};

// Main event formatter class
export class EventFormatter {
  protected options: FormatterOptions;

  constructor(options: Partial<FormatterOptions> = {}) {
    this.options = { ...DEFAULT_FORMATTER_OPTIONS, ...options };
  }

  // Format a streaming event for display
  public formatEvent(event: StreamingEvent): string {
    const parts: string[] = [];
    
    // Add timestamp if enabled
    if (this.options.showTimestamp) {
      parts.push(this.formatTimestamp(event.timestamp));
    }

    // Add agent name if enabled
    if (this.options.showAgentName) {
      parts.push(this.formatAgentName(event.agentName));
    }

    // Add event type if enabled
    if (this.options.showEventType) {
      parts.push(this.formatEventType(event.type));
    }

    // Add formatted message
    parts.push(this.formatMessage(event.message, event.type, event.priority));

    // Add metadata if enabled and available
    if (this.options.showMetadata && event.metadata) {
      parts.push(this.formatMetadata(event.metadata));
    }

    // Join parts and apply indentation
    const line = parts.join(' ');
    const indent = '  '.repeat(this.options.indentLevel);
    
    return this.wrapLine(`${indent}${line}`);
  }

  // Format timestamp
  private formatTimestamp(timestamp: Date): string {
    const time = timestamp.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      fractionalSecondDigits: 3
    });
    
    return this.options.colors ? chalk.gray(`[${time}]`) : `[${time}]`;
  }

  // Format agent name with color coding
  private formatAgentName(agentName: string): string {
    const colors: Record<string, (text: string) => string> = {
      'orchestrator': chalk.magenta,
      'OrchestratorAgent': chalk.magenta,
      'research': chalk.blue,
      'ResearchAgent': chalk.blue,
      'analysis': chalk.green,
      'AnalysisAgent': chalk.green,
      'transaction': chalk.yellow,
      'TransactionAgent': chalk.yellow,
      'alert': chalk.red,
      'AlertAgent': chalk.red,
      'system': chalk.cyan,
      'workflow': chalk.white,
    };

    const color = this.options.colors ? 
      (colors[agentName] || colors[agentName.toLowerCase()] || chalk.cyan) : 
      ((text: string) => text);
    
    const shortName = agentName.replace('Agent', '').toLowerCase();
    const displayName = this.options.compact ? shortName : shortName.padEnd(12);
    
    return `${color(`[${displayName}]`)}`;
  }

  // Format event type
  private formatEventType(type: string): string {
    const color = this.options.colors ? chalk.blue : ((text: string) => text);
    return color(`(${type})`);
  }

  // Format message with appropriate emoji and colors based on event type
  private formatMessage(message: string, type: string, priority: string): string {
    if (!this.options.colors) {
      return message;
    }

    // Agent lifecycle events
    if (type === AgentEventType.STARTED) {
      return `🚀 ${chalk.blue(message)}`;
    }
    if (type === AgentEventType.COMPLETED) {
      return `✅ ${chalk.green(message)}`;
    }
    if (type === AgentEventType.FAILED) {
      return `❌ ${chalk.red(message)}`;
    }

    // Progress events
    if (type === AgentEventType.PROGRESS) {
      return `🔄 ${chalk.yellow(message)}`;
    }
    if (type === AgentEventType.STATUS_UPDATE) {
      return `📊 ${chalk.cyan(message)}`;
    }

    // Data events
    if (type === AgentEventType.DATA_FETCHED) {
      return `📥 ${chalk.blue(message)}`;
    }
    if (type === AgentEventType.DATA_PROCESSED) {
      return `⚙️  ${chalk.green(message)}`;
    }
    if (type === AgentEventType.DATA_CACHED) {
      return `💾 ${chalk.gray(message)}`;
    }

    // Business events
    if (type === AgentEventType.ANALYSIS_COMPLETE) {
      return `📈 ${chalk.green(message)}`;
    }
    if (type === AgentEventType.TRANSACTION_EXECUTED) {
      return `💰 ${chalk.yellow(message)}`;
    }
    if (type === AgentEventType.ALERT_TRIGGERED) {
      return `🚨 ${chalk.red(message)}`;
    }
    if (type === AgentEventType.RESEARCH_COMPLETE) {
      return `🔍 ${chalk.blue(message)}`;
    }

    // Error events
    if (type === AgentEventType.WARNING) {
      return `⚠️  ${chalk.yellow(message)}`;
    }
    if (type === AgentEventType.ERROR) {
      return `❌ ${chalk.red(message)}`;
    }
    if (type === AgentEventType.RETRY) {
      return `🔄 ${chalk.yellow(message)}`;
    }

    // Workflow events
    if (type === StreamingEventType.WORKFLOW_STARTED) {
      return `🏁 ${chalk.blue(message)}`;
    }
    if (type === StreamingEventType.WORKFLOW_COMPLETED) {
      return `🎉 ${chalk.green(message)}`;
    }
    if (type === StreamingEventType.WORKFLOW_FAILED) {
      return `💥 ${chalk.red(message)}`;
    }
    if (type === StreamingEventType.WORKFLOW_PROGRESS) {
      return `⏳ ${chalk.yellow(message)}`;
    }

    // Connection events
    if (type === StreamingEventType.CLIENT_CONNECTED) {
      return `🔗 ${chalk.green(message)}`;
    }
    if (type === StreamingEventType.CLIENT_DISCONNECTED) {
      return `🔌 ${chalk.gray(message)}`;
    }
    if (type === StreamingEventType.CLIENT_RECONNECTED) {
      return `🔄 ${chalk.blue(message)}`;
    }

    // Stream events
    if (type === StreamingEventType.STREAM_STARTED) {
      return `▶️  ${chalk.green(message)}`;
    }
    if (type === StreamingEventType.STREAM_PAUSED) {
      return `⏸️  ${chalk.yellow(message)}`;
    }
    if (type === StreamingEventType.STREAM_RESUMED) {
      return `▶️  ${chalk.blue(message)}`;
    }
    if (type === StreamingEventType.STREAM_ENDED) {
      return `⏹️  ${chalk.gray(message)}`;
    }

    // System events
    if (type === StreamingEventType.SYSTEM_STATUS) {
      return `💻 ${chalk.cyan(message)}`;
    }
    if (type === StreamingEventType.SYSTEM_ERROR) {
      return `🚫 ${chalk.red(message)}`;
    }
    if (type === StreamingEventType.SYSTEM_MAINTENANCE) {
      return `🔧 ${chalk.yellow(message)}`;
    }

    // Priority-based coloring for unknown event types
    switch (priority) {
      case 'critical':
        return `🔴 ${chalk.red.bold(message)}`;
      case 'high':
        return `🟡 ${chalk.yellow.bold(message)}`;
      case 'normal':
        return `🔵 ${chalk.white(message)}`;
      case 'low':
        return `⚪ ${chalk.gray(message)}`;
      default:
        return chalk.white(message);
    }
  }

  // Format metadata
  private formatMetadata(metadata: Record<string, any>): string {
    const entries = Object.entries(metadata);
    if (entries.length === 0) return '';

    const formatted = entries.map(([key, value]) => {
      const formattedValue = this.formatMetadataValue(value);
      return this.options.colors ? 
        `${chalk.dim(key)}: ${formattedValue}` : 
        `${key}: ${formattedValue}`;
    }).join(', ');

    return this.options.colors ? 
      chalk.dim(`(${formatted})`) : 
      `(${formatted})`;
  }

  // Format individual metadata values
  private formatMetadataValue(value: any): string {
    if (!this.options.colors) {
      return String(value);
    }

    if (typeof value === 'number') {
      if (value < 0) return chalk.red(value.toLocaleString());
      if (value > 0) return chalk.green(value.toLocaleString());
      return chalk.white(value.toLocaleString());
    }

    if (typeof value === 'boolean') {
      return value ? chalk.green('✓') : chalk.red('✗');
    }

    if (typeof value === 'string') {
      // Check for currency or percentage values
      if (value.match(/^\$[\d,]+(\.\d{2})?$/)) return chalk.green(value);
      if (value.match(/^[\d.]+%$/)) {
        const num = parseFloat(value);
        return num >= 0 ? chalk.green(value) : chalk.red(value);
      }
      return chalk.cyan(value);
    }

    if (value instanceof Date) {
      return chalk.dim(value.toLocaleTimeString());
    }

    if (Array.isArray(value)) {
      return chalk.dim(`[${value.length} items]`);
    }

    if (typeof value === 'object' && value !== null) {
      return chalk.dim(`{${Object.keys(value).length} fields}`);
    }

    return chalk.dim(String(value));
  }

  // Wrap line to maximum width
  private wrapLine(line: string): string {
    if (!this.options.maxWidth || this.options.maxWidth <= 0) {
      return line;
    }

    // Remove ANSI escape codes for length calculation
    const cleanLine = this.stripAnsiCodes(line);
    
    if (cleanLine.length <= this.options.maxWidth) {
      return line;
    }

    // Simple word wrap
    const words = line.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    let currentLength = 0;

    for (const word of words) {
      const cleanWord = this.stripAnsiCodes(word);
      const wordLength = cleanWord.length;

      if (currentLength + wordLength + (currentLength > 0 ? 1 : 0) <= this.options.maxWidth) {
        currentLine += (currentLength > 0 ? ' ' : '') + word;
        currentLength += wordLength + (currentLength > 0 ? 1 : 0);
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
        currentLength = wordLength;
      }
    }

    if (currentLine) lines.push(currentLine);
    return lines.join('\n' + '  '.repeat(this.options.indentLevel + 1));
  }

  // Strip ANSI color codes for length calculation
  private stripAnsiCodes(text: string): string {
    return text.replace(/\x1b\[[0-9;]*m/g, '');
  }

  // Update formatter options
  public updateOptions(options: Partial<FormatterOptions>): void {
    this.options = { ...this.options, ...options };
  }

  // Get current options
  public getOptions(): FormatterOptions {
    return { ...this.options };
  }
}

// Specialized formatters for different contexts
export class ProgressFormatter extends EventFormatter {
  constructor(options: Partial<FormatterOptions> = {}) {
    super({ ...options, compact: true, showEventType: false });
  }

  public override formatEvent(event: StreamingEvent): string {
    return super.formatEvent(event);
  }

  public formatProgress(progress: WorkflowProgress): string {
    const percentage = Math.round(progress.percentage);
    const progressBar = this.createProgressBar(percentage);
    const step = `${progress.currentStep}/${progress.totalSteps}`;
    
    const parts = [
      this.options.colors ? chalk.blue(`[${step}]`) : `[${step}]`,
      progressBar,
      this.options.colors ? chalk.white(`${percentage}%`) : `${percentage}%`,
      this.options.colors ? chalk.dim(progress.stepName) : progress.stepName,
    ];

    if (progress.estimatedTimeRemaining) {
      const eta = this.formatDuration(progress.estimatedTimeRemaining);
      parts.push(this.options.colors ? chalk.gray(`ETA: ${eta}`) : `ETA: ${eta}`);
    }

    return parts.join(' ');
  }

  private createProgressBar(percentage: number, width: number = 20): string {
    const filled = Math.round((percentage / 100) * width);
    const empty = width - filled;
    
    const filledChars = '█'.repeat(filled);
    const emptyChars = '░'.repeat(empty);
    
    return this.options.colors ? 
      `${chalk.green(filledChars)}${chalk.gray(emptyChars)}` :
      `${filledChars}${emptyChars}`;
  }

  private formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }
}

// Compact formatter for high-frequency events
export class CompactFormatter extends EventFormatter {
  constructor(options: Partial<FormatterOptions> = {}) {
    super({
      ...options,
      compact: true,
      showTimestamp: false,
      showEventType: false,
      showMetadata: false,
      indentLevel: 0,
    });
  }
}

// Debug formatter with full details
export class DebugFormatter extends EventFormatter {
  constructor(options: Partial<FormatterOptions> = {}) {
    super({
      ...options,
      showTimestamp: true,
      showAgentName: true,
      showEventType: true,
      showMetadata: true,
    });
  }

  public formatEvent(event: StreamingEvent): string {
    const baseFormatted = super.formatEvent(event);
    
    // Add additional debug information
    const debugInfo: string[] = [];
    
    if (event.id) debugInfo.push(`ID: ${event.id}`);
    if (event.requestId) debugInfo.push(`Request: ${event.requestId}`);
    if (event.sessionId) debugInfo.push(`Session: ${event.sessionId}`);
    if (event.userId) debugInfo.push(`User: ${event.userId}`);

    if (debugInfo.length > 0) {
      const debugLine = this.options.colors ? 
        chalk.dim(`  Debug: ${debugInfo.join(', ')}`) :
        `  Debug: ${debugInfo.join(', ')}`;
      return `${baseFormatted}\n${debugLine}`;
    }

    return baseFormatted;
  }
}

// Factory function to create formatters
export const createFormatter = (
  type: 'default' | 'progress' | 'compact' | 'debug' = 'default',
  options: Partial<FormatterOptions> = {}
): EventFormatter => {
  switch (type) {
    case 'progress':
      return new ProgressFormatter(options);
    case 'compact':
      return new CompactFormatter(options);
    case 'debug':
      return new DebugFormatter(options);
    default:
      return new EventFormatter(options);
  }
};

// Utility function to format multiple events
export const formatEventBatch = (
  events: StreamingEvent[],
  formatter: EventFormatter
): string => {
  return events.map(event => formatter.formatEvent(event)).join('\n');
};

// Utility function to format event summary
export const formatEventSummary = (events: StreamingEvent[]): string => {
  const eventCounts: Record<string, number> = {};
  const agentCounts: Record<string, number> = {};
  
  events.forEach(event => {
    eventCounts[event.type] = (eventCounts[event.type] || 0) + 1;
    agentCounts[event.agentName] = (agentCounts[event.agentName] || 0) + 1;
  });

  const lines: string[] = [];
  lines.push(chalk.blue.bold('📊 Event Summary'));
  lines.push(chalk.white('─'.repeat(30)));
  lines.push(`Total Events: ${chalk.cyan(events.length)}`);
  
  if (Object.keys(eventCounts).length > 0) {
    lines.push('\nEvent Types:');
    Object.entries(eventCounts)
      .sort(([,a], [,b]) => b - a)
      .forEach(([type, count]) => {
        lines.push(`  ${type}: ${chalk.cyan(count)}`);
      });
  }

  if (Object.keys(agentCounts).length > 0) {
    lines.push('\nAgents:');
    Object.entries(agentCounts)
      .sort(([,a], [,b]) => b - a)
      .forEach(([agent, count]) => {
        lines.push(`  ${agent}: ${chalk.cyan(count)}`);
      });
  }

  return lines.join('\n') + '\n';
};