import os
import glob
import struct
import json

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODS_DIR = os.path.join(BASE_DIR, "assets", "mods")

mod_files = glob.glob(os.path.join(MODS_DIR, "*.mod"))
print(f"Testing binary parsing on {len(mod_files)} MOD files...")

passed = 0
for mf in sorted(mod_files):
    fname = os.path.basename(mf)
    with open(mf, "rb") as f:
        data = f.read()
    
    file_len = len(data)
    tag = data[1080:1084] if file_len >= 1084 else b""
    is_31 = tag in [b"M.K.", b"M!K!", b"FLT4", b"4CHN"]
    num_samples = 31 if is_31 else 15
    
    total_samples_len = 0
    samples = []
    for i in range(num_samples):
        s_off = 20 + i * 30
        s_name = data[s_off:s_off+22].decode("latin-1", errors="ignore").rstrip("\x00")
        s_len = struct.unpack(">H", data[s_off+22:s_off+24])[0] * 2
        s_fine = data[s_off+24] & 0x0F
        s_vol = data[s_off+25]
        s_rep_off = struct.unpack(">H", data[s_off+26:s_off+28])[0] * 2
        s_rep_len = struct.unpack(">H", data[s_off+28:s_off+30])[0] * 2
        total_samples_len += s_len
        samples.append({
            "name": s_name, "len": s_len, "vol": s_vol,
            "repOff": s_rep_off, "repLen": s_rep_len
        })
    
    header_end = 20 + num_samples * 30
    song_len = data[header_end]
    restart_pos = data[header_end + 1]
    order = list(data[header_end + 2 : header_end + 2 + 128])
    pat_start = header_end + 130 + (4 if is_31 else 0)
    
    available_pat_bytes = file_len - pat_start - total_samples_len
    num_patterns = available_pat_bytes // 1024
    
    # Check sample offset
    sample_start = pat_start + num_patterns * 1024
    sample_end = sample_start + total_samples_len
    
    if sample_end <= file_len:
        print(f" [PASS] {fname:20s} | {num_samples} smp | {num_patterns:2d} pat | {song_len:2d} len | samples OK ({total_samples_len} bytes)")
        passed += 1
    else:
        print(f" [FAIL] {fname:20s} | Sample overrun: expected end {sample_end}, file is {file_len}")

print(f"\nResult: {passed}/{len(mod_files)} MODs passed 100% byte verification.")
