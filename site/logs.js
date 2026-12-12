/* 로그 분석 탭: 가상 장비 로그를 모아 보여 주고, 문제 로그를 고르면 "무슨 뜻인지 · 바로 할 일 · 같이 볼 명령"을 보여 준다.
   로그는 전부 가상입니다. 장비 이상(회선 끊김·광값·CRC)은 장비 터미널의 show log 출력과 같은 줄을 쓰고,
   BGP·로그인 실패·설정 변경 줄과 관제 알림은 제가 만든 것입니다.
   메시지 이름 중 Cisco LINK-3-UPDOWN · BGP-5-ADJCHANGE · BGP-3-NOTIFICATION · SFF8472-5-THRESHOLD_VIOLATION · SEC_LOGIN-4-LOGIN_FAILED,
   Juniper SNMP_TRAP_LINK_DOWN · RPD_BGP_NEIGHBOR_STATE_CHANGED · SSHD_LOGIN_FAILED · UI_COMMIT 는 실제 장비에서 쓰는 이름을 따랐습니다.
   광값·CRC 줄 일부(OPTICS-4-RX_LOW, PM-4-ERR, Juniper fpc0 문구, Huawei OPTMOD·IFPDT)는 이 사이트용으로 만든 모양입니다. */
(function initLogs() {
  const root = document.getElementById("tab-logs"); if (!root) return;
  const MON = { Oct: 9 }, DAY0 = "10/22";

  /* ---------- 로그 종류 (판단 규칙) ---------- */
  // sev: crit 긴급(바로 대응) / warn 주의(오늘 안에 확인) / info 참고(기록만)
  // chk: 제조사별로 같이 볼 명령. {p} = 포트, {ip} = 상대 IP 자리
  const RULES = [
    { id: "link", name: "회선 끊김", sev: "crit", re: /LINK-3-UPDOWN.*to down|ifAdminStatus up\(1\), ifOperStatus down|entered the DOWN state/,
      mean: "사람이 내린 게 아닌데 회선이 끊겼습니다 (Admin up + Link down). 그 회선을 쓰는 고객사 트래픽이 끊기거나 짝 장비로 몰립니다.",
      todo: ["어느 회선·고객사인지 설명(description)으로 확인합니다.", "반대쪽 장비 로그에 같은 시각 Down이 있는지 봅니다. 양쪽 다 있으면 케이블·중간 구간, 한쪽만이면 그 장비 포트·모듈 쪽입니다.", "광 수신값을 봅니다. -40 dBm 근처면 빛이 아예 안 들어오는 것입니다.", "짝 장비(이중화)로 트래픽이 넘어갔는지 관제 그래프에서 확인합니다.", "장애를 안 뒤 8분 안에 발생 문자를 보냅니다. 일시에는 이 로그의 시각을 씁니다."],
      chk: { juniper: ["show interfaces descriptions", "show interfaces diagnostics optics {p}", "show log messages | match {p}"], cisco: ["show interfaces description", "show interfaces {p} transceiver", "show logging | include {p}"], huawei: ["display interface description", "display transceiver interface {p} verbose", "display logbuffer | include {p}"] },
      go: [["term", "장비 터미널에서 확인"], ["linkDown", "직접 대응에서 연습"], ["sms", "발생 문자 쓰기"]] },
    { id: "bgp", name: "BGP 끊김", sev: "crit", re: /BGP-5-ADJCHANGE.*Down|BGP-3-NOTIFICATION|RPD_BGP_NEIGHBOR_STATE_CHANGED.*from Established to (Idle|Active|Connect)/,
      mean: "다른 망과 길(경로)을 주고받던 BGP 연결이 끊겼습니다. 그 연결로 받던 경로가 빠져서 트래픽이 다른 길로 돌거나 일부 목적지에 못 갑니다.",
      todo: ["같은 장비에서 바로 앞 시각에 회선 끊김 로그가 있는지 먼저 찾습니다. 있으면 원인은 회선입니다.", "BGP 요약에서 그 상대가 Established가 아닌지, 얼마나 됐는지 봅니다.", "로그 끝의 이유를 읽습니다. hold time expired / HoldTime은 상대가 일정 시간 응답이 없던 것, Interface flap은 회선이 끊긴 것입니다.", "회선이 멀쩡한데 끊겼으면 상대 망(AS 번호) 담당에게 확인을 요청합니다.", "고객 영향이 있으면 발생 문자를 보냅니다."],
      chk: { juniper: ["show bgp summary", "show bgp neighbor {ip}", "show log messages | match BGP"], cisco: ["show bgp summary", "show bgp neighbors {ip}", "show logging | include BGP"], huawei: ["display bgp peer", "display bgp peer {ip} log-info", "display logbuffer | include BGP"] },
      go: [["term", "장비 터미널에서 확인"], ["sms", "발생 문자 쓰기"]] },
    { id: "spike", name: "트래픽 급증", sev: "crit", re: /^NMS .*급증/,
      mean: "들어오는 트래픽(in)이 평소 같은 시간대보다 몇 배로 늘었습니다. 경기·행사 같은 이벤트일 수도 있고 DDoS 공격일 수도 있습니다.",
      todo: ["이벤트 대비 기록에 그 시간 행사(경기 등)가 있는지 봅니다. 있으면 이벤트 트래픽입니다.", "행사가 없으면 DDoS를 의심하고 어느 IP로 몰리는지 확인합니다.", "클린존 가입 고객사면 가입하지 않은 IP로 오는 공격을 절차대로 먼저 차단합니다.", "회선이 꽉 차서 다른 고객사까지 영향이 가면 대상 IP를 블랙홀로 막는 것을 검토합니다 (사람 확인 후).", "발생 문자를 보내고, 조치 시각을 기록합니다."],
      chk: { juniper: ["show interfaces {p} extensive | match rate", "show log messages | last 20"], cisco: ["show interfaces {p} | include rate", "show logging last 100"], huawei: ["display interface {p}", "display logbuffer"] },
      go: [["monitor", "관제 그래프 보기"], ["ddos", "직접 대응에서 연습"], ["event", "이벤트 일정 보기"]] },
    { id: "login", name: "로그인 실패", sev: "warn", re: /SSHD_LOGIN_FAILED|SEC_LOGIN-4-LOGIN_FAILED/,
      mean: "누군가 장비 접속에 실패했습니다. 한두 번이면 오타일 수 있지만, 같은 곳에서 짧은 시간에 여러 번이면 비밀번호를 맞혀 보는 공격일 수 있습니다.",
      todo: ["출발 IP(from host / Source)가 우리 관리망인지 봅니다.", "같은 IP·같은 계정으로 몇 번 반복됐는지 셉니다. 3번 넘게 반복되면 긴급으로 봅니다.", "관리망이 아닌 IP면 보안 담당에게 바로 알리고, 장비 접근 제한(ACL)이 걸려 있는지 확인을 요청합니다.", "지금 장비에 누가 접속해 있는지 확인합니다."],
      chk: { juniper: ["show system users", "show log messages | match SSHD_LOGIN_FAILED"], cisco: ["show users", "show logging | include LOGIN_FAILED"], huawei: ["display users", "display logbuffer | include LOGIN"] },
      go: [["term", "장비 터미널에서 확인"]] },
    { id: "optic", name: "광 수신 약함", sev: "warn", re: /receive power low|Rx power low|RX_POWER_LOW|RX_LOW/,
      mean: "광케이블로 들어오는 빛이 약합니다. 아직 끊기진 않았지만 더 약해지면 끊기거나 데이터가 깨집니다.",
      todo: ["광 수신값(dBm)을 확인합니다. 기준보다 낮으면 반대쪽 장비의 송신값도 같이 봅니다.", "같은 포트에 CRC 오류가 같이 늘고 있는지 봅니다.", "현장 작업자에게 커넥터 청소·재장착, 패치 코드 교체를 요청합니다 (작업 시간 협의).", "SFP(광 모듈)를 바꿔야 하면 장비 반출입·작업 일정을 잡습니다."],
      chk: { juniper: ["show interfaces diagnostics optics {p}", "show interfaces extensive {p} | match CRC"], cisco: ["show interfaces {p} transceiver", "show interface {p} | include CRC"], huawei: ["display transceiver interface {p} verbose", "display interface {p} | include CRC"] },
      go: [["term", "장비 터미널에서 확인"], ["gear", "장비 반출입 신청"]] },
    { id: "crc", name: "CRC 오류 증가", sev: "warn", re: /CRC/,
      mean: "전송 중 깨진 데이터가 늘고 있습니다. 접촉 불량, 더러운 커넥터, 불량 모듈이 흔한 원인입니다.",
      todo: ["몇 분 뒤에 다시 봐서 숫자가 계속 느는지 확인합니다. 멈춰 있으면 예전에 쌓인 값입니다.", "같은 포트 광 수신값을 같이 봅니다.", "계속 늘면 현장에 커넥터 청소·패치 교체를 요청합니다.", "고객이 느리다고 하면(VOC) 이 포트를 먼저 의심합니다."],
      chk: { juniper: ["show interfaces extensive {p} | match CRC", "show interfaces diagnostics optics {p}"], cisco: ["show interface {p} | include CRC", "show interfaces {p} transceiver"], huawei: ["display interface {p} | include CRC", "display transceiver interface {p} verbose"] },
      go: [["term", "장비 터미널에서 확인"]] },
    { id: "usage", name: "사용률 80% 넘음", sev: "warn", re: /^NMS .*사용률/,
      mean: "회선이 거의 꽉 찼습니다. 더 오르면 패킷이 버려져 느려집니다.",
      todo: ["잠깐 튄 것인지, 몇십 분째 높은지 그래프로 봅니다.", "이벤트(경기 등) 때문인지 확인합니다.", "짝 회선으로 나눌 수 있는지, 증설이 필요한지 담당에게 알립니다."],
      chk: { juniper: ["show interfaces {p} extensive | match rate"], cisco: ["show interfaces {p} | include rate"], huawei: ["display interface {p}"] },
      go: [["monitor", "관제 그래프 보기"]] },
    { id: "admin", name: "관리자가 내림", sev: "info", re: /administratively down|ifAdminStatus down\(2\)|shut down by the administrator/,
      mean: "사람이 일부러 포트를 내렸습니다 (Admin down). 장애가 아니라 작업일 가능성이 높습니다.",
      todo: ["오늘 작업 계획에 이 장비·포트가 있는지 확인합니다.", "계획에 없으면 바로 앞 설정 변경 로그에서 누가 했는지 보고 담당에게 확인합니다."],
      chk: { juniper: ["show system commit", "show configuration interfaces {p} | display set"], cisco: ["show logging | include CONFIG_I", "show running-config interface {p}"], huawei: ["display logbuffer | include CMDRECORD", "display current-configuration interface {p}"] },
      go: [["term", "장비 터미널에서 확인"]] },
    { id: "config", name: "설정 변경", sev: "info", re: /UI_COMMIT|SYS-5-CONFIG_I|CMDRECORD/,
      mean: "누군가 장비 설정을 바꿨습니다. 바로 뒤에 장애가 났다면 이 변경을 먼저 의심합니다.",
      todo: ["작업 계획과 맞는지 봅니다.", "변경 직후 회선·BGP 로그가 있는지 확인합니다."],
      chk: { juniper: ["show system commit"], cisco: ["show logging | include CONFIG_I"], huawei: ["display logbuffer | include CMDRECORD"] },
      go: [["term", "장비 터미널에서 확인"]] },
    { id: "up", name: "복구됨", sev: "info", re: /changed state to up|SNMP_TRAP_LINK_UP|entered the UP state|BGP-5-ADJCHANGE.*Up|to Established/,
      mean: "끊겼던 회선이나 BGP가 다시 붙었습니다.",
      todo: ["복구 시각을 기록합니다. 완료 문자의 끝 일시에 씁니다.", "짧은 시간에 끊김·복구가 여러 번이면 (플랩) 아직 끝난 게 아닙니다. 원인을 계속 봅니다."],
      chk: { juniper: ["show log messages | match \"DOWN|UP\""], cisco: ["show logging | include UPDOWN"], huawei: ["display logbuffer | include LINK_STATE"] },
      go: [["sms", "완료 문자 쓰기"]] }
  ];
  const OTHER = { id: "etc", name: "일반 기록", sev: "ok", mean: "평소에도 남는 기록입니다. 대응할 것은 없습니다.", todo: [], chk: {}, go: [] };
  const ruleOf = msg => RULES.find(r => r.re.test(msg)) || OTHER;
  const SEV = { crit: "긴급", warn: "주의", info: "참고", ok: "일반" };

  /* ---------- 로그 모으기 ---------- */
  const pad2 = n => String(n).padStart(2, "0");
  const tsOf = (h, m, s) => Date.UTC(2026, MON.Oct, 22, h, m, s);
  const clock = ms => { const d = new Date(ms); return `${pad2(d.getUTCMonth() + 1)}/${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`; };
  const jt = ms => { const d = new Date(ms); return `Oct ${d.getUTCDate()} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`; };
  const LOGS = [];
  const add = (ms, dev, raw, port, ip) => LOGS.push({ ms, dev, vendor: DEV[dev] ? DEV[dev].vendor : "nms", raw, port: port || "", ip: ip || "" });
  const STYLE = { juniper: "j", cisco: "c", huawei: "h" };

  // 1) 장비 이상: 장비 터미널의 show log 출력과 같은 줄
  const faultDevs = [...new Set(Object.keys(TOPOLOGY.faults).map(k => k.split("|")[0]))];
  faultDevs.forEach(id => {
    const d = DEV[id]; if (!d) return;
    logLines(d, STYLE[d.vendor]).split("\n").slice(0, -1).forEach(line => {   // 마지막 줄은 "방금 로그를 봤다"는 기록이라 뺀다
      const m = line.match(/^Oct 22(?: 2026)? (\d\d):(\d\d):(\d\d):? /); if (!m) return;
      const pm = line.match(/(xe-\d+\/\d+\/\d+|Te\d+\/\d+\/\d+|XGigabitEthernet\d+\/\d+\/\d+|ge-\d+\/\d+\/\d+)/);
      add(tsOf(+m[1], +m[2], +m[3]), id, line, pm ? pm[1] : "");
    });
  });

  // 2) 끊긴 회선에 BGP가 걸려 있으면 BGP 끊김 줄을 덧붙인다 (Juniper는 HoldTime 90초 뒤, Cisco는 Interface flap 바로 뒤)
  LOGS.filter(l => /UPDOWN.*to down|ifAdminStatus up\(1\), ifOperStatus down/.test(l.raw)).forEach(l => {
    const d = DEV[l.dev], f = d.ifs.find(x => x[0] === l.port); if (!f || !f[8]) return;
    const as = asOf(f[1]);
    if (d.vendor === "juniper") add(l.ms + 90000, l.dev, `${jt(l.ms + 90000)} ${l.dev} rpd[2310]: RPD_BGP_NEIGHBOR_STATE_CHANGED: BGP peer ${f[8]} (External AS ${as}) changed state from Established to Idle (event HoldTime) (instance master)`, l.port, f[8]);
    if (d.vendor === "cisco") add(l.ms + 1000, l.dev, `${jt(l.ms + 1000)}: %BGP-5-ADJCHANGE: neighbor ${f[8]} Down Interface flap`, l.port, f[8]);
  });

  // 3) 로그인 실패·설정 변경·평소 기록 (제가 만든 예시. IP는 문서용 예시 대역)
  [[20, 31, 2], [20, 31, 9], [20, 31, 15], [20, 31, 22], [20, 31, 30]].forEach(([h, m, s]) =>
    add(tsOf(h, m, s), "IDC_S_FR1", `${jt(tsOf(h, m, s))}: %SEC_LOGIN-4-LOGIN_FAILED: Login failed [user: admin] [Source: 203.0.113.45] [localport: 22] [Reason: Login Authentication Failed] at 20:${m}:${pad2(s)} KST Thu Oct 22 2026`));
  add(tsOf(20, 44, 51), "IDC_S_FS1", `${jt(tsOf(20, 44, 51))} IDC_S_FS1 sshd[4410]: SSHD_LOGIN_FAILED: Login failed for user 'noc01' from host '10.250.1.21'`);
  add(tsOf(20, 9, 40), "IDC_B_FS1", `${jt(tsOf(20, 9, 40))} IDC_B_FS1 mgd[2201]: UI_COMMIT: User 'noc02' requested 'commit' operation (comment: xe-0/0/14 disable per work plan)`);
  add(tsOf(20, 5, 12), "IDC_S_FS2", `${jt(tsOf(20, 5, 12))} IDC_S_FS2 mgd[2201]: UI_CMDLINE_READ_LINE: User 'noc01', command 'show interfaces descriptions'`);
  add(tsOf(20, 2, 3), "IDC_S_FR1", `${jt(tsOf(20, 2, 3))}: %SYS-6-LOGGINGHOST_STARTSTOP: Logging to host 10.250.0.10 port 514 started - CLI initiated`);

  // 4) 관제 알림: 그래프 경고 중 급증·사용률이 큰 것 몇 개 (관제 탭의 경고와 같은 값)
  const pick = (kind, n) => ALERTS.filter(a => a.kind === kind).sort((x, y) => y.ratio - x.ratio).filter((a, i, arr) => arr.findIndex(b => b.link === a.link) === i).slice(0, n);   // 회선마다 가장 큰 것 하나
  [...pick("in 급증 의심", 2), ...pick("사용률 80%+", 2)].forEach(a => {
    const ms = msOf(a.peak), word = a.kind.startsWith("in") ? "수신(in) 급증 의심" : "사용률 80% 넘음";
    const ln = TOPOLOGY.links.find(x => x.link === a.link), port = ln ? ln.ap : "";
    add(ms, ln ? ln.a : "NMS", `NMS ${ymdhm(ms)} ${a.link} ${word}: ${a.val}`, port);
  });
  LOGS.forEach(l => { l.rule = ruleOf(l.raw); });
  LOGS.sort((a, b) => b.ms - a.ms);

  /* ---------- 원본 한 줄 읽는 법 ---------- */
  const LV = ["0 비상", "1 즉시 조치", "2 심각", "3 오류", "4 경고", "5 알림", "6 정보", "7 디버그"];
  function anatomy(l) {
    let m;
    if ((m = l.raw.match(/%([A-Z0-9_]+)-(\d)-([A-Z0-9_]+):/))) return [["%" + m[1], "기능 이름 (어느 부분에서 난 로그인지)"], [m[2], `심각도 ${LV[+m[2]]} (0에 가까울수록 급함)`], [m[3], "로그 이름 (검색할 때 이 단어로 거릅니다)"]];
    if ((m = l.raw.match(/%%01([A-Z]+)\/(\d)\/([A-Z_]+)/))) return [[m[1], "모듈 이름"], [m[2], `심각도 ${LV[+m[2]]}`], [m[3], "로그 이름"]];
    if ((m = l.raw.match(/ (\w+)\[\d+\]: ([A-Z_]+):/))) return [[m[1], "로그를 남긴 프로그램 (rpd = 경로, mib2d = 포트 상태, sshd = 접속, mgd = 설정)"], [m[2], "로그 이름 (검색할 때 이 단어로 거릅니다)"]];
    if (/^NMS /.test(l.raw)) return [["NMS", "장비 로그가 아니라 관제 시스템이 그래프를 보고 낸 알림"]];
    return [];
  }

  /* ---------- 화면 ---------- */
  const st = { sev: "problem", vendor: "all", q: "", sel: null, kind: null };
  root.innerHTML = `
    <p class="note">가상 장비 로그입니다. 실제 장비에 접속하지 않습니다. 로그 한 줄을 누르면 오른쪽에 무슨 뜻인지, 바로 할 일, 같이 볼 명령이 나옵니다.</p>
    <div class="lg-first" id="lgFirst"></div>
    <div class="toolbar lg-bar">
      <span class="seg" id="lgSev"><button class="btn on" data-v="problem">문제만</button><button class="btn" data-v="crit">긴급</button><button class="btn" data-v="warn">주의</button><button class="btn" data-v="all">전체</button></span>
      <label>제조사 <select id="lgVendor"><option value="all">전체</option><option value="juniper">Juniper</option><option value="cisco">Cisco</option><option value="huawei">Huawei</option><option value="nms">관제 알림</option></select></label>
      <input type="text" id="lgQ" placeholder="장비·포트·단어 검색 (예: BGP, xe-0/0/11)" spellcheck="false">
      <span class="muted" id="lgCount"></span>
    </div>
    <div class="lg-cols">
      <div class="lg-list" id="lgList"></div>
      <aside class="card lg-detail" id="lgDetail"></aside>
    </div>
    <details class="card fold lg-dict">
      <summary><b>바로 확인해야 하는 로그 (사전)</b> <span class="muted">제조사별로 어떤 단어가 보이면 무엇을 해야 하는지</span></summary>
      <div class="lg-scroll"><table><thead><tr><th>급한 정도</th><th>종류</th><th>Juniper에서 보이는 말</th><th>Cisco에서 보이는 말</th><th>Huawei에서 보이는 말</th><th>먼저 할 일</th></tr></thead><tbody>
        ${DICT().map(r => `<tr><td><span class="tag ${r.sev}">${SEV[r.sev]}</span></td><td>${r.name}</td><td><code>${r.j}</code></td><td><code>${r.c}</code></td><td><code>${r.h}</code></td><td>${r.first}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="note">Huawei의 BGP 로그는 MIB 이름(hwBgpPeerBackwardTransition)까지만 확인했고, 실제 줄 모양은 확인하지 못했습니다. 광값·CRC 줄 일부는 이 사이트용으로 만든 모양입니다.</p>
      <h3>장비에서 문제 로그만 거르는 명령</h3>
      <div class="lg-scroll"><table><thead><tr><th>제조사</th><th>명령</th><th>무엇을 거르나</th></tr></thead><tbody>
        <tr><td>Juniper</td><td><code>show log messages | match "DOWN|BGP|LOGIN_FAILED"</code></td><td>회선 끊김·BGP·로그인 실패만</td></tr>
        <tr><td>Juniper</td><td><code>show log messages | last 20</code></td><td>가장 최근 20줄</td></tr>
        <tr><td>Cisco</td><td><code>show logging | include UPDOWN|ADJCHANGE|LOGIN_FAILED</code></td><td>회선 끊김·BGP·로그인 실패만</td></tr>
        <tr><td>Cisco</td><td><code>show logging last 100</code></td><td>가장 최근 100줄</td></tr>
        <tr><td>Huawei</td><td><code>display logbuffer | include DOWN</code></td><td>Down이 들어간 줄만</td></tr>
      </tbody></table></div>
      <p class="note">이 가상 터미널은 <code>show log messages | last 20</code>, <code>show logging last 100</code>, <code>display logbuffer</code> 세 가지만 실제로 답합니다. 위의 거르는 명령은 실제 장비에서 쓰는 모양입니다.</p>
    </details>`;

  function DICT() {
    return [
      { sev: "crit", name: "회선 끊김", j: "SNMP_TRAP_LINK_DOWN … ifAdminStatus up(1), ifOperStatus down(2)", c: "%LINK-3-UPDOWN … changed state to down", h: "IFNET/4/LINK_STATE … DOWN state", first: "고객사 확인 → 반대쪽 로그 → 광값 → 8분 안에 발생 문자" },
      { sev: "crit", name: "BGP 끊김", j: "RPD_BGP_NEIGHBOR_STATE_CHANGED … from Established to Idle", c: "%BGP-5-ADJCHANGE … Down / %BGP-3-NOTIFICATION", h: "hwBgpPeerBackwardTransition", first: "같은 시각 회선 끊김부터 찾기 → BGP 요약 → 상대 망 확인" },
      { sev: "crit", name: "트래픽 급증", j: "(관제 알림)", c: "(관제 알림)", h: "(관제 알림)", first: "이벤트 일정 확인 → 없으면 DDoS 의심 → 대상 IP 확인" },
      { sev: "warn", name: "로그인 실패", j: "SSHD_LOGIN_FAILED", c: "%SEC_LOGIN-4-LOGIN_FAILED", h: "(확인 못 함)", first: "출발 IP가 관리망인지 → 반복 횟수 → 보안 담당 보고" },
      { sev: "warn", name: "광 수신 약함", j: "Optical receive power low", c: "%SFF8472-5-THRESHOLD_VIOLATION … Rx power low", h: "OPTMOD … RX power is too low", first: "광값 확인 → CRC 같이 확인 → 커넥터 청소 요청" },
      { sev: "warn", name: "CRC 오류 증가", j: "input errors / CRC", c: "CRC", h: "CRC_ERR", first: "몇 분 뒤 다시 봐서 느는지 확인" },
      { sev: "warn", name: "사용률 80% 넘음", j: "(관제 알림)", c: "(관제 알림)", h: "(관제 알림)", first: "얼마나 오래 높은지 → 이벤트인지 → 증설 검토 전달" },
      { sev: "info", name: "관리자가 내림", j: "ifAdminStatus down(2)", c: "%LINK-5-CHANGED … administratively down", h: "shut down by the administrator", first: "작업 계획에 있는지 확인" },
      { sev: "info", name: "설정 변경", j: "UI_COMMIT", c: "%SYS-5-CONFIG_I", h: "SHELL/5/CMDRECORD", first: "작업 계획과 맞는지, 직후 장애가 있는지" }
    ];
  }

  const $l = s => root.querySelector(s);
  const visible = () => LOGS.filter(l => {
    const s = l.rule.sev;
    if (st.kind && l.rule.id !== st.kind) return false;
    if (st.sev === "problem" && !(s === "crit" || s === "warn")) return false;
    if ((st.sev === "crit" || st.sev === "warn") && s !== st.sev) return false;
    if (st.vendor !== "all" && l.vendor !== st.vendor) return false;
    if (st.q && !(l.raw + " " + l.dev).toLowerCase().includes(st.q.toLowerCase())) return false;
    return true;
  });

  function renderFirst() {   // 먼저 볼 로그: 긴급 → 주의 순서, 종류별 건수
    const order = RULES.filter(r => r.sev !== "info").map(r => ({ r, n: LOGS.filter(l => l.rule === r).length })).filter(x => x.n);
    $l("#lgFirst").innerHTML = `<b>먼저 볼 로그</b><ol>${order.map((x, i) => `<li><button type="button" class="lg-k${st.kind === x.r.id ? " on" : ""}" data-k="${x.r.id}"><span class="lg-n">${i + 1}</span><span class="tag ${x.r.sev}">${SEV[x.r.sev]}</span>${x.r.name} <b>${x.n}</b>건</button></li>`).join("")}</ol>${st.kind ? `<button type="button" class="btn" id="lgAll">종류 고르기 풀기</button>` : ""}`;
  }

  function renderList() {
    const v = visible();
    $l("#lgCount").textContent = `${v.length}줄 / 전체 ${LOGS.length}줄`;
    if (!v.length) { $l("#lgList").innerHTML = `<p class="note" style="padding:10px">조건에 맞는 로그가 없습니다.</p>`; return; }
    $l("#lgList").innerHTML = v.map(l => { const k = LOGS.indexOf(l); return `<button type="button" class="lg-row ${l.rule.sev}${st.sel === k ? " on" : ""}" data-i="${k}">
      <span class="lg-t">${clock(l.ms)}</span><span class="tag ${l.rule.sev}">${l.rule.name}</span><span class="lg-dev">${esc(l.dev)}</span>
      <code class="lg-raw">${esc(l.raw)}</code></button>`; }).join("");
  }

  function renderDetail() {
    const box = $l("#lgDetail"), l = LOGS[st.sel];
    if (!l) {
      box.innerHTML = `<h3>로그를 고르세요</h3><p class="note">왼쪽에서 한 줄을 누르면 여기에 설명이 나옵니다.</p>
        <p class="lg-howto"><b>보는 순서</b><br>1. 위 "먼저 볼 로그"에서 긴급부터 누릅니다.<br>2. 같은 장비·같은 시각 근처 줄을 같이 봅니다 (원인이 바로 앞 줄에 있는 경우가 많습니다).<br>3. 오른쪽 "바로 할 일"을 순서대로 합니다.</p>`;
      return;
    }
    const r = l.rule, v = l.vendor, port = l.port || "(포트)", ip = l.ip || "(상대 IP)";
    const cmds = (r.chk[v] || []).map(c => c.replace("{p}", port).replace("{ip}", ip));
    const near = LOGS.filter(x => x !== l && x.dev === l.dev && Math.abs(x.ms - l.ms) <= 10 * 60000).sort((a, b) => a.ms - b.ms);
    const parts = anatomy(l);
    box.innerHTML = `
      <div class="lg-dh"><span class="tag ${r.sev}">${SEV[r.sev]}</span><h3>${r.name}</h3></div>
      <p class="lg-meta">${esc(l.dev)}${l.port ? " · " + esc(l.port) : ""} · ${clock(l.ms)}</p>
      <h4>무슨 뜻</h4><p>${r.mean}</p>
      ${parts.length ? `<h4>이 줄 읽는 법</h4><dl class="lg-parts">${parts.map(([a, b]) => `<dt><code>${esc(a)}</code></dt><dd>${b}</dd>`).join("")}</dl>` : ""}
      ${r.todo.length ? `<h4>바로 할 일</h4><ol class="lg-todo">${r.todo.map(t => `<li>${t}</li>`).join("")}</ol>` : ""}
      ${cmds.length ? `<h4>같이 볼 명령 <small class="muted">(${v === "nms" ? "" : v})</small></h4><div class="lg-cmds">${cmds.map(c => `<code>${esc(c)}</code>`).join("")}</div>` : ""}
      ${near.length ? `<h4>같은 장비, 앞뒤 10분 로그</h4><div class="lg-near">${near.map(x => `<button type="button" class="lg-nr ${x.rule.sev}" data-i="${LOGS.indexOf(x)}"><span class="lg-t">${clock(x.ms).slice(6)}</span> ${x.rule.name}</button>`).join("")}</div>` : ""}
      ${r.go.length ? `<div class="lg-go">${r.go.map(([k, t]) => `<button type="button" class="btn" data-go="${k}">${t}</button>`).join("")}</div>` : ""}`;
  }

  function renderAllLogs() { renderFirst(); renderList(); renderDetail(); }

  root.addEventListener("click", e => {
    const k = e.target.closest("[data-k]"); if (k) { st.kind = st.kind === k.dataset.k ? null : k.dataset.k; st.sev = "all"; syncSeg(); st.sel = null; const f = visible()[0]; if (f) st.sel = LOGS.indexOf(f); return renderAllLogs(); }
    if (e.target.closest("#lgAll")) { st.kind = null; return renderAllLogs(); }
    const sb = e.target.closest("#lgSev button"); if (sb) { st.sev = sb.dataset.v; syncSeg(); return renderAllLogs(); }
    const row = e.target.closest("[data-i]"); if (row) { st.sel = +row.dataset.i; renderList(); renderDetail(); return; }
    const g = e.target.closest("[data-go]"); if (g) return go(g.dataset.go);
  });
  const syncSeg = () => root.querySelectorAll("#lgSev button").forEach(b => b.classList.toggle("on", b.dataset.v === st.sev));
  $l("#lgVendor").addEventListener("change", e => { st.vendor = e.target.value; renderAllLogs(); });
  $l("#lgQ").addEventListener("input", e => { st.q = e.target.value.trim(); renderList(); });

  function go(k) {
    const l = LOGS[st.sel];
    if (k === "term" && l && DEV[l.dev]) {
      showTab("term"); if (typeof showTermPane === "function") showTermPane("term"); termConnect(l.dev);
      const first = (l.rule.chk[l.vendor] || [])[0]; if (first) { const inp = document.getElementById("termIn"); inp.value = first.replace("{p}", l.port || "").replace("{ip}", l.ip || ""); inp.focus(); }
      return;
    }
    if (k === "ddos" || k === "linkDown") { showTab("live"); if (window.LIVE) window.LIVE.load(k); return; }
    showTab(k);
  }

  window.LOGS_TAB = { render: renderAllLogs, get logs() { return LOGS; }, rules: RULES };
  renderAllLogs();
})();
