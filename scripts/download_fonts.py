import urllib.request
import os

os.makedirs('assets/fonts', exist_ok=True)
fonts = [
    ('TopazPlus_a500_v1.0.ttf', 'https://raw.githubusercontent.com/rewtnull/amigafonts/master/ttf/TopazPlus_a500_v1.0.ttf'),
    ('TopazPlus_a1200_v1.0.ttf', 'https://raw.githubusercontent.com/rewtnull/amigafonts/master/ttf/TopazPlus_a1200_v1.0.ttf'),
    ('Topaz_a500_v1.0.ttf', 'https://raw.githubusercontent.com/rewtnull/amigafonts/master/ttf/Topaz_a500_v1.0.ttf')
]
for fname, url in fonts:
    dest = os.path.join('assets/fonts', fname)
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as resp, open(dest, 'wb') as f:
            f.write(resp.read())
        print(f'Downloaded {fname} ({os.path.getsize(dest)} bytes)')
    except Exception as e:
        print(f'Error downloading {fname}: {e}')
