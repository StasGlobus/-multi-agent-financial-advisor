import { BaseAgent } from '../base/BaseAgent.js';
import { 
  AgentCapability, 
  AgentEventType,
  AlertRule,
  AlertCondition,
  AgentStateUpdate 
} from '../base/AgentTypes.js';
import { AgentState, StateManager } from '../../graph/stateManager.js';
import { MockData, Alert, AlertRule as MockAlertRule, MarketAlert, Notification } from '../../mock/index.js';

export class AlertAgent extends BaseAgent {
  constructor() {
    super({
      name: 'AlertAgent',
      version: '1.0.0',
      description: 'Monitors thresholds, generates notifications, and manages alert rules',
      capabilities: [
        AgentCapability.THRESHOLD_MONITORING,
        AgentCapability.NOTIFICATION_SENDING,
        AgentCapability.ALERT_MANAGEMENT,
      ],
      timeout: 30000, // 30 seconds for alert processing
      retryAttempts: 3,
      enableLogging: true,
    });
  }

  public getCapabilities(): AgentCapability[] {
    return [
      AgentCapability.THRESHOLD_MONITORING,
      AgentCapability.NOTIFICATION_SENDING,
      AgentCapability.ALERT_MANAGEMENT,
    ];
  }

  protected async validateInput(state: AgentState): Promise<boolean> {
    // Alert agent can work with minimal input
    return true;
  }

  protected async doExecute(state: AgentState): Promise<AgentStateUpdate> {
    this.log('Starting alert processing', {
      requestId: state.requestId,
      requestType: state.requestType,
      userQuery: state.userQuery,
    });

    const alertResults: Record<string, any> = {};

    try {
      // Phase 1: Determine alert operation
      this.reportProgress(15, 'Analyzing alert requirements...');
      const alertPlan = await this.createAlertPlan(state);
      
      // Phase 2: Process based on operation type
      if (alertPlan.operation === 'create') {
        this.reportProgress(30, 'Creating new alert rules...');
        const createdRules = await this.createAlertRules(alertPlan, state);
        alertResults.createdRules = createdRules;
        
      } else if (alertPlan.operation === 'monitor') {
        this.reportProgress(30, 'Monitoring existing alerts...');
        const monitoringResults = await this.monitorAlerts(state);
        alertResults.monitoringResults = monitoringResults;
        
      } else if (alertPlan.operation === 'manage') {
        this.reportProgress(30, 'Managing alert settings...');
        const managementResults = await this.manageAlerts(alertPlan, state);
        alertResults.managementResults = managementResults;
      }

      // Phase 3: Check triggered alerts
      this.reportProgress(60, 'Checking for triggered alerts...');
      const triggeredAlerts = await this.checkTriggeredAlerts(state);
      alertResults.triggeredAlerts = triggeredAlerts;
      
      // Phase 4: Send notifications if needed
      this.reportProgress(80, 'Processing notifications...');
      if (triggeredAlerts.length > 0) {
        const notifications = await this.sendNotifications(triggeredAlerts, state);
        alertResults.notifications = notifications;
      }

      this.reportProgress(100, 'Alert processing complete');

      // Emit completion event
      this.emitEvent(AgentEventType.ALERT_TRIGGERED, {
        operation: alertPlan.operation,
        rulesCreated: alertResults.createdRules?.length || 0,
        alertsTriggered: triggeredAlerts.length,
        notificationsSent: alertResults.notifications?.length || 0,
      });

      return StateManager.updateAlertResults(state, alertResults);

    } catch (error) {
      const agentError = this.handleError(error, 'Alert processing failed');
      return StateManager.addError(state, agentError.message);
    }
  }

