"""
잠 소리 '잔잔한 소음'(갈색 소음) 만들기 (개발 도구, 앱에 들어가지 않음).

백색 소음을 조금씩 새는 누적합으로 쌓아 낮은 소리 쪽이 강한 갈색 소음을 만든다.
멀리서 들리는 빗소리·폭포 소리처럼 들린다. 루프 처리와 크기 맞추기는 sound_loop.py와 같다.

사용: python scripts/make_brown_noise.py <출력.wav> [--seconds 90] [--seed 7]
"""
import argparse

import numpy as np

from sound_loop import RATE, make_loop, normalize, write_wav

LEAK = 0.995  # 1에 가까울수록 더 낮고 둥근 소리. 너무 가까우면 바닥이 출렁인다


def brown_noise(n, seed):
    white = np.random.default_rng(seed).standard_normal(n)
    out = np.empty(n)
    acc = 0.0
    for i, w in enumerate(white):
        acc = LEAK * acc + w
        out[i] = acc
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument('dst')
    p.add_argument('--seconds', type=float, default=90)
    p.add_argument('--seed', type=int, default=7)
    a = p.parse_args()
    fade = 2
    raw = brown_noise(int((a.seconds + fade) * RATE), a.seed)
    write_wav(a.dst, normalize(make_loop(raw, RATE, a.seconds, fade)))


if __name__ == '__main__':
    main()
