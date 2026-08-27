.PHONY: setup data frontend dev build test clean

# ── Setup ──────────────────────────────────────────────
setup: setup-python setup-frontend

setup-python:
	python3 -m venv .venv
	.venv/bin/pip install -e ".[dev]"

setup-frontend:
	cd frontend && npm install

# ── Data pipeline ──────────────────────────────────────
data:
	.venv/bin/python src/pipeline/fetch_and_process.py

# ── Frontend ───────────────────────────────────────────
dev:
	cd frontend && npm run dev

build:
	cd frontend && npm run build

# ── Tests ──────────────────────────────────────────────
test:
	.venv/bin/pytest tests/ -v

typecheck:
	cd frontend && npx tsc --noEmit

# ── Clean ──────────────────────────────────────────────
clean:
	rm -rf data/raw data/processed/*.json
	rm -rf frontend/dist
