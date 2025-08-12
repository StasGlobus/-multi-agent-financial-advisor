/**
 * Streaming Integration Examples
 * 
 * This file demonstrates real-time streaming integration with the Multi-Agent Financial System,
 * including event streaming, WebSocket connections, live data updates, and reactive interfaces.
 */

import { AgentEventEmitter } from '../../src/events/agentEventEmitter.js';
import { 
  ResponseStreamer,
  EventFormat,
  StreamingOptions 
} from '../../src/streaming/responseStreamer.js';
import { 
  StreamingEventType,
  AgentEventType,
  createStreamingEvent,
  DEFAULT_SUBSCRIPTION_PREFERENCES
} from '../../src/streaming/eventTypes.js';
import { MockData } from '../../src/mock/index.js';
import { StateManager } from '../../src/graph/stateManager.js';
import { ResearchAgent } from '../../src/agents/research/ResearchAgent.js';
import { AnalysisAgent } from '../../src/agents/analysis/AnalysisAgent.js';
import { OrchestratorAgent } from '../../src/agents/orchestrator/OrchestratorAgent.js';
import { EventEmitter } from 'events';

/**
 * Example 1: Basic Event Streaming Setup
 */
export async function basicEventStreamingSetup() {
  console.log('=== Basic Event Streaming Setup ===');
  
  // Create event emitter
  const eventEmitter = new AgentEventEmitter();
  
  // Set up basic event listeners
  console.log('Setting up event listeners...');
  
  // Listen for all agent events
  eventEmitter.on('agentEvent', (event) => {
    const timestamp = event.timestamp.toISOString();
    console.log(`[${timestamp}] ${event.type} from ${event.agent}`);
    
    if (event.data?.message) {
      console.log(`  Message: ${event.data.message}`);
    }
    
    if (event.data?.percentage !== undefined) {
      console.log(`  Progress: ${event.data.percentage}%`);
    }
  });
  
  // Listen for specific event types
  eventEmitter.on('agent.started', (event) => {
    console.log(`🟢 Agent ${event.agent} started execution`);
  });
  
  eventEmitter.on('agent.completed', (event) => {
    const duration = event.data?.executionTime || 'unknown';
    console.log(`✅ Agent ${event.agent} completed in ${duration}ms`);
  });
  
  eventEmitter.on('agent.failed', (event) => {
    console.log(`❌ Agent ${event.agent} failed: ${event.data?.error}`);
  });
  
  eventEmitter.on('agent.progress', (event) => {
    const progress = event.data?.percentage || 0;
    const message = event.data?.message || 'Processing...';
    const bar = '█'.repeat(Math.floor(progress / 5)) + '░'.repeat(20 - Math.floor(progress / 5));
    console.log(`  [${bar}] ${progress.toFixed(1)}% - ${message}`);
  });
  
  // Generate some test events
  console.log('\nGenerating test events...');
  
  await MockData.generateTestData();
  const testUser = await MockData.getTestUser();
  
  const state = StateManager.createInitialState(
    'stream-test-001',
    'market_research',
    'Test streaming with market research',
    testUser.userId
  );
  
  // Execute agent to generate events
  const researchAgent = new ResearchAgent();
  await researchAgent.execute(state);
  
  // Show event statistics
  const stats = eventEmitter.getEventStats();
  console.log('\nEvent Statistics:', {
    totalEvents: stats.totalEvents,
    eventsByType: stats.eventsByType,
    eventsByAgent: stats.eventsByAgent,
    averageEventsPerMinute: stats.averageEventsPerMinute.toFixed(1),
  });
  
  // Show recent event history
  console.log('\nRecent Events:');
  const recentEvents = eventEmitter.getRecentEvents(5);
  recentEvents.forEach((event, index) => {
    console.log(`  ${index + 1}. ${event.type} from ${event.agent} at ${event.timestamp.toLocaleTimeString()}`);
  });
}

