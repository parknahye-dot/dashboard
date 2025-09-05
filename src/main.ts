// src/main.ts
import ApexCharts from "apexcharts";

console.log("[main] init"); // 디버그 표시

const el = document.querySelector("#chart") as HTMLElement | null;
if (!el) {
  console.error("[main] #chart 요소를 찾을 수 없습니다.");
} else {
  const options: ApexCharts.ApexOptions = {
    chart: { type: "bar", height: 420, toolbar: { show: true } },
    title: { text: "월별 매출 추이 BarChart", align: "center" },
    series: [
      { name: "매출", data: [120, 180, 150, 90, 230, 260, 310, 280, 200, 340, 410, 460] }
    ],
    xaxis: {
      categories: ["1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월","12월"]
    },
    dataLabels: { enabled: true }
  };

  const chart = new ApexCharts(el, options);
  chart.render().then(() => console.log("[main] chart rendered"));
}
