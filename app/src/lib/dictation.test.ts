import { describe, expect, it } from 'vitest';
import { alignWords, checkDictationText, normWords } from './dictation';

describe('проверка аудио-диктанта', () => {
  const ref = 'Утром мы отправились в зимний лес. Солнце освещало верхушки сосен.';

  it('точная запись даёт 100% и не содержит ошибок', () => {
    const res = checkDictationText(ref, ref);
    expect(res.accuracy).toBe(100);
    expect(res.spelling).toEqual([]);
    expect(res.missed).toEqual([]);
    expect(res.extra).toEqual([]);
  });

  it('находит орфографическую ошибку в слове и пропущенные слова', () => {
    const res = checkDictationText(ref, 'Утром мы отправились в лес. Сонце освещало верхушки сосен.');
    expect(res.spelling).toEqual([{ ref: 'солнце', got: 'сонце' }]);
    expect(res.missed).toContain('зимний');
    expect(res.accuracy).toBeGreaterThan(0);
    expect(res.accuracy).toBeLessThan(100);
  });

  it('находит лишние слова', () => {
    const res = checkDictationText('Утром мы в лес.', 'Утром мы гуляли в лес.');
    expect(res.extra).toEqual(['гуляли']);
    expect(res.missed).toEqual([]);
    expect(res.spelling).toEqual([]);
  });

  it('пустой текст — 0%', () => {
    const res = checkDictationText(ref, '   ');
    expect(res.accuracy).toBe(0);
    expect(res.spelling).toEqual([]);
  });

  it('нормализация убирает регистр, пунктуацию и ё→е, выравнивание возвращает операции', () => {
    expect(normWords('Ёлка, ЛЕС!')).toEqual(['елка', 'лес']);
    const ops = alignWords(['a', 'b'], ['a', 'c', 'b']);
    expect(ops.map((o) => o.type)).toEqual(['match', 'ins', 'match']);
  });
});
