"use client";

import { CopilotSidebar } from "@copilotkit/react-ui";
import { useDefaultTool, useCopilotChat } from "@copilotkit/react-core";
import { useCallback } from "react";
import ExcalidrawCanvas from "@/components/ExcalidrawCanvas";
import McpToolCall from "@/components/McpToolCall";

const CANVAS_URL = process.env.NEXT_PUBLIC_EXCALIDRAW_CANVAS_URL || "http://localhost:3000";

function DefaultToolRenderer() {
  useDefaultTool({
    render: ({ name, args, status, result }) => {
      return (
        <McpToolCall
          name={name}
          args={args}
          status={status}
          result={result}
        />
      );
    },
  });
  return null;
}

function ResetChatButton() {
  const { setMessages } = useCopilotChat();

  const handleReset = async () => {
    // Clear chat messages
    setMessages([]);
    // Also clear the canvas
    try {
      const res = await fetch(`${CANVAS_URL}/api/elements`);
      const data = await res.json();
      if (data.success && data.elements?.length > 0) {
        await Promise.all(
          data.elements.map((el: { id: string }) =>
            fetch(`${CANVAS_URL}/api/elements/${el.id}`, { method: "DELETE" })
          )
        );
      }
    } catch (err) {
      console.error("Failed to clear canvas on reset:", err);
    }
  };

  return (
    <button
      onClick={handleReset}
      title="Clear chat and canvas, start fresh"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 12px",
        border: "none",
        borderRadius: 6,
        background: "#ef4444",
        color: "#fff",
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
        transition: "all 0.15s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "#dc2626";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "#ef4444";
      }}
    >
      🔄 Reset Chat
    </button>
  );
}

function CanvasWithReset() {
  const { setMessages } = useCopilotChat();

  const handleReset = useCallback(async () => {
    setMessages([]);
    try {
      const res = await fetch(`${CANVAS_URL}/api/elements`);
      const data = await res.json();
      if (data.success && data.elements?.length > 0) {
        await Promise.all(
          data.elements.map((el: { id: string }) =>
            fetch(`${CANVAS_URL}/api/elements/${el.id}`, { method: "DELETE" })
          )
        );
      }
    } catch (err) {
      console.error("Failed to clear canvas on reset:", err);
    }
  }, [setMessages]);

  return <ExcalidrawCanvas onReset={handleReset} />;
}

export default function Home() {
  return (
    <div style={{ width: "100vw", height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Animated background layer */}
      <div className="app-background" />

      {/* Header */}
      <header className="app-header">
        <div className="logo-icon">🏗️</div>
        <h1>ArchDraw AI</h1>
        <span className="badge">Powered by CopilotKit + Excalidraw MCP</span>
      </header>

      <DefaultToolRenderer />
      <CopilotSidebar
        defaultOpen={true}
        instructions={`You are an architecture diagram assistant. Help users create diagrams on the Excalidraw canvas.

You MUST follow this exact workflow for EVERY user prompt:

## Step 1 — Thoughts
Start by writing a "**Thoughts**" section. Analyze the user's request, identify the key components, services, connections, and data flows. Explain your reasoning and design decisions briefly.

## Step 2 — Mermaid Diagram
Write a complete Mermaid diagram in a fenced code block (\`\`\`mermaid). Use subgraphs to group related components. Use appropriate shapes: rectangles for services, cylinders [( )] for databases, diamonds { } for decisions, round-edges for queues.

## Step 3 — Steps Breakdown
Write a numbered "**Steps**" section listing every event/interaction in the architecture as clear steps. For example:
1. User sends request to Load Balancer
2. Load Balancer forwards to Web Server
3. Web Server calls API Gateway
...and so on.

## Step 4 — Render
Call create_from_mermaid with the Mermaid syntax to render the diagram on the canvas. Then ALWAYS call set_viewport with scrollToContent=true to auto-fit the diagram in view.

---

ALWAYS use create_from_mermaid for structured, well-laid-out diagrams.
For updates, call clear_canvas first, then render the new Mermaid diagram.
Use subgraphs to group related components.

IMPORTANT: After EVERY create_from_mermaid, batch_create_elements, or any tool that adds/modifies elements on the canvas, ALWAYS call set_viewport with scrollToContent=true to auto-fit the diagram in view. This ensures the user can always see the full diagram. The frontend adds padding automatically, so just use scrollToContent=true.`}
        suggestions={[
          {
            title: "☁️ Cloud Architecture",
            message: "Create a cloud architecture diagram with a load balancer, 3 web servers, an API gateway, a message queue, and a database cluster",
          },
          {
            title: "🔄 CI/CD Pipeline",
            message: "Design a CI/CD pipeline diagram showing: GitHub repo → build stage → unit tests → Docker build → staging deploy → integration tests → production deploy",
          },
          {
            title: "🧩 Microservices",
            message: "Draw a microservices architecture with an API gateway, auth service, user service, order service, notification service, and a shared PostgreSQL database",
          },
        ]}
        labels={{
          title: "Architecture Diagram Generator",
          initial: "Describe the architecture diagram you'd like to create, or pick a sample below:",
        }}
      />

      {/* Canvas with styled container */}
      <div className="canvas-container">
        <CanvasWithReset />
      </div>
    </div>
  );
}
