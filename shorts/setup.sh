#!/bin/bash
# One-time setup in a fresh cloud session (run from shorts/): node deps + OmniVoice venv at ~/ov + model download.
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-audit --no-fund
python3 -c "import numpy" 2>/dev/null || pip install numpy
if [ ! -x ~/ov/bin/python ]; then
  python3 -m venv ~/ov
  ~/ov/bin/pip install -q omnivoice==0.2.1 soundfile
fi
HF_HUB_DISABLE_XET=1 ~/ov/bin/python -c "from huggingface_hub import snapshot_download as s; s('k2-fsa/OmniVoice')"
echo "setup ok. voice: HF_HUB_DISABLE_XET=1 HF_HUB_OFFLINE=1 setsid nohup ~/ov/bin/python voice_ov.py <ep> > <ep>/voice.log 2>&1 &"
