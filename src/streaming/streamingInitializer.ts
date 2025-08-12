import { initializeEventHandling } from '../events/eventHandlers.js';
import { agentEventEmitter } from '../events/agentEventEmitter.js';
import { StreamingSocketServer, DEFAULT_SOCKET_SERVER_CONFIG, SocketServerConfig } from './socketServer.js';
import { ResponseStreamer, DEFAULT_RESPONSE_STREAMER_CONFIG, ResponseStreamerConfig } from './responseStreamer.js';
import { StreamingEventType } from './eventTypes.js';

// Streaming system configuration
export interface StreamingSystemConfig {
  socketServer?: Partial<SocketServerConfig>;
  responseStreamer?: Partial<ResponseStreamerConfig>;
  enableSocketServer?: boolean;
  enableResponseStreamer?: boolean;
  enableEventHandling?: boolean;
  autoStart?: boolean;
}

export const DEFAULT_STREAMING_SYSTEM_CONFIG: StreamingSystemConfig = {
  socketServer: DEFAULT_SOCKET_SERVER_CONFIG,
  responseStreamer: DEFAULT_RESPONSE_STREAMER_CONFIG,
  enableSocketServer: true,
  enableResponseStreamer: true,
  enableEventHandling: true,
  autoStart: false,
};

// Streaming system state
interface StreamingSystemState {
  isInitialized: boolean;
  isStarted: boolean;
  socketServer?: StreamingSocketServer;
  responseStreamer?: ResponseStreamer;
  config: StreamingSystemConfig;
}

// Global streaming system state
let streamingSystem: StreamingSystemState = {
  isInitialized: false,
  isStarted: false,
  config: DEFAULT_STREAMING_SYSTEM_CONFIG,
};

// Initialize the streaming system
export async function initializeStreaming(config: StreamingSystemConfig = {}): Promise<StreamingSystemState> {
  if (streamingSystem.isInitialized) {
    console.warn('Streaming system already initialized');
    return streamingSystem;
  }

  console.log('🚀 Initializing streaming system...');

  // Merge config with defaults
  streamingSystem.config = { ...DEFAULT_STREAMING_SYSTEM_CONFIG, ...config };

  try {
    // Initialize event handling
    if (streamingSystem.config.enableEventHandling) {
      console.log('📡 Initializing event handling system...');
      initializeEventHandling();
    }

    // Initialize socket server
    if (streamingSystem.config.enableSocketServer) {
      console.log('🔌 Initializing Socket.io server...');
      streamingSystem.socketServer = new StreamingSocketServer(streamingSystem.config.socketServer);
    }

    // Initialize response streamer
    if (streamingSystem.config.enableResponseStreamer) {
      console.log('📊 Initializing response streamer...');
      streamingSystem.responseStreamer = new ResponseStreamer(streamingSystem.config.responseStreamer);
    }

    streamingSystem.isInitialized = true;

    // Emit system initialization event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.SYSTEM_STATUS,
      'Streaming system initialized',
      {
        config: streamingSystem.config,
        timestamp: new Date(),
        components: {
          eventHandling: streamingSystem.config.enableEventHandling,
          socketServer: !!streamingSystem.socketServer,
          responseStreamer: !!streamingSystem.responseStreamer,
        }
      }
    );

    // Auto-start if configured
    if (streamingSystem.config.autoStart) {
      await startStreaming();
    }

    console.log('✅ Streaming system initialized successfully');
    return streamingSystem;

  } catch (error) {
    console.error('❌ Failed to initialize streaming system:', error);
    
    // Emit system error event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.SYSTEM_ERROR,
      'Failed to initialize streaming system',
      { error: error instanceof Error ? error.message : String(error) },
      'critical'
    );

    throw error;
  }
}

// Start the streaming system
export async function startStreaming(): Promise<void> {
  if (!streamingSystem.isInitialized) {
    throw new Error('Streaming system not initialized. Call initializeStreaming() first.');
  }

  if (streamingSystem.isStarted) {
    console.warn('Streaming system already started');
    return;
  }

  console.log('▶️  Starting streaming system...');

  try {
    // Start socket server
    if (streamingSystem.socketServer) {
      console.log('🔌 Starting Socket.io server...');
      await streamingSystem.socketServer.start();
    }

    // Start response streamer
    if (streamingSystem.responseStreamer) {
      console.log('📊 Starting response streamer...');
      streamingSystem.responseStreamer.start();
    }

    streamingSystem.isStarted = true;

    // Emit system start event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.STREAM_STARTED,
      'Streaming system started',
      {
        timestamp: new Date(),
        socketServerRunning: streamingSystem.socketServer?.isServerRunning() || false,
        responseStreamerActive: streamingSystem.responseStreamer?.isStreaming() || false,
      }
    );

    console.log('✅ Streaming system started successfully');

  } catch (error) {
    console.error('❌ Failed to start streaming system:', error);
    
    // Emit system error event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.SYSTEM_ERROR,
      'Failed to start streaming system',
      { error: error instanceof Error ? error.message : String(error) },
      'critical'
    );

    throw error;
  }
}

// Stop the streaming system
export async function stopStreaming(): Promise<void> {
  if (!streamingSystem.isStarted) {
    console.warn('Streaming system not started');
    return;
  }

  console.log('⏹️  Stopping streaming system...');

  try {
    // Stop response streamer
    if (streamingSystem.responseStreamer) {
      console.log('📊 Stopping response streamer...');
      streamingSystem.responseStreamer.stop();
    }

    // Stop socket server
    if (streamingSystem.socketServer) {
      console.log('🔌 Stopping Socket.io server...');
      await streamingSystem.socketServer.stop();
    }

    streamingSystem.isStarted = false;

    // Emit system stop event
    agentEventEmitter.emitSystemEvent(
      StreamingEventType.STREAM_ENDED,
      'Streaming system stopped',
      { timestamp: new Date() }
    );

    console.log('✅ Streaming system stopped successfully');

  } catch (error) {
    console.error('❌ Failed to stop streaming system:', error);
    throw error;
  }
}

