import { z } from 'zod';
import { AgentEvent, AgentEventType } from '../agents/base/AgentTypes.js';

// Extended streaming event types beyond the base agent events
export enum StreamingEventType {
  // Workflow events
  WORKFLOW_STARTED = 'workflow.started',
  WORKFLOW_COMPLETED = 'workflow.completed',
  WORKFLOW_FAILED = 'workflow.failed',
  WORKFLOW_PROGRESS = 'workflow.progress',
  
  // Connection events
  CLIENT_CONNECTED = 'client.connected',
  CLIENT_DISCONNECTED = 'client.disconnected',
  CLIENT_RECONNECTED = 'client.reconnected',
  
  // Stream events
  STREAM_STARTED = 'stream.started',
  STREAM_PAUSED = 'stream.paused',
  STREAM_RESUMED = 'stream.resumed',
  STREAM_ENDED = 'stream.ended',
  
  // System events
  SYSTEM_STATUS = 'system.status',
  SYSTEM_ERROR = 'system.error',
  SYSTEM_MAINTENANCE = 'system.maintenance',
}

// Client connection information
export interface ClientConnection {
  id: string;
  userId?: string;
  sessionId?: string;
  connectedAt: Date;
  userAgent?: string;
  ipAddress?: string;
  lastActivity: Date;
}

// Streaming event payload structure
export const StreamingEventSchema = z.object({
  id: z.string(),
  type: z.union([
    z.nativeEnum(AgentEventType),
    z.nativeEnum(StreamingEventType)
  ]),
  agentName: z.string(),
  message: z.string(),
  data: z.any().optional(),
  metadata: z.record(z.any()).optional(),
  timestamp: z.date(),
  requestId: z.string().optional(),
  userId: z.string().optional(),
  sessionId: z.string().optional(),
  priority: z.enum(['low', 'normal', 'high', 'critical']).default('normal'),
});

export type StreamingEvent = z.infer<typeof StreamingEventSchema>;

// Progress tracking for multi-step workflows
export interface WorkflowProgress {
  workflowId: string;
  currentStep: number;
  totalSteps: number;
  stepName: string;
  stepDescription: string;
  percentage: number;
  estimatedTimeRemaining?: number;
  completedSteps: string[];
  activeSteps: string[];
  pendingSteps: string[];
}

// Event queue item for reliable delivery
export interface QueuedEvent {
  id: string;
  event: StreamingEvent;
  attempts: number;
  maxAttempts: number;
  nextRetryAt: Date;
  createdAt: Date;
  clientId: string;
  delivered: boolean;
  acknowledged: boolean;
}

// Client subscription preferences
export interface SubscriptionPreferences {
  agentEvents: boolean;
  workflowEvents: boolean;
  systemEvents: boolean;
  errorEvents: boolean;
  progressEvents: boolean;
  eventTypes: (AgentEventType | StreamingEventType)[];
  agentFilter: string[];  // Only events from specific agents
  minPriority: 'low' | 'normal' | 'high' | 'critical';
}

// Event acknowledgment response
export interface EventAcknowledgment {
  eventId: string;
  clientId: string;
  receivedAt: Date;
  processed: boolean;
  error?: string;
}

// Streaming session state
export interface StreamingSession {
  sessionId: string;
  clientId: string;
  userId?: string;
  startedAt: Date;
  lastActivity: Date;
  subscriptions: SubscriptionPreferences;
  eventQueue: QueuedEvent[];
  isActive: boolean;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  reconnectTimeout: number;
}

// Event batching for efficient transmission
export interface EventBatch {
  batchId: string;
  events: StreamingEvent[];
  timestamp: Date;
  clientId: string;
  compressed: boolean;
  checksum?: string;
}

// Streaming statistics for monitoring
export interface StreamingStats {
  totalEvents: number;
  eventsPerSecond: number;
  activeConnections: number;
  totalConnections: number;
  queueSize: number;
  averageLatency: number;
  errorRate: number;
  reconnectRate: number;
  lastUpdated: Date;
}

