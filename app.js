'use strict';
{
const KEY = 'the-half', app = document.getElementById('app'), DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LONGDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
let data = { log: {}, ftp: 165, hr: 150 }, view = 'today', sheet = null, draft = null, newVersion = false, message = '', canSave = true, back = null;
const clean = raw => {
  const out = { log: {}, ftp: +raw.ftp >= 50 && +raw.ftp <= 500 ? +raw.ftp : 165, hr: +raw.hr >= 90 && +raw.hr <= 210 ? +raw.hr : 150 };
  for (const s of SESSIONS) {
    const l = raw.log?.[s.id]; if (!l || typeof l !== 'object') continue;
    const o = {};
    if (l.done) o.done = true; else if (l.skip) o.skip = true;
    if (Number.isInteger(l.day) && l.day >= 0 && l.day < 7) o.day = l.day;
    for (const k of ['mins', 'km', 'at']) if (+l[k] > 0) o[k] = +l[k];
    if (['easy', 'right', 'hard'].includes(l.felt)) o.felt = l.felt;
    if (['fine', 'niggle', 'sore'].includes(l.knee)) o.knee = l.knee;
    if (typeof l.note === 'string' && l.note) o.note = l.note.slice(0, 500);
    if (Object.keys(o).length) out.log[s.id] = o;
  }
  return out;
};
try { const t = localStorage.getItem(KEY); if (t) data = clean(JSON.parse(t)); } catch { canSave = false; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); canSave = true; } catch { canSave = false; } };
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const today = () => window.pretend || toKey(new Date());
const nice = (k, o = { day: 'numeric', month: 'short' }) => toDate(k).toLocaleDateString('en-GB', o);
const size = s => s.km ? `${s.km} km` : s.mins ? `${s.mins} min` : '';
const byId = id => SESSIONS.find(s => s.id === id);
const inWeek = n => SESSIONS.filter(s => s.week === n).sort((a, b) => dayOf(a, data.log) - dayOf(b, data.log));
const clock = m => { const t = Math.round(m); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const pace = (m, k) => { const t = Math.round(m * 60 / k); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} per km`; };
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// The climb: one bar per Sunday, rising to race day
function climb(now) {
  const W = 340, H = 104, gap = 4, w = (W - gap * 14) / 15;
  const bars = WEEKS.map((k, i) => {
    const l = data.log[`w${i + 1}-sun`], h = k.sun / HALF_KM * H, x = i * (w + gap);
    return `<rect x="${x}" y="${H - h}" width="${w}" height="${h}" rx="2" class="${l?.done ? 'done' : i + 1 === now ? 'now' : ''}"/>`;
  }).join('');
  return `<svg class="climb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sunday long runs, from 5 km in week 1 to 21.1 km on race day">${bars}</svg><div class="ends"><span>5 km</span><span>Sunday runs</span><span>21.1 km</span></div>`;
}
function row(s, t) {
  const l = data.log[s.id] || {}, on = dateOf(s, data.log);
  const state = l.done ? 'done' : l.skip ? 'skip' : on < t ? 'past' : '';
  const info = l.done ? [l.km && `${l.km} km`, l.mins && `${showMins(l.mins)} min`].filter(Boolean).join(', ') || 'Done' : l.skip ? 'Skipped' : [size(s), s.optional && 'optional'].filter(Boolean).join(', ');
  return `<li><button class="row ${s.type} ${state}" data-open="${s.id}"><span class="day${on === t ? ' on' : ''}">${DAYS[dayOf(s, data.log)]}</span><span class="name"><b>${s.title}</b><span>${info}</span></span><span class="mark">${l.done ? TICK : ''}</span></button></li>`;
}
function card(s) {
  const l = data.log[s.id] || {}, safer = l.done ? null : saferLong(s, data.log);
  return `<article class="card ${s.type}"><div class="top"><h2>${s.title}</h2><b class="size">${safer ? `${safer.km} km` : size(s)}</b></div>
  ${safer ? saferText(s, safer) : ''}${lastTime(s)}<ul>${stepsOf(s, safer).map(x => `<li>${x}</li>`).join('')}</ul>
  ${l.done ? `<button class="btn plain" data-open="${s.id}">${TICK} Done. See or change</button>` : l.skip ? `<button class="btn plain" data-open="${s.id}">Skipped. Change</button>` : `<div class="acts"><button class="btn" data-log="${s.id}">Log it</button><button class="btn plain" data-open="${s.id}">Move or skip</button></div>`}</article>`;
}
// What was written down last time for the same strength session, so the weights are to hand
const lastTime = s => {
  if (s.type !== 'strength') return '';
  const p = SESSIONS.filter(o => o.type === 'strength' && o.legs === s.legs && o.week < s.week && data.log[o.id]?.note).at(-1);
  return p ? `<p class="note">Last time: ${esc(data.log[p.id].note)}</p>` : '';
};
const saferText = (s, x) => `<p class="note">The plan says ${s.km} km, but ${x.best ? `your longest run in the last four weeks is ${x.best} km` : 'you have no runs logged with a distance in the last four weeks'}. Do ${x.km} km instead.</p>`;
const stepsOf = (s, safer) => {
  const out = safer ? [`${safer.km} km, all easy`, ...s.steps.slice(1).filter(x => safer.km >= 12 || !x.startsWith('Practise race food'))] : [...s.steps];
  if (s.zone) out.push(`Zone ${s.zone} for you is ${watts(s.zone, data.ftp)}`);
  if (s.type === 'run' && (s.long || s.title === 'Easy run')) out.splice(2, 0, `Heart rate under about ${data.hr}`);
  return out;
};
function todayView() {
  const t = today(), left = daysBetween(t, RACE), n = Math.min(15, Math.max(1, weekOf(t))), p = phaseOf(n);
  const mine = SESSIONS.filter(s => dateOf(s, data.log) === t), knee = kneeAdvice(data.log);
  const next = SESSIONS.filter(s => dateOf(s, data.log) > t && !data.log[s.id]?.skip && !data.log[s.id]?.done).sort((a, b) => dateOf(a, data.log).localeCompare(dateOf(b, data.log)))[0];
  const runs = inWeek(n).filter(s => s.type === 'run' || s.type === 'race'), rides = inWeek(n).filter(s => s.type === 'bike'), lifts = inWeek(n).filter(s => s.type === 'strength'), did = a => a.filter(s => data.log[s.id]?.done).length;
  return `<header class="hero"><div class="wrap"><p class="count"><b>${left > 0 ? left : left === 0 ? 'Today' : 'Done'}</b><span>${left > 0 ? `day${left === 1 ? '' : 's'} to the Southampton half` : left === 0 ? 'is the Southampton half' : 'Southampton half, 11 April 2027'}</span></p>${climb(n)}</div></header>
  <main class="wrap">${newVersion ? '<button class="btn" data-act="reload">New version ready. Tap to update</button>' : ''}${canSave ? '' : '<p class="note">This browser isn’t saving your progress. Copy a backup from Progress before you close the app.</p>'}
  ${knee ? `<section class="alert l${knee.level}"><h2>${knee.title}</h2><p>${knee.text}</p></section>` : ''}
  <h1>${nice(t, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
  ${mine.length ? mine.map(card).join('') : left < 0 ? '<p>That’s the plan finished. Rest properly for a couple of weeks before chasing anything else.</p>' : `<article class="card rest"><h2>Rest day</h2><p>Nothing to do. Rest is when your legs adapt.${next ? ` Next up: ${next.title.toLowerCase()} on ${nice(dateOf(next, data.log), { weekday: 'long' })}.` : ''}</p></article>`}
  <section><h2>Week ${n} of 15</h2><p class="tally">${did(runs)} of ${runs.length} runs, ${did(rides)} of ${rides.length} rides${lifts.length ? `, ${did(lifts)} of ${lifts.length} strength` : ''}</p><p class="quiet">${p.name}. ${WEEKS[n - 1].light && n < 14 ? 'A lighter week on purpose. Don’t add to it.' : p.why}</p><ul class="rows">${inWeek(n).map(s => row(s, t)).join('')}</ul></section></main>`;
}
function planView() {
  const t = today(), now = weekOf(t);
  return `<main class="wrap first"><h1>The plan</h1><p class="quiet">Tap a week to open it. Missed something? Leave it and carry on. Never squeeze it in later.</p>
  ${PHASES.map(p => `<section><h2>${p.name}</h2><p class="quiet">${p.why}</p>${WEEKS.map((w, i) => [w, i + 1]).filter(([, n]) => n >= p.from && n <= p.to).map(([w, n]) => `<details class="week"${n === now ? ' open' : ''}><summary><span><b>Week ${n}${n === now ? ', now' : ''}</b><span>${nice(weekStart(n))} to ${nice(addDays(weekStart(n), 6))}${w.light && n < 14 ? ', lighter' : ''}</span></span><b class="size">${w.sun} km</b></summary><ul class="rows">${inWeek(n).map(s => row(s, t)).join('')}</ul></details>`).join('')}</section>`).join('')}</main>`;
}
function progressView() {
  const done = SESSIONS.filter(s => data.log[s.id]?.done), runs = done.filter(s => s.type === 'run' || s.type === 'race'), sum = (a, k) => a.reduce((x, s) => x + (data.log[s.id][k] || 0), 0);
  const km = Math.round(sum(runs, 'km') * 10) / 10, longest = Math.max(0, ...runs.map(s => data.log[s.id].km || 0)), check = data.log['w12-fri'];
  const est = check?.done && check.mins ? estimate(check.mins * 5 / (check.km || 5)) : null;
  const hard = runs.filter(s => (s.title === 'Easy run' || s.long) && data.log[s.id].felt === 'hard').length;
  return `<main class="wrap first"><h1>Progress</h1><dl class="stats"><div><dt>Runs</dt><dd>${runs.length}</dd></div><div><dt>Run km</dt><dd>${km}</dd></div><div><dt>Longest</dt><dd>${longest || 0}</dd></div><div><dt>Rides</dt><dd>${done.filter(s => s.type === 'bike').length}</dd></div></dl>
  ${hard >= 2 ? `<p class="note">${hard} of your easy runs felt hard. That means they weren’t easy runs. Slow down until you could hold a conversation.</p>` : ''}
  <section><h2>Race estimate</h2><p>${est ? `Between ${clock(est[0])} and ${clock(est[1])}, from your 5 km check. Start at the slower end.` : 'Comes from the 5 km check in week 12. Any number before then would be a guess, so the goal until then is to finish.'}</p></section>
  <section><h2>What you’ve done</h2>${done.length ? `<ul class="rows">${done.sort((a, b) => dateOf(b, data.log).localeCompare(dateOf(a, data.log))).map(s => { const l = data.log[s.id]; return `<li><button class="row ${s.type}" data-open="${s.id}"><span class="day two">${nice(dateOf(s, data.log))}</span><span class="name"><b>${s.title}</b><span>${[l.km && `${l.km} km`, l.mins && `${showMins(l.mins)} min`, l.km && l.mins && s.type !== 'bike' && pace(l.mins, l.km), l.knee && l.knee !== 'fine' && `knee ${l.knee === 'sore' ? 'sore' : 'niggled'}`].filter(Boolean).join(', ') || 'Done'}</span></span></button></li>`; }).join('')}</ul>` : '<p class="quiet">Nothing logged yet.</p>'}</section>
  <section><h2>Your numbers</h2><div class="fields"><label>Bike FTP, watts<input inputmode="numeric" data-set="ftp" value="${data.ftp}"></label><label>Easy heart rate limit<input inputmode="numeric" data-set="hr" value="${data.hr}"></label></div></section>
  <section><h2>Backup</h2><p class="quiet">Your log lives only on this phone. Copy it somewhere safe now and then.</p><div class="acts"><button class="btn plain" data-act="copy">Copy backup</button><button class="btn plain" data-act="restore">Restore</button></div>${message ? `<p class="note" role="status">${message}</p>` : ''}</section></main>`;
}
function guideView() {
  const part = (h, ...p) => `<section><h2>${h}</h2>${p.map(x => `<p>${x}</p>`).join('')}</section>`;
  return `<main class="wrap first guide"><h1>How to use the plan</h1>
  ${part('If you’re short of time', 'Protect the Sunday run first, then Wednesday, then Friday. Rides come after that, then strength. The bike keeps you fit, but only running gets your legs ready for 21 km.')}
  ${part('If you miss a day', 'Leave it. If you miss a week, pick up at the current week, and the app will shorten the next long run if the jump is too big.', 'If you’re ill with anything below the neck, such as a chesty cough or fever, don’t train.')}
  ${part('Easy means easy', 'You should be able to talk in full sentences. Most runs here are easy because that’s what builds distance without breaking you.', 'Your risk is surging early. Make the first kilometre of every run the slowest.')}
  ${part('Strength', 'Dumbbells and body weight are plenty. Stop each set with two or three good reps left. When every set feels comfortable two weeks running, use a heavier dumbbell or slow the lowering down.', 'Write down the weights you used, and the app shows them next time. If your legs are still sore on Friday, make that run easy.')}
  ${part('Your knee', 'Fine: carry on. A niggle that fades as you warm up: finish easy, and log it. Pain that gets worse, or changes how you run: stop and walk home.')}
  ${part('Food', 'Up to about 75 minutes, water is enough. For longer runs take 30 to 60 g of carbs an hour, and practise before race day. A typical gel has 20 to 30 g.')}
  ${part('Race day', 'Sunday 11 April 2027, 9:00 start. Check the final details with the organisers nearer the time.', 'First 5 km: hold back. To 16 km: settle. Last 5 km: use whatever is left.', 'Nothing new on the day. Not shoes, not breakfast, not gels.')}
  ${part('When to get help', 'Stop and get medical help straight away for chest pain, fainting or breathlessness that doesn’t settle.')}</main>`;
}
function sheetView() {
  if (!sheet) return '';
  const wrap = (title, body) => `<div class="shade" data-act="close"></div><div class="sheet ${byId(sheet.id)?.type || ''}" role="dialog" aria-modal="true" aria-label="${title}"><div class="top"><h2>${title}</h2><button class="x" data-act="close" aria-label="Close">&times;</button></div>${body}</div>`;
  if (sheet.kind === 'restore') return wrap('Restore a backup', `<p>Paste your backup below. It replaces everything logged on this phone.</p><textarea id="paste" rows="5" aria-label="Backup"></textarea>${message ? `<p class="note" role="alert">${message}</p>` : ''}<button class="btn" data-act="doRestore">Replace my log</button>`);
  const s = byId(sheet.id), l = data.log[s.id] || {};
  if (sheet.kind === 'log') {
    const pick = (name, label, opts) => `<fieldset><legend>${label}</legend><div class="picks">${opts.map(([v, x]) => `<button type="button" aria-pressed="${draft[name] === v}" data-pick="${name}:${v}">${x}</button>`).join('')}</div></fieldset>`;
    const run = s.type === 'run' || s.type === 'race';
    return wrap(s.title, `<div class="fields">${run ? `<label>Distance, km<input inputmode="decimal" data-draft="km" value="${esc(draft.km)}"></label>` : ''}<label>Time, minutes<input inputmode="decimal" data-draft="mins" value="${esc(draft.mins)}" placeholder="28 or 28:30"></label></div>${pick('felt', 'How hard was it?', [['easy', 'Easy'], ['right', 'About right'], ['hard', 'Hard']])}${s.type !== 'strength' || s.legs ? pick('knee', 'Knee?', [['fine', 'Fine'], ['niggle', 'Niggle'], ['sore', 'Sore']]) : ''}<label class="wide">${s.type === 'strength' ? 'Weights used, and notes' : 'Notes'}<textarea rows="2" data-draft="note">${esc(draft.note)}</textarea></label>${message ? `<p class="note" role="alert">${message}</p>` : ''}<button class="btn" data-act="saveLog">Save</button>`);
  }
  const safer = l.done ? null : saferLong(s, data.log);
  return wrap(s.title, `<p class="quiet">Week ${s.week}, ${nice(dateOf(s, data.log), { weekday: 'long', day: 'numeric', month: 'long' })}${size(s) ? `. ${safer ? `${safer.km} km` : size(s)}` : ''}</p>${safer ? saferText(s, safer) : ''}${lastTime(s)}<ul class="steps">${stepsOf(s, safer).map(x => `<li>${x}</li>`).join('')}</ul>${l.note ? `<p class="note">${esc(l.note)}</p>` : ''}
  <button class="btn" data-log="${s.id}">${l.done ? 'Change what I logged' : 'Log it'}</button><div class="acts">${l.done || l.skip ? `<button class="btn plain" data-act="clear">${l.done ? 'Remove log' : 'Put it back'}</button>` : '<button class="btn plain" data-act="skip">Skip it</button>'}</div>
  ${s.type === 'race' || l.done ? '' : `<fieldset><legend>Move to another day this week</legend><div class="picks days">${DAYS.map((d, i) => `<button type="button" aria-label="${LONGDAYS[i]}" aria-pressed="${dayOf(s, data.log) === i}" data-day="${i}">${d}</button>`).join('')}</div></fieldset>${clash(s)}`}`);
}
// Warns when a move puts two runs on back-to-back days
function clash(s) {
  if (s.type !== 'run') return '';
  const on = dateOf(s, data.log), near = SESSIONS.find(o => o !== s && (o.type === 'run' || o.type === 'race') && !data.log[o.id]?.skip && Math.abs(daysBetween(on, dateOf(o, data.log))) <= 1);
  return near ? `<p class="note">That’s right next to your ${near.title.toLowerCase()} on ${LONGDAYS[dayOf(near, data.log)]}. A day between runs is kinder to your knee.</p>` : '';
}
const VIEWS = { today: todayView, plan: planView, progress: progressView, guide: guideView };
function draw(keep) {
  const old = document.querySelector('.page'), y = keep && old ? old.scrollTop : 0, sy = keep ? document.querySelector('.sheet')?.scrollTop : 0, open = keep && view === 'plan' ? [...document.querySelectorAll('details')].map(d => d.open) : null;
  app.innerHTML = `<div class="page"${sheet ? ' inert' : ''}>${VIEWS[view]()}</div><nav${sheet ? ' inert' : ''}>${[['today', 'Today'], ['plan', 'Plan'], ['progress', 'Progress'], ['guide', 'Guide']].map(([v, n]) => `<button data-view="${v}"${v === view ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>${sheetView()}`;
  if (open) document.querySelectorAll('details').forEach((d, i) => { d.open = open[i]; });
  document.querySelector('.page').scrollTop = y;
  if (sheet && sy) document.querySelector('.sheet').scrollTop = sy;
}
const close = () => { sheet = draft = null; message = ''; draw(true); if (back) document.querySelector(back)?.focus({ preventScroll: true }); back = null; };
const show = s => { sheet = s; message = ''; draw(true); document.querySelector('.sheet .x').focus({ preventScroll: true }); };
const number = t => { t = String(t).trim().replace(',', '.'); if (!t) return 0; const m = t.match(/^(\d+):([0-5]\d)(?::([0-5]\d))?$/); if (m) return m[3] ? +m[1] * 60 + +m[2] + m[3] / 60 : +m[1] + m[2] / 60; return /^\d*\.?\d+$/.test(t) ? +t : NaN; };
const showMins = m => m % 1 ? `${Math.floor(m)}:${String(Math.round(m % 1 * 60)).padStart(2, '0')}` : m;
const patch = (id, f) => { const l = { ...data.log[id] }; f(l); if (Object.keys(l).length) data.log[id] = l; else delete data.log[id]; save(); };
const wipe = l => { for (const k of Object.keys(l)) if (k !== 'day') delete l[k]; };
const acts = {
  reload: () => location.reload(), close,
  restore: () => show({ kind: 'restore' }),
  copy: async () => { const t = JSON.stringify(data); try { await navigator.clipboard.writeText(t); message = 'Copied. Paste it into Notes or an email to yourself.'; } catch { message = 'Couldn’t copy. Your browser blocked it.'; } draw(true); },
  doRestore: () => { let raw; try { raw = JSON.parse(document.getElementById('paste').value); if (!raw.log) throw 0; } catch { message = 'That isn’t a backup from this app. Copy the whole thing and try again.'; draw(true); return; } data = clean(raw); save(); close(); message = 'Backup restored.'; draw(true); },
  skip: () => { patch(sheet.id, l => { wipe(l); l.skip = true; }); close(); },
  clear: () => { patch(sheet.id, wipe); close(); },
  saveLog: () => {
    const km = number(draft.km), mins = number(draft.mins);
    if (Number.isNaN(km) || Number.isNaN(mins) || km > 100 || mins > 600) { message = 'Check the distance and time. Use numbers like 5.2 for km, and 34 or 34:20 for minutes.'; draw(true); return; }
    const s = byId(sheet.id);
    patch(s.id, l => { wipe(l); Object.assign(l, { done: true, at: Date.now() }); if (km) l.km = km; if (mins) l.mins = Math.round(mins * 60) / 60; for (const k of ['felt', 'knee']) if (draft[k]) l[k] = draft[k]; if (draft.note.trim()) l.note = draft.note.trim().slice(0, 500); });
    close();
  },
};
app.addEventListener('click', e => {
  const b = e.target.closest('[data-view],[data-open],[data-log],[data-act],[data-pick],[data-day]'); if (!b) return;
  const d = b.dataset;
  if (d.view) { view = d.view; message = ''; draw(); }
  else if (d.open) { back = `.page [data-open="${d.open}"]`; show({ kind: 'open', id: d.open }); }
  else if (d.log) { const l = data.log[d.log] || {}; back ||= `.page [data-open="${d.log}"]`; draft = { km: l.km ?? '', mins: l.mins ? showMins(l.mins) : '', felt: l.felt, knee: l.knee, note: l.note || '' }; show({ kind: 'log', id: d.log }); }
  else if (d.pick) { const [k, v] = d.pick.split(':'); draft[k] = draft[k] === v ? undefined : v; draw(true); document.querySelector(`[data-pick="${d.pick}"]`).focus({ preventScroll: true }); }
  else if (d.day) { const s = byId(sheet.id); patch(s.id, l => { delete l.skip; if (+d.day === s.day) delete l.day; else l.day = +d.day; }); draw(true); document.querySelector(`[data-day="${d.day}"]`).focus({ preventScroll: true }); }
  else acts[d.act]?.();
});
app.addEventListener('input', e => { const k = e.target.dataset.draft; if (k && draft) draft[k] = e.target.value; });
app.addEventListener('change', e => { const k = e.target.dataset.set; if (!k) return; data = clean({ ...data, [k]: e.target.value }); e.target.value = data[k]; save(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) close(); });
let drawn = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== drawn && !sheet) { drawn = today(); draw(); } });
draw();
if (!window.preview && navigator.serviceWorker && isSecureContext) {
  const sw = navigator.serviceWorker; let used = false;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { used = true; }, { once: true, capture: true });
  sw.addEventListener('message', e => {
    if (e.data !== 'new version') return;
    let last = Date.now();
    try { last = +sessionStorage.getItem('switched') || 0; sessionStorage.setItem('switched', Date.now()); } catch {}
    if (!used && Date.now() - last > 60000) { location.reload(); return; }
    newVersion = true; if (!sheet) draw(true);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sw.controller?.postMessage('check'); });
  sw.register('sw.js').catch(() => {});
}
}
