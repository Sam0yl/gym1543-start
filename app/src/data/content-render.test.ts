import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { ANALOG_TASKS } from './analogs';
import { LESSONS } from './lessons';
import { MOCK_TASKS } from './mocks';
import { ORAL_TICKETS } from './oral';
import { PHYSICS_TASKS } from './physics';
import { TASKS } from './tasks';
import { THEORY_CARDS } from './theory';

function collectStrings(value: unknown, out: string[], path: string): void {
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => collectStrings(v, out, `${path}[${i}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      collectStrings(v, out, `${path}.${k}`);
    }
  }
}

function mathSegments(text: string): { expr: string; display: boolean }[] {
  const res: { expr: string; display: boolean }[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m[1] !== undefined) res.push({ expr: m[1], display: true });
    else if (m[2] !== undefined) res.push({ expr: m[2], display: false });
  }
  return res;
}

describe('рендер формул KaTeX во всём контенте', () => {
  it('все формулы в задачах, пробниках, физике, уроках, билетах и теории рендерятся без ошибок', () => {
    const strings: string[] = [];
    collectStrings([...TASKS, ...ANALOG_TASKS, ...Object.values(MOCK_TASKS), ...Object.values(PHYSICS_TASKS)], strings, 'tasks');
    collectStrings(LESSONS, strings, 'lessons');
    collectStrings(ORAL_TICKETS, strings, 'oral');
    collectStrings(THEORY_CARDS, strings, 'theory');

    const errors: string[] = [];
    let total = 0;
    for (const s of strings) {
      for (const seg of mathSegments(s)) {
        total += 1;
        try {
          katex.renderToString(seg.expr, {
            displayMode: seg.display,
            throwOnError: true,
            strict: 'ignore',
            trust: false,
          });
        } catch (e) {
          errors.push(`${seg.expr.slice(0, 80)} → ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    }
    expect(total).toBeGreaterThan(1000);
    expect(errors).toEqual([]);
  });
});
