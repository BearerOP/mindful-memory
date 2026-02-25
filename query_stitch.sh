#!/bin/bash
API_KEY="AQ.Ab8RN6IYhzjNAtmalZIJ2j5auMAxeC3bpukxEW3gZwAu-10X_g"
URL="https://stitch.googleapis.com/mcp"

# Screen 1
SCREEN1_REQ='{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "get_screen", "arguments": {"projectId": "9732421820396304701", "screenId": "7ea59ba6e8c649268031bca48bc1e6b0"}}}'
curl -s -X POST $URL -H "X-Goog-Api-Key: $API_KEY" -H "Content-Type: application/json" -d "$SCREEN1_REQ" | jq '.' > screen1.json

# Screen 2
SCREEN2_REQ='{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_screen", "arguments": {"projectId": "9732421820396304701", "screenId": "80d752c7d9c4497785a035df7c5a0d94"}}}'
curl -s -X POST $URL -H "X-Goog-Api-Key: $API_KEY" -H "Content-Type: application/json" -d "$SCREEN2_REQ" | jq '.' > screen2.json
