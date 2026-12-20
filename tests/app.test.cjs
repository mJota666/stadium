const assert = require("node:assert/strict");
const { calculateTotal, formatMoney, toggleSelection } = require("../app.js");

assert.equal(calculateTotal([{ price: 45 }, { price: 120 }]), 165);
assert.equal(formatMoney(165), "$165");

const added = toggleSelection(new Set(["N01-01"]), "N01-02", 2);
assert.deepEqual([...added.selected], ["N01-01", "N01-02"]);
assert.equal(added.changed, true);

const limited = toggleSelection(added.selected, "N01-03", 2);
assert.deepEqual([...limited.selected], ["N01-01", "N01-02"]);
assert.equal(limited.changed, false);

const removed = toggleSelection(added.selected, "N01-01", 2);
assert.deepEqual([...removed.selected], ["N01-02"]);

console.log("stadium booking checks passed");
