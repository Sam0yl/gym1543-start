import{G as e,K as t,O,P,T,_t as a,g,h}from"./index-DHKY1bbn.js";import{n}from"./timing-B-yo3e2n.js";var l=864e5;function u(u,d=Date.now()){let f=d,p=d-7*l,m=e=>typeof e==`number`&&e>=p&&e<=f+6e4,s=new Set,o=e=>{m(e)&&s.add(a(e))};for(let e of Object.values(u.practice.attempts))o(e.updatedAt);for(let e of Object.values(u.journal.entries))o(e.lastWrongAt),o(e.resolvedAt),o(e.createdAt);for(let e of Object.values(u.mocks.attempts))o(e.finishedAt),o(e.startedAt);for(let e of u.oral.history)o(e.date);o(u.diagnostic.finishedAt),o(u.tutor.startedAt),u.activity.lastDate&&o(function(e){let t=e.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!t)return null;let O=new Date(Number(t[1]),Number(t[2])-1,Number(t[3]));return Number.isNaN(O.getTime())?null:O.getTime()}(u.activity.lastDate));let _=Object.values(u.practice.attempts),v=_.filter(e=>e.solved&&m(e.updatedAt)).length,y=_.filter(e=>m(e.updatedAt)).length,b=Object.values(u.journal.entries).filter(e=>m(e.createdAt)||m(e.lastWrongAt)).length,x=t(u.journal.entries).filter(e=>m(e.resolvedAt)).length,S=e(u.journal.entries).length,C=T.flatMap(e=>{let t=u.mocks.attempts[e.id];if(!t||t.phase!==`done`)return[];let O=t.finishedAt??t.startedAt;if(!m(O))return[];let P=h(e,t);return[{id:e.id,title:e.title,score:P.score,max:P.max,pct:P.pct,date:O}]}).sort((e,t)=>e.date-t.date),w=u.oral.history.filter(e=>m(e.date)),i=w.filter(e=>e.passed).length,E=P(u,d),D=[...E.skills].sort((e,t)=>e.mastery-t.mastery),c=D.filter(e=>e.mastery<80).slice(0,3).map(e=>({skillId:e.skillId,title:e.title,mastery:e.mastery})),k=[...D].reverse().filter(e=>e.mastery>0).slice(0,3).map(e=>({skillId:e.skillId,title:e.title,mastery:e.mastery})),A=O(u.review.items,d).length,j=g(u,d),M=n(),N=M.count>0?Math.round(M.totalSec/M.count):0,r=0,F=0;try{if(typeof localStorage<`u`){let e=JSON.parse(localStorage.getItem(`gym1543-start:russian`)||`{}`);r=e.dictations?Object.keys(e.dictations).length:0;let t=JSON.parse(localStorage.getItem(`gym1543-start:theory`)||`{}`);F=Object.values(t).filter(e=>e&&e.mastered).length}}catch{}let I=[];if(c.length>0?I.push(`Слабые темы недели: ${c.map(e=>`${e.title} (${e.mastery}%)`).join(`, `)}. Начни с модуля «${c[0].title}» в режиме репетитора.`):I.push(`Все темы не ниже 80% — поддерживай форму пробниками и повторением.`),S>0&&I.push(`В журнале ошибок ${S} неразобранных задач — закрой их через «Журнал ошибок».`),C.length===0)I.push(`За неделю не было пробника — напиши один вариант с таймером (120 минут) и разбери ошибки.`);else{let e=C.reduce((e,t)=>t.pct>e.pct?t:e);e.pct<70?I.push(`Лучший пробник недели — ${Math.round(e.pct)}% (${e.title}). Разбери каждую ошибку и пересдай.`):I.push(`Пробники идут уверенно: лучший результат недели — ${Math.round(e.pct)}%.`)}return w.length===0?I.push(`Запланируй устный экзамен с записью: рассказ вслух находит пробелы в понимании.`):i<w.length&&I.push(`Есть несданный устный билет — повтори эталон и пересдай.`),A>0&&I.push(`Сегодня пора повторить ${A} задач(и) — интервальное повторение не даст забыть материал.`),{from:p,to:f,name:u.profile.name.trim(),track:u.profile.track===`math`?`математический класс`:u.profile.track===`physchem`?`физико-химический класс`:`математический и физико-химический классы`,activeDays:s.size,totalActiveDays:u.activity.totalDays,streak:u.activity.streak,bestStreak:u.activity.bestStreak,solvedPractice:v,practiceTouched:y,newErrors:b,resolvedErrors:x,activeErrors:S,dueReviews:A,mocks:C,oralPassed:i,oralTotal:w.length,timeTotalSec:M.totalSec,timeCount:M.count,avgTimeSec:N,dictationsDone:r,theoryMastered:F,masteryAvg:E.average,history:{attempts:j.attempts7,minutes:j.minutes7,cleanShare:j.cleanShare,activeDays:j.activeDays7},weak:c,strong:k,recommendations:I}}function d(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function f(e){return new Date(e).toLocaleDateString(`ru-RU`,{day:`numeric`,month:`long`,year:`numeric`})}function p(e){let t=e.mocks.length>0?e.mocks.map(e=>`<tr><td>${d(e.title)}</td><td>${d(f(e.date))}</td><td><b>${String(e.score).replace(`.`,`,`)} из ${e.max}</b></td><td>${Math.round(e.pct)}%</td></tr>`).join(``):`<tr><td colspan="4">Пробников за неделю не было</td></tr>`,O=e.weak.length>0?e.weak.map(e=>`<tr><td>${d(e.title)}</td><td>${e.mastery}%</td></tr>`).join(``):`<tr><td colspan="2">Слабых тем нет — все навыки ≥ 80%</td></tr>`,P=e.strong.length>0?e.strong.map(e=>`<tr><td>${d(e.title)}</td><td>${e.mastery}%</td></tr>`).join(``):`<tr><td colspan="2">Пока нет данных</td></tr>`,T=e.recommendations.map(e=>`<li>${d(e)}</li>`).join(``);return`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Недельный отчёт · 1543 · Старт</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #1c2333; margin: 0; padding: 28px; background: #fff; line-height: 1.45; }
  .wrap { max-width: 820px; margin: 0 auto; }
  .eyebrow { text-transform: uppercase; letter-spacing: .08em; font-size: 11px; color: #6b7280; font-weight: 700; }
  h1 { font-size: 26px; margin: 6px 0 4px; }
  h2 { font-size: 17px; margin: 26px 0 8px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; }
  .meta { color: #4b5563; font-size: 13px; margin-bottom: 18px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .kpi { border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; background: #f9fafb; }
  .kpi b { display: block; font-size: 22px; }
  .kpi span { font-size: 11px; color: #6b7280; text-transform: uppercase; letter-spacing: .04em; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 6px; }
  th, td { text-align: left; border-bottom: 1px solid #e5e7eb; padding: 6px 8px; }
  th { background: #f3f4f6; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: #374151; }
  ul { margin: 6px 0 0; padding-left: 20px; }
  li { margin-bottom: 6px; }
  .foot { margin-top: 28px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 8px; }
  @media print { body { padding: 0; } .kpi { background: #fff; } }
</style>
</head>
<body>
<div class="wrap">
  <div class="eyebrow">1543 · Старт · недельный отчёт родителю</div>
  <h1>${e.name?`${d(e.name)}: `:``}итоги недели</h1>
  <div class="meta">Период: ${d(f(e.from))} — ${d(f(e.to))} · Подготовка: ${d(e.track)}</div>
  <div class="grid">
    <div class="kpi"><b>${e.activeDays}</b><span>активных дней из 7</span></div>
    <div class="kpi"><b>${e.solvedPractice}</b><span>решено аналогов</span></div>
    <div class="kpi"><b>${e.masteryAvg}%</b><span>среднее мастерство</span></div>
    <div class="kpi"><b>${e.streak}</b><span>серия дней</span></div>
  </div>
  <h2>Динамика недели</h2>
  <table><tbody>
    <tr><td>Попыток в тренажёре за 7 дней</td><td><b>${e.history.attempts}</b></td></tr>
    <tr><td>Время за задачами за 7 дней</td><td><b>${e.history.minutes>0?`${e.history.minutes} мин`:`—`}</b></td></tr>
    <tr><td>Решений без подсказок</td><td><b>${e.history.attempts>0?`${e.history.cleanShare}%`:`—`}</b></td></tr>
    <tr><td>Активных дней по истории</td><td><b>${e.history.activeDays} из 7</b></td></tr>
  </tbody></table>
  <h2>Пробники за неделю</h2>
  <table><thead><tr><th>Вариант</th><th>Дата</th><th>Результат</th><th>Процент</th></tr></thead><tbody>${t}</tbody></table>
  <h2>Практика и ошибки</h2>
  <table><tbody>
    <tr><td>Задач тренажёра затронуто за неделю</td><td><b>${e.practiceTouched}</b></td></tr>
    <tr><td>Новых ошибок в журнале</td><td><b>${e.newErrors}</b></td></tr>
    <tr><td>Разобрано ошибок</td><td><b>${e.resolvedErrors}</b></td></tr>
    <tr><td>Осталось в работе</td><td><b>${e.activeErrors}</b></td></tr>
    <tr><td>Устных билетов сдано</td><td><b>${e.oralPassed} из ${e.oralTotal}</b></td></tr>
    <tr><td>Повторений на сегодня</td><td><b>${e.dueReviews}</b></td></tr>
    <tr><td>Среднее время решения задачи</td><td><b>${e.avgTimeSec>0?`${Math.floor(e.avgTimeSec/60)} мин ${e.avgTimeSec%60} с`:`—`}</b></td></tr>
    <tr><td>Всего времени в тренажёре</td><td><b>${e.timeTotalSec>0?`${Math.round(e.timeTotalSec/60)} мин`:`—`}</b></td></tr>
    <tr><td>Аудио-диктантов проверено</td><td><b>${e.dictationsDone}</b></td></tr>
    <tr><td>Карточек теории усвоено</td><td><b>${e.theoryMastered}</b></td></tr>
  </tbody></table>
  <h2>Слабые темы</h2>
  <table><thead><tr><th>Навык</th><th>Мастерство</th></tr></thead><tbody>${O}</tbody></table>
  <h2>Сильные стороны</h2>
  <table><thead><tr><th>Навык</th><th>Мастерство</th></tr></thead><tbody>${P}</tbody></table>
  <h2>Что делать дальше</h2>
  <ul>${T}</ul>
  <div class="foot">Отчёт сформирован автоматически приложением «1543 · Старт» на устройстве ученика. Данные не передаются в интернет.</div>
</div>
</body>
</html>`}export{u as n,p as t};