import { describe, expect, it } from 'vitest';
import {
  AI_PROVIDERS,
  GITHUB_FINE_GRAINED_TOKEN_URL,
  GITHUB_TOKEN_STEPS,
  GITHUB_TOKEN_URL,
  GITHUB_TOKENS_PAGE,
} from './providers';

describe('инструкции по бесплатным ключам и токенам', () => {
  it('есть несколько бесплатных AI-провайдеров с адресом API, моделью и ссылкой на ключ', () => {
    expect(AI_PROVIDERS.length).toBeGreaterThanOrEqual(4);
    const free = AI_PROVIDERS.filter((p) => /бесплат/i.test(p.freeNote));
    expect(free.length).toBeGreaterThanOrEqual(3);
    for (const p of AI_PROVIDERS) {
      expect(p.id, p.name).toBeTruthy();
      expect(p.apiUrl, p.id).toMatch(/^https?:\/\//);
      expect(p.apiUrl.endsWith('/chat/completions'), p.id).toBe(true);
      expect(p.model.length, p.id).toBeGreaterThan(2);
      expect(p.keyUrl, p.id).toMatch(/^https:\/\//);
      expect(p.keyLabel.length, p.id).toBeGreaterThan(3);
      expect(p.steps.length, p.id).toBeGreaterThanOrEqual(3);
      expect(p.freeNote.length, p.id).toBeGreaterThan(15);
    }
    const ids = AI_PROVIDERS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('openrouter');
    expect(ids).toContain('groq');
    expect(ids).toContain('gemini');
    expect(ids).toContain('ollama');
  });

  it('у локального Ollama указан ключ-заглушка и localhost-адрес', () => {
    const ollama = AI_PROVIDERS.find((p) => p.id === 'ollama')!;
    expect(ollama.apiUrl).toContain('localhost:11434');
    expect(ollama.keyPlaceholder).toBeTruthy();
    expect(ollama.freeNote.toLowerCase()).toContain('бесплатно');
  });

  it('ссылки для токена GitHub ведут на создание токена с правом gist и инструкцию', () => {
    expect(GITHUB_TOKEN_URL).toContain('github.com/settings/tokens/new');
    expect(GITHUB_TOKEN_URL).toContain('scopes=gist');
    expect(GITHUB_FINE_GRAINED_TOKEN_URL).toContain('personal-access-tokens/new');
    expect(GITHUB_TOKENS_PAGE).toContain('github.com/settings/tokens');
    expect(GITHUB_TOKEN_STEPS.length).toBeGreaterThanOrEqual(5);
    const all = GITHUB_TOKEN_STEPS.join(' ');
    expect(all).toMatch(/gist/i);
    expect(all).toMatch(/бесплатн/i);
    expect(all).toMatch(/localStorage|браузере/i);
    expect(all).toMatch(/отозвать/i);
  });
});
