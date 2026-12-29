#!/usr/bin/env python3
import subprocess, re, os

AUDIO_DIR = "temp_render/panchatantra_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# Define exact scene narration lines
scenes = [
    ("scene1", "क्या एक नन्हा खरगोश जंगल के खूंखार शेर को हरा सकता है? जब शेर ने उसे पकड़ना चाहा, तो नन्हे खरगोश ने एक चालाक चाल चली!"),
    ("scene2", "खरगोश बोला—महाराज! रास्ते में मुझे आपसे बड़ा शेर मिला! क्रोध में अंधा शेर, खरगोश के पीछे-पीछे गहरे पुराने कुएं तक आ पहुंचा।"),
    ("scene3", "शेर ने कुएं में झांका, अपनी परछाई को दूसरा शेर समझा और कूद पड़ा! ताकत से बड़ी होती है अक्ल! सब्सक्राइब जरूर करें!")
]

TARGET_DURATION = 10.0  # seconds per scene

for name, text in scenes:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    # 1. Generate speech with Lekha
    subprocess.run(["say", "-v", "Lekha", "-r", "185", "-o", aiff, text], check=True)
    subprocess.run(["ffmpeg", "-y", "-i", aiff, raw_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    
    # 2. Get duration
    out = subprocess.check_output(["afinfo", raw_wav]).decode()
    dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
    pad_len = max(0.0, TARGET_DURATION - dur)
    print(f"{name}: voiceover {dur:.2f}s, padding {pad_len:.2f}s -> {TARGET_DURATION}s")
    
    # 3. Pad to exactly 10.0s with apad and atrim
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

# 5. Mix with background music (bgm-scheming-weasel-faster.mp3) and SFX (splash_12.ogg at 25s)
bgm_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/music/bgm-scheming-weasel-faster.mp3"
splash_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/rubberduck-water-40/splash_12.ogg"
master_mix = os.path.join(AUDIO_DIR, "panchatantra_master_mix.wav")

subprocess.run([
    "ffmpeg", "-y",
    "-i", narration_master,
    "-i", bgm_file,
    "-i", splash_file,
    "-filter_complex",
    "[1:a]atrim=0:30.0,volume=0.14,afade=t=in:ss=0:d=1.5,afade=t=out:st=28.0:d=2.0[bgm];"
    "[2:a]adelay=23500|23500,volume=0.45[splash];"
    "[0:a][bgm][splash]amix=inputs=3:duration=first:dropout_transition=2[out]",
    "-map", "[out]",
    master_mix
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

out = subprocess.check_output(["afinfo", master_mix]).decode()
dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
print(f"Master mix generated: {master_mix} ({dur:.2f}s)")
