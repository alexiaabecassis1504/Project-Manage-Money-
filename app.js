const addButton = document.querySelector(".add");
const addForm = document.querySelector("#add-form");
const saveButton = document.querySelector("#save");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");

const income = 3500;
const dailyLimit = 60;

// Your monthly budget for each category (they add up to €3,100,
// so €400 is left over to save). Tap a category in the app to change it.
const defaultBudgets = {
  "Rent": 1200,
  "Food": 400,
  "Eating out": 400,
  "Shopping": 400,
  "Travel and flights": 300,
  "Transport and taxis": 200,
  "Subscriptions": 100,
  "Other": 100
};
// Rent and subscriptions are paid once a month, so the Week view leaves them out.
const fixedCosts = ["Rent", "Subscriptions"];
const budgets = Object.assign({}, defaultBudgets, JSON.parse(localStorage.getItem("budgets")) || {});

// A pastel colour and an emoji for each category:
// "soft" is the circle behind the emoji, "bar" is the colour the bar fills with
const categoryStyle = {
  "Food":                { icon: "🥑", soft: "#dff5e3", bar: "#8fd9a8" },
  "Eating out":          { icon: "🍝", soft: "#ffe6d5", bar: "#ffb38a" },
  "Rent":                { icon: "🏠", soft: "#e3ecff", bar: "#9db8ff" },
  "Transport and taxis": { icon: "🚕", soft: "#fff4c8", bar: "#f7d26a" },
  "Shopping":            { icon: "🛍️", soft: "#ffe3ef", bar: "#ff9cc8" },
  "Subscriptions":       { icon: "📺", soft: "#ebe3ff", bar: "#b9a2ff" },
  "Travel and flights":  { icon: "✈️", soft: "#dcf3ff", bar: "#8fcff5" },
  "Other":               { icon: "✨", soft: "#f1eef4", bar: "#c8bfd2" },
  "Money in":            { icon: "💰", soft: "#d9f5e8", bar: "#5cd6a0" }
};

// Goals take turns using these colours
const goalColours = [
  { soft: "#ffe3ef", bar: "#ff9cc8" },
  { soft: "#ebe3ff", bar: "#b9a2ff" },
  { soft: "#dcf3ff", bar: "#8fcff5" },
  { soft: "#dff5e3", bar: "#8fd9a8" },
  { soft: "#fff4c8", bar: "#f7d26a" }
];

// The coloured circle with the emoji, e.g. 🥑 for Food
function iconFor(category) {
  const style = categoryStyle[category] || categoryStyle["Other"];
  return "<span class='icon' style='background:" + style.soft + "'>" + style.icon + "</span>";
}

let entries = JSON.parse(localStorage.getItem("entries")) || [];
let goals = JSON.parse(localStorage.getItem("goals")) || [];

// Is the new entry money spent, or money coming in (like your allowance)?
let entryType = "spent";

for (const entry of entries) {
  entry.date = new Date(entry.date);
}

// What the screen is showing: "month" or "week", and which day it is centred on.
let view = "month";
let shownDate = new Date();

addButton.addEventListener("click", function () {
  addForm.classList.toggle("hidden");
});

document.querySelector("#type-spent").addEventListener("click", function () {
  setEntryType("spent");
});
document.querySelector("#type-income").addEventListener("click", function () {
  setEntryType("income");
});

function setEntryType(type) {
  entryType = type;
  document.querySelector("#type-spent").classList.toggle("active", type === "spent");
  document.querySelector("#type-income").classList.toggle("active", type === "income");
  // Money in has no category, so hide the category list
  categoryInput.classList.toggle("hidden", type === "income");
}

// Old entries have no type, so anything that isn't "income" counts as spending
function isSpending(entry) {
  return entry.type !== "income";
}

