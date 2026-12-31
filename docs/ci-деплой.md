# CI-деплой на GitHub Pages (заготовка)

Сейчас деплой ручной: `cd app && npm run deploy`. Перед публикацией `npm run deploy`
запускает `npm run verify` (проверка типов, unit-тесты, сборка PWA), поэтому
сломанная сборка не попадёт на `gh-pages`.

## Почему workflow пока не добавлен автоматически

У текущего токена `gh` scope `repo` и `read:org`, без `workflow`. GitHub
отклоняет push файлов `.github/workflows/*` без этого scope. Чтобы включить
автодеплой:

1. Выполни один раз:
   ```bash
   gh auth refresh -h github.com -s workflow
   ```
2. Скопируй готовый файл:
   ```bash
   mkdir -p .github/workflows
   cp docs/ci-deploy.yml .github/workflows/deploy.yml
   git add .github/workflows/deploy.yml
   git commit -m "ci: автодеплой на gh-pages"
   git push origin main
   ```
3. Открой вкладку Actions в GitHub — workflow `Deploy to gh-pages` будет
   запускаться на каждый push в `main`, прогонять `npm run verify` и публиковать
   `app/dist` в ветку `gh-pages`.

После включения можно запретить ручной деплой из локальной машины или оставить
его как запасной вариант.