/**
 * Example 2: Advanced Response Streaming
 */
export async function advancedResponseStreaming() {
  console.log('\n=== Advanced Response Streaming ===');
  
  // Create event emitter and response streamer
  const eventEmitter = new AgentEventEmitter();
  
  const streamingOptions: StreamingOptions = {
    format: 'json',
    bufferSize: 50,
    flushInterval: 1000, // 1 second
  };
  
  const responseStreamer = new ResponseStreamer(eventEmitter, streamingOptions);
  
  console.log('Starting streaming session...');
  
  // Start a streaming session
  const session = responseStreamer.startStream('stream-session-001', 'test-user-123');
  
  console.log('Streaming session started:', {
    sessionId: session.sessionId,
    clientId: session.clientId,
    subscriptions: session.subscriptions,
  });
  
  // Set up session event listeners
  session.on('event', (formattedEvent) => {
    console.log('📡 Streaming Event:', JSON.stringify(formattedEvent, null, 2));
  });
  
  session.on('batch', (eventBatch) => {
    console.log(`📦 Event Batch: ${eventBatch.events.length} events`);
    eventBatch.events.forEach((event, index) => {
      console.log(`  ${index + 1}. ${event.type} - ${event.message}`);
    });
  });
  
  session.on('error', (error) => {
    console.log('🚨 Streaming Error:', error);
  });
  
  // Generate streaming events through agent execution
  console.log('\nExecuting agents to generate streaming events...');
  
  await MockData.generateSampleData({
    userCount: 2,
    stockCount: 15,
    portfoliosPerUser: 1,
    transactionsPerPortfolio: 5,
    alertsPerUser: 2,
    historicalDays: 30,
    includeMarketAlerts: true,
  });
  
  const testUser = await MockData.getTestUser();
  const portfolios = await MockData.getTestUserPortfolios();
  
  let state = StateManager.createInitialState(
    'stream-req-002',
    'portfolio_analysis',
    'Comprehensive portfolio analysis with streaming updates',
    testUser.userId
  );
  
  state = StateManager.setUserData(state, testUser, portfolios);
  
  // Execute multiple agents in sequence
  const orchestrator = new OrchestratorAgent();
  state = await orchestrator.execute(state);
  
  const research = new ResearchAgent();
  state = await research.execute(state);
  
  const analysis = new AnalysisAgent();
  state = await analysis.execute(state);
  
  // Wait a moment for final events to process
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Stop streaming session
  console.log('\nStopping streaming session...');
  responseStreamer.stopStream(session.sessionId);
  
  // Show session statistics
  const sessionStats = session.getStatistics();
  console.log('Session Statistics:', {
    totalEvents: sessionStats.totalEvents,
    duration: `${sessionStats.duration}ms`,
    eventsPerSecond: sessionStats.eventsPerSecond.toFixed(2),
    averageLatency: `${sessionStats.averageLatency}ms`,
  });
}

/**
 * Example 3: Real-time Portfolio Monitoring
 */
export class RealTimePortfolioMonitor {
  private eventEmitter: AgentEventEmitter;
  private streamer: ResponseStreamer;
  private sessions: Map<string, any> = new Map();
  private portfolioUpdates: EventEmitter = new EventEmitter();
  
  constructor() {
    this.eventEmitter = new AgentEventEmitter();
    this.streamer = new ResponseStreamer(this.eventEmitter, {
      format: 'json',
      bufferSize: 100,
      flushInterval: 500,
    });
    
    this.setupPortfolioMonitoring();
  }
  
  private setupPortfolioMonitoring() {
    // Listen for portfolio-related events
    this.eventEmitter.on('agent.data_processed', (event) => {
      if (event.data?.type === 'portfolio_analysis') {
        this.handlePortfolioUpdate(event);
      }
    });
    
    this.eventEmitter.on('agent.analysis_complete', (event) => {
      if (event.data?.type === 'portfolio_performance') {
        this.handlePerformanceUpdate(event);
      }
    });
    
    // Simulate market data updates
    this.startMarketDataSimulation();
  }
  