saveButton.addEventListener("click", function () {
  const amount = Number(amountInput.value);

  if (amount <= 0) {
    alert("Please type an amount first");
    return;
  }

  entries.push({
    amount: amount,
    category: entryType === "income" ? "Money in" : categoryInput.value,
    type: entryType,
    date: new Date()
  });
  localStorage.setItem("entries", JSON.stringify(entries));

  amountInput.value = "";
  addForm.classList.add("hidden");
  setEntryType("spent");
  shownDate = new Date(); // jump back to now so you see the new entry
  showEntries();
});

// Month / Week toggle
document.querySelector("#view-month").addEventListener("click", function () {
  view = "month";
  showEntries();
});
document.querySelector("#view-week").addEventListener("click", function () {
  view = "week";
  showEntries();
});

// < and > arrows: move one month (or one week) back or forward
document.querySelector("#prev").addEventListener("click", function () {
  movePeriod(-1);
});
document.querySelector("#next").addEventListener("click", function () {
  movePeriod(1);
});

function movePeriod(step) {
  if (view === "month") {
    shownDate = new Date(shownDate.getFullYear(), shownDate.getMonth() + step, 1);
  } else {
    shownDate = new Date(shownDate.getFullYear(), shownDate.getMonth(), shownDate.getDate() + 7 * step);
  }
  showEntries();
}

// Tap a category to change its monthly budget
document.querySelector("#categories").addEventListener("click", function (event) {
  const row = event.target.closest(".budget");
  if (!row) return;
  const name = row.dataset.category;
  const answer = prompt("Monthly budget for " + name + " (€)", budgets[name]);
  if (answer === null) return;
  const newBudget = Number(answer);
  if (newBudget >= 0) {
    budgets[name] = newBudget;
    localStorage.setItem("budgets", JSON.stringify(budgets));
    showEntries();
  }
});

// Works out the first day and the day after the last day of what we're showing.
function getPeriod() {
  if (view === "month") {
    const start = new Date(shownDate.getFullYear(), shownDate.getMonth(), 1);
    const end = new Date(shownDate.getFullYear(), shownDate.getMonth() + 1, 1);
    const label = start.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    return { start: start, end: end, label: label };
  }
  // Weeks start on Monday
  const daysSinceMonday = (shownDate.getDay() + 6) % 7;
  const start = new Date(shownDate.getFullYear(), shownDate.getMonth(), shownDate.getDate() - daysSinceMonday);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
  const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
  const label = shortDate(start) + " – " + shortDate(lastDay);
  return { start: start, end: end, label: label };
}

