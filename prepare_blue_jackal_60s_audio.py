#!/usr/bin/env python3
"""Generate ultra-clear 60-second studio-grade Hindi narration and Foley mix for
'नीला सियार' (The Blue Jackal) across 6 scenes x 10 seconds each."""
import subprocess, re, os

AUDIO_DIR = "temp_render/blue_jackal_60s_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# 6 scenes x 10.0 seconds = 60.0 seconds
scenes = [
    ("scene1", "कुत्तों से बचकर भागता एक सियार, रंगरेज के नीले हौद में जा गिरा! जब वह बाहर निकला, तो सिर से पैर तक चमकीले नीले रंग में रंगा हुआ था!", 10.0),
    ("scene2", "जंगल में नीले रंग का अनोखा रूप देखकर, शेर, बाघ और हिरण दंग रह गए। सियार ने ढोंग रचा कि उसे देवताओं ने जंगल का राजा बनाकर भेजा है!", 10.0),
    ("scene3", "ऊँची चट्टान पर बैठकर वह राजाओं की तरह हुक्म चलाने लगा। सभी जानवर उसके चरणों में मीठे फलों के उपहार अर्पित करते, और उसका घमंड बढ़ता ही गया।", 10.0),
    ("scene4", "उसने दूसरे साधारण सियारों को जंगल से बाहर निकाल दिया। तभी एक शाम, दूर घाटी से सियारों के झुंड के चिल्लाने की आवाज़ गूंज उठी!", 10.0),
    ("scene5", "अपनी जन्मजात फितरत के आगे वह खुद को रोक न सका! उसने चाँद की तरफ मुँह उठाकर जोर से चिल्लाना शुरू कर दिया! सारा सच सबके सामने आ गया!", 10.0),
    ("scene6", "जानवर गुस्से से भर गए और नीला सियार जान बचाकर भाग निकला! सीख: झूठ का मुखौटा ज़्यादा देर नहीं टिकता! ऐसी और कहानियों के लिए चैनल को सब्सक्राइब करें!", 10.0)
]

TOTAL_DURATION = sum(s[2] for s in scenes) # 60.0 seconds

# Step 1: Synthesize clean speech for each scene
for name, text, target_dur in scenes:
    aiff = os.path.join(AUDIO_DIR, f"{name}.aiff")
    raw_wav = os.path.join(AUDIO_DIR, f"{name}_raw.wav")
    padded_wav = os.path.join(AUDIO_DIR, f"{name}_padded.wav")
    
    # Generate speech with natural cadence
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

# Step 4: Final Mix with Melodic Acoustic Soundtrack + Splash SFX
bgm_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/music/bgm-scheming-weasel-faster.mp3"
splash_file = ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/rubberduck-water-40/splash_12.ogg"
master_mix = os.path.join(AUDIO_DIR, "blue_jackal_60s_master_mix.wav")

# Splash at 3.2s (when jackal falls into indigo vat)
mix_filter = (
    "[1:a]atrim=0:60.0,volume=0.10,afade=t=in:ss=0:d=1.5,afade=t=out:st=57.0:d=3.0[bgm];"
    "[2:a]adelay=3200|3200,volume=0.45[splash];"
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
print(f"\n🎉 60-Second Ultra-Clear Master Audio Mix Ready: {master_mix} ({dur:.2f}s, 48kHz Stereo)")
