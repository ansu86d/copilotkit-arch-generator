# CopilotKit Architecture Diagram Generator

An AI-powered architecture diagram generator built with **CopilotKit**, **Excalidraw**, and the **Model Context Protocol (MCP)**. Users describe diagrams in natural language via a chat sidebar, and the AI copilot creates, modifies, and updates architecture diagrams on an interactive Excalidraw canvas — all in real time.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![CopilotKit](https://img.shields.io/badge/CopilotKit-1.52-blue)
![Excalidraw](https://img.shields.io/badge/Excalidraw-0.18-purple)
![Docker](https://img.shields.io/badge/Docker-required-blue?logo=docker)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)

---

## Table of Contents

- [Overview](#overview)
- [Core Workflow](#core-workflow)
- [Why This Excalidraw MCP?](#why-yctimlinmcp_excalidraw-instead-of-the-official-excalidraw-mcp)
- [The stdio → HTTP Transport Bridge](#the-stdio--http-transport-bridge-supergateway)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Component Deep Dive](#component-deep-dive)
  - [Layout & CopilotKit Provider](#layout--copilotkit-provider)
  - [Main Page & Chat Sidebar](#main-page--chat-sidebar)
  - [Excalidraw Canvas](#excalidraw-canvas)
  - [MCP Tool Call Renderer](#mcp-tool-call-renderer)
  - [CopilotKit Runtime API Route](#copilotkit-runtime-api-route)
  - [SSE Bridge (supergateway)](#sse-bridge-supergateway)
  - [Docker Compose & Canvas Server](#docker-compose--canvas-server)
- [CopilotKit + MCP Integration](#copilotkit--mcp-integration--how-it-works--how-to-use-it)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Install Dependencies](#2-install-dependencies)
  - [3. Configure Environment Variables](#3-configure-environment-variables)
  - [4. Start the Excalidraw Canvas Server](#4-start-the-excalidraw-canvas-server)
  - [5. Start the MCP SSE Bridge](#5-start-the-mcp-sse-bridge)
  - [6. Start the Next.js Dev Server](#6-start-the-nextjs-dev-server)
- [Usage](#usage)
- [Available NPM Scripts](#available-npm-scripts)
- [Environment Variables](#environment-variables)
- [How It Works — End to End](#how-it-works--end-to-end)
- [MCP Tools (26 Excalidraw Tools)](#mcp-tools-26-excalidraw-tools)
- [SSE vs Streamable HTTP — Transport Compatibility](#sse-vs-streamable-http--transport-compatibility)
- [Troubleshooting](#troubleshooting)
- [Future Improvements](#future-improvements)
- [License](#license)

---

## Overview

This application combines three powerful technologies:

1. **CopilotKit** — provides the AI copilot framework, including a chat sidebar UI, runtime backend, and MCP integration for communicating with external tool servers.
2. **Excalidraw** — an open-source, hand-drawn-style whiteboard/canvas embedded directly in the app for rendering and interacting with diagrams.
3. **Excalidraw MCP Server** (`yctimlin/mcp_excalidraw`) — a Model Context Protocol server that exposes **26 tools** for full CRUD control over Excalidraw elements (shapes, arrows, text, groups, colors, Mermaid import, and more).

The result is a conversational interface where users type something like *"Create a microservices architecture with an API gateway, three services, and a database"* and the AI creates the diagram on the canvas, with the ability to iteratively refine it through follow-up messages.

---

## Core Workflow

```
┌──────────────┐     ┌─────────────────┐     ┌───────────────────┐     ┌─────────────────────┐
│  User types  │────▶│  CopilotKit AI  │────▶│  Excalidraw MCP   │────▶│  Excalidraw Canvas  │
│  in sidebar  │     │  (GPT-4o)       │     │  Server (Docker)  │     │  (Browser)          │
└──────────────┘     └─────────────────┘     └───────────────────┘     └─────────────────────┘
       ▲                     │                        │                          │
       │                     │  1. Converts NL to     │  3. Creates/updates      │
       │                     │     Mermaid syntax     │     canvas elements      │
       │                     │                        │                          │
       │                     │  2. Calls MCP tools    │                          │
       │                     │     via SSE bridge     │                          │
       └─────────────────────┴────────────────────────┴──────────────────────────┘
                              Iterative refinement loop
```

1. **User Input** — User describes a diagram in natural language via the CopilotKit chat sidebar.
2. **Mermaid Conversion** — The AI copilot (GPT-4o) interprets the description and converts it into a Mermaid diagram definition or a sequence of Excalidraw tool calls.
3. **MCP Tool Execution** — CopilotKit sends tool calls to the Excalidraw MCP server (bridged via SSE) to create shapes, arrows, text, and connections on the canvas.
4. **Canvas Rendering** — The Excalidraw canvas server receives the element updates and renders them in the browser in real time.
5. **Iterative Refinement** — Users continue the conversation to modify, rearrange, or extend the diagram.

---

## Why `yctimlin/mcp_excalidraw` Instead of the Official Excalidraw MCP?

At the time of building this project, an official Excalidraw MCP server exists — but we deliberately chose [`yctimlin/mcp_excalidraw`](https://github.com/yctimlin/mcp_excalidraw) for several compelling reasons:

| Aspect | Official Excalidraw MCP | `yctimlin/mcp_excalidraw` (Our Choice) |
|---|---|---|
| **Number of tools** | Limited (basic create/read) | **26 comprehensive tools** — full CRUD, styling, grouping, alignment, Mermaid import, scene export, viewport control, and more |
| **Mermaid support** | ❌ No native Mermaid-to-Excalidraw | ✅ `create_from_mermaid` — converts Mermaid syntax directly to Excalidraw elements on the canvas |
| **Canvas sync** | Manual / polling | ✅ Built-in `ENABLE_CANVAS_SYNC=true` with real-time WebSocket push to the browser |
| **Canvas server** | Not included | ✅ Ships a companion `mcp_excalidraw-canvas` Docker image — a standalone Excalidraw web server with REST API + WebSocket |
| **Element operations** | Basic | ✅ Move, resize, align, distribute, group/ungroup, lock/unlock, duplicate, style |
| **Viewport control** | ❌ | ✅ `set_viewport` — auto-fit, zoom, scroll, center on element |
| **Scene management** | ❌ | ✅ Snapshots, restore, export to `.excalidraw` JSON, export to PNG/SVG, shareable URLs |
| **Docker-ready** | Varies | ✅ Published Docker images on GHCR, ready to `docker run` |

### The Key Insight: Mermaid as the Bridge

The most critical tool for our use case is **`create_from_mermaid`**. Instead of the AI making dozens of individual `create_rectangle` + `create_arrow` + `create_text` calls (which is slow, error-prone, and produces poorly laid-out diagrams), we:

1. Have the AI generate a **single Mermaid diagram definition** (which LLMs are very good at)
2. Call **one MCP tool** (`create_from_mermaid`) that converts and renders the entire diagram at once
3. Get a **well-laid-out, properly connected** diagram in a single operation

This approach is **faster**, **more reliable**, and produces **better-looking diagrams** than element-by-element construction.

---

## The stdio → HTTP Transport Bridge (supergateway)

### The Problem

There's a transport mismatch in our stack:

```
CopilotKit Runtime ──── expects ──── SSE / Streamable HTTP transport
                                            ⬆ ❌ mismatch ❌ ⬇
Excalidraw MCP Server ── speaks ──── stdio (standard input/output)
```

- **CopilotKit** connects to MCP servers over the network using **SSE (Server-Sent Events)** or **Streamable HTTP** — it sends HTTP requests and receives streamed responses.
- **`yctimlin/mcp_excalidraw`** is a **stdio-based** MCP server — it reads JSON-RPC messages from `stdin` and writes responses to `stdout`. This is the standard MCP transport for locally-run servers and Docker containers.

These two cannot talk directly. CopilotKit can't spawn a process and pipe stdio; the MCP server can't listen on an HTTP port.

### The Solution: `supergateway`

[**supergateway**](https://github.com/nicholasgriffintn/supergateway) is an open-source tool that wraps a stdio MCP server and exposes it as a network endpoint. It acts as a **transport adapter**:

```
┌──────────────┐     HTTP (Streamable)     ┌───────────────┐     stdio      ┌──────────────────┐
│  CopilotKit  │ ◀────────────────────────▶│  supergateway │◀──────────────▶│  Excalidraw MCP  │
│  Runtime     │   POST /mcp               │  (port 8080)  │  stdin/stdout  │  Server (Docker) │
└──────────────┘                           └───────────────┘                └──────────────────┘
```

Here's what happens under the hood:

1. **supergateway** starts and spawns the MCP Docker container as a child process (`docker run -i ...`)
2. It opens a **Streamable HTTP** endpoint at `http://localhost:8080/mcp`
3. When CopilotKit sends an HTTP request (e.g., `tools/list` or `tools/call`), supergateway:
   - Receives the JSON-RPC message over HTTP
   - Writes it to the MCP server's **stdin**
   - Reads the response from the MCP server's **stdout**
   - Streams the response back to CopilotKit over HTTP
4. This is completely transparent — CopilotKit thinks it's talking to an HTTP MCP server, and the MCP server thinks it's communicating via stdio

### The Exact Command

```bash
npx -y supergateway \
  --outputTransport streamableHttp \
  --port 8080 \
  --stdio "docker run -i --rm \
    -e EXPRESS_SERVER_URL=http://host.docker.internal:3000 \
    -e ENABLE_CANVAS_SYNC=true \
    ghcr.io/yctimlin/mcp_excalidraw:latest"
```

| Flag | Purpose |
|---|---|
| `--outputTransport streamableHttp` | Expose as Streamable HTTP (CopilotKit-compatible) |
| `--port 8080` | Listen on port 8080 |
| `--stdio "docker run -i ..."` | Spawn the MCP Docker container in interactive stdin/stdout mode |
| `-e EXPRESS_SERVER_URL=...` | Tell MCP server where the canvas server is (`host.docker.internal` resolves to the Docker host) |
| `-e ENABLE_CANVAS_SYNC=true` | Enable real-time canvas synchronization |

### Why Not Other Bridges?

- **`mcp-proxy`** — another option, but supergateway has better SSE/Streamable HTTP support and is simpler to configure
- **Direct HTTP plugin in the MCP server** — would require forking and modifying the MCP server, which isn't maintainable
- **CopilotKit stdio support** — CopilotKit currently only supports network-based MCP transports (SSE/HTTP), not stdio, so a bridge is mandatory

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Browser (Client)                  │
│                                                     │
│  ┌─────────────┐          ┌──────────────────┐      │
│  │  CopilotKit │          │   Excalidraw     │      │
│  │  Sidebar    │          │   Canvas         │      │
│  │  (Chat UI)  │          │   (port 3000)    │      │
│  └──────┬──────┘          └────────▲─────────┘      │
│         │                          │                 │
└─────────┼──────────────────────────┼─────────────────┘
          │ POST /api/copilotkit     │ WebSocket / REST
          ▼                          │
┌─────────────────┐    SSE     ┌─────┴───────────────┐
│  Next.js App    │───────────▶│  supergateway       │
│  (port 3001)    │            │  SSE bridge         │
│                 │            │  (port 8080)        │
│  CopilotKit     │            └─────┬───────────────┘
│  Runtime +      │                  │ stdio
│  BuiltInAgent   │                  ▼
│  (GPT-4o)       │            ┌─────────────────────┐
└─────────────────┘            │  Excalidraw MCP     │
                               │  Server (Docker)    │
                               │  yctimlin/          │
                               │  mcp_excalidraw     │
                               │  (26 tools)         │
                               └──────────┬──────────┘
                                          │ HTTP
                                          ▼
                               ┌─────────────────────┐
                               │  Excalidraw Canvas  │
                               │  Server (Docker)    │
                               │  (port 3000)        │
                               └─────────────────────┘
```

### Key Architectural Decisions

- **SSE Bridge via supergateway**: CopilotKit currently supports only **SSE (Server-Sent Events)** transport for MCP connections. The `yctimlin/mcp_excalidraw` MCP server uses **stdio** transport. We bridge this gap using `supergateway`, which wraps the stdio-based MCP server and exposes it as an SSE endpoint on port 8080.
- **Separate Canvas Server**: The Excalidraw canvas runs as a standalone Docker container (`mcp_excalidraw-canvas`) on port 3000. The MCP server communicates with it via `EXPRESS_SERVER_URL=http://host.docker.internal:3000` and `ENABLE_CANVAS_SYNC=true`.
- **BuiltInAgent with GPT-4o**: The CopilotKit runtime uses a `BuiltInAgent` configured with `openai/gpt-4o` and the Excalidraw MCP SSE endpoint, giving the AI direct access to all 26 MCP tools.

---

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| **Next.js** | 16.x | React meta-framework (App Router + Turbopack) |
| **React** | 19.x | UI library |
| **TypeScript** | 5.9 | Type-safe development |
| **CopilotKit** | 1.52.x | AI copilot framework (runtime, react-core, react-ui) |
| **Excalidraw** | 0.18.x | Interactive whiteboard/canvas component |
| **Excalidraw MCP** | latest | MCP server with 26 Excalidraw tools (Docker) |
| **supergateway** | latest | stdio → SSE bridge for MCP transport |
| **Docker** | — | Container runtime for MCP + canvas servers |
| **Tailwind CSS** | 4.x | Utility-first CSS framework |
| **OpenAI GPT-4o** | — | LLM for natural language → diagram conversion |

---

## Project Structure

```
copilotkit-arch-generator/
├── .env.example                  # Environment variable template
├── .github/
│   └── copilot-instructions.md   # GitHub Copilot workspace instructions
├── docker-compose.yml            # Excalidraw canvas server Docker config
├── next.config.ts                # Next.js configuration (Excalidraw transpile)
├── package.json                  # Dependencies and scripts
├── postcss.config.js             # PostCSS config for Tailwind CSS
├── tsconfig.json                 # TypeScript compiler configuration
├── src/
│   ├── app/
│   │   ├── globals.css           # Global styles (Tailwind imports + resets)
│   │   ├── layout.tsx            # Root layout — CopilotKit provider wrapper
│   │   ├── page.tsx              # Main page — sidebar + canvas + tool renderer
│   │   └── api/
│   │       └── copilotkit/
│   │           └── route.ts      # CopilotKit runtime API endpoint
│   └── components/
│       ├── ExcalidrawCanvas.tsx   # Excalidraw canvas (client-side, dynamic import)
│       └── McpToolCall.tsx        # MCP tool call status renderer for sidebar
```

---

## Component Deep Dive

### Layout & CopilotKit Provider

**File**: `src/app/layout.tsx`

The root layout wraps the entire application in CopilotKit's `<CopilotKit>` provider, configured with the runtime URL pointing to the Next.js API route (`/api/copilotkit`). This provider enables all CopilotKit features (chat, tool calling, MCP) throughout the component tree.

```tsx
<CopilotKit runtimeUrl="/api/copilotkit">
  {children}
</CopilotKit>
```

It also imports CopilotKit's default styles (`@copilotkit/react-ui/styles.css`) to properly render the sidebar UI.

---

### Main Page & Chat Sidebar

**File**: `src/app/page.tsx`

The main page combines three key pieces:

1. **`<DefaultToolRenderer />`** — A component that uses the `useDefaultTool` hook from CopilotKit to register a custom renderer for all MCP tool calls. Every tool invocation (from the 26 Excalidraw MCP tools) is displayed using the `<McpToolCall>` component inside the chat sidebar, showing the tool name, parameters, execution status, and result.

2. **`<CopilotSidebar />`** — CopilotKit's built-in chat sidebar, configured with:
   - `defaultOpen={true}` — sidebar opens immediately on page load
   - `instructions` — a system prompt that instructs the AI to act as an architecture diagram assistant, convert natural language to Mermaid, use MCP tools, and suggest improvements
   - `labels` — custom title ("Architecture Diagram Generator") and initial prompt message

3. **`<ExcalidrawCanvas />`** — The full-screen Excalidraw whiteboard where diagrams are rendered.

---

### Excalidraw Canvas

**File**: `src/components/ExcalidrawCanvas.tsx`

The Excalidraw canvas is loaded using Next.js `dynamic()` import with `{ ssr: false }` because Excalidraw relies on browser APIs and cannot be server-side rendered. The component renders a full-width, full-height canvas with:

- Light theme
- Scene loading enabled
- Export-to-disk enabled

```tsx
const Excalidraw = dynamic(
  async () => (await import("@excalidraw/excalidraw")).Excalidraw,
  { ssr: false }
);
```

The canvas server (running on port 3000 via Docker) provides the data backend — the MCP server pushes element updates to it, and the browser canvas reflects those changes.

---

### MCP Tool Call Renderer

**File**: `src/components/McpToolCall.tsx`

A collapsible UI component that displays each MCP tool call inside the chat sidebar. It shows:

- **Tool name** — e.g., `create_rectangle`, `add_text`, `import_mermaid_diagram`
- **Status indicator** — a colored dot:
  - 🟢 Green = complete
  - 🟡 Yellow (pulsing) = in progress / executing
  - ⚫ Gray = unknown
- **Expandable details** — click to reveal:
  - **Parameters**: JSON-formatted arguments passed to the tool
  - **Result**: JSON-formatted response from the tool (shown only when complete)

This gives users full transparency into what the AI is doing behind the scenes — which tools are being called, with what parameters, and what the results are.

---

### CopilotKit Runtime API Route

**File**: `src/app/api/copilotkit/route.ts`

The backend API route that powers the CopilotKit runtime. Key components:

1. **`BuiltInAgent`** — A CopilotKit v2 built-in agent configured with:
   - `model: "openai/gpt-4o"` — the LLM that powers the diagram assistant
   - `prompt` — system instructions for the AI on how to handle diagram requests
   - `mcpServers` — array containing the Excalidraw MCP SSE endpoint

2. **`ExperimentalEmptyAdapter`** — A minimal service adapter since all LLM routing is handled by the `BuiltInAgent`.

3. **`CopilotRuntime`** — The runtime instance with the agent registered as the default agent.

4. **`copilotRuntimeNextJSAppRouterEndpoint`** — Binds the runtime to the Next.js App Router `POST` handler at `/api/copilotkit`.

The MCP SSE URL defaults to `http://localhost:8080/sse` but can be overridden via the `EXCALIDRAW_MCP_SSE_URL` environment variable.

---

### SSE Bridge (supergateway)

CopilotKit supports only **SSE transport** for MCP connections. The `yctimlin/mcp_excalidraw` MCP server communicates via **stdio**. To bridge this gap, we use **supergateway**:

```bash
npx -y supergateway --sse --port 8080 --stdio \
  "docker run -i --rm \
    -e EXPRESS_SERVER_URL=http://host.docker.internal:3000 \
    -e ENABLE_CANVAS_SYNC=true \
    ghcr.io/yctimlin/mcp_excalidraw:latest"
```

This command:
1. Starts `supergateway` listening for SSE connections on port 8080
2. Spawns the Excalidraw MCP Docker container in interactive stdio mode
3. Bridges SSE ↔ stdio so CopilotKit can communicate with the MCP server
4. Sets `EXPRESS_SERVER_URL` to point to the Excalidraw canvas server (using `host.docker.internal` for Docker-to-host networking)
5. Enables `CANVAS_SYNC` so MCP tool calls update the canvas in real time

---

### Docker Compose & Canvas Server

**File**: `docker-compose.yml`

A minimal Docker Compose configuration that runs the Excalidraw canvas server:

```yaml
services:
  excalidraw-canvas:
    image: ghcr.io/yctimlin/mcp_excalidraw-canvas:latest
    ports:
      - "3000:3000"
    restart: unless-stopped
```

This canvas server provides:
- A web-based Excalidraw canvas accessible at `http://localhost:3000`
- REST API and WebSocket endpoints for real-time element updates
- The data layer that the MCP server targets when creating/modifying diagram elements

---

## CopilotKit + MCP Integration — How It Works & How to Use It

This project uses **CopilotKit's MCP (Model Context Protocol) integration** to connect the AI copilot to the Excalidraw MCP server. This is the key mechanism that gives the AI access to 26 diagram tools. Here's exactly how it's wired up and how you can adapt it.

### What is MCP in CopilotKit?

MCP is a protocol that lets AI models call external tools. Instead of hardcoding tool definitions in your app, you point CopilotKit at an MCP server, and it **automatically discovers** all available tools, their names, parameter schemas, and descriptions. The AI can then call any of those tools during a conversation.

In our case, the MCP server exposes 26 Excalidraw tools — the AI discovers them at startup and can use any combination to create diagrams.

### Step-by-Step: How MCP Is Configured

#### 1. Backend — `BuiltInAgent` with MCP Servers

**File**: `src/app/api/copilotkit/route.ts`

The core integration happens in the API route where we create a `BuiltInAgent` with the MCP server URL:

```typescript
import { CopilotRuntime, ExperimentalEmptyAdapter, copilotRuntimeNextJSAppRouterEndpoint } from "@copilotkit/runtime";
import { BuiltInAgent } from "@copilotkit/runtime/v2";

const EXCALIDRAW_MCP_URL = process.env.EXCALIDRAW_MCP_URL || "http://localhost:8080/mcp";

const agent = new BuiltInAgent({
  model: "openai/gpt-4o",           // The LLM that powers the assistant
  prompt: `You are an architecture diagram assistant...`,  // System prompt
  mcpServers: [
    {
      type: "http",                  // Transport type — HTTP (Streamable HTTP)
      url: EXCALIDRAW_MCP_URL,       // URL of the MCP server (via supergateway)
    },
  ],
});
```

**Key points:**
- `mcpServers` is an array — you can connect to **multiple MCP servers** simultaneously
- `type: "http"` tells CopilotKit to use **Streamable HTTP** transport (the MCP server is exposed via supergateway)
- The agent **auto-discovers** all 26 tools from the MCP server at runtime — no need to define them manually
- The `prompt` instructs the AI on *how* to use the tools (prefer `create_from_mermaid`, call `set_viewport` after, etc.)

#### 2. Runtime Setup

```typescript
const serviceAdapter = new ExperimentalEmptyAdapter();

const runtime = new CopilotRuntime({
  agents: {
    default: agent,   // Register as the default agent
  },
});

export const POST = async (req: NextRequest) => {
  const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
    runtime,
    serviceAdapter,
    endpoint: "/api/copilotkit",
  });
  return handleRequest(req);
};
```

- `ExperimentalEmptyAdapter` is used because all LLM routing is handled by the `BuiltInAgent` — no separate service adapter needed
- The runtime is exposed at `POST /api/copilotkit` which the frontend CopilotKit provider calls

#### 3. Frontend — CopilotKit Provider

**File**: `src/app/layout.tsx`

```tsx
import { CopilotKit } from "@copilotkit/react-core";
import "@copilotkit/react-ui/styles.css";

<CopilotKit runtimeUrl="/api/copilotkit">
  {children}
</CopilotKit>
```

This wraps the app and points to the backend API route. All CopilotKit hooks (`useCopilotChat`, `useDefaultTool`, etc.) work within this provider.

#### 4. Tool Call Rendering — `useDefaultTool`

**File**: `src/app/page.tsx`

```tsx
import { useDefaultTool } from "@copilotkit/react-core";

function DefaultToolRenderer() {
  useDefaultTool({
    render: ({ name, args, status, result }) => {
      return (
        <McpToolCall name={name} args={args} status={status} result={result} />
      );
    },
  });
  return null;
}
```

`useDefaultTool` is a CopilotKit hook that **intercepts every tool call** made by the AI and lets you render a custom UI for it. In our case, the `<McpToolCall>` component shows:
- The tool name with a human-readable label (e.g., `create_from_mermaid` → "🧜 Mermaid Import")
- Execution status (preparing → running → done)
- Expandable parameter and result details

This gives users **full visibility** into every MCP tool the AI calls.

### The 26 Available MCP Tools

When CopilotKit connects to the Excalidraw MCP server, it auto-discovers these tools:

| Tool | What It Does |
|---|---|
| `create_element` | Create a shape (rectangle, ellipse, diamond, line, arrow, text, freedraw, image) |
| `update_element` | Modify an existing element's properties |
| `delete_element` | Remove an element by ID |
| `get_element` | Get a single element by ID |
| `query_elements` | Query elements with filters |
| `batch_create_elements` | Create multiple elements at once |
| `group_elements` | Group elements together |
| `ungroup_elements` | Ungroup a group |
| `align_elements` | Align elements (left, center, right, top, middle, bottom) |
| `distribute_elements` | Distribute elements evenly |
| `lock_elements` | Lock elements to prevent modification |
| `unlock_elements` | Unlock elements |
| `duplicate_elements` | Duplicate elements with offset |
| `create_from_mermaid` | **Convert Mermaid syntax → Excalidraw elements** (our primary tool) |
| `clear_canvas` | Remove all elements |
| `set_viewport` | Control camera — auto-fit, zoom, scroll, center on element |
| `export_scene` | Export to `.excalidraw` JSON |
| `import_scene` | Import from `.excalidraw` JSON |
| `export_to_image` | Export canvas to PNG or SVG |
| `export_to_excalidraw_url` | Generate a shareable excalidraw.com URL |
| `snapshot_scene` | Save a named snapshot |
| `restore_snapshot` | Restore from a snapshot |
| `describe_scene` | Get an AI-readable description of the canvas |
| `get_canvas_screenshot` | Take a screenshot of the canvas |
| `read_diagram_guide` | Get design best practices guide |
| `get_resource` | Get an Excalidraw resource |

### How to Adapt This for Your Own MCP Server

To connect CopilotKit to a **different** MCP server (not Excalidraw), just change the `mcpServers` config:

```typescript
const agent = new BuiltInAgent({
  model: "openai/gpt-4o",
  prompt: "Your system prompt here...",
  mcpServers: [
    {
      type: "http",                         // or "sse" for SSE transport
      url: "http://localhost:9090/mcp",     // your MCP server URL
    },
    // Add more MCP servers here if needed:
    {
      type: "sse",
      url: "http://localhost:9091/sse",
    },
  ],
});
```

**Transport options:**
- `type: "http"` — for MCP servers that speak **Streamable HTTP** (or stdio servers wrapped with `supergateway --outputTransport streamableHttp`)
- `type: "sse"` — for MCP servers that speak **SSE** (or stdio servers wrapped with `supergateway --sse`)

**For stdio-based MCP servers** (most Docker/local servers), you'll need a bridge:

```bash
# Streamable HTTP bridge (recommended for CopilotKit)
npx -y supergateway --outputTransport streamableHttp --port 8080 --stdio "your-mcp-command"

# SSE bridge (alternative)
npx -y supergateway --sse --port 8080 --stdio "your-mcp-command"
```

Then point `mcpServers.url` to the supergateway endpoint.

---

## Prerequisites

Before running the application, ensure you have:

- **Node.js** ≥ 18.x
- **npm** (comes with Node.js)
- **Docker** and **Docker Compose** installed and running
- An **OpenAI API key** with access to GPT-4o

---

## Getting Started

### Quick Start (One Command)

After cloning and setting up `.env.local` (see step 3 below), run everything with:

```bash
./start.sh
```

This single script will:
1. Check Docker is running and `.env.local` is configured
2. Install dependencies if needed
3. Start the Excalidraw Canvas server (Docker, port 3000)
4. Start the MCP bridge (supergateway, port 8080)
5. Start the Next.js dev server (port 3001)

Press `Ctrl+C` to stop all services.

---

### Manual Setup (Step by Step)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/copilotkit-arch-generator.git
cd copilotkit-arch-generator
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file from the example template:

```bash
cp .env.example .env.local
```

Now open `.env.local` in your editor and fill in the required secrets:

```dotenv
# ──────────────────────────────────────────────
# REQUIRED — Your OpenAI API key
# Get one at https://platform.openai.com/api-keys
# ──────────────────────────────────────────────
OPENAI_API_KEY=sk-proj-...

# ──────────────────────────────────────────────
# Excalidraw MCP Server URL
# supergateway bridges stdio MCP → Streamable HTTP on this endpoint
# Default works if using supergateway on port 8080
# ──────────────────────────────────────────────
EXCALIDRAW_MCP_URL=http://localhost:8080/mcp

# ──────────────────────────────────────────────
# Excalidraw Canvas URL (Docker canvas server)
# Default works if canvas is running on port 3000
# ──────────────────────────────────────────────
NEXT_PUBLIC_EXCALIDRAW_CANVAS_URL=http://localhost:3000
```

> **Important:** `.env.local` is gitignored and will NOT be committed. Never share or commit your API keys.

### 4. Start the Excalidraw Canvas Server

**Option A** — Using Docker Compose (recommended):
```bash
docker compose up -d
```

**Option B** — Using the npm script:
```bash
npm run canvas
```

Verify it's running: open `http://localhost:3000` in your browser — you should see the Excalidraw canvas.

### 5. Start the MCP SSE Bridge

In a **separate terminal**, run:

```bash
npm run mcp:bridge
```

This starts `supergateway` on port 8080, wrapping the Excalidraw MCP Docker container. You should see output indicating the SSE server is listening.

### 6. Start the Next.js Dev Server

In another **separate terminal**, run:

```bash
npm run dev
```

The app will be available at **`http://localhost:3001`** (port 3001, since 3000 is used by the canvas server).

---

## Usage

1. Open `http://localhost:3001` in your browser.
2. The CopilotKit chat sidebar opens automatically on the left.
3. Type a diagram description, for example:
   - *"Create a 3-tier web architecture with a load balancer, web servers, application servers, and a database cluster"*
   - *"Draw a microservices architecture with an API gateway, user service, order service, payment service, and a message queue"*
   - *"Show a CI/CD pipeline with GitHub, Jenkins, Docker registry, staging, and production"*
4. Watch as the AI calls MCP tools (visible in the sidebar as collapsible tool call cards) and the diagram appears on the Excalidraw canvas at `http://localhost:3000`.
5. Continue the conversation to refine:
   - *"Add a caching layer between the web servers and the database"*
   - *"Change the color of the database node to blue"*
   - *"Add an arrow from the API gateway to a new notification service"*

---

## Available NPM Scripts

| Script | Command | Description |
|---|---|---|
| `dev` | `next dev --turbopack -p 3001` | Start Next.js dev server on port 3001 with Turbopack |
| `build` | `next build` | Build the production app |
| `start` | `next start` | Start the production server |
| `lint` | `next lint` | Run ESLint |
| `canvas` | `docker run -d -p 3000:3000 ...` | Start the Excalidraw canvas server in Docker |
| `canvas:stop` | `docker stop && rm ...` | Stop and remove the canvas Docker container |
| `mcp:bridge` | `npx supergateway --sse ...` | Start the stdio → SSE bridge for the MCP server |

---

## Environment Variables

| Variable | Default | Required | Description |
|---|---|---|---|
| `OPENAI_API_KEY` | — | **Yes** | Your OpenAI API key for GPT-4o |
| `EXCALIDRAW_MCP_SSE_URL` | `http://localhost:8080/sse` | No | URL of the supergateway SSE endpoint |

---

## How It Works — End to End

Here is the complete data flow when a user asks to create a diagram:

1. **User** types *"Create a microservices architecture"* in the CopilotKit sidebar.

2. **CopilotKit React UI** sends the message to the Next.js backend via `POST /api/copilotkit`.

3. **CopilotKit Runtime** (in the API route) forwards the message to the **BuiltInAgent**, which calls **OpenAI GPT-4o** with the system prompt and the list of 26 available MCP tools.

4. **GPT-4o** decides to call MCP tools — for example:
   - `create_rectangle` (for each service box)
   - `add_text` (to label each box)
   - `create_arrow` (to connect services)
   - Or `import_mermaid_diagram` (to import a complete Mermaid definition at once)

5. **CopilotKit Runtime** sends each tool call to the **supergateway SSE bridge** at `http://localhost:8080/sse`.

6. **supergateway** translates the SSE request into **stdio** messages and forwards them to the **Excalidraw MCP Docker container**.

7. The **MCP server** processes the tool call, sends an HTTP request to the **Excalidraw canvas server** at `http://localhost:3000` to create/update elements.

8. The **canvas server** updates its state and pushes changes via WebSocket to any connected browser viewing the canvas.

9. The **MCP server** returns the tool result back through stdio → supergateway → SSE → CopilotKit Runtime → client.

10. **CopilotKit React UI** renders the tool call status using the `<McpToolCall>` component (showing name, parameters, status dot, and result).

11. **GPT-4o** continues with more tool calls or returns a final message summarizing what was created.

---

## MCP Tools (26 Excalidraw Tools)

The `yctimlin/mcp_excalidraw` MCP server exposes 26 tools for comprehensive diagram control. These include (but are not limited to):

| Category | Tools |
|---|---|
| **Shapes** | `create_rectangle`, `create_ellipse`, `create_diamond`, `create_line` |
| **Text** | `add_text`, `update_text` |
| **Arrows** | `create_arrow`, `create_line` |
| **Connections** | `bind_arrow_to_shape`, `connect_elements` |
| **Grouping** | `group_elements`, `ungroup_elements` |
| **Styling** | `update_element_style`, `set_background_color` |
| **Layout** | `move_element`, `resize_element`, `align_elements` |
| **Mermaid** | `import_mermaid_diagram` |
| **Scene** | `get_all_elements`, `delete_element`, `clear_canvas` |
| **Export** | `export_to_svg`, `export_to_png` |

For the full list, refer to the [mcp_excalidraw repository](https://github.com/yctimlin/mcp_excalidraw).

---

## SSE vs Streamable HTTP — Transport Compatibility

**Problem**: CopilotKit currently supports only **SSE (Server-Sent Events)** transport for MCP connections. The `yctimlin/mcp_excalidraw` server uses **stdio** transport (standard input/output).

**Solution**: We use **supergateway** (`npx supergateway`) to bridge the gap:

```
CopilotKit ──SSE──▶ supergateway (port 8080) ──stdio──▶ MCP Server (Docker)
```

This is configured in the `mcp:bridge` npm script. If the MCP server ever switches to Streamable HTTP transport, an alternative bridge (e.g., `mcp-proxy`) would be needed instead.

---

## Troubleshooting

| Issue | Solution |
|---|---|
| Canvas not loading at `http://localhost:3000` | Ensure Docker is running and the canvas container is up: `docker compose up -d` or `npm run canvas` |
| MCP tools not available in chat | Check that the supergateway bridge is running (`npm run mcp:bridge`) and the SSE URL is correct |
| "Connection refused" on port 8080 | The supergateway bridge is not running. Start it with `npm run mcp:bridge` |
| OpenAI API errors | Verify your `OPENAI_API_KEY` in `.env.local` is valid and has GPT-4o access |
| Excalidraw SSR errors | Ensure `transpilePackages: ["@excalidraw/excalidraw"]` is in `next.config.ts` (already configured) |
| Docker `host.docker.internal` not resolving | On Linux, you may need to add `--add-host=host.docker.internal:host-gateway` to the Docker run command |
| Port 3001 already in use | Another process is using port 3001. Kill it or change the port in `package.json` |
| Tools execute but canvas doesn't update | Ensure `ENABLE_CANVAS_SYNC=true` is set in the MCP bridge command and the canvas server is reachable |

---

## Future Improvements

See [**FUTURE.md**](FUTURE.md) for our top ideas for what we'd build next:

- 🔄 **Diagram Version History & Undo/Redo** — scrub through diagram versions like git commits
- 👥 **Multi-User Collaborative Editing** — real-time shared canvas with live cursors
- 💻 **Diagram-to-Code Generation** — scaffold Dockerfiles, K8s manifests, and Terraform from diagrams
- ⏹️ **Mid-Generation Stop & Course Correction** — halt diagram generation mid-way, correct the direction in real time, and resume without starting over

---

## License

This project is for educational and demonstration purposes.


