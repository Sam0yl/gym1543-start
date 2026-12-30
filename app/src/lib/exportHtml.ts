/**
 * Собирает автономный HTML-файл из узла .print-doc:
 * - инлайнит все стили (включая KaTeX) в <style>;
 * - встраивает шрифты и другие url(...) как data URL,
 *   чтобы файл открывался и печатался без интернета.
 */
export async function buildStandaloneHtml(
  docEl: HTMLElement,
  title: string,
): Promise<string> {
  const blobToDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });

  const globalCache = new Map<string, string>();
  const URL_RE = /url\((['"]?)([^'")]+)\1\)/g;

  async function inlineUrls(css: string, base: string): Promise<string> {
    const urls = Array.from(
      new Set(
        Array.from(css.matchAll(URL_RE))
          .map((m) => m[2])
          .filter((u) => !u.startsWith('data:') && !u.startsWith('#')),
      ),
    );
    const local = new Map<string, string>();
    await Promise.all(
      urls.map(async (u) => {
        try {
          const abs = new URL(u, base).href;
          let data = globalCache.get(abs);
          if (!data) {
            const res = await fetch(abs);
            if (!res.ok) return;
            const blob = await res.blob();
            data = await blobToDataUrl(blob);
            globalCache.set(abs, data);
          }
          local.set(u, data);
        } catch {
          // если ресурс недоступен — оставляем ссылку как есть
        }
      }),
    );
    return css.replace(URL_RE, (m, _q, u: string) =>
      local.has(u) ? `url("${local.get(u)}")` : m,
    );
  }

  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let cssText = '';
    try {
      cssText = Array.from(sheet.cssRules)
        .map((r) => r.cssText)
        .join('\n');
    } catch {
      continue; // cross-origin stylesheet — пропускаем
    }
    if (!cssText) continue;
    const base = sheet.href || document.baseURI;
    chunks.push(await inlineUrls(cssText, base));
  }

  const clone = docEl.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[data-no-export]').forEach((n) => n.remove());

  const extraCss = `
html, body { background: #ffffff !important; }
body.print-export { margin: 0 !important; padding: 0 !important; display: block !important; }
body.print-export .print-doc {
  max-width: none !important;
  margin: 0 auto !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  background: #ffffff !important;
}
@media print {
  @page { size: A4; margin: 14mm 12mm; }
  body.print-export .print-doc { font-size: 10.5pt; }
}
`;

  let css = chunks.join('\n') + '\n' + extraCss;
  css = css.replace(/<\/style/gi, '<\\/style');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${css}</style>
</head>
<body class="print-export">
${clone.outerHTML}
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadHtmlFile(html: string, filename: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
