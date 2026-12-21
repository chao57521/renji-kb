#!/usr/bin/env bash
# 人纪经方知识库 · 一键启动脚本
# 用法：./start.sh            （默认 0.0.0.0:8080）
#      PORT=9000 ./start.sh  （自定义端口）
set -euo pipefail
cd "$(dirname "$0")"

PY="${PYTHON:-python3}"
if ! command -v "$PY" >/dev/null 2>&1; then
  echo "[renji] 未找到 python3，请先安装 Python 3.9 及以上版本" >&2
  exit 1
fi

if [ ! -f db/kb.sqlite ]; then
  echo "[renji] 未找到 db/kb.sqlite，尝试从 ../renji-kb/data 重新导入…"
  if [ -f scripts/import_data.py ] && [ -d ../renji-kb/data ]; then
    "$PY" scripts/import_data.py
  else
    echo "[renji] 找不到原始数据目录 ../renji-kb/data，无法自动导入；请把 kb.sqlite 放到 db/ 目录。" >&2
    exit 1
  fi
fi

exec "$PY" server.py "$@"
