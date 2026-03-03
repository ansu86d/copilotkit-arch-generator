"use client";

import { useRef, useState, useCallback, useEffect } from "react";

const CANVAS_URL = process.env.NEXT_PUBLIC_EXCALIDRAW_CANVAS_URL || "http://localhost:3000";

export default function ExcalidrawCanvas({ onReset }: { onReset?: () => void }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [clearing, setClearing] = useState(false);

  const handleClearCanvas = useCallback(async () => {
    if (clearing) return;
    setClearing(true);
    try {
      // Fetch all elements
      const res = await fetch(`${CANVAS_URL}/api/elements`);
      const data = await res.json();
      if (data.success && data.elements?.length > 0) {
        // Delete each element
        await Promise.all(
          data.elements.map((el: { id: string }) =>
            fetch(`${CANVAS_URL}/api/elements/${el.id}`, { method: "DELETE" })
          )
        );
      }
      // Reload iframe to reflect cleared state
      if (iframeRef.current) {
        iframeRef.current.src = CANVAS_URL;
      }
    } catch (err) {
      console.error("Failed to clear canvas:", err);
    } finally {
      setClearing(false);
    }
  }, [clearing]);

  const handleFitToView = useCallback(async () => {
    try {
      await fetch(`${CANVAS_URL}/api/viewport`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scrollToContent: true, fitPadding: 80 }),
      });
    } catch (err) {
      console.error("Failed to fit viewport:", err);
      // Fallback: reload iframe
      if (iframeRef.current) {
        iframeRef.current.src = CANVAS_URL;
      }
    }
  }, []);

  // Auto-fit: poll for element count changes and center when new elements appear
  const lastElementCountRef = useRef<number>(0);
  const lastFitTimeRef = useRef<number>(0);

  useEffect(() => {
    const POLL_INTERVAL = 2000; // check every 2s
    const FIT_DEBOUNCE = 3000; // don't re-fit within 3s

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${CANVAS_URL}/api/elements`);
        const data = await res.json();
        const currentCount = data.elements?.length ?? 0;
        const prevCount = lastElementCountRef.current;

        // If elements were added (new diagram or modification)
        if (currentCount > 0 && currentCount !== prevCount) {
          const now = Date.now();
          if (now - lastFitTimeRef.current > FIT_DEBOUNCE) {
            lastFitTimeRef.current = now;
            await fetch(`${CANVAS_URL}/api/viewport`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ scrollToContent: true, fitPadding: 80 }),
            });
          }
        }
        lastElementCountRef.current = currentCount;
      } catch {
        // ignore fetch errors
      }
    }, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      {/* Toolbar */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          display: "flex",
          gap: 8,
        }}
      >
        {onReset && (
          <button
            onClick={onReset}
            title="Clear chat and canvas, start fresh"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              border: "none",
              borderRadius: 8,
              background: "#f59e0b",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(245,158,11,0.4), 0 0 0 1px rgba(245,158,11,0.2)",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#d97706";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#f59e0b";
            }}
          >
            <span style={{ fontSize: 15 }}>🔄</span>
            Reset Chat
          </button>
        )}
        <button
          onClick={handleFitToView}
          title="Fit diagram to view"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            border: "none",
            borderRadius: 8,
            background: "#4f46e5",
            color: "#ffffff",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(79,70,229,0.4), 0 0 0 1px rgba(79,70,229,0.2)",
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#4338ca";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "#4f46e5";
          }}
        >
          <span style={{ fontSize: 15 }}>⊞</span>
          Fit to View
        </button>

        <button
          onClick={handleClearCanvas}
          disabled={clearing}
          title="Clear all elements from canvas"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            border: "none",
            borderRadius: 8,
            background: clearing ? "#fca5a5" : "#dc2626",
            color: "#ffffff",
            fontSize: 13,
            fontWeight: 600,
            cursor: clearing ? "wait" : "pointer",
            boxShadow: "0 2px 8px rgba(220,38,38,0.4), 0 0 0 1px rgba(220,38,38,0.2)",
            transition: "all 0.15s ease",
            opacity: clearing ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            if (!clearing) {
              e.currentTarget.style.background = "#b91c1c";
            }
          }}
          onMouseLeave={(e) => {
            if (!clearing) {
              e.currentTarget.style.background = "#dc2626";
            }
          }}
        >
          <span style={{ fontSize: 15 }}>{clearing ? "⏳" : "🗑"}</span>
          {clearing ? "Clearing…" : "Clear Canvas"}
        </button>
      </div>

      <iframe
        ref={iframeRef}
        src={CANVAS_URL}
        style={{
          width: "100%",
          height: "100%",
          border: "none",
          borderRadius: "inherit",
          background: "#121212",
        }}
        title="Excalidraw Canvas"
        allow="clipboard-read; clipboard-write"
      />
    </div>
  );
}
