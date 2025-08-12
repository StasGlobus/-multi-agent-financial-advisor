# Multi-Agent Financial System

This directory contains the LangGraph-based multi-agent system for financial analysis and trading operations.

## Architecture Overview

The system implements a coordinated multi-agent workflow using LangGraph, where specialized agents collaborate to handle complex financial tasks:

```
┌─────────────────┐
│   Orchestrator  │ (Entry Point)
└─────────┬───────┘
          │
    ┌─────▼─────┐
    │  Research │
    └─────┬─────┘
          │
    ┌─────▼─────┐
    │ Analysis  │
    └─────┬─────┘
          │
  ┌───────▼───────┐
  │  Transaction  │
  └───────┬───────┘
          │
    ┌─────▼─────┐
    │   Alert   │ (Terminal)
    └───────────┘
```

## Agents

### 🎯 OrchestratorAgent
- **Purpose**: Routes requests and coordinates workflow
- **Capabilities**: Workflow routing, agent coordination, state management
- **Input**: User queries and request types
- **Output**: Routing decisions and workflow initialization

### 🔍 ResearchAgent
- **Purpose**: Fetches market data and performs trend analysis
- **Capabilities**: Market data access, trend analysis
- **Input**: Symbols, time ranges, research requirements
- **Output**: Market data, price trends, news sentiment

### 📊 AnalysisAgent
- **Purpose**: Portfolio analysis and risk assessment
- **Capabilities**: Financial analysis, risk assessment, performance calculation
- **Input**: Portfolios, market data, user preferences
- **Output**: Performance metrics, risk assessments, recommendations

### 💼 TransactionAgent
- **Purpose**: Trade execution and order management
- **Capabilities**: Order execution, validation, portfolio rebalancing
- **Input**: Trade orders, validation rules, approval status
- **Output**: Transaction records, execution confirmations

### 🚨 AlertAgent
- **Purpose**: Alert monitoring and notifications
- **Capabilities**: Threshold monitoring, notification sending, alert management
- **Input**: Alert rules, monitoring conditions, notification preferences
- **Output**: Triggered alerts, notifications, alert status

## Key Features

### 1. LangGraph Integration
- Uses LangGraph for orchestrating multi-agent workflows
- State management across agent transitions
- Conditional routing based on request types and data

### 2. Mock Data Integration
- Seamless integration with the mock data system
- Realistic financial calculations using generated data
- Support for various asset classes and portfolio structures

### 3. Event Streaming
- Real-time event emission for monitoring workflow progress
- Structured event data for downstream systems
- Support for streaming updates during long-running operations

### 4. Error Handling & Resilience
- Comprehensive error handling across all agents
- Retry mechanisms for transient failures
- Graceful degradation when agents fail

### 5. Human-in-the-Loop
- Configurable approval workflows for sensitive operations
- Risk-based approval routing
- Audit trails for compliance

## Usage Examples

### Basic Workflow Execution
```typescript
import { executeWorkflow } from '../graph/index.js';

const result = await executeWorkflow(
  'req_123',
  'portfolio_analysis',
  'Analyze my portfolio performance for AAPL and GOOGL',
  'user_456'
);
```

### Streaming Execution
```typescript
import { streamWorkflow } from '../graph/index.js';

for await (const update of streamWorkflow(
  'req_123',
  'market_research',
  'Research TSLA trends and news',
  'user_456'
)) {
  console.log(`Agent: ${update.node}, Complete: ${update.isComplete}`);
}
```

### Individual Agent Usage
```typescript
import { AgentFactory } from './index.js';

const researchAgent = AgentFactory.createResearch();
const state = /* initial state */;
const result = await researchAgent.execute(state);
```

## Request Types

The system supports the following request types:

- **`portfolio_analysis`**: Comprehensive portfolio performance and risk analysis
- **`market_research`**: Market data research and trend analysis
- **`execute_trade`**: Trade execution with validation and approval
- **`monitor_alerts`**: Alert monitoring and notification management
- **`general_inquiry`**: General financial questions and mixed requests

## State Management

The system uses a shared state object that flows between agents:

```typescript
interface AgentState {
  // Core entities
  userId?: string;
  user?: User;
  portfolios: Portfolio[];
  marketData: MarketData[];
  
  // Request context
  requestId: string;
  requestType: string;
  userQuery: string;
  
  // Agent results
  researchResults: Record<string, any>;
  analysisResults: Record<string, any>;
  transactionResults: Record<string, any>;
  alertResults: Record<string, any>;
  
  // Workflow control
  isComplete: boolean;
  requiresHumanApproval: boolean;
  errors: string[];
  events: AgentEvent[];
}
```

## Configuration

Agents can be configured with:

- **Timeout settings**: Maximum execution time per agent
- **Retry policies**: Number of retry attempts for failures
- **Logging levels**: Control verbosity of agent logs
- **Capability overrides**: Enable/disable specific agent features

## Testing

Run the comprehensive demo:
```bash
npm run demo
```

Run with streaming updates:
```bash
npm run demo -- --stream
```

## Extension Points

The system is designed for extensibility:

1. **New Agent Types**: Implement `BaseAgent` and register in `AgentRegistry`
2. **Custom Routing**: Modify `WorkflowDefinitions` for new routing logic
3. **Additional Data Sources**: Extend mock data generators or integrate real APIs
4. **New Request Types**: Add support for additional financial operations

## Performance Considerations

- Agents execute with configurable timeouts (10-60 seconds)
- Parallel execution where workflow allows
- Efficient state serialization for large datasets
- Memory-conscious handling of financial data structures

## Security & Compliance

- Input validation on all agent inputs
- Audit logging for financial operations
- Configurable approval workflows
- Error sanitization to prevent data leakage