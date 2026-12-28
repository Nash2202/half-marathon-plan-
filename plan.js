// The training plan. Weeks run Monday to Sunday. Change numbers here and the whole app follows.
const START = '2026-12-28', RACE = '2027-04-11', HALF_KM = 21.1;
const PHASES = [
  { from: 1, to: 4, name: 'Rebuild', why: 'Getting your legs used to running again. All of it easy.' },
  { from: 5, to: 8, name: 'Build', why: 'Longer runs, plus one slightly faster session a week.' },
  { from: 9, to: 13, name: 'Distance', why: 'The weeks that make the race possible. Sundays matter most.' },
  { from: 14, to: 15, name: 'Taper', why: 'Less running, so you start fresh. You can’t gain fitness now, only tiredness.' },
];
// wed: easy minutes. fri: the second run. sun: long run in km. bike: minutes on Monday and Thursday.
const WEEKS = [
  { wed: 25, fri: ['easy', 25], sun: 5, bike: [30, 30] },
  { wed: 25, fri: ['easy', 30], sun: 6, bike: [30, 30] },
  { wed: 30, fri: ['easy', 30], sun: 7, bike: [30, 40] },
  { wed: 25, fri: ['easy', 25], sun: 5, bike: [30, 30], light: true },
  { wed: 30, fri: ['steady', 10, 10, 10], sun: 8, bike: [30, 45] },
  { wed: 35, fri: ['hills', 6], sun: 9, bike: [30, 45] },
  { wed: 35, fri: ['steady', 10, 15, 10], sun: 10.5, bike: [30, 45] },
  { wed: 30, fri: ['easy', 25], sun: 8, bike: [30, 30], light: true },
  { wed: 40, fri: ['hills', 8], sun: 12, bike: [30, 45] },
  { wed: 40, fri: ['steady', 10, 20, 10], sun: 13.5, bike: [30, 45] },
  { wed: 40, fri: ['steady', 10, 20, 10], sun: 15, bike: [30, 45] },
  { wed: 30, fri: ['check'], sun: 11, bike: [30, 30], light: true },
  { wed: 40, fri: ['steady', 10, 15, 10], sun: 17, bike: [30, 40] },
  { wed: 35, fri: ['steady', 10, 10, 10], sun: 10, bike: [30, 30], light: true },
  { wed: 25, fri: ['shakeout', 15], sun: HALF_KM, bike: [30, 20], light: true },
];
const EASY = 'Chatting pace, roughly 6:30 to 7:30 per km. Walk the hills if your heart rate climbs.';

const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const toKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return toKey(d); };
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);

function friday([kind, a, b, c]) {
  if (kind === 'easy') return { title: 'Easy run', mins: a, steps: [`${a} minutes easy`, EASY] };
  if (kind === 'steady') return { title: 'Steady run', mins: a + b + c, steps: [`${a} minutes easy`, `${b} minutes steady: short sentences only, about 5:45 to 6:05 per km on the flat`, `${c} minutes easy`, 'The first steady minute should feel too slow. If you can’t hold it to the end, you went off too fast.'] };
  if (kind === 'hills') return { title: 'Hill run', mins: a * 3 + 17, steps: ['10 minutes easy', `${a} times 45 seconds uphill, strong but not sprinting. Walk back down each time`, 'About 7 minutes easy to finish', 'Hills build strength without needing speed. Swap this for an easy run if your knee is complaining.'] };
  if (kind === 'check') return { title: '5 km check', km: 5, steps: ['10 minutes easy first, not counted', '5 km hard but even. Log the time for just the 5 km', 'Walk or jog 5 minutes to finish', 'This is what your race estimate comes from, under Progress.'] };
  return { title: 'Shakeout run', mins: a, steps: [`${a} minutes very easy`, 'Just to stay loose. Stop while you still want more.'] };
}
function sunday(km, n) {
  if (n === 15) return { type: 'race', title: 'Race day', km, steps: ['All races start at 9:00', 'First 5 km slower than feels right. Everyone around you will go off too fast', 'You cross the Itchen Bridge twice. Walk up it if you need to', 'Eat and drink only what you’ve practised with', 'Finishing is the goal'] };
  const steps = [`${km} km, all easy`, EASY, 'Planned walk breaks are fine: try 9 minutes running, 1 walking.'];
  if (km >= 12) steps.push('Practise race food: 30 to 60 g of carbs an hour, starting about 40 minutes in.');
  if (n === 10 || n === 13) steps.push('If you can, start around 9:00 to rehearse race morning.');
  if (n === 13) steps.push('This is Easter Sunday and the clocks go forward. Move it to Saturday if that’s easier.');
  if (n === 13) steps.push('Your longest run. After this the hard work is done.');
  return { type: 'run', long: true, title: 'Long run', km, steps };
}
// Both follow a ride. Monday trains legs and everything else. Thursday leaves the legs alone, because Friday is a run.
function strength(n, legs) {
  const light = n >= 13, rounds = n <= 4 || light ? 2 : 3, later = n >= 5;
  const steps = ['Straight after your ride, while you’re warm', `${rounds} rounds. Rest about a minute between exercises`];
  if (legs) steps.push(later ? '8 split squats each leg, dumbbells by your sides' : '10 goblet squats, holding one dumbbell at your chest', '10 Romanian deadlifts with dumbbells', '8 to 12 press-ups, hands on a step if you need to', '10 one-arm dumbbell rows each side', later ? '10 single-leg calf raises each leg' : '15 calf raises');
  else steps.push('10 dumbbell shoulder presses', '10 dumbbell floor presses', '10 bent-over dumbbell rows', '8 dead bugs each side', '30 second side plank each side');
  if (legs) steps.push('Legs heavy from Sunday? Do one round of the leg exercises, or none');
  steps.push(light ? 'Lighter weights than usual. This is only to keep what you’ve built' : n === 1 ? 'Go lighter than you think. It’s your first one back' : 'Stop each set with two or three good reps left');
  return { type: 'strength', legs, title: legs ? 'Full body strength' : 'Upper body and core', mins: rounds === 2 ? 20 : legs ? 30 : 25, steps };
}
const SESSIONS = WEEKS.flatMap((w, i) => {
  const n = i + 1, all = [], add = (day, slot, s) => all.push({ id: `w${n}-${slot}`, week: n, day, ...s });
  const easy = { type: 'run', title: 'Easy run', mins: w.wed, steps: [`${w.wed} minutes easy`, EASY, 'A good one to take the dog on.'] };
  add(0, 'bike1', { type: 'bike', title: 'Easy ride', mins: w.bike[0], zone: 1, steps: ['Keep it light. This is to loosen your legs, not to train them', 'A low impact or recovery class suits this'] });
  if (n === 1) add(0, 'wed', { ...easy, steps: ['25 minutes easy, or 20 if your legs feel heavy from the bike', EASY, 'Walk whenever you like. Today is only about starting.'] });
  else add(2, 'wed', easy);
  if (n > 1 && n < 15) add(0, 'str1', strength(n, true));   // week 1's Monday already has a ride and a run
  add(3, 'bike2', { type: 'bike', title: n === 15 ? 'Leg spin' : 'Endurance ride', mins: w.bike[1], zone: n === 15 ? 1 : 2, steps: n === 15 ? ['Very light. Skip it if you’d rather rest'] : ['Steady effort you could hold for an hour', 'A Power Zone Endurance class suits this'] });
  if (n < 15) add(3, 'str2', strength(n, false));
  add(4, 'fri', { type: 'run', ...friday(w.fri) });
  add(6, 'sun', sunday(w.sun, n));
  return all;
});

