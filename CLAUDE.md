# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Multi-Agent Financial Investment Advisor system built with **LangGraph** and **TypeScript**. The system helps users manage investment portfolios through a console-based interface, showing intermediate agent steps and streaming responses in real-time.

**Current Phase**: Phase 1 (Mock Data Only) - No external integrations, using Faker.js for all data generation.

## Architecture

### Core Agent System (LangGraph)
The system uses 5 specialized agents orchestrated via LangGraph:

- **OrchestratorAgent**: Routes requests and coordinates multi-agent workflows
- **ResearchAgent**: Gathers mock market data and financial news
- **AnalysisAgent**: Calculates portfolio metrics, risk assessment, performance analysis  
- **TransactionAgent**: Executes simulated buy/sell operations, validates transactions
- **AlertAgent**: Monitors thresholds and generates notifications

### Key Architecture Patterns

**Streaming Response Flow**: All agent actions are streamed to show intermediate steps
```
User Command → Orchestrator → [Research + Analysis] → Transaction → Alert → Console Output
```

**Mock Data Layer**: Zod schemas + Faker.js generators for type-safe mock data:
- Portfolio holdings with performance metrics
- Market data with realistic price movements
- Transaction history and alerts
- User profiles and preferences

**Event-Driven Communication**: Agent actions emit events that are streamed via Socket.io to show real-time progress like "Orchestrator analyzing request..." → "Research Agent gathering data..."

## Project Structure

Based on `agent-tasks-planning.md`, the expected structure is:

```
src/
├── agents/           # LangGraph agent implementations
│   ├── base/        # BaseAgent class and common types
│   ├── orchestrator/, research/, analysis/, transaction/, alert/
├── mock/            # Mock data generation system
│   ├── schemas/     # Zod schemas for all data types
│   ├── generators/  # Faker.js data generators
│   └── dataStore.ts # In-memory data persistence
├── graph/           # LangGraph configuration and state management
├── streaming/       # Socket.io server and event streaming
├── cli/             # Console interface and command parsing
└── index.ts         # Application entry point
```

## Development Commands

Since the project is in early development phase, these commands will be established by Agent 1:
- `npm run dev` - Start development server with hot reload
- `npm run build` - Compile TypeScript
- `npm run test` - Run test suite
- `npm run lint` - Run ESLint
- `npm start` - Start the console interface

## Agent Development Workflow

This project uses a **7-agent development approach** where Claude Code agents work on specific components:

1. **Agent 1**: Project setup (TypeScript config, dependencies, build system)
2. **Agent 2**: Mock data system (Zod schemas + Faker.js generators)
3. **Agent 3**: LangGraph agent implementation (core business logic)
4. **Agent 4**: Streaming system (Socket.io, event handling)
5. **Agent 5**: Console interface (CLI commands, display formatting)
6. **Agent 6**: Testing (unit, integration, e2e tests)
7. **Agent 7**: Documentation (README, API docs, examples)

**Agent Dependencies**: Agents must work in sequence - Agent 2's schemas are used by Agent 3's agents, Agent 3's agents emit events for Agent 4, etc.

## Key Technical Details

**LangGraph Integration**: Agents are defined as graph nodes with state management. The graph coordinates multi-agent workflows and handles agent-to-agent communication.

**Streaming Protocol**: Events follow this structure:
```typescript
{
  type: 'agent_start' | 'agent_thinking' | 'agent_action' | 'agent_complete' | 'error',
  agentName: string,
  message: string,
  data?: any,
  timestamp: Date
}
```

**Console Commands**: The CLI supports financial operations like:
- `portfolio show` - Display current holdings
- `buy [symbol] [quantity]` - Execute buy orders
- `analyze [symbol]` - Portfolio/stock analysis
- `research [symbol]` - Market research

**Mock Data Requirements**: All financial data must be realistic but fake - no real API calls, no real trading, no external data sources in Phase 1.

## Success Criteria

- All agents communicate through LangGraph workflows
- Streaming shows intermediate agent actions in real-time
- Console interface provides interactive financial commands
- Mock portfolio operations work end-to-end
- TypeScript compilation succeeds without errors
- Test coverage >80%