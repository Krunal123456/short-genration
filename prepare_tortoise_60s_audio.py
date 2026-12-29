#!/usr/bin/env python3
"""Generate ultra-clear 60-second studio-grade Hindi narration and Foley mix for
Episode 5: 'The Talkative Tortoise' (कछुआ और हंस / Kachhua aur Hans)."""
import subprocess, re, os

AUDIO_DIR = "temp_render/tortoise_60s_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# 6 scenes x 10.0 seconds = 60.0 seconds
scenes = [
    ("scene1", "भीषण सूखे के कारण तालाब सूखने लगा, तो दो हंसों ने अपने प्यारे दोस्त कछुए को एक बड़े गहरे सरोवर में ले जाने की अनोखी योजना बनाई!", 10.0),
    ("scene2", "हंसों ने कछुए के मुँह में एक मजबूत लकड़ी दबाई और कड़ी चेतावनी दी—चाहे कुछ भी हो जाए, रास्ते में अपना मुँह बिल्कुल मत खोलना!", 10.0),
    ("scene3", "दोनों हंस लकड़ी को चोंच में दबाकर कछुए समेत नीले आसमान में उड़ चले! नीचे हरी-भरी घाटियाँ और गाँव देखकर कछुआ खुशी से फूला न समाया!", 10.0),
    ("scene4", "तभी जब वे एक गाँव के ऊपर से गुजरे, तो नीचे खड़े लोग आश्चर्य से हँसने लगे—अरे देखो, आसमान में कछुआ उड़ रहा है!", 10.0),
    ("scene5", "लोगों का मज़ाक सुनकर घमंडी कछुए से रहा न गया! उसने जैसे ही चिल्लाने के लिए मुँह खोला, लकड़ी से उसकी पकड़ छूट गई और वह नीचे गिरने लगा!", 10.0),
    ("scene6", "धड़ाम से पानी में गिरकर कछुए को अकल आई! सीख: समय पर मौन रहना ही सबसे बड़ी समझदारी है! ऐसी और कहानियों के लिए चैनल को सब्सक्राइब करें!", 10.0)
]

TOTAL_DURATION = sum(s[2] for s in scenes) # 60.0 seconds

# Step 1: Synthesize clean speech for each scene
for name, text, target_dur in scenes:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    # Generate speech with natural cadence using Lekha voice
    subprocess.run(["say", "-v", "Lekha", "-r", "165", "-o", aiff, text], check=True)
    subprocess.run(["ffmpeg", "-y", "-i", aiff, raw_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    
    out = subprocess.check_output(["afinfo", raw_wav]).decode()
    dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
    pad_len = max(0.0, target_dur - dur)
    print(f"{name}: voice {dur:.2f}s, target {target_dur}s (pad {pad_len:.2f}s)")
    
    # Pad to exact target beat duration
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_wav,
        "-af", f"apad=whole_dur={target_dur},atrim=0:{target_dur}",
        padded_wav
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Step 2: Concatenate all 6 scene voices
concat_txt = os.path.join(AUDIO_DIR, "concat.txt")
with open(concat_txt, "w") as f:
    for name, _, _ in scenes:
        f.write(f"file '{name}_padded.wav'\n")

narration_raw = os.path.join(AUDIO_DIR, "narration_raw.wav")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", narration_raw
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Step 3: Vocal Mastering Chain
# High-pass at 110Hz, presence boost at 3200Hz, gentle compression, loudnorm to -16 LUFS
narration_mastered = os.path.join(AUDIO_DIR, "narration_mastered.wav")
vocal_filter = (
    "highpass=f=110,"
    "equalizer=f=3200:t=q:w=1.2:g=3.5,"
    "acompressor=threshold=0.12:ratio=2.5:attack=10:release=100,"
    "loudnorm=I=-16:TP=-1.5:LRA=9"
)
subprocess.run([
    "ffmpeg", "-y", "-i", narration_raw,
    "-af", vocal_filter,
    "-ar", "48000", "-ac", "2",
    narration_mastered
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Step 4: Final Mix with Melodic Acoustic Soundtrack + Wind & Splash SFX
bgm_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/music/bgm-scheming-weasel-faster.mp3"
splash_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/rubberduck-water-40/splash_12.ogg"
master_mix = os.path.join(AUDIO_DIR, "tortoise_60s_master_mix.wav")

# Splash at 51.5s (when tortoise hits the water)
mix_filter = (
    "[1:a]atrim=0:60.0,volume=0.11,afade=t=in:ss=0:d=1.5,afade=t=out:st=57.0:d=3.0[bgm];"
    "[2:a]adelay=51500|51500,volume=0.55[splash];"
    "[0:a][bgm][splash]amix=inputs=3:duration=first:dropout_transition=2[out]"
)

subprocess.run([
    "ffmpeg", "-y",
    "-i", narration_mastered,
    "-i", bgm_file,
    "-i", splash_file,
    "-filter_complex", mix_filter,
    "-map", "[out]",
    "-ar", "48000",
    master_mix
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

out = subprocess.check_output(["afinfo", master_mix]).decode()
dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
print(f"\n🎉 60-Second Master Audio Mix Ready: {master_mix} ({dur:.2f}s, 48kHz Stereo)")
