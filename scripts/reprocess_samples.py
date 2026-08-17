import os
import glob
import json
import struct
import subprocess

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(BASE_DIR, "assets")
SAMPLES_DIR = os.path.join(ASSETS_DIR, "samples")
SCRATCH_DIR = os.path.join(BASE_DIR, "scratch")

def parse_iff_8svx_or_raw(data):
    """
    Robust Amiga IFF-8SVX or raw 8-bit signed PCM parser.
    """
    if len(data) >= 12 and data[:4] == b"FORM" and data[8:12] == b"8SVX":
        pos = 12
        sample_rate = 8363
        loop_start = 0
        loop_len = 0
        body_data = b""
        
        while pos + 8 <= len(data):
            chunk_id = data[pos:pos+4]
            chunk_len = struct.unpack(">I", data[pos+4:pos+8])[0]
            pos += 8
            
            if pos + chunk_len > len(data):
                chunk_len = len(data) - pos
                
            if chunk_id == b"VHDR":
                if chunk_len >= 14:
                    try:
                        one_shot_hi = struct.unpack(">I", data[pos:pos+4])[0]
                        rep_hi = struct.unpack(">I", data[pos+4:pos+8])[0]
                        samp_cyc = struct.unpack(">I", data[pos+8:pos+12])[0]
                        s_rate = struct.unpack(">H", data[pos+12:pos+14])[0]
                        sample_rate = s_rate or 8363
                        if rep_hi > 0:
                            loop_start = one_shot_hi
                            loop_len = rep_hi
                    except Exception:
                        pass
            elif chunk_id == b"BODY":
                body_data = data[pos:pos+chunk_len]
            
            pos += chunk_len
            if chunk_len % 2 == 1:
                pos += 1
                
        if len(body_data) > 0:
            return body_data, sample_rate, loop_start, loop_len

    # Raw 8-bit signed PCM fallback
    return data, 8363, 0, 0

def reprocess_samples():
    seven_zip = r"C:\Program Files\7-Zip\7z.exe"
    st_disks = ["st-01", "st-02", "st-03", "st-04", "st-05"]
    samples_manifest = []

    for disk_name in st_disks:
        lha_path = os.path.join(SCRATCH_DIR, f"{disk_name}.lha")
        extract_dir = os.path.join(SCRATCH_DIR, disk_name)
        disk_dest = os.path.join(SAMPLES_DIR, disk_name)
        os.makedirs(disk_dest, exist_ok=True)
        
        extracted_files = glob.glob(f"{extract_dir}/**/*", recursive=True)
        for fpath in extracted_files:
            if os.path.isfile(fpath) and not fpath.endswith('.info') and not fpath.endswith('.txt') and not fpath.endswith('.doc'):
                fname = os.path.basename(fpath)
                try:
                    with open(fpath, "rb") as sf:
                        raw_in = sf.read()
                    
                    if len(raw_in) < 4:
                        continue
                        
                    pcm_data, sample_rate, loop_start, loop_len = parse_iff_8svx_or_raw(raw_in)
                    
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
    print(f"Reprocessed: saved {len(samples_manifest)} samples across ST disks to {samples_path}")

if __name__ == "__main__":
    reprocess_samples()
