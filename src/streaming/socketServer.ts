import { Server as SocketIOServer, Socket } from 'socket.io';
import { createServer, Server as HTTPServer } from 'http';
import { 
  StreamingEvent, 
  StreamingEventType,
  ClientConnection,
  StreamingSession,
  SubscriptionPreferences,
  DEFAULT_SUBSCRIPTION_PREFERENCES,
  QueuedEvent,
  EventBatch,
  SOCKET_EVENTS,
  SubscribePayload,
  UnsubscribePayload,
  ReplayRequestPayload,
  ConnectionStatus,
  StreamingError,
  RateLimitConfig,
  DEFAULT_RATE_LIMIT_CONFIG
} from './eventTypes.js';
import { agentEventEmitter } from '../events/agentEventEmitter.js';
import { eventHandlerRegistry, EventHandlerContext } from '../events/eventHandlers.js';

// Socket server configuration
export interface SocketServerConfig {
  port: number;
  host: string;
  corsOrigins: string[];
  maxConnections: number;
  heartbeatInterval: number;
  heartbeatTimeout: number;
  eventQueueSize: number;
  batchSize: number;
  batchTimeout: number;
  rateLimiting: RateLimitConfig;
  enableCompression: boolean;
  enableEventReplay: boolean;
  replayBufferSize: number;
}

export const DEFAULT_SOCKET_SERVER_CONFIG: SocketServerConfig = {
  port: 3001,
  host: '0.0.0.0',
  corsOrigins: ['*'],
  maxConnections: 1000,
  heartbeatInterval: 25000,
  heartbeatTimeout: 60000,
  eventQueueSize: 1000,
  batchSize: 10,
  batchTimeout: 100,
  rateLimiting: DEFAULT_RATE_LIMIT_CONFIG,
  enableCompression: true,
  enableEventReplay: true,
  replayBufferSize: 500,
};

// Rate limiting tracker
interface RateLimitTracker {
  windowStart: number;
  eventCount: number;
  burstCount: number;
}

// Streaming Socket.io server implementation
export class StreamingSocketServer {
  private httpServer: HTTPServer;
  private io: SocketIOServer;
  private config: SocketServerConfig;
  
  // Connection management
  private connections = new Map<string, ClientConnection>();
  private sessions = new Map<string, StreamingSession>();
  private eventQueues = new Map<string, QueuedEvent[]>();
  private rateLimitTrackers = new Map<string, RateLimitTracker>();
  
  // Event replay buffer
  private eventReplayBuffer: StreamingEvent[] = [];
  
  // Server statistics
  private stats = {
    totalConnections: 0,
    activeConnections: 0,
    totalEvents: 0,
    eventsPerSecond: 0,
    queuedEvents: 0,
    lastStatsUpdate: Date.now(),
  };

  private isRunning = false;
  private statsInterval?: NodeJS.Timeout;
  private cleanupInterval?: NodeJS.Timeout;

  constructor(config: Partial<SocketServerConfig> = {}) {
    this.config = { ...DEFAULT_SOCKET_SERVER_CONFIG, ...config };
    this.httpServer = createServer();
    this.io = new SocketIOServer(this.httpServer, {
      cors: {
        origin: this.config.corsOrigins,
        methods: ['GET', 'POST'],
      },
      pingInterval: this.config.heartbeatInterval,
      pingTimeout: this.config.heartbeatTimeout,
      maxHttpBufferSize: 1e6, // 1MB
      // Note: compression option might not be available in current Socket.io version
    } as any);

    this.setupSocketHandlers();
    this.setupEventListeners();
  }

  // Start the socket server
  public async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.httpServer.listen(this.config.port, this.config.host, () => {
        this.isRunning = true;
        console.log(`Streaming server listening on ${this.config.host}:${this.config.port}`);
        
        this.startPeriodicTasks();
        resolve();
      });

