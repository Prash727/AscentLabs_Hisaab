// Rendering and events only.
const $ = s => document.querySelector(s);
const rupees = p => "₹" + (p / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 });
let editing = null; // id of the expense being edited

// Builds elements with textContent, so names can never inject HTML.
function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}
const button = (text, onclick) => el("button", { type: "button", textContent: text, onclick });
const change = fn => { Store.update(fn); render(); };
const nameOf = id => Store.group.members.find(m => m.id === id).name;

function resetForm() {
  editing = null;
  $("#expenseForm").reset();
  render();
}

function render() {
  const { state, group } = Store;
  $("#notice").textContent = Store.problem;
  $("#notice").hidden = !Store.problem;
  $("#groups").replaceChildren(...state.groups.map(g => {
    const b = button(g.name, () => { Store.update(s => (s.active = g.id)); resetForm(); });
    b.ariaPressed = String(g.id === state.active);
    return b;
  }));
  $("#app").hidden = !group;
  $("#empty").hidden = !!group;
  if (!group) return;

  const bal = Settle.balances(group);
  const transfers = Settle.settle(bal);
  $("#transfers").replaceChildren(...(transfers.length
    ? transfers.map(t => el("li", {},
        el("span", { textContent: `${nameOf(t.from)} pays ${nameOf(t.to)}` }),
        el("span", { className: "money", textContent: rupees(t.amount) })))
    : [el("li", { textContent: "All square. Nobody owes anything." })]));
  $("#balances").replaceChildren(...group.members.map(m => {
    const v = bal[m.id];
    return el("li", {}, el("span", { textContent: m.name }), el("span", {
      className: "money " + (v > 0 ? "plus" : v < 0 ? "minus" : ""),
      textContent: v ? `${v > 0 ? "gets" : "owes"} ${rupees(Math.abs(v))}` : "settled",
    }));
  }));

  $("#people").replaceChildren(...group.members.map(m => {
    const used = group.expenses.some(e => e.payer === m.id || e.split.includes(m.id));
    const x = button("×", () => change(() => (group.members = group.members.filter(p => p.id !== m.id))));
    x.disabled = used;
    x.title = used ? "Delete or edit their expenses first" : "Remove";
    x.ariaLabel = "Remove " + m.name;
    return el("li", {}, m.name, x);
  }));

  const form = $("#expenseForm");
  const editedExpense = group.expenses.find(e => e.id === editing);
  // Keep whatever is typed or ticked when the list of people changes.
  const payer = form.payer.value;
  const unticked = [...form.querySelectorAll("[name=split]:not(:checked)")].map(c => c.value);
  form.payer.replaceChildren(...group.members.map(m => new Option(m.name, m.id)));
  if (group.members.some(m => m.id === payer)) form.payer.value = payer;
  $("#split").replaceChildren(...group.members.map(m => el("label", {},
    el("input", { type: "checkbox", name: "split", value: m.id, checked: !unticked.includes(m.id) }), m.name)));
  $("#save").disabled = !group.members.length;
  $("#formTitle").textContent = editedExpense ? "Edit expense" : "Add expense";
  $("#save").textContent = editedExpense ? "Save changes" : "Add expense";
  $("#cancel").hidden = !editedExpense;

  $("#expenses").replaceChildren(...(group.expenses.length
    ? [...group.expenses].reverse().map(e => el("li", {},
        el("span", {}, e.desc, el("small", { textContent: `${nameOf(e.payer)} paid, split: ${e.split.map(nameOf).join(", ")}` })),
        el("span", { className: "money", textContent: rupees(e.amount) }),
        el("span", { className: "row" },
          button("Edit", () => startEdit(e)),
          button("Delete", () => {
            if (!confirm(`Delete "${e.desc}"?`)) return;
            change(() => (group.expenses = group.expenses.filter(x => x.id !== e.id)));
            if (editing === e.id) resetForm();
          }))))
    : [el("li", { textContent: group.members.length ? "No expenses yet. Add the first one." : "Add people first, then log an expense." })]));
}

function startEdit(e) {
  editing = e.id;
  render();
  const f = $("#expenseForm");
  f.desc.value = e.desc;
  f.amount.value = (e.amount / 100).toFixed(2);
  f.payer.value = e.payer;
  f.querySelectorAll("[name=split]").forEach(c => (c.checked = e.split.includes(c.value)));
  f.desc.focus();
}

function onSubmit(selector, handler) {
  $(selector).addEventListener("submit", ev => { ev.preventDefault(); handler(ev.target); });
}

onSubmit("#groupForm", f => {
  const name = f.elements.name.value.trim();
  if (!name) return;
  const id = Store.uid();
  Store.update(s => { s.groups.push({ id, name, members: [], expenses: [] }); s.active = id; });
  f.reset();
  resetForm();
});

onSubmit("#personForm", f => {
  const name = f.elements.name.value.trim();
  if (!name) return;
  if (Store.group.members.some(m => m.name.toLowerCase() === name.toLowerCase()))
    return alert(`${name} is already in this group.`);
  change(() => Store.group.members.push({ id: Store.uid(), name }));
  f.reset();
});

onSubmit("#expenseForm", f => {
  const desc = f.desc.value.trim();
  const amount = Math.round(Number(f.amount.value) * 100);
  const split = [...f.querySelectorAll("[name=split]:checked")].map(c => c.value);
  if (!desc || !(amount > 0)) return alert("Enter a description and an amount above zero.");
  if (!split.length) return alert("Tick at least one person to split between.");
  const expense = { id: editing || Store.uid(), desc, amount, payer: f.payer.value, split };
  Store.update(() => {
    const list = Store.group.expenses;
    const i = list.findIndex(x => x.id === expense.id);
    if (i < 0) list.push(expense); else list[i] = expense;
  });
  resetForm();
});

$("#cancel").onclick = resetForm;
$("#deleteGroup").onclick = () => {
  if (!confirm(`Delete "${Store.group.name}" and all its expenses?`)) return;
  Store.update(s => {
    s.groups = s.groups.filter(g => g.id !== s.active);
    s.active = s.groups[0]?.id ?? null;
  });
  resetForm();
};
$("#copy").onclick = async () => {
  const text = [Store.group.name, ...[...$("#transfers").children].map(li =>
    [...li.children].map(c => c.textContent).join(" ") || li.textContent)].join("\n");
  try { await navigator.clipboard.writeText(text); $("#copy").textContent = "Copied"; }
  catch { alert(text); }
  setTimeout(() => ($("#copy").textContent = "Copy summary"), 1500);
};

render();
