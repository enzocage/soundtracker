import os
import re
import glob
import json
import struct
import urllib.request
import subprocess

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(BASE_DIR, "assets")
MODS_DIR = os.path.join(ASSETS_DIR, "mods")
SAMPLES_DIR = os.path.join(ASSETS_DIR, "samples")
SCRATCH_DIR = os.path.join(BASE_DIR, "scratch")

os.makedirs(MODS_DIR, exist_ok=True)
os.makedirs(SAMPLES_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)

HEADERS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

def download_file(url, target_path):
    print(f"Downloading {url} -> {target_path}")
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=30) as resp, open(target_path, "wb") as f:
            f.write(resp.read())
        return True
    except Exception as e:
        print(f"Failed to download {url}: {e}")
        return False

def get_directory_files(url):
    print(f"Fetching directory {url}...")
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=30) as resp:
            html = resp.read().decode('utf-8', errors='ignore')
            links = re.findall(r'href=[\'"]([^\'"]+)[\'"]', html)
            files = [l for l in links if not l.startswith('?') and not l.startswith('/') and not l.startswith('http') and l != '../']
            return files
    except Exception as e:
        print(f"Failed to list {url}: {e}")
        return []

def download_obarski_mods():
    print("\n--- Downloading Karsten Obarski MODs ---")
    st_url = 'https://ftp.modland.com/pub/modules/Soundtracker/Karsten%20Obarski/'
    pt_url = 'https://ftp.modland.com/pub/modules/Protracker/Karsten%20Obarski/'
    
    st_files = get_directory_files(st_url)
    pt_files = get_directory_files(pt_url)
    
    songs_manifest = []

    for f in st_files:
        if f.endswith('.mod'):
            mod_url = st_url + f
            clean_name = urllib.parse.unquote(f)
            target = os.path.join(MODS_DIR, clean_name)
            if not os.path.exists(target) or os.path.getsize(target) == 0:
                download_file(mod_url, target)
            if os.path.exists(target) and os.path.getsize(target) > 0:
                songs_manifest.append({
                    "id": clean_name.replace('.mod', '').replace(' ', '_'),
                    "filename": clean_name,
                    "title": clean_name.replace('.mod', '').title(),
                    "author": "Karsten Obarski",
                    "year": "1987-1988",
                    "format": "Soundtracker (15 Samples)",
                    "path": f"assets/mods/{clean_name}",
                    "size": os.path.getsize(target)
                })

    for f in pt_files:
        if f.endswith('.mod'):
            mod_url = pt_url + f
            clean_name = urllib.parse.unquote(f)
            target = os.path.join(MODS_DIR, clean_name)
            if not os.path.exists(target) or os.path.getsize(target) == 0:
                download_file(mod_url, target)
            if os.path.exists(target) and os.path.getsize(target) > 0:
                # Check if already added
                if not any(s['filename'] == clean_name for s in songs_manifest):
                    songs_manifest.append({
                        "id": clean_name.replace('.mod', '').replace(' ', '_'),
                        "filename": clean_name,
                        "title": clean_name.replace('.mod', '').title(),
                        "author": "Karsten Obarski",
                        "year": "1988-1990",
                        "format": "Protracker / ST",
                        "path": f"assets/mods/{clean_name}",
                        "size": os.path.getsize(target)
                    })

    # Sort songs alphabetically by title
    songs_manifest.sort(key=lambda s: s['title'])
    
    manifest_path = os.path.join(ASSETS_DIR, "songs.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(songs_manifest, f, indent=2)
    print(f"Saved {len(songs_manifest)} songs to {manifest_path}")
    return songs_manifest

def parse_iff_8svx_or_raw(data):
    """
    Parses Amiga IFF-8SVX or raw 8-bit signed PCM audio.
    Returns: (raw_8bit_signed_bytes, sample_rate, loop_start, loop_len)
    """
    if len(data) >= 12 and data[:4] == b"FORM" and data[8:12] == b"8SVX":
        # IFF-8SVX format
        pos = 12
        sample_rate = 8363
        loop_start = 0
        loop_len = 0
        body_data = b""
        
        while pos < len(data) - 8:
            chunk_id = data[pos:pos+4]
            chunk_len = struct.unpack(">I", data[pos+4:pos+8])[0]
            pos += 8
            
            if chunk_id == b"VHDR":
                # Voice header
                if chunk_len >= 20:
                    one_shot_hi, rep_hi, samp_cyc, s_rate, n_oct, comp = struct.unpack(">IIIHBB", data[pos:pos+20])
                    sample_rate = s_rate or 8363
                    if rep_hi > 0:
                        loop_start = one_shot_hi
                        loop_len = rep_hi
            elif chunk_id == b"BODY":
                body_data = data[pos:pos+chunk_len]
            
            pos += chunk_len
            if chunk_len % 2 == 1:
                pos += 1 # IFF chunk padding
                
        if len(body_data) > 0:
            return body_data, sample_rate, loop_start, loop_len
            
    # If not valid 8SVX, treat as raw 8-bit signed PCM
    return data, 8363, 0, 0

def download_sample_disks():
    print("\n--- Downloading & Extracting ST Sample Disks ---")
    st_disks = [
        ("st-01", "http://aminet.net/mods/inst/st-01.lha"),
        ("st-02", "http://aminet.net/mods/inst/st-02.lha"),
        ("st-03", "http://aminet.net/mods/inst/st-03.lha"),
        ("st-04", "http://aminet.net/mods/inst/st-04.lha"),
        ("st-05", "http://aminet.net/mods/inst/st-05.lha"),
    ]
    
    seven_zip = r"C:\Program Files\7-Zip\7z.exe"
    samples_manifest = []

    for disk_name, url in st_disks:
        lha_path = os.path.join(SCRATCH_DIR, f"{disk_name}.lha")
        extract_dir = os.path.join(SCRATCH_DIR, disk_name)
        os.makedirs(extract_dir, exist_ok=True)
        
        if not os.path.exists(lha_path) or os.path.getsize(lha_path) == 0:
            download_file(url, lha_path)
            
        if os.path.exists(lha_path) and os.path.getsize(lha_path) > 0:
            subprocess.run([seven_zip, "x", "-y", f"-o{extract_dir}", lha_path], capture_output=True)
            
            # Destination directory for this disk
            disk_dest = os.path.join(SAMPLES_DIR, disk_name)
            os.makedirs(disk_dest, exist_ok=True)
            
            extracted_files = glob.glob(f"{extract_dir}/**/*", recursive=True)
            for fpath in extracted_files:
                if os.path.isfile(fpath) and not fpath.endswith('.info') and not fpath.endswith('.txt') and not fpath.endswith('.doc'):
                    fname = os.path.basename(fpath)
                    try:
                        with open(fpath, "rb") as sf:
                            raw_in = sf.read()
                        
                        if len(raw_in) < 16:
                            continue
                            
                        pcm_data, sample_rate, loop_start, loop_len = parse_iff_8svx_or_raw(raw_in)
                        
                        # Save converted raw 8-bit PCM sample
                        dest_file = os.path.join(disk_dest, fname + ".raw")
                        with open(dest_file, "wb") as out_f:
                            out_f.write(pcm_data)
                            
                        samples_manifest.append({
                            "disk": disk_name.upper(),
                            "name": fname,
                            "filename": fname + ".raw",
                            "path": f"assets/samples/{disk_name}/{fname}.raw",
                            "length": len(pcm_data),
                            "sampleRate": sample_rate,
                            "loopStart": loop_start,
                            "loopLength": loop_len,
                        })
                    except Exception as e:
                        print(f"Error processing sample {fpath}: {e}")

    samples_manifest.sort(key=lambda s: (s['disk'], s['name']))
    samples_path = os.path.join(ASSETS_DIR, "samples.json")
    with open(samples_path, "w", encoding="utf-8") as f:
        json.dump(samples_manifest, f, indent=2)
    print(f"Saved {len(samples_manifest)} samples across ST disks to {samples_path}")
    return samples_manifest

if __name__ == "__main__":
    download_obarski_mods()
    download_sample_disks()
    print("\nAll assets successfully prepared!")