  // Create alert plan based on user request
  private async createAlertPlan(state: AgentState): Promise<AlertPlan> {
    const { userQuery, requestType } = state;
    const lowerQuery = userQuery.toLowerCase();
    
    // Determine operation type
    let operation: AlertOperation = 'monitor'; // Default
    
    if (lowerQuery.includes('create') || lowerQuery.includes('set') || lowerQuery.includes('add') ||
        lowerQuery.includes('alert me') || lowerQuery.includes('notify me')) {
      operation = 'create';
    } else if (lowerQuery.includes('manage') || lowerQuery.includes('update') || 
               lowerQuery.includes('delete') || lowerQuery.includes('disable')) {
      operation = 'manage';
    } else if (requestType === 'monitor_alerts') {
      operation = 'monitor';
    }
    
    // Extract alert parameters
    const alertSpecs = this.parseAlertSpecifications(userQuery);
    
    return {
      operation,
      specifications: alertSpecs,
      priority: this.determinePriority(alertSpecs),
      notificationChannels: this.determineNotificationChannels(userQuery),
    };
  }

  // Parse alert specifications from user query
  private parseAlertSpecifications(query: string): AlertSpecification[] {
    const specs: AlertSpecification[] = [];
    const lowerQuery = query.toLowerCase();
    
    // Extract symbols
    const symbols = query.match(/\b[A-Z]{1,5}\b/g) || [];
    
    // Extract price thresholds
    const priceMatches = query.match(/\$(\d+(?:\.\d{2})?)/g);
    const prices = priceMatches ? priceMatches.map(p => parseFloat(p.substring(1))) : [];
    
    // Extract percentage thresholds
    const percentMatches = query.match(/(\d+(?:\.\d+)?)%/g);
    const percentages = percentMatches ? percentMatches.map(p => parseFloat(p.slice(0, -1))) : [];
    
    // Determine alert types and conditions
    if (symbols.length > 0) {
      for (const symbol of symbols) {
        // Price alerts
        if (prices.length > 0) {
          for (const price of prices) {
            const condition = this.determineCondition(query, 'price');
            specs.push({
              type: 'price',
              symbol,
              condition,
              threshold: price,
              description: `${symbol} price ${condition} $${price}`,
            });
          }
        }
        
        // Percentage change alerts
        if (percentages.length > 0) {
          for (const percentage of percentages) {
            const condition = this.determineCondition(query, 'percentage');
            specs.push({
              type: 'percentage',
              symbol,
              condition,
              threshold: percentage,
              description: `${symbol} ${condition} ${percentage}% change`,
            });
          }
        }
        
        // General alerts if no specific thresholds
        if (prices.length === 0 && percentages.length === 0) {
          specs.push({
            type: 'general',
            symbol,
            condition: 'any',
            description: `General monitoring for ${symbol}`,
          });
        }
      }
    }
    
    // Portfolio alerts
    if (lowerQuery.includes('portfolio')) {
      if (percentages.length > 0) {
        for (const percentage of percentages) {
          const condition = this.determineCondition(query, 'percentage');
          specs.push({
            type: 'portfolio',
            condition,
            threshold: percentage,
            description: `Portfolio ${condition} ${percentage}% change`,
          });
        }
      } else {
        specs.push({
          type: 'portfolio',
          condition: 'any',
          description: 'Portfolio monitoring',
        });
      }
    }
    
    // Default specs if none parsed
    if (specs.length === 0) {
      specs.push({
        type: 'general',
        condition: 'any',
        description: 'General market monitoring',
      });
    }
    
    return specs;
  }

  // Determine condition operator from query
  private determineCondition(query: string, type: string): AlertConditionOperator {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('above') || lowerQuery.includes('over') || 
        lowerQuery.includes('exceeds') || lowerQuery.includes('greater')) {
      return 'gt';
    }
    
    if (lowerQuery.includes('below') || lowerQuery.includes('under') || 
        lowerQuery.includes('less than') || lowerQuery.includes('drops')) {
      return 'lt';
    }
    
    if (lowerQuery.includes('rises') || lowerQuery.includes('gains') || 
        lowerQuery.includes('increases')) {
      return 'gte';
    }
    
    if (lowerQuery.includes('falls') || lowerQuery.includes('loses') || 
        lowerQuery.includes('decreases')) {
      return 'lte';
    }
    
    if (lowerQuery.includes('equals') || lowerQuery.includes('reaches')) {
      return 'eq';
    }
    
