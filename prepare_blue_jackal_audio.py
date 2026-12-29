#!/usr/bin/env python3
import subprocess, re, os

AUDIO_DIR = "temp_render/blue_jackal_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# 5 scenes, 10 seconds each = 50 seconds total
scenes = [
    ("scene1", "भूख से बेहाल एक सियार भोजन की तलाश में गांव में घुस गया, जहां कुत्तों से बचने के लिए वह रंगरेज के घर में जा छुपा।"),
    ("scene2", "छिपने के चक्कर में वह नीले रंग के बड़े हौद में जा गिरा! सुबह जब वह बाहर निकला, तो वह पूरा चमकीले नीले रंग का हो चुका था!"),
    ("scene3", "जंगल में शेर और हाथी उसे कोई अनोखा दिव्य प्राणी समझकर झुक गए, और नीले सियार को जंगल का नया राजा बना दिया!"),
    ("scene4", "एक पूर्णिमा की रात, दूर से सियारों के झुंड के चिल्लाने की आवाज आई। अपनी आदत से मजबूर, नीला सियार खुद को रोक न पाया!"),
    ("scene5", "उसकी आवाज सुनते ही सब समझ गए कि वह सिर्फ एक सियार है! जानवरों ने उसे भगा दिया। सीख: ढोंग से सम्मान नहीं मिलता! सब्सक्राइब करें!")
]

TARGET_DURATION = 10.0  # seconds per scene

for name, text in scenes:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    # 1. Generate speech with Lekha (Hindi voice)
    subprocess.run(["say", "-v", "Lekha", "-r", "180", "-o", aiff, text], check=True)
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

# 5. Master audio mix with atmospheric bed
master_mix = os.path.join(AUDIO_DIR, "blue_jackal_master_mix.wav")

subprocess.run([
    "ffmpeg", "-y",
    "-i", narration_master,
    "-filter_complex",
    "[0:a]volume=1.0[narr];"
    "anoisesrc=d=50:c=pink:r=44100:a=0.010,afade=t=in:ss=0:d=2.0,afade=t=out:st=47.0:d=3.0[ambient];"
    "[narr][ambient]amix=inputs=2:duration=first:dropout_transition=2[out]",
    "-map", "[out]",
    master_mix
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

out = subprocess.check_output(["afinfo", master_mix]).decode()
dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
print(f"Master mix generated: {master_mix} ({dur:.2f}s)")
