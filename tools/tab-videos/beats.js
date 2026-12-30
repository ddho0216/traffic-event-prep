// 탭별 설명 영상 대본 + 화면 동작. 문장은 제가 쓴 것.
const T = s => `#tab-${s}`;
const clickText = (p, scope, txt) => p.locator(`${scope} button:has-text("${txt}")`).first().click();
const typeSlow = async (p, sel, txt) => { await p.click(sel); await p.fill(sel, ""); await p.type(sel, txt, { delay: 55 }); };

module.exports = {
  monitor: { name: "관제", file: "01_관제", beats: [
    { say: "관제 탭입니다. 데이터센터 백본 회선 열다섯 개의 트래픽을 한 화면에서 봅니다. 데이터는 모두 가상입니다.", hl: "#grid" },
    { say: "카드 하나가 회선 하나입니다. 노란 선은 나가는 트래픽, 초록 선은 들어오는 트래픽이고, 빨간 점선이 사용률 80퍼센트 경고선입니다.", hl: "#p-IDC_B_FS1_UP1" },
    { say: "위쪽 센터 버튼으로 보고 싶은 센터만 골라 볼 수 있습니다. 지금은 분당 센터만 남겼습니다.", hl: "#centerBar", act: async p => { await p.waitForTimeout(1200); await p.locator('#centerBar button').nth(2).click(); } },
    { say: "기준 시각을 바꾸면 그 시각까지의 그래프로 돌아갑니다. 이전, 다음 버튼으로 시간을 옮기고, 현재로 버튼으로 돌아옵니다.", hl: "#endTime", act: async p => { await p.locator('#centerBar button').nth(0).click(); await p.waitForTimeout(1500); await p.click('#prev'); await p.waitForTimeout(1500); await p.click('#prev'); } },
    { say: "오른쪽 위 종 모양을 누르면 지금 떠 있는 알림과 할 일이 모여 있습니다. 급증이나 사용률 초과 알림을 여기서 먼저 확인합니다.", hl: "#notif", act: async p => { await p.click('#goNow'); await p.waitForTimeout(800); await p.click('#bell'); } },
    { say: "회선별 CSV나 전체 CSV를 내려받아 보고 자료로 쓸 수 있습니다. 관제 탭은 근무 중 가장 오래 띄워 두는 기본 화면입니다.", hl: "#csvAll", act: async p => { await p.click('#notifClose').catch(() => {}); } },
  ]},
  room: { name: "서버실", file: "02_서버실", beats: [
    { say: "서버실 탭입니다. 서버실 순회 점검을 화면으로 옮겼습니다. 랙 입구 온도와 장비 불빛을 봅니다. 랙과 장비, 온도는 가상 데이터입니다.", hl: "#racks" },
    { say: "랙 카드마다 온도와 장비 LED가 보입니다. 왼쪽부터 전원, 상태, 팬이고, 초록은 정상, 주황은 주의, 빨강 깜박임은 장애입니다.", hl: "#racks .rack" },
    { say: "빠른 이동에서 냉각 이상을 누르면, 냉방이 약해진 랙의 온도가 오르는 장면으로 바로 갑니다.", hl: `${T("room")} button:has-text("냉각 이상")`, act: async p => { await p.waitForTimeout(1800); await clickText(p, T("room"), "냉각 이상"); await p.waitForTimeout(1500); await p.evaluate(() => { window.__hl = '.rack[data-rack="IDC_B_R08"]'; document.querySelector('.rack[data-rack="IDC_B_R08"]').scrollIntoView({ block: 'center', behavior: 'smooth' }); }); } },
    { say: "재생을 누르면 한 시간씩 시간이 흐르면서 온도 변화를 볼 수 있습니다. 기준 온도는 설정에서 바꿀 수 있습니다.", hl: "#srPlay", act: async p => { await p.click('#srPlay'); await p.waitForTimeout(4000); await p.click('#srPlay'); } },
    { say: "30도를 넘은 기록은 온도 경고 이력에 쌓입니다. 행을 누르면 그 시각으로 이동하고, 온도 기록은 CSV로 받을 수 있습니다.", hl: "#srAlerts", act: async p => { await p.evaluate(() => document.querySelector('#srAlerts').scrollIntoView({ block: 'center', behavior: 'smooth' })); } },
    { say: "육안점검 기록에는 랙을 고르고, 불빛을 보고 판정한 결과를 남깁니다. 남긴 기록은 표로 쌓이고 CSV로 내보낼 수 있습니다.", hl: "#inRack" },
  ]},
  room3d: { name: "서버실 3D", file: "03_서버실3D", beats: [
    { say: "서버실 3D 탭입니다. 같은 서버실을 입체로 보여 줍니다. 마우스로 돌리고, 휠로 확대합니다. 모두 가상 데이터입니다.", hl: "#glCanvas" },
    { say: "왼쪽 목록에서 랙을 누르면 카메라가 그 랙으로 날아가 확대합니다.", hl: "#glList", act: async p => { await p.waitForTimeout(1500); await p.locator('#glList .gli').nth(6).click(); } },
    { say: "오른쪽에는 고른 랙의 장비와 온도 정보가 나옵니다. 색은 상태를 뜻하고, 물음표 버튼에 색 설명이 있습니다.", hl: "#glDetail" },
    { say: "전원·냉방 설비 버튼을 누르면 UPS와 항온항습기 같은 보조 설비 쪽을 보여 줍니다.", hl: "#glPower", act: async p => { await p.waitForTimeout(1000); await p.click('#glPower'); } },
    { say: "초기 시점 버튼으로 처음 각도로 돌아옵니다. 터치 화면에서는 아래 조작판으로 회전과 이동을 바꿀 수 있습니다.", hl: "#glHome", act: async p => { await p.waitForTimeout(1000); await p.click('#glHome'); } },
  ]},
  term: { name: "장비 터미널", file: "04_장비터미널", beats: [
    { say: "장비 터미널 탭입니다. 가상 장비에 명령어를 직접 쳐 보는 연습장입니다. 실제 장비에는 접속하지 않고, 출력은 지어낸 값입니다.", hl: "#termOut" },
    { say: "제조사와 장비를 고르면 프롬프트가 바뀝니다. 주니퍼, 시스코, 화웨이 명령어가 각각 다르게 답합니다.", hl: "#devSel" },
    { say: "오른쪽 자주 쓰던 명령을 누르면 입력창에 채워집니다. 엔터를 치면 회선 상태가 나옵니다.", hl: "#qcmd", act: async p => { await p.waitForTimeout(1200); await p.locator('#qcmd button').first().click(); await p.waitForTimeout(900); await p.focus('#termIn'); await p.keyboard.press('Enter'); } },
    { say: "광값과 CRC, 로그, BGP 이웃 상태도 같은 방식으로 확인합니다. 장애 순서대로 회선, 광값, 로그, IP, 설정 순으로 묶어 두었습니다.", hl: "#termIn", act: async p => { await typeSlow(p, '#termIn', 'show bgp summary'); await p.keyboard.press('Enter'); } },
    { say: "장애 매뉴얼에는 장애가 났을 때 확인 순서가 정리되어 있습니다. 발생 문자는 장애를 안 뒤 8분 안에 보내야 한다는 점도 적어 두었습니다.", hl: "#runbook", act: async p => { await p.click('#runbookBtn'); } },
    { say: "설계도에서는 장비 120대와 랙, 고객사 연결을 구성도로 볼 수 있습니다.", hl: "#designBox", act: async p => { await clickText(p, "#termNav", "설계도"); } },
  ]},
  logs: { name: "로그 분석", file: "05_로그분석", beats: [
    { say: "로그 분석 탭입니다. 가상 장비 로그를 모아 놓고, 문제가 되는 줄만 골라 보여 줍니다.", hl: "#lgList" },
    { say: "먼저 볼 로그에는 급한 순서가 정리되어 있습니다. 회선 끊김, BGP 끊김, 트래픽 급증 같은 긴급 로그가 위에 옵니다.", hl: "#lgFirst" },
    { say: "BGP 끊김을 누르면 해당 로그만 남습니다. 한 줄을 고르면 오른쪽에 무슨 뜻인지 설명이 나옵니다.", hl: "#lgDetail", act: async p => { await p.click('.lg-k[data-k="bgp"]'); await p.waitForTimeout(1200); await p.locator('#lgList .lg-row').first().click(); } },
    { say: "이 줄 읽는 법에서는 로그의 각 부분이 무엇인지 풀어 주고, 바로 할 일과 제조사별 확인 명령을 보여 줍니다.", hl: "#lgDetail", act: async p => { await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('#lgDetail').scrollTop = 260); } },
    { say: "같은 장비에서 앞뒤 10분 동안 나온 로그도 같이 보여 줘서, 원인이 바로 앞 줄에 있는지 확인할 수 있습니다.", hl: ".lg-nr", act: async p => { await p.evaluate(() => { const e = document.querySelector('.lg-nr'); if (e) e.scrollIntoView({ block: 'center' }); }); } },
    { say: "검색창에 로그인 실패 같은 단어를 넣으면 바로 걸러집니다. 장비 터미널에서 확인 버튼을 누르면 그 장비 터미널로 넘어가 명령이 미리 채워집니다.", hl: "#lgQ", act: async p => { await p.evaluate(() => scrollTo(0, 0)); await p.click('#lgAll').catch(() => {}); await typeSlow(p, '#lgQ', 'LOGIN_FAILED'); } },
  ]},
  live: { name: "직접 대응", file: "06_직접대응", beats: [
    { say: "직접 대응 탭입니다. 장애 상황을 시간 순서대로 재생하면서, 근무자가 직접 대응해 보는 시험판입니다. 시나리오는 가상입니다.", hl: "#lvScen" },
    { say: "시나리오는 디도스 공격, 회선 다운, 트래픽 급증, 이중화 네 가지입니다. 시작을 누르면 가상 시계가 흐르기 시작합니다.", hl: "#lvPlay", act: async p => { await p.selectOption('#lvSpeed', '1'); await p.waitForTimeout(800); await p.click('#lvPlay'); } },
    { say: "트래픽이 기준을 넘으면 알림이 뜹니다. 점선은 어제 같은 시각이라서 평소와 얼마나 다른지 바로 비교됩니다.", hl: "#lvChart", act: async p => { await p.waitForFunction(() => /알림|급증/.test(document.querySelector('#lvAlert').textContent) && !/알림 없음/.test(document.querySelector('#lvAlert').textContent), null, { timeout: 30000 }).catch(() => {}); } },
    { say: "오른쪽 지금 해야 할 일에 일곱 단계가 나옵니다. 일정 확인, 공격량 파악, 발생 문자, 차단 판단, 차단 실행, 정상화 확인, 해제 알림 순입니다.", hl: "#lvTodo" },
    { say: "터미널에서는 가상 시각에 맞는 값이 나옵니다. 아래 버튼을 눌러 인터페이스 트래픽을 조회하고 공격량을 확인합니다.", hl: "#lvTermOut", act: async p => { await p.locator('#lvQ button[data-c]').first().click(); await p.waitForTimeout(2500); await p.locator('#lvQ button[data-c]').nth(1).click().catch(() => {}); } },
    { say: "문자 초안은 발생, 경과, 완료 단계에 맞춰 자동으로 채워집니다. 고쳐서 보내면 대응 기록에 시각과 함께 남습니다.", hl: "#lvDraft", act: async p => { await p.click('#lvPlay').catch(() => {}); } },
  ]},
  soar: { name: "자동 대응", file: "07_자동대응", beats: [
    { say: "자동 대응 탭입니다. 직접 대응과 같은 상황을, 정해 둔 규칙으로 자동 처리합니다. 인공지능을 부르지 않는 규칙 기반입니다.", hl: "#avHow" },
    { say: "조사와 초안 작성은 자동으로 하고, 되돌리기 어렵거나 밖으로 나가는 일은 근무자가 확인한 뒤에만 실행합니다.", hl: "#avHow" },
    { say: "시작을 누르면 알림이 뜬 뒤부터 규칙표 순서대로 진행됩니다. 진행 상황과 근거가 오른쪽에 쌓입니다.", hl: "#avTodo", act: async p => { await p.selectOption('#avSpeed', '1'); await p.waitForTimeout(600); await p.click('#avPlay'); } },
    { say: "문자 발송 단계가 되면 멈추고 확인 요청을 띄웁니다. 확인자 이름을 적고, 실행, 고쳐서 실행, 직접 대응으로 넘기기, 실행 안 함 중에서 고릅니다.", hl: "#avGate", act: async p => { await p.waitForFunction(() => document.querySelector('#avGate .gt-hd'), null, { timeout: 40000 }).catch(() => {}); await p.click('#avPlay'); await p.evaluate(() => document.querySelector('#avGate').scrollIntoView({ block: 'center' })); } },
    { say: "확인하고 실행을 누르면 그때 문자가 나갑니다. 누가 언제 확인했는지는 자동 대응 기록에 남습니다.", hl: "#avLog", act: async p => { const w = p.locator('#avGateWho'); if (await w.count()) { if (!(await w.inputValue())) await w.fill('관제 근무자'); await p.locator('#avGate [data-g="ok"]').click(); } await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('#avLog').scrollIntoView({ block: 'center' })); } },
    { say: "안전장치 표에는 자동으로 하지 않고 사람에게 넘기는 경우가 정리되어 있습니다. 확인 기한을 넘기면 실행하지 않고 조장에게 다시 알립니다.", hl: "#avHow", act: async p => { await p.evaluate(() => document.querySelector('#avHow').scrollIntoView({ block: 'start' })); } },
  ]},
  event: { name: "이벤트 대비 기록", file: "08_이벤트대비", beats: [
    { say: "이벤트 대비 기록 탭입니다. 아시안게임 일정에 맞춘 가상 트래픽 이벤트를 어떻게 대비했는지 기록합니다.", hl: "#evList" },
    { say: "이벤트마다 예상 배율, 실제 최대 사용률, 사후 판정이 한 줄로 보입니다. 행을 누르면 아래 기록이 그 이벤트로 바뀝니다.", hl: "#evList", act: async p => { await p.waitForTimeout(1500); await p.locator('#evList tr.click').nth(3).click(); } },
    { say: "1단계 사전 계획에서는 경기가 없는 날의 최대값에 배율을 곱해 예상 최대를 구합니다. 이벤트 전날까지의 데이터만 씁니다.", hl: "#evPlan", act: async p => { await p.evaluate(() => document.querySelector('#evS1').scrollIntoView({ block: 'start' })); } },
    { say: "2단계 분산 제안에서는 예상 사용률이 70퍼센트를 넘는 회선의 트래픽을 어디로 얼마나 옮길지 정합니다.", hl: "#evMove", act: async p => { await p.evaluate(() => document.querySelector('#evS2').scrollIntoView({ block: 'start' })); } },
    { say: "3단계는 고객사별 통보문 초안입니다. 버튼으로 고객사를 바꾸고 복사해서 보냅니다.", hl: "#evNotice", act: async p => { await p.evaluate(() => document.querySelector('#evS3').scrollIntoView({ block: 'start' })); await p.waitForTimeout(1500); await p.locator('#evNoticeTabs button').nth(2).click().catch(() => {}); } },
    { say: "5단계 사후 정리에서는 예상과 실제를 비교하고, 다음 이벤트 배율을 제안합니다. 마지막으로 최대 트래픽 보고 문자를 만듭니다.", hl: "#evPost", act: async p => { await p.evaluate(() => document.querySelector('#evS5').scrollIntoView({ block: 'start' })); } },
  ]},
  sms: { name: "문자 전파", file: "09_문자전파", beats: [
    { say: "문자 전파 탭입니다. 장애 전파 문자와 트래픽 보고 문자를 쓰는 곳입니다.", hl: "#smKind" },
    { say: "장애 전파는 발생, 경과, 완료 세 단계로 나뉩니다. 완료 전에는 항상 경과로 보내고, 정말 끝났을 때만 완료를 씁니다.", hl: "#smStage", act: async p => { await p.waitForTimeout(1500); await clickText(p, "#smStage", "경과"); } },
    { say: "센터, 제목, 대상, 원인 같은 항목을 고치면 초안이 바로 바뀝니다. 글자 수와 바이트 수도 같이 계산합니다.", hl: "#smDraft", act: async p => { await typeSlow(p, '#smCause', '국제망 DDoS 공격 (차단 중)'); } },
    { say: "오른쪽 휴대폰 화면에서 받는 사람이 보게 될 모습을 미리 봅니다. 길이가 길면 장문 문자로 간다고 알려 줍니다.", hl: "#iphBody" },
    { say: "전송을 누르면 한 번 더 내용이 맞는지 묻습니다. 빠진 항목이 있으면 여기서 걸러 줍니다.", hl: "#smConfirm", act: async p => { await p.click('#smSend'); } },
    { say: "주요 고객 일일 보고와 이벤트 최대 트래픽 보고는 숫자를 데이터에서 자동 계산해 채웁니다.", hl: "#smKind", act: async p => { await p.click('#smcBack').catch(() => {}); await p.waitForTimeout(600); await clickText(p, "#smKind", "주요고객"); } },
  ]},
  visit: { name: "방문 신청", file: "10_방문신청", beats: [
    { say: "방문 신청 탭입니다. 방문 신청 메일을 받아 방문 등록을 하고 회신하는 일을 옮겼습니다. 이름과 메일은 모두 가상입니다.", hl: "#vMail" },
    { say: "예시 메일 불러오기를 누르면 받은 메일이 들어옵니다.", hl: "#vMail", act: async p => { await p.waitForTimeout(1200); await p.click('#vSample'); } },
    { say: "메일에서 항목 채우기를 누르면 방문자, 소속, 일시, 장소, 주차와 서버실 키 여부까지 오른쪽 칸에 자동으로 채워집니다.", hl: "#vName", act: async p => { await p.click('#vParse'); } },
    { say: "채워진 내용을 눈으로 확인하고 방문 등록을 누르면 아래 등록 현황 표에 쌓입니다.", hl: "#vTbl", act: async p => { await p.waitForTimeout(1500); await p.click('#vReg'); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#vTbl').scrollIntoView({ block: 'center' })); } },
    { say: "등록이 끝나면 회신 메일 초안이 만들어집니다. 복사해서 신청자에게 보내면 됩니다. 입력한 내용은 이 브라우저에만 저장됩니다.", hl: "#vReply", act: async p => { await p.evaluate(() => document.querySelector('#vReply').scrollIntoView({ block: 'center' })); } },
  ]},
  gear: { name: "장비 반출입", file: "11_장비반출입", beats: [
    { say: "장비 반출입 탭입니다. 장비를 들여오거나 내보낼 때 남기는 기록입니다. 예시 기록은 모두 가상입니다.", hl: `${T("gear")} .card` },
    { say: "반입인지 반출인지 고르고, 장비 이름, 모델명, 수량, 반출입 회사, 담당자를 적습니다.", hl: "#gName", act: async p => { await typeSlow(p, '#gName', 'IDC_B_FS9 예비 SFP+ 10G'); await typeSlow(p, '#gModel', 'SFP+ LR (가상 표기)'); await p.fill('#gQty', '2'); await typeSlow(p, '#gCompany', '가상네트웍스'); await p.fill('#gWho', '(업체 담당자)'); await p.fill('#gMine', '(관제 담당자)'); } },
    { say: "사유를 고르고 기록 저장을 누르면 아래 반출입 기록 표 맨 위에 추가됩니다.", hl: "#gTbl", act: async p => { await p.click('#gSave'); await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('#gTbl').scrollIntoView({ block: 'center' })); } },
    { say: "위쪽 요약에서 반입, 반출 대수를 바로 보고, 전체, 반입, 반출 버튼으로 걸러 볼 수 있습니다. 기록은 CSV로 내려받습니다.", hl: "#gFilter", act: async p => { await p.waitForTimeout(1200); await clickText(p, "#gFilter", "반출"); } },
  ]},
  monthly: { name: "월간 자료", file: "12_월간자료", beats: [
    { say: "월간 자료 탭입니다. 정기적으로 자료를 받는 고객사에 5분 단위 회선별 트래픽을 보내는 일입니다. 고객사와 회선은 가상입니다.", hl: "#mCust" },
    { say: "고객사와 대상 월을 고르면 기간과 회선이 자동으로 정해집니다. 필요하면 회선 체크를 바꿉니다.", hl: "#mLinks" },
    { say: "이번 달 발송 현황에는 월초, 월말, 매주 발송할 고객사와 완료 여부가 정리되어 있습니다.", hl: "#sendPlan", act: async p => { await p.locator('#sendPlan summary').first().click().catch(() => {}); } },
    { say: "요약 표에는 회선별 최대, 최소, 평균, 95퍼센트 값과 사용률, 총 전송량이 계산되어 나옵니다. 회선별 5분 CSV는 zip으로 한 번에 받습니다.", hl: "#mSum", act: async p => { await p.evaluate(() => document.querySelector('#mSum').scrollIntoView({ block: 'center' })); } },
    { say: "메일 본문 초안도 같이 만들어 주니, 파일을 붙이고 본문을 복사해서 보내면 됩니다.", hl: "#mMail", act: async p => { await p.evaluate(() => document.querySelector('#mMail').scrollIntoView({ block: 'center' })); } },
  ]},
};
