import { describe, expect, it } from 'vitest';
import { AUDIO_DICTATIONS, GAP_TASKS, RUSSIAN_RULES } from '../data/russian';
import { SKILLS } from '../data/skills';
import { THEORY_CARDS } from '../data/theory';
import { isValidApiUrl } from './mentor';
import { buildHash, parseHash } from './router';

describe('русский язык: правила, пропуски и диктанты', () => {
  it('правила, задания с пропусками и аудио-диктанты заполнены корректно', () => {
    expect(RUSSIAN_RULES.length).toBeGreaterThanOrEqual(15);
    expect(GAP_TASKS.length).toBeGreaterThanOrEqual(38);
    expect(AUDIO_DICTATIONS.length).toBeGreaterThanOrEqual(14);
    const ruleIds = new Set(RUSSIAN_RULES.map((r) => r.id));
    expect(ruleIds.size).toBe(RUSSIAN_RULES.length);
    for (const r of RUSSIAN_RULES) {
      expect(r.title.length).toBeGreaterThan(3);
      expect(r.rule.length).toBeGreaterThan(20);
      expect(r.examples.length).toBeGreaterThanOrEqual(2);
      expect(r.trap.length).toBeGreaterThan(10);
    }
    const gapIds = new Set(GAP_TASKS.map((g) => g.id));
    expect(gapIds.size).toBe(GAP_TASKS.length);
    for (const g of GAP_TASKS) {
      expect(ruleIds.has(g.ruleId), `правило для ${g.id}`).toBe(true);
      expect(g.sentence).toContain('___');
      expect(g.options.length).toBeGreaterThanOrEqual(2);
      expect(g.correctIndex).toBeGreaterThanOrEqual(0);
      expect(g.correctIndex).toBeLessThan(g.options.length);
      expect(g.explanation.length).toBeGreaterThan(15);
    }
    // правильные варианты стоят не только на первом месте (плюс перемешиваются в UI)
    expect(new Set(GAP_TASKS.map((g) => g.correctIndex)).size).toBeGreaterThan(1);
    for (const d of AUDIO_DICTATIONS) {
      expect(d.title.length).toBeGreaterThan(2);
      expect(d.text.length).toBeGreaterThan(100);
      expect(d.text.split(/\s+/).length).toBeGreaterThanOrEqual(30);
    }
  });
});

describe('устная теория', () => {
  it('карточки уникальны, привязаны к навыкам и содержат вопрос и ответ', () => {
    expect(THEORY_CARDS.length).toBeGreaterThanOrEqual(29);
    const ids = THEORY_CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of THEORY_CARDS) {
      expect(SKILLS[c.skill], `навык ${c.skill} у ${c.id}`).toBeDefined();
      expect(c.question.length).toBeGreaterThan(10);
      expect(c.answer.length).toBeGreaterThan(15);
    }
    const blocks = new Set(THEORY_CARDS.map((c) => c.block));
    for (const b of ['algebra', 'word', 'geometry', 'logic', 'physics']) {
      expect(blocks.has(b as never), `блок ${b}`).toBe(true);
    }
  });
});

describe('hash-роутер и валидация адреса API', () => {
  it('buildHash и parseHash согласованы для всех типов маршрутов', () => {
    const cases: [Parameters<typeof buildHash>[0], ReturnType<typeof parseHash>][] = [
      [{ screen: 'today' }, { screen: 'today' }],
      [{ screen: 'practice-run', taskId: 'an-A1-1' }, { screen: 'practice-run', param: 'an-A1-1' }],
      [{ screen: 'module', moduleSkill: 'B1' }, { screen: 'module', param: 'B1' }],
      [{ screen: 'mock', mockId: 'mock-1' }, { screen: 'mock', param: 'mock-1' }],
      [{ screen: 'mentor', mentorTaskId: 'an-B1-2' }, { screen: 'mentor', param: 'an-B1-2' }],
      [{ screen: 'mentor' }, { screen: 'mentor' }],
      [{ screen: 'settings' }, { screen: 'settings' }],
      [{ screen: 'russian' }, { screen: 'russian' }],
      [{ screen: 'theory' }, { screen: 'theory' }],
      [{ screen: 'admission' }, { screen: 'admission' }],
      [{ screen: 'hub-learn' }, { screen: 'hub-learn' }],
      [{ screen: 'hub-exam' }, { screen: 'hub-exam' }],
      [{ screen: 'hub-progress' }, { screen: 'hub-progress' }],
      [{ screen: 'hub-more' }, { screen: 'hub-more' }],
      [{ screen: 'dynamics' }, { screen: 'dynamics' }],
    ];
    for (const [state, expected] of cases) {
      const hash = buildHash(state);
      expect(parseHash(hash), hash).toEqual(expected);
    }
    expect(parseHash('')).toBeNull();
    expect(parseHash('#/unknown')).toBeNull();
    expect(parseHash('#/task')).toBeNull();
    expect(buildHash({ screen: 'practice-run' })).toBe('#/welcome');
  });

  it('isValidApiUrl пропускает https и локальный Ollama, отклоняет опасные адреса', () => {
    expect(isValidApiUrl('https://api.openai.com/v1/chat/completions')).toBe(true);
    expect(isValidApiUrl('http://localhost:11434/v1/chat/completions')).toBe(true);
    expect(isValidApiUrl('http://127.0.0.1:11434/v1/chat/completions')).toBe(true);
    expect(isValidApiUrl('http://example.com/v1')).toBe(false);
    expect(isValidApiUrl('javascript:alert(1)')).toBe(false);
    expect(isValidApiUrl('')).toBe(false);
    expect(isValidApiUrl('not a url')).toBe(false);
  });
});