function shortDate(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function euro(amount) {
  if (amount < 0) return "-" + euro(-amount);
  return "€" + amount.toLocaleString("en-GB", { maximumFractionDigits: 2 });
}

function showEntries() {
  const period = getPeriod();
  const now = new Date();
  const isCurrent = now >= period.start && now < period.end;

  // Keep only the entries inside the month or week on screen
  const inPeriod = entries.filter(function (entry) {
    return entry.date >= period.start && entry.date < period.end;
  });
  // The spending ones (in the Week view, leave out rent and subscriptions)
  const shown = inPeriod.filter(function (entry) {
    return isSpending(entry) && (view === "month" || !fixedCosts.includes(entry.category));
  });

  // Toggle buttons and labels
  document.querySelector("#view-month").classList.toggle("active", view === "month");
  document.querySelector("#view-week").classList.toggle("active", view === "week");
  document.querySelector("#period-label").textContent = period.label;
  document.querySelector("#summary-title").textContent =
    view === "month" ? (isCurrent ? "This month" : period.label) : (isCurrent ? "This week" : "Week of " + period.label);

  // Today (always the real today)
  const todayText = now.toDateString();
  let today = 0;
  for (const entry of entries) {
    if (isSpending(entry) && entry.date.toDateString() === todayText) {
      today = today + entry.amount;
    }
  }
  document.querySelector("#today").textContent = euro(today);
  document.querySelector("#today").classList.toggle("over", today > dailyLimit);
  const todayBar = document.querySelector("#today-bar");
  todayBar.style.width = Math.min((today / dailyLimit) * 100, 100) + "%";
  todayBar.className = "fill" + (today > dailyLimit ? " over" : today >= dailyLimit * 0.8 ? " warn" : "");
  document.querySelector("#date-line").textContent =
    now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  // Totals for the period
  let spent = 0;
  const totals = {};
  for (const entry of shown) {
    spent = spent + entry.amount;
    totals[entry.category] = (totals[entry.category] || 0) + entry.amount;
  }

  // A week gets a week-sized slice of each monthly budget
  const daysInMonth = new Date(shownDate.getFullYear(), shownDate.getMonth() + 1, 0).getDate();
  const scale = view === "month" ? 1 : 7 / daysInMonth;
  const daysLeft = view === "month"
    ? daysInMonth - now.getDate() + 1
    : Math.round((period.end - now) / 86400000);

  // Which categories get a bar
  const categories = Object.keys(budgets).filter(function (name) {
    return view === "month" || !fixedCosts.includes(name);
  });

  let totalBudget = 0;
  for (const name of categories) {
    totalBudget = totalBudget + budgets[name];
  }
  // Left to spend = your budgets minus what you spent
  const left = Math.round(totalBudget * scale) - spent;

  // Saved = money in minus money out (month view only).
  // If you haven't logged any money in this month, we assume your €3,500 allowance.
  let moneyIn = 0;
  for (const entry of inPeriod) {
    if (!isSpending(entry)) {
      moneyIn = moneyIn + entry.amount;
    }
  }
  if (moneyIn === 0) {
    moneyIn = income;
  }
  const saved = moneyIn - spent;
  document.querySelector("#saved").textContent = view === "month" ? euro(Math.round(saved)) : "–";
  document.querySelector("#saved").classList.toggle("over", view === "month" && saved < 0);

  document.querySelector("#spent").textContent = euro(Math.round(spent));
  document.querySelector("#left").textContent = euro(Math.round(left));
  document.querySelector("#left").classList.toggle("over", left < 0);

  // One bar per category, biggest spending first
  const names = categories.sort(function (a, b) {
    return (totals[b] || 0) - (totals[a] || 0);
  });

  let categoryList = "";
  for (const name of names) {
    const used = totals[name] || 0;
    const budget = Math.round(budgets[name] * scale);
    const percent = budget > 0 ? (used / budget) * 100 : (used > 0 ? 100 : 0);

    let colour = "";
    if (percent > 100) {
      colour = "over";
    } else if (percent >= 80) {
      colour = "warn";
    }

    let hint = "";
    if (used > budget) {
      hint = "<p class='muted'>" + euro(used - budget) + " over</p>";
    } else if (isCurrent && used < budget && daysLeft > 0 && !fixedCosts.includes(name)) {
      hint = "<p class='muted'>About " + euro(Math.round((budget - used) / daysLeft)) + " a day left</p>";
    }

    categoryList = categoryList +
      "<div class='budget' data-category='" + name + "'>" +
        "<div class='budget-top'><span class='name'>" + iconFor(name) + name + "</span><span>" + euro(used) + " of " + euro(budget) + "</span></div>" +
        "<div class='bar'><div class='fill " + colour + "' style='width:" + Math.min(percent, 100) + "%; background:" + categoryStyle[name].bar + "'></div></div>" +
        hint +
      "</div>";
  }
  document.querySelector("#categories").innerHTML = categoryList;

  // Entries in this period, newest first
  let list = "";
  for (const entry of inPeriod) {
    let amountText = euro(entry.amount);
    if (!isSpending(entry)) {
      amountText = "<span class='income'>+" + euro(entry.amount) + "</span>";
    } else if (view === "week" && fixedCosts.includes(entry.category)) {
      continue; // skip rent and subscriptions in the Week view
    }
    list = "<div class='entry'>" +
        "<span class='name'>" + iconFor(entry.category) +
          "<span>" + entry.category + "<br><span class='entry-date'>" + shortDate(entry.date) + "</span></span>" +
        "</span>" +
        "<span>" + amountText + "</span>" +
      "</div>" + list;
  }
  document.querySelector("#recent").innerHTML = list || "<p class='muted'>Nothing in this " + view + "</p>";

  showGoals();
}

// ---------- Savings goals ----------

const goalForm = document.querySelector("#goal-form");

document.querySelector("#new-goal").addEventListener("click", function () {
  goalForm.classList.toggle("hidden");
});

document.querySelector("#save-goal").addEventListener("click", function () {
  const name = document.querySelector("#goal-name").value.trim();
  const target = Number(document.querySelector("#goal-target").value);
  const by = document.querySelector("#goal-date").value; // like "2027-06"

  if (name === "" || target <= 0 || by === "") {
    alert("Please fill in a name, an amount and a month");
    return;
  }

  goals.push({ name: name, target: target, by: by, saved: 0 });
  saveGoals();

  document.querySelector("#goal-name").value = "";
  document.querySelector("#goal-target").value = "";
  document.querySelector("#goal-date").value = "";
  goalForm.classList.add("hidden");
  showGoals();
});

// The "+ Save" and "Delete" buttons on each goal
document.querySelector("#goals").addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) return;
  const goal = goals[Number(button.dataset.index)];

  if (button.classList.contains("goal-save")) {
    const answer = prompt("How much did you put aside for " + goal.name + "? (€)");
    const amount = Number(answer);
    if (answer === null || !(amount > 0)) return;
    goal.saved = goal.saved + amount;
  } else if (button.classList.contains("goal-delete")) {
    if (!confirm("Delete the goal " + goal.name + "?")) return;
    goals.splice(Number(button.dataset.index), 1);
  }
  saveGoals();
  showGoals();
});