  private handlePortfolioUpdate(event: any) {
    const portfolioEvent = createStreamingEvent(
      StreamingEventType.WORKFLOW_PROGRESS,
      'portfolio-monitor',
      'Portfolio data updated',
      {
        data: event.data,
        portfolioId: event.data?.portfolioId,
        updateType: 'holdings',
        timestamp: new Date(),
      }
    );
    
    this.portfolioUpdates.emit('update', portfolioEvent);
  }
  
  private handlePerformanceUpdate(event: any) {
    const performanceEvent = createStreamingEvent(
      StreamingEventType.WORKFLOW_COMPLETED,
      'portfolio-monitor',
      'Portfolio performance calculated',
      {
        data: event.data,
        metrics: event.data?.metrics,
        updateType: 'performance',
        timestamp: new Date(),
      }
    );
    
    this.portfolioUpdates.emit('performance', performanceEvent);
  }
  
  private startMarketDataSimulation() {
    // Simulate real-time market data updates every 5 seconds
    setInterval(() => {
      this.simulateMarketUpdate();
    }, 5000);
  }
  
  private simulateMarketUpdate() {
    const symbols = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA'];
    const randomSymbol = symbols[Math.floor(Math.random() * symbols.length)];
    
    // Simulate price change
    const priceChange = (Math.random() - 0.5) * 10; // -5% to +5%
    const volume = Math.floor(Math.random() * 1000000) + 500000;
    
    const marketEvent = createStreamingEvent(
      AgentEventType.DATA_FETCHED,
      'market-data-feed',
      `Price update for ${randomSymbol}`,
      {
        symbol: randomSymbol,
        priceChange,
        percentChange: priceChange,
        volume,
        timestamp: new Date(),
        marketCondition: Math.abs(priceChange) > 2 ? 'volatile' : 'stable',
      }
    );
    
    this.portfolioUpdates.emit('marketUpdate', marketEvent);
  }
  
  public startMonitoring(userId: string, portfolioIds: string[]) {
    console.log(`Starting real-time monitoring for user ${userId}`);
    
    const session = this.streamer.startStream(`monitor-${userId}`, userId);
    this.sessions.set(userId, session);
    
    // Set up portfolio-specific monitoring
    this.portfolioUpdates.on('update', (event) => {
      if (portfolioIds.includes(event.data?.portfolioId)) {
        session.emit('event', event);
        console.log(`📊 Portfolio Update: ${event.message}`);
      }
    });
    
    this.portfolioUpdates.on('performance', (event) => {
      session.emit('event', event);
      console.log(`📈 Performance Update: ${event.message}`);
      
      if (event.data?.metrics) {
        console.log(`  Return: ${(event.data.metrics.totalReturn * 100).toFixed(2)}%`);
        console.log(`  Risk: ${event.data.metrics.risk || 'N/A'}`);
      }
    });
    
    this.portfolioUpdates.on('marketUpdate', (event) => {
      session.emit('event', event);
      const change = event.data?.priceChange || 0;
      const symbol = event.data?.symbol;
      const indicator = change > 0 ? '📈' : change < 0 ? '📉' : '➡️';
      console.log(`${indicator} Market Update: ${symbol} ${change > 0 ? '+' : ''}${change.toFixed(2)}%`);
    });
    
    console.log(`✅ Monitoring started for portfolios: ${portfolioIds.join(', ')}`);
    return session;
  }
  
  public stopMonitoring(userId: string) {
    console.log(`Stopping monitoring for user ${userId}`);
    
    const session = this.sessions.get(userId);
    if (session) {
      this.streamer.stopStream(session.sessionId);
      this.sessions.delete(userId);
      console.log('✅ Monitoring stopped');
    }
  }
  
  public getActiveMonitoringSessions() {
    return Array.from(this.sessions.keys());
  }
}

