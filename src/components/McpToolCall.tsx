"use client";

import * as React from "react";

interface ToolCallProps {
  status: "complete" | "inProgress" | "executing";
  name?: string;
  args?: Record<string, unknown>;
  result?: Record<string, unknown> | string | null;
}

// Human-readable labels and icons for MCP tool names
const TOOL_META: Record<string, { icon: string; label: string; verb: string }> = {
  create_rectangle: { icon: "▭", label: "Rectangle", verb: "Creating rectangle" },
  create_ellipse: { icon: "⬭", label: "Ellipse", verb: "Creating ellipse" },
  create_diamond: { icon: "◇", label: "Diamond", verb: "Creating diamond" },
  create_text: { icon: "T", label: "Text", verb: "Adding text" },
  create_arrow: { icon: "→", label: "Arrow", verb: "Drawing arrow" },
  create_line: { icon: "─", label: "Line", verb: "Drawing line" },
  create_freedraw: { icon: "✎", label: "Freedraw", verb: "Drawing freehand" },
  create_image: { icon: "🖼", label: "Image", verb: "Adding image" },
  update_element: { icon: "✏️", label: "Update", verb: "Updating element" },
  delete_element: { icon: "🗑", label: "Delete", verb: "Removing element" },
  delete_all_elements: { icon: "🧹", label: "Clear All", verb: "Clearing canvas" },
  get_elements: { icon: "📋", label: "Get Elements", verb: "Reading elements" },
  get_element_by_id: { icon: "🔍", label: "Get Element", verb: "Finding element" },
  move_element: { icon: "↔", label: "Move", verb: "Moving element" },
  resize_element: { icon: "⤡", label: "Resize", verb: "Resizing element" },
  group_elements: { icon: "⊞", label: "Group", verb: "Grouping elements" },
  ungroup_elements: { icon: "⊟", label: "Ungroup", verb: "Ungrouping" },
  duplicate_element: { icon: "❐", label: "Duplicate", verb: "Duplicating element" },
  set_canvas_background: { icon: "🎨", label: "Background", verb: "Setting background" },
  export_canvas: { icon: "📤", label: "Export", verb: "Exporting canvas" },
  import_mermaid: { icon: "🧜", label: "Mermaid Import", verb: "Importing Mermaid diagram" },
  import_from_json: { icon: "📥", label: "JSON Import", verb: "Importing from JSON" },
  get_canvas_info: { icon: "ℹ️", label: "Canvas Info", verb: "Reading canvas info" },
  lock_element: { icon: "🔒", label: "Lock", verb: "Locking element" },
  unlock_element: { icon: "🔓", label: "Unlock", verb: "Unlocking element" },
  set_element_style: { icon: "🎨", label: "Style", verb: "Styling element" },
  set_viewport: { icon: "🎯", label: "Fit View", verb: "Centering diagram" },
};

function getToolMeta(name: string) {
  if (TOOL_META[name]) return TOOL_META[name];
  // Fallback: humanize the tool name
  const label = name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { icon: "⚙️", label, verb: label };
}

function formatValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val;
  return JSON.stringify(val, null, 2);
}

/** Extract a short summary from args for the activity line */
function argsSummary(name: string, args?: Record<string, unknown>): string {
  if (!args) return "";
  const parts: string[] = [];

  // Show key identifying info based on common arg patterns
  if (args.text && typeof args.text === "string") {
    parts.push(`"${(args.text as string).slice(0, 40)}"`);
  }
  if (args.label && typeof args.label === "string") {
    parts.push(`"${(args.label as string).slice(0, 40)}"`);
  }
  if (args.mermaid_syntax && typeof args.mermaid_syntax === "string") {
    const lines = (args.mermaid_syntax as string).split("\n").length;
    parts.push(`${lines} lines of Mermaid`);
  }
  if (args.x !== undefined && args.y !== undefined) {
    parts.push(`at (${args.x}, ${args.y})`);
  }
  if (args.width !== undefined && args.height !== undefined) {
    parts.push(`${args.width}×${args.height}`);
  }
  if (args.color && typeof args.color === "string") {
    parts.push(args.color as string);
  }
  if (args.element_id && typeof args.element_id === "string") {
    parts.push(`#${(args.element_id as string).slice(0, 8)}`);
  }

  return parts.length > 0 ? ` — ${parts.join(", ")}` : "";
}

