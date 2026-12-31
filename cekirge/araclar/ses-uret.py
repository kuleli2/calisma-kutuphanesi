"""Ece'nin sabit sözlerini seslendirir, her kaydı yazıya geri çevirip denetler, ses/ klasörüne koyar.
Kullanım: python ses-uret.py CIKTI [pay/payda]   Kalınan yerden sürer; çıkış kodu 3 ise yeniden çalıştır. Hepsi cihazda çalışır, metin dışarı gitmez.
Gerekenler: chatterbox-tts, faster-whisper, praat-parselmouth, ffmpeg, node. Ses örneği: ses-ornek.flac (yapay, gerçek kişi değil)."""
import json, os, re, subprocess, sys, time
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth
BURA = Path(__file__).parent; CIK = Path(sys.argv[1]); CIK.mkdir(parents=True, exist_ok=True)
PAY, PAYDA = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
torch.set_num_threads(max(1, os.cpu_count() // PAYDA))
SAYI = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz']
HARF = dict(a='a', b='be', c='ce', d='de', e='e', f='fe', g='ge', h='he')
YUMUSAK = {'Morphy': 'Morfi', 'Fischer': 'Fişer', 'Réti': 'Reti', 'Steinitz': 'Ştaynits', 'Tartakower': 'Tartakover', 'Légal': 'Legal', 'Café de la Régence’ında': 'Kafe dö la Rejans’ında', 'Philidor': 'Filidor', 'Reykjavik': 'Reykyavik', 'Marshall': 'Marşal', 'Evans': 'İvıns', 'Caro-Kann': 'Karo Kan', 'Colle': 'Kole', 'Grünfeld': 'Grünfeld', 'Bardeleben': 'Bardeleben', 'Short': 'Şort', 'Nimzo': 'Nimzo', 'Najdorf': 'Naydorf', 'Steinitz’': 'Ştaynits’'}
def okunus(s):
    for a, b in YUMUSAK.items(): s = s.replace(a, b)
    s = re.sub(r'\b([a-h])([1-8])(?:’([a-zçğıöşü]+))?', lambda m: f"{HARF[m[1]]} {SAYI[int(m[2])]}{m[3] or ''}", s)
    s = re.sub(r'(?<![\wçğıöşü’])([bcdfgh]) (sütun|piyon)', lambda m: f'{HARF[m[1]]} {m[2]}', s)
    s = re.sub(r'\b[12]\d{3}\b', yil, s)
    s = s.replace('dörtü', 'dördü').replace('dörte', 'dörde')
    return re.sub(r'\s+', ' ', s.replace('...', '.').replace('…', '.').replace(';', ',').replace(':', ',').replace('“', '').replace('”', '').replace('’', '').replace('-', ' ')).strip()
def parca(s, sinir=130):
    o = []
    for c in re.findall(r'[^.!?]+[.!?]+', s) or [s]:
        c = c.strip()
        if o and len(o[-1]) + len(c) < sinir: o[-1] += ' ' + c
        else: o.append(c)
    return [x if re.search(r'[.!?]$', x) else x + '.' for x in o]
def rakam(m):
    n = int(m[0]); b = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']
    if n == 0: return 'sıfır'
    if n > 999: return m[0]
    y = (('' if n < 200 else (SAYI + ['dokuz'])[n // 100]) + 'yüz') if n > 99 else ''
    return y + b[n % 100 // 10] + (SAYI + ['dokuz'])[n % 10]
def yil(m):
    n = int(m[0]); y = n // 100 % 10; o = n % 100; k = SAYI + ['dokuz']; b = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']
    return ' '.join(filter(None, ['iki bin' if n > 1999 else 'bin', k[y] if y > 1 else '', 'yüz' if y else '', b[o // 10], k[o % 10]]))
def sade(s): return re.sub(r'[^a-zçğıöşü]', '', re.sub(r'\d+', rakam, re.sub(r'\b[12]\d{3}\b', yil, s)).replace('I', 'ı').replace('İ', 'i').lower().replace('â', 'a'))
def lev(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        o, d[0] = d[0], i
        for j, y in enumerate(b, 1): o, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, o + (x != y))
    return d[-1]
def buda(w, sr):  # baş ve sondaki sessizliği kısaltır
    n = int(sr * .01); e = np.array([np.sqrt(np.mean(w[i:i + n] ** 2)) for i in range(0, len(w) - n, n)]); i = np.where(e > max(e.max() * .02, .003))[0]
    if not len(i): return w
    y = w[max(0, (i[0] - 4) * n):min(len(w), (i[-1] + 12) * n)].copy(); k = min(len(y) // 4, int(sr * .03)); y[-k:] *= np.linspace(1, 0, k); return y
def main():
    _y = torch.load; torch.load = lambda *a, **k: _y(*a, **{**k, 'map_location': 'cpu'})
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from faster_whisper import WhisperModel
    l = json.loads(subprocess.check_output(['node', str(BURA / 'ses-metin.mjs')])); l = [x for x in l if not (CIK / f"{x['ad']}.mp3").exists()]
    m = ChatterboxMultilingualTTS.from_pretrained(device=torch.device('cpu')); W = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=torch.get_num_threads()); sr = m.sr
    m.prepare_conditionals(str(BURA / 'ses-ornek.flac'), exaggeration=.4)
    n = 0; tohum = int(os.environ.get('TOHUM', 100))
    for x in l:
        if n >= 25: print('ARA', flush=True); sys.exit(3)  # bellek şiştiği için ara ara baştan başlatılır
        if (CIK / f"{x['ad']}.mp3").exists(): continue
        try: os.close(os.open(CIK / f".{x['ad']}.kilit", os.O_CREAT | os.O_EXCL))  # iki işlem aynı söze girmesin
        except FileExistsError: continue
        n += 1; t0 = time.time(); hepsi = []; not_ = []
        for p in parca(okunus(x['metin'])):
            en = None; h = sade(p)
            for tur in range(5):
                torch.manual_seed(tohum * (tur + 1) + len(p)); w = buda(m.generate(p, language_id='tr', cfg_weight=.3, exaggeration=.4).squeeze().numpy().astype(np.float32), sr)
                sf.write(CIK / f'.gecici{PAY}.wav', w, sr); y = ' '.join(s.text for s in W.transcribe(str(CIK / f'.gecici{PAY}.wav'), language='tr', beam_size=5)[0]); hata = lev(h, sade(y)) / len(h)
                f = parselmouth.Sound(w.astype(np.float64), sr).to_pitch(pitch_floor=90, pitch_ceiling=450).selected_array['frequency']; f = f[f > 0]; perde = float(np.median(f)) if len(f) else 0; hiz = len(h) / (len(w) / sr)
                ceza = hata + (0 if 175 <= perde <= 270 else .1) + (0 if 7 <= hiz <= 22 or len(h) < 12 and len(w) < sr * 1.6 else .3)
                if en is None or ceza < en[0]: en = (ceza, w, hata, perde, hiz, y)
                if ceza < .07: break
            hepsi += [en[1], np.zeros(int(sr * .22), np.float32)]; not_.append((round(en[2], 2), int(en[3]), round(en[4], 1), tur + 1, en[5].strip()))
        sf.write(CIK / f'.son{PAY}.wav', np.concatenate(hepsi[:-1]), sr); g = CIK / f".{x['ad']}.mp3"
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(CIK / f'.son{PAY}.wav'), '-af', 'highpass=f=70,loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '40k', '-map_metadata', '-1', str(g)], check=True); g.rename(CIK / f"{x['ad']}.mp3")
        with open(CIK / f'rapor{PAY}.jsonl', 'a') as f: f.write(json.dumps(dict(ad=x['ad'], metin=x['metin'], sure=round(sum(map(len, hepsi)) / sr, 1), isl=round(time.time() - t0), parca=not_), ensure_ascii=False) + '\n')
    print('BITTI', flush=True)
if __name__ == '__main__': main()
