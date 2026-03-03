# 🔮 Future Improvements & Ideas

> If we had more time, here's what we would build next. This document captures the creative vision for where this project could go.

---

## 🎯 Top 3 Enhancements

### 1. Diagram Version History & Undo/Redo

**What:** A timeline sidebar showing every version of the diagram, with the ability to scrub back and forth through changes, branch off from any point, and compare versions side-by-side.

**Why:** Currently, once the AI modifies a diagram, the previous state is lost. Users should be able to say *"Actually, go back to the version before you added the message queue"* and have the diagram roll back instantly.

**How:** Use the MCP server's `snapshot_scene` / `restore_snapshot` tools combined with a local version store. Each tool call would auto-snapshot before executing, creating a linked list of diagram states.

**Persistent Storage:** Additionally, each diagram version would be saved as a `.excalidraw` JSON file (via `export_scene`) to a persistent storage layer — either local disk, a database, or cloud storage (S3, etc.). This enables:
- **Save & Load** — Users can save their current diagram to a named JSON file and reload it in a future session, picking up exactly where they left off.
- **Project Library** — A gallery of saved diagrams the user can browse, open, and continue editing.
- **Share via JSON** — Export and import diagram JSON files to share with teammates who can load them into their own canvas.
- **Auto-save** — Periodically persist the canvas state so work is never lost, even if the browser crashes.

The JSON format from `export_scene` contains the full element tree (shapes, arrows, text, positions, styles, groups) — making it a complete, portable, human-readable representation that can be version-controlled in git alongside code.

---

### 2. Multi-User Collaborative Editing

**What:** Multiple users viewing and editing the same diagram simultaneously, with live cursors, presence indicators, and concurrent AI interactions.

**Why:** Architecture diagrams are inherently collaborative — teams design systems together. Having a shared canvas where one person can ask the AI to add a service while another drags an arrow would be transformative.

**How:** The Excalidraw canvas server already supports WebSocket connections. Adding a collaboration layer with CRDT-based conflict resolution (using something like Yjs) would enable real-time multi-user editing. Each user could have their own CopilotKit chat session contributing to the same canvas.

---

### 3. Diagram-to-Code Generation

**What:** After creating an architecture diagram, users click "Generate Code" and get a scaffolded project structure — Dockerfiles, Kubernetes manifests, Terraform configs, or boilerplate service code — based on the diagram.

**Why:** The diagram contains rich semantic information (service names, connections, databases, queues). Translating this into starter code bridges the gap between design and implementation.

**How:** Use `describe_scene` to extract a structured representation of the diagram, feed it to GPT-4o with a code generation prompt, and output files to a downloadable ZIP or directly to a GitHub repo via CopilotKit actions.

---

### 4. Mid-Generation Stop & Course Correction

**What:** The ability to stop diagram generation mid-way — while the AI is still placing elements or rendering a Mermaid diagram — and immediately correct the direction. For example, the user sees the AI starting to draw a monolithic architecture and says *"Stop — make it event-driven instead"*, and the AI halts, keeps what's useful, discards the rest, and pivots in real time.

**Why:** Currently, once a `create_from_mermaid` or `batch_create_elements` call is dispatched, users must wait for it to fully complete before they can intervene. On complex diagrams this can take several seconds — and if the AI misunderstood the intent, that's wasted time and a canvas full of wrong elements to clean up. Real-time course correction makes the experience feel truly collaborative, like pair-designing with a human.

**How:**
- **Stop button:** Use CopilotKit's `onStopGeneration` callback to abort the in-flight LLM stream and cancel pending MCP tool calls before they execute.
- **Partial rollback:** Before each tool call, auto-snapshot the canvas state using `snapshot_scene`. On stop, offer the user a choice: *"Keep what's been drawn so far?"* or *"Roll back to before this generation started?"* using `restore_snapshot`.
- **Context preservation:** When the user provides a correction, prepend the partial diagram state (via `describe_scene`) to the new prompt so the AI understands what's already on the canvas and builds from there instead of starting over.
- **Real-time nuance changes:** Support interrupting with refinements like *"Actually, use Redis instead of RabbitMQ for the queue"* — the AI would identify the relevant element, swap it (update label, connections, shape), and continue generating the rest of the diagram without restarting.

This transforms the interaction from a request-response loop into a **live, steerable generation** — closer to how a human architect would sketch on a whiteboard while listening to feedback.

---

*This document is a living vision. Contributions and suggestions are welcome!*
