#!/usr/bin/env python3
"""Generate ultra-clear studio-grade Hindi narration and Foley mix for
'चालाक खरगोश और घमंडी शेर' (The Clever Rabbit and the Arrogant Lion)."""
import subprocess, re, os

AUDIO_DIR = "temp_render/clever_rabbit_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

beats = [
    ("beat1", "जंगल में एक घमंडी शेर रोज जानवरों का शिकार करता था। जब नन्हे खरगोश की बारी आई, तो उसने बुद्धि से शेर को सबक सिखाने की ठानी!", 10.5),
    ("beat2", "खरगोश जानबूझकर देर से पहुंचा और बोला—महाराज! रास्ते में मुझे आपसे भी बड़ा शेर मिला, जो खुद को जंगल का असली राजा बता रहा था!", 10.5),
    ("beat3", "क्रोध में अंधा शेर दहाड़ा—मुझे तुरंत उसके पास ले चलो! नन्हा खरगोश उसे जंगल के गहरे पुराने कुएं की ओर ले गया।", 10.5),
    ("beat4", "शेर ने कुएं में झांका, पानी में अपनी परछाई देखकर दहाड़ लगाई, और दूसरे शेर को मारने के लिए सीधे कुएं में कूद पड़ा!", 10.5),
    ("beat5", "शेर डूब गया और जंगल भयमुक्त हो गया! सीख: ताकत से बड़ी हमेशा अक्ल होती है। ऐसी और कहानियों के लिए सब्सक्राइब करें!", 10.0)
]

TOTAL_DURATION = sum(b[2] for b in beats) # 52.0 seconds

# Step 1: Generate clean speech files with Lekha
for name, text, target_dur in beats:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    # Generate speech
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

# Step 2: Concatenate beats into master dialogue track
concat_txt = os.path.join(AUDIO_DIR, "concat.txt")
with open(concat_txt, "w") as f:
    for name, _, _ in beats:
        f.write(f"file '{name}_padded.wav'\n")

narration_raw = os.path.join(AUDIO_DIR, "narration_raw.wav")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", narration_raw
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Step 3: Vocal Mastering Chain
# - High-pass at 110Hz to eliminate muddy low end
# - Equalizer presence boost at 3200Hz (+3.5dB) for crystal clear consonants
# - Compression to even out speech peaks
# - Loudness normalization to -16 LUFS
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

# Step 4: Final Mix with Melodic Music & Splash SFX
bgm_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/music/bgm-scheming-weasel-faster.mp3"
splash_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/rubberduck-water-40/splash_12.ogg"
master_mix = os.path.join(AUDIO_DIR, "clever_rabbit_master_mix.wav")

# Splash at 38.5s (when lion jumps into well)
mix_filter = (
    "[1:a]atrim=0:52.0,volume=0.10,afade=t=in:ss=0:d=1.5,afade=t=out:st=49.0:d=3.0[bgm];"
    "[2:a]adelay=38500|38500,volume=0.45[splash];"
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
print(f"\n🎉 52-Second Ultra-Clear Audio Mix Ready: {master_mix} ({dur:.2f}s, 48kHz Stereo)")