    // Default based on context
    return type === 'price' ? 'gte' : 'any';
  }

  // Create alert rules
  private async createAlertRules(plan: AlertPlan, state: AgentState): Promise<CreatedAlertRule[]> {
    const createdRules: CreatedAlertRule[] = [];
    
    for (const spec of plan.specifications) {
      try {
        const rule = await this.createSingleAlertRule(spec, plan, state);
        createdRules.push(rule);
        
        this.emitEvent(AgentEventType.DATA_PROCESSED, {
          type: 'alert_rule_created',
          ruleId: rule.id,
          specification: spec,
        });
        
      } catch (error) {
        this.reportWarning(`Failed to create alert rule: ${error}`);
      }
    }
    
    this.log(`Created ${createdRules.length} alert rules`);
    return createdRules;
  }

  // Create a single alert rule
  private async createSingleAlertRule(
    spec: AlertSpecification, 
    plan: AlertPlan, 
    state: AgentState
  ): Promise<CreatedAlertRule> {
    
    // Create alert rule using mock generator
    const mockRule = MockData.generators.alert.generateAlert(
      state.userId || 'demo-user',
      spec.symbol || 'GENERAL'
    );
    
    // Customize the rule based on specification
    const customRule: CreatedAlertRule = {
      id: mockRule.id,
      name: `${spec.type} Alert: ${spec.description}`,
      description: spec.description,
      type: spec.type,
      symbol: spec.symbol,
      condition: {
        operator: spec.condition,
        threshold: spec.threshold,
        field: this.getFieldForAlertType(spec.type),
      },
      isActive: true,
      priority: plan.priority,
      notificationChannels: plan.notificationChannels,
      createdAt: new Date(),
      userId: state.userId || 'demo-user',
    };
    
    // Store the rule (simulate database storage)
    await MockData.store.addAlerts([mockRule]);
    
    return customRule;
  }

  // Monitor existing alerts
  private async monitorAlerts(state: AgentState): Promise<AlertMonitoringResult> {
    const userId = state.userId || 'demo-user';
    
    // Get existing alerts for user
    const existingAlerts = await MockData.store.getAlerts({ userId });
    
    // Check each alert against current conditions
    const activeAlerts = existingAlerts.data.filter(alert => alert.isActive);
    const monitoring: AlertMonitoringStatus[] = [];
    
    for (const alert of activeAlerts) {
      const status = await this.checkAlertStatus(alert, state);
      monitoring.push(status);
    }
    
    this.emitEvent(AgentEventType.DATA_PROCESSED, {
      type: 'alert_monitoring',
      totalAlerts: existingAlerts.data.length,
      activeAlerts: activeAlerts.length,
      triggeredCount: monitoring.filter(m => m.isTriggered).length,
    });
    
    return {
      totalAlerts: existingAlerts.data.length,
      activeAlerts: activeAlerts.length,
      monitoringStatus: monitoring,
      lastChecked: new Date(),
    };
  }

  // Check status of a single alert
  private async checkAlertStatus(alert: Alert, state: AgentState): Promise<AlertMonitoringStatus> {
    const { marketData, portfolios, researchResults } = state;
    
    let isTriggered = false;
    let currentValue: number | undefined;
    let reason: string | undefined;
    
    try {
      // Get current market data for the alert's symbol
      if (alert.symbol && alert.symbol !== 'GENERAL') {
        let symbolData = marketData?.find(data => data.symbol === alert.symbol);
        
        if (!symbolData && researchResults?.marketData) {
          symbolData = researchResults.marketData.find((data: any) => data.symbol === alert.symbol);
        }
        
        if (symbolData) {
          currentValue = symbolData.currentPrice;
          
          // Check price-based conditions
          if (alert.rules && alert.rules.length > 0) {
            const rule = alert.rules[0]; // Use first rule for simplicity
            isTriggered = this.evaluateCondition(currentValue, rule.threshold, 'gte');
            reason = isTriggered ? `Price ${currentValue} triggered threshold ${rule.threshold}` : undefined;
          }
        }
      }
      
      // Check portfolio-based conditions
      if (alert.type === 'portfolio' && portfolios && portfolios.length > 0) {
        const portfolioValue = portfolios[0].totalValue;
        currentValue = portfolioValue;
        
        if (alert.rules && alert.rules.length > 0) {
          const rule = alert.rules[0];
          isTriggered = this.evaluateCondition(portfolioValue, rule.threshold, 'gte');
          reason = isTriggered ? `Portfolio value ${portfolioValue} triggered threshold ${rule.threshold}` : undefined;
        }
      }
      
    } catch (error) {
      this.reportWarning(`Error checking alert ${alert.id}: ${error}`);
    }
    
    return {
      alertId: alert.id,
      symbol: alert.symbol,
      isTriggered,
      currentValue,
      reason,
      lastChecked: new Date(),
    };
  }

  // Check for triggered alerts across all data
  private async checkTriggeredAlerts(state: AgentState): Promise<TriggeredAlert[]> {
    const triggeredAlerts: TriggeredAlert[] = [];
    
    // Simulate some triggered alerts based on current data
    const { marketData, portfolios, researchResults } = state;
    
    // Check market data for significant movements
    if (marketData && marketData.length > 0) {
      for (const data of marketData) {
        if (Math.abs(data.dayChangePercentage || 0) > 5) {
          triggeredAlerts.push({
            id: `triggered_${data.symbol}_${Date.now()}`,
            type: 'price_movement',
            symbol: data.symbol,
            message: `${data.symbol} moved ${data.dayChangePercentage?.toFixed(2)}% today`,
            severity: Math.abs(data.dayChangePercentage || 0) > 10 ? 'high' : 'medium',
            triggeredAt: new Date(),
            currentValue: data.currentPrice,
          });
        }
      }
    }
    
    // Check research results for concerning trends
    if (researchResults?.trends) {
      for (const trend of researchResults.trends) {
        if (trend.direction === 'down' && trend.strength > 0.7) {
          triggeredAlerts.push({
            id: `trend_${trend.symbol}_${Date.now()}`,
            type: 'trend_alert',
            symbol: trend.symbol,
            message: `Strong downward trend detected in ${trend.symbol}`,
            severity: 'high',
            triggeredAt: new Date(),
          });
        }
      }
    }
    
    // Check portfolio performance
    if (portfolios && portfolios.length > 0) {
      for (const portfolio of portfolios) {
        const performance = portfolio.performance;
        if (performance && performance.totalReturnPercentage < -15) {
          triggeredAlerts.push({
            id: `portfolio_${portfolio.id}_${Date.now()}`,
            type: 'portfolio_alert',
            message: `Portfolio ${portfolio.name} down ${Math.abs(performance.totalReturnPercentage).toFixed(2)}%`,
            severity: 'high',
            triggeredAt: new Date(),
          });
        }
      }
    }
    
    this.log(`Found ${triggeredAlerts.length} triggered alerts`);
    return triggeredAlerts;
  }

  // Send notifications for triggered alerts
  private async sendNotifications(alerts: TriggeredAlert[], state: AgentState): Promise<NotificationResult[]> {
    const notifications: NotificationResult[] = [];
    
    for (const alert of alerts) {
      try {
        const notification = await this.sendSingleNotification(alert, state);
        notifications.push(notification);
      } catch (error) {
        this.reportWarning(`Failed to send notification for alert ${alert.id}: ${error}`);
      }
    }
    
    this.log(`Sent ${notifications.length} notifications`);
    return notifications;
  }

  // Send a single notification
  private async sendSingleNotification(alert: TriggeredAlert, state: AgentState): Promise<NotificationResult> {
    // Create notification using mock generator
    const mockNotification = MockData.generators.alert.generateAlert(
      state.userId || 'demo-user',
      alert.symbol || 'GENERAL'
    );
    
    // Simulate sending notification (in real implementation, would integrate with email/SMS/push services)
    const channels = this.determineNotificationChannels('email push'); // Default channels
    
    const result: NotificationResult = {
      id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      alertId: alert.id,
      message: alert.message,
      channels,
      status: 'sent',
      sentAt: new Date(),
    };
    
    this.emitEvent(AgentEventType.DATA_PROCESSED, {
      type: 'notification_sent',
      alertId: alert.id,
      channels,
      severity: alert.severity,
    });
    
    return result;
  }

  // Manage existing alerts
  private async manageAlerts(plan: AlertPlan, state: AgentState): Promise<AlertManagementResult> {
    const userId = state.userId || 'demo-user';
    
    // Get existing alerts
    const existingAlerts = await MockData.store.getAlerts({ userId });
    
    // Perform management operations (simplified)
    const result: AlertManagementResult = {
      totalAlerts: existingAlerts.data.length,
      activeAlerts: existingAlerts.data.filter(a => a.isActive).length,
      operations: [],
    };
    
    // Simulate some management operations
    if (plan.specifications.some(s => s.condition === 'disable')) {
      result.operations.push({
        type: 'disable',
        count: Math.floor(existingAlerts.data.length * 0.3),
        description: 'Disabled low-priority alerts',
      });
    }
    
    return result;
  }

  // Helper methods
  private getFieldForAlertType(type: string): string {
    switch (type) {
      case 'price': return 'currentPrice';
      case 'percentage': return 'dayChangePercentage';
      case 'volume': return 'volume';
      case 'portfolio': return 'totalValue';
      default: return 'value';
    }
  }

  private evaluateCondition(value: number, threshold: number, operator: AlertConditionOperator): boolean {
    switch (operator) {
      case 'gt': return value > threshold;
      case 'lt': return value < threshold;
      case 'gte': return value >= threshold;
      case 'lte': return value <= threshold;
      case 'eq': return Math.abs(value - threshold) < 0.01;
      default: return false;
    }
  }

  private determinePriority(specs: AlertSpecification[]): AlertPriority {
    // High priority for portfolio alerts or large thresholds
    if (specs.some(s => s.type === 'portfolio' || (s.threshold && s.threshold > 1000))) {
      return 'high';
    }
    
    // Medium priority for price alerts
    if (specs.some(s => s.type === 'price')) {
      return 'medium';
    }
    
    return 'low';
  }

  private determineNotificationChannels(query: string): NotificationChannel[] {
    const channels: NotificationChannel[] = ['push']; // Default
    
    if (query.includes('email')) channels.push('email');
    if (query.includes('sms') || query.includes('text')) channels.push('sms');
    if (query.includes('webhook')) channels.push('webhook');
    
    return [...new Set(channels)]; // Remove duplicates
  }
}

