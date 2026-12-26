# New-Era-Research (Pure Cluster-SSG + Cluster Backend)

An open-access academic research journal built 100% with **Cluster-SSG** and a **pure Cluster HTTP/1.1 backend** (replacing the Astro + Node.js stack with zero external runtime dependencies).

## Architecture

- **Static Site (`site/` + `cluster-site.toml`):** Built by `cluster-ssg` into `dist/` (34 HTML pages, 18 `.clb` binary bundles, `sitemap.xml`, `feed.xml`, `atom.xml`, and `search-index.json` in ~50–60 ms).
- **Pure Cluster Backend (`server/main.cl` -> `bin/research-server`):** Compiled with `cl build server/main.cl --llvm -O3 -o bin/research-server` (103 KB native binary). Serves `dist/` and provides REST APIs:
  - `GET /api/health` — Backend status & engine info
  - `GET /api/articles` — Published research articles JSON index
  - `GET /api/authors` — Verified author registry
  - `GET /api/stats` — Live journal & submission counters
  - `POST /api/submit` — `multipart/form-data` manuscript upload handler persisting files & `metadata.json` under `submissions/`

## Quick Start

```bash
# 1. Build static site (Cluster-SSG v2.0)
cl ssg build --clean

# 2. Preview with Cluster-SSG's built-in localhost live-reload dev server
cl ssg serve --port 3000

# OR start the pure Cluster web & submission server (includes /api/* + multipart upload)
./bin/research-server --port 8080

# 3. Run the end-to-end verification suite
bash tests/test_site_and_backend.sh
```