export async function realTimePortfolioMonitoring() {
  console.log('\n=== Real-time Portfolio Monitoring ===');
  
  // Setup test data
  await MockData.generateSampleData({
    userCount: 1,
    stockCount: 10,
    portfoliosPerUser: 2,
    transactionsPerPortfolio: 10,
    alertsPerUser: 3,
    historicalDays: 30,
    includeMarketAlerts: true,
  });
  
  const testUser = await MockData.getTestUser();
  const portfolios = await MockData.getTestUserPortfolios();
  const portfolioIds = portfolios.map(p => p.portfolioId);
  
  // Create and start portfolio monitor
  const monitor = new RealTimePortfolioMonitor();
  
  console.log('Starting portfolio monitoring...');
  const session = monitor.startMonitoring(testUser.userId, portfolioIds);
  
  // Simulate some portfolio analysis to generate events
  console.log('\nSimulating portfolio analysis to generate events...');
  
  let state = StateManager.createInitialState(
    'monitor-req-001',
    'portfolio_analysis',
    'Monitor portfolio performance in real-time',
    testUser.userId
  );
  
  state = StateManager.setUserData(state, testUser, portfolios);
  
  // Execute analysis in the background
  setTimeout(async () => {
    const analysis = new AnalysisAgent();
    await analysis.execute(state);
  }, 2000);
  
  // Let monitoring run for 15 seconds
  console.log('Monitoring active for 15 seconds...');
  await new Promise(resolve => setTimeout(resolve, 15000));
  
  // Stop monitoring
  monitor.stopMonitoring(testUser.userId);
  
  console.log('Real-time monitoring example completed');
}

/**
 * Example 4: WebSocket Server Integration
 */
export class StreamingWebSocketServer {
  private eventEmitter: AgentEventEmitter;
  private clients: Map<string, WebSocketClient> = new Map();
  private streamer: ResponseStreamer;
  
  constructor() {
    this.eventEmitter = new AgentEventEmitter();
    this.streamer = new ResponseStreamer(this.eventEmitter, {
      format: 'json',
      bufferSize: 20,
      flushInterval: 1000,
    });
    
    this.setupEventHandlers();
  }
  
  private setupEventHandlers() {
    // Handle client connections
    this.eventEmitter.on('client.connected', (event) => {
      console.log(`🔗 Client connected: ${event.data.clientId}`);
      this.handleClientConnection(event.data);
    });
    
    this.eventEmitter.on('client.disconnected', (event) => {
      console.log(`🔌 Client disconnected: ${event.data.clientId}`);
      this.handleClientDisconnection(event.data);
    });
    
    // Handle streaming events
    this.eventEmitter.on('agentEvent', (event) => {
      this.broadcastToClients(event);
    });
  }
  
  private handleClientConnection(clientData: any) {
    const client: WebSocketClient = {
      id: clientData.clientId,
      userId: clientData.userId,
      connectedAt: new Date(),
      subscriptions: { ...DEFAULT_SUBSCRIPTION_PREFERENCES },
      eventQueue: [],
      isActive: true,
    };
    
    this.clients.set(client.id, client);
    
    // Start streaming session
    const session = this.streamer.startStream(
      `ws-session-${client.id}`,
      client.userId
    );
    
    // Send welcome message
    this.sendToClient(client.id, {
      type: 'connection_established',
      message: 'Welcome to Multi-Agent Financial System',
      data: {
        sessionId: session.sessionId,
        serverTime: new Date(),
        availableSubscriptions: Object.keys(DEFAULT_SUBSCRIPTION_PREFERENCES),
      },
    });
  }
  
  private handleClientDisconnection(clientData: any) {
    const client = this.clients.get(clientData.clientId);
    if (client) {
      client.isActive = false;
      this.streamer.stopStream(`ws-session-${client.id}`);
      this.clients.delete(clientData.clientId);
    }
  }
  
