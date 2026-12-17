/* 배포용 빌드: site/ 를 dist/ 로 복사하면서 코드를 압축한다.
   - JS: 주석·줄바꿈을 지우고 함수 안 변수 이름을 짧게 바꾼다 (파일끼리 함께 쓰는 맨 바깥 이름은 그대로 둔다. 바꾸면 화면이 동작하지 않는다)
   - CSS: 주석·줄바꿈을 지운다
   - HTML: 주석을 지운다
   원본(site/)은 그대로 두고, 배포본(dist/)만 압축된다. 이미 압축된 vendor/ 와 그림 파일은 그대로 복사한다. */
const fs = require("fs"), path = require("path"), { minify } = require("terser");
const SRC = path.join(__dirname, "site"), OUT = path.join(__dirname, "dist");

function cssMin(s) {
  return s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{}:;,>])\s*/g, "$1").replace(/;}/g, "}").trim();
}
function htmlMin(s) {
  return s.replace(/<!--[\s\S]*?-->/g, "").replace(/\n\s*\n+/g, "\n").replace(/^\s+/gm, "");
}

async function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const src = path.join(dir, name), rel = path.relative(SRC, src), dst = path.join(OUT, rel);
    if (fs.statSync(src).isDirectory()) { fs.mkdirSync(dst, { recursive: true }); await walk(src); continue; }
    const ext = path.extname(name), raw = () => fs.readFileSync(src, "utf8");
    if (ext === ".js" && !rel.startsWith("vendor")) {
      const r = await minify(raw(), { compress: { passes: 2 }, mangle: true, toplevel: false, format: { comments: false } });
      fs.writeFileSync(dst, r.code);
    } else if (ext === ".css") fs.writeFileSync(dst, cssMin(raw()));
    else if (ext === ".html") fs.writeFileSync(dst, htmlMin(raw()));
    else fs.copyFileSync(src, dst);
  }
}

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  await walk(SRC);
  const size = d => fs.readdirSync(d).reduce((n, f) => { const p = path.join(d, f); return n + (fs.statSync(p).isDirectory() ? size(p) : fs.statSync(p).size); }, 0);
  console.log(`site ${(size(SRC) / 1024).toFixed(0)}KB -> dist ${(size(OUT) / 1024).toFixed(0)}KB`);
})().catch(e => { console.error(e); process.exit(1); });
