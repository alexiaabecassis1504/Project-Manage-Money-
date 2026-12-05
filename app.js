const addButton = document.querySelector(".add");
const addForm = document.querySelector("#add-form");
const saveButton = document.querySelector("#save");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");

const income = 3500;
let entries = [];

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

  amountInput.value = "";
  addForm.classList.add("hidden");
  showEntries();
});

function showEntries() {
  let spent = 0;
  let today = 0;
  let list = "";
  const todayText = new Date().toDateString();

  for (const entry of entries) {
    spent = spent + entry.amount;

    if (entry.date.toDateString() === todayText) {
      today = today + entry.amount;
    }

    list = "<p>" + entry.category + " · €" + entry.amount + "</p>" + list;
  }

  document.querySelector("#spent").textContent = "€" + spent;
  document.querySelector("#left").textContent = "€" + (income - spent);
  document.querySelector("#today").textContent = "€" + today;
  document.querySelector("#recent").innerHTML = list;
    if (today > 60) {
    document.querySelector("#today").classList.add("over");
  } else {
    document.querySelector("#today").classList.remove("over");
  }
}