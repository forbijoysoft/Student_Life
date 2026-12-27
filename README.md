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

IndexedDB stores materials and chat per browser profile and origin. Use Settings to export a ZIP before switching URLs or clearing site data. Restore replaces the current library. Keep backups private and only restore your own archives.

## Optional Google Drive sync

Open Google Drive in the sidebar for the Google Cloud setup steps. Use the same Google account and OAuth web client on each device. The client ID is public and can optionally be configured through VITE_GOOGLE_CLIENT_ID. Never include a client secret. Access tokens stay in memory. Reconnect after reloading or expiry.

First connection uploads the local library after confirmation. Later connections offer to replace local data with the Drive copy. Export unsynced work first. While connected, wait for Saved to Drive before leaving. Use one device at a time. Version checks pause saves on detected remote changes but simultaneous writes can race. Uploaded originals remain in private Drive app data after local deletion. There is no automatic merge or background sync while closed.

PDF viewing uses the browser viewer. Open PDF launches the original in a new tab. PPT and PPTX files appear as static slides with navigation and zoom. Fonts, animations, and complex layouts may differ from PowerPoint. Use Original to download the untouched file for desktop viewing. AI reads extracted text only. Scans require external OCR.

Online mode uses OpenRouter's free model router. Connect OpenRouter in the tutor panel. The authentication key stays in session storage. Disconnect removes the local key. Revoke issued keys in OpenRouter account settings. Sending a question shares it and selected text with OpenRouter and a model provider. Free model availability and limits vary. Local AI remains available using WebGPU with a model download.
