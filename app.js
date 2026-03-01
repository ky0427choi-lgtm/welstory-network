/**
 * Welstory Site Intelligence Engine (v8.2 Platinum - GAS Connected)
 */

// [API Connector Configuration]
const AppConnector = {
  api: "https://script.google.com/macros/s/AKfycbyOMV7aNwJPUxahL9I-yS8JWT6g8k7Ax5tNxaIt4tuGCiUjqHzueFLRK05AhZxrZSZc/exec",
  site: "P3 사업장"
};

const STATE = {
  currentRole: sessionStorage.getItem("WR") || 'C',
  currentUser: sessionStorage.getItem("WS") || 'cook_01',
  token: sessionStorage.getItem("WTK") || null,
  site: AppConnector.site,
  currentChannel: "KITCHEN",
  wellnessPoints: 1250,
  feed: [],
  aiInsights: [
    "홀 위생 케어가 최고 수준입니다. 조전 직원의 성실도가 높습니다.",
    "소통 채널에 시설 수리 요청이 접수되었습니다. 확인이 필요합니다."
  ],
  items: []
};

const SITE_NETWORKS = {
  "P3": {
    channels: {
      "KITCHEN": {
        name: "주방 품질", icon: "🍳", theme: "purple",
        tasks: [
          { id: "K1", text: "중심 온도 75℃ 준수 체크", type: "temp", target: [75, 100] },
          { id: "K2", text: "표준 염도 0.8% 정밀 측정", type: "liquid", target: [0.7, 0.9] },
          { id: "K3", text: "음식 맛/양 균일성 확인", type: "env" }
        ]
      },
      "HALL": {
        name: "홀 위생", icon: "🛋️", theme: "emerald",
        tasks: [
          { id: "H1", text: "퇴식구 주변 위생 상태 점검", type: "clean" },
          { id: "H2", text: "홀 소독 가이드 준수 확인", type: "clean" },
          { id: "H3", text: "고객 맞이 서비스 등급 체크", type: "env" }
        ]
      },
      "FACILITY": {
        name: "시설/수리", icon: "🛠️", theme: "amber",
        tasks: [
          { id: "F1", text: "주요 설비 가동 상태 점검", type: "env" },
          { id: "F2", text: "수리 요청 및 보수 현황 확인", type: "env" }
        ]
      },
      "VOICE": {
        name: "소통/청취", icon: "👂", theme: "blue",
        tasks: [
          { id: "V1", text: "고객 건의 사항 VOC 청취", type: "voice" },
          { id: "V2", text: "현장 근무자 애로사항 접수", type: "voice" },
          { id: "V3", text: "식재료 선도 관련 현장 피드백", type: "voice" }
        ]
      }
    }
  }
};

// --- Lifecycle ---
document.addEventListener('DOMContentLoaded', () => {
  initAppSecurity();
  initAppNavigation();
  switchChannel("KITCHEN");
  renderApp();
});

function switchChannel(id) {
  STATE.currentChannel = id;
  const channel = SITE_NETWORKS[STATE.site].channels[id];
  STATE.items = channel.tasks.map(t => ({ ...t, status: 'pending', target: t.target || [0, 100] }));
  renderApp();
}

function renderApp() {
  const root = document.getElementById('app-root');
  const isManager = STATE.currentRole === 'B' || STATE.currentRole === 'A';

  document.getElementById('main-title').innerText = isManager ? 'Site Intelligence' : `${SITE_NETWORKS[STATE.site].channels[STATE.currentChannel].name}`;
  document.getElementById('role-badge').innerHTML = isManager ? '● 사업장 전방위 통찰 시스템' : `● <span style="font-weight:900; color:var(--channel-${STATE.currentChannel.toLowerCase()});">Active Network</span>`;

  if (isManager) renderManagerView(root);
  else renderCookView(root);
}

