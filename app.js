const addButton = document.querySelector(".add");
const addForm = document.querySelector("#add-form");

addButton.addEventListener("click", function () {
  addForm.classList.toggle("hidden");
});