import ApexCharts from "apexcharts";

/* ===== 설정 ===== */
const THRESHOLD = 80;       // 임계치 %
const INTERVAL_MS = 1000;   // 1초 간격
const MAX_POINTS = 60;      // 최근 60초만 유지
const COOL_OFF_MS = 10_000; // 같은 리소스 경고 재발송 쿨다운(10초)

/* ===== 상태 ===== */
const labels = [];
const seriesCPU = [];
const seriesMEM = [];
const seriesDSK = [];

let state = { cpu: 25, mem: 42, disk: 18 };
let mutedUntil = 0; // "무시"시각
const lastAlertAt = { cpu: 0, mem: 0, disk: 0 }; // 각 리소스별 최근 경고 시각(ms)

/* ===== DOM ===== */
const $ = (s) => document.querySelector(s);
const elCPU = $("#cpu-value"),  elCPUtag = $("#cpu-badge"),  elCPUtrend = $("#cpu-trend");
const elMEM = $("#mem-value"),  elMEMtag = $("#mem-badge"),  elMEMtrend = $("#mem-trend");
const elDSK = $("#disk-value"), elDSKtag = $("#disk-badge"), elDSKtrend = $("#disk-trend");

/* ===== 유틸 ===== */
const clamp = (v) => Math.min(100, Math.max(0, v));
function nextReading(p){
  const cpu  = clamp(p.cpu  + (Math.random()-0.5)*12);
  const mem  = clamp(p.mem  + (Math.random()-0.5)* 6);
  const disk = clamp(p.disk + (Math.random()-0.5)*20 * (Math.random()<0.2?1.8:0.6));
  return { cpu, mem, disk };
}
function timeLabel(){
  const d=new Date(), pad=n=>String(n).padStart(2,"0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function pushPoint(t, v){
  labels.push(t);
  seriesCPU.push(+v.cpu.toFixed(1));
  seriesMEM.push(+v.mem.toFixed(1));
  seriesDSK.push(+v.disk.toFixed(1));
  if(labels.length>MAX_POINTS){ labels.shift(); seriesCPU.shift(); seriesMEM.shift(); seriesDSK.shift(); }
}
function setBadge(val, el){
  el.classList.remove("good","warn","bad");
  if (val < 50)      { el.classList.add("good"); el.textContent = "normal"; }
  else if (val < 80) { el.classList.add("warn"); el.textContent = "busy"; }
  else               { el.classList.add("bad");  el.textContent = "hot"; }
}
function setTrend(prev, curr, el){
  const diff=(curr-prev).toFixed(1), arrow=curr>prev?"▲":curr<prev?"▼":"■";
  el.textContent=`${arrow} ${diff}%`;
  el.classList.remove("good","warn","bad");
  el.classList.add(curr>prev?"bad":curr<prev?"good":"");
}

/* ===== 모달 제어 ===== */
const modal = $("#alert-modal");
const msg   = $("#alert-message");
const btnClose = $("#alert-close");
const btnOk    = $("#alert-ok");
const btnMute5 = $("#alert-mute-5");

function openModal(text){
  msg.textContent = text;
  modal.style.display = "flex";
}
function closeModal(){
  modal.style.display = "none";
}
btnClose.onclick = closeModal;
btnOk.onclick = closeModal;
btnMute5.onclick = () => {
  mutedUntil = Date.now() + 5*60*1000; // 5분 무시
  closeModal();
};

function maybeAlert(resourceKey, value){
  const now = Date.now();
  if (now < mutedUntil) return;                       // 전체 mute
  if (now - lastAlertAt[resourceKey] < COOL_OFF_MS) return; // 쿨다운
  if (value >= THRESHOLD){
    lastAlertAt[resourceKey] = now;
    openModal(`"${resourceKey.toUpperCase()}" 사용률이 ${value.toFixed(1)}%로 임계치(${THRESHOLD}%)를 초과했습니다.`);
  }
}

/* ===== 차트 ===== */
const options = {
  chart: { type: "line", height: 420, animations:{enabled:true,easing:"easeinout",speed:400}, toolbar:{show:true} },
  colors: ["#38bdf8", "#22c55e", "#f97316"], // CPU, MEM, DISK
  stroke: { width: 3, curve: "smooth" },
  dataLabels: { enabled: false },
  series: [
    { name: "CPU %", data: seriesCPU },
    { name: "Memory %", data: seriesMEM },
    { name: "Disk %", data: seriesDSK }
  ],
  xaxis: { categories: labels, tickAmount: 6, labels: { style: { colors: "#94a3b8" } } },
  yaxis: { min: 0, max: 100, tickAmount: 5, labels: { formatter: (v)=>`${Math.round(v)}%` } },
  grid: { borderColor: "rgba(255,255,255,.08)" },
  legend: { position: "top", labels: { colors: "#cbd5e1" } },
  title: { text: "CPU / Memory / Disk - 실시간 사용률", align: "center" },
  tooltip: { shared: true, x: { show: true } }
};
const chart = new ApexCharts(document.querySelector("#usageChart"), options);
chart.render();

/* 초기 포인트(빈 화면 방지) */
for(let i=0;i<12;i++){ state = nextReading(state); pushPoint(timeLabel(), state); }
chart.updateOptions({ xaxis:{ categories: labels } });
chart.updateSeries([
  { name:"CPU %", data:seriesCPU },
  { name:"Memory %", data:seriesMEM },
  { name:"Disk %", data:seriesDSK }
]);

/* 카드 갱신 */
function refreshCards(prev, now){
  $("#cpu-value").textContent  = now.cpu.toFixed(1);
  $("#mem-value").textContent  = now.mem.toFixed(1);
  $("#disk-value").textContent = now.disk.toFixed(1);
  setBadge(now.cpu,  $("#cpu-badge")); setBadge(now.mem,  $("#mem-badge")); setBadge(now.disk, $("#disk-badge"));
  setTrend(prev.cpu, now.cpu,  $("#cpu-trend"));
  setTrend(prev.mem, now.mem,  $("#mem-trend"));
  setTrend(prev.disk, now.disk, $("#disk-trend"));
}

/* 주기 업데이트: 1초 */
setInterval(() => {
  const prev = { ...state };
  state = nextReading(state);
  pushPoint(timeLabel(), state);

  chart.updateOptions({ xaxis:{ categories: labels } }, false, false);
  chart.updateSeries([
    { name:"CPU %", data:seriesCPU },
    { name:"Memory %", data:seriesMEM },
    { name:"Disk %", data:seriesDSK }
  ], false);

  refreshCards(prev, state);

  // 임계치 경고(상승 여부 상관없이 현재 값 기준)
  maybeAlert("cpu",  state.cpu);
  maybeAlert("mem",  state.mem);
  maybeAlert("disk", state.disk);
}, INTERVAL_MS);