function renderCookView(container) {
  container.innerHTML = `
    <div class="wellness-card" style="margin-bottom:24px;">
      <div style="position:relative; z-index:1; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div class="badge-label">My Site Wellness</div>
          <div style="font-size:11px; color:#34d399; margin-top:4px; font-weight:700;">당신의 활동이 사업장을 빛냅니다.</div>
        </div>
        <div class="wp-value" id="wp-display">${STATE.wellnessPoints.toLocaleString()} WP</div>
      </div>
    </div>

    <!-- Channel Tab Switcher -->
    <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:10px; margin-bottom:24px;">
      ${Object.keys(SITE_NETWORKS[STATE.site].channels).map(id => `
        <div class="channel-pill ${STATE.currentChannel === id ? 'active' : ''}" onclick="switchChannel('${id}')" style="cursor:pointer; flex-direction:column; padding:12px; height:74px; text-align:center;">
          <span style="font-size:22px;">${SITE_NETWORKS[STATE.site].channels[id].icon}</span>
          <span style="font-size:9px; margin-top:4px; font-weight:800;">${SITE_NETWORKS[STATE.site].channels[id].name.split(' ')[0]}</span>
        </div>
      `).join('')}
    </div>

    <div id="mission-container">
      ${STATE.items.map(item => `
        <div class="mission-item ${item.status === 'done' ? 'done' : ''}" style="border-left-color: var(--channel-${STATE.currentChannel.toLowerCase()});">
          <div style="flex:1;">
            <div style="font-size:18px; font-weight:800; color: ${item.status === 'done' ? 'var(--text-dim)' : 'var(--text-main)'}">${item.text}</div>
            ${item.value ? `<div style="font-size:13px; font-weight:900; color:#34d399; margin-top:10px; background:rgba(52,211,153,0.1); padding:8px; border-radius:8px; display:inline-block;">✓ ${item.value} 케어 등록</div>` : ''}
          </div>
          <div>
            ${item.status === 'pending' ? `
              <button class="btn btn-success" onclick="${['liquid', 'temp', 'voice'].includes(item.type) ? `openNetworkSheet('${item.id}')` : `completeMission('${item.id}')`}" 
                      style="background:var(--channel-${STATE.currentChannel.toLowerCase()}); color:black; font-weight:900; border-radius:12px; border:none; padding:12px 18px;">
                Confirm
              </button>
            ` : '<span style="font-size:26px;">⭐</span>'}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderManagerView(container) {
  container.innerHTML = `
    <div class="card" style="background: linear-gradient(135deg, rgba(59,130,246,0.1), transparent); border: 1.2px solid rgba(59,130,246,0.3);">
      <div style="font-size:13px; font-weight:900; color:#60a5fa; display:flex; align-items:center; gap:8px;">🤖 실시간 AI 운영 인사이트</div>
      <div style="margin-top:15px; display:grid; gap:10px;">
        ${STATE.aiInsights.map(insight => `<div style="font-size:13px; opacity:0.8; border-left:3px solid #60a5fa; padding-left:12px;">${insight}</div>`).join('')}
      </div>
    </div>

    <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:10px; margin-bottom:20px;">
      ${Object.keys(SITE_NETWORKS[STATE.site].channels).map(id => `
        <div class="card" style="padding:15px; border-bottom:4px solid var(--channel-${id.toLowerCase()}); text-align:center;">
          <div style="font-size:10px; opacity:0.6; margin-bottom:5px;">${SITE_NETWORKS[STATE.site].channels[id].name}</div>
          <div style="font-size:22px; font-weight:900; color:var(--channel-${id.toLowerCase()});">96%</div>
        </div>
      `).join('')}
    </div>

    <div class="card" style="padding:0; overflow:hidden;">
        <div style="padding:20px; font-weight:900; background:rgba(255,255,255,0.02); display:flex; justify-content:space-between; align-items:center;">
            <span>현장 전방위 라이브 피드 (Network)</span>
            <span style="font-size:10px; color:var(--channel-hall);">● LIVE</span>
        </div>
        <div style="max-height: 450px; overflow-y:auto; padding:0 20px 20px;">
            ${STATE.feed.slice().reverse().map(f => `
                <div class="feed-item" style="border-left: 3px solid var(--channel-${f.channel.toLowerCase()}); margin-top:15px; background:rgba(255,255,255,0.02); border-radius:12px; padding:15px;">
                    <div style="display:flex; justify-content:space-between; font-size:10px; opacity:0.6; margin-bottom:6px;">
                        <span style="font-weight:900; color:var(--channel-${f.channel.toLowerCase()});">${f.channel}</span>
                        <span>${f.time}</span>
                    </div>
                    <div style="font-size:14px; font-weight:700;">${f.msg}</div>
                </div>
            `).join('')}
        </div>
    </div>
  `;
}

// --- Dynamic Sheet Logic ---
window.openNetworkSheet = (id) => {
  const item = STATE.items.find(i => i.id === id);
  const sheet = document.getElementById('issue-sheet');
  const grid = document.getElementById('tag-grid');
  document.getElementById('target-item-text').innerText = `📊 ${item.text} 케어`;

  let options = [];
  if (item.type === 'liquid') options = [0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3].map(v => ({ val: v, label: v + '%' }));
  else if (item.type === 'temp') options = [55, 60, 65, 70, 75, 80, 85, 90].map(v => ({ val: v, label: v + '℃' }));
  else if (item.type === 'voice') options = ["식재료 건의", "시설 보수 필요", "기물 파손 신고", "고객 칭찬 접수"].map(v => ({ val: v, label: v }));

  grid.innerHTML = `
    <div style="grid-column: span 2; background: rgba(255,255,255,0.05); padding:18px; border-radius:12px; text-align:center; margin-bottom:10px;">
        <div style="font-size:11px; opacity:0.6; margin-bottom:5px;">${item.type === 'voice' ? '내용 선택' : '정밀 측정'}</div>
        <div style="font-size:28px; font-weight:900; color:var(--channel-${STATE.currentChannel.toLowerCase()});">${options[0].label}</div>
    </div>
    ${options.map(opt => `<button class="tag-btn" onclick="saveNetworkMetric('${id}', '${opt.val}')" style="height:60px; font-size:16px;">${opt.label}</button>`).join('')}
  `;
  sheet.classList.add('show');
};

window.saveNetworkMetric = (id, val) => {
  const item = STATE.items.find(i => i.id === id);
  item.value = isNaN(val) ? val : parseFloat(val) + (item.type === 'liquid' ? '%' : '℃');
  completeMission(id);
  closeAppSheet();
  showAppToast(`✅ ${item.text} 리포트가 성공적으로 전송되었습니다.`);
};

// --- Core Logic ---
window.completeMission = async (id) => {
  const item = STATE.items.find(i => i.id === id);
  if (!item || item.status === 'done') return;
  item.status = 'done';
  STATE.wellnessPoints += 150;

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const msg = item.value ? `[${item.text}] ${item.value} 로 등록됨` : `[${item.text}] 처리 완료`;

  STATE.feed.push({ time: timeStr, msg: msg, channel: STATE.currentChannel });

  // [GAS Sync] 실시간 구글 시트 전송
  syncToCloud({
    siteName: STATE.site,
    region: "평택",
    tk: STATE.token,
    [item.type]: 1, // 필드 매핑은 code.gs의 num(p.field) 형식을 따름 (실제 식수는 아니지만 활동 로그로 기록 가능)
    식사특이사항: msg,
    기타특이사항: `WP: ${STATE.wellnessPoints}`
  });

  if (STATE.items.every(i => i.status === 'done')) {
    STATE.wellnessPoints += 500;
    showPerfectToast();
  }
  renderApp();
};

async function syncToCloud(payload) {
  if (!AppConnector.api) return;
  try {
    const res = await fetch(AppConnector.api, {
      method: 'POST',
      mode: 'no-cors',
      body: JSON.stringify(payload)
    });
    console.log("Cloud synced successfully (no-cors)");
  } catch (e) {
    console.error("Cloud sync failed", e);
  }
}

function showPerfectToast() {
  const t = document.createElement('div');
  t.className = 'mission-toast show';
  t.innerHTML = `🏆<br>PRIDE & QUALITY<br>PERFECT!`;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 600); }, 3000);
}

function showAppToast(msg) {
  const toast = document.createElement('div');
  toast.style.cssText = `position:fixed; bottom:120px; left:50%; transform:translateX(-50%); background:#34d399; color:black; padding:18px 24px; border-radius:18px; font-weight:900; z-index:9999; box-shadow:0 15px 50px rgba(0,0,0,0.6); font-size:15px; width:85%; text-align:center; transition: all 0.4s ease;`;
  toast.innerText = msg;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 400); }, 3000);
}

window.closeAppSheet = () => document.getElementById('issue-sheet').classList.remove('show');

function initAppSecurity() {
  document.body.style.setProperty('--watermark-text', `"TRUST & PRIDE | ${STATE.site} NETWORK"`);
  document.addEventListener('contextmenu', e => e.preventDefault());
}

function initAppNavigation() {
  document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  }));
}
