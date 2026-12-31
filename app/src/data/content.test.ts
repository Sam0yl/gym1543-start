import { describe, expect, it } from 'vitest';
import { ANALOG_SKILL_ORDER, ANALOG_TASKS, filterAnalogs } from './analogs';
import { MOCK_TASKS } from './mocks';
import { PHYSICS_TASKS } from './physics';
import { SKILLS } from './skills';
import { MATH_COUNT, TASKS } from './tasks';
import { checkNumeric } from '../lib/numeric';

const ALL = [...TASKS, ...ANALOG_TASKS];

describe('банк задач', () => {
  it('в диагностике 13 задач по математике и 4 по физике', () => {
    expect(TASKS).toHaveLength(17);
    expect(MATH_COUNT).toBe(13);
    expect(TASKS.filter((t) => t.subject === 'physics')).toHaveLength(4);
  });

  it('все id уникальны', () => {
    const ids = ALL.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('у каждой задачи есть навык из карты и корректные поля', () => {
    for (const t of ALL) {
      expect(SKILLS[t.skill], `навык ${t.skill} у ${t.id}`).toBeDefined();
      expect(t.prompt.length).toBeGreaterThan(10);
      expect(t.answerDisplay.length).toBeGreaterThan(0);
      expect(t.solution.length).toBeGreaterThanOrEqual(2);
      expect(t.takeaway.length).toBeGreaterThan(10);
      if (t.kind === 'numeric') {
        expect(t.numeric, `numeric у ${t.id}`).toBeDefined();
        expect(Number.isFinite(t.numeric!.value)).toBe(true);
        expect(t.numeric!.tolerance).toBeGreaterThan(0);
      }
      if (t.kind === 'choice') {
        expect(t.options && t.options.length >= 2, `options у ${t.id}`).toBe(true);
        expect(t.correctIndex).toBeGreaterThanOrEqual(0);
        expect(t.correctIndex).toBeLessThan(t.options!.length);
      }
      if (t.kind === 'open') {
        expect(t.open?.criteria.length, `criteria у ${t.id}`).toBeGreaterThan(0);
      }
    }
  });

  it('числовые ответы диагностики принимаются чекером в разных записях', () => {
    for (const t of TASKS) {
      if (t.kind !== 'numeric' || !t.numeric) continue;
      const v = t.numeric.value;
      const variants = [
        String(v).replace('.', ','),
        String(v).replace('.', '.'),
        String(v),
      ];
      expect(
        variants.some((s) => checkNumeric(s, v, t.numeric!.tolerance)),
        `ответ для ${t.id}: ${v}`,
      ).toBe(true);
    }
  });

  it('числовые ответы всех аналогов принимаются чекером', () => {
    for (const t of ANALOG_TASKS) {
      if (t.kind !== 'numeric' || !t.numeric) continue;
      const v = t.numeric.value;
      expect(
        checkNumeric(String(v).replace('.', ','), v, t.numeric.tolerance),
        `ответ для ${t.id}: ${v}`,
      ).toBe(true);
      expect(checkNumeric(String(v), v, t.numeric.tolerance), `ответ для ${t.id}`).toBe(true);
    }
  });

  it('добавлены аналоги v0.8–v0.9 ко всем блокам (математика и физика)', () => {
    const ids = [
      'an-A2-3', 'an-A4-3', 'an-A6-3', 'an-A7-3', 'an-B1-3', 'an-B2-3',
      'an-C1-3', 'an-C2-3', 'an-D2-3', 'an-F2-3', 'an-F3-3', 'an-F4-4', 'an-F1-3',
    ];
    for (const id of ids) {
      expect(ANALOG_TASKS.some((t) => t.id === id), `нет аналога ${id}`).toBe(true);
    }
    expect(ANALOG_TASKS.filter((t) => t.subject === 'physics').length).toBeGreaterThanOrEqual(21);
  });

  it('задачи пробников корректны: id, навык из карты, подсказки, разбор', () => {
    const ids = Object.keys(MOCK_TASKS);
    expect(ids.length).toBeGreaterThanOrEqual(33);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const t = MOCK_TASKS[id];
      expect(t.id).toBe(id);
      expect(SKILLS[t.skill], `навык ${t.skill} у ${id}`).toBeDefined();
      if (/^(m2-|m3-|mk4-|mk5-)/.test(id)) {
        expect(t.hints?.length, `hints у ${id}`).toBe(3);
      }
      expect(t.solution.length).toBeGreaterThanOrEqual(2);
      expect(t.takeaway.length).toBeGreaterThan(10);
      expect(ALL.some((x) => x.id === id), `id ${id} пересекается с банком`).toBe(false);
      if (t.kind === 'numeric') {
        expect(t.numeric, `numeric у ${id}`).toBeDefined();
        expect(checkNumeric(String(t.numeric!.value).replace('.', ','), t.numeric!.value, t.numeric!.tolerance)).toBe(true);
      }
      if (t.kind === 'choice') {
        expect(t.options && t.options.length >= 2, `options у ${id}`).toBe(true);
        expect(t.correctIndex).toBeGreaterThanOrEqual(0);
        expect(t.correctIndex).toBeLessThan(t.options!.length);
      }
      if (t.kind === 'open') {
        expect(t.open?.criteria.length, `criteria у ${id}`).toBeGreaterThan(0);
      }
    }
  });

  it('банк физики корректен: 65 задач, у всех навыки F1–F6, у развёрнутых есть критерии', () => {
    const list = Object.values(PHYSICS_TASKS);
    expect(list).toHaveLength(65);
    expect(new Set(list.map((t) => t.id)).size).toBe(65);
    for (const t of list) {
      expect(t.subject, t.id).toBe('physics');
      expect(['F1', 'F2', 'F3', 'F4', 'F5', 'F6']).toContain(t.skill);
      expect(t.hints?.length, `hints у ${t.id}`).toBe(3);
      expect(t.solution.length).toBeGreaterThanOrEqual(2);
      if (t.kind === 'numeric') {
        expect(t.numeric, t.id).toBeDefined();
        expect(checkNumeric(String(t.numeric!.value).replace('.', ','), t.numeric!.value, t.numeric!.tolerance)).toBe(true);
      }
      if (t.kind === 'open') {
        expect(t.open?.criteria.length, `criteria у ${t.id}`).toBeGreaterThanOrEqual(3);
      }
      if (t.kind === 'choice') {
        expect(t.correctIndex).toBeGreaterThanOrEqual(0);
        expect(t.correctIndex).toBeLessThan(t.options!.length);
      }
    }
    const openIds = list.filter((t) => t.kind === 'open').map((t) => t.id);
    expect(openIds.length).toBeGreaterThanOrEqual(20);
    expect(openIds).toEqual(expect.arrayContaining(['phys-demo2', 'phys-demo6', 'phys-open-diffusion', 'phys-open-lever', 'phys-open-thermal-equilibrium']));
    // новые качественные задачи: по 3 критерия, 3 подсказки и разбор
    for (const id of openIds.filter((x) => x.startsWith('phys-open-'))) {
      const t = list.find((x) => x.id === id)!;
      expect(t.open?.criteria.length, id).toBeGreaterThanOrEqual(3);
      expect(t.hints?.length, id).toBe(3);
      expect(t.solution.length, id).toBeGreaterThanOrEqual(3);
      expect(SKILLS[t.skill], id).toBeDefined();
    }
  });

  it('каждый аналог — тренировочный: 3 подсказки, разбор, заголовок', () => {
    expect(ANALOG_TASKS.length).toBeGreaterThanOrEqual(85);
    for (const t of ANALOG_TASKS) {
      expect(t.origin, t.id).toBe('analog');
      expect(t.source.startsWith('Аналог'), t.id).toBe(true);
      expect(t.title && t.title.length > 2, t.id).toBe(true);
      expect(t.hints?.length, `hints у ${t.id}`).toBe(3);
      expect(t.kind === 'numeric' || t.kind === 'choice', `вид ${t.id}`).toBe(true);
    }
  });

  it('навыки аналогов упорядочены и каждый используется', () => {
    const used = new Set(ANALOG_TASKS.map((t) => t.skill));
    for (const s of used) {
      expect(ANALOG_SKILL_ORDER.includes(s), `навык ${s}`).toBe(true);
      expect(SKILLS[s]).toBeDefined();
    }
    // у каждого навыка из порядка есть хотя бы одна задача
    for (const s of ANALOG_SKILL_ORDER) {
      expect(ANALOG_TASKS.some((t) => t.skill === s), `нет аналогов для ${s}`).toBe(true);
    }
  });

  it('фильтр по навыку возвращает только его задачи, по блоку — только блок', () => {
    const bySkill = filterAnalogs({ block: 'all', skill: 'A4' });
    expect(bySkill.length).toBe(3);
    expect(bySkill.every((t) => t.skill === 'A4')).toBe(true);

    const byBlock = filterAnalogs({ block: 'physics', skill: null });
    expect(byBlock.length).toBeGreaterThanOrEqual(6);
    expect(byBlock.every((t) => t.block === 'physics')).toBe(true);

    const all = filterAnalogs({ block: 'all', skill: null });
    expect(all).toHaveLength(ANALOG_TASKS.length);
  });
});