  private broadcastToClients(event: any) {
    this.clients.forEach((client) => {
      if (this.shouldSendEventToClient(event, client)) {
        this.sendToClient(client.id, {
          type: 'streaming_event',
          event: event,
          timestamp: new Date(),
        });
      }
    });
  }
  
  private shouldSendEventToClient(event: any, client: WebSocketClient): boolean {
    // Check subscription preferences
    if (!client.subscriptions.agentEvents && event.type.startsWith('agent.')) {
      return false;
    }
    
    if (!client.subscriptions.systemEvents && event.type.startsWith('system.')) {
      return false;
    }
    
    if (!client.subscriptions.errorEvents && 
        (event.type === 'agent.error' || event.type === 'agent.failed')) {
      return false;
    }
    
    // Check user filter
    if (event.userId && event.userId !== client.userId) {
      return false;
    }
    
    return client.isActive;
  }
  
  private sendToClient(clientId: string, message: any) {
    // Simulate WebSocket send
    console.log(`📤 Sending to client ${clientId}:`, {
      type: message.type,
      timestamp: message.timestamp?.toISOString() || new Date().toISOString(),
      eventType: message.event?.type,
    });
  }
  
  public simulateClientConnection(clientId: string, userId?: string) {
    const connectionEvent = createStreamingEvent(
      StreamingEventType.CLIENT_CONNECTED,
      'websocket-server',
      'Client connected to WebSocket',
      {
        clientId,
        userId: userId || `user-${clientId}`,
        userAgent: 'Multi-Agent Financial Client v1.0',
        ipAddress: '127.0.0.1',
      }
    );
    
    this.eventEmitter.emit('client.connected', connectionEvent);
  }
  
  public simulateClientDisconnection(clientId: string) {
    const disconnectionEvent = createStreamingEvent(
      StreamingEventType.CLIENT_DISCONNECTED,
      'websocket-server',
      'Client disconnected from WebSocket',
      {
        clientId,
        reason: 'user_requested',
      }
    );
    
    this.eventEmitter.emit('client.disconnected', disconnectionEvent);
  }
  
  public updateClientSubscriptions(clientId: string, subscriptions: any) {
    const client = this.clients.get(clientId);
    if (client) {
      client.subscriptions = { ...client.subscriptions, ...subscriptions };
      
      this.sendToClient(clientId, {
        type: 'subscription_updated',
        message: 'Subscription preferences updated',
        data: client.subscriptions,
      });
    }
  }
  
  public getConnectedClients() {
    return Array.from(this.clients.values()).map(client => ({
      id: client.id,
      userId: client.userId,
      connectedAt: client.connectedAt,
      isActive: client.isActive,
      subscriptions: client.subscriptions,
    }));
  }
}

export async function webSocketStreamingIntegration() {
  console.log('\n=== WebSocket Streaming Integration ===');
  
  // Create WebSocket server
  const wsServer = new StreamingWebSocketServer();
  
  // Simulate multiple client connections
  console.log('Simulating client connections...');
  wsServer.simulateClientConnection('client-001', 'user-123');
  wsServer.simulateClientConnection('client-002', 'user-456');
  wsServer.simulateClientConnection('client-003', 'user-123'); // Same user, different client
  
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Show connected clients
  const clients = wsServer.getConnectedClients();
  console.log(`Connected clients: ${clients.length}`);
  clients.forEach(client => {
    console.log(`  - ${client.id} (${client.userId}) connected at ${client.connectedAt.toLocaleTimeString()}`);
  });
  
  // Update subscription preferences for one client
  console.log('\nUpdating subscription preferences...');
  wsServer.updateClientSubscriptions('client-001', {
    agentEvents: true,
    systemEvents: false,
    errorEvents: true,
    progressEvents: true,
  });
  
  // Generate some agent events
  console.log('\nGenerating agent events for broadcasting...');
  await MockData.generateTestData();
  const testUser = await MockData.getTestUser();
  
  const state = StateManager.createInitialState(
    'ws-req-001',
    'market_research',
    'WebSocket streaming test with market research',
    'user-123'
  );
  
  // Execute research agent to generate events
  const research = new ResearchAgent();
  await research.execute(state);
  
  // Wait for events to propagate
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Simulate client disconnection
  console.log('\nSimulating client disconnection...');
  wsServer.simulateClientDisconnection('client-002');
  
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Show remaining clients
  const remainingClients = wsServer.getConnectedClients();
  console.log(`Remaining connected clients: ${remainingClients.length}`);
  
  console.log('WebSocket streaming integration example completed');
}