// Restart the streaming system
export async function restartStreaming(): Promise<void> {
  console.log('🔄 Restarting streaming system...');
  
  if (streamingSystem.isStarted) {
    await stopStreaming();
  }
  
  await startStreaming();
}

// Get streaming system status
export function getStreamingSystemStatus(): {
  isInitialized: boolean;
  isStarted: boolean;
  config: StreamingSystemConfig;
  socketServer?: {
    running: boolean;
    activeConnections: number;
    totalConnections: number;
    port: number;
  };
  responseStreamer?: {
    active: boolean;
    totalEvents: number;
    activeWorkflows: number;
  };
} {
  const status = {
    isInitialized: streamingSystem.isInitialized,
    isStarted: streamingSystem.isStarted,
    config: streamingSystem.config,
  } as any;

  if (streamingSystem.socketServer) {
    const serverStats = streamingSystem.socketServer.getServerStats();
    status.socketServer = {
      running: streamingSystem.socketServer.isServerRunning(),
      activeConnections: serverStats.activeConnections,
      totalConnections: serverStats.totalConnections,
      port: streamingSystem.socketServer.getConfig().port,
    };
  }

  if (streamingSystem.responseStreamer) {
    const streamerStats = streamingSystem.responseStreamer.getStatistics();
    status.responseStreamer = {
      active: streamerStats.isActive,
      totalEvents: streamerStats.totalEvents,
      activeWorkflows: streamerStats.activeWorkflows,
    };
  }

  return status;
}

// Get streaming system components
export function getStreamingComponents(): {
  socketServer?: StreamingSocketServer;
  responseStreamer?: ResponseStreamer;
  agentEventEmitter: typeof agentEventEmitter;
} {
  return {
    socketServer: streamingSystem.socketServer || undefined,
    responseStreamer: streamingSystem.responseStreamer || undefined,
    agentEventEmitter,
  };
}

// Configure streaming for workflow execution
export function configureWorkflowStreaming(
  requestId: string,
  workflowName: string,
  totalSteps: number,
  userId?: string,
  sessionId?: string
): void {
  // Start workflow tracking
  agentEventEmitter.emitWorkflowStarted(
    requestId,
    workflowName,
    totalSteps,
    userId,
    sessionId
  );

  // Configure response streamer if available
  if (streamingSystem.responseStreamer) {
    // Add workflow-specific filtering if needed
    streamingSystem.responseStreamer.addEventFilter((event) => {
      // Always show events for this request
      if (event.requestId === requestId) return true;
      
      // Show system events
      if (event.type.startsWith('system.')) return true;
      
      // Show workflow events
      if (event.type.startsWith('workflow.')) return true;
      
      return false;
    });
  }
}

// Complete workflow streaming
export function completeWorkflowStreaming(
  requestId: string,
  workflowName: string,
  duration: number,
  result?: any,
  userId?: string,
  sessionId?: string
): void {
  agentEventEmitter.emitWorkflowCompleted(
    requestId,
    workflowName,
    duration,
    result,
    userId,
    sessionId
  );

  // Clean up response streamer filters
  if (streamingSystem.responseStreamer) {
    streamingSystem.responseStreamer.clearAllFilters();
  }
}

// Handle workflow errors in streaming
export function handleWorkflowStreamingError(
  requestId: string,
  workflowName: string,
  error: string | Error,
  userId?: string,
  sessionId?: string
): void {
  agentEventEmitter.emitWorkflowFailed(
    requestId,
    workflowName,
    error,
    userId,
    sessionId
  );

  // Clean up response streamer filters
  if (streamingSystem.responseStreamer) {
    streamingSystem.responseStreamer.clearAllFilters();
  }
}

// Utility functions for common streaming operations
export const streamingUtils = {
  // Create a console output streamer
  createConsoleStreamer: () => {
    if (!streamingSystem.responseStreamer) {
      throw new Error('Response streamer not initialized');
    }
    
    return streamingSystem.responseStreamer.onStreaming((output) => {
      process.stdout.write(output);
    });
  },

  // Create a custom callback streamer
  createCallbackStreamer: (callback: (output: string) => void) => {
    if (!streamingSystem.responseStreamer) {
      throw new Error('Response streamer not initialized');
    }
    
    return streamingSystem.responseStreamer.onStreaming(callback);
  },

  // Emit custom events
  emitCustomEvent: (
    type: string,
    agentName: string,
    message: string,
    data?: any
  ) => {
    if (streamingSystem.responseStreamer) {
      streamingSystem.responseStreamer.emitCustomEvent(
        type as any,
        agentName,
        message,
        data
      );
    }
  },

  // Get system statistics
  getStatistics: () => {
    return getStreamingSystemStatus();
  },
};

// Default export for convenience
export default {
  initialize: initializeStreaming,
  start: startStreaming,
  stop: stopStreaming,
  restart: restartStreaming,
  getStatus: getStreamingSystemStatus,
  getComponents: getStreamingComponents,
  configureWorkflow: configureWorkflowStreaming,
  completeWorkflow: completeWorkflowStreaming,
  handleError: handleWorkflowStreamingError,
  utils: streamingUtils,
};