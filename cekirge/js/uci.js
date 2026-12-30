// Stockfish ile konuşma dili. Hem tarayıcıda (işçi) hem ölçüm aracında (alt süreç) kullanılır.
export const SF_YOL = 'motor/stockfish-17.1-lite-single-03e3232.js', SF_TABAN = 1350; // bunun altındaki rakipleri kendi motorumuz oynar
const puanla = s => { const m = s.match(/score (cp|mate) (-?\d+)/); if (!m) return null; const n = +m[2]; return m[1] === 'cp' ? Math.max(-9000, Math.min(9000, n)) : n > 0 ? 30000 - (2 * n - 1) : -30000 + 2 * -n; };
export class Uci {
  constructor(yolla) { this.yolla = yolla; this.sira = Promise.resolve(); this.hazir = new Promise(r => { this.acildi = r; }); this.elo = 0; yolla('uci'); }
  satir(s) { if (s === 'uciok') { this.yolla('setoption name Hash value 16'); this.acildi(true); } else if (s.startsWith('info') && s.includes(' score ')) { const p = puanla(s); if (p !== null && (!/bound/.test(s) || this.puan === undefined)) this.puan = p; } else if (s.startsWith('bestmove')) { const b = this.bit; this.bit = null; b?.({ iyi: s.split(' ')[1], puan: this.puan ?? 0 }); } }
  // elo 0: tam güç (tartma); değilse o güçte oynar
  sor({ fen, hamleler }, { elo = 0, git }) {
    const is = async () => { await this.hazir; if (elo !== this.elo) { this.yolla(`setoption name UCI_LimitStrength value ${!!elo}`); if (elo) this.yolla(`setoption name UCI_Elo value ${Math.max(1320, Math.min(3190, Math.round(elo)))}`); this.elo = elo; }
      return new Promise(r => { this.puan = undefined; this.bit = r; this.yolla(`position ${fen ? 'fen ' + fen : 'startpos'}${hamleler.length ? ' moves ' + hamleler.join(' ') : ''}`); this.yolla('go ' + git); }); };
    return this.sira = this.sira.then(is, is);
  }
}
