/* Aligner change-date calculator, shared by the home page and /aligner-tray-calculator/.
   Needs #calc with #cur #tot #per #start, and #nextLbl #nextOut #lastOut #pct #err.
   Optional outputs are skipped when a page doesn't have them: #rows (schedule), #ics (calendar file),
   #dots (one tray per aligner), #cheer, #leafMon #leafDay #leafDow (the wall calendar leaf). */
(() => {
  const $ = id => document.getElementById(id);
  if (!$('calc')) return;
  const pad = n => String(n).padStart(2, '0');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ymd = d => iso(d).replace(/-/g, '');
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmtShort = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtLong = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const fmtMon = new Intl.DateTimeFormat('en-GB', { month: 'long' }), fmtDow = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
  const leaf = (mon, day, dow) => { if (!$('leafDay')) return; $('leafMon').textContent = mon; $('leafDay').textContent = day; $('leafDow').textContent = dow; };
  const fmtRow = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  $('start').value = iso(today);

  let plan = null;
  const read = () => {
    const cur = parseInt($('cur').value, 10), tot = parseInt($('tot').value, 10), per = parseInt($('per').value, 10);
    const start = $('start').value ? new Date($('start').value + 'T00:00') : today;
    let msg = '';
    if (!(cur >= 1) || !(tot >= 1)) msg = 'Enter a current aligner and a total of at least 1.';
    else if (cur > tot) msg = 'Your current aligner can’t be higher than the total.';
    else if (tot > 99) msg = 'Enter a total of 99 aligners or fewer.';
    else if (!(per >= 1) || per > 30) msg = 'Enter between 1 and 30 days per aligner.';
    else if (isNaN(start)) msg = 'Enter the date you started your current aligner.';
    return { cur, tot, per, start, msg };
  };
  const render = () => {
    const p = read();
    $('err').hidden = !p.msg; $('err').textContent = p.msg;
    if ($('ics')) $('ics').disabled = !!p.msg;
    const rows = $('rows'), dots = $('dots'), cheer = $('cheer');
    if (rows) rows.innerHTML = '';
    if (dots) dots.innerHTML = '';
    if (p.msg) {
      plan = null; $('nextLbl').textContent = 'Next change'; $('nextOut').textContent = '–'; $('lastOut').textContent = '–';
      if ($('bar')) $('bar').style.width = '0';
      $('pct').textContent = ''; if (cheer) cheer.textContent = ''; leaf('', '–', '');
      return;
    }
    plan = p;
    const { cur, tot, per, start } = p;
    const next = addDays(start, per), last = addDays(start, per * (tot - cur + 1));
    $('nextLbl').textContent = cur < tot ? `Aligner ${cur + 1} starts` : 'This is your last aligner';
    $('nextOut').textContent = cur < tot ? fmtShort.format(next) : `until ${fmtShort.format(next)}`;
    $('lastOut').textContent = fmtLong.format(last);
    leaf(fmtMon.format(next), next.getDate(), fmtDow.format(next));
    if ($('bar')) $('bar').style.width = ((cur - 1) / tot * 100) + '%';
    $('pct').textContent = `${cur - 1} of ${tot} aligners done`;
    if (cheer) cheer.textContent = cur === tot ? 'You’re on the last one.' : (cur - 1) * 2 >= tot ? 'More than halfway there.' : `${tot - cur} more after this one.`;
    if (dots) for (let n = 1; n <= tot; n++) {
      const i = document.createElement('i');
      i.className = n < cur ? 'done' : n === cur ? 'now' : '';
      dots.append(i);
    }
    if (rows) for (let n = 1; n <= tot; n++) {
      const s = addDays(start, per * (n - cur)), e = addDays(s, per - 1);
      const tr = document.createElement('tr');
      tr.className = n < cur ? 'done' : n === cur ? 'now' : '';
      tr.innerHTML = `<td>${n}${n === cur ? ' <em>now</em>' : ''}</td><td>${fmtRow.format(s)}</td><td>${fmtRow.format(e)}</td>`;
      rows.append(tr);
    }
  };
  $('calc').addEventListener('input', render); render();

  if ($('ics')) $('ics').addEventListener('click', () => {
    if (!plan) return;
    const { cur, tot, per, start } = plan;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ev = (date, summary, i) => [
      'BEGIN:VEVENT', `UID:aligner-${ymd(start)}-${i}@alignertime.github.io`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(date)}`, `DTEND;VALUE=DATE:${ymd(addDays(date, 1))}`, `SUMMARY:${summary}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${summary}`, 'TRIGGER;RELATED=START:PT9H', 'END:VALARM', 'END:VEVENT'
    ];
    let lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AlignerTime//Aligner calculator//EN', 'CALSCALE:GREGORIAN'];
    for (let n = cur + 1; n <= tot; n++) lines = lines.concat(ev(addDays(start, per * (n - cur)), `Switch to aligner ${n} of ${tot}`, n));
    lines = lines.concat(ev(addDays(start, per * (tot - cur + 1)), `Aligner ${tot} finished`, 'end'));
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'aligner-schedule.ics';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
})();
