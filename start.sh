#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

if command -v python3 &>/dev/null; then
    python3 start.py
elif command -v python &>/dev/null; then
    python start.py
elif [ -f "backend/venv/bin/python" ]; then
    backend/venv/bin/python start.py
else
    echo "Python not found. Please install Python 3."
    exit 1
fi
