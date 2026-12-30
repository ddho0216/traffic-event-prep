// 사용: node rec.js monitor [room ...]   → out/<file>.mp4
const { chromium } = require('playwright');
const fs = require('fs'); const { execFileSync } = require('child_process');
const B = require('./beats.js'); const DURS = require('./durs.json');
const URL = process.env.SITE || 'http://localhost:8765/';
const ORDER = Object.keys(B);

const OVERLAY = ([name, idx]) => {
  const st = document.createElement('style');
  st.textContent = `
  #tvOv{position:fixed;inset:0;pointer-events:none;z-index:2147483000;font-family:"Noto Sans CJK KR","Noto Sans KR",sans-serif}
  #tvSub{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);max-width:1060px;background:rgba(8,10,14,.88);color:#f3f4f6;font-size:21px;line-height:1.5;padding:10px 20px;border-radius:4px;text-align:center;letter-spacing:-.2px;word-break:keep-all;box-shadow:0 2px 10px rgba(0,0,0,.4)}
  #tvSub:empty{display:none}
  #tvChip{position:absolute;left:16px;bottom:30px;background:#f5b400;color:#111;font-size:13px;font-weight:700;padding:4px 9px;border-radius:3px}
  #tvRing{position:absolute;border:3px solid #f5b400;border-radius:5px;box-shadow:0 0 0 9999px rgba(0,0,0,.28);transition:all .35s ease;display:none}
  #tvCard{position:absolute;inset:0;background:#0d1117;display:flex;flex-direction:column;justify-content:center;padding-left:120px;color:#e6edf3;transition:opacity .5s}
  #tvCard .n{font-size:20px;color:#f5b400;font-weight:700;letter-spacing:2px}
  #tvCard .t{font-size:60px;font-weight:700;margin:10px 0 14px}
  #tvCard .s{font-size:20px;color:#9aa4b2}
  #tvCard .bar{width:80px;height:4px;background:#f5b400;margin-bottom:26px}`;
  document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'tvOv';
  ov.innerHTML = `<div id="tvRing"></div><div id="tvChip">${String(idx).padStart(2, '0')} ${name}</div><div id="tvSub"></div>
   <div id="tvCard"><div class="bar"></div><div class="n">백본 트래픽 관제 · 탭 설명 ${String(idx).padStart(2, '0')}/12</div><div class="t">${name}</div><div class="s">화면과 데이터는 모두 가상입니다</div></div>`;
  document.body.appendChild(ov);
  window.__hl = null;
  const findEl = sel => { const m = sel.match(/^(.*) button:has-text\("(.+)"\)$/); let els = [];
    try { els = m ? [...document.querySelectorAll(m[1] + ' button')].filter(b => b.textContent.includes(m[2])) : [...document.querySelectorAll(sel)]; } catch (e) { els = []; }
    return els.find(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; }) || null; };
  window.__find = findEl;
  const ring = ov.querySelector('#tvRing');
  const tick = () => {
    const sel = window.__hl; let el = null;
    if (sel) el = findEl(sel);
    if (el) {
      const r = el.getBoundingClientRect(), pad = 6;
      const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
      const w = Math.min(innerWidth - 8, r.right + pad) - x, h = Math.min(innerHeight - 8, r.bottom + pad) - y;
      if (w > 10 && h > 10) { Object.assign(ring.style, { display: 'block', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }
      else ring.style.display = 'none';
    } else ring.style.display = 'none';
    requestAnimationFrame(tick);
  };
  tick();
};

async function record(tab) {
  const spec = B[tab]; const idx = ORDER.indexOf(tab) + 1;
  const dir = `fr/${tab}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  const p = await ctx.newPage();
  await p.goto(URL); await p.waitForTimeout(1200);
  await p.evaluate(t => showTab(t), tab); await p.waitForTimeout(2500);
  await p.evaluate(OVERLAY, [spec.name, idx]);
  await p.waitForTimeout(400);

  const frames = []; let stop = false; const t0 = Date.now();
  const cap = (async () => {
    let n = 0;
    while (!stop) { const t = (Date.now() - t0) / 1000; const f = `${dir}/${String(n++).padStart(5, '0')}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 86 }); frames.push([f, t]); }
  })();
  const now = () => (Date.now() - t0) / 1000;
  const until = async s => { while (now() < s) await new Promise(r => setTimeout(r, 30)); };

  const audio = [];
  await until(2.4);
  await p.evaluate(() => { document.querySelector('#tvCard').style.opacity = 0; });
  await until(3.0);
  for (let i = 0; i < spec.beats.length; i++) {
    const bt = spec.beats[i]; const s = now(); const d = DURS[`${tab}_${i}`];
    await p.evaluate(([txt, hl]) => { document.querySelector('#tvSub').textContent = txt; window.__hl = hl; }, [bt.say, bt.hl]);
    audio.push([`nar/${tab}_${i}.mp3`, s + 0.25]);
    if (bt.act) { try { await bt.act(p); } catch (e) { console.log(`  ! ${tab}#${i} act: ${e.message.split('\n')[0]}`); } }
    // 강조 대상이 화면 밖이면 가운데로
    await p.evaluate(() => { const hl = window.__hl; if (!hl) return; const e = window.__find(hl); if (!e) return; const r = e.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight - 160) e.scrollIntoView({ block: r.height > innerHeight * .7 ? 'start' : 'center', behavior: 'smooth' }); });
    await until(s + 0.25 + d + 0.55);
  }
  await p.evaluate(() => { document.querySelector('#tvSub').textContent = ''; window.__hl = null; });
  await until(now() + 1.0);
  stop = true; await cap; const end = now();
  await b.close();

  // 프레임 목록(실제 찍힌 시각 기준 길이)
  let list = '';
  frames.forEach(([f, t], i) => { const nx = i + 1 < frames.length ? frames[i + 1][1] : end; list += `file '${f.replace(/^/, '../')}'\nduration ${(nx - t).toFixed(4)}\n`; });
  list += `file '../${frames[frames.length - 1][0]}'\n`;
  fs.mkdirSync('lists', { recursive: true }); fs.writeFileSync(`lists/${tab}.txt`, list);
  // 내레이션 합치기
  const args = ['-y', '-loglevel', 'error'];
  audio.forEach(([f]) => args.push('-i', f));
  const fl = audio.map(([, s], i) => `[${i}]adelay=${Math.round(s * 1000)}|${Math.round(s * 1000)}[a${i}]`).join(';') + ';' + audio.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${audio.length}:normalize=0,apad=whole_dur=${end.toFixed(2)}[o]`;
  args.push('-filter_complex', fl, '-map', '[o]', '-t', end.toFixed(2), `lists/${tab}.wav`);
  execFileSync('ffmpeg', args);
  fs.mkdirSync('out', { recursive: true });
  const out = `out/탭설명_${spec.file}.mp4`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `lists/${tab}.txt`, '-i', `lists/${tab}.wav`, '-vf', 'fps=30,scale=1920:1080,format=yuv420p', '-c:v', 'libx264', '-crf', '21', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);
  console.log(`${tab}: ${end.toFixed(1)}s, ${frames.length} frames (${(frames.length / end).toFixed(1)} fps) -> ${out}`);
}

(async () => { for (const t of (process.argv.slice(2).length ? process.argv.slice(2) : ORDER)) { try { await record(t); } catch (e) { console.log(`FAIL ${t}: ${e.message.split('\n')[0]}`); } } })();
