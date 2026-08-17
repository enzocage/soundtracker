# 🎵 The Ultimate Soundtracker v1.21

> **A Faithful Commodore Amiga (1987) Music Tracker Recreation in HTML5 & Web Audio API**  
> *Created by Karsten Obarski | Recreated with Paula 8364 Soundchip Emulation by Felix Schmidt*

[![Live App](https://img.shields.io/badge/Live%20App-enzocage.de%2Fcode%2Fsoundtracker-00c0f0?style=for-the-badge&logo=google-chrome&logoColor=white)](https://enzocage.de/code/soundtracker)
[![GitHub](https://img.shields.io/badge/GitHub-enzocage%2Fsoundtracker-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/enzocage/soundtracker)
[![License: MIT](https://img.shields.io/badge/License-MIT-a0784c?style=for-the-badge)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Commodore%20Amiga%20OCS%20%7C%20Web-20d040?style=for-the-badge)](#)

---

## 🕹️ Live Web Application

Launch the authentic 1987 Amiga Soundtracker directly in your modern web browser:  
👉 **[https://enzocage.de/code/soundtracker](https://enzocage.de/code/soundtracker)**

*(Also mirrored at: [https://enzocage.github.io/soundtracker/](https://enzocage.github.io/soundtracker/))*

---

## 📜 The Legend of Soundtracker: A Nostalgic History (1987–1990s)

```
 _________________________________________________________________________
/\                                                                        \
\_|  ____  ___  _   _ _   _ ____ _____ ____     _    ____ _  _______ ____  |
  | / ___|/ _ \| | | | \ | |  _ \_   _|  _ \   / \  / ___| |/ / ____|  _ \ |
  | \___ \ | | | | | |  \| | | | || | | |_) | / _ \| |   | ' /|  _| | |_) ||
  |  ___) | |_| | |_| | |\  | |_| || | |  _ < / ___ \ |___| . \| |___|  _ < |
  | |____/ \___/ \___/|_| \_|____/ |_| |_| \_/_/   \_\____|_|\_\_____|_| \_\|
  |                                                                        |
  |       * * *   T H E   B I R T H   O F   A   R E V O L U T I O N   * * *|
  |  ____________________________________________________________________|_/
  \_/______________________________________________________________________/
```

### The Spark of Genius: Karsten Obarski in 1987
In **1987**, the computer music landscape changed forever. At the time, creating music on microcomputers like the Commodore 64 and early Amiga 1000 required writing complex raw 68000 Assembly code or entering hexadecimal machine tables by hand.

Enter **Karsten Obarski**, a brilliant German programmer, electronic musician, and game composer working with EAS (Electronic Arts Software) and Reline Software in Hannover. While composing the soundtrack for the breakout action game *Amegas*, Obarski grew frustrated with the tedious process of coding music routines in Assembler. He envisioned a tool that would allow musicians to compose intuitively on the screen using samples, without writing a single line of machine code.

He developed **The Ultimate Soundtracker (v1.21)** for the Commodore Amiga. In doing so, Obarski invented:
1. **The Vertical 4-Channel Step Matrix**: Four vertical columns representing the four hardware voices of the Amiga's custom soundchip, scrolling in real time as the song played.
2. **The `.MOD` File Format**: A revolutionary self-contained container holding both the musical pattern score and the digital 8-bit audio sample instruments in a single compact file.
3. **The "Tracker" Genre**: An entirely new paradigm of music composition software that would conquer the world.

### The Amiga Paula 8364: The Sound of a Generation
The software was tailor-made to exploit the unique, revolutionary hardware architecture of the **Commodore Amiga OCS** and its custom **Paula 8364** audio chip:
* **4 Independent DMA Channels**: Hardware audio playback without consuming main 68000 CPU cycles.
* **Hardware Stereo Separation**: Hard-wired panning with Channels 1 & 4 routed to the Left output and Channels 2 & 3 routed to the Right output.
* **Color Clock Period Math**: Pitch was calculated directly by dividing the master Amiga PAL color clock ($3,546,895\text{ Hz}$) or NTSC color clock ($3,579,545\text{ Hz}$) by the period register ($856$ for C-1, $428$ for C-2 Middle C).
* **The "LED Filter" (Analog RC Low-Pass)**: A hardware resistor-capacitor filter built onto the Amiga motherboard (~4.4 kHz cutoff) that could be enabled or disabled via software—visibly dimming the Amiga power LED when active, giving early tracker music its warm, distinctive analogue character.

### From Underground Disassembly to Demoscene Supremacy
Although commercial sales of the original Soundtracker were modest, demoscene coders recognized its sheer brilliance. Hackers disassembled Obarski’s binary code, fixed bugs, and added new features:
* **Soundtracker II & MasterSoundtracker** appeared across European BBS networks.
* In **1989**, Swedish demoscene legends Pex „Mahoney“ Tufvesson and Anders „Kaktus“ Berkeman created **NoiseTracker**, expanding instrument capacity from 15 to 31 samples.
* In **1990**, Lars Hamre and the Amiga Freelancers created **ProTracker**, solidifying the definitive tracker standard that dominated games, demoscene productions, chipmusic, rave, jungle, and electronic music throughout the 1990s and beyond.

The famous **ST-01 sample disk**, originally distributed with Soundtracker, introduced timeless iconic sounds (such as *AnalogString*, *Celeste*, *HeavySyn*, *DX-Piano*, and *SlapBass*) that defined the soundtrack of countless Amiga games and legendary demoscene intros.

---

## 🌅 The Sunriders & Felix Schmidt: A Personal Tribute

Beyond its historical significance, this software holds deep personal meaning.

**Felix Schmidt** (creator of this modern recreation) was an active composer in the Amiga demoscene as part of the group **The Sunriders**. Using *The Ultimate Soundtracker* and its immediate ProTracker lineage on real Amiga hardware, Felix composed a vibrant portfolio of atmospheric, driving, and melodic tracker music during the golden age of the Commodore Amiga.

You can listen to and explore the historic musical catalog of **The Sunriders on the Amiga** on YouTube:  
🎵 **[Listen to The Sunriders Amiga Music on YouTube](https://www.youtube.com/results?search_query=the+sunriders+amiga)**

This web application was crafted with deep respect, technical precision, and heartfelt appreciation for **Karsten Obarski’s pioneering genius**, the Amiga community, and the timeless art of tracker music.

---

## ✨ Features & Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│             THE ULTIMATE SOUNDTRACKER (Karsten Obarski 1987)           │
├────────────────────────────────┬───────────────────────────────────────┤
│ [Top Panel]                    │ [Sound Engine: Amiga Paula 8364]      │
│ • Position / Pattern / Lenght  │ • 4 Hardware Channels (L-R-R-L)       │
│ • Preset / Sound / Vol / Rep   │ • PAL/NTSC Clock Period Math          │
│ • Play / Stop / Pattern / Edit │ • Paula 8-bit DAC & Resampling        │
│ • Load / Save / Use Preset     │ • Hardware Low-Pass RC Filter (LED)   │
├────────────────────────────────┴───────────────────────────────────────┤
│ [4-Channel Oscilloscope & Pattern Matrix]                              │
│ • Melody (Ch1) | Accompany (Ch2) | Bass (Ch3) | Percussions (Ch4)      │
│ • Real-time Waveform Oscilloscopes & VU Bouncing Visualizers           │
│ • Amiga Topaz 8x8 Typography & Hex/Note Scrolling Pattern Grid        │
│ • Real-time Interactive Keyboard Note Entry & Hex Editing (0-F)        │
├────────────────────────────────────────────────────────────────────────┤
│ [Integrated Historical Archives & Tools]                               │
│ • 🎵 Karsten Obarski Discography (Amegas, Crystal Hammer, Sleepwalk...)│
│ • 🎹 ST-01..ST-05 Soundtracker Sample Disks Browser & Previewer        │
│ • 🌊 Sample Editor (Waveform display, Mouse-draw, Loop Markers, Synth) │
│ • 💾 Binary .MOD Exporter & Importer (Standard 15/31-sample ProTracker)│
│ • 🔊 WAV Audio Exporter                                                │
└────────────────────────────────────────────────────────────────────────┘
```

### 🔊 Paula 8364 Sound Engine
* **Exact Frequency Formula**: $\text{Frequency} = \frac{\text{Amiga Clock}}{\text{Period}}$, reproducing the exact pitch and microtonal nuances of real Amiga hardware ($8,287.14\text{ Hz}$ for C-2 on PAL, $8,363.42\text{ Hz}$ on NTSC).
* **16 Finetune Tables**: Complete ProTracker period tables for all 16 micro-tuning offsets ($-8$ to $+7$).
* **Exact Loop Processing**: Samples play from onset to $\text{repeatOffset} + \text{repeatLength}$ before wrapping seamlessly to $\text{repeatOffset}$.
* **Simulated RC Low-Pass Filter**: Switchable 4.4 kHz hardware filter with interactive LED indicator (**FILTER** button).

### 🎛️ Pixel-Perfect Amiga OCS Interface
* **Original 1987 v1.21 Layout**: Classic copper-brown (`#a0784c`), cyan, and black color palette with 3D beveled buttons and the historical typo `LENGHT`.
* **Amiga Topaz Plus 8×8 Font**: Exact pixel typeface rendered crisply across all screens.
* **4 Real-Time Oscilloscopes**: Live waveform and VU meters for *Melody*, *Accompany*, *Bass*, and *Percussions* with individual **Mute / Solo** switches.
* **CRT 1084S Scanline Filter**: Optional vintage monitor simulation (**CRT** toggle).

### 🎶 Complete Karsten Obarski Discography (29 Tracks)
Preloaded in the built-in **Obarski Jukebox** for instant 1-click loading and playback:
- *Amegas* (`amegas.mod`) — *The historic first public tracker module*
- *Crystal Hammer* (`crystalhammer.mod`)
- *Sleepwalk* (`sleepwalk.mod`)
- *Jackdance & Jackdance II* (`jackdance.mod`, `jackdance ii.mod`)
- *Rallyemaster & Rallyemaster II* (`rallyemaster.mod`, `rallyemaster ii.mod`)
- *Tanktitle, Tankscores, Tank-Battle* (`tanktitle.mod`, `tankscores.mod`, `tank-battle.mod`)
- *Telephone, Walker, Endtheme, Hymn to Yezz, Blueberry, Bluesong, Action 1–3, Action-Jingle, Dyter-07, Demo2, Drum01, Drum03, Lepeltheme, Newsong, Oiltitle, Pretend, Song, 7...*

### 🎹 Complete ST-01 .. ST-05 Sample Disk Library (580 Sounds)
* **ST-01 (Classic Collection)**: *Alien, AnalogString, Asia, BassDrum1-4, Celeste, Cinema, CloseHiHat, DeepBass, DX-Piano, FunkBass, HeavySyn, LeadGuitar, Sax, SlapBass, Strings1-8...*
* **ST-02 (Synth & Bass)**: Classic 80s synthesizer waveforms, FM bells, slap basses.
* **ST-03 (Instruments)**: Flutes, acoustic guitars, brass sections, percussions.
* **ST-04 (Drums & FX)**: TR-808/909 kits, 8-bit laser effects, scratches, toms, cymbals.
* **ST-05 (Orchestra)**: String ensembles, choirs, timpani, orchestral hits.
* **Sample Browser**: Search, preview on click, and assign to any preset slot (1–15 / 1–31).

### 🌊 Sample Waveform Editor & Synthesizer
* **Mouse Wave Drawing**: Sketch custom 8-bit sound waves directly on the canvas.
* **Waveform Synthesizer**: Generate pure Sinus, Square, Sawtooth, and White Noise waves.
* **Visual Loop Markers**: Adjust loop start and length with live visual feedback.

### 💾 Studio Export & Import
* **Save/Export `.MOD`**: Encodes your work into a 100% standard binary `.MOD` file playable on real Amigas, OpenMPT, VLC, and XMPlay.
* **Export `.WAV`**: Render songs directly to 16-bit 44.1 kHz Stereo WAV audio.
* **Load External MODs**: Drag and drop any 15- or 31-sample `.mod` file to play and inspect.

---

## ⌨️ Tracker Keyboard & Control Guide

| Key | Action |
|---|---|
| `SPACE` | Toggle Play / Stop / Edit Mode |
| `TAB` | Switch Channel (1 → 2 → 3 → 4) |
| `UP` / `DOWN` | Navigate pattern rows (0–63) |
| `LEFT` / `RIGHT` | Move edit cursor across note, instrument, and effect columns |
| `DELETE` / `BACKSPACE` | Erase note or effect at current cursor position |
| `Z` `S` `X` `D` `C` `V` `G` `B` `H` `N` `J` `M` | Octave 1 Piano Notes (C-1 to B-1) |
| `Q` `2` `W` `3` `E` `R` `5` `T` `6` `Y` `7` `U` | Octave 2 Piano Notes (C-2 to B-2) |
| `I` `9` `O` `0` `P` | Octave 3 Piano Notes (C-3 to E-3) |
| `0`–`9`, `A`–`F` | Enter Hexadecimal digits for Instrument & Effect parameters |

### Effect Commands Reference
- `0xy`: **Arpeggio** (rapidly cycles through base note, base $+ x$ semitones, base $+ y$ semitones)
- `1xx`: **Portamento Up** (slides pitch up by $xx$ units per tick)
- `2xx`: **Portamento Down** (slides pitch down by $xx$ units per tick)
- `3xx`: **Tone Portamento** (smoothly slides pitch toward target note)
- `4xy`: **Vibrato** (modulates pitch using ProTracker 32-value sine table, $x$=speed, $y$=depth)
- `5xy`: **Tone Portamento + Volume Slide**
- `6xy`: **Vibrato + Volume Slide**
- `7xy`: **Tremolo** (volume modulation)
- `9xx`: **Set Sample Offset** (starts sample playback at offset $xx \times 256$ bytes)
- `Axy`: **Volume Slide** ($x$=fade up, $y$=fade down)
- `Bxx`: **Position Jump** (jumps directly to song order position $xx$)
- `Cxx`: **Set Channel Volume** ($00$ to $40$ hex = $0$ to $64$)
- `Dxx`: **Pattern Break** (advances to next pattern, starting at row $xx$)
- `Exy`: **Extended Commands** (`E0x` Filter LED, `E1x`/`E2x` Fine Pitch, `EAx`/`EBx` Fine Volume, `ECx` Cut, `EDx` Delay)
- `Fxx`: **Set Speed / Tempo** ($1$–$1F$ = ticks per row, $20$–$FF$ = Beats Per Minute)

---

## 🚀 Local Installation & Webserver Deployment

### 1. Run Locally
```bash
# Clone repository
git clone https://github.com/enzocage/soundtracker.git
cd soundtracker

# Start any local HTTP server (e.g. Python):
python -m http.server 8080
```
Open **[http://localhost:8080](http://localhost:8080)** in your web browser.

### 2. Deploy via FTP to your Own Webserver
Upload the following files and directories to your web root (`public_html/soundtracker/`):
```text
📁 public_html/soundtracker/
├── 📄 index.html
├── 📄 style.css
├── 📁 src/
│   ├── 📁 engine/ (paula.js, modPlayer.js, modBinary.js)
│   └── 📁 ui/ (trackerUI.js)
└── 📁 assets/
    ├── 📄 songs.json, samples.json
    ├── 📁 fonts/ (TopazPlus_a500_v1.0.ttf)
    ├── 📁 mods/ (29 Karsten Obarski MOD files)
    └── 📁 samples/ (580 ST-01..ST-05 samples)
```

---

## ⚖️ Legal Notice, Credits & Privacy (Impressum)

* **Code & Recreation**: Code by **Felix Schmidt** (Enzo Cage), released under the open-source [MIT License](LICENSE).
* **Original Soundtracker Concept & Music**: Composed and created by **Karsten Obarski** (1987–1990) for Electronic Arts / EAS / Reline Software.
* **The Sunriders Music**: Composed by **Felix Schmidt** as part of **The Sunriders** on Amiga. Listen on [YouTube](https://www.youtube.com/results?search_query=the+sunriders+amiga).
* **Sample Disks**: Sourced from the historical public domain / freeware Amiga archive on **Aminet**.
* **Notice & Takedown**: This is a non-commercial educational and digital preservation project. If you are a copyright holder and wish for specific content to be removed or updated, please contact the repository maintainer; content will be updated or removed promptly.
* **Privacy (GDPR / DSGVO)**: This app runs 100% client-side in your web browser. It does not set tracking cookies, uses no external analytics, and collects no personal user data.

---

*Dedicated to Karsten Obarski and the pioneering musicians of the Commodore Amiga demoscene.* 🕹️🎶
