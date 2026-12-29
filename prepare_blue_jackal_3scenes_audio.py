#!/usr/bin/env python3
import subprocess, re, os

AUDIO_DIR = "temp_render/blue_jackal_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# 3 scenes of ~11.5 seconds each = 34.5 seconds
scenes = [
    ("scene1", "भूख से व्याकुल एक सियार भोजन की तलाश में गांव में जा घुसा, जहां कुत्तों से बचने के लिए वह रंगरेज के घर में छिप गया।", 11.5),
    ("scene2", "छिपने के चक्कर में वह नीले रंग के बड़े हौद में जा गिरा! सुबह जब वह निकला, तो सिर से पैर तक चमकीले नीले रंग का हो चुका था!", 11.5),
    ("scene3", "जंगल में शेर और हाथी उसे कोई दिव्य प्राणी समझकर झुक गए! लेकिन रूप बदलने से असलियत नहीं बदलती। सब्सक्राइब करें!", 11.5)
]

for name, text, target_dur in scenes:
    aiff = os.path.join(AUDIO_DIR, f"{name}_3s.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_3s_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_3s_padded.wav")
    
    subprocess.run(["say", "-v", "Lekha", "-r", "175", "-o", aiff, text], check=True)
    subprocess.run(["ffmpeg", "-y", "-i", aiff, raw_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    
    out = subprocess.check_output(["afinfo", raw_wav]).decode()
    dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
    pad_len = max(0.0, target_dur - dur)
    print(f"{name}: voiceover {dur:.2f}s, target {target_dur}s (pad {pad_len:.2f}s)")
    
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_wav,
        "-af", f"apad=whole_dur={target_dur},atrim=0:{target_dur}",
        padded_wav
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

concat_txt = os.path.join(AUDIO_DIR, "concat_3s.txt")
with open(concat_txt, "w") as f:
    for name, _, _ in scenes:
        f.write(f"file '{name}_3s_padded.wav'\n")

narration_master = os.path.join(AUDIO_DIR, "narration_master_3s.wav")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", narration_master
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

master_mix = os.path.join(AUDIO_DIR, "blue_jackal_master_mix_3s.wav")
subprocess.run([
    "ffmpeg", "-y",
    "-i", narration_master,
    "-filter_complex",
    "[0:a]volume=1.0[narr];"
    "anoisesrc=d=34.5:c=pink:r=44100:a=0.010,afade=t=in:ss=0:d=1.5,afade=t=out:st=32.0:d=2.5[ambient];"
    "[narr][ambient]amix=inputs=2:duration=first:dropout_transition=2[out]",
    "-map", "[out]",
    master_mix
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

out = subprocess.check_output(["afinfo", master_mix]).decode()
dur = float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))
print(f"Master mix generated: {master_mix} ({dur:.2f}s)")
