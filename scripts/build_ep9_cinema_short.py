#!/usr/bin/env python3
"""Assemble Episode 9 (कबूतर और जाल) from real HD Pixabay clips + cinema overlays."""
import json, os, subprocess

DL = "/Users/krunal/.gemini/antigravity/brain/aafe4b65-638c-481a-9cfb-17044243a7e4/browser_sandbox/downloads"
TIMINGS = "temp_render/ep9_pigeons_net_audio/timings.json"
OVERLAY_DIR = "temp_render/ep9_overlays"
SEG_DIR = "temp_render/ep9_segments"
OUTPUT = "output/panchatantra_kabutar_aur_jaal_cinema.mp4"

os.makedirs(SEG_DIR, exist_ok=True)
with open(TIMINGS, "r", encoding="utf-8") as f:
    data = json.load(f)

# Map each beat to (source_clip, start_offset_sec)
CLIP_MAP = [
    (f"{DL}/8623-212638552.mp4", 0.0),      # 1. hook_flock
    (f"{DL}/203449-921267347.mp4", 0.0),    # 2. grain_trap (forest)
    (f"{DL}/148926-795041622.mp4", 0.0),    # 3. pigeons_land
    (f"{DL}/148926-795041622.mp4", 5.0),    # 4. panic_king
    (f"{DL}/212476.mp4", 1.0),              # 5. hunter_approaches
    (f"{DL}/8623-212638552.mp4", 4.0),      # 6. unity_lift
    (f"{DL}/65809-515379610.mp4", 0.0),     # 7. mouse_friend
    (f"{DL}/8623-212638552.mp4", 1.5),      # 8. moral_end
]

FADE = 0.45
beats = data["beats"]
seg_files = []

for idx, beat in enumerate(beats):
    src_clip, offset = CLIP_MAP[idx]
    overlay_png = os.path.join(OVERLAY_DIR, f"sub_{idx+1}.png")
    seg_out = os.path.join(SEG_DIR, f"seg_{idx+1}.mp4")
    dur = beat["duration"] + (FADE if idx < len(beats) - 1 else 0.0)

    vf = (
        "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,"
        "crop=1080:1920,fps=30,setsar=1,"
        "eq=contrast=1.06:brightness=0.01:saturation=1.14[bg];"
        "[bg][1:v]overlay=0:0:format=auto[out]"
    )
    subprocess.run([
        "ffmpeg", "-y",
        "-stream_loop", "-1", "-ss", str(offset), "-t", f"{dur:.3f}", "-i", src_clip,
        "-i", overlay_png,
        "-filter_complex", vf,
        "-map", "[out]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
        "-an", seg_out
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    seg_files.append((seg_out, dur))
    print(f"Built segment {idx+1}/{len(beats)}: {seg_out} ({dur:.2f}s)")

# Chain segments with smooth xfade cross-dissolves
inputs = []
for sf, _ in seg_files:
    inputs.extend(["-i", sf])
inputs.extend(["-i", data["master_mix"]])

filter_parts = []
cur_label = "[0:v]"
acc_offset = 0.0
for idx in range(len(seg_files) - 1):
    acc_offset += seg_files[idx][1] - FADE
    next_in = f"[{idx+1}:v]"
    out_label = f"[v{idx+1}]" if idx < len(seg_files) - 2 else "[vout]"
    filter_parts.append(f"{cur_label}{next_in}xfade=transition=fade:duration={FADE}:offset={acc_offset:.3f}{out_label}")
    cur_label = out_label

audio_idx = len(seg_files)
subprocess.run([
    "ffmpeg", "-y",
    *inputs,
    "-filter_complex", ";".join(filter_parts),
    "-map", "[vout]",
    "-map", f"{audio_idx}:a",
    "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "256k",
    "-shortest",
    OUTPUT
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

print(f"\n🎬 Real HD Cinema Short Ready: {OUTPUT} ({os.path.getsize(OUTPUT)/(1024*1024):.1f} MB)")
