# BuLLM

One repo, three apps, each self-contained in its folder with its own package.json:

- **BAM_UI/** - the BAM workbench (from the BAM_UI repo, main branch)
- **BuLLMind_Masters/** - the Masters app (from the BuLLMind_Masters repo, main branch)
- **Admin/** - the Admin app (from the Admin repo, main branch)

Each app runs on its own, same as before: `cd <folder> && npm install && npm run dev`.
BAM is on port 5174, Masters on 5173, Admin on 5180. The Shift menu jumps between the ports by itself.

## Host all three as one site (BAM at /, Masters at /masters, Admin at /admin)

One command, no installs beyond Node 18+:

```
node host.mjs
```

Then open http://localhost:8080. `node host.mjs build` only assembles the `hosted/` folder - upload that
folder to any static host (Netlify drop, Vercel, company server). On Vercel, connect this repo with the
project root set to the repository root: the included `vercel.json` builds and routes everything.
Each app's full commit history is preserved in this repo.