// Type definitions for alert-specific data structures
interface AlertPlan {
  operation: AlertOperation;
  specifications: AlertSpecification[];
  priority: AlertPriority;
  notificationChannels: NotificationChannel[];
}

interface AlertSpecification {
  type: AlertType;
  symbol?: string;
  condition: AlertConditionOperator;
  threshold?: number;
  description: string;
}

interface CreatedAlertRule {
  id: string;
  name: string;
  description: string;
  type: AlertType;
  symbol?: string;
  condition: {
    operator: AlertConditionOperator;
    threshold?: number;
    field: string;
  };
  isActive: boolean;
  priority: AlertPriority;
  notificationChannels: NotificationChannel[];
  createdAt: Date;
  userId: string;
}

interface AlertMonitoringResult {
  totalAlerts: number;
  activeAlerts: number;
  monitoringStatus: AlertMonitoringStatus[];
  lastChecked: Date;
}

interface AlertMonitoringStatus {
  alertId: string;
  symbol?: string;
  isTriggered: boolean;
  currentValue?: number;
  reason?: string;
  lastChecked: Date;
}

interface TriggeredAlert {
  id: string;
  type: AlertType;
  symbol?: string;
  message: string;
  severity: AlertSeverity;
  triggeredAt: Date;
  currentValue?: number;
}

interface NotificationResult {
  id: string;
  alertId: string;
  message: string;
  channels: NotificationChannel[];
  status: 'sent' | 'failed' | 'pending';
  sentAt: Date;
}

interface AlertManagementResult {
  totalAlerts: number;
  activeAlerts: number;
  operations: AlertManagementOperation[];
}

interface AlertManagementOperation {
  type: string;
  count: number;
  description: string;
}

type AlertOperation = 'create' | 'monitor' | 'manage';
type AlertType = 'price' | 'percentage' | 'volume' | 'portfolio' | 'trend_alert' | 'price_movement' | 'portfolio_alert' | 'general';
type AlertConditionOperator = 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'any';
type AlertPriority = 'low' | 'medium' | 'high' | 'critical';
type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';
type NotificationChannel = 'email' | 'sms' | 'push' | 'webhook';