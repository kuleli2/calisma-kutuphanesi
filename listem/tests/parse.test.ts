import { describe, expect, test } from 'vitest';
import { parse } from '../src/lib/parse';

const one = (s: string) => parse(s)[0];

describe('parse — brief örnekleri', () => {
  test.each([
    ['2 kg domates', 'domates', '2 kg'],
    ['Süt x2', 'Süt', 'x2'],
    ['Peynir - 500 gr', 'Peynir', '500 gr'],
    ['Deterjan (büyük)', 'Deterjan', 'büyük'],
  ])('%s', (s, text, qty) => expect(one(s)).toEqual({ text, qty }));
});

describe('parse — miktar biçimleri', () => {
  test.each([
    ['10 adet yumurta', 'yumurta', '10 adet'],
    ['Maydanoz 2 demet', 'Maydanoz', '2 demet'],
    ['Peynir: 250 g', 'Peynir', '250 g'],
    ['Yumurta 10', 'Yumurta', '10'],
    ['Su (6)', 'Su', '6'],
    ['Ekmek x 3', 'Ekmek', 'x 3'],
    ['Kola 2x', 'Kola', '2x'],
    ['Musluğu tamir et', 'Musluğu tamir et', ''],
    ['3x Ekmek', '3x Ekmek', ''],
  ])('%s', (s, text, qty) => expect(one(s)).toEqual({ text, qty }));
});

describe('parse — madde işaretleri temizlenir', () => {
  test.each(['- Süt', '* Süt', '• Süt', '· Süt', '– Süt', '✓ Süt', '✔ Süt', '☐ Süt', '[ ] Süt', '[x] Süt', '1. Süt', '2) Süt', '   - Süt'])('%s', (s) =>
    expect(one(s)).toEqual({ text: 'Süt', qty: '' }));
  test('madde işareti + miktar', () => expect(one('- Deterjan (büyük)')).toEqual({ text: 'Deterjan', qty: 'büyük' }));
});

describe('parse — satırlar', () => {
  test('her satır bir madde; boş satırlar atlanır; Windows satır sonu', () => {
    expect(parse('2 kg domates\r\n\r\nSüt x2\n  \nEkmek\n- Deterjan (büyük)\nMusluğu tamir et')).toEqual([
      { text: 'domates', qty: '2 kg' },
      { text: 'Süt', qty: 'x2' },
      { text: 'Ekmek', qty: '' },
      { text: 'Deterjan', qty: 'büyük' },
      { text: 'Musluğu tamir et', qty: '' },
    ]);
  });
  test('tek satırda virgülle ayrılmış liste bölünür', () => {
    expect(parse('süt, ekmek, yumurta').map((x) => x.text)).toEqual(['süt', 'ekmek', 'yumurta']);
  });
  test('çok satırlı listede ondalık virgül bozulmaz', () => {
    expect(parse('1,5 lt su\nEkmek')[0]).toEqual({ text: 'su', qty: '1,5 lt' });
  });
  test('boş metin', () => expect(parse('  \n\n')).toEqual([]));
  test('en fazla 60 madde', () => expect(parse(Array.from({ length: 80 }, (_, n) => 'madde ' + n).join('\n'))).toHaveLength(60));
  test('uzunluk sınırları: ad 120, miktar 40', () => {
    const p = one('a'.repeat(200) + ' (' + 'b'.repeat(60) + ')');
    expect(p.text).toHaveLength(120);
    expect(p.qty).toHaveLength(40);
  });
});
