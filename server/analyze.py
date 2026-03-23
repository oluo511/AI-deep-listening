#!/usr/bin/env python3
"""
Audio analysis script for Deep Listen.
Usage: python analyze.py <audio_file_path>
Outputs JSON to stdout.
"""

import sys
import json
import warnings
warnings.filterwarnings('ignore')

import numpy as np
import librosa

def analyze(path):
    # Load audio (mono, full duration)
    y, sr = librosa.load(path, mono=True)
    duration = float(librosa.get_duration(y=y, sr=sr))

    # --- BPM & Beat tracking ---
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(round(float(np.atleast_1d(tempo)[0]), 1))
    beat_times = librosa.frames_to_time(beat_frames, sr=sr).tolist()

    # --- Swing estimation ---
    # Compare even vs odd inter-beat intervals
    if len(beat_times) > 4:
        ibi = np.diff(beat_times)
        even_ibi = ibi[0::2]
        odd_ibi = ibi[1::2]
        min_len = min(len(even_ibi), len(odd_ibi))
        if min_len > 0:
            ratio = float(np.mean(even_ibi[:min_len]) / (np.mean(even_ibi[:min_len]) + np.mean(odd_ibi[:min_len])))
            swing_pct = round(ratio * 100, 1)
        else:
            swing_pct = 50.0
    else:
        swing_pct = 50.0

    # --- Key detection via chroma ---
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
    chroma_mean = chroma.mean(axis=1)
    note_names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    root_idx = int(np.argmax(chroma_mean))
    root_note = note_names[root_idx]

    # Major vs minor: compare major and minor profile correlations
    major_profile = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88])
    minor_profile = np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
    major_corr = np.corrcoef(chroma_mean, np.roll(major_profile, root_idx))[0,1]
    minor_corr = np.corrcoef(chroma_mean, np.roll(minor_profile, root_idx))[0,1]
    mode = 'major' if major_corr > minor_corr else 'minor'
    key = f"{root_note} {mode}"

    # Chroma over time (downsample to ~100 frames for frontend)
    chroma_t = chroma.T
    step = max(1, len(chroma_t) // 100)
    chroma_timeline = chroma_t[::step].tolist()

    # --- Frequency spectrum (band energy) ---
    S = np.abs(librosa.stft(y))
    freqs = librosa.fft_frequencies(sr=sr)

    def band_energy(f_low, f_high):
        mask = (freqs >= f_low) & (freqs < f_high)
        if not mask.any():
            return 0.0
        energy = float(np.mean(S[mask, :] ** 2))
        return round(float(10 * np.log10(energy + 1e-10)), 2)

    spectrum = {
        "sub_bass":    band_energy(20, 60),
        "bass":        band_energy(60, 250),
        "low_mids":    band_energy(250, 500),
        "mids":        band_energy(500, 2000),
        "upper_mids":  band_energy(2000, 6000),
        "presence":    band_energy(6000, 12000),
        "air":         band_energy(12000, 20000),
    }

    # Normalize spectrum to 0-100 scale for display
    vals = list(spectrum.values())
    s_min, s_max = min(vals), max(vals)
    s_range = s_max - s_min if s_max != s_min else 1
    spectrum_normalized = {k: round((v - s_min) / s_range * 100, 1) for k, v in spectrum.items()}

    # --- Dynamic range (RMS over time) ---
    rms = librosa.feature.rms(y=y)[0]
    rms_times = librosa.frames_to_time(np.arange(len(rms)), sr=sr)
    step_rms = max(1, len(rms) // 200)
    waveform = [
        {"t": round(float(rms_times[i]), 2), "v": round(float(rms[i]), 4)}
        for i in range(0, len(rms), step_rms)
    ]

    # Overall loudness (LUFS approximation via RMS)
    rms_mean = float(np.sqrt(np.mean(y ** 2)))
    lufs_approx = round(20 * np.log10(rms_mean + 1e-10), 1)

    # Dynamic range estimate
    rms_db = 20 * np.log10(rms + 1e-10)
    dynamic_range = round(float(np.percentile(rms_db, 95) - np.percentile(rms_db, 10)), 1)

    # --- Spectral features ---
    spectral_centroid = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)))
    spectral_rolloff = float(np.mean(librosa.feature.spectral_rolloff(y=y, sr=sr)))
    zero_crossing_rate = float(np.mean(librosa.feature.zero_crossing_rate(y)))

    return {
        "duration": round(duration, 1),
        "bpm": bpm,
        "swing_pct": swing_pct,
        "key": key,
        "spectrum_db": spectrum,
        "spectrum": spectrum_normalized,
        "waveform": waveform,
        "chroma_timeline": chroma_timeline,
        "note_names": note_names,
        "lufs_approx": lufs_approx,
        "dynamic_range": dynamic_range,
        "spectral_centroid_hz": round(spectral_centroid, 1),
        "spectral_rolloff_hz": round(spectral_rolloff, 1),
        "zero_crossing_rate": round(zero_crossing_rate, 4),
    }

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided"}))
        sys.exit(1)
    try:
        result = analyze(sys.argv[1])
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
