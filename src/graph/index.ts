// Core graph components
export * from './stateManager.js';
export * from './workflowDefinitions.js';
export { AgentGraph, agentGraph } from './agentGraph.js';

// Re-export for convenience
export { AGENT_NAMES, WORKFLOW_METADATA } from './workflowDefinitions.js';
export { AgentState, StateManager, isValidAgentState } from './stateManager.js';

// Workflow execution utilities
import { AgentState, StateManager } from './stateManager.js';
import { agentGraph } from './agentGraph.js';

/**
 * Execute a financial workflow with the given parameters
 */
export async function executeWorkflow(
  requestId: string,
  requestType: AgentState['requestType'],
  userQuery: string,
  userId?: string
): Promise<AgentState> {
  // Create initial state
  const initialState = StateManager.createInitialState(
    requestId,
    requestType,
    userQuery,
    userId
  );
  
  // Execute the workflow
  return await agentGraph.execute(initialState);
}

/**
 * Stream workflow execution for real-time updates
 */
export async function* streamWorkflow(
  requestId: string,
  requestType: AgentState['requestType'],
  userQuery: string,
  userId?: string
): AsyncGenerator<{
  node: string;
  state: AgentState;
  isComplete: boolean;
}> {
  // Create initial state
  const initialState = StateManager.createInitialState(
    requestId,
    requestType,
    userQuery,
    userId
  );
  
  // Stream the execution
  yield* agentGraph.streamExecution(initialState);
}

/**
 * Get workflow visualization
 */
export function getWorkflowVisualization(): string {
  return agentGraph.getWorkflowVisualization();
}

/**
 * Validate workflow request parameters
 */
export function validateWorkflowRequest(
  requestType: string,
  userQuery: string,
  userId?: string
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!requestType) {
    errors.push('Request type is required');
  }
  
  if (!userQuery || userQuery.trim().length === 0) {
    errors.push('User query is required');
  }
  
  const validRequestTypes = ['portfolio_analysis', 'market_research', 'execute_trade', 'monitor_alerts', 'general_inquiry'];
  if (!validRequestTypes.includes(requestType)) {
    errors.push(`Invalid request type. Must be one of: ${validRequestTypes.join(', ')}`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
}

// Export types for external use
export type { AgentState, AgentName } from './stateManager.js';
export type { WorkflowMetadata } from './workflowDefinitions.js';