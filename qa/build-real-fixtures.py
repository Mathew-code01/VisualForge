"""Build LOCAL QA fixtures from the client reference frames. Output is git-ignored:
this repository is public and the frames are client work.
usage: python3 qa/build-real-fixtures.py <Frame-Manifest.csv> <Full-Resolution-Frames dir>"""
import csv, json, os, subprocess, sys, tempfile, shutil
from pathlib import Path
from PIL import Image

manifest, frames_root = sys.argv[1], Path(sys.argv[2])
OUT = Path(__file__).parent / "public" / "qa-media"
OUT.mkdir(parents=True, exist_ok=True)
for f in OUT.glob("*"): f.unlink()

# Poster moment (seconds), chosen from the Gemini "strongest moments" notes.
POSTER = {"VF-001": 6, "VF-002": 0, "VF-003": 14, "VF-004": 2, "VF-005": 18, "VF-006": 26, "VF-007": 34,
          "VF-008": 6, "VF-009": 8, "VF-010": 26, "VF-011": 26, "VF-012": 14, "VF-013": 22}
DURATION = {"VF-001": 59.927, "VF-002": 92.893, "VF-003": 30.797, "VF-004": 24.984, "VF-005": 36.687,
            "VF-006": 42.91, "VF-007": 74.048, "VF-008": 35.7, "VF-009": 37.7, "VF-010": 51.804,
            "VF-011": 51.804, "VF-012": 111.27, "VF-013": 91.417}
rows = list(csv.DictReader(open(manifest, encoding="utf-8-sig")))
by = {}
for r in rows: by.setdefault(r["VideoID"], []).append(r)

def frame_path(vid, seconds):
    return frames_root / vid / f"frame_{int(seconds)//2:04d}.jpg"

meta = {}
for vid, lst in by.items():
    res = lst[0]["Resolution"]; w, h = map(int, res.split("x")); portrait = h > w
    poster = Image.open(frame_path(vid, POSTER[vid])).convert("RGB")
    poster.thumbnail((720, 1280) if portrait else (1280, 720))
    poster.save(OUT / f"{vid.lower()}.jpg", quality=82, optimize=True)
    # playable loop: 8 evenly spaced frames, 1.4 s each
    pick = [lst[round(i * (len(lst) - 1) / 7)] for i in range(8)]
    tmp = Path(tempfile.mkdtemp())
    size = (360, 640) if portrait else (640, 360)
    for i, r in enumerate(pick):
        im = Image.open(frames_root / vid / r["FrameFile"]).convert("RGB"); im.thumbnail(size)
        canvas = Image.new("RGB", size, (0, 0, 0)); canvas.paste(im, ((size[0]-im.width)//2, (size[1]-im.height)//2))
        canvas.save(tmp / f"f{i:02d}.png")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "1/1.4", "-i", str(tmp / "f%02d.png"),
                    "-vf", f"scale={size[0]}:{size[1]},fps=24", "-c:v", "libvpx-vp9", "-crf", "42", "-b:v", "0",
                    "-deadline", "realtime", "-cpu-used", "8", "-pix_fmt", "yuv420p", str(OUT / f"{vid.lower()}.webm")], check=True)
    shutil.rmtree(tmp)
    meta[vid] = {"resolution": res, "width": w, "height": h}
print("media:", len(list(OUT.glob('*'))), "files,", round(sum(p.stat().st_size for p in OUT.glob('*')) / 1e6, 1), "MB")

# Fixtures from the production library so QA exercises the real prefilled data.
lib_js = Path(__file__).parent.parent / "src" / "data" / "projectLibrary.js"
node = f"""
import {{ PROJECT_LIBRARY, libraryPrefill }} from '{lib_js.as_posix()}';
const meta = {json.dumps(meta)}; const dur = {json.dumps(DURATION)};
const docs = PROJECT_LIBRARY.map((e, i) => {{
  const p = libraryPrefill(e); const m = meta[e.vf]; const id = e.vf.toLowerCase();
  return {{ id, title: e.title, client: e.client, category: e.category, description: e.description, tags: e.tags,
    year: '2026', duration: dur[e.vf], resolution: m.resolution, width: m.width, height: m.height, orientation: e.orientation,
    accent: e.accent, libraryKey: e.vf, thumbnail: '/qa-media/' + id + '.jpg', platform: 'publitio', url: '/qa-media/' + id + '.webm',
    resourceId: 'res-' + id, createdAt: {{ seconds: 1790000000 - i * 2000000 }}, featured: p.featured, status: e.duplicateOf ? 'archived' : 'active', order: i + 1,
    pageVisibility: p.pageVisibility,
    displaySettings: {{ autoplay: true, muted: true, loop: true, priority: 'normal' }}, placement: [] }};
}});
console.log(JSON.stringify(docs));
"""
docs = json.loads(subprocess.run(["node", "--input-type=module", "-e", node], capture_output=True, text=True, check=True).stdout)
placements = {"homeHero": {"videoId": "vf-003", "enabled": True},
              "homeShowcase": {"videoIds": ["vf-013", "vf-001", "vf-005", "vf-007"], "enabled": True},
              "homeSecondary": {"videoId": "", "enabled": True},
              "servicesHero": {"videoId": "vf-012", "enabled": True},
              "aboutFeature": {"videoId": "vf-001", "enabled": True},
              "contactFeature": {"videoId": "vf-005", "enabled": True}}
(Path(__file__).parent / "fixtures.generated.js").write_text(
    "// GENERATED from client reference frames. Git-ignored.\n"
    f"export const FIXTURE_VIDEOS = {json.dumps(docs, indent=1)};\n"
    "export const HIDDEN_VIDEO = null;\n"
    f"export const PLACEMENTS = {json.dumps(placements)};\n")
(OUT / "placements.json").write_text(json.dumps(placements))
print("fixtures:", len(docs), "| visible in Work:", sum(1 for d in docs if d["pageVisibility"]["work"]))
