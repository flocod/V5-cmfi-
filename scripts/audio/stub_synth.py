#!/usr/bin/env python3
"""
Stub de synthèse pour le développement local (Windows) : même CLI que piper_synth.py
mais génère un MP3 de test (sinus) avec ffmpeg, durée proportionnelle au nombre de mots.

Permet de tester la route /api/audio et le lecteur sans installer Piper :
  PIPER_SYNTH=scripts/audio/stub_synth.py PIPER_PYTHON=<python> ...
"""
import argparse
import os
import shutil
import subprocess
import sys


def main():
    ap = argparse.ArgumentParser(description="Stub synthèse -> MP3 (dev)")
    ap.add_argument("--model", required=False)
    ap.add_argument("--out", required=True)
    ap.add_argument("--length-scale", type=float, default=None)
    ap.add_argument("--sentence-silence", type=float, default=None)
    args = ap.parse_args()

    text = sys.stdin.buffer.read().decode("utf-8", errors="replace").strip()
    if not text:
        print("stub_synth: texte vide", file=sys.stderr)
        return 2

    ffmpeg = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
    if not ffmpeg:
        print("stub_synth: ffmpeg introuvable", file=sys.stderr)
        return 5

    words = len(text.split())
    seconds = max(3, min(20, round(words / 8)))
    cmd = [
        ffmpeg, "-y", "-loglevel", "error",
        "-f", "lavfi", "-i", f"sine=frequency=330:duration={seconds}",
        "-codec:a", "libmp3lame", "-b:a", "64k", "-ac", "1", "-ar", "22050",
        args.out,
    ]
    try:
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    except subprocess.CalledProcessError as e:
        print(f"stub_synth: ffmpeg a echoue ({e.stderr.decode(errors='replace')[:200]})", file=sys.stderr)
        return 6
    print(f"stub_synth: {words} mots -> {seconds}s -> {args.out}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
