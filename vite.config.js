import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// The real fighter evaluations live only in the private chessboxing_scores
// repo, cloned next to this one. `npm run dev` shows them; a build never
// contains them, so the deployed site keeps the public src/fighters.js list.
const EVALUATIONS = fileURLToPath(new URL('../chessboxing_scores/data/manual_evaluations.json', import.meta.url))

export default defineConfig(({ command }) => ({
  // This ensures assets are linked with relative paths (e.g. ./assets/...)
  // which is necessary for GitHub Pages when hosting in a sub-directory like /chessboxing_ranking/
  base: './',
  define: {
    __PRIVATE_FIGHTERS__: JSON.stringify(
      command === 'serve' && existsSync(EVALUATIONS) ? JSON.parse(readFileSync(EVALUATIONS, 'utf8')) : null),
  },
  plugins: [{
    // Restart the dev server when the evaluations change (e.g. after a Save).
    name: 'reload-private-evaluations',
    configureServer(server) {
      if (!existsSync(EVALUATIONS)) return
      server.watcher.add(EVALUATIONS)
      server.watcher.on('change', file => { if (file === EVALUATIONS) server.restart() })
    },
  }],
}))
