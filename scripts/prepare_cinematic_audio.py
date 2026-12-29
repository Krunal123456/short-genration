#!/usr/bin/env python3
"""
Cinematic Audio Builder for Panchatantra Short Films:
- Expressive neural Hindi narration (hi-IN-MadhurNeural) with natural theatrical pacing
- Layered nature ambience (birds), subtle wing swish & water splash SFX
- Warm storytelling soundtrack (bgm-teller-of-the-tales.mp3) ducked smoothly beneath dialogue
"""
import json, os, re, subprocess, sys

def get_duration(wav_path):
    out = subprocess.check_output(["afinfo", wav_path]).decode()
    return float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))

def main():
    manifest_path = sys.argv[1]
    with open(manifest_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    audio_dir = cfg["audio_dir"]
    os.makedirs(audio_dir, exist_ok=True)
    voice = cfg.get("voice", "hi-IN-MadhurNeural")
    rate = cfg.get("rate", "+2%")

    beat_timings = []
    # 0.35s crisp cinema opening before narration starts immediately
    intro_sil = os.path.join(audio_dir, "intro_sil.wav")
    subprocess.run([
        "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
        "-t", "0.35", intro_sil
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    current_t = 0.35
    concat_files = ["file 'intro_sil.wav'\n"]

    for idx, beat in enumerate(cfg["beats"], start=1):
        mp3 = os.path.join(audio_dir, f"beat_{idx}.mp3")
        tight_wav = os.path.join(audio_dir, f"beat_{idx}_tight.wav")

        for attempt in range(3):
            try:
                subprocess.run([
                    sys.executable, "-m", "edge_tts",
                    "--voice", voice,
                    "--rate", rate,
                    "--text", beat["narration"],
                    "--write-media", mp3
                ], check=True)
                break
            except subprocess.CalledProcessError:
                if attempt == 2:
                    raise
                import time; time.sleep(2)

        # Crisp 0.25s breath pause between beats
        subprocess.run([
            "ffmpeg", "-y", "-i", mp3,
            "-af", "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,apad=pad_dur=0.25",
            "-ar", "48000", "-ac", "2", tight_wav
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

        dur = get_duration(tight_wav)
        start_t = 0.0 if idx == 1 else current_t
        end_t = current_t + dur
        beat_timings.append({
            "index": idx,
            "scene": beat["scene"],
            "start": round(start_t, 3),
            "end": round(end_t, 3),
            "duration": round(end_t - start_t, 3),
            "subtitle": beat["subtitle"]
        })
        current_t = end_t
        concat_files.append(f"file 'beat_{idx}_tight.wav'\n")
        print(f"Beat {idx} ({beat['scene']}): {start_t:.2f}s -> {end_t:.2f}s")

    # 1.0s reflective outro tail
    outro_sil = os.path.join(audio_dir, "outro_sil.wav")
    subprocess.run([
        "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
        "-t", "1.0", outro_sil
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    concat_files.append("file 'outro_sil.wav'\n")
    beat_timings[-1]["end"] = round(current_t + 1.0, 3)
    beat_timings[-1]["duration"] = round(beat_timings[-1]["end"] - beat_timings[-1]["start"], 3)
    total_dur = round(current_t + 1.0, 2)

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
        "equalizer=f=3200:t=q:w=1.2:g=3.2,"
        "acompressor=threshold=0.14:ratio=2.5:attack=10:release=100,"
        "loudnorm=I=-15:TP=-1.5:LRA=8"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", narration_raw,
        "-af", vocal_filter, "-ar", "48000", "-ac", "2", narration_mastered
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    # Mix storytelling BGM + gentle bird ambience + timed swish & splash SFX
    bgm_file = cfg["bgm_file"]
    ambient_file = cfg["ambient_file"]
    swish_file = cfg["swish_file"]
    splash_file = cfg["splash_file"]
    master_mix = os.path.join(audio_dir, "master_mix.wav")

    # Find timestamps for flight swish (beat 4 start) and pond return splash (beat 8 mid)
    b4_ms = int(beat_timings[3]["start"] * 1000)
    b6_ms = int(beat_timings[5]["start"] * 1000)
    b8_ms = int((beat_timings[7]["start"] + 2.5) * 1000)
    fade_out_st = max(0.0, total_dur - 3.0)

    mix_filter = (
        f"[1:a]atrim=0:{total_dur},volume=0.13,afade=t=in:ss=0:d=1.8,afade=t=out:st={fade_out_st}:d=3.0[bgm];"
        f"[2:a]aloop=loop=-1:size=2e+09,atrim=0:{total_dur},volume=0.04,afade=t=in:ss=0:d=1.5,afade=t=out:st={fade_out_st}:d=2.5[amb];"
        f"[3:a]adelay={b4_ms}|{b4_ms},volume=0.30[swish1];"
        f"[3:a]adelay={b6_ms}|{b6_ms},volume=0.28[swish2];"
        f"[4:a]adelay={b8_ms}|{b8_ms},volume=0.40[splash];"
        f"[0:a][bgm][amb][swish1][swish2][splash]amix=inputs=6:duration=first:dropout_transition=2[out]"
    )

    subprocess.run([
        "ffmpeg", "-y",
        "-i", narration_mastered,
        "-i", bgm_file,
        "-i", ambient_file,
        "-i", swish_file,
        "-i", splash_file,
        "-filter_complex", mix_filter,
        "-map", "[out]",
        "-ar", "48000",
        master_mix
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    timing_out = os.path.join(audio_dir, "timings.json")
    with open(timing_out, "w", encoding="utf-8") as f:
        json.dump({
            "title": cfg["title"],
            "subtitle_series": cfg["subtitle_series"],
            "total_duration": total_dur,
            "master_mix": master_mix,
            "beats": beat_timings
        }, f, ensure_ascii=False, indent=2)

    print(f"\n🎬 Cinematic Audio Master Ready: {master_mix} ({total_dur:.2f}s)")

if __name__ == "__main__":
    main()
