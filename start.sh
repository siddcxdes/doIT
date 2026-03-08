#!/bin/bash

echo ""
echo "🚀 Starting LearnLaunch..."
echo ""

echo "▶ Backend  → http://localhost:8000"
cd "$(dirname "$0")/backend" && python3 -m uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

sleep 2

echo "▶ Frontend → http://localhost:5173"
cd "$(dirname "$0")/frontend" && npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Both servers running. Press Ctrl+C to stop everything."
echo ""

trap "echo ''; echo 'Shutting down...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM

wait
