FROM ghcr.io/astral-sh/uv:python3.13-trixie-slim
WORKDIR /app/ml
COPY ml/pyproject.toml ml/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project --no-cache
COPY ml/src/ src/
RUN uv sync --locked --no-dev --no-cache
ENV PATH="/app/ml/.venv/bin:$PATH" PYTHONDONTWRITEBYTECODE=1
USER 10001:10001
CMD ["python", "-m", "earthbe_ml.forecast", "--every-hour"]
