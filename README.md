# Chessboxing Ranking

This is a web application for chessboxing ranking.

## Live Version

This project is hosted on GitHub Pages. You can view the live page here: 
[https://Lassolas.github.io/chessboxing_ranking/](https://Lassolas.github.io/chessboxing_ranking/)


## Chessboxing clock

The chess clock for bouts now lives in its own repository: [Lassolas/chessboxing_pendule](https://github.com/Lassolas/chessboxing_pendule) ([live](https://lassolas.github.io/chessboxing_pendule/)). `/pendule/` here only redirects there.

## How the probabilities work

See [docs/probability-model.md](docs/probability-model.md) for the fight model, the star rating, assumptions, limitations and future work.

## Official weights, validation and export

| Where | What |
|---|---|
| [model/weights.json](model/weights.json) | The official, versioned weights: the only place they are defined |
| [model/README.md](model/README.md) | **How to change the weights** (version, changelog, validation) |
| [model/CHANGELOG.md](model/CHANGELOG.md) | History of the weight versions and their scores |
| [validation/](validation/) | How the model is validated on real fights; the data and the report are private (chessboxing_scores repo) |
| [export/chessboxing_model.js](export/chessboxing_model.js) | Self-contained copy of the model and stars for other projects |

## Checking the model

`npm test` runs the expert test set (`tests/expert-cases.json`), checks that the
validation report matches the current weights and data, and that the export gives
exactly the site's results. It also runs on GitHub on every push and before each
deployment.

- `npm run validate`: replay all real results with the current weights and rewrite `report.md` of the private validation data (chessboxing_scores repo).
- `npm run export`: rebuild `export/chessboxing_model.js` from `model/weights.json`.

## How to launch the page

1. **Install dependencies** (if you haven't already):
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the URL provided in the terminal (usually `http://localhost:5173`).

## Building for production

To build the project for production, run:
```bash
npm run build
```

To preview the production build, run:
```bash
npm run preview
```
