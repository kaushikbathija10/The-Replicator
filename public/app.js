const form = document.getElementById("orderForm");
const input = document.getElementById("design");
const zone = document.getElementById("dropzone");
const fileText = document.getElementById("fileText");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submitBtn");

input.addEventListener("change", () => {
  if (input.files[0]) fileText.textContent = input.files[0].name;
});
["dragenter","dragover"].forEach(e => zone.addEventListener(e, ev => {
  ev.preventDefault(); zone.classList.add("drag");
}));
["dragleave","drop"].forEach(e => zone.addEventListener(e, ev => {
  ev.preventDefault(); zone.classList.remove("drag");
}));
zone.addEventListener("drop", ev => {
  if (ev.dataTransfer.files.length) {
    input.files = ev.dataTransfer.files;
    fileText.textContent = input.files[0].name;
  }
});

form.addEventListener("submit", async e => {
  e.preventDefault();
  message.textContent = "";
  submitBtn.disabled = true;
  submitBtn.innerHTML = "Submitting…";

  try {
    const res = await fetch("/api/orders", { method:"POST", body:new FormData(form) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong.");

    form.innerHTML = `
      <div class="success">
        <div class="success-icon">✓</div>
        <div class="eyebrow">ORDER RECEIVED</div>
        <h2>Your request is in.</h2>
        <p>Thanks! We've received your design and details. We'll contact you to discuss the print.</p>
        <div class="order-number">${data.orderId}</div>
        <p><strong>Please note this Order ID down.</strong> You'll need it to track your order.</p>
        <div class="welcome-actions">
          <a class="primary inline" href="/track.html?id=${encodeURIComponent(data.orderId)}">Track My Order <span>→</span></a>
          <a class="secondary inline" href="/">Submit another request <span>→</span></a>
        </div>
      </div>`;
  } catch (err) {
    message.textContent = err.message;
    message.className = "message error";
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Submit print request <span>→</span>';
  }
});
(function(){const s=document.createElement("style");s.textContent=`
/* Global design system: consistent corner radius */
:root {
  --site-radius: 12px;
}

/* Cards, panels, forms, controls, dialogs, tables and interactive surfaces */
:is(
  .card, .panel, .box, .modal, .dialog, .drawer, .toast,
  .container, .section, .order-card, .order, .order-row,
  input, textarea, select, button,
  .btn, .button, .search, .search-bar, .filters,
  table, .table, .tabs, .tab, .notice, .alert,
  .login-card, .welcome-card, .dashboard-card
) {
  border-radius: var(--site-radius) !important;
}

/* Preserve fully rounded status pills where the UI already intends that style. */
:is(.pill, .badge, .status, .tag) {
  border-radius: 999px !important;
}

/* Images inside rounded cards should follow the same shape. */
:is(.card, .panel, .box, .order-card, .login-card, .welcome-card) > img:first-child {
  border-radius: var(--site-radius) var(--site-radius) 0 0;
}

/* Avoid accidental double rounding on nested controls. */
:is(.filters, .search-bar) input,
:is(.filters, .search-bar) select {
  border-radius: var(--site-radius) !important;
}
`;document.head&&document.head.appendChild(s);})();
