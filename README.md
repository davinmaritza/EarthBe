<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/earthbe-horizontal-reversed.svg">
    <img src="docs/brand/earthbe-horizontal-color.svg" alt="EarthBe" width="360">
  </picture>
</h1>

**Earthquake probability for Indonesia, told as a 3D story and backed by published scores.**

![Rust](https://img.shields.io/badge/API-Rust-b23a0e)
![Python](https://img.shields.io/badge/model-Python%20%2B%20LightGBM-1f5f6b)
![Svelte](https://img.shields.io/badge/web-SvelteKit-f0803c)
![Three.js](https://img.shields.io/badge/3D-Three.js-211d18)

[Live site](https://earthbe.seinsui.cv) · [Demo video (71 s)](https://earthbe.seinsui.cv/demo.mp4)

![EarthBe opening screen: a floating block of earth beside the words "Beneath us, the earth is never still."](docs/images/story.jpg)

</div>

EarthBe is a website that shows how likely a magnitude 5 or larger earthquake is in each part of Indonesia over the next 7 and 30 days. Visitors scroll through a short story about the Earth's crust, then explore the data on a globe, a 2D map, or a sortable table.

> [!IMPORTANT]
> EarthBe shows probabilities. It does not predict earthquakes and does not issue warnings. For official information in Indonesia, follow [BMKG](https://www.bmkg.go.id).

## Features

- **A scroll-driven 3D story** that splits a block of crust, slips a fault, and reassembles the pieces into a globe.
- **Probabilities for 912 cells** of one degree each, always shown next to the long-term average for the same cell.
- **Recent earthquakes** from the USGS catalog, checked every minute.
- **A method page** with the data, scores, reliability diagrams, and limits of the model.
- **Indonesian and English** versions of every page.
- **Works without 3D.** A 2D map and a full data table appear when WebGL is unavailable, and the map can be used with a keyboard alone.

| The map | The story |
|---|---|
| ![Globe with probability cells, the cell table, and details for one cell](docs/images/map.jpg) | ![A block of crust cut by a fault that has just slipped](docs/images/fault.jpg) |

## How good is the model?

Only slightly better than the long-term average, and the site says so. The model was trained on data up to 2018 and scored on 2019–2026.

| | 7 days | 30 days |
|---|---|---|
| Brier score improvement over the long-term average | 1.3% | 0.9% |
| 95% uncertainty range | 0.1% to 2.9% | 0.2% to 1.7% |

High probabilities tend to be too high: 30-day forecasts above 40% averaged 55%, while earthquakes followed in 43% of those cases. The site falls back to long-term statistics, clearly labeled, for any period where the model does not beat them.

![Reliability diagrams comparing forecast and observed probabilities for 7 and 30 days](docs/images/method.jpg)

## Architecture

```mermaid
flowchart LR
  USGS[USGS catalog] --> ML[Python: training and hourly forecast]
  ML --> FILE[models/forecast.json]
  FILE --> API[Rust API with Axum and SQLite]
  USGS -->|every 60 seconds| API
  API --> WEB[Static SvelteKit site with Three.js]
```

| Folder | Contents |
|---|---|
| [`web/`](web/) | SvelteKit site, Three.js scenes, and both languages |
| [`backend/`](backend/) | Rust API and USGS ingestion |
| [`ml/`](ml/) | Model training, scoring, and the forecast command |
| [`models/`](models/) | Trained models and their scores |
| [`fixtures/`](fixtures/) | Shared sample data for tests |
| [`docs/`](docs/) | Requirements, design, and test plan, in Indonesian |

## Getting started

You need [Rust](https://rustup.rs), [uv](https://docs.astral.sh/uv/) with Python 3.13, and [Node.js](https://nodejs.org) with [pnpm](https://pnpm.io). No API keys are required.

**1. Download the earthquake catalog.** This is needed once.

```sh
cd ml
uv run python -m earthbe_ml.catalog
```

**2. Calculate the probabilities.** Leave this running to refresh them every hour. The site marks them as outdated after three hours.

```sh
cd ml
uv run python -m earthbe_ml.forecast --every-hour
```

**3. Start the API** from the project root, in a second terminal. It listens on `http://127.0.0.1:8080`.

```sh
cargo run --manifest-path backend/Cargo.toml -p earthbe-api
```

**4. Start the website** in a third terminal, then open `http://localhost:5173/en`.

```sh
cd web
pnpm install
pnpm dev
```

Trained models are included, so training is optional. To retrain, run `uv run python -m earthbe_ml.train` in `ml/`. Configuration is described in the [technical specification](docs/TECH_SPEC.md).

## Testing

| Folder | Command | Covers |
|---|---|---|
| `backend/` | `cargo test` | Grid, ingestion, storage, and API |
| `ml/` | `uv run pytest` | Features, data leakage, scoring, and export |
| `web/` | `pnpm test` and `pnpm check` | Logic, translations, and types |
| `web/` | `pnpm build`, then `pnpm test:e2e` | Keyboard use, accessibility, and no-WebGL mode. Requires Chrome |

## Performance

Measured on the development laptop on 2 January 2027 from a production build.

| Measure | Result | Target |
|---|---|---|
| Largest Contentful Paint, emulated slow phone | 1.0 s | 2.5 s |
| Initial JavaScript, gzip | 59 KB | 100 KB |
| 3D module, gzip, loaded later | 196 KB | 300 KB |
| Frame rate, story and globe | 57 and 60 fps | 60 fps |
| API response time, p95 | 10 ms | 50 ms |
| API memory | 26 MB | 100 MB |

Physical phones, Firefox, and Safari have not been tested yet.

## Status

The first version is complete and has not been released. Next steps include running the model inside the Rust backend, comparing it with the ETAS aftershock model, and adding a public track record. See the [roadmap](docs/TODO.md).

## Credits and license

Earthquake data comes from the [USGS Earthquake Catalog](https://earthquake.usgs.gov/fdsnws/event/1/) and coastlines from [Natural Earth](https://www.naturalearthdata.com/). Fonts and libraries are listed in [ATTRIBUTION.md](ATTRIBUTION.md).

No license has been chosen for the code yet, so all rights are reserved.