// Socket.io event names for type safety
export const SOCKET_EVENTS = {
  // Client to server
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  SUBSCRIBE: 'subscribe',
  UNSUBSCRIBE: 'unsubscribe',
  ACK_EVENT: 'ack_event',
  REQUEST_REPLAY: 'request_replay',
  UPDATE_PREFERENCES: 'update_preferences',
  
  // Server to client
  STREAMING_EVENT: 'streaming_event',
  EVENT_BATCH: 'event_batch',
  CONNECTION_STATUS: 'connection_status',
  SUBSCRIPTION_UPDATED: 'subscription_updated',
  ERROR: 'error',
  RECONNECT_REQUIRED: 'reconnect_required',
  
  // Internal events
  CLIENT_CONNECTED: 'client_connected',
  CLIENT_DISCONNECTED: 'client_disconnected',
  EVENT_QUEUED: 'event_queued',
  EVENT_DELIVERED: 'event_delivered',
  EVENT_FAILED: 'event_failed',
} as const;

// Type-safe socket event payload interfaces
export interface SubscribePayload {
  preferences: Partial<SubscriptionPreferences>;
  requestReplay?: boolean;
  replayFromTimestamp?: Date;
}

export interface UnsubscribePayload {
  eventTypes?: (AgentEventType | StreamingEventType)[];
  agentFilter?: string[];
}

export interface ReplayRequestPayload {
  fromTimestamp: Date;
  toTimestamp?: Date;
  eventTypes?: (AgentEventType | StreamingEventType)[];
  agentFilter?: string[];
  maxEvents?: number;
}

// Connection status information sent to clients
export interface ConnectionStatus {
  connected: boolean;
  sessionId: string;
  connectedAt: Date;
  serverTime: Date;
  queuedEvents: number;
  subscriptions: SubscriptionPreferences;
  reconnectAttempts: number;
}

// Error information for streaming events
export interface StreamingError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: Date;
  retryable: boolean;
  retryAfter?: number;
}

// Utility functions for event creation
export const createStreamingEvent = (
  type: AgentEventType | StreamingEventType,
  agentName: string,
  message: string,
  options?: {
    data?: any;
    metadata?: Record<string, any>;
    requestId?: string;
    userId?: string;
    sessionId?: string;
    priority?: StreamingEvent['priority'];
  }
): StreamingEvent => {
  return StreamingEventSchema.parse({
    id: generateEventId(),
    type,
    agentName,
    message,
    data: options?.data,
    metadata: options?.metadata,
    timestamp: new Date(),
    requestId: options?.requestId,
    userId: options?.userId,
    sessionId: options?.sessionId,
    priority: options?.priority || 'normal',
  });
};

// Generate unique event ID
function generateEventId(): string {
  return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Type guards for event types
export const isAgentEvent = (type: string): type is AgentEventType => {
  return Object.values(AgentEventType).includes(type as AgentEventType);
};

export const isStreamingEvent = (type: string): type is StreamingEventType => {
  return Object.values(StreamingEventType).includes(type as StreamingEventType);
};

export const isWorkflowEvent = (event: StreamingEvent): boolean => {
  return event.type.startsWith('workflow.') || event.type.startsWith('agent.');
};

export const isSystemEvent = (event: StreamingEvent): boolean => {
  return event.type.startsWith('system.') || event.type.startsWith('client.');
};

// Default subscription preferences
export const DEFAULT_SUBSCRIPTION_PREFERENCES: SubscriptionPreferences = {
  agentEvents: true,
  workflowEvents: true,
  systemEvents: false,
  errorEvents: true,
  progressEvents: true,
  eventTypes: [],  // Empty means all types
  agentFilter: [], // Empty means all agents
  minPriority: 'low',
};

// Event priority levels for sorting and filtering
export const EVENT_PRIORITY_LEVELS = {
  low: 0,
  normal: 1,
  high: 2,
  critical: 3,
} as const;

export const compareEventPriority = (a: StreamingEvent, b: StreamingEvent): number => {
  return EVENT_PRIORITY_LEVELS[b.priority] - EVENT_PRIORITY_LEVELS[a.priority];
};

// Rate limiting configuration
export interface RateLimitConfig {
  maxEventsPerSecond: number;
  maxEventsPerMinute: number;
  burstAllowance: number;
  windowSize: number; // in milliseconds
}

export const DEFAULT_RATE_LIMIT_CONFIG: RateLimitConfig = {
  maxEventsPerSecond: 10,
  maxEventsPerMinute: 300,
  burstAllowance: 20,
  windowSize: 1000, // 1 second
};