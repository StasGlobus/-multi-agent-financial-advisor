// Base Agent Infrastructure
export { BaseAgent, createAgent } from './base/BaseAgent.js';
export * from './base/AgentTypes.js';

// Specialized Agents
export { OrchestratorAgent } from './orchestrator/OrchestratorAgent.js';
export { ResearchAgent } from './research/ResearchAgent.js';
export { AnalysisAgent } from './analysis/AnalysisAgent.js';
export { TransactionAgent } from './transaction/TransactionAgent.js';
export { AlertAgent } from './alert/AlertAgent.js';

// Graph System
export * from '../graph/stateManager.js';
export * from '../graph/workflowDefinitions.js';
export { AgentGraph, agentGraph } from '../graph/agentGraph.js';

// Convenience exports for creating agents
import { OrchestratorAgent } from './orchestrator/OrchestratorAgent.js';
import { ResearchAgent } from './research/ResearchAgent.js';
import { AnalysisAgent } from './analysis/AnalysisAgent.js';
import { TransactionAgent } from './transaction/TransactionAgent.js';
import { AlertAgent } from './alert/AlertAgent.js';
import { AgentConfig } from './base/AgentTypes.js';

export const AgentFactory = {
  createOrchestrator: (config?: Partial<AgentConfig>) => new OrchestratorAgent(),
  createResearch: (config?: Partial<AgentConfig>) => new ResearchAgent(),
  createAnalysis: (config?: Partial<AgentConfig>) => new AnalysisAgent(),
  createTransaction: (config?: Partial<AgentConfig>) => new TransactionAgent(),
  createAlert: (config?: Partial<AgentConfig>) => new AlertAgent(),
};

// Agent registry for dynamic agent creation
export const AgentRegistry = {
  'orchestrator': OrchestratorAgent,
  'research': ResearchAgent,
  'analysis': AnalysisAgent,
  'transaction': TransactionAgent,
  'alert': AlertAgent,
} as const;

export type RegisteredAgentType = keyof typeof AgentRegistry;

// Utility function to create agent by name
export function createAgentByName(
  agentType: RegisteredAgentType,
  config?: Partial<AgentConfig>
) {
  const AgentClass = AgentRegistry[agentType];
  if (!AgentClass) {
    throw new Error(`Unknown agent type: ${agentType}`);
  }
  return new AgentClass();
}

// Multi-agent system status
export interface MultiAgentSystemStatus {
  totalAgents: number;
  availableAgents: string[];
  systemHealth: 'healthy' | 'degraded' | 'unhealthy';
  lastChecked: Date;
}

// Get system status
export async function getSystemStatus(): Promise<MultiAgentSystemStatus> {
  const availableAgents = Object.keys(AgentRegistry);
  
  // Perform basic health checks on each agent type
  const healthChecks = await Promise.all(
    availableAgents.map(async (agentType) => {
      try {
        const agent = createAgentByName(agentType as RegisteredAgentType);
        const health = await agent.healthCheck();
        return health.healthy;
      } catch (error) {
        console.warn(`Health check failed for agent ${agentType}:`, error);
        return false;
      }
    })
  );
  
  const healthyCount = healthChecks.filter(Boolean).length;
  let systemHealth: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
  
  if (healthyCount === 0) {
    systemHealth = 'unhealthy';
  } else if (healthyCount < availableAgents.length) {
    systemHealth = 'degraded';
  }
  
  return {
    totalAgents: availableAgents.length,
    availableAgents,
    systemHealth,
    lastChecked: new Date(),
  };
}