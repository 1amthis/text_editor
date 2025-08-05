#!/bin/bash

# Kill any existing server process
pkill -f "node server.js" 2>/dev/null || true

# Wait a moment
sleep 1

# Start the server
echo "Starting LLM Text Editor server..."
node server.js