const B = require('./beats.js'); const { execFileSync } = require('child_process'); const fs = require('fs');
fs.mkdirSync('nar', { recursive: true });
const durs = {};
for (const [k, v] of Object.entries(B)) v.beats.forEach((b, i) => {
  const f = `nar/${k}_${i}.mp3`;
  if (!fs.existsSync(f)) execFileSync('edge-tts', ['--proxy', process.env.HTTPS_PROXY, '--voice', 'ko-KR-InJoonNeural', '--rate', '+5%', '--text', b.say, '--write-media', f], { env: { ...process.env, SSL_CERT_FILE: '/root/.ccr/ca-bundle.crt' } });
  durs[`${k}_${i}`] = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
});
fs.writeFileSync('durs.json', JSON.stringify(durs, null, 1));
const tot = {}; for (const k in durs) { const t = k.replace(/_\d+$/, ''); tot[t] = (tot[t] || 0) + durs[k]; }
console.log(Object.entries(tot).map(([k, v]) => k + ' ' + v.toFixed(1)).join('\n'));