const phaseOf = n => PHASES.find(p => n >= p.from && n <= p.to);
const weekStart = n => addDays(START, (n - 1) * 7);
const weekOf = key => Math.floor(daysBetween(START, key) / 7) + 1;
const dayOf = (s, log) => log[s.id]?.day ?? s.day;
const dateOf = (s, log) => addDays(weekStart(s.week), dayOf(s, log));

// Watts for a Peloton zone, worked out from FTP
const watts = (zone, ftp) => zone === 1 ? `under ${Math.round(ftp * .55)} W` : `${Math.round(ftp * .56)} to ${Math.round(ftp * .75)} W`;

// If long runs have been missed, jumping back in at the planned distance is how people get hurt. Gives a safer distance, or null.
function saferLong(s, log) {
  if (!s.long || s.week === 1) return null;
  const on = dateOf(s, log);
  const recent = SESSIONS.filter(r => r.type === 'run' && log[r.id]?.done && log[r.id].km > 0 && daysBetween(dateOf(r, log), on) > 0 && daysBetween(dateOf(r, log), on) <= 28).map(r => log[r.id].km);
  const best = Math.max(4, ...recent), cap = Math.floor((best * 1.2 + .5) * 2) / 2;
  return s.km > cap ? { km: cap, best: recent.length ? best : 0 } : null;
}
// What the last few logged sessions say about the knee
function kneeAdvice(log) {
  const last = SESSIONS.filter(s => log[s.id]?.done && log[s.id].knee).sort((a, b) => dateOf(b, log).localeCompare(dateOf(a, log)) || (log[b.id].at || 0) - (log[a.id].at || 0)).slice(0, 3).map(s => log[s.id].knee);
  if (last[0] === 'sore') return { level: 2, title: 'No running on a sore knee', text: 'Ride instead, if that doesn’t hurt, and leave out squats. Go back to an easy run once two full days, stairs included, are pain free. If it’s no better in a week, or it swells, locks or gives way, see a physio or GP.' };
  if (last.filter(k => k !== 'fine').length >= 2) return { level: 1, title: 'Your knee keeps grumbling', text: 'Make Friday’s run easy, and cut a quarter off the next long run. Losing a week costs you very little. Losing a month costs you the race.' };
  return null;
}
// Finish estimate from the 5 km check: the usual formula, then widened, because it assumes more weekly running than this plan has
function estimate(mins) { const t = mins * (HALF_KM / 5) ** 1.06; return [t * 1.03, t * 1.12]; }
if (typeof module !== 'undefined') module.exports = { START, RACE, WEEKS, SESSIONS, addDays, daysBetween, weekOf, dateOf, saferLong, kneeAdvice, estimate, watts, toDate };