/**
 * Example 5: Event Filtering and Subscription Management
 */
export class AdvancedEventSubscriptionManager {
  private eventEmitter: AgentEventEmitter;
  private subscriptions: Map<string, SubscriptionConfig> = new Map();
  
  constructor() {
    this.eventEmitter = new AgentEventEmitter();
    this.setupEventFiltering();
  }
  
  private setupEventFiltering() {
    this.eventEmitter.on('agentEvent', (event) => {
      this.processEventForSubscriptions(event);
    });
  }
  
  public createSubscription(subscriptionId: string, config: SubscriptionConfig) {
    this.subscriptions.set(subscriptionId, {
      ...config,
      createdAt: new Date(),
      eventCount: 0,
      lastEventAt: undefined,
    });
    
    console.log(`📝 Subscription created: ${subscriptionId}`);
    console.log(`  User: ${config.userId || 'any'}`);
    console.log(`  Event Types: ${config.eventTypes?.length || 'all'}`);
    console.log(`  Agents: ${config.agentFilter?.length || 'all'}`);
    console.log(`  Min Priority: ${config.minPriority || 'low'}`);
  }
  
  public updateSubscription(subscriptionId: string, updates: Partial<SubscriptionConfig>) {
    const existing = this.subscriptions.get(subscriptionId);
    if (existing) {
      this.subscriptions.set(subscriptionId, {
        ...existing,
        ...updates,
        updatedAt: new Date(),
      });
      console.log(`✏️ Subscription updated: ${subscriptionId}`);
    }
  }
  
  public removeSubscription(subscriptionId: string) {
    if (this.subscriptions.delete(subscriptionId)) {
      console.log(`🗑️ Subscription removed: ${subscriptionId}`);
    }
  }
  
  private processEventForSubscriptions(event: any) {
    this.subscriptions.forEach((subscription, subscriptionId) => {
      if (this.matchesSubscription(event, subscription)) {
        this.deliverEventToSubscription(event, subscription, subscriptionId);
      }
    });
  }
  
  private matchesSubscription(event: any, subscription: SubscriptionConfig): boolean {
    // User filter
    if (subscription.userId && event.userId !== subscription.userId) {
      return false;
    }
    
    // Event type filter
    if (subscription.eventTypes && subscription.eventTypes.length > 0) {
      if (!subscription.eventTypes.includes(event.type)) {
        return false;
      }
    }
    
    // Agent filter
    if (subscription.agentFilter && subscription.agentFilter.length > 0) {
      if (!subscription.agentFilter.includes(event.agent)) {
        return false;
      }
    }
    
    // Priority filter
    if (subscription.minPriority) {
      const priorityLevels = { low: 0, normal: 1, high: 2, critical: 3 };
      const eventPriority = priorityLevels[event.priority as keyof typeof priorityLevels] || 0;
      const minPriority = priorityLevels[subscription.minPriority];
      
      if (eventPriority < minPriority) {
        return false;
      }
    }
    
    // Time-based filter
    if (subscription.timeFilter) {
      const eventAge = Date.now() - event.timestamp.getTime();
      if (eventAge > subscription.timeFilter.maxAge) {
        return false;
      }
    }
    
    // Custom filter function
    if (subscription.customFilter) {
      return subscription.customFilter(event);
    }
    
    return true;
  }
  
