#!/usr/bin/env bash

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)" || exit 1
cd "$SCRIPT_DIR" || exit 1

clear

echo "[INFO] Watchdog initialized."
echo "[INFO] Monitoring PayRespects..."
echo "[INFO] Working directory: $SCRIPT_DIR"
echo ""

while true; do
    echo "[$(date '+%H:%M:%S')] [START] Starting PayRespects..."
    echo ""

    npm start
    EXIT_CODE=$?

    echo ""
    echo "[$(date '+%H:%M:%S')] [STOP] PayRespects has stopped."
    echo "[$(date '+%H:%M:%S')] [INFO] Exit code: $EXIT_CODE"
    echo "[$(date '+%H:%M:%S')] [INFO] Restarting in 3 seconds..."
    echo ""

    sleep 3
done