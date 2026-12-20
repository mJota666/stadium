(function () {
  "use strict";

  const MAX_SEATS = 6;
  const sections = [
    { id: "northStand", code: "N", name: "North Stand", tier: "Standard", price: 45, rows: 4, seats: 14, color: "#d7ff3f" },
    { id: "eastStand", code: "E", name: "East Club", tier: "Club", price: 90, rows: 10, seats: 5, color: "#4bd5d0" },
    { id: "southStand", code: "S", name: "South Stand", tier: "Standard", price: 55, rows: 4, seats: 14, color: "#d7ff3f" },
    { id: "westStand", code: "W", name: "West Premium", tier: "Premium", price: 120, rows: 10, seats: 5, color: "#ffc44d" }
  ];

  function formatMoney(value) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
  }

  function calculateTotal(seats) {
    return seats.reduce((total, seat) => total + seat.price, 0);
  }

  function toggleSelection(selectedIds, seatId, limit = MAX_SEATS) {
    const next = new Set(selectedIds);
    if (next.has(seatId)) {
      next.delete(seatId);
      return { selected: next, changed: true };
    }
    if (next.size >= limit) return { selected: next, changed: false };
    next.add(seatId);
    return { selected: next, changed: true };
  }

  function makeInventory() {
    const inventory = [];
    sections.forEach((section, sectionIndex) => {
      for (let row = 0; row < section.rows; row += 1) {
        for (let number = 1; number <= section.seats; number += 1) {
          const id = `${section.code}${String(row + 1).padStart(2, "0")}-${String(number).padStart(2, "0")}`;
          inventory.push({
            ...section,
            id,
            row: String.fromCharCode(65 + row),
            number,
            unavailable: (row * 7 + number * 3 + sectionIndex) % 13 === 0
          });
        }
      }
    });
    return inventory;
  }

  function init() {
    const inventory = makeInventory();
    const byId = new Map(inventory.map(seat => [seat.id, seat]));
    let selectedIds = new Set();
    let rotationX = 58;
    let rotationZ = -8;
    let zoom = 1;

    const stadium = document.getElementById("stadium");
    const scene = document.getElementById("scene");
    const ticketList = document.getElementById("ticketList");
    const emptyState = document.getElementById("emptyState");
    const totalPrice = document.getElementById("totalPrice");
    const cartCount = document.getElementById("cartCount");
    const checkout = document.getElementById("checkout");
    const selectionStatus = document.getElementById("selectionStatus");
    const dialog = document.getElementById("checkoutDialog");

    inventory.forEach(seat => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `seat${seat.unavailable ? " unavailable" : ""}`;
      button.style.setProperty("--seat-color", seat.color);
      button.dataset.seatId = seat.id;
      button.disabled = seat.unavailable;
      button.title = seat.unavailable
        ? `${seat.name}, row ${seat.row}, seat ${seat.number} — unavailable`
        : `${seat.name}, row ${seat.row}, seat ${seat.number} — ${formatMoney(seat.price)}`;
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", "false");
      document.getElementById(seat.id.startsWith("N") ? "northStand" : seat.id.startsWith("E") ? "eastStand" : seat.id.startsWith("S") ? "southStand" : "westStand").appendChild(button);
    });

    document.getElementById("availableCount").textContent = inventory.filter(seat => !seat.unavailable).length;

    function renderOrder(message) {
      const selected = [...selectedIds].map(id => byId.get(id));
      document.querySelectorAll(".seat.selected").forEach(node => node.classList.remove("selected"));
      selected.forEach(seat => {
        const node = document.querySelector(`[data-seat-id="${seat.id}"]`);
        node.classList.add("selected");
        node.setAttribute("aria-pressed", "true");
      });
      document.querySelectorAll('.seat[aria-pressed="true"]:not(.selected)').forEach(node => node.setAttribute("aria-pressed", "false"));

      ticketList.innerHTML = selected.map(seat => `
        <li class="ticket-item">
          <div><strong>${seat.name}</strong><small>Row ${seat.row} · Seat ${seat.number}</small></div>
          <span>${formatMoney(seat.price)}</span>
          <button type="button" data-remove-seat="${seat.id}" aria-label="Remove ${seat.id}">×</button>
        </li>`).join("");

      emptyState.hidden = selected.length > 0;
      totalPrice.textContent = formatMoney(calculateTotal(selected));
      cartCount.textContent = selected.length;
      checkout.disabled = selected.length === 0;
      selectionStatus.textContent = message || (selected.length ? `${selected.length} of ${MAX_SEATS} seats selected` : `Select up to ${MAX_SEATS} seats`);
    }

    function chooseSeat(id) {
      const result = toggleSelection(selectedIds, id);
      selectedIds = result.selected;
      renderOrder(result.changed ? "" : `Maximum ${MAX_SEATS} seats per order`);
    }

    scene.addEventListener("click", event => {
      const seat = event.target.closest(".seat:not(:disabled)");
      if (seat) chooseSeat(seat.dataset.seatId);
    });

    ticketList.addEventListener("click", event => {
      const remove = event.target.closest("[data-remove-seat]");
      if (remove) chooseSeat(remove.dataset.removeSeat);
    });

    let dragging = false;
    let previousX = 0;
    let previousY = 0;
    scene.addEventListener("pointerdown", event => {
      if (event.target.closest(".seat")) return;
      dragging = true;
      previousX = event.clientX;
      previousY = event.clientY;
      scene.setPointerCapture(event.pointerId);
    });
    scene.addEventListener("pointermove", event => {
      if (!dragging) return;
      rotationZ += (event.clientX - previousX) * .28;
      rotationX = Math.max(38, Math.min(72, rotationX - (event.clientY - previousY) * .18));
      previousX = event.clientX;
      previousY = event.clientY;
      stadium.style.setProperty("--rx", `${rotationX}deg`);
      stadium.style.setProperty("--rz", `${rotationZ}deg`);
    });
    scene.addEventListener("pointerup", () => { dragging = false; });
    scene.addEventListener("pointercancel", () => { dragging = false; });

    function setZoom(next) {
      zoom = Math.max(.72, Math.min(1.25, next));
      stadium.style.setProperty("--zoom", zoom);
    }
    document.getElementById("zoomIn").addEventListener("click", () => setZoom(zoom + .1));
    document.getElementById("zoomOut").addEventListener("click", () => setZoom(zoom - .1));
    document.getElementById("resetView").addEventListener("click", () => {
      rotationX = 58;
      rotationZ = -8;
      zoom = 1;
      stadium.style.setProperty("--rx", "58deg");
      stadium.style.setProperty("--rz", "-8deg");
      stadium.style.setProperty("--zoom", 1);
    });

    document.querySelector(".cart-jump").addEventListener("click", () => document.getElementById("ticketPanel").scrollIntoView({ behavior: "smooth" }));
    checkout.addEventListener("click", () => {
      const selected = [...selectedIds].map(id => byId.get(id));
      document.getElementById("dialogSummary").textContent = `${selected.length} seat${selected.length === 1 ? "" : "s"} · ${formatMoney(calculateTotal(selected))} total`;
      dialog.showModal();
    });
    document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });

    renderOrder();
  }

  if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
  if (typeof module !== "undefined") module.exports = { calculateTotal, formatMoney, toggleSelection };
}());
