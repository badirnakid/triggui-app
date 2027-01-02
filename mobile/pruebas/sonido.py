#!/usr/bin/env python3
"""El sonido del aviso: una hoja que se pasa. Hecho aquí, de cero, con ruido y filtros: no es una grabación ni es de nadie más.
Como una hoja de verdad: el dedo despega la esquina (un chasquido), el papel corre (un roce que va subiendo) y da la vuelta (el golpe, seco y claro, con un poquito de cuerpo).
Uso: python3 pruebas/sonido.py assets/pagina.wav"""
import sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.io import wavfile

R = 44100


def hoja(semilla=618, dura=.86, vuelta=.418, tono=1.0, cuarto=.13, despega=.5, roce=1.0):
    """Una hoja; [vuelta], a los cuántos segundos da la vuelta. Con otra semilla, otra hoja: ninguna suena igual."""
    g = np.random.default_rng(semilla); n = int(dura * R); t = np.arange(n) / R
    banda = lambda a, b: (lambda x: x / np.std(x))(sosfilt(butter(2, [a * tono, min(b * tono, R * .47)], 'bandpass', fs=R, output='sos'), g.standard_normal(n)))
    lenta = lambda f: (lambda x: x / np.std(x))(sosfiltfilt(butter(2, f, 'lowpass', fs=R, output='sos'), g.standard_normal(n)))
    golpe = lambda c, sube, baja: np.where(t < c, np.exp(-((t - c) / sube) ** 2), np.exp(-(t - c) / baja))
    x = despega * .30 * banda(2300, 9000) * golpe(.062, .0012, .0055) + despega * .10 * banda(900, 2600) * golpe(.062, .0015, .010)
    corre = np.clip((t - .07) / (vuelta - .07), 0, 1); lleva = np.clip((t - .066) / .02, 0, 1) * np.where(t < vuelta, 1, np.exp(-(t - vuelta) / .045)); ondea = np.clip(1 + .34 * lenta(26) + .16 * lenta(70), .25, 2)
    x += roce * (.040 + .050 * corre ** 1.6) * lleva * ondea * (banda(1000, 3600) * (1 - .45 * corre) + banda(3200, 10500) * (.45 + .55 * corre))
    x += .36 * banda(1500, 8800) * golpe(vuelta, .0016, .0135) + .20 * banda(420, 1500) * golpe(vuelta + .001, .0022, .026) + .10 * banda(140, 420) * golpe(vuelta + .002, .003, .034)
    x += .085 * banda(1800, 7600) * golpe(vuelta + .031, .002, .012) + .028 * banda(1600, 7000) * golpe(vuelta + .085, .012, .05)   # y se acomoda
    if cuarto:
        m = int(.15 * R); ir = g.standard_normal(m) * np.exp(-np.arange(m) / (.030 * R)); ir = sosfilt(butter(1, [350, 6500], 'bandpass', fs=R, output='sos'), ir); ir /= np.sqrt(np.sum(ir ** 2)); x = x + cuarto * fftconvolve(x, ir)[:n]
    x = sosfilt(butter(2, 120, 'highpass', fs=R, output='sos'), x) * np.clip(t / .004, 0, 1) * np.clip((dura - t) / .12, 0, 1)
    return x / np.max(np.abs(x))


def fuerte(x, cuanto=3.2):
    """Para oírse en la bocina del teléfono: sube lo suave sin que lo fuerte se rompa."""
    y = np.tanh(x * cuanto); return y / np.max(np.abs(y))


if __name__ == '__main__':
    x = fuerte(hoja()) * .86; wavfile.write(sys.argv[1], R, np.int16(x * 32767)); print('dura %.2f s · %d K' % (len(x) / R, len(x) * 2 // 1024))
