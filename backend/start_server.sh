#!/bin/bash
# Startup script for the backend server

cd "$(dirname "$0")"

# Activate virtual environment
source venv/bin/activate

# Verify we're using the correct Python
echo "Using Python: $(which python)"
echo "Python version: $(python --version)"

# Start the server
python run.py
