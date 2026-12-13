"""Text for the voice, not the screen: numbers as words, foreign names as they are said.

Captions keep the written form ("+174", "Manchester United"); the TTS gets
"artı yüz yetmiş dört", "Mençıstır Yunaytıd". The dictionary is media/voice/pronounce.json:
fix a name once and every video says it right.
"""
from __future__ import annotations
import json, re
from pathlib import Path

ONES_TR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']
TENS_TR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']
ONES_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS_EN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

def tr_words(n: int) -> str:
    if n == 0: return 'sıfır'
    out = []
    for value, name in ((1_000_000, 'milyon'), (1000, 'bin'), (100, 'yüz')):
        q, n = divmod(n, value)
        if q: out.append(('' if q == 1 and value in (1000, 100) else tr_words(q) + ' ') + name)
    out += [TENS_TR[n // 10], ONES_TR[n % 10]]
    return ' '.join(w for w in out if w).replace('  ', ' ')

def en_words(n: int) -> str:
    if n < 20: return ONES_EN[n]
    if n < 100: return TENS_EN[n // 10] + ('-' + ONES_EN[n % 10] if n % 10 else '')
    if n < 1000: return ONES_EN[n // 100] + ' hundred' + (' ' + en_words(n % 100) if n % 100 else '')
    if n < 1_000_000:
        rest = n % 1000
        return en_words(n // 1000) + ' thousand' + (' ' + en_words(rest) if rest else '')
    return str(n)

def tr_ordinal(n: int) -> str:
    w = tr_words(n)
    last = w.split()[-1]
    suffix = {'bir': 'inci', 'iki': 'nci', 'üç': 'üncü', 'dört': 'üncü', 'beş': 'inci', 'altı': 'ncı', 'yedi': 'nci', 'sekiz': 'inci', 'dokuz': 'uncu',
              'on': 'uncu', 'yirmi': 'nci', 'otuz': 'uncu', 'kırk': 'ıncı', 'elli': 'nci', 'altmış': 'ıncı', 'yetmiş': 'inci', 'seksen': 'inci', 'doksan': 'ıncı',
              'yüz': 'üncü', 'bin': 'inci', 'milyon': 'uncu'}[last]
    return w + suffix

def en_year(n: int) -> str:
    if 2000 <= n < 2010: return en_words(n)
    if 1100 <= n <= 2099: return en_words(n // 100) + ' ' + (en_words(n % 100) if n % 100 >= 10 else ('oh ' + en_words(n % 100) if n % 100 else 'hundred'))
    return en_words(n)

def numbers(text: str, lang: str) -> str:
    if lang == 'tr':
        text = re.sub(r'(\d+)\.(?=\s)', lambda m: tr_ordinal(int(m.group(1))), text)           # 7. sıradan -> yedinci
        text = re.sub(r'([+-])(\d+)', lambda m: ('artı ' if m.group(1) == '+' else 'eksi ') + tr_words(int(m.group(2))), text)
        text = re.sub(r'(\d+)–(\d+)', lambda m: tr_words(int(m.group(1))) + ' ile ' + tr_words(int(m.group(2))), text)
        return re.sub(r'\d+', lambda m: tr_words(int(m.group(0))), text)
    text = re.sub(r'(\d+)(st|nd|rd|th)\b', lambda m: ordinal_en(int(m.group(1))), text)
    text = re.sub(r'([+-])(\d+)', lambda m: ('plus ' if m.group(1) == '+' else 'minus ') + en_words(int(m.group(2))), text)
    text = re.sub(r'\b(1[89]\d\d|20\d\d)\b', lambda m: en_year(int(m.group(1))), text)
    text = re.sub(r'(\S+)–(\S+)', r'\1 to \2', text)
    return re.sub(r'\d+', lambda m: en_words(int(m.group(0))), text)

def ordinal_en(n: int) -> str:
    w = en_words(n)
    irregular = {'one': 'first', 'two': 'second', 'three': 'third', 'five': 'fifth', 'eight': 'eighth', 'nine': 'ninth', 'twelve': 'twelfth'}
    head, _, last = w.rpartition('-') if '-' in w else w.rpartition(' ')
    last = irregular.get(last, last[:-1] + 'ieth' if last.endswith('y') else last + 'th')
    return (head + ('-' if '-' in w else ' ') if head else '') + last

def pronounce(text: str, lang: str, table: dict | None = None) -> str:
    table = table if table is not None else json.loads((Path(__file__).parent / 'pronounce.json').read_text()).get(lang, {})
    for written in sorted(table, key=len, reverse=True):            # longest first: "Manchester United" before "United"
        text = re.sub(r'(?<!\w)' + re.escape(written) + r'(?!\w)', table[written], text)
    return text

def for_voice(text: str, lang: str, table: dict | None = None) -> str:
    return numbers(pronounce(text, lang, table), lang)

if __name__ == '__main__':
    for t, l in [('Real Madrid. En büyük sıçrama burada: +174 puan. Dünya sırası 7. sıradan 2. sıraya.', 'tr'),
                 ('Al Nassr. Ronaldo geldiğinde dünya 129. sırasındaydı; bugün 57. sırada.', 'tr'),
                 ('Zirve hangi hocayla geldi? Zinedine Zidane, Real Madrid. En büyük yükseliş ise José Mourinho döneminde: +63 puan.', 'tr'),
                 ('Manchester United. Bu kez kulüp yerinde saydı: -11 puan. Elo puanı 2031 oldu.', 'tr'),
                 ('Real Madrid. The biggest jump: +174 points. From 7th in the world to 2nd.', 'en'),
                 ('The peak came in 2018; by the time he left, the club was -72 points down.', 'en')]:
        print(for_voice(t, l))