  private deliverEventToSubscription(event: any, subscription: SubscriptionConfig, subscriptionId: string) {
    // Update subscription stats
    subscription.eventCount = (subscription.eventCount || 0) + 1;
    subscription.lastEventAt = new Date();
    
    // Apply transformation if specified
    let transformedEvent = event;
    if (subscription.transformer) {
      transformedEvent = subscription.transformer(event);
    }
    
    // Deliver event
    if (subscription.callback) {
      subscription.callback(transformedEvent, subscriptionId);
    }
    
    // Emit subscription event
    console.log(`📨 Event delivered to subscription ${subscriptionId}: ${event.type} from ${event.agent}`);
  }
  
  public getSubscriptionStats(subscriptionId: string) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (subscription) {
      return {
        subscriptionId,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt,
        eventCount: subscription.eventCount,
        lastEventAt: subscription.lastEventAt,
        isActive: true,
      };
    }
    return null;
  }
  
  public getAllSubscriptions() {
    return Array.from(this.subscriptions.entries()).map(([id, subscription]) => ({
      id,
      ...this.getSubscriptionStats(id),
    }));
  }
}

export async function advancedEventSubscriptions() {
  console.log('\n=== Advanced Event Subscription Management ===');
  
  const subscriptionManager = new AdvancedEventSubscriptionManager();
  
  // Create various subscription configurations
  console.log('Creating subscription configurations...');
  
  // Subscription 1: All portfolio-related events for a specific user
  subscriptionManager.createSubscription('portfolio-user123', {
    userId: 'user-123',
    eventTypes: [
      AgentEventType.ANALYSIS_COMPLETE,
      AgentEventType.DATA_PROCESSED,
      AgentEventType.PROGRESS,
    ],
    agentFilter: ['AnalysisAgent', 'ResearchAgent'],
    minPriority: 'normal',
    callback: (event, subscriptionId) => {
      console.log(`🏦 Portfolio Event [${subscriptionId}]: ${event.type}`);
      if (event.data?.portfolioId) {
        console.log(`  Portfolio: ${event.data.portfolioId}`);
      }
    },
  });
  
  // Subscription 2: High priority events only
  subscriptionManager.createSubscription('critical-alerts', {
    minPriority: 'critical',
    eventTypes: [
      AgentEventType.FAILED,
      AgentEventType.ERROR,
      AgentEventType.ALERT_TRIGGERED,
    ],
    callback: (event, subscriptionId) => {
      console.log(`🚨 CRITICAL ALERT [${subscriptionId}]: ${event.type} - ${event.data?.message || 'No details'}`);
    },
  });
  
  // Subscription 3: Progress tracking with custom filter
  subscriptionManager.createSubscription('progress-tracker', {
    eventTypes: [AgentEventType.PROGRESS],
    customFilter: (event) => {
      // Only track progress events with percentage >= 50%
      return event.data?.percentage >= 50;
    },
    transformer: (event) => {
      // Transform event to include progress bar
      const percentage = event.data?.percentage || 0;
      const progressBar = '█'.repeat(Math.floor(percentage / 10)) + '░'.repeat(10 - Math.floor(percentage / 10));
      return {
        ...event,
        progressBar,
        isHighProgress: percentage >= 80,
      };
    },
    callback: (event, subscriptionId) => {
      console.log(`📊 Progress [${subscriptionId}]: [${event.progressBar}] ${event.data.percentage.toFixed(1)}% - ${event.data.message}`);
      if (event.isHighProgress) {
        console.log('  🎯 Near completion!');
      }
    },
  });
  
  // Subscription 4: Recent events only (time-based filter)
  subscriptionManager.createSubscription('recent-events', {
    timeFilter: {
      maxAge: 30000, // Only events from last 30 seconds
    },
    callback: (event, subscriptionId) => {
      const age = Date.now() - event.timestamp.getTime();
      console.log(`⏰ Recent Event [${subscriptionId}]: ${event.type} (${age}ms ago)`);
    },
  });
  
  // Generate test data and execute agents to create events
  console.log('\nGenerating events through agent execution...');
  
  await MockData.generateSampleData({
    userCount: 2,
    stockCount: 15,
    portfoliosPerUser: 2,
    transactionsPerPortfolio: 10,
    alertsPerUser: 3,
    historicalDays: 30,
    includeMarketAlerts: true,
  });
  
  const testUser = await MockData.getTestUser();
  const portfolios = await MockData.getTestUserPortfolios();
  
  let state = StateManager.createInitialState(
    'sub-req-001',
    'portfolio_analysis',
    'Test subscription filtering with portfolio analysis',
    'user-123' // Matches portfolio-user123 subscription
  );
  
  state = StateManager.setUserData(state, testUser, portfolios);
  
  // Execute multiple agents to generate diverse events
  const orchestrator = new OrchestratorAgent();
  state = await orchestrator.execute(state);
  
  const research = new ResearchAgent();
  state = await research.execute(state);
  
  const analysis = new AnalysisAgent();
  state = await analysis.execute(state);
  
  // Wait for events to process
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Show subscription statistics
  console.log('\nSubscription Statistics:');
  const allSubscriptions = subscriptionManager.getAllSubscriptions();
  allSubscriptions.forEach(sub => {
    const stats = subscriptionManager.getSubscriptionStats(sub.id);
    if (stats) {
      console.log(`  ${sub.id}:`);
      console.log(`    Events received: ${stats.eventCount}`);
      console.log(`    Last event: ${stats.lastEventAt?.toLocaleTimeString() || 'Never'}`);
      console.log(`    Created: ${stats.createdAt?.toLocaleTimeString()}`);
    }
  });
  
  // Update a subscription
  console.log('\nUpdating subscription...');
  subscriptionManager.updateSubscription('progress-tracker', {
    minPriority: 'high',
    customFilter: (event) => event.data?.percentage >= 75,
  });
  
  // Clean up subscriptions
  console.log('\nCleaning up subscriptions...');
  subscriptionManager.removeSubscription('recent-events');
  
  console.log('Advanced event subscription example completed');
}

