"""
잠 소리용 반복 루프 만들기 (개발 도구, 앱에 들어가지 않음).

녹음(wav, 모노 16비트)에서 한 구간을 잘라, 끝부분을 앞부분에 겹쳐(크로스페이드) 이음새 없이
반복되는 루프를 만들고, 소리 크기를 다른 소리들과 맞춘다. Python 표준 wave + numpy만 쓴다.

사용: python scripts/sound_loop.py <입력.wav> <출력.wav> [--seconds 90] [--offset 0] [--fade 2]
입력은 먼저 ffmpeg로 모노 44.1kHz wav로 바꿔 둔다:
  ffmpeg -i 원본.mp3 -ac 1 -ar 44100 입력.wav
"""
import argparse
import wave

import numpy as np

RATE = 44100
TARGET_RMS_DB = -22.0  # 네 소리의 체감 크기를 맞추는 기준
PEAK_LIMIT = 0.9


def read_wav(path):
    with wave.open(path, 'rb') as w:
        if w.getnchannels() != 1 or w.getsampwidth() != 2:
            raise SystemExit(f'{path}: 모노 16비트 wav만 받아요')
        data = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float64) / 32768
        return data, w.getframerate()


def write_wav(path, samples, rate=RATE):
    pcm = np.clip(samples, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes((pcm * 32767).astype('<i2').tobytes())


def make_loop(samples, rate, seconds, fade_seconds):
    """samples 앞에서 seconds+fade 만큼 쓰고, 꼬리 fade 구간을 머리에 겹쳐 seconds 길이 루프를 만든다."""
    length = int(seconds * rate)
    fade = int(fade_seconds * rate)
    if len(samples) < length + fade:
        raise SystemExit(f'녹음이 짧아요: {len(samples) / rate:.1f}초 < {seconds + fade_seconds}초')
    seg = samples[: length + fade]
    out = seg[:length].copy()
    t = np.linspace(0, np.pi / 2, fade)
    # 서로 상관없는 소음이라 같은 힘(equal-power) 곡선으로 겹친다
    out[:fade] = seg[:fade] * np.sin(t) + seg[length : length + fade] * np.cos(t)
    return out


def normalize(samples):
    """평균 크기(RMS)를 기준에 맞추고, 튀는 봉우리는 넘지 않게 줄인다."""
    centered = samples - samples.mean()
    rms = np.sqrt(np.mean(centered**2))
    gain = 10 ** (TARGET_RMS_DB / 20) / max(rms, 1e-9)
    peak = np.max(np.abs(centered)) * gain
    if peak > PEAK_LIMIT:
        gain *= PEAK_LIMIT / peak
    return centered * gain


def main():
    p = argparse.ArgumentParser()
    p.add_argument('src')
    p.add_argument('dst')
    p.add_argument('--seconds', type=float, default=90)
    p.add_argument('--offset', type=float, default=0, help='앞에서 건너뛸 초 (녹음 시작 잡음 피하기)')
    p.add_argument('--fade', type=float, default=2)
    a = p.parse_args()
    data, rate = read_wav(a.src)
    if rate != RATE:
        raise SystemExit(f'{a.src}: {RATE}Hz로 바꿔서 넣어 주세요 (지금 {rate}Hz)')
    loop = make_loop(data[int(a.offset * rate) :], rate, a.seconds, a.fade)
    write_wav(a.dst, normalize(loop))


if __name__ == '__main__':
    main()
