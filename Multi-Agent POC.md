### **PRD: Financial Investment Advisor (Multi-Agent System)**

**Goal**:  
Create a multi-agent system that helps users manage and optimize their investment portfolios, starting with mock data in Phase 1\. The system will analyze user requests, execute tasks, and provide alerts, including showing the intermediate steps of the agents' work.

**Key Features**:

1. **User Interaction**: Console-based interaction with step-by-step responses. The user will see intermediate steps (e.g., “Orchestrator sending prompt to Research Agent”).

2. **Agents**:

   * **Orchestrator**: Manages agent workflows and coordination.

   * **Research**: Gathers mock market data or real data in Phase 2\.

   * **Analysis**: Analyzes portfolio performance based on user input.

   * **Transaction**: Executes dummy buy/sell actions (Phase 1\) or real transactions (Phase 2).

   * **Alert**: Sends alerts based on portfolio updates or market news.

3. **Response Mechanism**: Streaming responses will show both the final outcome and the intermediate actions of each agent.

4. **Phase 1**: Use mock data (dummy portfolio) and no third-party integrations. Only the agent mechanism.

5. **Phase 2**: Integrate real-world data (e.g., MongoDB for storage, web search for market data).

---

### **Technical Document: Financial Investment Advisor (Step 1 & Step 2\)**

**Step 1**: **Initial Setup (Mock Data)**

* **Node.js \+ TypeScript** for backend development.

* **OpenAI Responses API** for agent interactions.

* **Agents SDK**: A separate module for flexible agent management, which can be replaced later.

* **No external integrations**: Use mock data for portfolio (dummy data), no MongoDB, no web search, etc.

* **Streaming Responses**: Use streams to deliver both intermediate agent actions (e.g., “Researching market data”) and final results.

* **Interaction**: Console-based, where the user will see intermediate steps (e.g., “Orchestrator sends prompt to Analysis Agent”).

* **Example Flow**:

  * User asks for portfolio review.

  * Orchestrator triggers Research and Analysis agents.

  * Agents perform tasks and provide feedback on intermediate actions, then return final results.

**Step 2**: **Integration with Real Data**

* **MongoDB**: Store portfolio data, user preferences, and transaction history.

* **Web Search**: Integrate real-time market data (using OpenAI Responses API or Diffbot).

* **Real Portfolio**: Replace mock portfolio data with real-time information, including transaction execution.

**System Architecture**:

1. **Orchestrator**: Coordinates agent actions and controls task flow.

2. **Research**: Gathers market data and financial news, using real sources in Phase 2\.

3. **Analysis**: Analyzes portfolio performance and market trends, with real data in Step 2\.

4. **Transaction**: Executes portfolio adjustments, simulating in Step 1 and real transactions in Step 2\.

5. **Alert**: Sends updates and market alerts in both steps.

By using streams and showing intermediate steps, users can understand how agents interact with each other and how decisions are made, while still keeping things simple for Phase 1\. The transition to real-world data in Phase 2 will be seamless.