/**
 * Main execution function for streaming integration examples
 */
export async function runStreamingIntegrationExamples() {
  console.log('📡 Multi-Agent Financial System - Streaming Integration Examples\n');
  
  try {
    await basicEventStreamingSetup();
    await advancedResponseStreaming();
    await realTimePortfolioMonitoring();
    await webSocketStreamingIntegration();
    await advancedEventSubscriptions();
    
    console.log('\n✅ All streaming integration examples completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Streaming integration examples failed:', error);
  } finally {
    // Cleanup
    MockData.clearAll();
  }
}

// Type definitions for streaming integration
interface WebSocketClient {
  id: string;
  userId?: string;
  connectedAt: Date;
  subscriptions: any;
  eventQueue: any[];
  isActive: boolean;
}

interface SubscriptionConfig {
  userId?: string;
  eventTypes?: string[];
  agentFilter?: string[];
  minPriority?: 'low' | 'normal' | 'high' | 'critical';
  timeFilter?: {
    maxAge: number; // milliseconds
  };
  customFilter?: (event: any) => boolean;
  transformer?: (event: any) => any;
  callback?: (event: any, subscriptionId: string) => void;
  
  // Statistics (managed internally)
  createdAt?: Date;
  updatedAt?: Date;
  eventCount?: number;
  lastEventAt?: Date;
}

interface StreamSession {
  sessionId: string;
  clientId: string;
  subscriptions: any;
  emit: (eventName: string, data: any) => void;
  on: (eventName: string, callback: (data: any) => void) => void;
  getStatistics: () => {
    totalEvents: number;
    duration: number;
    eventsPerSecond: number;
    averageLatency: number;
  };
}

// Run examples if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runStreamingIntegrationExamples().catch(console.error);
}