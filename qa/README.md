# QA harness (synthetic data — not client content)

Lets the public site be inspected in a real browser without Firestore, Vimeo or
Firebase credentials. It swaps `firebase/firestore` for a stub backed by
`fixtures.js` (synthetic films by default; or the 13 delivered projects when built locally), uses
generated frames/clips in `public/qa-media/` (git-ignored: this repository is public and the frames are client work), and fake placeholder env values.
Nothing here is shipped: it is only used by `vite.qa.config.js`.

```powershell
pip install playwright pillow ; python -m playwright install chromium
python qa/make-fixtures.py                 # regenerate frames/clips (needs ffmpeg)
npx vite --config qa/vite.qa.config.js --port 5299
python qa/shoot.py full label 1440x900 / --full      # scenarios: full | empty | error | slow
python qa/scroll-shots.py full label 1440x900 .ls 0,0.35,0.7,1
python qa/element-shots.py full label 1440x900 / ".home-reel,footer"
python qa/admin-guard.py                   # unauthenticated admin routes must hit /admin-login
```
Clips are WebM because headless Chromium lacks H.264. `qa/run.sh` starts the server if needed (POSIX shell).

## Real-content fixtures (local only, never committed)
```powershell
python qa/build-real-fixtures.py "<Frame-Manifest.csv>" "<Full-Resolution-Frames folder>"
python qa/admin-upload-test.py      # drives the real admin UI with mocked Publitio/Vimeo/Firestore
```
`auth-stub.js` signs the page in as an admin only when a test sets `globalThis.__QA_ADMIN__`.
