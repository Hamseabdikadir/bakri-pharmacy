// Bakri Pharmacy configuration. Use the Project URL (without /rest/v1)
// and the Publishable key. Never put a Supabase Secret/service_role key here.
const SUPABASE_URL = "https://mwuhhyhelymkkcmrzxdn.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_k9XSZSP82jggBu4RlXgVLQ_AIbdFISz";

const ready = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("PASTE_") &&
  !SUPABASE_PUBLISHABLE_KEY.includes("PASTE_");
const client = ready ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
const $ = id => document.getElementById(id);
let medicines = [];
let categories = [];

function money(n){ return "$" + Number(n || 0).toFixed(2); }
function msg(id, text, error=false){ $(id).textContent=text; $(id).style.color=error?"#b42318":"#0759a5"; }
function showApp(user){
  $("authPanel").classList.add("hidden"); $("appPanel").classList.remove("hidden");
  $("logoutBtn").classList.remove("hidden"); $("userLabel").textContent=user.email || "";
  loadData();
}
async function loadData(){
  const [c,m] = await Promise.all([
    client.from("categories").select("*").order("name"),
    client.from("medicines").select("*, categories(name)").order("name")
  ]);
  if(c.error || m.error){msg("inventoryMessage", (c.error||m.error).message, true);return;}
  categories=c.data||[]; medicines=m.data||[];
  $("category").innerHTML=categories.map(x=>`<option value="${x.id}">${escapeHtml(x.name)}</option>`).join("");
  renderMedicines(); fillSaleOptions();
}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderMedicines(){
  const q=$("search").value.toLowerCase();
  const list=medicines.filter(m=>m.name.toLowerCase().includes(q));
  $("medicineRows").innerHTML=list.map(m=>`<tr><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.categories?.name||"")}</td><td>${m.quantity}</td><td>${m.expiry_date||"—"}</td><td>${money(m.purchase_price)}</td><td>${money(m.selling_price)}</td></tr>`).join("") || '<tr><td colspan="6">No medicines found.</td></tr>';
}
function fillSaleOptions(){
  $("saleMedicine").innerHTML=medicines.filter(m=>m.quantity>0).map(m=>`<option value="${m.id}">${escapeHtml(m.name)} — ${m.quantity} available (${money(m.selling_price)})</option>`).join("");
}
$("purchase").addEventListener("input",()=>{$("selling").value=$("purchase").value?money(Number($("purchase").value)*1.5):"";});
$("search").addEventListener("input",renderMedicines);
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));
  $("inventoryTab").classList.toggle("hidden",b.dataset.tab!=="inventory");
  $("salesTab").classList.toggle("hidden",b.dataset.tab!=="sales");
}));
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!client){msg("authMessage","First add your Supabase URL and Publishable key in app.js.",true);return;}
  const {data,error}=await client.auth.signInWithPassword({email:$("email").value,password:$("password").value});
  if(error){msg("authMessage",error.message,true);return;} showApp(data.user);
});
$("logoutBtn").addEventListener("click",async()=>{await client.auth.signOut();location.reload();});
$("medicineForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const record={name:$("medName").value.trim(),country_of_origin:$("origin").value.trim()||null,category_id:$("category").value||null,quantity:Number($("quantity").value),expiry_date:$("expiry").value||null,purchase_price:Number($("purchase").value)};
  const {error}=await client.from("medicines").insert(record);
  if(error){msg("inventoryMessage",error.message,true);return;}
  e.target.reset();$("quantity").value=0;$("selling").value="";msg("inventoryMessage","Medicine saved successfully.");await loadData();
});
$("saleForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const id=Number($("saleMedicine").value), qty=Number($("saleQuantity").value);
  const med=medicines.find(x=>x.id===id);
  if(!med || qty<1 || qty>med.quantity){msg("saleMessage","Please check the medicine and available quantity.",true);return;}
  const {data:{user}}=await client.auth.getUser();
  const sale=await client.from("sales").insert({sold_by:user.id}).select().single();
  if(sale.error){msg("saleMessage",sale.error.message,true);return;}
  const item=await client.from("sale_items").insert({sale_id:sale.data.id,medicine_id:id,quantity:qty,unit_price:med.selling_price});
  if(item.error){msg("saleMessage",item.error.message,true);return;}
  const update=await client.from("medicines").update({quantity:med.quantity-qty}).eq("id",id);
  if(update.error){msg("saleMessage","Sale saved but stock update failed: "+update.error.message,true);return;}
  msg("saleMessage","Sale recorded and stock updated.");await loadData();
});
$("exportBtn").addEventListener("click",()=>{
  const rows=[["Medicine","Country","Category","Quantity","Expiry","Purchase price USD","Selling price USD"],...medicines.map(m=>[m.name,m.country_of_origin||"",m.categories?.name||"",m.quantity,m.expiry_date||"",m.purchase_price,m.selling_price])];
  const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="bakri-pharmacy-medicines.csv";a.click();URL.revokeObjectURL(a.href);
});
(async()=>{
  if(!ready){$("setupNotice").classList.remove("hidden");return;}
  $("setupNotice").classList.add("hidden");
  const {data:{session}}=await client.auth.getSession();
  if(session)showApp(session.user);
})();
