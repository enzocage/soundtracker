import os
import struct
import glob

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODS_DIR = os.path.join(BASE_DIR, "assets", "mods")

mod_files = glob.glob(os.path.join(MODS_DIR, "*.mod"))

print(f"Analyzing {len(mod_files)} MOD files...")

for mf in sorted(mod_files):
    fname = os.path.basename(mf)
    with open(mf, "rb") as f:
        data = f.read()
    
    file_len = len(data)
    if file_len < 600:
        print(f"[ERR] {fname} too small ({file_len} bytes)")
        continue
        
    tag = data[1080:1084] if file_len >= 1084 else b""
    is_31 = tag in [b"M.K.", b"M!K!", b"FLT4", b"4CHN"]
    
    song_name = data[:20].decode("latin-1", errors="ignore").rstrip("\x00")
    num_samples = 31 if is_31 else 15
    
    # Calculate sample data size
    total_sample_bytes = 0
    samples_info = []
    
    for i in range(num_samples):
        s_off = 20 + i * 30
        s_name = data[s_off:s_off+22].decode("latin-1", errors="ignore").rstrip("\x00")
        s_len_words = struct.unpack(">H", data[s_off+22:s_off+24])[0]
        s_len = s_len_words * 2
        s_fine = data[s_off+24] & 0x0F
        s_vol = data[s_off+25]
        s_rep_off = struct.unpack(">H", data[s_off+26:s_off+28])[0] * 2
        s_rep_len = struct.unpack(">H", data[s_off+28:s_off+30])[0] * 2
        total_sample_bytes += s_len
        if s_len > 0:
            samples_info.append((i+1, s_name.strip(), s_len, s_vol, s_rep_off, s_rep_len))
            
    header_end = 20 + num_samples * 30
    song_len = data[header_end]
    restart_pos = data[header_end + 1]
    order_table = list(data[header_end + 2 : header_end + 2 + 128])
    
    max_pat_in_order = max(order_table[:song_len]) if song_len > 0 else 0
    all_max_pat = max(order_table)
    
    patterns_offset = header_end + 130 + (4 if is_31 else 0)
    
    # Check actual number of patterns by file length math
    remaining_bytes = file_len - patterns_offset - total_sample_bytes
    calc_num_patterns = remaining_bytes // 1024 if remaining_bytes >= 0 else -1
    
    print(f"\n--- {fname} ({file_len} bytes) ---")
    print(f"  Name: '{song_name}' | Format: {'31-Sample ('+tag.decode('latin-1')+')' if is_31 else '15-Sample (Obarski ST)'}")
    print(f"  SongLen: {song_len}, RestartPos: {restart_pos}")
    print(f"  MaxPat in order: {max_pat_in_order}, MaxPat in table: {all_max_pat}, Calculated NumPatterns: {calc_num_patterns}")
    print(f"  Total sample bytes: {total_sample_bytes} across {len(samples_info)} active samples")
    for s in samples_info[:3]:
        print(f"    Sample #{s[0]}: '{s[1]}' len={s[2]} vol={s[3]} repOff={s[4]} repLen={s[5]}")
