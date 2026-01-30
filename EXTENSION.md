# Chrome Extension (New Tab Override)

The app can run as a Chrome extension that replaces the New Tab page with the Fridge Door board.

## Build

```bash
npm run build
```

Output is in `dist/`: `index.html`, `manifest.json`, `icons/`, and `assets/`.

## Load in Chrome

1. Open **chrome://extensions**
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the **`dist`** folder in this repo
5. Open a new tab — the Fridge Door board should appear

## Notes

- **Supabase:** Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` before building so the extension can connect to your project. The built bundle bakes in env vars at build time.
- **Icons:** Replace `public/icons/16.png`, `48.png`, and `128.png` with your own icons, then rebuild.
- New tab override does not apply in **Incognito** unless you allow the extension in Incognito (extensions → Details → “Allow in Incognito”).
