# GitHub Copilot Instructions

<!-- These instructions are automatically picked up by GitHub Copilot in this workspace. -->

## Project Overview
<!-- Describe the purpose and scope of this project. -->
This project is an architecture diagram generator built with CopilotKit and Excalidraw. Users describe a diagram in natural language, and the app uses CopilotKit's MCP feature from the UI to call the Excalidraw MCP server (running in Docker) to generate, modify, and update diagrams on a canvas.

### Core Workflow
1. **User Input** — User describes a diagram in natural language via the CopilotKit chat sidebar
2. **Mermaid Conversion** — The AI copilot converts the user's description into a Mermaid diagram definition
3. **Canvas Rendering** — The Mermaid diagram is applied to the Excalidraw canvas via the MCP server's tools
4. **Iterative Refinement** — Users can request modifications and updates to existing diagrams through conversation

### Why This Excalidraw MCP?
We use `yctimlin/mcp_excalidraw` (https://github.com/yctimlin/mcp_excalidraw) instead of the official Excalidraw MCP because it exposes **26 tools** — providing comprehensive control over diagram creation, modification, and management.

## Tech Stack
<!-- List the languages, frameworks, and tools used. -->
- **CopilotKit** (latest version) — AI copilot framework for building in-app AI experiences
- **Excalidraw MCP** — Model Context Protocol server for Excalidraw diagram generation (https://github.com/yctimlin/mcp_excalidraw), run via Docker
- **CopilotKit MCP integration** — used to connect to MCP servers and leverage the latest libraries
- **Next.js / React** — frontend framework
- **Docker** — for running the Excalidraw MCP server

## Coding Style & Conventions
<!-- Define naming conventions, formatting rules, and preferred patterns. -->
- Always use the latest CopilotKit APIs and patterns — refer to CopilotKit MCP docs for up-to-date usage
- Use TypeScript with strict mode enabled
- Prefer functional React components with hooks

## Architecture Guidelines
<!-- Describe the project structure and architectural patterns to follow. -->
- **Excalidraw MCP Server**: Run via Docker container from `yctimlin/mcp_excalidraw`. The MCP server exposes 26 Excalidraw tools for full diagram CRUD — create, modify, update, delete elements on the canvas.
- **CopilotKit ↔ MCP**: CopilotKit connects to the Excalidraw MCP server via its MCP integration. Since **CopilotKit only supports SSE (Server-Sent Events) transport and not the newer Streamable HTTP transport**, an SSE adapter/proxy may be needed if the MCP server only speaks Streamable HTTP. Investigate and implement a compatibility layer if required (e.g., an SSE-to-Streamable-HTTP bridge or configuring the MCP server for SSE).
- **Frontend**: React app with:
  - **CopilotKit Sidebar** — chat interface where users describe diagrams in natural language
  - **Excalidraw Canvas** — embedded canvas for rendering and displaying diagrams
- **Diagram Pipeline**: User query → AI converts to Mermaid diagram → Mermaid applied to Excalidraw canvas via MCP tools

## Do's
<!-- List practices Copilot should follow. -->
- Always install and use the **latest version** of CopilotKit packages (`@copilotkit/react-core`, `@copilotkit/react-ui`, `@copilotkit/runtime`, etc.)
- Use **CopilotKit MCP** integration to ensure we are leveraging the latest libraries and tool capabilities
- Run the Excalidraw MCP server via Docker (`docker run` from `yctimlin/mcp_excalidraw`)
- Handle the SSE vs Streamable HTTP transport mismatch — ensure the MCP connection uses SSE-compatible transport
- Check CopilotKit and Excalidraw MCP changelogs/docs for breaking changes before adding dependencies
- Convert user natural language descriptions to Mermaid diagram syntax before rendering
- Support iterative diagram updates — users should be able to modify existing diagrams via conversation
- Use the full set of 26 MCP tools available from `yctimlin/mcp_excalidraw`

## Don'ts
<!-- List practices Copilot should avoid. -->
- Do NOT use outdated or pinned-old versions of CopilotKit — always target latest
- Do NOT assume MCP Streamable HTTP transport works out of the box with CopilotKit — verify SSE compatibility first
- Do NOT hardcode MCP server URLs — use environment variables for configuration
- Do NOT skip Docker setup for the Excalidraw MCP server — it must run in a container

## Testing
<!-- Describe testing conventions and frameworks. -->
- Verify the Excalidraw MCP Docker container is running and reachable before testing the app
- Test the SSE transport layer independently to confirm CopilotKit can communicate with the MCP server

## Additional Notes
<!-- Any other instructions for Copilot. -->
- **SSE vs Streamable HTTP**: CopilotKit currently supports only SSE transport for MCP connections. If the Excalidraw MCP server uses Streamable HTTP, we need a workaround — either configure the server to expose an SSE endpoint, use `mcp-proxy` or `supergateway` to bridge Streamable HTTP → SSE, or implement a custom adapter.
- Excalidraw MCP repo: https://github.com/yctimlin/mcp_excalidraw

