/* Aligner change-date calculator, shared by the home page and /aligner-tray-calculator/.
   Needs #calc with #cur #tot #per #start, and #nextLbl #nextOut #lastOut #pct #err.
   Optional outputs are skipped when a page doesn't have them: #rows (schedule), #ics (calendar file),
   #dots (one tray per aligner), #cheer, #leafMon #leafDay #leafDow (the wall calendar leaf).
   Text follows <html lang>: English by default, Traditional Chinese (Taiwan) when lang starts with "zh". */
(() => {
  const $ = id => document.getElementById(id);
  if (!$('calc')) return;
  const pad = n => String(n).padStart(2, '0');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ymd = d => iso(d).replace(/-/g, '');
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const zh = /^zh/i.test(document.documentElement.lang);
  const loc = zh ? 'zh-TW' : 'en-GB';
  const wkShort = new Intl.DateTimeFormat(loc, { weekday: 'short' });
  const fmtShort = zh ? { format: d => `${d.getMonth() + 1}月${d.getDate()}日 ${wkShort.format(d)}` }
    : new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtLong = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const fmtMon = new Intl.DateTimeFormat(loc, { month: 'long' }), fmtDow = new Intl.DateTimeFormat(loc, { weekday: 'long' });
  const leaf = (mon, day, dow) => { if (!$('leafDay')) return; $('leafMon').textContent = mon; $('leafDay').textContent = day; $('leafDow').textContent = dow; };
  const fmtRow = zh ? { format: d => `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${wkShort.format(d)}` }
    : new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const T = zh ? {
    errMin: '請填寫目前第幾副和總副數，至少 1 副。',
    errCur: '目前這副不能大於總副數。',
    errTot: '總副數請填 99 副以內。',
    errPer: '每副天數請填 1 到 30 天。',
    errStart: '請填寫這副開始戴的日期。',
    next: '下次更換',
    starts: n => `第 ${n} 副開始`,
    lastOne: '這是最後一副了',
    until: d => `戴到 ${d}`,
    done: (n, t) => `已戴完 ${n} / ${t} 副`,
    cheerLast: '已經是最後一副了。',
    cheerHalf: '已經走過一半了。',
    cheerMore: n => `這副之後還有 ${n} 副。`,
    now: '目前',
    evSwitch: (n, t) => `換第 ${n} 副牙套（共 ${t} 副）`,
    evEnd: t => `第 ${t} 副牙套戴完了`,
    prodid: 'ZH-TW'
  } : {
    errMin: 'Enter a current aligner and a total of at least 1.',
    errCur: 'Your current aligner can’t be higher than the total.',
    errTot: 'Enter a total of 99 aligners or fewer.',
    errPer: 'Enter between 1 and 30 days per aligner.',
    errStart: 'Enter the date you started your current aligner.',
    next: 'Next change',
    starts: n => `Aligner ${n} starts`,
    lastOne: 'This is your last aligner',
    until: d => `until ${d}`,
    done: (n, t) => `${n} of ${t} aligners done`,
    cheerLast: 'You’re on the last one.',
    cheerHalf: 'More than halfway there.',
    cheerMore: n => `${n} more after this one.`,
    now: 'now',
    evSwitch: (n, t) => `Switch to aligner ${n} of ${t}`,
    evEnd: t => `Aligner ${t} finished`,
    prodid: 'EN'
  };
  $('start').value = iso(today);

  let plan = null;
  const read = () => {
    const cur = parseInt($('cur').value, 10), tot = parseInt($('tot').value, 10), per = parseInt($('per').value, 10);
    const start = $('start').value ? new Date($('start').value + 'T00:00') : today;
    let msg = '';
    if (!(cur >= 1) || !(tot >= 1)) msg = T.errMin;
    else if (cur > tot) msg = T.errCur;
    else if (tot > 99) msg = T.errTot;
    else if (!(per >= 1) || per > 30) msg = T.errPer;
    else if (isNaN(start)) msg = T.errStart;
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
      plan = null; $('nextLbl').textContent = T.next; $('nextOut').textContent = '–'; $('lastOut').textContent = '–';
      if ($('bar')) $('bar').style.width = '0';
      $('pct').textContent = ''; if (cheer) cheer.textContent = ''; leaf('', '–', '');
      return;
    }
    plan = p;
    const { cur, tot, per, start } = p;
    const next = addDays(start, per), last = addDays(start, per * (tot - cur + 1));
    $('nextLbl').textContent = cur < tot ? T.starts(cur + 1) : T.lastOne;
    $('nextOut').textContent = cur < tot ? fmtShort.format(next) : T.until(fmtShort.format(next));
    $('lastOut').textContent = fmtLong.format(last);
    leaf(fmtMon.format(next), next.getDate(), fmtDow.format(next));
    if ($('bar')) $('bar').style.width = ((cur - 1) / tot * 100) + '%';
    $('pct').textContent = T.done(cur - 1, tot);
    if (cheer) cheer.textContent = cur === tot ? T.cheerLast : (cur - 1) * 2 >= tot ? T.cheerHalf : T.cheerMore(tot - cur);
    if (dots) for (let n = 1; n <= tot; n++) {
      const i = document.createElement('i');
      i.className = n < cur ? 'done' : n === cur ? 'now' : '';
      dots.append(i);
    }
    if (rows) for (let n = 1; n <= tot; n++) {
      const s = addDays(start, per * (n - cur)), e = addDays(s, per - 1);
      const tr = document.createElement('tr');
      tr.className = n < cur ? 'done' : n === cur ? 'now' : '';
      tr.innerHTML = `<td>${n}${n === cur ? ` <em>${T.now}</em>` : ''}</td><td>${fmtRow.format(s)}</td><td>${fmtRow.format(e)}</td>`;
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
    let lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//AlignerTime//Aligner calculator//${T.prodid}`, 'CALSCALE:GREGORIAN'];
    for (let n = cur + 1; n <= tot; n++) lines = lines.concat(ev(addDays(start, per * (n - cur)), T.evSwitch(n, tot), n));
    lines = lines.concat(ev(addDays(start, per * (tot - cur + 1)), T.evEnd(tot), 'end'));
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'aligner-schedule.ics';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
})();
