/** Проверка аудио-диктанта: выравнивание слов и разбор ошибок по буквам. */

export type AlignOp =
  | { type: 'match'; ref: string; got: string }
  | { type: 'sub'; ref: string; got: string }
  | { type: 'del'; ref: string }
  | { type: 'ins'; got: string };

export interface DictationCheck {
  accuracy: number;
  missed: string[];
  extra: string[];
  spelling: { ref: string; got: string }[];
  matches: number;
}

export function normWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^а-яa-z0-9\s]/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function alignWords(ref: string[], got: string[]): AlignOp[] {
  const n = ref.length;
  const m = got.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (ref[i - 1] === got[j - 1] ? 0 : 1),
      );
    }
  }
  const ops: AlignOp[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && ref[i - 1] === got[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      ops.push({ type: 'match', ref: ref[i - 1], got: got[j - 1] });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      ops.push({ type: 'sub', ref: ref[i - 1], got: got[j - 1] });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      ops.push({ type: 'del', ref: ref[i - 1] });
      i--;
    } else {
      ops.push({ type: 'ins', got: got[j - 1] });
      j--;
    }
  }
  return ops.reverse();
}

/** Сравнивает текст ученика с эталоном: точность по словам, пропуски, лишние слова и орфографические ошибки. */
export function checkDictationText(refText: string, gotText: string): DictationCheck {
  const ref = normWords(refText);
  const got = normWords(gotText);
  if (got.length === 0) {
    return { accuracy: 0, missed: [], extra: [], spelling: [], matches: 0 };
  }
  const ops = alignWords(ref, got);
  const matches = ops.filter((o) => o.type === 'match').length;
  const accuracy = Math.max(0, Math.round((matches / Math.max(ref.length, got.length)) * 100));
  const missed = ops
    .filter((o): o is Extract<AlignOp, { type: 'del' }> => o.type === 'del')
    .map((o) => o.ref);
  const extra = ops
    .filter((o): o is Extract<AlignOp, { type: 'ins' }> => o.type === 'ins')
    .map((o) => o.got);
  const spelling = ops
    .filter((o): o is Extract<AlignOp, { type: 'sub' }> => o.type === 'sub')
    .map((o) => ({ ref: o.ref, got: o.got }));
  return { accuracy, missed, extra, spelling, matches };
}
