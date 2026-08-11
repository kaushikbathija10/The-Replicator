let password = sessionStorage.getItem("adminPassword") || "";
let orders = [];
let currentTab = "all";

async function checkAccess() {
  if (!password) { window.location.href = "/"; return; }
  const res = await fetch("/api/admin/orders", {headers:{"x-admin-password":password}});
  if (!res.ok) { sessionStorage.removeItem("adminPassword"); window.location.href="/"; return; }
  orders = await res.json(); render();
}
async function loadOrders() {
  const res = await fetch("/api/admin/orders", {headers:{"x-admin-password":password}});
  if (res.ok) { orders = await res.json(); render(); }
}
function esc(s="") { return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function render() {
  const q=document.getElementById("search").value.toLowerCase(), f=document.getElementById("filter").value;
  const shown=orders.filter(o=>{const inTab=currentTab==="all"?true:currentTab==="completed"?o.status==="Completed":currentTab==="cancelled"?o.status==="Cancelled":!["Completed","Cancelled"].includes(o.status);const statusMatch=currentTab==="all"&&(f==="All statuses"||o.status===f)||currentTab!=="all";return inTab&&statusMatch&&(`${o.id} ${o.customer.name} ${o.customer.phone} ${o.customer.email}`.toLowerCase().includes(q));});
  document.getElementById("orders").innerHTML=shown.length?shown.map(card).join(""):`<div class="empty card">No orders match your search.</div>`;
}
function card(o) {
  const date=new Date(o.createdAt).toLocaleString();
  return `<article class="order card"><div class="order-top"><div><span class="order-id">${esc(o.id)}</span><span class="status">${esc(o.status)}</span><h2>${esc(o.customer.name)}</h2></div><small>${esc(date)}</small></div><div class="order-grid"><div><b>Contact</b><p>${esc(o.customer.phone)}<br>${esc(o.customer.email||"No email")}</p></div><div><b>Delivery</b><p>${esc(o.delivery?.address||"")}<br>${esc(o.delivery?.city||"")}, ${esc(o.delivery?.state||"")} ${esc(o.delivery?.pincode||"")}</p></div><div><b>Price</b><p class="price-line">${o.price == null ? "Not set" : "₹" + Number(o.price).toFixed(2)}</p><div class="price-edit"><input id="price-${esc(o.id)}" type="number" min="0" step="0.01" placeholder="Enter price" value="${o.price == null ? "" : o.price}"><button class="secondary" onclick="savePrice('${o.id}')">Save</button></div></div><div><b>Print</b><p>${o.print.quantity} × ${esc(o.print.material)} · ${esc(o.print.color)}</p></div><div><b>Design</b><p>${esc(o.file.originalName)}<br>${formatBytes(o.file.size)}</p></div></div>${o.print.notes?`<div class="notes"><b>Notes</b><p>${esc(o.print.notes)}</p></div>`:""}${o.status==="Cancelled"?`<div class="notes"><b>Cancellation reason</b><textarea id="cancel-reason-${esc(o.id)}" rows="3" placeholder="Write the reason the customer should see...">${esc(o.cancellationReason||"")}</textarea><button class="secondary" onclick="saveCancellationReason('${o.id}')">Save cancellation reason</button></div>`:""}<div class="order-actions"><button class="secondary" onclick="downloadFile('${o.id}')">Download design</button><select onchange="updateStatus('${o.id}',this.value)">${["New","Reviewing","Printing","Ready","Completed","Cancelled"].map(x=>`<option ${x===o.status?"selected":""}>${x}</option>`).join("")}</select></div></article>`;
}
function formatBytes(n){if(n<1024)return n+" B";if(n<1048576)return(n/1024).toFixed(1)+" KB";return(n/1048576).toFixed(1)+" MB";}
async function updateStatus(id,status){await fetch("/api/admin/orders/"+id,{method:"PATCH",headers:{"Content-Type":"application/json","x-admin-password":password},body:JSON.stringify({status})});loadOrders();}
async function downloadFile(id){
  try {
    const res = await fetch("/api/admin/orders/" + encodeURIComponent(id) + "/file", {
      headers: {"x-admin-password": password}
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Could not download the design.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {
    alert("Could not download the design.");
  }
}


function applyTabUI() {
  const filter = document.getElementById("filter");
  const filters = document.querySelector(".filters");
  if (!filter || !filters) return;

  const isAllOrders = currentTab === "all";

  // All Orders: show status filter.
  // Other three tabs: physically hide the filter and give search the full row.
  filter.hidden = !isAllOrders;
  filter.style.display = isAllOrders ? "block" : "none";
  filters.classList.toggle("wide-search", !isAllOrders);
}

function setTab(tab, btn) {
  currentTab = tab;
  document.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
  btn.classList.add("active");
  applyTabUI();
  render();
}

document.addEventListener("DOMContentLoaded", () => {
  currentTab = "all";
  applyTabUI();
  checkAccess();
});

async function savePrice(id) {
  const input = document.getElementById("price-"+id);
  const price = input.value.trim();
  const res = await fetch("/api/admin/orders/"+id+"/price", {
    method:"PATCH",
    headers:{"Content-Type":"application/json","x-admin-password":password},
    body:JSON.stringify({price: price === "" ? null : Number(price)})
  });
  if (!res.ok) {
    const d=await res.json().catch(()=>({}));
    alert(d.error || "Could not save price.");
    return;
  }
  loadOrders();
}



async function saveCancellationReason(id) {
  const input = document.getElementById("cancel-reason-"+id);
  const reason = input.value.trim();
  const res = await fetch("/api/admin/orders/"+encodeURIComponent(id)+"/cancellation-reason", {
    method:"PATCH",
    headers:{"Content-Type":"application/json","x-admin-password":password},
    body:JSON.stringify({reason})
  });
  if (!res.ok) {
    const d=await res.json().catch(()=>({}));
    alert(d.error || "Could not save cancellation reason.");
    return;
  }
  loadOrders();
}

