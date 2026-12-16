#!/usr/bin/env python3
"""
Synthèse vocale Piper → MP3 (texte UTF-8 sur stdin).

Usage :
  /opt/piper/venv/bin/python scripts/audio/piper_synth.py \
      --model /opt/piper/voices/fr_FR-siwis-medium.onnx --out /tmp/out.mp3

Découpe le texte en blocs (phrases/paragraphes) pour les articles longs,
synthétise chaque bloc avec Piper (piper-tts), concatène le PCM puis encode en MP3 64 kbps mono (lameenc).
"""
import argparse
import io
import re
import sys
import wave

MAX_CHARS = 600


def split_chunks(text, max_chars=MAX_CHARS):
    """Découpe le texte en blocs raisonnables (≈ max_chars) sur les phrases."""
    sentences = []
    for line in text.replace("\r", "\n").split("\n"):
        for part in re.split(r"(?<=[.!?…;:])\s+", line.strip()):
            part = part.strip()
            if part:
                sentences.append(part)

    chunks, current = [], ""
    for s in sentences:
        if current and len(current) + 1 + len(s) > max_chars:
            chunks.append(current)
            current = s
        else:
            current = f"{current} {s}".strip()
    if current:
        chunks.append(current)

    # phrases anormalement longues (sans ponctuation) : couper sur un espace
    out = []
    for c in chunks:
        while len(c) > max_chars * 2:
            cut = c.rfind(" ", 0, max_chars * 2)
            if cut <= 0:
                cut = max_chars * 2
            out.append(c[:cut].strip())
            c = c[cut:].strip()
        if c:
            out.append(c)
    return out


def main():
    ap = argparse.ArgumentParser(description="Synthèse Piper → MP3 (texte sur stdin)")
    ap.add_argument("--model", required=True, help="chemin du modèle .onnx")
    ap.add_argument("--out", required=True, help="fichier MP3 de sortie")
    ap.add_argument("--length-scale", type=float, default=None, help="vitesse (1.0 = normal)")
    ap.add_argument("--sentence-silence", type=float, default=0.25)
    args = ap.parse_args()

    text = sys.stdin.buffer.read().decode("utf-8", errors="replace").strip()
    if not text:
        print("piper_synth: texte vide", file=sys.stderr)
        return 2

    try:
        from piper_tts import PiperVoice, SynthesisConfig
        import lameenc
    except Exception as e:  # noqa: BLE001
        print(f"piper_synth: dependances manquantes ({e})", file=sys.stderr)
        return 5

    voice = PiperVoice.load(args.model)
    config = None
    try:
        kwargs = {"sentence_silence": args.sentence_silence}
        if args.length_scale:
            kwargs["length_scale"] = args.length_scale
        config = SynthesisConfig(**kwargs)
    except Exception:  # noqa: BLE001
        config = None

    chunks = split_chunks(text)
    params = None
    pcm = bytearray()
    for chunk in chunks:
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wav_file:
            if config is not None:
                try:
                    voice.synthesize_wav(chunk, wav_file, syn_config=config)
                except TypeError:
                    voice.synthesize_wav(chunk, wav_file)
            else:
                voice.synthesize_wav(chunk, wav_file)
        buf.seek(0)
        with wave.open(buf, "rb") as w:
            p = (w.getnchannels(), w.getsampwidth(), w.getframerate())
            if params is None:
                params = p
            pcm.extend(w.readframes(w.getnframes()))

    if not pcm or params is None:
        print("piper_synth: aucune donnee audio", file=sys.stderr)
        return 3
    channels, sampwidth, rate = params
    if sampwidth != 2:
        print(f"piper_synth: format PCM inattendu (sampwidth={sampwidth})", file=sys.stderr)
        return 4

    enc = lameenc.Encoder()
    enc.set_bit_rate(64)
    enc.set_in_sample_rate(rate)
    enc.set_channels(channels)
    enc.set_quality(5)
    mp3 = bytes(enc.encode(bytes(pcm))) + bytes(enc.flush())

    with open(args.out, "wb") as f:
        f.write(mp3)
    print(
        f"piper_synth: {len(chunks)} bloc(s), {len(pcm) // 2} ech., {len(mp3)} octets -> {args.out}",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
