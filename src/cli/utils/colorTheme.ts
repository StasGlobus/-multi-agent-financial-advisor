import chalk from 'chalk';

export class ColorTheme {
  // Financial status colors
  static profit = chalk.green;
  static loss = chalk.red;
  static neutral = chalk.white;
  static warning = chalk.yellow;
  
  // UI element colors
  static primary = chalk.blue;
  static secondary = chalk.cyan;
  static accent = chalk.magenta;
  static muted = chalk.gray;
  
  // Agent colors
  static orchestrator = chalk.magenta;
  static research = chalk.blue;
  static analysis = chalk.green;
  static transaction = chalk.yellow;
  static alert = chalk.red;
  
  // Status colors
  static success = chalk.green;
  static error = chalk.red;
  static info = chalk.blue;
  static debug = chalk.gray;
  
  // Market data colors
  static stockSymbol = chalk.cyan.bold;
  static currency = chalk.green;
  static percentage = (value: number) => value >= 0 ? chalk.green : chalk.red;
  static volume = chalk.white;
  static marketCap = chalk.cyan;
  
  // Chart colors
  static chartLine = chalk.green;
  static chartAxis = chalk.gray;
  static chartLabel = chalk.white;
  
  // Table colors
  static tableHeader = chalk.cyan.bold;
  static tableBorder = chalk.gray;
  static tableData = chalk.white;
  static alternateRow = chalk.gray;
  
  // Interactive elements
  static prompt = chalk.cyan;
  static input = chalk.white;
  static selection = chalk.green;
  static disabled = chalk.gray;
  
  // Financial instrument types
  static stock = chalk.cyan;
  static etf = chalk.blue;
  static crypto = chalk.yellow;
  static bond = chalk.green;
  static commodity = chalk.magenta;
  
  // Order types and statuses
  static buyOrder = chalk.green;
  static sellOrder = chalk.red;
  static pendingOrder = chalk.yellow;
  static filledOrder = chalk.green;
  static cancelledOrder = chalk.gray;
  
  // Risk levels
  static lowRisk = chalk.green;
  static mediumRisk = chalk.yellow;
  static highRisk = chalk.red;
  static veryHighRisk = chalk.red.bold;
  
  // Sector colors (for portfolio allocation)
  static technology = chalk.blue;
  static healthcare = chalk.green;
  static financial = chalk.cyan;
  static consumer = chalk.yellow;
  static energy = chalk.red;
  static industrial = chalk.magenta;
  static materials = chalk.gray;
  static utilities = chalk.white;
  static realEstate = chalk.blue.dim;
  
  /**
   * Format a financial value with appropriate color
   */
  static formatCurrency(value: number, showSign: boolean = false): string {
    const formatted = `$${Math.abs(value).toLocaleString()}`;
    const sign = showSign && value !== 0 ? (value > 0 ? '+' : '-') : '';
    
    if (value > 0) {
      return this.profit(`${sign}${formatted}`);
    } else if (value < 0) {
      return this.loss(`${sign}${formatted}`);
    } else {
      return this.neutral(formatted);
    }
  }
  
  /**
   * Format a percentage with appropriate color
   */
  static formatPercentage(value: number, showSign: boolean = true): string {
    const sign = showSign && value !== 0 ? (value > 0 ? '+' : '') : '';
    const formatted = `${sign}${value.toFixed(2)}%`;
    
    return this.percentage(value)(formatted);
  }
  
  /**
   * Format a change value with arrow and color
   */
  static formatChange(value: number, showArrow: boolean = true): string {
    const arrow = showArrow ? (value > 0 ? '↗' : value < 0 ? '↘' : '→') : '';
    const sign = value > 0 ? '+' : '';
    const formatted = `${arrow} ${sign}${value.toFixed(2)}`;
    
    return this.percentage(value)(formatted);
  }
  
  /**
   * Get color function for a specific agent
   */
  static getAgentColor(agentName: string): (text: string) => string {
    const agentColors: Record<string, (text: string) => string> = {
      'OrchestratorAgent': this.orchestrator,
      'ResearchAgent': this.research,
      'AnalysisAgent': this.analysis,
      'TransactionAgent': this.transaction,
      'AlertAgent': this.alert,
    };
    
    return agentColors[agentName] || this.info;
  }
  
  /**
   * Get color for risk level
   */
  static getRiskColor(risk: string): (text: string) => string {
    const riskLower = risk.toLowerCase();
    
    if (riskLower.includes('low')) return this.lowRisk;
    if (riskLower.includes('medium') || riskLower.includes('moderate')) return this.mediumRisk;
    if (riskLower.includes('high')) return this.highRisk;
    if (riskLower.includes('very high') || riskLower.includes('extreme')) return this.veryHighRisk;
    
    return this.neutral;
  }
  
  /**
   * Get color for sector
   */
  static getSectorColor(sector: string): (text: string) => string {
    const sectorLower = sector.toLowerCase();
    
    if (sectorLower.includes('tech')) return this.technology;
    if (sectorLower.includes('health')) return this.healthcare;
    if (sectorLower.includes('financial') || sectorLower.includes('bank')) return this.financial;
    if (sectorLower.includes('consumer')) return this.consumer;
    if (sectorLower.includes('energy')) return this.energy;
    if (sectorLower.includes('industrial')) return this.industrial;
    if (sectorLower.includes('material')) return this.materials;
    if (sectorLower.includes('utilit')) return this.utilities;
    if (sectorLower.includes('real estate') || sectorLower.includes('reit')) return this.realEstate;
    
    return this.neutral;
  }
  
  /**
   * Create a gradient effect for progress indicators
   */
  static gradient(percentage: number): (text: string) => string {
    if (percentage < 25) return chalk.red;
    if (percentage < 50) return chalk.yellow;
    if (percentage < 75) return chalk.cyan;
    return chalk.green;
  }
  
  /**
   * Format market status
   */
  static formatMarketStatus(status: string): string {
    const statusLower = status.toLowerCase();
    
    if (statusLower.includes('open')) {
      return this.success('🟢 OPEN');
    } else if (statusLower.includes('closed')) {
      return this.error('🔴 CLOSED');
    } else if (statusLower.includes('pre-market')) {
      return this.warning('🟡 PRE-MARKET');
    } else if (statusLower.includes('after-hours')) {
      return this.warning('🟡 AFTER-HOURS');
    }
    
    return this.muted(status.toUpperCase());
  }
  
  /**
   * Format order status
   */
  static formatOrderStatus(status: string): string {
    const statusLower = status.toLowerCase();
    
    if (statusLower === 'filled') {
      return this.filledOrder('✅ FILLED');
    } else if (statusLower === 'pending' || statusLower === 'open') {
      return this.pendingOrder('⏳ PENDING');
    } else if (statusLower === 'cancelled') {
      return this.cancelledOrder('❌ CANCELLED');
    } else if (statusLower === 'partial') {
      return this.warning('🔄 PARTIAL');
    }
    
    return this.neutral(status.toUpperCase());
  }
}