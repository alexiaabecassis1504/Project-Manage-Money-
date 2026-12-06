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

let entries = JSON.parse(localStorage.getItem("entries")) || [];

for (const entry of entries) {
  entry.date = new Date(entry.date);
}

// What the screen is showing: "month" or "week", and which day it is centred on.
let view = "month";
let shownDate = new Date();

addButton.addEventListener("click", function () {
  addForm.classList.toggle("hidden");
});

saveButton.addEventListener("click", function () {
  const amount = Number(amountInput.value);

  if (amount <= 0) {
    alert("Please type an amount first");
    return;
  }

  entries.push({
    amount: amount,
    category: categoryInput.value,
    date: new Date()
  });
  localStorage.setItem("entries", JSON.stringify(entries));

  amountInput.value = "";
  addForm.classList.add("hidden");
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
  // (and in the Week view, leave out rent and subscriptions)
  const shown = entries.filter(function (entry) {
    const inPeriod = entry.date >= period.start && entry.date < period.end;
    const counts = view === "month" || !fixedCosts.includes(entry.category);
    return inPeriod && counts;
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
    if (entry.date.toDateString() === todayText) {
      today = today + entry.amount;
    }
  }
  document.querySelector("#today").textContent = euro(today);
  document.querySelector("#today").classList.toggle("over", today > dailyLimit);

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
  const left = view === "month" ? income - spent : Math.round(totalBudget * scale) - spent;

  document.querySelector("#spent").textContent = euro(spent);
  document.querySelector("#left").textContent = euro(left);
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
        "<div class='budget-top'><span>" + name + "</span><span>" + euro(used) + " of " + euro(budget) + "</span></div>" +
        "<div class='bar'><div class='fill " + colour + "' style='width:" + Math.min(percent, 100) + "%'></div></div>" +
        hint +
      "</div>";
  }
  document.querySelector("#categories").innerHTML = categoryList;

  // Entries in this period, newest first
  let list = "";
  for (const entry of shown) {
    list = "<p>" + entry.category + " · " + euro(entry.amount) +
      " <span class='entry-date'>· " + shortDate(entry.date) + "</span></p>" + list;
  }
  document.querySelector("#recent").innerHTML = list || "<p class='muted'>Nothing in this " + view + "</p>";
}

showEntries();
