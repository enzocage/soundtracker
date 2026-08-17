import os
import struct
import glob

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODS_DIR = os.path.join(BASE_DIR, "assets", "mods")

mod_files = glob.glob(os.path.join(MODS_DIR, "*.mod"))

for mf in sorted(mod_files):
    fname = os.path.basename(mf)
    with open(mf, "rb") as f:
        data = f.read()
    
    file_len = len(data)
    tag = data[1080:1084] if file_len >= 1084 else b""
    is_31 = tag in [b"M.K.", b"M!K!", b"FLT4", b"4CHN"]
    num_samples = 31 if is_31 else 15
    
    total_sample_bytes = sum(
        struct.unpack(">H", data[20 + i*30 + 22 : 20 + i*30 + 24])[0] * 2
        for i in range(num_samples)
    )
    
    header_end = 20 + num_samples * 30
    song_len = data[header_end]
    order_table = list(data[header_end + 2 : header_end + 2 + 128])
    
    max_in_song_len = max(order_table[:song_len]) if song_len > 0 else 0
    max_in_all_128 = max(order_table)
    
    pat_start = header_end + 130 + (4 if is_31 else 0)
    actual_pat_count = (file_len - pat_start - total_sample_bytes) // 1024
    
    if actual_pat_count != (max_in_song_len + 1):
        print(f"MISMATCH in {fname}:")
        print(f"   max(order[:song_len]) + 1 = {max_in_song_len + 1}")
        print(f"   max(order[:128]) + 1      = {max_in_all_128 + 1}")
        print(f"   actual in file            = {actual_pat_count}")
        print(f"   -> Offset error was: {(actual_pat_count - (max_in_song_len + 1)) * 1024} bytes!")
