#!/usr/bin/env python3
"""
Multi-Voice Hindi Comedy Skit Audio Builder:
- Generates distinct character voices via edge-tts (--voice, --pitch, --rate)
- Trims leading silence, pads crisp 0.14s comic beat pauses
- Mixes with playful BGM + comic Foley SFX (pop, whoosh, stamp, sub_drop, chime)
- Outputs timings.json with exact start/end/speaker/subtitle/reaction per line
"""
import json, os, re, subprocess, sys, time

def get_duration(wav_path):
    out = subprocess.check_output(["afinfo", wav_path]).decode()
    return float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))

def main():
    manifest_path = sys.argv[1]
    with open(manifest_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    audio_dir = cfg["audio_dir"]
    os.makedirs(audio_dir, exist_ok=True)

    intro_sil = os.path.join(audio_dir, "intro_sil.wav")
    subprocess.run([
        "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
        "-t", "0.25", intro_sil
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    current_t = 0.25
    concat_files = ["file 'intro_sil.wav'\n"]
    timings = []

    for idx, line in enumerate(cfg["lines"], start=1):
        mp3 = os.path.join(audio_dir, f"line_{idx}.mp3")
        tight_wav = os.path.join(audio_dir, f"line_{idx}_tight.wav")
        voice = line.get("voice", "hi-IN-MadhurNeural")
        rate = line.get("rate", "+4%")
        pitch = line.get("pitch", "+0Hz")

        clean_text = line["text"].replace("—", ", ").replace("?!", "?")
        if not (os.path.exists(mp3) and os.path.getsize(mp3) > 1000):
            for attempt in range(5):
                try:
                    cmd = [
                        sys.executable, "-m", "edge_tts",
                        "--voice", voice,
                        "--rate", rate,
                        "--text", clean_text,
                        "--write-media", mp3
                    ]
                    if attempt < 2 and pitch != "+0Hz":
                        cmd.extend(["--pitch", pitch])
                    subprocess.run(cmd, check=True)
                    break
                except subprocess.CalledProcessError:
                    if attempt == 4:
                        raise
                    time.sleep(2)

        pad = line.get("pause", 0.14)
        subprocess.run([
            "ffmpeg", "-y", "-i", mp3,
            "-af", f"silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,apad=pad_dur={pad}",
            "-ar", "48000", "-ac", "2", tight_wav
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

        dur = get_duration(tight_wav)
        start_t = current_t
        end_t = current_t + dur
        timings.append({
            "index": idx,
            "speaker": line["speaker"],
            "expression": line.get("expression", "normal"),
            "reaction": line.get("reaction", ""),
            "sfx": line.get("sfx", ""),
            "start": round(start_t, 3),
            "end": round(end_t, 3),
            "speech_end": round(end_t - pad, 3),
            "duration": round(dur, 3),
            "subtitle": line["subtitle"]
        })
        current_t = end_t
        concat_files.append(f"file 'line_{idx}_tight.wav'\n")
        print(f"Line {idx} [{line['speaker']}]: {start_t:.2f}s -> {end_t:.2f}s | {line['subtitle']}")

    outro_sil = os.path.join(audio_dir, "outro_sil.wav")
    subprocess.run([
        "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
        "-t", "0.8", outro_sil
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    concat_files.append("file 'outro_sil.wav'\n")
    total_dur = round(current_t + 0.8, 2)

    concat_txt = os.path.join(audio_dir, "concat.txt")
    with open(concat_txt, "w", encoding="utf-8") as f:
        f.writelines(concat_files)

    narration_raw = os.path.join(audio_dir, "narration_raw.wav")
    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
        "-c", "copy", narration_raw
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    narration_mastered = os.path.join(audio_dir, "narration_mastered.wav")
    vocal_filter = (
        "highpass=f=95,"
        "equalizer=f=3000:t=q:w=1.2:g=3.0,"
        "acompressor=threshold=0.14:ratio=2.5:attack=10:release=100,"
        "loudnorm=I=-15:TP=-1.5:LRA=8"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", narration_raw,
        "-af", vocal_filter, "-ar", "48000", "-ac", "2", narration_mastered
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    # Mix using explainer-video mix_master.py for crisp -14 LUFS BGM + Foley SFX
    events = []
    for item in timings:
        if item["sfx"]:
            events.append({"t": item["start"], "sfx": item["sfx"], "gain": 0.45})
    events.append({"t": round(total_dur - 1.2, 2), "sfx": "chime", "gain": 0.55})

    events_json = os.path.join(audio_dir, "events.json")
    with open(events_json, "w", encoding="utf-8") as f:
        json.dump(events, f, indent=2)

    master_mix = os.path.join(audio_dir, "master_mix.wav")
    subprocess.run([
        sys.executable,
        "/Users/krunal/.cache/doorlessai/explainer-video/core/audio/mix_master.py",
        "--duration", str(total_dur),
        "--bgm", cfg.get("bgm", "bento_warm"),
        "--events-json", events_json,
        "--voice", narration_mastered,
        "--out", master_mix
    ], check=True)

    timing_out = os.path.join(audio_dir, "timings.json")
    with open(timing_out, "w", encoding="utf-8") as f:
        json.dump({
            "title": cfg["title"],
            "total_duration": total_dur,
            "master_mix": master_mix,
            "lines": timings
        }, f, ensure_ascii=False, indent=2)

    print(f"\n🎬 Comedy Skit Audio Master Ready: {master_mix} ({total_dur:.2f}s)")

if __name__ == "__main__":
    main()
