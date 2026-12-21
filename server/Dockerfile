# 人纪经方知识库 · 单容器镜像（仅依赖 Python 标准库）
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    HOST=0.0.0.0 \
    PORT=8080

WORKDIR /app

# 仅拷贝运行所需文件；ADMIN_PASSWORD.txt、backups、__pycache__ 不进镜像
COPY server.py start.sh ./
COPY scripts/import_data.py ./scripts/
COPY web/ ./web/
COPY db/kb.sqlite ./db/kb.sqlite

RUN useradd --create-home --uid 10001 renji \
    && mkdir -p /app/backups \
    && chmod +x /app/start.sh \
    && chown -R renji:renji /app
USER renji

EXPOSE 8080
VOLUME ["/app/db", "/app/backups"]

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD python3 -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8080/api/health', timeout=2).status==200 else 1)"

CMD ["./start.sh"]
