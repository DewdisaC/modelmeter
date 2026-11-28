const STORAGE_KEY = "modelmeter-decisions";

const workloads = [
  { id: "support", name: "Support replies", team: "Customer care", model: "Large", fit: "Small", calls: 1280000, cost: 14600, kwh: 420, waste: 6100 },
  { id: "review", name: "Code review notes", team: "Engineering", model: "Large", fit: "Medium", calls: 640000, cost: 9800, kwh: 310, waste: 2400 },
  { id: "images", name: "Product image drafts", team: "Design", model: "Image XL", fit: "Image S", calls: 86000, cost: 11200, kwh: 540, waste: 7300 },
  { id: "search", name: "Search ranking", team: "Discovery", model: "Medium", fit: "Medium", calls: 4200000, cost: 7600, kwh: 190, waste: 0 },
  { id: "notes", name: "Meeting notes", team: "Operations", model: "Small", fit: "Small", calls: 210000, cost: 1900, kwh: 40, waste: 0 },
  { id: "docs", name: "Policy answers", team: "Legal ops", model: "Large", fit: "Small", calls: 94000, cost: 3100, kwh: 88, waste: 1800 }
];

const spendEl = document.getElementById("spend");
const wasteEl = document.getElementById("waste");
const energyEl = document.getElementById("energy");
const reviewEl = document.getElementById("review-count");
const rowsEl = document.getElementById("rows");
const toast = document.getElementById("toast");
const apiStatus = document.getElementById("api-status");

let filter = "All";
let apiOn = false;
let freshId = "";
let decisions = loadDecisions();

function loadDecisions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function money(value) {
  return "$" + Math.round(value).toLocaleString("en-US");
}

function stateOf(item) {
  const decision = decisions.find((entry) => entry.workloadId === item.id);
  if (decision) {
    return {
      ...item,
      model: decision.toModel,
      cost: item.cost - item.waste,
      kwh: Math.round(item.kwh * 0.62),
      waste: 0,
      status: "Fit"
    };
  }
  return { ...item, status: item.waste > 0 ? "Review" : "Fit" };
}

function visible(item) {
  if (filter === "All") return true;
  return item.status === filter;
}

function render() {
  const current = workloads.map(stateOf);
  const spend = current.reduce((sum, item) => sum + item.cost, 0);
  const waste = current.reduce((sum, item) => sum + item.waste, 0);
  const energy = current.reduce((sum, item) => sum + item.kwh, 0);
  const review = current.filter((item) => item.status === "Review").length;

  spendEl.textContent = money(spend);
  wasteEl.textContent = money(waste);
  energyEl.textContent = energy.toLocaleString("en-US") + " kWh";
  reviewEl.textContent = String(review);

  rowsEl.innerHTML = current.filter(visible).map((item) => `
    <div class="row ${item.id === freshId ? "fresh" : ""}">
      <div>
        <strong>${item.name}</strong>
        <span class="meta">${item.team} · ${item.calls.toLocaleString("en-US")} calls</span>
      </div>
      <div>
        <strong>${item.model}</strong>
        <span class="meta">${item.status === "Review" ? "Fit is " + item.fit : "Matches the job"}</span>
      </div>
      <div class="money">${money(item.cost)}<div class="meta">this month</div></div>
      <div><span class="tag ${item.status === "Review" ? "review" : "fit"}">${item.status === "Review" ? money(item.waste) + " waste" : "Right-sized"}</span></div>
      <button class="action" type="button" data-id="${item.id}" ${item.status === "Fit" ? "disabled" : ""}>
        ${item.status === "Fit" ? "No change" : "Right-size"}
      </button>
    </div>
  `).join("");
}

async function checkApi() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error("offline");
    apiOn = true;
    apiStatus.textContent = "Node API connected";
    apiStatus.classList.add("on");
  } catch {
    apiOn = false;
    apiStatus.textContent = "Saved in this browser";
  }
}

rowsEl.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-id]");
  if (!button || button.disabled) return;
  const item = workloads.find((entry) => entry.id === button.dataset.id);
  const decision = {
    id: "MM-" + Date.now().toString().slice(-6),
    workloadId: item.id,
    workload: item.name,
    fromModel: item.model,
    toModel: item.fit,
    monthlySaving: item.waste
  };
  decisions = [decision, ...decisions.filter((entry) => entry.workloadId !== item.id)];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
  freshId = item.id;
  filter = "All";
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("on", chip.dataset.filter === "All");
  });
  render();

  let posted = false;
  if (apiOn) {
    const response = await fetch("/api/decisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(decision)
    });
    posted = response.ok;
  }
  toast.textContent = posted
    ? `Moved ${item.name} to ${item.fit}. Saving ${money(item.waste)} / month · ${decision.id} · Node API`
    : `Moved ${item.name} to ${item.fit}. Saving ${money(item.waste)} / month · ${decision.id}`;
});

document.getElementById("filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  filter = button.dataset.filter;
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("on", chip === button);
  });
  render();
});

render();
checkApi();
