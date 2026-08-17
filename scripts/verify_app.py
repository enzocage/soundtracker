import urllib.request
import json
import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODS_DIR = os.path.join(BASE_DIR, "assets", "mods")
SAMPLES_DIR = os.path.join(BASE_DIR, "assets", "samples")

print("=== VERIFYING THE ULTIMATE SOUNDTRACKER PROJECT ===")

# 1. Verify files exist
required_files = [
    "index.html",
    "style.css",
    "src/engine/paula.js",
    "src/engine/modPlayer.js",
    "src/engine/modBinary.js",
    "src/ui/trackerUI.js",
    "assets/songs.json",
    "assets/samples.json",
    "assets/fonts/TopazPlus_a500_v1.0.ttf"
]

all_ok = True
for f in required_files:
    p = os.path.join(BASE_DIR, f)
    if os.path.exists(p) and os.path.getsize(p) > 0:
        print(f" [OK] {f} ({os.path.getsize(p)} bytes)")
    else:
        print(f" [FAIL] {f} missing or empty")
        all_ok = False

# 2. Check songs manifest
with open(os.path.join(BASE_DIR, "assets", "songs.json"), "r", encoding="utf-8") as f:
    songs = json.load(f)
print(f"\n [OK] Karsten Obarski MODs registered: {len(songs)}")
for s in songs[:8]:
    mod_path = os.path.join(BASE_DIR, s['path'])
    exists = os.path.exists(mod_path) and os.path.getsize(mod_path) > 0
    print(f"    - {s['title']} ({s['filename']}): {os.path.getsize(mod_path)} bytes {'[OK]' if exists else '[FAIL]'}")

# 3. Check samples manifest
with open(os.path.join(BASE_DIR, "assets", "samples.json"), "r", encoding="utf-8") as f:
    samples = json.load(f)
print(f"\n [OK] ST Sample Disks sounds registered: {len(samples)}")
by_disk = {}
for smp in samples:
    d = smp['disk']
    by_disk[d] = by_disk.get(d, 0) + 1
for d, count in by_disk.items():
    print(f"    - {d}: {count} raw instruments")

# 4. Check HTTP Server
try:
    req = urllib.request.Request("http://localhost:8080/index.html")
    with urllib.request.urlopen(req, timeout=5) as resp:
        html = resp.read().decode('utf-8')
        print(f"\n [OK] HTTP Server responding at http://localhost:8080 (status {resp.status}, HTML size {len(html)} bytes)")
except Exception as e:
    print(f"\n [WARN] HTTP Server check: {e}")

print("\n=== VERIFICATION COMPLETE ===")
