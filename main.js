// 첫 화면: LKAS 판단 순서 데모 (인식 신뢰도 → 방향지시등 → 여유 거리)
{
  const $ = id => document.getElementById(id);
  const PPM = 58;               // 1 m = 58 단위
  const LANE = 3.5, WIDTH = 2;  // 차로 폭, 차폭(프로젝트에서 쓴 가정값) [m]
  const SIDE = (LANE - WIDTH) / 2;
  const MID = 180, TOP = MID - LANE / 2 * PPM, BOTTOM = MID + LANE / 2 * PPM;
  const road = $('road'), pos = $('pos'), judge = $('judge');
  let steer = '';               // 조향 보조 요청: '', 'L'(왼쪽 차선에서), 'R'(오른쪽 차선에서)

  const radio = name => document.querySelector(`input[name=${name}]:checked`).value;
  const side = s => s === 'L' ? '왼쪽' : '오른쪽';

  function update() {
    const off = +pos.value;     // + 는 오른쪽으로 치우침
    const valid = radio('quality') === 'ok';
    const signal = radio('signal');
    const limit = $('fast').checked ? 0.3 : 0.2;
    const gap = { L: SIDE + off, R: SIDE - off };
    const near = gap.L <= gap.R ? 'L' : 'R';
    const close = gap[near] <= limit + 1e-9;
    const warn = valid && close && signal !== near;

    // 켜는 조건(0.1 m)과 끄는 조건(중심 0.1 m)을 다르게 둔다
    if (!valid || signal === steer || Math.abs(off) <= 0.1 + 1e-9) steer = '';
    if (valid && signal !== near && gap[near] <= 0.1 + 1e-9) steer = near;

    let state = 'ok', title, text;
    if (!valid) {
      state = 'lost'; title = '판단하지 않습니다';
      text = '차선을 믿을 수 없으면 거리를 계산하지 않습니다. 인식 실패를 알리고 조향 보조 요청을 바로 0으로 둡니다.';
    } else if (warn) {
      state = 'warn'; title = side(near) + ' 차선 이탈 경고';
      text = steer ? '여유가 0.1 m 이하라 차로 중심 쪽으로 조향 보조도 요청합니다.'
                   : `여유가 기준 ${limit.toFixed(1)} m 이하로 줄었고, 그쪽 방향지시등이 꺼져 있습니다.`;
    } else if (close) {
      title = side(near) + ' 경고를 띄우지 않습니다';
      text = '방향지시등을 켠 쪽이므로 운전자가 의도한 차선 변경으로 봅니다.';
    } else if (steer) {
      title = '조향 보조 요청을 유지합니다';
      text = '차로 중심 0.1 m 안으로 돌아올 때까지 유지해, 요청이 켜졌다 꺼졌다 하지 않게 합니다.';
    } else {
      title = '차로를 잘 지키고 있습니다';
      text = `양쪽 여유가 모두 기준 ${limit.toFixed(1)} m보다 큽니다.`;
    }
    judge.dataset.s = state;
    if ($('title').textContent !== title) $('title').textContent = title;
    if ($('text').textContent !== text) $('text').textContent = text;

    const y = MID + off * PPM;
    $('car').setAttribute('transform', `translate(800 ${y})`);
    road.classList.toggle('lost', !valid);
    for (const s of ['L', 'R']) {
      document.querySelectorAll('.blink.' + s).forEach(e => e.classList.toggle('on', signal === s));
      const hot = warn && near === s;
      const h = limit * PPM;
      const zone = $('zone' + s);
      zone.setAttribute('height', h);
      zone.setAttribute('y', s === 'L' ? TOP : BOTTOM - h);
      zone.setAttribute('fill', hot ? '#e23a2a' : '#ffc21a');
      zone.setAttribute('opacity', !valid ? 0 : hot ? .95 : .28);
      const edge = y + (s === 'L' ? -1 : 1) * WIDTH / 2 * PPM;
      const m = $('mark' + s);
      m.setAttribute('y1', s === 'L' ? TOP : BOTTOM);
      m.setAttribute('y2', edge);
      m.style.display = valid ? '' : 'none';
      $('gap' + s).textContent = valid ? `${side(s)} 여유 ${gap[s].toFixed(2)} m` : `${side(s)} 여유 계산 안 함`;
    }
    $('gapnow').textContent = valid ? `${side(near)} ${gap[near].toFixed(2)} m` : '계산 안 함';
    pos.setAttribute('aria-valuetext', valid ? `${side(near)} 여유 ${gap[near].toFixed(2)} m` : '차선 인식 실패');
  }

  let from = null;
  road.addEventListener('pointerdown', e => {
    from = { y: e.clientY, v: +pos.value };
    road.setPointerCapture(e.pointerId);
  });
  road.addEventListener('pointermove', e => {
    if (!from) return;
    const svg = road.querySelector('svg');
    const scale = Math.max(svg.clientWidth / 1600, svg.clientHeight / 360) * PPM;
    pos.value = from.v + (e.clientY - from.y) / scale;
    update();
  });
  for (const t of ['pointerup', 'pointercancel']) road.addEventListener(t, () => { from = null; });
  judge.addEventListener('input', update);
  update();
}

// 프로젝트 상세: 주소의 #이름과 함께 열고 닫는다
{
  const open = () => {
    const d = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    document.querySelectorAll('dialog[open]').forEach(x => { if (x !== d) x.close(); });
    if (d && d.tagName === 'DIALOG' && !d.open) { d.showModal(); d.scrollTop = 0; }
  };
  document.querySelectorAll('a.work').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    history.replaceState(null, '', a.getAttribute('href'));
    open();
  }));
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => {
      if (location.hash === '#' + d.id) history.replaceState(null, '', '#projects');
    });
  });
  addEventListener('hashchange', open);
  open();
}

// CAN ID 필터 계산
{
  const input = document.getElementById('canid'), out = document.getElementById('canout');
  const run = () => {
    const raw = input.value.trim().replace(/^0x/i, '');
    if (!/^[0-9a-f]{1,3}$/i.test(raw) || parseInt(raw, 16) > 0x7FF) {
      out.textContent = '000부터 7FF 사이의 16진수를 입력하세요.';
      return;
    }
    const id = parseInt(raw, 16), r = (id ^ 0x200) & 0x700;
    const hex = n => '0x' + n.toString(16).toUpperCase().padStart(3, '0');
    out.textContent = `(${hex(id)} ⊕ 0x200) & 0x700 = ${hex(r)}, ` + (r ? '무시합니다.' : '수신합니다.');
  };
  input.addEventListener('input', run);
  run();
}

// 이메일 복사
document.getElementById('copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('hseon.choi@gmail.com'); b.textContent = '복사했습니다'; }
  catch { b.textContent = '주소를 길게 눌러 복사하세요'; }
  setTimeout(() => { b.textContent = '이메일 복사'; }, 2000);
});