export default function McpToolCall({ status, name = "", args, result }: ToolCallProps) {
  const [expanded, setExpanded] = React.useState(false);
  const meta = getToolMeta(name);
  const summary = argsSummary(name, args);

  const statusConfig = {
    inProgress: {
      color: "#d97706",
      bg: "#fef3c7",
      border: "#fbbf24",
      label: "Preparing…",
      pulse: true,
    },
    executing: {
      color: "#4f46e5",
      bg: "#e0e7ff",
      border: "#818cf8",
      label: "Running…",
      pulse: true,
    },
    complete: {
      color: "#059669",
      bg: "#d1fae5",
      border: "#6ee7b7",
      label: "Done",
      pulse: false,
    },
  }[status] || {
    color: "#6b7280",
    bg: "#f3f4f6",
    border: "#d1d5db",
    label: status,
    pulse: false,
  };

  return (
    <div
      style={{
        background: statusConfig.bg,
        border: `1.5px solid ${statusConfig.border}`,
        borderRadius: 10,
        padding: "10px 14px",
        marginBottom: 6,
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: 13,
        transition: "all 0.3s ease",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Main action row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          cursor: "pointer",
        }}
        onClick={() => setExpanded(!expanded)}
      >
        {/* Icon */}
        <span
          style={{
            fontSize: 16,
            width: 30,
            height: 30,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 7,
            background: `${statusConfig.border}`,
            flexShrink: 0,
          }}
        >
          {meta.icon}
        </span>

        {/* Action text */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontWeight: 700, color: "#1e293b", fontSize: 13 }}>
              {status === "complete" ? meta.label : meta.verb}
            </span>
            <span
              style={{
                fontSize: 11,
                color: "#475569",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontWeight: 500,
              }}
            >
              {summary}
            </span>
          </div>
        </div>

        {/* Status indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: statusConfig.color,
            }}
          >
            {statusConfig.label}
          </span>
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              background: statusConfig.color,
              display: "inline-block",
              animation: statusConfig.pulse ? "mcpPulse 1.5s ease-in-out infinite" : "none",
              boxShadow: statusConfig.pulse ? `0 0 8px ${statusConfig.color}` : "none",
            }}
          />
        </div>

        {/* Expand chevron */}
        <span
          style={{
            fontSize: 10,
            color: "#334155",
            transition: "transform 0.2s",
            transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
            fontWeight: 700,
          }}
        >
          ▼
        </span>
      </div>

      {/* Expandable details */}
      {expanded && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 10,
            borderTop: `1px solid ${statusConfig.border}`,
          }}
        >
          {args && Object.keys(args).length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "#64748b",
                  marginBottom: 4,
                }}
              >
                Parameters
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "auto 1fr",
                  gap: "3px 10px",
                  fontSize: 12,
                }}
              >
                {Object.entries(args).map(([key, val]) => (
                  <React.Fragment key={key}>
                    <span style={{ color: "#4f46e5", fontFamily: "monospace", fontWeight: 600 }}>
                      {key}
                    </span>
                    <span
                      style={{
                        color: "#1e293b",
                        fontFamily: "monospace",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: 250,
                        fontWeight: 500,
                      }}
                      title={formatValue(val)}
                    >
                      {typeof val === "string"
                        ? val.length > 60
                          ? val.slice(0, 60) + "…"
                          : val
                        : JSON.stringify(val)}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {status === "complete" && result != null && (
            <div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "#64748b",
                  marginBottom: 4,
                }}
              >
                Result
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: 8,
                  borderRadius: 6,
                  background: "#1e293b",
                  color: "#67e8f9",
                  fontSize: 11,
                  fontFamily: "monospace",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  maxHeight: 150,
                  overflow: "auto",
                  fontWeight: 500,
                }}
              >
                {formatValue(result)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Pulse animation */}
      <style>{`
        @keyframes mcpPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }
      `}</style>
    </div>
  );
}
