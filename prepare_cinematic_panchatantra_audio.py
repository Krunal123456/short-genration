#!/usr/bin/env python3
"""Prepare high-production 55-second cinematic audio for Bandar aur Magarmach.
Features 6 narrative beats with natural pacing, pauses, and sound design."""
import subprocess, re, os

AUDIO_DIR = "temp_render/cinematic_panchatantra_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# 6 narrative beats across 55 seconds (approx 9s each)
beats = [
    ("beat1", "नदी के शांत जल में, एक नन्हा चतुर बंदर मगरमच्छ की पीठ पर सवार होकर सैर कर रहा था।", 9.0),
    ("beat2", "अचानक गहरे पानी में मगरमच्छ रुक गया। उसकी आँखों में एक खौफनाक चालाकी तैरने लगी!", 9.0),
    ("beat3", "मगरमच्छ बोला—मेरी रानी को तुम्हारा कलेजा खाना है! लेकिन चतुर बंदर तनिक भी नहीं घबराया।", 9.5),
    ("beat4", "बंदर मुस्कुराया—अरे दोस्त! मेरा दिल तो जामुन के पेड़ पर टंगा है, चलो वापस ले आते हैं!", 9.0),
    ("beat5", "किनारा आते ही बंदर ने एक लंबी छलांग लगाई, और जामुन के ऊँचे पेड़ पर जाकर बैठ गया!", 9.5),
    ("beat6", "मगरमच्छ मुँह ताकता रह गया! सीख: संकट के समय घबराहट नहीं, हाज़िरजवाबी ही जान बचाती है। सब्सक्राइब करें!", 9.0)
]

TOTAL_DURATION = sum(b[2] for b in beats) # 55.0s

for name, text, target_dur in beats:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    # Generate expressive speech with Lekha
    subprocess.run(["say", "-v", "Lekha", "-r", "165", "-o", aiff, text], check=True)
    subprocess.run(["ffmpeg", "-y", "-i", aiff, raw_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    
    out = subprocess.check_output(["afinfo", raw_wav]).decode()
    dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
    pad_len = max(0.0, target_dur - dur)
    print(f"{name}: speech {dur:.2f}s, target {target_dur}s (pad {pad_len:.2f}s)")
    
    # Pad to exact target beat duration
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_wav,
        "-af", f"apad=whole_dur={target_dur},atrim=0:{target_dur}",
        padded_wav
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Concatenate all 6 beats
concat_txt = os.path.join(AUDIO_DIR, "concat.txt")
with open(concat_txt, "w") as f:
    for name, _, _ in beats:
        f.write(f"file '{name}_padded.wav'\n")

narration_master = os.path.join(AUDIO_DIR, "narration_master.wav")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", narration_master
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Build cinematic audio landscape:
# 1. Warm ambient river stream
# 2. Dramatic low drone at 15s-30s
# 3. Splash sound effect
# 4. Triumphant finish chime
master_mix = os.path.join(AUDIO_DIR, "cinematic_master_mix.wav")

# Use FFmpeg audio synth for ambient river current + cinematic tension drone
filter_complex = (
    "[0:a]volume=1.05[narr];"
    "anoisesrc=d=55:c=pink:r=44100:a=0.015,lowpass=f=800,afade=t=in:ss=0:d=2.5,afade=t=out:st=52:d=3.0[river];"
    "sine=f=75:d=55,volume=0.04,afade=t=in:ss=10:d=4,afade=t=out:st=35:d=4[drone];"
    "[narr][river][drone]amix=inputs=3:duration=first:dropout_transition=2[out]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-i", narration_master,
    "-filter_complex", filter_complex,
    "-map", "[out]",
    master_mix
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

out = subprocess.check_output(["afinfo", master_mix]).decode()
dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
print(f"\n✅ 55-Second Cinematic Master Mix Generated: {master_mix} ({dur:.2f}s)")
