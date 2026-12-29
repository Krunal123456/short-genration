#!/usr/bin/env python3
"""Generate Hindi voiceover + audio mix for the Bandar aur Magarmach short.
Uses macOS 'say' with the Lekha Hindi voice, same pipeline as panchatantra short."""
import subprocess, re, os

AUDIO_DIR = "temp_render/monkey_croc_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# Scene narration lines in Hindi
scenes = [
    ("scene1", "एक नटखट बंदर, मगरमच्छ की पीठ पर सवार, नदी पार कर रहा था। अचानक मगरमच्छ रुक गया, उसकी आँखों में चालाकी चमक उठी!"),
    ("scene2", "मगरमच्छ बोला—मेरी रानी को तुम्हारा दिल चाहिए! बंदर हँसते हुए बोला—अरे, मेरा दिल तो जामुन के पेड़ पर टंगा है, वापस चलो!"),
    ("scene3", "मगरमच्छ किनारे पहुँचा, बंदर फुर्ती से कूदकर ऊँची डाल पर चढ़ गया! मुसीबत में घबराहट नहीं, हाज़िरजवाबी बचाती है। ऐसी और कहानियों के लिए सब्सक्राइब करें!")
]

TARGET_DURATION = 10.0  # seconds per scene

for name, text in scenes:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    # 1. Generate speech with Lekha (Hindi voice)
    subprocess.run(["say", "-v", "Lekha", "-r", "185", "-o", aiff, text], check=True)
    subprocess.run(["ffmpeg", "-y", "-i", aiff, raw_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    
    # 2. Get duration
    out = subprocess.check_output(["afinfo", raw_wav]).decode()
    dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
    pad_len = max(0.0, TARGET_DURATION - dur)
    print(f"{name}: voiceover {dur:.2f}s, padding {pad_len:.2f}s -> {TARGET_DURATION}s")
    
    # 3. Pad to exactly 10.0s
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_wav,
        "-af", f"apad=whole_dur={TARGET_DURATION},atrim=0:{TARGET_DURATION}",
        padded_wav
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# 4. Concatenate padded voiceovers
concat_txt = os.path.join(AUDIO_DIR, "concat.txt")
with open(concat_txt, "w") as f:
    for name, _ in scenes:
        f.write(f"file '{name}_padded.wav'\n")

narration_master = os.path.join(AUDIO_DIR, "narration_master.wav")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", narration_master
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# 5. Create a simple ambient river + light music mix
# Use available SFX from the stickman skill
master_mix = os.path.join(AUDIO_DIR, "monkey_croc_master_mix.wav")

# Generate a gentle ambient tone as background
subprocess.run([
    "ffmpeg", "-y",
    "-i", narration_master,
    "-filter_complex",
    "[0:a]volume=1.0[narr];"
    "anoisesrc=d=30:c=pink:r=44100:a=0.012,afade=t=in:ss=0:d=2,afade=t=out:st=27:d=3[ambient];"
    "[narr][ambient]amix=inputs=2:duration=first:dropout_transition=2[out]",
    "-map", "[out]",
    master_mix
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

out = subprocess.check_output(["afinfo", master_mix]).decode()
dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
print(f"Master mix generated: {master_mix} ({dur:.2f}s)")
