/* Interactive examples on both home pages. All state lasts for this visit only. */
(() => {
  const $ = id => document.getElementById(id);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = /^zh/i.test(document.documentElement.lang);
  const assetBase = document.currentScript.src;
  const accessory = id => new URL(`app/acc-${id}.webp`, assetBase).href;
  let energy = 240;

  const duration = value => {
    const h = Math.floor(value / 60), m = value % 60;
    if (zh) return h ? `${h}小時${m}分` : `${m}分鐘`;
    return h ? `${h}h ${m}m` : `${m}m`;
  };
  const T = zh ? {
    meal: name => `吃${name}囉！`,
    after: (name, extra) => `${name}後${extra ? '＋另外計時' : ''}`,
    remaining: left => left >= 0 ? `還剩 ${duration(left)}` : `已超出 ${duration(-left)}`,
    stateIn: '佩戴中',
    stateOut: mins => `已摘下 · ${duration(mins)}`,
    summary: (total, remaining) => `今天共摘下 ${duration(total)}，${remaining}。`,
    takeOut: '摘下牙套',
    putBack: '戴上牙套',
    started: '牙套已摘下，開始計時。',
    paused: '示範已計時三小時，暫停計時。戴回牙套就能完成這次紀錄。',
    returned: '牙套已戴回。',
    entry: (start, mins) => `${start} · ${duration(mins)} · +20 能量`,
    finished: total => `牙套已戴回。今天共摘下 ${duration(total)}。Toofi 得到 20 能量。`,
    energy: n => `${n} 能量`,
    wearing: '佩戴中',
    owned: '已擁有',
    need: n => `還需 ${n} 能量即可解鎖。在計時示範裡完成一次摘戴紀錄，就能得到更多能量。`,
    on: name => `Toofi 戴上了${name}。`,
    off: name => `已取下${name}。`,
    compare: value => `第一張照片占 ${value}%，最新一張占 ${100 - value}%`,
    first: '第一張',
    latest: '最新一張',
    photo: (n, total) => `第 ${n} 張，共 ${total} 張`,
  } : {
    meal: name => name + ' time!',
    after: (name, extra) => 'After ' + name.toLowerCase() + (extra ? ' + extras' : ''),
    remaining: left => left >= 0 ? `${duration(left)} remaining` : `${duration(-left)} over the goal`,
    stateIn: 'Aligners In',
    stateOut: mins => `Aligners Out · ${duration(mins)}`,
    summary: (total, remaining) => `${total} minutes out today. ${remaining}.`,
    takeOut: 'Remove Aligners',
    putBack: 'Put Aligners Back In',
    started: 'Aligners out. The timer is running.',
    paused: 'Demo paused at three hours. Put your aligners back in to finish.',
    returned: 'Aligners back in.',
    entry: (start, mins) => `${start} · ${mins} min · +20 energy`,
    finished: total => `Aligners back in. ${total} minutes out today. Toofi earned 20 energy.`,
    energy: n => `${n} energy`,
    wearing: 'Wearing',
    owned: 'Owned',
    need: n => `Need ${n} more energy to unlock. Finish a session in the timer demo to earn more.`,
    on: name => `Toofi is wearing the ${name}.`,
    off: name => `${name} taken off.`,
    compare: value => `${value}% first photo, ${100 - value}% latest photo`,
    first: 'First photo',
    latest: 'Latest photo',
    photo: (n, total) => `Photo ${n} of ${total}`,
  };

  // A meal sets the point in the example day. Manual sessions are added on top.
  const meals = [...document.querySelectorAll('.meals button')];
  const allowance = 120;
  let meal = meals.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  let logged = 0, minutes = 0, timer = null, since;

  function showTime() {
    const name = meals[meal].dataset.meal;
    const subtotal = meals.slice(0, meal + 1).reduce((sum, button) => sum + Number(button.dataset.minutes), 0);
    const total = subtotal + logged + minutes;
    const left = allowance - total;
    $('hours').textContent = Math.floor(total / 60);
    $('minutes').textContent = total % 60;
    $('after').textContent = T.after(name, logged + minutes);
    $('remaining').textContent = T.remaining(left);
    $('meterFill').style.width = Math.min(100, total / allowance * 100) + '%';
    $('meterFill').classList.toggle('over', left < 0);
    $('stateTxt').textContent = timer === null ? T.stateIn : T.stateOut(minutes);
    return total;
  }

  meals.forEach((button, index) => button.addEventListener('click', () => {
    meal = index;
    meals.forEach((b, i) => b.setAttribute('aria-pressed', i === meal));
    $('today-title').textContent = T.meal(button.dataset.meal);
    const total = showTime();
    $('live').textContent = T.summary(total, $('remaining').textContent);
  }));

  function finishSession() {
    clearInterval(timer);
    timer = null;
    $('toggle').textContent = T.takeOut;
    $('toggle').classList.remove('running');
    if (minutes) {
      const entry = document.createElement('li');
      entry.textContent = T.entry(since, minutes);
      $('log').prepend(entry);
      logged += minutes;
      minutes = 0;
      energy += 20;
      renderShelf();
      $('live').textContent = T.finished(showTime());
    } else {
      showTime();
      $('live').textContent = T.returned;
    }
  }

  $('toggle').addEventListener('click', () => {
    if (timer !== null) return finishSession();
    since = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    $('toggle').textContent = T.putBack;
    $('toggle').classList.add('running');
    $('live').textContent = T.started;
    timer = setInterval(() => {
      minutes++;
      showTime();
      // Stop counting at three hours. Energy is awarded only on the return tap.
      if (minutes >= 180) {
        clearInterval(timer);
        $('live').textContent = T.paused;
      }
    }, 1000);
    showTime();
  });

  // Prices and slots match the app’s wardrobe.
  const ITEMS = [
    { id: 'sunrise-bow', name: zh ? '朝陽蝴蝶結' : 'Sunrise Bow', slot: 'neck', price: 80 },
    { id: 'mint-beret', name: zh ? '薄荷貝雷帽' : 'Mint Beret', slot: 'head', price: 160 },
    { id: 'star-glasses', name: zh ? '星星眼鏡' : 'Star Glasses', slot: 'face', price: 180 },
    { id: 'heart-glasses', name: zh ? '愛心眼鏡' : 'Heart Glasses', slot: 'face', price: 190 },
    { id: 'strawberry-cap', name: zh ? '草莓鴨舌帽' : 'Strawberry Cap', slot: 'head', price: 250 },
    { id: 'pearl-collar', name: zh ? '珍珠項圈' : 'Pearl Collar', slot: 'neck', price: 280 },
  ];
  const owned = new Set(), worn = {}, buttons = [];
  function renderShelf() {
    $('wallet').textContent = T.energy(energy);
    buttons.forEach((b, index) => {
      const it = ITEMS[index];
      b.setAttribute('aria-pressed', worn[it.slot] === it.id);
      b.classList.toggle('owned', owned.has(it.id));
      b.querySelector('.pr').textContent = owned.has(it.id) ? (worn[it.slot] === it.id ? T.wearing : T.owned) : T.energy(it.price);
    });
    ['head', 'face', 'neck'].forEach(s => {
      const img = $('acc-' + s), id = worn[s];
      if (id && img.src !== accessory(id)) img.src = accessory(id);
      img.hidden = !id;
    });
  }
  ITEMS.forEach(it => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = it.id;
    b.innerHTML = `<img loading="lazy" src="${accessory(it.id)}" alt="" /><span class="nm">${it.name}</span><span class="pr"></span>`;
    b.addEventListener('click', () => {
      const msg = $('shelfMsg');
      if (!owned.has(it.id)) {
        if (energy < it.price) {
          msg.textContent = T.need(it.price - energy);
          return;
        }
        energy -= it.price; owned.add(it.id);
      }
      worn[it.slot] = worn[it.slot] === it.id ? undefined : it.id;
      msg.textContent = worn[it.slot] === it.id ? T.on(it.name) : T.off(it.name);
      renderShelf();
    });
    buttons.push(b);
    $('rack').append(b);
  });
  renderShelf();
  showTime();

  // Wait for horizontal intent before capturing a touch. Vertical swipes scroll normally.
  function dragX(element, onMove, onEnd) {
    let drag;
    function move(x) {
      const bounds = element.getBoundingClientRect();
      onMove((x - bounds.left) / bounds.width);
    }
    element.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, active: event.pointerType === 'mouse' };
      if (drag.active) {
        element.setPointerCapture(drag.id);
        move(drag.x);
        event.preventDefault();
      }
    });
    element.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.active) {
        const dx = Math.abs(event.clientX - drag.x);
        const dy = Math.abs(event.clientY - drag.y);
        if (dx < 4 && dy < 4) return;
        if (dy > dx) {
          drag = null;
          return;
        }
        element.setPointerCapture(drag.id);
        drag.active = true;
      }
      move(event.clientX);
    });
    element.addEventListener('pointerup', event => {
      if (!drag || event.pointerId !== drag.id) return;
      move(event.clientX);
      drag = null;
      onEnd?.();
    });
    element.addEventListener('pointercancel', () => { drag = null; });
  }

  const compareRange = $('cmpRange');
  function showComparison() {
    const value = compareRange.value;
    $('cmp').style.setProperty('--pos', value + '%');
    compareRange.setAttribute('aria-valuetext', T.compare(value));
  }
  compareRange.addEventListener('input', showComparison);
  dragX($('cmp'), fraction => {
    compareRange.value = fraction * 100;
    showComparison();
  });
  showComparison();

  const frames = [...$('tlFrame').querySelectorAll('img')];
  const thumbs = [...$('tlStrip').querySelectorAll('img')];
  const last = frames.length - 1;
  let position = 0, animation = 0, played = false;

  // Adjacent photos blend while dragging, then settle on the nearest frame.
  function showPhoto(value) {
    position = Math.max(0, Math.min(last, value));
    const from = Math.floor(position);
    const nearest = Math.round(position);
    frames.forEach((img, i) => {
      img.style.opacity = i === from ? 1 : i === from + 1 ? position - from : 0;
      thumbs[i].classList.toggle('on', i === nearest);
    });
    const label = nearest === 0 ? T.first : nearest === last ? T.latest : T.photo(nearest + 1, frames.length);
    $('tlTag').textContent = label;
    $('tlRange').value = nearest;
    $('tlRange').setAttribute('aria-valuetext', label);
  }

  function scrub(value) {
    cancelAnimationFrame(animation);
    showPhoto(value);
  }
  function playTo(target, ms) {
    cancelAnimationFrame(animation);
    if (motion.matches || position === target) return showPhoto(target);
    const start = position;
    const time = performance.now();
    function step(now) {
      const t = Math.min(1, Math.max(0, now - time) / ms);
      const eased = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
      showPhoto(start + (target - start) * eased);
      if (t < 1) animation = requestAnimationFrame(step);
    }
    animation = requestAnimationFrame(step);
  }

  const snap = () => playTo(Math.round(position), 200);
  $('tlRange').addEventListener('input', event => scrub(+event.target.value));
  dragX($('tlFrame'), fraction => scrub(fraction * last), snap);
  dragX($('tlStrip'), fraction => scrub(fraction * frames.length - .5), snap);
  motion.addEventListener('change', () => scrub(Math.round(position)));
  showPhoto(0);

  const tabs = [$('tabSide'), $('tabTl')];
  function pick(index) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
      $(tab.getAttribute('aria-controls')).hidden = !selected;
    });
    if (index === 0) scrub(Math.round(position));
    if (index === 1 && !played) {
      played = true;
      if (!motion.matches) playTo(last, 2600);
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => pick(index));
    tab.addEventListener('keydown', event => {
      const keys = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 };
      const next = keys[event.key];
      if (next === undefined) return;
      event.preventDefault();
      pick(next);
      tabs[next].focus();
    });
  });
  pick(0);
})();
