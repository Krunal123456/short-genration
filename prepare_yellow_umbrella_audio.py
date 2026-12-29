#!/usr/bin/env python3
import subprocess, re, os

AUDIO_DIR = "temp_render/yellow_umbrella_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

scenes = [
    ("scene1", "They say summer rain only falls when the sky has a secret to share. And on that windy Tuesday, I had no umbrella."),
    ("scene2", "Without a word, the storm disappeared behind bright yellow canvas. For the first time all year, I forgot where I was rushing to."),
    ("scene3", "The train came and went. But some destinations are not places on a map. Hit subscribe for more stories worth pausing for.")
]

TARGET_DURATION = 10.0

for name, text in scenes:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    subprocess.run(["say", "-v", "Daniel", "-r", "160", "-o", aiff, text], check=True)
    subprocess.run(["ffmpeg", "-y", "-i", aiff, raw_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    
    out = subprocess.check_output(["afinfo", raw_wav]).decode()
    dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
    pad_len = max(0.0, TARGET_DURATION - dur)
    print(f"{name}: voiceover {dur:.2f}s, padding {pad_len:.2f}s -> {TARGET_DURATION}s")
    
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_wav,
        "-af", f"apad=whole_dur={TARGET_DURATION},atrim=0:{TARGET_DURATION}",
        padded_wav
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Concatenate padded voiceovers
concat_txt = os.path.join(AUDIO_DIR, "concat.txt")
with open(concat_txt, "w") as f:
    for name, _ in scenes:
        f.write(f"file '{name}_padded.wav'\n")

narration_master = os.path.join(AUDIO_DIR, "narration_master.wav")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", narration_master
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Mix with BGM and ambient rain / bell SFX
bgm_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/music/bgm-teller-of-the-tales.mp3"
rain_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/rubberduck-water-40/loop_rain.ogg"
bell_file = ".agents/skills/stickman/sfx/impactbell-heavy-001.ogg"
master_mix = os.path.join(AUDIO_DIR, "yellow_umbrella_master_mix.wav")

subprocess.run([
    "ffmpeg", "-y",
    "-i", narration_master,
    "-i", bgm_file,
    "-stream_loop", "-1", "-i", rain_file,
    "-i", bell_file,
    "-filter_complex",
    "[1:a]atrim=0:30.0,volume=0.18,afade=t=in:ss=0:d=2.0,afade=t=out:st=27.5:d=2.5[bgm];"
    "[2:a]atrim=0:30.0,volume=0.22,afade=t=in:ss=0:d=1.5,afade=t=out:st=18.0:d=2.0[rain];"
    "[3:a]adelay=20200|20200,volume=0.25[bell];"
    "[0:a][bgm][rain][bell]amix=inputs=4:duration=first:dropout_transition=2[out]",
    "-map", "[out]",
    master_mix
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

out = subprocess.check_output(["afinfo", master_mix]).decode()
dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
print(f"Master mix generated: {master_mix} ({dur:.2f}s)")
