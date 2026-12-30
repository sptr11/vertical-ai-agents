# Vertical AI Agents

[Explore the map](https://sptr11.github.io/vertical-ai-agents/) · [Read the brief](https://sptr11.github.io/vertical-ai-agents/brief.html) · [Compare funding](https://sptr11.github.io/vertical-ai-agents/brief.html#funding) · [Download the CSV](https://sptr11.github.io/vertical-ai-agents/ai-at-work.csv)

The December 2026 sample covers 133 startups in nine industries and 12 that work across industries. Group the companies by industry, primary task, responsibility or business model. Each stop opens a profile with a description, financing notes and a reference where available.

[![Vertical AI Agents market map](site/preview.png)](https://sptr11.github.io/vertical-ai-agents/)

## Data and limits

The map draws on a Gemini Deep Research directory compiled December 28, 2026. The selection includes companies that have since been acquired. The categories describe this sample only. The company claims, financing notes and reference links have not been independently verified. Six references appear to describe a different company. The profiles and CSV flag those cases and omit the links.

The funding chart uses one round per eligible company. It takes the largest exact USD amount for a year-specific individual round in the directory from 2024 through 2026. It excludes ranges, lower bounds, cumulative totals, and unclear or mismatched references. The CSV includes amounts and exclusion reasons. These selected rounds do not measure total investment.

## Running locally

Open [site/index.html](site/index.html) or run the following command and visit http://127.0.0.1:8347/.

```sh
python3 -m http.server 8347 --directory site --bind 127.0.0.1
```

The static site has no runtime dependencies. Run `python3 scripts/check.py` to check the directory and CSV. With Playwright and Chromium installed, run `node tests/check.cjs` for browser tests. GitHub Actions checks the files and publishes the site directory to GitHub Pages on pushes to main.

The visual design draws on the lines and stations in John Walley’s [d3-tube-map](https://github.com/johnwalley/d3-tube-map). This project uses its own layout code and artwork.

Research by [Sumit Suman](https://sptr11.github.io/research/).