function saveGoals() {
  localStorage.setItem("goals", JSON.stringify(goals));
}

// How many months from now until the goal's month (at least 1)
function monthsUntil(by) {
  const [year, month] = by.split("-").map(Number);
  const now = new Date();
  const months = (year - now.getFullYear()) * 12 + (month - 1 - now.getMonth()) + 1;
  return Math.max(months, 1);
}

function showGoals() {
  if (goals.length === 0) {
    document.querySelector("#goals").innerHTML = "<p class='muted'>No goals yet. Tap + New goal to add one.</p>";
    return;
  }

  let html = "";
  goals.forEach(function (goal, index) {
    const percent = Math.min((goal.saved / goal.target) * 100, 100);
    const stillNeeded = goal.target - goal.saved;
    const [year, month] = goal.by.split("-").map(Number);
    const byText = new Date(year, month - 1, 1).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

    let hint;
    if (stillNeeded <= 0) {
      hint = "Goal reached 🎉";
    } else {
      hint = "Save about " + euro(Math.ceil(stillNeeded / monthsUntil(goal.by))) + " a month until " + byText;
    }

    const colours = goalColours[index % goalColours.length];
    html = html +
      "<div class='goal' style='background:" + colours.soft + "'>" +
        "<div class='budget-top'><span>" + escapeText(goal.name) + "</span><span>" + euro(goal.saved) + " of " + euro(goal.target) + "</span></div>" +
        "<div class='bar'><div class='fill " + (stillNeeded <= 0 ? "done" : "") + "' style='width:" + percent + "%; background:" + colours.bar + "'></div></div>" +
        "<div class='goal-actions'>" +
          "<span class='muted'>" + hint + "</span>" +
          "<span><button class='link goal-delete' data-index='" + index + "'>Delete</button> " +
          "<button class='goal-save' data-index='" + index + "'>+ Save</button></span>" +
        "</div>" +
      "</div>";
  });
  document.querySelector("#goals").innerHTML = html;
}

// Goal names are typed by you, so make sure they show as plain text
function escapeText(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

showEntries();
