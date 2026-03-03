#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# start.sh — One-command launcher for CopilotKit Arch Generator
# Starts: Canvas server, MCP bridge, and Next.js dev server
# ─────────────────────────────────────────────────────────────
set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

log()   { echo -e "${GREEN}[✓]${NC} $1"; }
warn()  { echo -e "${YELLOW}[!]${NC} $1"; }
error() { echo -e "${RED}[✗]${NC} $1"; }
info()  { echo -e "${CYAN}[→]${NC} $1"; }

# Track background PIDs for cleanup
PIDS=()
cleanup() {
  echo ""
  warn "Shutting down all services..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  # Stop canvas container
  docker stop mcp-excalidraw-canvas 2>/dev/null && docker rm mcp-excalidraw-canvas 2>/dev/null || true
  log "All services stopped."
  exit 0
}
trap cleanup SIGINT SIGTERM EXIT

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║   🏗️  CopilotKit Architecture Diagram Generator  ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════╝${NC}"
echo ""

# ─── Pre-flight checks ──────────────────────────────────────

# 1. Check Docker is running
if ! docker info > /dev/null 2>&1; then
  error "Docker is not running. Please start Docker Desktop and try again."
  exit 1
fi
log "Docker is running"

# 2. Check .env.local exists
if [ ! -f .env.local ]; then
  error ".env.local not found!"
  info "Create it by running:  cp .env.example .env.local"
  info "Then add your OPENAI_API_KEY to .env.local"
  exit 1
fi
log ".env.local found"

# 3. Check OPENAI_API_KEY is set
if ! grep -q "^OPENAI_API_KEY=sk-" .env.local 2>/dev/null; then
  error "OPENAI_API_KEY not set in .env.local (must start with sk-)"
  info "Edit .env.local and add:  OPENAI_API_KEY=sk-proj-..."
  exit 1
fi
log "OPENAI_API_KEY is configured"

# 4. Check node_modules
if [ ! -d node_modules ]; then
  info "Installing dependencies..."
  npm install
fi
log "Dependencies installed"

# ─── Step 1: Start Excalidraw Canvas Server ──────────────────

info "Starting Excalidraw Canvas server (Docker)..."

# Remove existing container if any
docker stop mcp-excalidraw-canvas 2>/dev/null && docker rm mcp-excalidraw-canvas 2>/dev/null || true

docker run -d -p 3000:3000 --name mcp-excalidraw-canvas \
  ghcr.io/yctimlin/mcp_excalidraw-canvas:latest > /dev/null

# Wait for canvas to be ready
info "Waiting for canvas server on port 3000..."
for i in $(seq 1 30); do
  if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ 2>/dev/null | grep -q "200"; then
    break
  fi
  sleep 1
done

if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ 2>/dev/null | grep -q "200"; then
  log "Canvas server is up at http://localhost:3000"
else
  error "Canvas server failed to start. Check: docker logs mcp-excalidraw-canvas"
  exit 1
fi

# ─── Step 2: Start MCP SSE Bridge ────────────────────────────

info "Starting MCP bridge (supergateway) on port 8080..."

npx -y supergateway \
  --outputTransport streamableHttp \
  --port 8080 \
  --stdio "docker run -i --rm -e EXPRESS_SERVER_URL=http://host.docker.internal:3000 -e ENABLE_CANVAS_SYNC=true ghcr.io/yctimlin/mcp_excalidraw:latest" \
  > /dev/null 2>&1 &
PIDS+=($!)

# Wait for bridge to be ready
info "Waiting for MCP bridge on port 8080..."
for i in $(seq 1 20); do
  if curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/mcp 2>/dev/null | grep -qE "200|405"; then
    break
  fi
  sleep 1
done

if curl -s -o /dev/null http://localhost:8080/mcp 2>/dev/null; then
  log "MCP bridge is up at http://localhost:8080/mcp"
else
  warn "MCP bridge may still be starting — continuing anyway"
fi

# ─── Step 3: Start Next.js Dev Server ────────────────────────

info "Starting Next.js dev server on port 3001..."
echo ""
echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  All services starting! Open http://localhost:3001 ${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
echo ""
echo -e "  ${CYAN}Canvas:${NC}    http://localhost:3000"
echo -e "  ${CYAN}MCP Bridge:${NC} http://localhost:8080/mcp"
echo -e "  ${CYAN}App:${NC}       http://localhost:3001"
echo ""
echo -e "  Press ${YELLOW}Ctrl+C${NC} to stop all services"
echo ""

# Run Next.js in foreground (keeps terminal attached)
npx next dev --turbopack -p 3001
