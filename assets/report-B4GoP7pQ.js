import{B as e,D as t,R as s,h,v,x,z as o}from"./index-B7_v94ZJ.js";import{n}from"./timing-C4fb8F7r.js";var c=864e5;function l(l,u=Date.now()){let d=u,f=u-7*c,p=e=>typeof e==`number`&&e>=f&&e<=d+6e4,m=new Set,r=t=>{p(t)&&m.add(e(t))};for(let e of Object.values(l.practice.attempts))r(e.updatedAt);for(let e of Object.values(l.journal.entries))r(e.lastWrongAt),r(e.resolvedAt),r(e.createdAt);for(let e of Object.values(l.mocks.attempts))r(e.finishedAt),r(e.startedAt);for(let e of l.oral.history)r(e.date);r(l.diagnostic.finishedAt),r(l.tutor.startedAt),l.activity.lastDate&&r(function(e){let t=e.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!t)return null;let s=new Date(Number(t[1]),Number(t[2])-1,Number(t[3]));return Number.isNaN(s.getTime())?null:s.getTime()}(l.activity.lastDate));let g=Object.values(l.practice.attempts),_=g.filter(e=>e.solved&&p(e.updatedAt)).length,i=g.filter(e=>p(e.updatedAt)).length,y=Object.values(l.journal.entries).filter(e=>p(e.createdAt)||p(e.lastWrongAt)).length,b=o(l.journal.entries).filter(e=>p(e.resolvedAt)).length,a=s(l.journal.entries).length,S=v.flatMap(e=>{let t=l.mocks.attempts[e.id];if(!t||t.phase!==`done`)return[];let s=t.finishedAt??t.startedAt;if(!p(s))return[];let v=h(e,t);return[{id:e.id,title:e.title,score:v.score,max:v.max,pct:v.pct,date:s}]}).sort((e,t)=>e.date-t.date),C=l.oral.history.filter(e=>p(e.date)),w=C.filter(e=>e.passed).length,T=t(l,u),E=[...T.skills].sort((e,t)=>e.mastery-t.mastery),D=E.filter(e=>e.mastery<80).slice(0,3).map(e=>({skillId:e.skillId,title:e.title,mastery:e.mastery})),O=[...E].reverse().filter(e=>e.mastery>0).slice(0,3).map(e=>({skillId:e.skillId,title:e.title,mastery:e.mastery})),k=x(l.review.items,u).length,A=n(),j=A.count>0?Math.round(A.totalSec/A.count):0,M=0,N=0;try{if(typeof localStorage<`u`){let e=JSON.parse(localStorage.getItem(`gym1543-start:russian`)||`{}`);M=e.dictations?Object.keys(e.dictations).length:0;let t=JSON.parse(localStorage.getItem(`gym1543-start:theory`)||`{}`);N=Object.values(t).filter(e=>e&&e.mastered).length}}catch{}let P=[];if(D.length>0?P.push(`Слабые темы недели: ${D.map(e=>`${e.title} (${e.mastery}%)`).join(`, `)}. Начни с модуля «${D[0].title}» в режиме репетитора.`):P.push(`Все темы не ниже 80% — поддерживай форму пробниками и повторением.`),a>0&&P.push(`В журнале ошибок ${a} неразобранных задач — закрой их через «Журнал ошибок».`),S.length===0)P.push(`За неделю не было пробника — напиши один вариант с таймером (120 минут) и разбери ошибки.`);else{let e=S.reduce((e,t)=>t.pct>e.pct?t:e);e.pct<70?P.push(`Лучший пробник недели — ${Math.round(e.pct)}% (${e.title}). Разбери каждую ошибку и пересдай.`):P.push(`Пробники идут уверенно: лучший результат недели — ${Math.round(e.pct)}%.`)}return C.length===0?P.push(`Запланируй устный экзамен с записью: рассказ вслух находит пробелы в понимании.`):w<C.length&&P.push(`Есть несданный устный билет — повтори эталон и пересдай.`),k>0&&P.push(`Сегодня пора повторить ${k} задач(и) — интервальное повторение не даст забыть материал.`),{from:f,to:d,name:l.profile.name.trim(),track:l.profile.track===`math`?`математический класс`:l.profile.track===`physchem`?`физико-химический класс`:`математический и физико-химический классы`,activeDays:m.size,totalActiveDays:l.activity.totalDays,streak:l.activity.streak,bestStreak:l.activity.bestStreak,solvedPractice:_,practiceTouched:i,newErrors:y,resolvedErrors:b,activeErrors:a,dueReviews:k,mocks:S,oralPassed:w,oralTotal:C.length,timeTotalSec:A.totalSec,timeCount:A.count,avgTimeSec:j,dictationsDone:M,theoryMastered:N,masteryAvg:T.average,weak:D,strong:O,recommendations:P}}function u(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function d(e){return new Date(e).toLocaleDateString(`ru-RU`,{day:`numeric`,month:`long`,year:`numeric`})}function f(e){let t=e.mocks.length>0?e.mocks.map(e=>`<tr><td>${u(e.title)}</td><td>${u(d(e.date))}</td><td><b>${String(e.score).replace(`.`,`,`)} из ${e.max}</b></td><td>${Math.round(e.pct)}%</td></tr>`).join(``):`<tr><td colspan="4">Пробников за неделю не было</td></tr>`,s=e.weak.length>0?e.weak.map(e=>`<tr><td>${u(e.title)}</td><td>${e.mastery}%</td></tr>`).join(``):`<tr><td colspan="2">Слабых тем нет — все навыки ≥ 80%</td></tr>`,h=e.strong.length>0?e.strong.map(e=>`<tr><td>${u(e.title)}</td><td>${e.mastery}%</td></tr>`).join(``):`<tr><td colspan="2">Пока нет данных</td></tr>`,v=e.recommendations.map(e=>`<li>${u(e)}</li>`).join(``);return`<!doctype html>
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
  <h1>${e.name?`${u(e.name)}: `:``}итоги недели</h1>
  <div class="meta">Период: ${u(d(e.from))} — ${u(d(e.to))} · Подготовка: ${u(e.track)}</div>
  <div class="grid">
    <div class="kpi"><b>${e.activeDays}</b><span>активных дней из 7</span></div>
    <div class="kpi"><b>${e.solvedPractice}</b><span>решено аналогов</span></div>
    <div class="kpi"><b>${e.masteryAvg}%</b><span>среднее мастерство</span></div>
    <div class="kpi"><b>${e.streak}</b><span>серия дней</span></div>
  </div>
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
  <table><thead><tr><th>Навык</th><th>Мастерство</th></tr></thead><tbody>${s}</tbody></table>
  <h2>Сильные стороны</h2>
  <table><thead><tr><th>Навык</th><th>Мастерство</th></tr></thead><tbody>${h}</tbody></table>
  <h2>Что делать дальше</h2>
  <ul>${v}</ul>
  <div class="foot">Отчёт сформирован автоматически приложением «1543 · Старт» на устройстве ученика. Данные не передаются в интернет.</div>
</div>
</body>
</html>`}export{l as n,f as t};