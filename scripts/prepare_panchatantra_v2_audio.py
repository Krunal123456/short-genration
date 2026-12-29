#!/usr/bin/env python3
"""
Reusable Viral Panchatantra v2 Audio Builder:
- Uses expressive Hindi neural voice (hi-IN-MadhurNeural) via edge-tts
- Strips leading/trailing dead air so pacing is tight and scroll-stopping
- Masters vocals to -14 LUFS for mobile phone speakers
- Mixes ducked BGM + timed SFX
Usage: python3 scripts/prepare_panchatantra_v2_audio.py <manifest.json>
"""
import json, os, re, subprocess, sys

def get_duration(wav_path):
    out = subprocess.check_output(["afinfo", wav_path]).decode()
    return float(re.search(r"estimated duration:\s*([\d\.]+)", out).group(1))

def main():
    if len(sys.argv) < 2:
        print("Usage: prepare_panchatantra_v2_audio.py <manifest.json>")
        sys.exit(1)

    with open(sys.argv[1], "r", encoding="utf-8") as f:
        cfg = json.load(f)

    audio_dir = cfg["audio_dir"]
    os.makedirs(audio_dir, exist_ok=True)
    voice = cfg.get("voice", "hi-IN-MadhurNeural")
    rate = cfg.get("rate", "+10%")

    beat_timings = []
    current_t = 0.0
    concat_files = []

    for idx, beat in enumerate(cfg["beats"], start=1):
        mp3 = os.path.join(audio_dir, f"beat_{idx}.mp3")
        raw_wav = os.path.join(audio_dir, f"beat_{idx}_raw.wav")
        tight_wav = os.path.join(audio_dir, f"beat_{idx}_tight.wav")

        subprocess.run([
            sys.executable, "-m", "edge_tts",
            "--voice", voice,
            "--rate", rate,
            "--text", beat["narration"],
            "--write-media", mp3
        ], check=True)

        subprocess.run([
            "ffmpeg", "-y", "-i", mp3,
            "-af", "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,apad=pad_dur=0.25",
            "-ar", "48000", "-ac", "2", tight_wav
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

        dur = get_duration(tight_wav)
        beat_timings.append({
            "index": idx,
            "start": round(current_t, 3),
            "end": round(current_t + dur, 3),
            "duration": round(dur, 3),
            "image": beat["image"],
            "caption_top": beat.get("caption_top", ""),
            "caption_bottom": beat.get("caption_bottom", ""),
            "motion": beat.get("motion", "zoom_in")
        })
        current_t += dur
        concat_files.append(f"file 'beat_{idx}_tight.wav'\n")
        print(f"Beat {idx}: {dur:.2f}s | {beat['narration'][:45]}...")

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
        "highpass=f=100,"
        "equalizer=f=3400:t=q:w=1.2:g=3.5,"
        "acompressor=threshold=0.12:ratio=3.0:attack=8:release=80,"
        "loudnorm=I=-14:TP=-1.2:LRA=7"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", narration_raw,
        "-af", vocal_filter, "-ar", "48000", "-ac", "2", narration_mastered
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    total_dur = round(current_t, 2)
    bgm_file = cfg.get("bgm_file", ".agents/skills/directing-stickman-videos/assets/b-audio-library/audio/music/bgm-scheming-weasel-faster.mp3")
    master_mix = os.path.join(audio_dir, "master_mix.wav")

    fade_out_start = max(0.0, total_dur - 2.0)
    mix_filter = (
        f"[1:a]atrim=0:{total_dur},volume=0.10,afade=t=in:ss=0:d=0.8,afade=t=out:st={fade_out_start}:d=2.0[bgm];"
        f"[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[out]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", narration_mastered, "-i", bgm_file,
        "-filter_complex", mix_filter, "-map", "[out]", "-ar", "48000", master_mix
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

    timing_out = os.path.join(audio_dir, "timings.json")
    with open(timing_out, "w", encoding="utf-8") as f:
        json.dump({
            "total_duration": total_dur,
            "master_mix": master_mix,
            "hook_badge": cfg.get("hook_badge", "😱 1 गलती और सब खत्म!"),
            "series_badge": cfg.get("series_badge", "✨ पंचतंत्र की कहानी"),
            "moral_text": cfg.get("moral_text", ""),
            "beats": beat_timings
        }, f, ensure_ascii=False, indent=2)

    print(f"\n🎉 Viral v2 Audio Master Ready: {master_mix} ({total_dur:.2f}s) | Timings: {timing_out}")

if __name__ == "__main__":
    main()
