# 🎵 The Ultimate Soundtracker v1.21

> **Authentic Commodore Amiga (1987) Music Tracker Recreation in HTML5 & Web Audio API**  
> *Created by Karsten Obarski | Recreated with Paula 8364 Soundchip Emulation*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Play%20Online-00c0f0?style=for-the-badge&logo=google-chrome&logoColor=white)](https://enzocage.github.io/soundtracker/)
[![License: MIT](https://img.shields.io/badge/License-MIT-a0784c?style=for-the-badge)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Amiga%20OCS%20%7C%20Web-20d040?style=for-the-badge)](#)

---

## 🕹️ Live Demo

Experience the first music tracker in history right in your web browser:  
👉 **[https://enzocage.github.io/soundtracker/](https://enzocage.github.io/soundtracker/)**

---

## 📖 About

In **1987**, German programmer and composer **Karsten Obarski** released **The Ultimate Soundtracker** for the Commodore Amiga. It pioneered the **MOD file format**, four-channel vertical step sequencing, and sample-based digital music production, giving birth to the entire **tracker genre** and shaping the sound of the Amiga demoscene and video games.

This project is a 100% faithful, web-based reproduction with pixel-perfect Commodore Amiga OCS visual aesthetics, accurate Paula sound hardware emulation, the complete **Karsten Obarski discography**, and the historic **ST-01..ST-05 Soundtracker sample disks**.

---

## ✨ Features

### 🔊 Paula 8364 Soundchip Emulation
- **Amiga Clock Frequency**: Accurate PAL ($3,546,895\text{ Hz}$) and NTSC ($3,579,545\text{ Hz}$) period math.
- **Hardware Panning**: Classic Amiga stereo separation (Channels 1 & 4 Left, Channels 2 & 3 Right).
- **8-Bit Signed PCM Playback**: Exact sample looping (`repeatOffset` + `repeatLength`) and DAC quantization.
- **Amiga RC Low-Pass Filter**: Toggleable Paula hardware filter simulation with Power LED indicator (**FILTER** button).
- **Full ProTracker Finetune Tables**: 16 micro-tuning pitch tables for exact 1/8-semitone fidelity.

### 🎛️ Authentic Soundtracker v1.21 Interface
- **Amiga Topaz 8×8 Pixel Font** and classic Amiga copper brown (`#a0784c`) / cyan OCS color scheme.
- **Real-Time 4-Channel Oscilloscopes & VU Meters** for *Melody*, *Accompany*, *Bass*, and *Percussions*.
- Individual channel **Mute / Solo** switches.
- **CRT Scanline Filter** for a vintage 1084S monitor feel.
- Interactive **Virtual Piano Keyboard** for note preview and step recording.

### 🎶 Preloaded Karsten Obarski Discography (29 Songs)
Instant 1-click loading and playback via the built-in **Obarski Jukebox**:
- *Amegas* (`amegas.mod`)
- *Crystal Hammer* (`crystalhammer.mod`)
- *Sleepwalk* (`sleepwalk.mod`)
- *Jackdance & Jackdance II* (`jackdance.mod`, `jackdance ii.mod`)
- *Rallyemaster & Rallyemaster II* (`rallyemaster.mod`, `rallyemaster ii.mod`)
- *Tanktitle, Tankscores, Tank-Battle* (`tanktitle.mod`, `tankscores.mod`, `tank-battle.mod`)
- *Telephone, Walker, Endtheme, Hymn to Yezz, Blueberry, Bluesong, Action 1–3, Action-Jingle, Dyter-07...*

### 🎹 Historic ST-01 .. ST-05 Sample Library (580 Sounds)
Browse and preview over 580 classic Amiga samples directly from Aminet:
- **ST-01 (Classic)**: *Alien, AnalogString, Asia, BassDrum1-4, Celeste, CloseHiHat, DeepBass, DX-Piano, HeavySyn, LeadGuitar, SlapBass, Strings...*
- **ST-02 (Synth & Bass)**: Classic 80s synth leads, FM organs, slap basses.
- **ST-03 (Instruments)**: Flutes, acoustic guitars, brass sections.
- **ST-04 (Drums & FX)**: TR-808/909 kits, 8-bit laser sounds, orchestra hits.
- **ST-05 (Orchestra)**: String ensembles, choirs, timpani.

### 🌊 Integrated Sample Editor & Synthesizer
- **Draw Waveforms**: Click and drag with the mouse to sketch custom 8-bit sound waves.
- **Waveform Generator**: Synthesize Sinus, Square, Sawtooth, and White Noise.
- **Loop Markers**: Visual adjustment for loop points and sample length.

### 💾 Export & Import Capabilities
- **Export as standard `.MOD`**: 100% binary-compatible Amiga MOD files (playable on real Amigas, OpenMPT, VLC, XMPlay).
- **Export as `.WAV`**: Render songs directly to 16-bit 44.1 kHz Stereo WAV audio.
- **Load External MODs**: Drag and drop any 15- or 31-sample `.mod` file from your computer.

---

## ⌨️ Tracker Keyboard Shortcuts

| Key | Action |
|---|---|
| `SPACE` | Toggle Play / Stop / Edit Mode |
| `TAB` | Switch Channel (1 → 2 → 3 → 4) |
| `UP` / `DOWN` | Move active row (0–63) |
| `LEFT` / `RIGHT` | Move cursor within pattern cell |
| `DELETE` / `BACKSPACE` | Clear note or effect at cursor |
| `Z` `S` `X` `D` `C` `V` `G` `B` `H` `N` `J` `M` | Octave 1 Notes (C-1 to B-1) |
| `Q` `2` `W` `3` `E` `R` `5` `T` `6` `Y` `7` `U` | Octave 2 Notes (C-2 to B-2) |
| `I` `9` `O` `0` `P` | Octave 3 Notes (C-3 to E-3) |
| `0`–`9`, `A`–`F` | Enter Hex values for Instruments & Effects |

### Supported Effect Commands
- `0xy`: Arpeggio (cycling through 3 pitches per tick)
- `1xx` / `2xx`: Portamento Up / Down (Pitch slide)
- `3xx`: Tone Portamento (Slide to target note)
- `4xy`: Vibrato (Sine wave pitch modulation)
- `5xy`: Tone Portamento + Volume Slide
- `6xy`: Vibrato + Volume Slide
- `7xy`: Tremolo (Volume modulation)
- `9xx`: Set Sample Offset ($xx \times 256$ bytes)
- `Axy`: Volume Slide ($x$ = up, $y$ = down)
- `Bxx`: Position Jump (jump to song position $xx$)
- `Cxx`: Set Channel Volume ($00$ to $40$ hex = $0$ to $64$)
- `Dxx`: Pattern Break (advance to next pattern at row $xx$)
- `Exy`: Extended Paula commands (`E0x` Filter, `E1x`/`E2x` Fine Pitch, `EAx`/`EBx` Fine Volume, `ECx` Cut, `EDx` Delay)
- `Fxx`: Set Speed ($1$–$1F$ ticks/row) / Set Tempo ($20$–$FF$ BPM)

---

## 🚀 Quick Start (Local Setup)

1. **Clone the repository**:
   ```bash
   git clone https://github.com/enzocage/soundtracker.git
   cd soundtracker
   ```

2. **Start any local HTTP server**:
   ```bash
   # Using Python:
   python -m http.server 8080

   # Or using Node (npx):
   npx serve .
   ```

3. **Open in your browser**:
   Navigate to [http://localhost:8080](http://localhost:8080).

---

## 🌐 Deploy to GitHub Pages

1. Push this repository to your GitHub account (`https://github.com/enzocage/soundtracker`).
2. Go to **Settings** ➔ **Pages**.
3. Under **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / `/ (root)`
4. Click **Save**. Within 1–2 minutes, your Soundtracker is live online!

---

## 📜 Credits & Acknowledgments

- **Karsten Obarski**: Creator of the original *The Ultimate Soundtracker* (1987), inventor of the MOD tracker format.
- **The Mod Archive & Modland**: Preservation of historical Amiga module music.
- **Aminet**: Preservation of classic Amiga sample disks (ST-01 .. ST-05).
- **rewtnull**: Amiga Topaz font vectorization project.

---

## 📄 License

This project is open-source under the [MIT License](LICENSE).  
*Historical modules and sample libraries are included for educational, preservation, and non-commercial historical study.*
