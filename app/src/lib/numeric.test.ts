import { describe, expect, it } from 'vitest';
import { checkNumeric, parseNumeric } from './numeric';

describe('parseNumeric', () => {
  it('понимает целые и десятичные с точкой и запятой', () => {
    expect(parseNumeric('0')).toBe(0);
    expect(parseNumeric('2,5')).toBe(2.5);
    expect(parseNumeric('2.5')).toBe(2.5);
    expect(parseNumeric(' -54,3 ')).toBe(-54.3);
    expect(parseNumeric('\u22125')).toBe(-5);
    expect(parseNumeric('−1,5')).toBe(-1.5);
  });

  it('понимает обыкновенные и смешанные дроби', () => {
    expect(parseNumeric('5/2')).toBe(2.5);
    expect(parseNumeric('-5/2')).toBe(-2.5);
    expect(parseNumeric('8/27')).toBeCloseTo(8 / 27, 12);
    expect(parseNumeric('1 2/3')).toBeCloseTo(5 / 3, 12);
    expect(parseNumeric('-1 2/3')).toBeCloseTo(-5 / 3, 12);
  });

  it('отклоняет мусор и деление на ноль', () => {
    expect(parseNumeric('')).toBeNull();
    expect(parseNumeric('abc')).toBeNull();
    expect(parseNumeric('1/0')).toBeNull();
    expect(parseNumeric('2,5,1')).toBeNull();
  });
});

describe('checkNumeric', () => {
  it('учитывает допуск', () => {
    expect(checkNumeric('0,96', 0.9632, 0.02)).toBe(true);
    expect(checkNumeric('0,95', 0.9632, 0.02)).toBe(true);
    expect(checkNumeric('0,94', 0.9632, 0.02)).toBe(false);
    expect(checkNumeric('1', 0.9632, 0.02)).toBe(false);
    expect(checkNumeric('42', 41.667, 0.6)).toBe(true);
  });

  it('принимает равноценные формы ответа', () => {
    expect(checkNumeric('5/2', 2.5, 1e-9)).toBe(true);
    expect(checkNumeric('2,5', 2.5, 1e-9)).toBe(true);
    expect(checkNumeric('-1 1/2', -1.5, 1e-9)).toBe(true);
  });
});
