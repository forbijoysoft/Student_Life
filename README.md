# Student Life

Run `npm ci` and `npm run dev` with Node 24 and open the localhost URL. Build with `npm run build`. After building, `npm test` runs the smoke test in installed Microsoft Edge.

## GitHub and Vercel

Create an empty GitHub repository. From this directory run:

```sh
git add .
git commit -m "Build Student Life"
git remote add origin https://github.com/YOUR_USERNAME/student-life.git
git push -u origin main
```

Import the repository into Vercel as a Vite project. Use the repository root, build command `npm run build`, and output directory `dist`. No API keys required.

## Your library

Four sample subjects with short notes appear on first launch. Create subject folders at the library root and chapter folders inside them. Use the three dots to move, rename or trash items.

IndexedDB stores materials and chat per browser profile and origin. Each deployment URL has separate storage. Use Settings to export a ZIP before switching URLs or clearing site data. Restore replaces the current library. Keep backups private and only restore your own archives.

PDF viewing uses the browser viewer. Open PDF launches the original in a new tab. PPT and PPTX files appear as static slides with navigation and zoom. Fonts, animations, and complex layouts may differ from PowerPoint. Use Original to download the untouched file for desktop viewing. AI reads extracted text only. Scans require external OCR.

The first AI question downloads Qwen3 1.7B via WebLLM. Use a WebGPU-capable browser with enough GPU memory and a reliable connection. The tutor uses up to four selected excerpts and recent messages. It can miss material or make mistakes. Check answers against your sources.