      this.httpServer.on('error', (error) => {
        console.error('Failed to start streaming server:', error);
        reject(error);
      });
    });
  }

  // Stop the socket server
  public async stop(): Promise<void> {
    return new Promise((resolve) => {
      this.isRunning = false;
      
      // Stop periodic tasks
      if (this.statsInterval) clearInterval(this.statsInterval);
      if (this.cleanupInterval) clearInterval(this.cleanupInterval);
      
      // Close all connections
      this.io.close(() => {
        this.httpServer.close(() => {
          console.log('Streaming server stopped');
          resolve();
        });
      });
    });
  }

  // Setup socket event handlers
  private setupSocketHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      this.handleConnection(socket);
    });
  }

  // Setup event listeners for agent events
  private setupEventListeners(): void {
    agentEventEmitter.on('agent_event', (event: StreamingEvent) => {
      this.broadcastEvent(event);
      
      // Add to replay buffer if enabled
      if (this.config.enableEventReplay) {
        this.addToReplayBuffer(event);
      }
    });
  }

  // Handle new socket connection
  private handleConnection(socket: Socket): void {
    const clientId = socket.id;
    const remoteAddress = socket.handshake.address;
    const userAgent = socket.handshake.headers['user-agent'];

    console.log(`Client connected: ${clientId} from ${remoteAddress}`);

    // Create connection record
    const connection: ClientConnection = {
      id: clientId,
      connectedAt: new Date(),
      userAgent: userAgent || undefined,
      ipAddress: remoteAddress,
      lastActivity: new Date(),
    };

    this.connections.set(clientId, connection);
    this.stats.activeConnections++;
    this.stats.totalConnections++;

    // Create session
    const session: StreamingSession = {
      sessionId: this.generateSessionId(),
      clientId,
      startedAt: new Date(),
      lastActivity: new Date(),
      subscriptions: { ...DEFAULT_SUBSCRIPTION_PREFERENCES },
      eventQueue: [],
      isActive: true,
      reconnectAttempts: 0,
      maxReconnectAttempts: 5,
      reconnectTimeout: 5000,
    };

    this.sessions.set(clientId, session);
    this.eventQueues.set(clientId, []);

    // Send connection status
    this.sendConnectionStatus(socket, session);

    // Setup socket event handlers for this connection
    this.setupClientEventHandlers(socket, session);

    // Emit connection event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.CLIENT_CONNECTED,
      `Client connected: ${clientId}`,
      { clientId, remoteAddress, userAgent }
    );
  }

  // Setup event handlers for individual client
  private setupClientEventHandlers(socket: Socket, session: StreamingSession): void {
    const { clientId } = session;

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      this.handleDisconnection(clientId, reason);
    });

    // Handle subscription updates
    socket.on(SOCKET_EVENTS.SUBSCRIBE, (payload: SubscribePayload) => {
      this.handleSubscription(clientId, payload);
    });

    socket.on(SOCKET_EVENTS.UNSUBSCRIBE, (payload: UnsubscribePayload) => {
      this.handleUnsubscription(clientId, payload);
    });

    // Handle event acknowledgments
    socket.on(SOCKET_EVENTS.ACK_EVENT, (eventId: string) => {
      this.handleEventAcknowledgment(clientId, eventId);
    });

    // Handle replay requests
    socket.on(SOCKET_EVENTS.REQUEST_REPLAY, (payload: ReplayRequestPayload) => {
      this.handleReplayRequest(clientId, payload);
    });

    // Handle preference updates
    socket.on(SOCKET_EVENTS.UPDATE_PREFERENCES, (preferences: Partial<SubscriptionPreferences>) => {
      this.handlePreferenceUpdate(clientId, preferences);
    });

    // Update activity timestamp on any message
    socket.onAny(() => {
      this.updateLastActivity(clientId);
    });
  }

  // Handle client disconnection
  private handleDisconnection(clientId: string, reason: string): void {
    console.log(`Client disconnected: ${clientId}, reason: ${reason}`);

    const session = this.sessions.get(clientId);
    if (session) {
      session.isActive = false;
    }

    this.connections.delete(clientId);
    this.stats.activeConnections = Math.max(0, this.stats.activeConnections - 1);

    // Clean up after delay to allow for reconnection
    setTimeout(() => {
      this.sessions.delete(clientId);
      this.eventQueues.delete(clientId);
      this.rateLimitTrackers.delete(clientId);
    }, 300000); // 5 minutes

    // Emit disconnection event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.CLIENT_DISCONNECTED,
      `Client disconnected: ${clientId}`,
      { clientId, reason }
    );
  }

  // Handle subscription requests
  private handleSubscription(clientId: string, payload: SubscribePayload): void {
    const session = this.sessions.get(clientId);
    if (!session) return;

    // Update subscription preferences
    session.subscriptions = {
      ...session.subscriptions,
      ...payload.preferences,
    };

    this.updateLastActivity(clientId);

    // Send confirmation
    const socket = this.io.sockets.sockets.get(clientId);
    if (socket) {
      socket.emit(SOCKET_EVENTS.SUBSCRIPTION_UPDATED, session.subscriptions);
    }

    // Handle replay request if requested
    if (payload.requestReplay) {
      this.handleReplayRequest(clientId, {
        fromTimestamp: payload.replayFromTimestamp || new Date(Date.now() - 3600000), // 1 hour ago
      });
    }
  }

  // Handle unsubscription requests
  private handleUnsubscription(clientId: string, payload: UnsubscribePayload): void {
    const session = this.sessions.get(clientId);
    if (!session) return;

    // Remove specific event types or agents from subscription
    if (payload.eventTypes) {
      session.subscriptions.eventTypes = session.subscriptions.eventTypes.filter(
        type => !payload.eventTypes!.includes(type)
      );
    }

    if (payload.agentFilter) {
      session.subscriptions.agentFilter = session.subscriptions.agentFilter.filter(
        agent => !payload.agentFilter!.includes(agent)
      );
    }

    this.updateLastActivity(clientId);

    // Send confirmation
    const socket = this.io.sockets.sockets.get(clientId);
    if (socket) {
      socket.emit(SOCKET_EVENTS.SUBSCRIPTION_UPDATED, session.subscriptions);
    }
  }

  // Handle event acknowledgments
  private handleEventAcknowledgment(clientId: string, eventId: string): void {
    const eventQueue = this.eventQueues.get(clientId);
    if (!eventQueue) return;

    // Mark event as acknowledged
    const queuedEvent = eventQueue.find(e => e.id === eventId);
    if (queuedEvent) {
      queuedEvent.acknowledged = true;
      queuedEvent.delivered = true;
    }

    this.updateLastActivity(clientId);
  }

  // Handle replay requests
  private handleReplayRequest(clientId: string, payload: ReplayRequestPayload): void {
    const { fromTimestamp, toTimestamp, eventTypes, agentFilter, maxEvents = 100 } = payload;
    
    let events = this.eventReplayBuffer.filter(event => {
      if (event.timestamp < fromTimestamp) return false;
      if (toTimestamp && event.timestamp > toTimestamp) return false;
      if (eventTypes && !eventTypes.includes(event.type as any)) return false;
      if (agentFilter && !agentFilter.includes(event.agentName)) return false;
      return true;
    });

    // Limit number of events
    events = events.slice(-maxEvents);

    // Send events to client
    const socket = this.io.sockets.sockets.get(clientId);
    if (socket && events.length > 0) {
      events.forEach(event => {
        socket.emit(SOCKET_EVENTS.STREAMING_EVENT, event);
      });
    }

    this.updateLastActivity(clientId);
  }

  // Handle preference updates
  private handlePreferenceUpdate(clientId: string, preferences: Partial<SubscriptionPreferences>): void {
    const session = this.sessions.get(clientId);
    if (!session) return;

    session.subscriptions = {
      ...session.subscriptions,
      ...preferences,
    };

    this.updateLastActivity(clientId);

    // Send confirmation
    const socket = this.io.sockets.sockets.get(clientId);
    if (socket) {
      socket.emit(SOCKET_EVENTS.SUBSCRIPTION_UPDATED, session.subscriptions);
    }
  }

  // Broadcast event to all connected clients
  private broadcastEvent(event: StreamingEvent): void {
    this.stats.totalEvents++;

    this.sessions.forEach((session, clientId) => {
      if (!session.isActive) return;

      // Check if client should receive this event
      if (this.shouldSendEventToClient(event, session)) {
        this.sendEventToClient(clientId, event);
      }
    });
  }

  // Check if event should be sent to specific client
  private shouldSendEventToClient(event: StreamingEvent, session: StreamingSession): boolean {
    const { subscriptions } = session;

    // Check event type filters
    if (subscriptions.eventTypes.length > 0) {
      if (!subscriptions.eventTypes.includes(event.type as any)) {
        return false;
      }
    }

    // Check agent filters
    if (subscriptions.agentFilter.length > 0) {
      if (!subscriptions.agentFilter.includes(event.agentName)) {
        return false;
      }
    }

    // Check category filters
    if (event.type.startsWith('agent.') && !subscriptions.agentEvents) return false;
    if (event.type.startsWith('workflow.') && !subscriptions.workflowEvents) return false;
    if (event.type.startsWith('system.') && !subscriptions.systemEvents) return false;

    // Check error events
    if ((event.type.includes('error') || event.type.includes('failed')) && !subscriptions.errorEvents) {
      return false;
    }

    // Check progress events
    if ((event.type.includes('progress') || event.type.includes('status')) && !subscriptions.progressEvents) {
      return false;
    }

    return true;
  }

  // Send event to specific client
  private sendEventToClient(clientId: string, event: StreamingEvent): void {
    const socket = this.io.sockets.sockets.get(clientId);
    if (!socket) return;

    // Check rate limiting
    if (!this.checkRateLimit(clientId)) {
      this.queueEventForClient(clientId, event);
      return;
    }

    // Send event immediately
    socket.emit(SOCKET_EVENTS.STREAMING_EVENT, event);
    
    // Process with event handlers
    const context: EventHandlerContext = {
      clientId,
      userId: event.userId || undefined,
      sessionId: event.sessionId || undefined,
      subscriptions: this.sessions.get(clientId)?.subscriptions,
    };

    eventHandlerRegistry.processEvent(event, context).catch(error => {
      console.error('Error processing event for client:', error);
    });
  }

  // Queue event for later delivery
  private queueEventForClient(clientId: string, event: StreamingEvent): void {
    const eventQueue = this.eventQueues.get(clientId);
    if (!eventQueue) return;

    const queuedEvent: QueuedEvent = {
      id: event.id,
      event,
      attempts: 0,
      maxAttempts: 3,
      nextRetryAt: new Date(Date.now() + 1000), // 1 second delay
      createdAt: new Date(),
      clientId,
      delivered: false,
      acknowledged: false,
    };

    eventQueue.push(queuedEvent);

    // Trim queue if too large
    if (eventQueue.length > this.config.eventQueueSize) {
      eventQueue.shift(); // Remove oldest
    }

    this.stats.queuedEvents++;
  }

  // Check rate limiting for client
  private checkRateLimit(clientId: string): boolean {
    const now = Date.now();
    const tracker = this.rateLimitTrackers.get(clientId) || {
      windowStart: now,
      eventCount: 0,
      burstCount: 0,
    };

    // Reset window if expired
    if (now - tracker.windowStart >= this.config.rateLimiting.windowSize) {
      tracker.windowStart = now;
      tracker.eventCount = 0;
      tracker.burstCount = Math.max(0, tracker.burstCount - this.config.rateLimiting.maxEventsPerSecond);
    }

    // Check limits
    const withinPerSecondLimit = tracker.eventCount < this.config.rateLimiting.maxEventsPerSecond;
    const withinBurstLimit = tracker.burstCount < this.config.rateLimiting.burstAllowance;

    if (withinPerSecondLimit || withinBurstLimit) {
      tracker.eventCount++;
      if (!withinPerSecondLimit) tracker.burstCount++;
      this.rateLimitTrackers.set(clientId, tracker);
      return true;
    }

    return false;
  }

  // Send connection status to client
  private sendConnectionStatus(socket: Socket, session: StreamingSession): void {
    const status: ConnectionStatus = {
      connected: true,
      sessionId: session.sessionId,
      connectedAt: session.startedAt,
      serverTime: new Date(),
      queuedEvents: this.eventQueues.get(session.clientId)?.length || 0,
      subscriptions: session.subscriptions,
      reconnectAttempts: session.reconnectAttempts,
    };

    socket.emit(SOCKET_EVENTS.CONNECTION_STATUS, status);
  }

  // Add event to replay buffer
  private addToReplayBuffer(event: StreamingEvent): void {
    this.eventReplayBuffer.push(event);

    // Trim buffer if too large
    if (this.eventReplayBuffer.length > this.config.replayBufferSize) {
      this.eventReplayBuffer.shift();
    }
  }

  // Update last activity timestamp
  private updateLastActivity(clientId: string): void {
    const connection = this.connections.get(clientId);
    const session = this.sessions.get(clientId);
    const now = new Date();

    if (connection) connection.lastActivity = now;
    if (session) session.lastActivity = now;
  }

  // Generate unique session ID
  private generateSessionId(): string {
    return `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Start periodic tasks
  private startPeriodicTasks(): void {
    // Update statistics
    this.statsInterval = setInterval(() => {
      this.updateStatistics();
    }, 10000); // Every 10 seconds

    // Cleanup inactive connections
    this.cleanupInterval = setInterval(() => {
      this.cleanupInactiveConnections();
      this.processEventQueues();
    }, 30000); // Every 30 seconds
  }

  // Update server statistics
  private updateStatistics(): void {
    const now = Date.now();
    const elapsed = now - this.stats.lastStatsUpdate;
    
    if (elapsed > 0) {
      this.stats.eventsPerSecond = this.stats.totalEvents / (elapsed / 1000);
    }
    
    this.stats.lastStatsUpdate = now;
    this.stats.queuedEvents = Array.from(this.eventQueues.values())
      .reduce((total, queue) => total + queue.length, 0);

    // Emit statistics event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.SYSTEM_STATUS,
      'Server statistics updated',
      this.stats
    );
  }

  // Cleanup inactive connections
  private cleanupInactiveConnections(): void {
    const now = Date.now();
    const timeout = 300000; // 5 minutes

    this.connections.forEach((connection, clientId) => {
      if (now - connection.lastActivity.getTime() > timeout) {
        const socket = this.io.sockets.sockets.get(clientId);
        if (socket) {
          socket.disconnect();
        }
      }
    });
  }

  // Process queued events for delivery
  private processEventQueues(): void {
    const now = new Date();

    this.eventQueues.forEach((queue, clientId) => {
      const socket = this.io.sockets.sockets.get(clientId);
      if (!socket) return;

      const pendingEvents = queue.filter(e => !e.delivered && e.nextRetryAt <= now);
      
      pendingEvents.forEach(queuedEvent => {
        if (queuedEvent.attempts < queuedEvent.maxAttempts) {
          if (this.checkRateLimit(clientId)) {
            socket.emit(SOCKET_EVENTS.STREAMING_EVENT, queuedEvent.event);
            queuedEvent.delivered = true;
            queuedEvent.attempts++;
            this.stats.queuedEvents--;
          } else {
            // Retry later
            queuedEvent.nextRetryAt = new Date(now.getTime() + 5000); // 5 seconds
          }
        } else {
          // Remove failed event
          const index = queue.indexOf(queuedEvent);
          if (index !== -1) queue.splice(index, 1);
          this.stats.queuedEvents--;
        }
      });
    });
  }

  // Public API methods
  public getConnectedClients(): ClientConnection[] {
    return Array.from(this.connections.values());
  }

  public getActiveSessions(): StreamingSession[] {
    return Array.from(this.sessions.values()).filter(s => s.isActive);
  }

  public getServerStats() {
    return { ...this.stats };
  }

  public getConfig(): SocketServerConfig {
    return { ...this.config };
  }

  public isServerRunning(): boolean {
    return this.isRunning;
  }

  // Emit custom event to all clients
  public emitToAll(eventType: string, data: any): void {
    this.io.emit(eventType, data);
  }

  // Emit custom event to specific client
  public emitToClient(clientId: string, eventType: string, data: any): void {
    const socket = this.io.sockets.sockets.get(clientId);
    if (socket) {
      socket.emit(eventType, data);
    }
  }
}

// Default server instance
let defaultServer: StreamingSocketServer | null = null;

export const createStreamingServer = (config?: Partial<SocketServerConfig>): StreamingSocketServer => {
  return new StreamingSocketServer(config);
};

export const getDefaultStreamingServer = (): StreamingSocketServer => {
  if (!defaultServer) {
    defaultServer = new StreamingSocketServer();
  }
  return defaultServer;
};

export const startDefaultStreamingServer = async (config?: Partial<SocketServerConfig>): Promise<StreamingSocketServer> => {
  const server = getDefaultStreamingServer();
  if (config) {
    server['config'] = { ...server['config'], ...config };
  }
  await server.start();
  return server;
};

export const stopDefaultStreamingServer = async (): Promise<void> => {
  if (defaultServer) {
    await defaultServer.stop();
    defaultServer = null;
  }
};