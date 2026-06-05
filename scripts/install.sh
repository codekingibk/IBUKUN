#!/bin/bash
set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}Installing IBUKUN...${NC}"

# Check for Python 3.11+
if command -v python3.11 &> /dev/null; then
    PYTHON=python3.11
elif command -v python3.12 &> /dev/null; then
    PYTHON=python3.12
elif command -v python3 &> /dev/null; then
    PY_VER=$(python3 -c "import sys; print(sys.version_info.minor)")
    if [ "$PY_VER" -ge 11 ]; then
        PYTHON=python3
    else
        echo -e "${RED}Python 3.11+ required. Install from https://python.org${NC}"
        exit 1
    fi
else
    echo -e "${RED}Python not found. Install Python 3.11+ from https://python.org${NC}"
    exit 1
fi

echo -e "Using: $PYTHON ($($PYTHON --version))"

# Create directories
mkdir -p ~/.ibukun/skills ~/.ibukun/plugins ~/.ibukun/mcp/servers

# Check for uv (faster installer)
if command -v uv &> /dev/null; then
    echo "Using uv for installation..."
    uv pip install -e ".[full]"
else
    echo "Using pip for installation..."
    $PYTHON -m pip install -e ".[full]" --quiet
fi

# Test QasimDev free API
echo -e "\n${YELLOW}Testing QasimDev Free API (default provider)...${NC}"
if $PYTHON -c "
import urllib.request, json, sys
try:
    req = urllib.request.Request(
        'https://api.qasimdev.dpdns.org/api/ai/chat?apiKey=qasim-dev&query=hello',
        headers={'User-Agent': 'ibukun/1.0'}
    )
    with urllib.request.urlopen(req, timeout=10) as r:
        data = json.loads(r.read())
    print('QasimDev response received')
    sys.exit(0)
except Exception as e:
    print(f'Error: {e}')
    sys.exit(1)
" 2>&1; then
    echo -e "${GREEN}✓ QasimDev API: Connected (free provider ready)${NC}"
else
    echo -e "${YELLOW}⚠ QasimDev API not reachable (will work when internet available)${NC}"
fi

echo -e "\n${GREEN}✅ IBUKUN installed successfully!${NC}"
echo -e "Run '${YELLOW}ibukun${NC}' to start chatting"
echo -e "Run '${YELLOW}ibukun doctor${NC}' to verify all providers"
echo -e "Run '${YELLOW}ibukun model list${NC}' to see available models"
