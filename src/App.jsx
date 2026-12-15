// v3 — Icelandic translation, fold work items, projectType fix
import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { CATALOGUE, DEFAULT_REGULARS, GROUP_ORDER, ROLE_PRESETS } from "./catalogue.js";

// ── PIN Lock ──────────────────────────────────────────────────────────────────
const CORRECT_PIN = "180583";

function PinScreen({ onUnlock }) {
  const [entered, setEntered] = useState("");
  const [shake, setShake] = useState(false);
  const press = (val) => {
    if (entered.length >= CORRECT_PIN.length) return;
    const next = entered + val;
    setEntered(next);
    if (next.length === CORRECT_PIN.length) {
      if (next === CORRECT_PIN) { localStorage.setItem("rml_auth", "1"); onUnlock(); }
      else { setShake(true); setTimeout(() => { setShake(false); setEntered(""); }, 600); }
    }
  };
  const del = () => setEntered(entered.slice(0, -1));
  const dots = Array.from({ length: CORRECT_PIN.length }, (_, i) => (
    <div key={i} style={{ width:14, height:14, borderRadius:"50%", background: i < entered.length ? "#f2c200" : "transparent", border:"2px solid " + (i < entered.length ? "#f2c200" : "#b8bcc1"), transition:"background 0.1s" }} />
  ));
  const keys = [["1","2","3"],["4","5","6"],["7","8","9"],["","0","\u232b"]];
  return (
    <div style={{ minHeight:"100vh", background:"#e9eaec", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", fontFamily:SIGN, padding:24 }}>
      <div style={{ marginBottom:32, textAlign:"center" }}>
        <div style={{ fontWeight:800, fontSize:22, letterSpacing:-0.5, color:"#16181c", marginBottom:6 }}>Vegmerkingar</div>
        <div style={{ color:"#a4a9af", fontSize:13 }}>Sláðu inn PIN</div>
      </div>
      <div style={{ display:"flex", gap:16, marginBottom:40, animation: shake ? "shake 0.5s" : "none" }}>{dots}</div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 72px)", gap:12 }}>
        {keys.flat().map((k, i) => (
          <button key={i} onClick={() => k === "\u232b" ? del() : k ? press(k) : null} style={{ width:72, height:72, borderRadius:6, background: k ? "#eeeff1" : "transparent", border: k ? "1px solid #d0d3d7" : "none", color: k === "\u232b" ? "#7b8087" : "#16181c", fontSize: k === "\u232b" ? 20 : 26, fontWeight:600, cursor: k ? "pointer" : "default", display:"flex", alignItems:"center", justifyContent:"center" }}>{k}</button>
        ))}
      </div>
      <style>{"@keyframes shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-8px)} 80%{transform:translateX(8px)} }"}</style>
    </div>
  );
}

// ── Google Sheets via Apps Script ────────────────────────────────────────────
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx9XY9aVWNCBdH0fIzz5dFJQKiF1kNHx5Qspn_UrFvrF6-7J9-Obh5lCETvnh3Lw0_XZg/exec";

async function appendToSheet(row, type="log") {
  await fetch(APPS_SCRIPT_URL, { method:"POST", mode:"no-cors", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ type, row }) });
}
async function saveProjectsToSheet(projects) {
  await fetch(APPS_SCRIPT_URL, { method:"POST", mode:"no-cors", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ type:"saveProjects", projects }) });
}
async function loadProjectsFromSheet() {
  const res = await fetch(APPS_SCRIPT_URL + "?action=getProjects");
  if (!res.ok) throw new Error("Failed to load");
  return res.json();
}
async function appendHoursToSheet(row) {
  await fetch(APPS_SCRIPT_URL, { method:"POST", mode:"no-cors", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ type:"hours", row }) });
}
async function postComment(row) {
  await fetch(APPS_SCRIPT_URL, { method:"POST", mode:"no-cors", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ type:"comment", row }) });
}
async function loadComments(projectId) {
  const res = await fetch(APPS_SCRIPT_URL + "?action=getComments");
  if (!res.ok) return [];
  const all = await res.json();
  return all.filter((r) => String(r[1]) === String(projectId)).map((r) => ({ timestamp:r[0], name:r[2], message:r[3] }));
}

// ── Constants ─────────────────────────────────────────────────────────────────
const DEFAULT_REGIONS = ["Suðurland", "Norðurland", "Vesturland", "Austurland", "Vestfirðir"];
const REGIONS = DEFAULT_REGIONS;
const DEFAULT_SUB_REGIONS = {
  "Suðurland": ["Reykjavík", "Keflavík", "Selfoss", "Hveragerði"],
  "Norðurland": ["Akureyri", "Dalvík", "Húsavík", "Sauðárkrókur", "Blönduós", "Hvammstangi", "Vopnafjörður"],
  "Vesturland": ["Borgarnes", "Patreksfjörður"],
  "Austurland": ["Egilsstaðir"],
  "Vestfirðir": ["Ísafjörður", "Bolungarvík"],
};
const SUB_REGIONS = DEFAULT_SUB_REGIONS;
const STENCIL_OPTIONS = ["Fatlaður","Rafhleðsla","Ör","BUS","Rúta","Göngukall","Hjólhýsi","Hjól","Annað"];
const ZEBRA_SIZES = ["50x300","50x250","50x240","50x200","50x120","Sérsniðið"];
const THERMO_MODES = ["Mössun","Fræsun"];
const THERMO_KINDS = ["Línur","Gangbraut","Ör","Beygjuör"];
const THERMO_THICKNESS = ["10cm","15cm","20cm","30cm"];
const METER_TYPES = ["Bílastæðalínur","Bílastæðalínur með formerkingu","Bílastæðalínur + formerking","Miðlínur","Kantlínur","Gular línur","Gulur kantur","Skott","Formerking","Línur","Hvítar línur","Hvítar línur + formerking","Gul lína","Gular línur"];
const PIECE_TYPES = ["Blár ferningur","Blár bakgrunnur","Grænn bakgrunnur","Grænn ferningur"];
const STENCIL_NAMES = ["Fatlaður","Rafhleðsla","Ör","BUS","Rúta","Göngukall","Hjólhýsi","Hjól","Annað"];
const DEFAULT_WORK_TYPES = ["Bílastæðalínur","Bílastæðalínur + formerking","Gular línur","Gulur kantur","Miðlínur","Kantlínur","Skott",...PIECE_TYPES,"Stencil","Gangbraut","Þríhyrningar","Ferningar 50x50","Formerking",...THERMO_MODES,"Annað"];
const WORK_TYPES = DEFAULT_WORK_TYPES;

// Custom work types added in Settings store their unit here: { "Númer stencill": "pieces" }
const UNITS_KEY = "rml_worktype_units";
function loadUnits() { try { return JSON.parse(localStorage.getItem(UNITS_KEY)) || {}; } catch { return {}; } }
function saveUnits(u) { localStorage.setItem(UNITS_KEY, JSON.stringify(u)); }
// "meters" | "pieces" | null (null = handled by a built-in special form)
function unitOf(type) {
  if (METER_TYPES.includes(type)) return "meters";
  if (PIECE_TYPES.includes(type)) return "pieces";
  if (["Stencil","Gangbraut","Þríhyrningar","Ferningar 50x50","Annað",...THERMO_MODES].includes(type)) return null;
  return loadUnits()[type] || "pieces";   // custom types default to pieces
}
try {
  const saved = JSON.parse(localStorage.getItem("rml_worktypes")||"null");
  if (saved && saved.includes("Línur") && !saved.includes("Bílastæðalínur")) localStorage.removeItem("rml_worktypes");
} catch(e) {}
const DEFAULT_CARS = ["Sprinter","Renault","Iveco","KK","Óúthlutað"];
const CARS = DEFAULT_CARS;
const VEHICLE_ICONS = {
  "Sprinter": { swatch:"#16181c" }, "Renault": { swatch:"#c62828" },
  "Iveco":    { swatch:"#16181c" }, "KK":      { swatch:"#ffffff" },
};
function Swatch({ name, size=10 }) {
  const v = VEHICLE_ICONS[name];
  if (!v) return null;
  return <span style={{ width:size, height:size, background:v.swatch, border:"1px solid #16181c", display:"inline-block", flexShrink:0 }} />;
}
function VehicleBadge({ name, active }) {
  const v = VEHICLE_ICONS[name];
  return (
    <div style={{ display:"inline-flex", alignItems:"center", gap:5, cursor:"pointer",
      background:active?"#e7eefb":"none", border:`2px solid ${active?"#a9c4e8":"#d8dade"}`,
      borderRadius:6, padding:"5px 12px", whiteSpace:"nowrap" }}>
      <Swatch name={name} />
      <span style={{ fontSize:12, color:active?"#1565c0":"#7b8087", fontWeight:active?700:400 }}>{name}</span>
    </div>
  );
}
// Back-compat: projects may have assignedTo (string) or assignedCars (array)
function carsOf(project) {
  if (Array.isArray(project.assignedCars)) return project.assignedCars.filter(Boolean);
  return project.assignedTo ? [project.assignedTo] : [];
}
// A project's middle level is hidden when it has exactly one verkefni that was
// auto-created (flagged _auto) and never renamed. Small jobs log straight in.
function isSingleSite(project) {
  const locs = project.locations || [];
  return locs.length === 1 && locs[0]._auto;
}
function ensureLocations(project) {
  // guarantee at least one verkefni exists to log into
  if ((project.locations||[]).length > 0) return project;
  return { ...project, locations:[{ id:Date.now(), name:project.name, workItems:[], address:"", _auto:true }] };
}

function carsLabel(project) {
  const cs = carsOf(project);
  return cs.length ? cs.join(" · ") : "Óúthlutað";
}

const CHECKLIST_PRESETS = {
  "Stenslar": ["Fatlaður","Rafhleðsla","Ör","BUS","Rúta","Göngukall","Hjólhýsi","Hjól"],
  "Þríhyrningar": ["Þríhyrningar"],
  "Málning": ["Hvít málning","Gul málning","Blá málning (Fatlaðir)","Græn málning (Rafhleðsla)","Rauð málning"],
  "Tæki": ["Línuvél","Stencil-úðari","Loftpressa","Límband","Primer","Hreinsiefni"],
};

// ── Styles ────────────────────────────────────────────────────────────────────
const SIGN = "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif";
const MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace";
const INK = "#16181c";
const PAPER = "#e9eaec";
const PAINT = "#f2c200";
const RULE = "#c6c9cd";
const MUTED = "#6b7076";

const inputStyle = { width:"100%", background:"#ffffff", border:"2px solid #c6c9cd", borderRadius:6, color:"#16181c", padding:"8px 10px", fontSize:14, boxSizing:"border-box", outline:"none" };
const selectStyle = { ...inputStyle, cursor:"pointer" };
const labelStyle = { color:MUTED, fontSize:11, display:"block", marginBottom:4, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.14em", fontFamily:SIGN };
const sectionLabel = { color:MUTED, fontSize:11, marginBottom:6, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.16em", fontFamily:SIGN };
const btnPrimary = { background:INK, color:PAPER, border:"2px solid "+INK, borderRadius:6, padding:"8px 16px", fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:SIGN, letterSpacing:"0.04em", textTransform:"uppercase" };
const btnSecondary = { background:"transparent", color:MUTED, border:"2px solid "+RULE, borderRadius:6, padding:"8px 16px", fontSize:13, cursor:"pointer", fontFamily:SIGN, letterSpacing:"0.04em", textTransform:"uppercase" };
const btnSuccess = { background:"#dfeddf", color:"#2e7d32", border:"2px solid #a5c9a7", borderRadius:6, padding:"8px 16px", fontSize:13, cursor:"pointer" };

// ── Demo data ─────────────────────────────────────────────────────────────────
const initialProjects = [];  // no demo data — real projects only

// ── Sync badge ────────────────────────────────────────────────────────────────
function SyncBadge({ status }) {
  if (!status) return null;
  const S = {
    ok:      { bg:"#eaf3ea", fg:"#2e7d32", text:"Skráð" },
    queued:  { bg:"#fdf3d0", fg:"#8a6d00", text:"Vistað í síma" },
    syncing: { bg:"#e7eefb", fg:"#1565c0", text:"Sendi…" },
    error:   { bg:"#fdecea", fg:"#c62828", text:"Villa" },
  }[status.startsWith("error") ? "error" : status] || { bg:"#e7eefb", fg:"#1565c0", text:"Sendi…" };
  return <span style={{ background:S.bg, color:S.fg, borderRadius:4, padding:"2px 8px", fontSize:11, marginLeft:8,
    fontFamily:SIGN, fontWeight:600, letterSpacing:"0.04em", textTransform:"uppercase" }}>{S.text}</span>;
}

// ── Notes ─────────────────────────────────────────────────────────────────────
function NotesSection({ notes, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(notes || "");
  const save = () => { onUpdate(draft); setEditing(false); };
  const cancel = () => { setDraft(notes || ""); setEditing(false); };
  return (
    <div style={{ marginBottom:14 }}>
      <div style={sectionLabel}>Verklýsing</div>
      {editing ? (
        <div>
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Bættu við verklýsingu…" style={{ ...inputStyle, height:80, resize:"vertical", marginBottom:8 }} autoFocus />
          <div style={{ display:"flex", gap:8 }}><button onClick={save} style={btnPrimary}>Vista</button><button onClick={cancel} style={btnSecondary}>Hætta við</button></div>
        </div>
      ) : (
        <div onClick={() => setEditing(true)} style={{ background:"#f7f7f8", border:"2px solid #d0d3d7", borderRadius:8, padding:"10px 12px", cursor:"text", minHeight:40, color:notes ? "#4a5057" : "#a4a9af", fontSize:13, fontStyle:notes ? "italic" : "normal", lineHeight:1.5 }}>
          {notes || "Bættu við verklýsingu…"}
        </div>
      )}
    </div>
  );
}

// ── Checklist ─────────────────────────────────────────────────────────────────
function ChecklistSection({ checklist=[], onUpdate }) {
  const [showPresets, setShowPresets] = useState(false);
  const [customText, setCustomText] = useState("");
  const [activeCategory, setActiveCategory] = useState("Stenslar");
  const toggle = (id) => onUpdate(checklist.map((i) => i.id===id ? {...i,done:!i.done} : i));
  const remove = (id) => onUpdate(checklist.filter((i) => i.id!==id));
  const addPreset = (label) => { if (checklist.some((i) => i.label===label)) return; onUpdate([...checklist, { id:Date.now()+Math.random(), label, done:false }]); };
  const addCustom = () => { if (!customText.trim()) return; onUpdate([...checklist, { id:Date.now(), label:customText.trim(), done:false }]); setCustomText(""); };
  const clearDone = () => onUpdate(checklist.filter((i) => !i.done));
  const doneCount = checklist.filter((i) => i.done).length;
  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
        <div style={sectionLabel}>Tékklisti {checklist.length>0 && `· ${doneCount}/${checklist.length}`}</div>
        {doneCount>0 && <button onClick={clearDone} style={{ background:"none", border:"none", color:"#8b9097", fontSize:11, cursor:"pointer", padding:0 }}>Hreinsa</button>}
      </div>
      {checklist.length===0 && !showPresets && <div style={{ color:"#a4a9af", fontSize:13, marginBottom:8 }}>Ekkert skráð</div>}
      {checklist.map((item) => (
        <div key={item.id} style={{ display:"flex", alignItems:"center", gap:10, background:item.done?"#eaf3ea":"#f7f7f8", border:`2px solid ${item.done?"#b9d6ba":"#d8dade"}`, borderRadius:6, padding:"8px 10px", marginBottom:6 }}>
          <div onClick={() => toggle(item.id)} style={{ width:18, height:18, borderRadius:4, flexShrink:0, cursor:"pointer", border:`2px solid ${item.done?"#2e7d32":"#b8bcc1"}`, background:item.done?"#2e7d32":"transparent", display:"flex", alignItems:"center", justifyContent:"center" }}>
            {item.done && <span style={{ color:"#2e7d32", fontSize:12, lineHeight:1 }}>✓</span>}
          </div>
          <span style={{ flex:1, fontSize:13, color:item.done?"#3d6b40":"#2c3036", textDecoration:item.done?"line-through":"none" }}>{item.label}</span>
          <button onClick={() => remove(item.id)} style={{ background:"none", border:"none", color:"#a4a9af", cursor:"pointer", fontSize:15, padding:"0 2px" }}>×</button>
        </div>
      ))}
      <div style={{ display:"flex", gap:6, marginBottom:8 }}>
        <input type="text" value={customText} onChange={(e) => setCustomText(e.target.value)} onKeyDown={(e) => e.key==="Enter" && addCustom()} placeholder="Bæta við…" style={{ ...inputStyle, flex:1, fontSize:13, padding:"6px 10px" }} />
        <button onClick={addCustom} style={{ ...btnPrimary, padding:"6px 12px", fontSize:13 }}>+</button>
      </div>
      {showPresets ? (
        <div style={{ background:"#f7f7f8", border:"2px solid #d0d3d7", borderRadius:8, padding:12, marginTop:4 }}>
          <div style={{ display:"flex", gap:6, marginBottom:10, flexWrap:"wrap" }}>
            {Object.keys(CHECKLIST_PRESETS).map((cat) => (
              <button key={cat} onClick={() => setActiveCategory(cat)} style={{ background:activeCategory===cat?"#f2c200":"none", color:activeCategory===cat?"#16181c":"#7b8087", border:activeCategory===cat?"none":"1px solid #c6c9cd", borderRadius:8, padding:"4px 12px", fontSize:12, cursor:"pointer", fontWeight:activeCategory===cat?700:400 }}>{cat}</button>
            ))}
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {CHECKLIST_PRESETS[activeCategory].map((label) => {
              const already = checklist.some((i) => i.label===label);
              return <button key={label} onClick={() => addPreset(label)} style={{ background:already?"#eaf3ea":"#eeeff1", color:already?"#3d6b40":"#3a3f45", border:`2px solid ${already?"#b9d6ba":"#c6c9cd"}`, borderRadius:6, padding:"5px 10px", fontSize:12, cursor:already?"default":"pointer" }}>{already?"✓ ":""}{label}</button>;
            })}
          </div>
          <button onClick={() => setShowPresets(false)} style={{ ...btnSecondary, fontSize:11, padding:"4px 10px", marginTop:10 }}>Loka</button>
        </div>
      ) : (
        <button onClick={() => setShowPresets(true)} style={{ ...btnSecondary, fontSize:12, padding:"5px 12px" }}>+ Af lista</button>
      )}
    </div>
  );
}

// ── Contacts ──────────────────────────────────────────────────────────────────
const CONTACT_KINDS = [
  { v:"site",    label:"Á staðnum" },
  { v:"billing", label:"Reikningur" },
  { v:"both",    label:"Bæði" },
];
function kindOf(c) { return c.kind || (c.kennitala ? "billing" : "site"); }

function ContactSection({ contacts=[], onUpdate }) {
  const [showForm, setShowForm] = useState(false);
  const [kind, setKind] = useState("site");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [role, setRole] = useState("");
  const [email, setEmail] = useState(""); const [kennitala, setKennitala] = useState("");
  const onKt = (v) => { const d = v.replace(/\D/g,"").slice(0,10); setKennitala(d.length>6 ? d.slice(0,6)+"-"+d.slice(6) : d); };
  const add = () => {
    if (!name.trim() && !phone.trim()) return;
    onUpdate([...contacts, { id:Date.now(), kind, name:name.trim(), phone:phone.trim(), email:email.trim(), kennitala:kennitala.trim(), role:role.trim() }]);
    setName(""); setPhone(""); setRole(""); setEmail(""); setKennitala(""); setKind("site"); setShowForm(false);
  };
  const remove = (id) => onUpdate(contacts.filter((c) => c.id!==id));
  const telHref = (num) => "tel:" + num.replace(/[\s\-().]/g,"");
  const showBilling = kind === "billing" || kind === "both";

  return (
    <div style={{ marginBottom:14 }}>
      <div style={sectionLabel}>Tengiliðir</div>
      {contacts.length===0 && !showForm && <div style={{ color:"#a4a9af", fontSize:13, marginBottom:8 }}>Engir tengiliðir</div>}
      {contacts.map((c) => {
        const k = kindOf(c);
        const meta = CONTACT_KINDS.find((x) => x.v === k) || CONTACT_KINDS[0];
        const isBilling = k === "billing" || k === "both";
        return (
          <div key={c.id} style={{ background:isBilling?"#fdf9e8":"#eaf3ea", border:`2px solid ${isBilling?"#e0d08a":"#b9d6ba"}`, borderRadius:8, padding:"10px 12px", marginBottom:8, display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:10 }}>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:"flex", alignItems:"baseline", gap:6, flexWrap:"wrap" }}>
                {c.name && <span style={{ color:"#16181c", fontSize:14, fontWeight:600 }}>{c.name}</span>}
                <span style={{ color:isBilling?"#8a6d00":"#3d6b40", fontSize:11 }}>{meta.label}</span>
                {c.role && <span style={{ color:"#8b9097", fontSize:11 }}>· {c.role}</span>}
              </div>
              {c.phone && <a href={telHref(c.phone)} style={{ display:"inline-flex", alignItems:"center", gap:5, color:"#2e7d32", fontSize:15, fontWeight:700, textDecoration:"none", marginTop:3, letterSpacing:0.3 }}>{c.phone}</a>}
              {c.email && <a href={"mailto:"+c.email} style={{ display:"block", color:"#1565c0", fontSize:13, textDecoration:"none", marginTop:2, wordBreak:"break-all" }}>{c.email}</a>}
              {c.kennitala && <div style={{ color:"#8a6d00", fontSize:12, marginTop:2, letterSpacing:0.3 }}>kt. {c.kennitala}</div>}
            </div>
            <button onClick={() => remove(c.id)} style={{ background:"none", border:"none", color:"#a4a9af", cursor:"pointer", fontSize:16, padding:"0 4px", flexShrink:0 }}>×</button>
          </div>
        );
      })}
      {showForm ? (
        <div style={{ background:"#eeeff1", border:"2px solid #c6c9cd", borderRadius:8, padding:12, marginTop:6 }}>
          <div style={{ marginBottom:10 }}><label style={labelStyle}>Tegund tengiliðs</label>
            <div style={{ display:"flex", gap:6 }}>
              {CONTACT_KINDS.map((o) => (
                <button key={o.v} onClick={() => setKind(o.v)} style={{ flex:1, background:kind===o.v?"#f2c200":"#f7f7f8", color:kind===o.v?"#16181c":"#7b8087", border:`2px solid ${kind===o.v?"#f2c200":"#c6c9cd"}`, borderRadius:8, padding:"7px 4px", fontSize:12, fontWeight:kind===o.v?700:400, cursor:"pointer" }}>{o.label}</button>
              ))}
            </div>
          </div>
          <div style={{ marginBottom:8 }}><label style={labelStyle}>Nafn eða fyrirtæki</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="t.d. Gunnar" style={inputStyle} /></div>
          <div style={{ marginBottom:8 }}><label style={labelStyle}>Símanúmer</label><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="t.d. 555 1234" style={inputStyle} /></div>
          {showBilling && (
            <>
              <div style={{ marginBottom:8 }}><label style={labelStyle}>Kennitala</label><input type="text" inputMode="numeric" value={kennitala} onChange={(e) => onKt(e.target.value)} placeholder="123456-7890" style={inputStyle} /></div>
              <div style={{ marginBottom:8 }}><label style={labelStyle}>Netfang</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="t.d. nafn@fyrirtaeki.is" style={inputStyle} /></div>
            </>
          )}
          <div style={{ marginBottom:10 }}><label style={labelStyle}>Hlutverk (valkvæmt)</label><input type="text" value={role} onChange={(e) => setRole(e.target.value)} placeholder="t.d. Verkstjóri" style={inputStyle} /></div>
          <div style={{ display:"flex", gap:8 }}><button onClick={add} style={btnPrimary}>Bæta við</button><button onClick={() => setShowForm(false)} style={btnSecondary}>Hætta við</button></div>
        </div>
      ) : (
        <button onClick={() => setShowForm(true)} style={{ ...btnSecondary, fontSize:12, padding:"5px 12px" }}>+ Bæta við tengilið</button>
      )}
    </div>
  );
}

// ── Þríhyrningar / Ferningar counter ──────────────────────────────────────────
const TRI_KEY = "rml_triangle_session";
function TriangleMode({ onDone, onCancel, label="Þríhyrningar" }) {
  const storageKey = String(label).startsWith("Ferningar") ? "rml_ferningar_session" : TRI_KEY;   // "50x50" or "50×50"
  const [count, setCount] = useState(() => { try { return JSON.parse(localStorage.getItem(storageKey))?.count || 0; } catch { return 0; } });
  const [stops, setStops] = useState(() => { try { return JSON.parse(localStorage.getItem(storageKey))?.stops || []; } catch { return []; } });
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const clockStr = now.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" });
  const persist = (c, s) => localStorage.setItem(storageKey, JSON.stringify({ count:c, stops:s }));
  const adjust = (n) => { const next = Math.max(0, Math.min(10, count + n)); setCount(next); persist(next, stops); };
  const setCountVal = (n) => { setCount(n); persist(n, stops); };
  const total = stops.reduce((s, x) => s + x.count, 0);
  const logStop = () => {
    if (count === 0) return;
    const t = new Date().toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" });
    const newStops = [...stops, { stop: stops.length + 1, count, time: t }];
    setStops(newStops); setCount(0); persist(0, newStops);
  };
  const finish = () => {
    if (stops.length === 0 && count === 0) { localStorage.removeItem(storageKey); onCancel(); return; }
    const finalStops = count > 0 ? [...stops, { stop: stops.length + 1, count }] : stops;
    const finalTotal = finalStops.reduce((s, x) => s + x.count, 0);
    const stopSummary = finalStops.map((s) => `Stopp ${s.stop}: ${s.count}`).join(", ");
    const item = { id:Date.now(), type:label, quantity:finalTotal, stops:finalStops, label:`${label}: ${finalTotal} samtals (${stopSummary})`, timestamp:new Date().toISOString() };
    localStorage.removeItem(storageKey); onDone(item);
  };
  const wasRestored = stops.length > 0 || count > 0;
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(233,234,236,0.97)", zIndex:200, display:"flex", flexDirection:"column", padding:"20px 16px 32px", fontFamily:SIGN }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <div style={{ display:"flex", alignItems:"baseline", gap:10 }}>
          <div style={{ fontWeight:700, color:"#16181c", fontSize:16 }}>{label}</div>
          <div style={{ color:"#2e7d32", fontSize:18, fontWeight:700 }}>{clockStr}</div>
        </div>
        <button onClick={() => { localStorage.removeItem(storageKey); onCancel(); }} style={{ background:"none", border:"2px solid #b8bcc1", borderRadius:8, color:"#6b7076", fontSize:13, padding:"6px 14px", cursor:"pointer" }}>Hætta við</button>
      </div>
      {wasRestored && <div style={{ background:"#eaf3ea", border:"2px solid #b9d6ba", borderRadius:6, padding:"6px 10px", marginBottom:10, color:"#2e7d32", fontSize:12 }}>Lota endurheimt</div>}
      {stops.length > 0 && (
        <div style={{ marginBottom:12 }}>
          <div style={{ color:"#8b9097", fontSize:12, marginBottom:6 }}>{stops.length} stopp · {total} samtals</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {stops.slice(-6).map((s) => <span key={s.stop} style={{ background:"#f7f7f8", border:"2px solid #d0d3d7", borderRadius:6, color:"#6b7076", fontSize:12, padding:"3px 8px" }}>{s.time && <span style={{ color:"#55705a" }}>{s.time} · </span>}Stopp {s.stop}: {s.count}</span>)}
            {stops.length > 6 && <span style={{ color:"#a4a9af", fontSize:12, padding:"3px 4px" }}>← {stops.length - 6} fleiri</span>}
          </div>
        </div>
      )}
      <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
          <button onClick={() => adjust(-1)} style={{ width:64, height:64, borderRadius:8, background:count>0?"#e4e6e9":"#f7f7f8", border:"2px solid #c6c9cd", color:"#16181c", fontSize:32, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>−</button>
          <div style={{ textAlign:"center", minWidth:48 }}><div style={{ fontSize:72, fontWeight:600, color:INK, lineHeight:1, fontFamily:MONO, letterSpacing:"-0.02em" }}>{count}</div></div>
          <button onClick={() => adjust(1)} style={{ width:64, height:64, borderRadius:8, background:count<10?"#cfe3d0":"#f7f7f8", border:"2px solid #c6c9cd", color:count<10?"#2e7d32":"#a4a9af", fontSize:32, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>+</button>
          <div style={{ display:"flex", flexWrap:"wrap", gap:4, flex:1, justifyContent:"center" }}>
            {[1,2,3,4,5,6,7,8,9,10].map((n) => <button key={n} onClick={() => setCountVal(n)} style={{ width:40, height:40, borderRadius:8, background:count===n?"#f2c200":"#eeeff1", color:count===n?"#16181c":"#7b8087", border:`2px solid ${count===n?"#f2c200":"#d0d3d7"}`, fontSize:15, fontWeight:count===n?700:400, cursor:"pointer" }}>{n}</button>)}
          </div>
        </div>
      </div>
      <div style={{ display:"flex", gap:8 }}>
        <button onClick={logStop} disabled={count===0} style={{ flex:1, background:count>0?"#e7eefb":"#f7f7f8", color:count>0?"#1565c0":"#a4a9af", border:`2px solid ${count>0?"#a9c4e8":"#d8dade"}`, borderRadius:6, padding:"10px", fontSize:13, fontWeight:700, cursor:count>0?"pointer":"default" }}>Skrá stopp →</button>
        <button onClick={finish} disabled={stops.length===0 && count===0} style={{ flex:1, background:stops.length>0||count>0?"#f2c200":"#f7f7f8", color:stops.length>0||count>0?"#16181c":"#a4a9af", border:"none", borderRadius:6, padding:"10px", fontSize:13, fontWeight:700, cursor:stops.length>0||count>0?"pointer":"default" }}>Lokið · {total + count}</button>
      </div>
    </div>
  );
}

// ── Work Item Form ────────────────────────────────────────────────────────────
// ── Work picker: catalogue keyed by vörunúmer ────────────────────────────────
const REGULARS_KEY = "rml_regulars";
const UNIT_LABEL = { m:"m", stk:"stk", m2:"m²" };
const keyOf = (it) => it.code || "name:" + it.name;
// Picker category. Gangbrautir get their own, whatever the method (málun, mössun, premark).
const catOf = (it) => /^gangbraut/i.test(it.name) || it.code === "tgbr" ? "Gangbrautir" : it.group;
const METHOD_LABEL = { "Stenslar":"málun", "Línur":"málun", "Litir":"málun", "Premark":"premark", "Mössun":"mössun" };
const AMBIGUOUS = new Set(Object.entries(CATALOGUE.reduce((m, i) => { m[i.name] = (m[i.name] || 0) + 1; return m; }, {}))
  .filter(([, n]) => n > 1).map(([name]) => name));
// Painting is the default. Premark and mössun are always labelled, since they are
// different products and prices; painted items only when the same name exists twice.
const methodTag = (it) =>
  catOf(it) === "Gangbrautir" ? METHOD_LABEL[it.group]
  : it.group === "Premark" || it.group === "Mössun" ? METHOD_LABEL[it.group]
  : AMBIGUOUS.has(it.name) ? METHOD_LABEL[it.group] : null;
// Favourites are kept per person, so a shared phone works too. The first person
// on a phone inherits the stars saved before names existed.
const regKey = (person) => REGULARS_KEY + (person ? ":" + person : "");
function loadPeople() { try { const p = JSON.parse(localStorage.getItem("rml_fav_people")); if (Array.isArray(p)) return p; } catch {} return []; }
function person0(list) {
  const cur = localStorage.getItem("rml_fav_person") || localStorage.getItem("rml_name") || "";
  return cur && !list.includes(cur) ? [...list, cur] : list;
}
function loadRegulars(person) {
  // Defaults added in later versions also reach phones that already saved their own list.
  const KEY = regKey(person);
  const SEEN_KEY = "rml_regulars_seen" + (person ? ":" + person : "");
  try {
    let stored = localStorage.getItem(KEY);
    if (stored == null && person) { stored = localStorage.getItem(REGULARS_KEY); if (stored == null) return DEFAULT_REGULARS;
      const base = localStorage.getItem("rml_regulars_seen"); if (base) localStorage.setItem(SEEN_KEY, base); }
    const r = JSON.parse(stored);
    if (Array.isArray(r)) {
      let seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "null");
      if (!Array.isArray(seen)) seen = DEFAULT_REGULARS.filter((k) => k !== "name:Bílastæðalínur með formerkingu");
      const out = [...r];
      DEFAULT_REGULARS.forEach((k, i) => {
        if (!seen.includes(k) && !out.includes(k)) out.splice(Math.min(i, out.length), 0, k);
      });
      localStorage.setItem(SEEN_KEY, JSON.stringify(DEFAULT_REGULARS));
      localStorage.setItem(KEY, JSON.stringify(out));
      return out;
    }
  } catch {}
  return DEFAULT_REGULARS;
}
// Work types the crew used before the catalogue, plus any added in Stillingar.
// Kept so nothing disappears; they log without a vörunúmer until the boss maps them.
function legacyItems() {
  let custom = [];
  try { custom = (JSON.parse(localStorage.getItem("rml_worktypes")) || []).filter((t) => !DEFAULT_WORK_TYPES.includes(t)); } catch {}
  const lines = ["Bílastæðalínur með formerkingu", "Formerking", "Skott", "Kantlínur"]
    .map((n) => ({ code:null, name:n, group:"Línur", unit:"m" }));
  // Painted gangbraut: standard width 50 cm, pick the length, count pieces. Samantekt turns it into m².
  const gangbraut = { code:null, name:"Gangbraut", group:"Stenslar", unit:"stk", sizes:["50×300","50×260","50×250","50×240","50×200"] };
  const extra = [...new Set(custom)].filter((n) => !lines.some((l) => l.name === n))
    .map((n) => ({ code:null, name:n, group:"Annað", unit: unitOf(n) === "meters" ? "m" : "stk" }));
  return [...lines, gangbraut, ...extra];
}

function PickRow({ it, isRegular, onPick, onStar, showGroup }) {
  return (
    <div style={{ display:"flex", alignItems:"stretch", borderBottom:"1px solid "+RULE }}>
      <button onClick={() => onPick(it)} style={{ flex:1, textAlign:"left", background:"none", border:"none", padding:"10px 4px", cursor:"pointer", minWidth:0 }}>
        <div style={{ fontSize:15, color:INK, fontWeight:600 }}>{it.name}</div>
        <div style={{ fontSize:11, color:MUTED, fontFamily:MONO, marginTop:1 }}>
          {[methodTag(it), showGroup && !methodTag(it) && (METHOD_LABEL[it.group] || it.group), it.catalogueName, it.code || "enginn kóði", UNIT_LABEL[it.unit]].filter(Boolean).join(" · ")}
        </div>
      </button>
      <button onClick={() => onStar(it)} title={isRegular ? "Taka af algengum" : "Setja í algengt"}
        style={{ background:"none", border:"none", padding:"0 10px", cursor:"pointer", fontSize:18, color: isRegular ? "#c08a00" : "#c6c9cd" }}>
        {isRegular ? "★" : "☆"}
      </button>
    </div>
  );
}

let setupSkipped = false; // "Seinna" holds until the app is reopened
function WorkItemForm({ onAdd, onCancel }) {
  const [person, setPersonState] = useState(() => localStorage.getItem("rml_fav_person") || localStorage.getItem("rml_name") || "");
  const [people, setPeople] = useState(() => { const p = loadPeople(); return person0(p); });
  const [regulars, setRegulars] = useState(() => loadRegulars(localStorage.getItem("rml_fav_person") || localStorage.getItem("rml_name") || ""));
  const [showPeople, setShowPeople] = useState(false);
  const setPerson = (p) => {
    p = p.trim(); if (!p) return;
    const list = people.includes(p) ? people : [...people, p];
    try { localStorage.setItem("rml_fav_person", p); localStorage.setItem("rml_fav_people", JSON.stringify(list)); } catch {}
    setPeople(list); setPersonState(p); setRegulars(loadRegulars(p)); setShowPeople(false);
  };
  // First-time setup: name + what they mostly do. Shown until a name is chosen on this phone.
  const [setup, setSetup] = useState(() => (!person && !setupSkipped) ? { name:"", roles:[] } : null);
  const finishSetup = () => {
    const name = setup.name.trim(); if (!name) return;
    if (setup.roles.length) {
      const keys = [...new Set(ROLE_PRESETS.filter((r) => setup.roles.includes(r.label)).flatMap((r) => r.keys))];
      try { localStorage.setItem(regKey(name), JSON.stringify(keys)); localStorage.setItem("rml_regulars_seen:" + name, JSON.stringify(DEFAULT_REGULARS)); } catch {}
    }
    if (!localStorage.getItem("rml_name")) try { localStorage.setItem("rml_name", name); } catch {}
    setPerson(name); setSetup(null);
  };
  const [picked, setPicked] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const [q, setQ] = useState("");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [size, setSize] = useState("");

  const all = useMemo(() => [...CATALOGUE, ...legacyItems()], []);
  const byKey = useMemo(() => Object.fromEntries(all.map((i) => [keyOf(i), i])), [all]);
  const regs = regulars.map((k) => byKey[k]).filter(Boolean);
  const isReg = (it) => regulars.includes(keyOf(it));
  const toggleRegular = (it) => {
    const k = keyOf(it);
    const next = regulars.includes(k) ? regulars.filter((x) => x !== k) : [...regulars, k];
    setRegulars(next);
    try { localStorage.setItem(regKey(person), JSON.stringify(next)); } catch {}
  };
  const pick = (it) => { setPicked(it); setAmount(""); setDesc(""); setSize(""); };

  // Þríhyrningar and Ferningar keep the stop-by-stop counter
  if (picked?.counter) {
    return <TriangleMode label={picked.name} onCancel={() => setPicked(null)}
      onDone={(it) => onAdd({ ...it, type:picked.name, code:picked.code || "", unit:"stk" })} />;
  }

  // ── amount ──
  if (picked) {
    const isOther = picked.other;
    const add = () => {
      // Label keeps it as typed (120,5); the sheet gets a real number so sums work.
      const raw = String(amount).trim();
      const n = parseFloat(raw.replace(",", "."));
      if (isOther) {
        if (!desc.trim()) return;
        onAdd({ id:Date.now(), type:"Annað", code:"", unit:"stk", description:desc.trim(), quantity:raw,
                label: desc.trim() + (raw ? " x " + raw : "") });
        return;
      }
      if (!(n > 0)) return;
      if (picked.sizes && !size) return;
      const item = { id:Date.now(), type:picked.name, code:picked.code || "", unit:picked.unit,
                     label:`${picked.name}${size ? " " + size : ""}: ${raw} ${UNIT_LABEL[picked.unit]}` };
      if (size) item.size = size;
      if (picked.unit === "m") item.meters = n; else item.quantity = n;
      onAdd(item);
    };
    return (
      <div style={{ background:"#ffffff", border:"2px solid "+RULE, borderRadius:8, padding:16, marginTop:8 }}>
        <div style={{ fontSize:18, fontWeight:700, color:INK, fontFamily:SIGN, letterSpacing:"0.02em" }}>{isOther ? "Annað" : picked.name}</div>
        {!isOther && <div style={{ fontSize:11, color:MUTED, fontFamily:MONO, marginBottom:14 }}>
          {[methodTag(picked), picked.catalogueName, picked.code || "enginn kóði", picked.group].filter(Boolean).join(" · ")}</div>}
        {isOther && (
          <div style={{ margin:"12px 0 10px" }}><label style={labelStyle}>Lýsing</label>
            <input type="text" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="t.d. Instavolt primark logo" style={inputStyle} autoFocus />
          </div>
        )}
        {picked.sizes && (
          <div style={{ marginBottom:12 }}><label style={labelStyle}>Stærð (cm)</label>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {picked.sizes.map((z) => (
                <button key={z} onClick={() => setSize(z)} style={{ fontFamily:MONO, fontSize:15, padding:"8px 10px", borderRadius:6, cursor:"pointer",
                  background: size === z ? "#f2c200" : "#f7f7f8", border:"2px solid " + (size === z ? "#c9a100" : RULE), color:INK, fontWeight: size === z ? 700 : 500 }}>{z}</button>
              ))}
            </div>
          </div>
        )}
        <label style={labelStyle}>{isOther ? "Fjöldi (valkvæmt)" : picked.unit === "m" ? "Metrar" : picked.unit === "m2" ? "Fermetrar" : "Fjöldi"}</label>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()} placeholder={picked.unit === "m" ? "t.d. 150" : "t.d. 4"}
            autoFocus={!isOther && !picked.sizes} style={{ ...inputStyle, fontFamily:MONO, fontSize:22, padding:"10px 12px" }} />
          {!isOther && <span style={{ fontFamily:MONO, fontSize:18, color:MUTED, minWidth:34 }}>{UNIT_LABEL[picked.unit]}</span>}
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={add} style={{ ...btnPrimary, flex:1, padding:"12px" }}>Bæta við</button>
          <button onClick={() => setPicked(null)} style={btnSecondary}>Til baka</button>
        </div>
      </div>
    );
  }

  // ── first-time setup ──
  if (setup) {
    const toggleRole = (l) => setSetup({ ...setup, roles: setup.roles.includes(l) ? setup.roles.filter((x) => x !== l) : [...setup.roles, l] });
    return (
      <div style={{ background:"#ffffff", border:"2px solid "+RULE, borderRadius:8, padding:16, marginTop:8 }}>
        <div style={{ fontSize:18, fontWeight:700, color:INK, fontFamily:SIGN, letterSpacing:"0.02em", marginBottom:12 }}>Hver ert þú?</div>
        <label style={labelStyle}>Nafn</label>
        <input type="text" value={setup.name} onChange={(e) => setSetup({ ...setup, name:e.target.value })} placeholder="t.d. Jón"
          autoFocus style={{ ...inputStyle, marginBottom:14 }} />
        <label style={labelStyle}>Hvað gerir þú mest?</label>
        <div style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:6, marginBottom:6 }}>
          {ROLE_PRESETS.map((r) => {
            const on = setup.roles.includes(r.label);
            return <button key={r.label} onClick={() => toggleRole(r.label)} style={{ padding:"14px 10px", borderRadius:6, cursor:"pointer", fontSize:15, fontWeight:700,
              textAlign:"left", background: on ? "#f2c200" : "#f7f7f8", border:"2px solid " + (on ? "#c9a100" : RULE), color:INK }}>{on ? "✓ " : ""}{r.label}</button>;
          })}
        </div>
        <div style={{ fontSize:12, color:MUTED, marginBottom:14 }}>Veldu eitt eða fleira. Þú getur alltaf breytt með ☆.</div>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={finishSetup} disabled={!setup.name.trim()} style={{ ...btnPrimary, flex:1, padding:"12px", opacity: setup.name.trim() ? 1 : 0.5 }}>Klárt</button>
          <button onClick={() => { setupSkipped = true; setSetup(null); }} style={btnSecondary}>{person ? "Til baka" : "Seinna"}</button>
        </div>
      </div>
    );
  }

  // ── picker ──
  const ql = q.trim().toLowerCase();
  const results = ql ? all.filter((i) => (i.name + " " + (i.catalogueName || "") + " " + (i.code || "") + " " + i.group).toLowerCase().includes(ql)) : null;
  const groups = GROUP_ORDER.filter((g) => all.some((i) => catOf(i) === g));

  return (
    <div style={{ background:"#ffffff", border:"2px solid "+RULE, borderRadius:8, padding:14, marginTop:8 }}>
      <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Leita… nafn eða vörunúmer"
        style={{ ...inputStyle, marginBottom:12 }} />

      {results ? (
        <div>
          {results.length === 0 && <div style={{ color:MUTED, fontSize:14, padding:"10px 0" }}>Ekkert fannst — notaðu Annað</div>}
          {results.slice(0, 40).map((it) => <PickRow key={keyOf(it)} it={it} showGroup isRegular={isReg(it)} onPick={pick} onStar={toggleRegular} />)}
        </div>
      ) : (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
            <div style={{ ...sectionLabel, margin:0 }}>Algengt</div>
            <button onClick={() => setShowPeople(!showPeople)} style={{ background:"none", border:"2px solid "+RULE, borderRadius:6, padding:"3px 9px",
              fontSize:12, color:MUTED, cursor:"pointer" }}>{person ? "👤 " + person + " ∨" : "Hver ert þú? ∨"}</button>
          </div>
          {showPeople && (
            <div style={{ background:"#f7f7f8", border:"2px solid "+RULE, borderRadius:6, padding:8, marginBottom:10 }}>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom: 8 }}>
                {people.map((p) => (
                  <button key={p} onClick={() => setPerson(p)} style={{ padding:"7px 12px", borderRadius:6, cursor:"pointer", fontSize:14,
                    background: p === person ? "#f2c200" : "#fff", border:"2px solid " + (p === person ? "#c9a100" : RULE), color:INK, fontWeight:600 }}>{p}</button>
                ))}
              </div>
              <button onClick={() => { setShowPeople(false); setSetup({ name:"", roles:[] }); }} style={{ ...btnSecondary, width:"100%" }}>+ Nýr starfsmaður</button>
            </div>
          )}
          <div style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:6, marginBottom:12 }}>
            {regs.map((it) => (
              <button key={keyOf(it)} onClick={() => pick(it)} style={{ textAlign:"left", background:"#f7f7f8", border:"2px solid "+RULE,
                borderRadius:6, padding:"9px 10px", cursor:"pointer", minHeight:52 }}>
                <div style={{ fontSize:14, fontWeight:600, color:INK, lineHeight:1.2 }}>{it.name}</div>
                <div style={{ fontSize:10, color:MUTED, fontFamily:MONO, marginTop:3 }}>
                  {methodTag(it) && <span style={{ color:"#8a6d00", fontWeight:700, fontFamily:SIGN, fontSize:11, letterSpacing:"0.06em", textTransform:"uppercase", marginRight:5 }}>{methodTag(it)}</span>}
                  {it.code} · {UNIT_LABEL[it.unit]}
                </div>
              </button>
            ))}
          </div>
          {regs.length === 0 && <div style={{ color:MUTED, fontSize:13, marginBottom:10 }}>Merktu með ☆ undir Fleiri til að fá hér</div>}

          <button onClick={() => setShowAll(!showAll)} style={{ ...btnSecondary, width:"100%", marginBottom: showAll ? 8 : 10 }}>
            {showAll ? "Færri ∧" : "Fleiri… ∨"}
          </button>

          {showAll && groups.map((g) => (
            <div key={g} style={{ marginBottom:6 }}>
              <button onClick={() => setOpenGroup(openGroup === g ? null : g)} style={{ width:"100%", display:"flex", justifyContent:"space-between",
                background:"#eeeff1", border:"2px solid "+RULE, borderRadius:6, padding:"9px 12px", cursor:"pointer",
                fontFamily:SIGN, fontWeight:700, fontSize:14, letterSpacing:"0.04em", textTransform:"uppercase", color:INK }}>
                <span>{g}</span><span style={{ color:MUTED }}>{all.filter((i) => catOf(i) === g).length} {openGroup === g ? "∧" : "∨"}</span>
              </button>
              {openGroup === g && all.filter((i) => catOf(i) === g).map((it) =>
                <PickRow key={keyOf(it)} it={it} isRegular={isReg(it)} onPick={pick} onStar={toggleRegular} />)}
            </div>
          ))}
        </div>
      )}

      <div style={{ display:"flex", gap:8, marginTop:10 }}>
        <button onClick={() => pick({ other:true, name:"Annað", unit:"stk" })} style={{ ...btnSecondary, flex:1 }}>Annað…</button>
        <button onClick={onCancel} style={btnSecondary}>Hætta við</button>
      </div>
    </div>
  );
}

// ── Drawings ──────────────────────────────────────────────────────────────────
function DrawingsSection({ drawings, onUpdate }) {
  const [newLabel, setNewLabel] = useState(""); const [newUrl, setNewUrl] = useState(""); const [showForm, setShowForm] = useState(false);
  const addDrawing = () => { if (!newLabel.trim() && !newUrl.trim()) return; onUpdate([...drawings, { id:Date.now(), label:newLabel.trim()||newUrl.trim(), url:newUrl.trim() }]); setNewLabel(""); setNewUrl(""); setShowForm(false); };
  const removeDrawing = (id) => onUpdate(drawings.filter((d) => d.id!==id));
  return (
    <div style={{ marginBottom:14 }}>
      <div style={sectionLabel}>Teikningar</div>
      {drawings.length===0 && !showForm && <div style={{ color:"#a4a9af", fontSize:13, marginBottom:8 }}>Engar teikningar</div>}
      {drawings.map((d) => (
        <div key={d.id} style={{ display:"flex", alignItems:"center", gap:8, background:"#eeeff1", borderRadius:6, padding:"7px 10px", marginBottom:6 }}>
          <span style={{ color:"#7b8087", fontSize:13 }}>[+]</span>
          {d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" style={{ color:"#1565c0", fontSize:13, flex:1, textDecoration:"none", wordBreak:"break-all" }}>{d.label}</a> : <span style={{ color:"#2c3036", fontSize:13, flex:1 }}>{d.label}</span>}
          <button onClick={() => removeDrawing(d.id)} style={{ background:"none", border:"none", color:"#8b9097", cursor:"pointer", fontSize:16, padding:"0 4px" }}>×</button>
        </div>
      ))}
      {showForm ? (
        <div style={{ background:"#eeeff1", border:"2px solid #c6c9cd", borderRadius:8, padding:12, marginTop:6 }}>
          <div style={{ marginBottom:8 }}><label style={labelStyle}>Heiti (valkvæmt)</label><input type="text" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="t.d. Yfirlitsmynd" style={inputStyle} /></div>
          <div style={{ marginBottom:10 }}><label style={labelStyle}>Hlekkur</label><input type="url" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://drive.google.com/..." style={inputStyle} /></div>
          <div style={{ display:"flex", gap:8 }}><button onClick={addDrawing} style={btnPrimary}>Bæta við</button><button onClick={() => setShowForm(false)} style={btnSecondary}>Hætta við</button></div>
        </div>
      ) : (
        <button onClick={() => setShowForm(true)} style={{ ...btnSecondary, fontSize:12, padding:"5px 12px" }}>+ Bæta við teikningu</button>
      )}
    </div>
  );
}

// ── Comments ──────────────────────────────────────────────────────────────────
function CommentsSection({ project }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState(() => localStorage.getItem("rml_name") || "");
  const [message, setMessage] = useState("");
  const [posting, setPosting] = useState(false);
  useEffect(() => { loadComments(project.id).then(setComments).catch(() => setComments([])).finally(() => setLoading(false)); }, [project.id]);
  const post = async () => {
    if (!message.trim() || !name.trim()) return;
    localStorage.setItem("rml_name", name.trim());
    setPosting(true);
    const now = new Date().toLocaleString("en-GB", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" });
    setComments((prev) => [...prev, { timestamp:now, name:name.trim(), message:message.trim() }]);
    setMessage("");
    enqueue("comment", [now, String(project.id), name.trim(), message.trim()]);
    setPosting(false);
  };
  return (
    <div style={{ marginBottom:14 }}>
      <div style={sectionLabel}>Athugasemdir</div>
      {loading && <div style={{ color:"#a4a9af", fontSize:13, marginBottom:8 }}>Hleður…</div>}
      {!loading && comments.length === 0 && <div style={{ color:"#a4a9af", fontSize:13, marginBottom:8 }}>Engar athugasemdir</div>}
      {comments.map((c, i) => (
        <div key={i} style={{ background:"#f7f7f8", border:"2px solid #d8dade", borderRadius:8, padding:"10px 12px", marginBottom:8 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:4 }}>
            <span style={{ color:"#1565c0", fontSize:13, fontWeight:600 }}>{c.name}</span>
            <span style={{ color:"#a4a9af", fontSize:11 }}>{c.timestamp}</span>
          </div>
          <div style={{ color:"#2c3036", fontSize:13, lineHeight:1.5 }}>{c.message}</div>
        </div>
      ))}
      <div style={{ marginTop:8 }}>
        {!localStorage.getItem("rml_name") && <div style={{ marginBottom:8 }}><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nafn þitt" style={{ ...inputStyle, fontSize:13 }} /></div>}
        <div style={{ display:"flex", gap:6 }}>
          <input type="text" value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => e.key==="Enter" && post()} placeholder="Skrifa athugasemd…" style={{ ...inputStyle, flex:1, fontSize:13 }} />
          <button onClick={post} disabled={!message.trim()||!name.trim()||posting} style={{ ...btnPrimary, padding:"8px 14px", opacity:message.trim()&&name.trim()?1:0.4 }}>{posting ? "…" : "Senda"}</button>
        </div>
      </div>
    </div>
  );
}

// ── time ago helper ───────────────────────────────────────────────────────────
function timeAgo(isoString) {
  if (!isoString) return null;
  const diff = Math.floor((Date.now() - new Date(isoString)) / 1000);
  if (diff < 60) return "rétt í þessu";
  if (diff < 3600) return `${Math.floor(diff/60)} mín síðan`;
  if (diff < 86400) return `${Math.floor(diff/3600)} klst síðan`;
  return `${Math.floor(diff/86400)} d síðan`;
}
function openMaps(address) {
  const encoded = encodeURIComponent(address);
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const url = isIos ? `maps://maps.apple.com/?q=${encoded}` : `https://www.google.com/maps/search/?api=1&query=${encoded}`;
  window.open(url, "_blank");
}

// ── Location Log ──────────────────────────────────────────────────────────────
function LocationLog({ location, project, onUpdate, onDelete, hideName }) {
  const [showForm, setShowForm] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(location.address || "");
  const [showItems, setShowItems] = useState(false);

  const addItem = useCallback(async (item) => {
    item.timestamp = new Date().toISOString();
    onUpdate({ ...location, workItems:[...location.workItems, item] });
    setShowForm(false);
    setSyncStatus("syncing");
    const now = new Date();
    const timestamp = now.toLocaleString("en-GB", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" });
    const row = [timestamp, project.name, project.region + (project.subRegion ? " > " + project.subRegion : ""), carsOf(project).join(" / "), location.name, item.type, item.label, item.meters || item.quantity || "", item.size || "", item.code || "", item.unit || ""];
    enqueue("log", row);
    setSyncStatus(navigator.onLine ? "ok" : "queued");
    setTimeout(() => setSyncStatus(null), 3000);
  }, [location, project, onUpdate]);

  const removeItem = (id) => onUpdate({ ...location, workItems:location.workItems.filter((i) => i.id!==id) });
  const saveAddress = () => { onUpdate({ ...location, address: addressDraft }); setEditingAddress(false); };

  return (
    <div style={{ background:hideName?"none":"#f7f7f8", border:hideName?"none":"1px solid #d0d3d7", borderRadius:8, padding:hideName?0:14, marginBottom:10 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          {!hideName && <span style={{ fontWeight:600, color:"#16181c", fontSize:15 }}>{location.name}</span>}
          {hideName && <span style={{ color:"#7b8087", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5 }}>Skráning</span>}
          <SyncBadge status={syncStatus} />
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          {location.address ? (
            <button onClick={() => openMaps(location.address)} style={{ background:"#eaf3ea", border:"2px solid #b9d6ba", borderRadius:6, color:"#2e7d32", fontSize:12, padding:"4px 10px", cursor:"pointer", flexShrink:0 }}>Rata</button>
          ) : (
            <button onClick={() => setEditingAddress(true)} style={{ background:"none", border:"2px solid #d0d3d7", borderRadius:6, color:"#8b9097", fontSize:11, padding:"3px 8px", cursor:"pointer", flexShrink:0 }}>+ Heimilisfang</button>
          )}
          {onDelete && <button onClick={() => { if(window.confirm(`Eyða "${location.name}"?`)) onDelete(location.id); }} style={{ background:"none", border:"none", color:"#b3261e", cursor:"pointer", fontSize:11, padding:"0 4px", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>Eyða</button>}
        </div>
      </div>
      {editingAddress && (
        <div style={{ marginBottom:10 }}>
          <input type="text" value={addressDraft} onChange={(e) => setAddressDraft(e.target.value)} onKeyDown={(e) => e.key==="Enter" && saveAddress()} placeholder="t.d. Ráðhústorg, Akureyri" style={{ ...inputStyle, fontSize:13, marginBottom:6 }} autoFocus />
          <div style={{ display:"flex", gap:6 }}>
            <button onClick={saveAddress} style={{ ...btnPrimary, fontSize:12, padding:"5px 12px" }}>Vista</button>
            <button onClick={() => setEditingAddress(false)} style={{ ...btnSecondary, fontSize:12, padding:"5px 12px" }}>Hætta við</button>
            {location.address && <button onClick={() => { setAddressDraft(""); onUpdate({ ...location, address:"" }); setEditingAddress(false); }} style={{ ...btnSecondary, fontSize:12, padding:"5px 12px", color:"#b3261e" }}>Eyða</button>}
          </div>
        </div>
      )}
      {location.address && !editingAddress && <div onClick={() => { setAddressDraft(location.address); setEditingAddress(true); }} style={{ color:"#8b9097", fontSize:11, marginBottom:8, cursor:"pointer" }}>{location.address}</div>}

      {location.workItems.length === 0 && <div style={{ color:"#a4a9af", fontSize:13, marginBottom:8 }}>Ekkert skráð enn</div>}
      {location.workItems.length > 0 && (
        <div style={{ marginBottom:8 }}>
          <div onClick={() => setShowItems(!showItems)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:"#eeeff1", borderRadius:6, padding:"7px 10px", cursor:"pointer", marginBottom: showItems ? 6 : 0 }}>
            <span style={{ color:"#6b7076", fontSize:13 }}>
              {location.workItems.length} skráning{location.workItems.length !== 1 ? "ar" : ""}
              {location.workItems[location.workItems.length-1]?.timestamp && <span style={{ color:"#55705a", fontSize:11, marginLeft:8 }}>{timeAgo(location.workItems[location.workItems.length-1].timestamp)}</span>}
            </span>
            <span style={{ color:"#8b9097", fontSize:12 }}>{showItems ? "∧" : "∨"}</span>
          </div>
          {showItems && location.workItems.map((item, idx) => {
            const isLast = idx === location.workItems.length - 1;
            const ago = isLast && item.timestamp ? timeAgo(item.timestamp) : null;
            return (
              <div key={item.id} style={{ background:"#eeeff1", borderRadius:6, padding:"6px 10px", marginBottom:4 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:13, color:"#2c3036" }}>
                  <span>{item.label}</span>
                  <button onClick={() => removeItem(item.id)} style={{ background:"none", border:"none", color:"#8b9097", cursor:"pointer", fontSize:16, lineHeight:1, padding:"0 4px" }}>×</button>
                </div>
                {ago && <div style={{ color:"#55705a", fontSize:11, marginTop:2 }}>{ago}</div>}
              </div>
            );
          })}
        </div>
      )}
      {showForm ? <WorkItemForm onAdd={addItem} onCancel={() => setShowForm(false)} /> : <button onClick={() => setShowForm(true)} style={{ ...btnSecondary, fontSize:12, padding:"5px 12px" }}>+ Skrá vinnu</button>}
    </div>
  );
}

// ── Settings ──────────────────────────────────────────────────────────────────
function SettingsPanel({ onClose }) {
  const [tab, setTab] = useState("towns");
  const [subRegions, setSubRegions] = useState(() => { try { return JSON.parse(localStorage.getItem("rml_subregions")) || DEFAULT_SUB_REGIONS; } catch { return DEFAULT_SUB_REGIONS; } });
  const [workTypes, setWorkTypes] = useState(() => { try { return JSON.parse(localStorage.getItem("rml_worktypes")) || DEFAULT_WORK_TYPES; } catch { return DEFAULT_WORK_TYPES; } });
  const [cars, setCars] = useState(() => { try { return JSON.parse(localStorage.getItem("rml_cars")) || DEFAULT_CARS; } catch { return DEFAULT_CARS; } });
  const regions = JSON.parse(localStorage.getItem("rml_regions")||"null") || DEFAULT_REGIONS;
  const [newItem, setNewItem] = useState("");
  const [newUnit, setNewUnit] = useState("pieces");
  const [units, setUnits] = useState(() => loadUnits());
  const [selectedRegion, setSelectedRegion] = useState(regions[0] || "");
  const saveSubRegions = (sr) => { setSubRegions(sr); localStorage.setItem("rml_subregions", JSON.stringify(sr)); };
  const saveWorkTypes = (wt) => { setWorkTypes(wt); localStorage.setItem("rml_worktypes", JSON.stringify(wt)); };
  const saveCars = (c) => { setCars(c); localStorage.setItem("rml_cars", JSON.stringify(c)); };
  const addTown = () => { if (!newItem.trim() || !selectedRegion) return; saveSubRegions({ ...subRegions, [selectedRegion]: [...(subRegions[selectedRegion]||[]), newItem.trim()] }); setNewItem(""); };
  const removeTown = (region, town) => saveSubRegions({ ...subRegions, [region]: subRegions[region].filter((t) => t !== town) });
  const addWorkType = () => {
    if (!newItem.trim()) return;
    const name = newItem.trim();
    if (workTypes.includes(name)) { setNewItem(""); return; }
    saveWorkTypes([...workTypes, name]);
    const u = { ...units, [name]: newUnit };
    setUnits(u); saveUnits(u);
    setNewItem("");
  };
  const removeWorkType = (wt) => {
    saveWorkTypes(workTypes.filter((w) => w !== wt));
    const u = { ...units }; delete u[wt]; setUnits(u); saveUnits(u);
  };
  const addCar = () => { if (!newItem.trim()) return; saveCars([...cars, newItem.trim()]); setNewItem(""); };
  const removeCar = (c) => saveCars(cars.filter((x) => x !== c));
  const tabs = [{ id:"towns", label:"Bæir" }, { id:"worktypes", label:"Verktegundir" }, { id:"cars", label:"Bílar" }];
  return (
    <div style={{ background:"#ffffff", border:"2px solid #d0d3d7", borderRadius:8, marginBottom:16, overflow:"hidden" }}>
      <div style={{ padding:"14px 16px", borderBottom:"1px solid #dcdee1", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ fontWeight:700, fontSize:15 }}>Stillingar</div>
        <button onClick={onClose} style={{ background:"none", border:"none", color:"#8b9097", fontSize:18, cursor:"pointer" }}>×</button>
      </div>
      <div style={{ display:"flex", gap:6, padding:"10px 16px", borderBottom:"1px solid #dcdee1" }}>
        {tabs.map((t) => <button key={t.id} onClick={() => { setTab(t.id); setNewItem(""); }} style={{ background:tab===t.id?"#f2c200":"none", color:tab===t.id?"#16181c":"#7b8087", border:tab===t.id?"none":"1px solid #d8dade", borderRadius:6, padding:"5px 14px", fontSize:12, cursor:"pointer", fontWeight:tab===t.id?700:400 }}>{t.label}</button>)}
      </div>
      <div style={{ padding:"14px 16px" }}>
        {tab === "towns" && (
          <div>
            <div style={{ marginBottom:10 }}><label style={labelStyle}>Svæði</label><select value={selectedRegion} onChange={(e) => setSelectedRegion(e.target.value)} style={selectStyle}>{regions.map((r) => <option key={r}>{r}</option>)}</select></div>
            {selectedRegion && (subRegions[selectedRegion]||[]).map((town) => <div key={town} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"#f7f7f8", borderRadius:6, padding:"8px 12px", marginBottom:6, fontSize:13, color:"#2c3036" }}>{town}<button onClick={() => removeTown(selectedRegion, town)} style={{ background:"none", border:"none", color:"#8b9097", cursor:"pointer", fontSize:15 }}>×</button></div>)}
            <div style={{ display:"flex", gap:6, marginTop:8 }}><input type="text" value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key==="Enter" && addTown()} placeholder="Nýr bær…" style={{ ...inputStyle, flex:1, fontSize:13 }} /><button onClick={addTown} style={{ ...btnPrimary, padding:"8px 12px" }}>+</button></div>
          </div>
        )}
        {tab === "worktypes" && (
          <div>
            {workTypes.map((wt) => {
              const u = unitOf(wt);
              return (
                <div key={wt} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"#f7f7f8", borderRadius:6, padding:"8px 12px", marginBottom:6, fontSize:13, color:"#2c3036" }}>
                  <span>{wt} <span style={{ color:"#8b9097", fontSize:11 }}>{u==="meters" ? "· metrar" : u==="pieces" ? "· fjöldi" : "· sérform"}</span></span>
                  <button onClick={() => removeWorkType(wt)} style={{ background:"none", border:"none", color:"#8b9097", cursor:"pointer", fontSize:15 }}>×</button>
                </div>
              );
            })}
            <div style={{ marginTop:12, paddingTop:12, borderTop:"1px solid #d8dade" }}>
              <label style={labelStyle}>Ný verktegund — hvernig er hún mæld?</label>
              <div style={{ display:"flex", gap:6, marginBottom:8 }}>
                {[{v:"meters",l:"Metrar"},{v:"pieces",l:"Fjöldi"}].map((o) => (
                  <button key={o.v} onClick={() => setNewUnit(o.v)} style={{ flex:1, background:newUnit===o.v?"#f2c200":"#f7f7f8", color:newUnit===o.v?"#16181c":"#7b8087", border:`2px solid ${newUnit===o.v?"#f2c200":"#c6c9cd"}`, borderRadius:8, padding:"8px", fontSize:13, fontWeight:newUnit===o.v?700:400, cursor:"pointer" }}>{o.l}</button>
                ))}
              </div>
              <div style={{ display:"flex", gap:6 }}>
                <input type="text" value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key==="Enter" && addWorkType()} placeholder="t.d. Númer stencill" style={{ ...inputStyle, flex:1, fontSize:13 }} />
                <button onClick={addWorkType} style={{ ...btnPrimary, padding:"8px 12px" }}>+</button>
              </div>
            </div>
          </div>
        )}
        {tab === "cars" && (
          <div>
            {cars.map((c) => <div key={c} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"#f7f7f8", borderRadius:6, padding:"8px 12px", marginBottom:6, fontSize:13, color:"#2c3036" }}>{c}<button onClick={() => removeCar(c)} style={{ background:"none", border:"none", color:"#8b9097", cursor:"pointer", fontSize:15 }}>×</button></div>)}
            <div style={{ display:"flex", gap:6, marginTop:8 }}><input type="text" value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key==="Enter" && addCar()} placeholder="Nýr bíll eða nafn…" style={{ ...inputStyle, flex:1, fontSize:13 }} /><button onClick={addCar} style={{ ...btnPrimary, padding:"8px 12px" }}>+</button></div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Hours ─────────────────────────────────────────────────────────────────────
const MIRROR_KEY = "rml_projects_mirror";
// dirty = this phone has project changes the sheet hasn't confirmed yet.
// stamp identifies a version, so a slow save can't mark a newer edit as clean.
function saveMirror(projects, dirty = false, stamp = Date.now()) {
  try { localStorage.setItem(MIRROR_KEY, JSON.stringify({ at:new Date().toISOString(), projects, dirty, stamp })); } catch {}
}
function loadMirror() {
  try { return JSON.parse(localStorage.getItem(MIRROR_KEY)) || null; } catch { return null; }
}

// ── Outbox: everything is saved on the phone first, then sent ─────────────────
// Logs, hours and comments queue here in order. If there is no signal (a
// basement, a tunnel) they wait and are retried automatically. Nothing is
// dropped because a request failed.
const OUTBOX_KEY = "rml_outbox";
function loadOutbox() { try { return JSON.parse(localStorage.getItem(OUTBOX_KEY)) || []; } catch { return []; } }
function saveOutbox(q) { try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(q)); } catch {} }

const outboxListeners = new Set();
function notifyOutbox() { outboxListeners.forEach((f) => { try { f(); } catch {} }); }

const SENDERS = {
  log:     (row) => appendToSheet(row),
  hours:   (row) => appendHoursToSheet(row),
  comment: (row) => postComment(row),
};

// hold: ms to wait before sending, so "Afturkalla" can take it back before it reaches the sheet.
// The entry is saved in the phone at once either way, so closing the app doesn't lose it.
function enqueue(kind, row, hold = 0) {
  const q = loadOutbox();
  const id = Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  q.push({ id, kind, row, at: new Date().toISOString(), ...(hold ? { holdUntil: Date.now() + hold } : {}) });
  saveOutbox(q);
  notifyOutbox();
  flushOutbox();
  return id;
}
// Take back an entry that hasn't been sent yet. Returns false if it already went.
function unqueue(id) {
  const q = loadOutbox();
  if (!q.some((x) => x.id === id)) return false;
  saveOutbox(q.filter((x) => x.id !== id));
  notifyOutbox();
  return true;
}

let flushingOutbox = false;
async function flushOutbox() {
  if (flushingOutbox) return;
  flushingOutbox = true;
  try {
    for (;;) {
      const q = loadOutbox();
      if (!q.length) break;
      const item = q[0];
      if (item.holdUntil && item.holdUntil > Date.now()) {          // still undoable — come back when the hold ends
        setTimeout(flushOutbox, item.holdUntil - Date.now() + 50);
        break;
      }
      const send = SENDERS[item.kind];
      if (!send) {                                   // unknown kind — drop it rather than block the queue
        saveOutbox(loadOutbox().filter((x) => x.id !== item.id));
        continue;
      }
      try { await send(item.row); }
      catch { break; }                               // no signal — keep it, try again later
      saveOutbox(loadOutbox().filter((x) => x.id !== item.id));
      notifyOutbox();
    }
  } finally {
    flushingOutbox = false;
    notifyOutbox();
  }
}

let flushingProjects = false;
async function flushProjects() {
  if (flushingProjects) return;
  flushingProjects = true;
  try {
    // Keep sending until the sheet has the newest version. If an edit lands
    // while a send is in progress, loop and send that too instead of skipping it.
    for (let i = 0; i < 5; i++) {
      const m = loadMirror();
      if (!m || !m.dirty) break;
      try { await saveProjectsToSheet(m.projects || []); }
      catch { break; }                                   // no signal — stays dirty, retried later
      const now = loadMirror();
      if (now && now.stamp === m.stamp) { saveMirror(m.projects || [], false, m.stamp); break; }
    }
  } finally {
    flushingProjects = false;
    notifyOutbox();
  }
}

function syncAll() { flushOutbox(); flushProjects(); }

function pendingState() {
  return {
    queued: loadOutbox().filter((x) => !(x.holdUntil > Date.now())).length,
    projectsDirty: !!loadMirror()?.dirty,
    online: typeof navigator === "undefined" ? true : navigator.onLine,
  };
}
function usePending() {
  const [s, setS] = useState(() => pendingState());
  useEffect(() => {
    const f = () => setS(pendingState());
    outboxListeners.add(f);
    window.addEventListener("online", f);
    window.addEventListener("offline", f);
    const t = setInterval(f, 5000);
    return () => { outboxListeners.delete(f); window.removeEventListener("online", f); window.removeEventListener("offline", f); clearInterval(t); };
  }, []);
  return s;
}

function PendingBadge({ compact }) {
  const { queued, projectsDirty, online } = usePending();
  if (!queued && !projectsDirty && online) return null;
  // Short on purpose — it has to fit beside the project name in work mode.
  let text;
  if (queued) text = compact ? `${queued} bíða` : `${queued} ${queued === 1 ? "skráning bíður" : "skráningar bíða"}`;
  else if (projectsDirty) text = "Óvistað";
  else text = "Án sambands";
  return (
    <button onClick={syncAll} title="Reyna að senda núna"
      style={{ display:"inline-flex", alignItems:"center", gap:6, marginTop: compact ? 2 : 6,
        background:"#fdf3d0", border:"2px solid #e0c65a", borderRadius:6, color:"#8a6d00",
        padding:"3px 8px", fontSize:11, cursor:"pointer", fontFamily:SIGN, fontWeight:600,
        letterSpacing:"0.04em", textTransform:"uppercase", whiteSpace:"nowrap" }}>
      <span style={{ width:7, height:7, borderRadius:"50%", background: online ? "#c08a00" : "#c62828", flexShrink:0 }} />
      {text}{!online && (queued || projectsDirty) && !compact ? " · geymt í síma" : ""}
    </button>
  );
}

const SHIFT_KEY = "rml_shift";
const HOURSLOG_KEY = "rml_hourslog";
function loadShift() { try { return JSON.parse(localStorage.getItem(SHIFT_KEY)) || null; } catch { return null; } }
function saveShift(s) { localStorage.setItem(SHIFT_KEY, JSON.stringify(s)); }
function clearShift() { localStorage.removeItem(SHIFT_KEY); }
function shiftElapsed(rounded) {
  const mins = Math.floor((Date.now() - new Date(rounded)) / 60000);
  const h = Math.floor(mins/60), m = mins%60;
  return h > 0 ? `${h}klst ${m}mín` : `${m}mín`;
}

function roundDown15(date) { const d = new Date(date); d.setMinutes(Math.floor(d.getMinutes()/15)*15, 0, 0); return d; }
function roundUp15(date) { const d = new Date(date); const m = d.getMinutes(); const rem = m % 15; if (rem === 0) return d; d.setMinutes(m + (15 - rem), 0, 0); return d; }
function fmtTime(date) { return date.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" }); }
function diffHours(a, b) { return ((b - a) / 3600000).toFixed(2); }
function HoursTracker({ onClose, onShiftChange }) {
  const saved = loadShift();
  const [name, setName] = useState(() => saved?.name || localStorage.getItem("rml_name") || "");
  const [clockedIn, setClockedIn] = useState(() => saved ? { raw:new Date(saved.raw), rounded:new Date(saved.rounded), name:saved.name } : null);
  const [breaks, setBreaks] = useState(() => saved?.breaks ?? 0);
  const [note, setNote] = useState(() => saved?.note || "");
  const [log, setLog] = useState(() => { try { return JSON.parse(localStorage.getItem(HOURSLOG_KEY)) || []; } catch { return []; } });
  const [syncing, setSyncing] = useState(false);
  const [synced, setSynced] = useState(false);

  // keep the saved shift in step with break/note edits
  useEffect(() => {
    if (!clockedIn) return;
    saveShift({ raw:clockedIn.raw.toISOString(), rounded:clockedIn.rounded.toISOString(), name:clockedIn.name, breaks, note });
  }, [clockedIn, breaks, note]);

  const clockIn = () => {
    if (!name.trim()) return;
    const now = new Date();
    const shift = { raw:now, rounded:roundDown15(now), name:name.trim() };
    localStorage.setItem("rml_name", name.trim());
    setClockedIn(shift);
    saveShift({ raw:shift.raw.toISOString(), rounded:shift.rounded.toISOString(), name:shift.name, breaks:0, note:"" });
    setSynced(false);
    onShiftChange && onShiftChange();
  };

  const clockOut = async () => {
    if (!clockedIn) return;
    const now = new Date(); const roundedOut = roundUp15(now);
    const hours = diffHours(clockedIn.rounded, roundedOut);
    const today = now.toLocaleDateString("en-GB");
    const breakNote = breaks === 1 ? "Mínus matur" : breaks === 2 ? "Mínus matur x2" : "";
    const fullNote = [breakNote, note.trim()].filter(Boolean).join(" · ");
    const entry = { date:today, name:clockedIn.name, clockIn:fmtTime(clockedIn.rounded), clockOut:fmtTime(roundedOut), hours, breakNote:fullNote };
    const nextLog = [...log, entry];
    setLog(nextLog);
    localStorage.setItem(HOURSLOG_KEY, JSON.stringify(nextLog.slice(-20)));
    setSyncing(true);
    enqueue("hours", [entry.date, entry.name, entry.clockIn, entry.clockOut, entry.hours, fullNote]);
    setTimeout(() => { setSyncing(false); setSynced(true); }, 1000);
    setClockedIn(null); setBreaks(0); setNote("");
    clearShift();
    onShiftChange && onShiftChange();
  };
  return (
    <div style={{ background:"#ffffff", border:"2px solid #d0d3d7", borderRadius:8, marginBottom:16, overflow:"hidden" }}>
      <div style={{ padding:"14px 16px", borderBottom:"1px solid #dcdee1", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ fontWeight:700, fontSize:15 }}>Tímar</div>
        <button onClick={onClose} style={{ background:"none", border:"none", color:"#8b9097", fontSize:18, cursor:"pointer" }}>×</button>
      </div>
      <div style={{ padding:"14px 16px" }}>
        {!clockedIn ? (
          <div>
            <div style={{ marginBottom:10 }}><label style={labelStyle}>Nafn</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="t.d. Jón" style={inputStyle} /></div>
            <button onClick={clockIn} disabled={!name.trim()} style={{ ...btnSuccess, width:"100%", padding:"12px", fontSize:14, fontWeight:700, opacity:name.trim()?1:0.4 }}>Stimpla inn</button>
          </div>
        ) : (
          <div style={{ textAlign:"center" }}>
            <div style={{ color:"#8b9097", fontSize:12, marginBottom:4 }}>{clockedIn.name} · stimplað inn</div>
            <div style={{ fontSize:40, fontWeight:600, color:INK, marginBottom:2, fontFamily:MONO }}>{fmtTime(clockedIn.rounded)}</div>
            <div style={{ color:"#a4a9af", fontSize:11, marginBottom:4 }}>af {fmtTime(clockedIn.raw)}</div>
            <div style={{ color:"#2e7d32", fontSize:13, fontWeight:600, marginBottom:16 }}>{shiftElapsed(clockedIn.rounded)}</div>
            <div style={{ marginBottom:14 }}>
              <div style={{ color:"#7b8087", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:8 }}>Pása tekin?</div>
              <div style={{ display:"flex", gap:8, justifyContent:"center" }}>
                {[{val:0,label:"Engin"},{val:1,label:"Matur"},{val:2,label:"Matur x2"}].map((b) => <button key={b.val} onClick={() => setBreaks(b.val)} style={{ background:breaks===b.val?"#f2c200":"#eeeff1", color:breaks===b.val?"#16181c":"#7b8087", border:`2px solid ${breaks===b.val?"#f2c200":"#c6c9cd"}`, borderRadius:8, padding:"7px 14px", fontSize:12, fontWeight:breaks===b.val?700:400, cursor:"pointer" }}>{b.label}</button>)}
              </div>
            </div>
            <div style={{ marginBottom:12, textAlign:"left" }}>
              <label style={labelStyle}>Athugasemd (valkvæmt)</label>
              <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="t.d. rigning, bilun, aukaverk" style={{ ...inputStyle, fontSize:13 }} />
            </div>
            <button onClick={clockOut} style={{ background:"#f2c200", color:"#16181c", border:"none", borderRadius:8, padding:"12px 32px", fontSize:14, fontWeight:700, cursor:"pointer", width:"100%" }}>Stimpla út</button>
          </div>
        )}
        {log.length > 0 && (
          <div style={{ marginTop:14, borderTop:"1px solid #dcdee1", paddingTop:12 }}>
            {log.map((e, i) => (
              <div key={i} style={{ marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"#6b7076" }}><span>{e.name}</span><span>{e.clockIn} → {e.clockOut}</span><span style={{ color:"#2e7d32" }}>{e.hours}klst</span></div>
                {e.breakNote && <div style={{ color:"#7a5a2a", fontSize:11, marginTop:2 }}>{e.breakNote}</div>}
              </div>
            ))}
            {syncing && <div style={{ color:"#1565c0", fontSize:11, textAlign:"center" }}>Sendi…</div>}
            {synced && !syncing && <div style={{ color:"#2e7d32", fontSize:11, textAlign:"center" }}>✓ Skráð</div>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Private Checklist ─────────────────────────────────────────────────────────
const DEFAULT_ITEMS = ["Hleðslutæki", "Powerbank", "Bætiefni", "Nærföt", "Snyrtitaska", "Sundföt", "Heyrnartól", "Nesti"];
function PrivateChecklist({ onClose, bare }) {
  const [items, setItems] = useState(() => { try { const saved = localStorage.getItem("rml_private_checklist"); return saved ? JSON.parse(saved) : DEFAULT_ITEMS.map((label, i) => ({ id:i, label, done:false })); } catch { return DEFAULT_ITEMS.map((label, i) => ({ id:i, label, done:false })); } });
  const [newItem, setNewItem] = useState("");
  const save = (updated) => { setItems(updated); localStorage.setItem("rml_private_checklist", JSON.stringify(updated)); };
  const toggle = (id) => save(items.map((i) => i.id===id ? {...i, done:!i.done} : i));
  const remove = (id) => save(items.filter((i) => i.id!==id));
  const add = () => { if (!newItem.trim()) return; save([...items, { id:Date.now(), label:newItem.trim(), done:false }]); setNewItem(""); };
  const reset = () => save(items.map((i) => ({...i, done:false})));
  const doneCount = items.filter((i) => i.done).length;
  return (
    <div style={bare ? {} : { background:"#ffffff", border:"2px solid #d0d3d7", borderRadius:8, marginBottom:16, overflow:"hidden" }}>
      <div style={{ padding: bare ? "0 0 8px" : "14px 16px", borderBottom: bare ? "none" : "1px solid #dcdee1", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ ...sectionLabel, marginBottom:0 }}>{doneCount}/{items.length} pakkað</div>
        <div style={{ display:"flex", gap:8, alignItems:"center" }}>
          {doneCount > 0 && <button onClick={reset} style={{ background:"none", border:"none", color:MUTED, fontSize:11, cursor:"pointer", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>Núllstilla</button>}
          {!bare && <button onClick={onClose} style={{ background:"none", border:"none", color:MUTED, fontSize:18, cursor:"pointer" }}>×</button>}
        </div>
      </div>
      <div style={{ padding: bare ? 0 : "14px 16px" }}>
        {items.map((item) => (
          <div key={item.id} style={{ display:"flex", alignItems:"center", gap:10, background:item.done?"#eaf3ea":"#f7f7f8", border:`2px solid ${item.done?"#b9d6ba":"#d8dade"}`, borderRadius:6, padding:"9px 12px", marginBottom:6 }}>
            <div onClick={() => toggle(item.id)} style={{ width:18, height:18, borderRadius:4, flexShrink:0, cursor:"pointer", border:`2px solid ${item.done?"#2e7d32":"#b8bcc1"}`, background:item.done?"#2e7d32":"transparent", display:"flex", alignItems:"center", justifyContent:"center" }}>{item.done && <span style={{ color:"#2e7d32", fontSize:12 }}>✓</span>}</div>
            <span style={{ flex:1, fontSize:13, color:item.done?"#3d6b40":"#2c3036", textDecoration:item.done?"line-through":"none" }}>{item.label}</span>
            <button onClick={() => remove(item.id)} style={{ background:"none", border:"none", color:"#a4a9af", cursor:"pointer", fontSize:15, padding:"0 2px" }}>×</button>
          </div>
        ))}
        <div style={{ display:"flex", gap:6, marginTop:8 }}><input type="text" value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key==="Enter" && add()} placeholder="Bæta við…" style={{ ...inputStyle, flex:1, fontSize:13, padding:"6px 10px" }} /><button onClick={add} style={{ ...btnPrimary, padding:"6px 12px" }}>+</button></div>
      </div>
    </div>
  );
}

// ── Trips ─────────────────────────────────────────────────────────────────────
const TRIP_KEY = "rml_trip";       // legacy single trip
const LISTS_KEY = "rml_lists";     // { lists: [...], activeId }

function loadLists() {
  try {
    const raw = JSON.parse(localStorage.getItem(LISTS_KEY));
    if (raw && Array.isArray(raw.lists)) return raw;
  } catch {}
  // migrate a legacy single trip into the new shape
  try {
    const old = JSON.parse(localStorage.getItem(TRIP_KEY));
    if (old && (old.selected||[]).length) {
      const migrated = {
        lists: [{
          id: Date.now(), name: old.tripName || "Ferð", car: old.car || "",
          selected: old.selected || [], ticked: old.ticked || {},
          startedAt: old.startedAt || null, createdAt: new Date().toISOString(),
        }],
        activeId: null,
      };
      localStorage.setItem(LISTS_KEY, JSON.stringify(migrated));
      localStorage.removeItem(TRIP_KEY);
      return migrated;
    }
  } catch {}
  return { lists: [], activeId: null };
}

function saveLists(data) {
  localStorage.setItem(LISTS_KEY, JSON.stringify(data));
}

// total open items across all lists, for the toolbar badge
function listsBadgeCount() {
  const { lists } = loadLists();
  return lists.length;
}

function ListsView({ projects, carFilter, onClose, onStartWork, onChange, bare }) {
  const savedCars = JSON.parse(localStorage.getItem("rml_cars")||"null") || DEFAULT_CARS;
  const [store, setStore] = useState(() => loadLists());
  const [openId, setOpenId] = useState(null);
  const [newName, setNewName] = useState("");

  const persist = (next) => { setStore(next); saveLists(next); onChange && onChange(); };

  const lists = store.lists;
  const current = lists.find((l) => l.id === openId) || null;

  const updateList = (id, patch) => persist({ ...store, lists: lists.map((l) => l.id===id ? { ...l, ...patch } : l) });
  const addList = () => {
    if (!newName.trim()) return;
    const list = { id:Date.now(), name:newName.trim(), car:"", selected:[], ticked:{}, startedAt:null, createdAt:new Date().toISOString() };
    persist({ ...store, lists:[list, ...lists] });
    setNewName(""); setOpenId(list.id);
  };
  const removeList = (id) => { if (window.confirm("Eyða listanum?")) { persist({ ...store, lists:lists.filter((l) => l.id!==id) }); setOpenId(null); } };

  const projById = (id) => projects.find((p) => p.id === id);

  // ---------- INDEX ----------
  if (!current) {
    return (
      <div style={bare ? {} : { background:"#ffffff", border:"2px solid #d0d3d7", borderRadius:8, marginBottom:16, overflow:"hidden" }}>
        {!bare && (
          <div style={{ padding:"14px 16px", borderBottom:"1px solid #dcdee1", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div style={{ fontWeight:700, fontSize:15 }}>Listar</div>
            <button onClick={onClose} style={{ background:"none", border:"none", color:MUTED, fontSize:18, cursor:"pointer" }}>×</button>
          </div>
        )}
        <div style={{ padding: bare ? 0 : "14px 16px" }}>
          <div style={{ display:"flex", gap:6, marginBottom:14 }}>
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key==="Enter" && addList()} placeholder="Nýr listi… t.d. Vestfirðir" style={{ ...inputStyle, flex:1, fontSize:13 }} />
            <button onClick={addList} style={{ ...btnPrimary, padding:"8px 14px" }}>+</button>
          </div>

          {lists.length === 0 && <div style={{ color:"#a4a9af", fontSize:13, textAlign:"center", padding:"20px 0" }}>Engir listar ennþá</div>}

          {lists.map((l) => {
            const items = l.selected.map(projById).filter(Boolean);
            const openCount = items.filter((p) => !p.finished).length;
            const towns = [...new Set(items.map((p) => p.subRegion).filter(Boolean))];
            const done = items.length > 0 && openCount === 0;
            return (
              <div key={l.id} onClick={() => setOpenId(l.id)} style={{ background:done?"#eaf3ea":"#f7f7f8", border:`2px solid ${done?"#b9d6ba":"#d8dade"}`, borderRadius:8, padding:"11px 13px", marginBottom:8, cursor:"pointer" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8 }}>
                  <div style={{ minWidth:0 }}>
                    <div style={{ fontWeight:700, fontSize:14, color:done?"#3d6b40":"#16181c", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                      {done && "✓ "}{l.name}
                    </div>
                    <div style={{ color:"#8b9097", fontSize:11, marginTop:2, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                      {items.length} verkefni{openCount!==items.length ? ` · ${openCount} eftir` : ""}
                      {l.car ? ` · ${l.car}` : ""}
                      {towns.length ? ` · ${towns.join(", ")}` : ""}
                    </div>
                  </div>
                  <span style={{ color:"#8b9097", fontSize:14, flexShrink:0 }}>›</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------- DETAIL ----------
  const items = current.selected.map(projById).filter(Boolean);
  const towns = [...new Set(items.map((p) => p.subRegion).filter(Boolean))];
  const candidates = projects.filter((p) => !p.finished && !p.onHold && (!current.car || carsOf(p).includes(current.car)));

  const mergedMap = new Map();
  items.forEach((p) => (p.checklist||[]).forEach((item) => {
    if (item.done) return;
    if (!mergedMap.has(item.label)) mergedMap.set(item.label, { label:item.label, from:[] });
    mergedMap.get(item.label).from.push(p.name);
  }));
  const merged = [...mergedMap.values()];
  const tickedCount = merged.filter((m) => current.ticked[m.label]).length;

  const toggleProject = (id) => updateList(current.id, {
    selected: current.selected.includes(id) ? current.selected.filter((x) => x!==id) : [...current.selected, id],
  });
  const toggleTick = (label) => updateList(current.id, { ticked: { ...current.ticked, [label]: !current.ticked[label] } });

  return (
    <div style={bare ? {} : { background:"#ffffff", border:"2px solid #d0d3d7", borderRadius:8, marginBottom:16, overflow:"hidden" }}>
      <div style={{ padding: bare ? "0 0 10px" : "14px 16px", borderBottom: bare ? "none" : "1px solid #dcdee1", display:"flex", justifyContent:"space-between", alignItems:"center", gap:8 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, minWidth:0 }}>
          <button onClick={() => setOpenId(null)} style={{ background:"none", border:"none", color:"#6b7076", fontSize:13, cursor:"pointer", padding:0, flexShrink:0 }}>←</button>
          <input value={current.name} onChange={(e) => updateList(current.id, { name:e.target.value })}
            style={{ background:"none", border:"none", color:"#16181c", fontWeight:700, fontSize:15, outline:"none", minWidth:0, width:"100%" }} />
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
          <button onClick={() => removeList(current.id)} style={{ background:"none", border:"none", color:"#b3261e", fontSize:11, cursor:"pointer", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>Eyða</button>
          {!bare && <button onClick={onClose} style={{ background:"none", border:"none", color:MUTED, fontSize:18, cursor:"pointer" }}>×</button>}
        </div>
      </div>

      <div style={{ padding: bare ? 0 : "14px 16px" }}>
        {towns.length > 0 && <div style={{ color:"#8b9097", fontSize:12, marginBottom:12 }}>{towns.join(" → ")}</div>}

        <div style={{ marginBottom:12 }}>
          <label style={labelStyle}>Bíll (valkvæmt — síar listann)</label>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            <button onClick={() => updateList(current.id, { car:"" })} style={{ background:!current.car?"#e7eefb":"#f7f7f8", color:!current.car?"#1565c0":"#7b8087", border:`2px solid ${!current.car?"#a9c4e8":"#c6c9cd"}`, borderRadius:6, padding:"6px 12px", fontSize:12, fontWeight:!current.car?700:400, cursor:"pointer" }}>Allir</button>
            {savedCars.filter((x) => x !== "Óúthlutað").map((cName) => {
              const on = current.car === cName;
              return (
                <button key={cName} onClick={() => updateList(current.id, { car:cName })}
                  style={{ display:"inline-flex", alignItems:"center", gap:5, background:on?"#e7eefb":"#f7f7f8", color:on?"#1565c0":"#7b8087", border:`2px solid ${on?"#a9c4e8":"#c6c9cd"}`, borderRadius:6, padding:"6px 12px", fontSize:12, fontWeight:on?700:400, cursor:"pointer" }}>
                  <Swatch name={cName} />{cName}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ color:"#7b8087", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:8 }}>Verkefni í lista</div>
        {items.length === 0 && <div style={{ color:"#a4a9af", fontSize:13, marginBottom:8 }}>Ekkert valið ennþá</div>}
        {items.map((p) => (
          <div key={p.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, background:p.finished?"#eaf3ea":"#f7f7f8", border:`2px solid ${p.finished?"#b9d6ba":"#d8dade"}`, borderRadius:6, padding:"9px 12px", marginBottom:6 }}>
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:13, color:p.finished?"#3d6b40":"#2c3036", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.finished && "✓ "}{p.name}</div>
              <div style={{ color:"#8b9097", fontSize:11 }}>{p.subRegion || p.region}</div>
            </div>
            {!p.finished && <button onClick={() => onStartWork(p.id)} style={{ background:"#e7eefb", color:"#1565c0", border:"2px solid #a9c4e8", borderRadius:6, padding:"6px 12px", fontSize:12, fontWeight:700, cursor:"pointer", flexShrink:0 }}>▶ Byrja</button>}
          </div>
        ))}

        {merged.length > 0 && (
          <div style={{ marginTop:16 }}>
            <div style={{ color:"#7b8087", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:8 }}>Taka með · {tickedCount}/{merged.length}</div>
            {merged.map((m) => {
              const on = !!current.ticked[m.label];
              return (
                <div key={m.label} onClick={() => toggleTick(m.label)} style={{ display:"flex", alignItems:"center", gap:10, background:on?"#eaf3ea":"#f7f7f8", border:`2px solid ${on?"#b9d6ba":"#d8dade"}`, borderRadius:6, padding:"9px 12px", marginBottom:6, cursor:"pointer" }}>
                  <div style={{ width:18, height:18, borderRadius:4, border:`2px solid ${on?"#2e7d32":"#b8bcc1"}`, background:on?"#2e7d32":"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{on && <span style={{ color:"#2e7d32", fontSize:12 }}>✓</span>}</div>
                  <div style={{ minWidth:0 }}>
                    <span style={{ fontSize:13, color:on?"#3d6b40":"#2c3036", textDecoration:on?"line-through":"none" }}>{m.label}</span>
                    {m.from.length > 1 && <div style={{ color:"#a4a9af", fontSize:10 }}>{m.from.length} verkefni</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ marginTop:16, paddingTop:14, borderTop:"1px solid #dcdee1" }}>
          <div style={{ color:"#7b8087", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:8 }}>Bæta við verkefnum</div>
          {candidates.length === 0 && <div style={{ color:"#a4a9af", fontSize:13 }}>Engin virk verkefni{current.car ? ` á ${current.car}` : ""}</div>}
          {candidates.map((p) => {
            const on = current.selected.includes(p.id);
            return (
              <div key={p.id} onClick={() => toggleProject(p.id)} style={{ display:"flex", alignItems:"center", gap:10, background:on?"#eaf3ea":"#f7f7f8", border:`2px solid ${on?"#b9d6ba":"#d8dade"}`, borderRadius:8, padding:"9px 12px", marginBottom:6, cursor:"pointer" }}>
                <div style={{ width:18, height:18, borderRadius:4, border:`2px solid ${on?"#2e7d32":"#b8bcc1"}`, background:on?"#2e7d32":"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{on && <span style={{ color:"#2e7d32", fontSize:12 }}>✓</span>}</div>
                <div style={{ minWidth:0 }}>
                  <div style={{ color:"#16181c", fontSize:13 }}>{p.name}</div>
                  <div style={{ color:"#8b9097", fontSize:11 }}>{p.subRegion || p.region}{carsOf(p).length ? " · " + carsOf(p).join(" · ") : ""}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Work Mode ─────────────────────────────────────────────────────────────────
// One Log row per entry, same columns wherever it's logged from.
function logRowFor(project, location, item) {
  const timestamp = new Date().toLocaleString("en-GB", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" });
  return [timestamp, project.name, project.region + (project.subRegion ? " > " + project.subRegion : ""), carsOf(project).join(" / "), location.name,
    item.type, item.label, item.meters || item.quantity || "", item.size || "", item.code || "", item.unit || ""];
}
const fmtNum = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
// "Í dag" totals: metres, pieces and m² logged today across the whole project.
function todayTotals(project) {
  const today = new Date().toDateString();
  const t = { m:0, stk:0, m2:0 }; let n = 0;
  project.locations.forEach((l) => l.workItems.forEach((it) => {
    if (!it.timestamp || new Date(it.timestamp).toDateString() !== today) return;
    n++;
    const u = it.unit || (it.meters ? "m" : "stk");
    const v = Number(it.meters || it.quantity) || (u === "stk" ? 1 : 0);
    t[u in t ? u : "stk"] += v;
  }));
  const parts = [t.m && fmtNum(t.m) + " m", t.stk && fmtNum(t.stk) + " stk", t.m2 && fmtNum(t.m2) + " m²"].filter(Boolean);
  return { n, text: parts.join(" · ") };
}
// Seconds to take an entry back before it's sent. Tests set rml_undo_ms to 0.
const UNDO_MS = (() => { try { const v = localStorage.getItem("rml_undo_ms"); return v == null ? 6000 : Number(v); } catch { return 6000; } })();

function WorkMode({ project, onUpdate, onExit }) {
  const single = isSingleSite(project);
  const [target, setTarget] = useState(() => project.locations[project.locations.length - 1]?.id);
  const [picking, setPicking] = useState(false);
  const [toast, setToast] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showList, setShowList] = useState(false);
  const [confirmDone, setConfirmDone] = useState(false);
  const [newLocName, setNewLocName] = useState("");
  const [addrDraft, setAddrDraft] = useState(null);
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const targetLoc = project.locations.find((l) => l.id === target) || project.locations[0];
  const setLoc = (loc) => onUpdate({ ...project, locations: project.locations.map((l) => l.id === loc.id ? loc : l) });

  const addItem = (item) => {
    if (!targetLoc) return;
    item.timestamp = new Date().toISOString();
    setLoc({ ...targetLoc, workItems: [...targetLoc.workItems, item] });
    const qid = enqueue("log", logRowFor(project, targetLoc, item), UNDO_MS);
    setPicking(false);
    clearTimeout(toastTimer.current);
    setToast({ label: item.label, locId: targetLoc.id, itemId: item.id, qid, offline: !navigator.onLine });
    toastTimer.current = setTimeout(() => setToast(null), UNDO_MS);
  };
  const undo = () => {
    if (!toast) return;
    const unsent = unqueue(toast.qid);
    const loc = project.locations.find((l) => l.id === toast.locId);
    if (loc) setLoc({ ...loc, workItems: loc.workItems.filter((i) => i.id !== toast.itemId) });
    clearTimeout(toastTimer.current);
    setToast(unsent ? { undone: true } : { undone: true, late: true });
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  };
  const removeItem = (loc, id) => setLoc({ ...loc, workItems: loc.workItems.filter((i) => i.id !== id) });
  const addLocation = () => {
    if (!newLocName.trim()) return;
    const locs = project.locations.map((l) => l._auto ? { ...l, _auto: false } : l);
    const id = Date.now();
    onUpdate({ ...project, locations: [...locs, { id, name: newLocName.trim(), workItems: [], address: "" }] });
    setTarget(id); setNewLocName(""); setShowMenu(false);
  };
  const deleteLocation = (loc) => {
    if (!window.confirm(`Eyða "${loc.name}"?`)) return;
    onUpdate({ ...project, locations: project.locations.filter((l) => l.id !== loc.id) });
  };

  const today = todayTotals(project);
  const total = project.locations.reduce((n, l) => n + l.workItems.length, 0);
  const hasDrawings = (project.drawings || []).length > 0;
  const infoLoc = targetLoc;
  const hasInfo = project.notes || hasDrawings || infoLoc?.address;
  const bigBtn = { width: "100%", background: "#f2c200", color: INK, border: "none", borderRadius: 10, padding: "18px", fontSize: 20, fontWeight: 800,
    fontFamily: SIGN, letterSpacing: "0.04em", textTransform: "uppercase", cursor: "pointer", boxShadow: "0 2px 0 #c9a100" };
  const pill = (on) => ({ background: on ? INK : "#f7f7f8", color: on ? PAPER : INK, border: "2px solid " + (on ? INK : RULE), borderRadius: 8,
    padding: "10px 14px", fontSize: 15, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 });

  // The picker takes the whole screen, so the tiles are big and nothing else is in the way.
  if (picking) {
    return (
      <div style={{ minHeight: "100vh", background: "#e9eaec", fontFamily: SIGN, maxWidth: 600, margin: "0 auto", padding: "12px 12px 40px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <div style={{ fontWeight: 800, fontSize: 16, color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {project.name}{!single && targetLoc ? " › " + targetLoc.name : ""}</div>
        </div>
        <WorkItemForm onAdd={addItem} onCancel={() => setPicking(false)} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#e9eaec", color: INK, fontFamily: SIGN, maxWidth: 600, margin: "0 auto", display: "flex", flexDirection: "column" }}>
      {/* header */}
      <div style={{ padding: "14px 16px 12px", borderBottom: "1px solid #dcdee1", position: "sticky", top: 0, background: "#e9eaec", zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={onExit} style={{ background: "none", border: "2px solid #c6c9cd", borderRadius: 8, color: "#6b7076", fontSize: 15, padding: "10px 14px", cursor: "pointer", flexShrink: 0 }}>←</button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: -0.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{project.name}</div>
            <div style={{ color: "#8b9097", fontSize: 12 }}>{carsLabel(project)}</div>
            <PendingBadge compact />
          </div>
          <button onClick={() => { setShowInfo(!showInfo); setShowMenu(false); }} style={{ ...pill(showInfo), fontSize: 13, padding: "10px 12px", position: "relative" }}>
            Upplýsingar{hasInfo && !showInfo && <span style={{ position: "absolute", top: 4, right: 4, width: 8, height: 8, borderRadius: 4, background: "#1565c0" }} />}
          </button>
          <button onClick={() => { setShowMenu(!showMenu); setShowInfo(false); }} aria-label="Meira" style={{ ...pill(showMenu), fontSize: 18, padding: "8px 14px" }}>⋯</button>
        </div>

        {showInfo && (
          <div style={{ background: "#fff", border: "2px solid " + RULE, borderRadius: 8, padding: 12, marginTop: 10 }}>
            {project.notes && <div style={{ color: "#4b5057", fontSize: 14, fontStyle: "italic", lineHeight: 1.5, marginBottom: 10 }}>{project.notes}</div>}
            {hasDrawings && project.drawings.map((d) => (
              <div key={d.id} style={{ marginBottom: 6 }}>
                {d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" style={{ color: "#1565c0", fontSize: 15, fontWeight: 600, textDecoration: "none" }}>📄 {d.label}</a>
                  : <span style={{ fontSize: 15 }}>📄 {d.label}</span>}
              </div>
            ))}
            {infoLoc && (addrDraft !== null ? (
              <div style={{ marginTop: 6 }}>
                <input type="text" value={addrDraft} onChange={(e) => setAddrDraft(e.target.value)} placeholder="t.d. Ráðhústorg, Akureyri" style={{ ...inputStyle, marginBottom: 6 }} autoFocus />
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { setLoc({ ...infoLoc, address: addrDraft.trim() }); setAddrDraft(null); }} style={btnPrimary}>Vista</button>
                  <button onClick={() => setAddrDraft(null)} style={btnSecondary}>Hætta við</button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                {infoLoc.address ? <>
                  <button onClick={() => openMaps(infoLoc.address)} style={{ background: "#eaf3ea", border: "2px solid #b9d6ba", borderRadius: 8, color: "#2e7d32", fontSize: 15, fontWeight: 700, padding: "10px 16px", cursor: "pointer" }}>Rata</button>
                  <span onClick={() => setAddrDraft(infoLoc.address)} style={{ color: "#6b7076", fontSize: 13, cursor: "pointer" }}>{infoLoc.address}</span>
                </> : <button onClick={() => setAddrDraft("")} style={btnSecondary}>+ Heimilisfang</button>}
              </div>
            ))}
          </div>
        )}

        {showMenu && (
          <div style={{ background: "#fff", border: "2px solid " + RULE, borderRadius: 8, padding: 12, marginTop: 10 }}>
            <label style={labelStyle}>{single ? "Skipta upp í verkefni" : "Bæta við verkefni"}</label>
            <div style={{ display: "flex", gap: 6, marginBottom: single ? 0 : 12 }}>
              <input type="text" value={newLocName} onChange={(e) => setNewLocName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLocation()} placeholder="Nafn" style={{ ...inputStyle, flex: 1 }} />
              <button onClick={addLocation} style={btnPrimary}>Bæta við</button>
            </div>
            {!single && <>
              <label style={labelStyle}>Eyða verkefni</label>
              {project.locations.map((l) => (
                <button key={l.id} onClick={() => deleteLocation(l)} style={{ ...btnSecondary, color: "#b3261e", marginRight: 6, marginBottom: 6 }}>{l.name}</button>
              ))}
            </>}
          </div>
        )}
      </div>

      {/* body */}
      <div style={{ padding: "16px 16px 0", flex: 1 }}>
        <div style={{ background: "#fff", border: "2px solid " + RULE, borderRadius: 10, padding: "14px 16px", marginBottom: 12 }}>
          <div style={{ ...sectionLabel, margin: 0 }}>Í dag</div>
          <div style={{ fontSize: 26, fontWeight: 800, fontFamily: MONO, marginTop: 4, color: today.n ? INK : "#a4a9af" }}>{today.text || "Ekkert enn"}</div>
          {today.n > 0 && <div style={{ color: MUTED, fontSize: 13, marginTop: 2 }}>{today.n} skráning{today.n !== 1 ? "ar" : ""}</div>}
        </div>

        {total > 0 && (
          <button onClick={() => setShowList(!showList)} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#eeeff1",
            border: "none", borderRadius: 8, padding: "14px 14px", fontSize: 15, color: "#4b5057", cursor: "pointer", marginBottom: 8 }}>
            <span>Allar skráningar ({total})</span><span>{showList ? "∧" : "∨"}</span>
          </button>
        )}
        {showList && project.locations.map((loc) => loc.workItems.length > 0 && (
          <div key={loc.id} style={{ marginBottom: 10 }}>
            {!single && <div style={{ ...sectionLabel, marginBottom: 4 }}>{loc.name}</div>}
            {[...loc.workItems].reverse().map((it) => (
              <div key={it.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#f7f7f8", borderRadius: 6, padding: "8px 4px 8px 12px", marginBottom: 4 }}>
                <div>
                  <div style={{ fontSize: 15, color: INK }}>{it.label}</div>
                  {it.timestamp && <div style={{ fontSize: 11, color: "#55705a" }}>{timeAgo(it.timestamp)}</div>}
                </div>
                <button onClick={() => { if (window.confirm(`Fjarlægja "${it.label}"?`)) removeItem(loc, it.id); }} aria-label="Fjarlægja"
                  style={{ background: "none", border: "none", color: "#8b9097", fontSize: 22, padding: "4px 12px", cursor: "pointer" }}>×</button>
              </div>
            ))}
          </div>
        ))}

        <div style={{ marginTop: 24, marginBottom: 16 }}>
          {project.finished ? (
            <div style={{ color: "#2e7d32", fontSize: 14, textAlign: "center" }}>✓ Verkefnið er merkt lokið</div>
          ) : confirmDone ? (
            <div style={{ background: "#fff", border: "2px solid #a5c9a7", borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Ljúka „{project.name}"? Ertu viss?</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => { onUpdate({ ...project, finished: true }); onExit(); }} style={{ ...btnPrimary, flex: 1, background: "#2e7d32", borderColor: "#2e7d32", padding: "12px" }}>Já, ljúka</button>
                <button onClick={() => setConfirmDone(false)} style={btnSecondary}>Nei</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setConfirmDone(true)} style={{ ...btnSecondary, width: "100%", color: "#2e7d32", borderColor: "#a5c9a7", padding: "12px" }}>✓ Ljúka verkefni</button>
          )}
        </div>
      </div>

      {/* bottom bar: always within thumb reach */}
      <div style={{ position: "sticky", bottom: 0, background: "#e9eaec", borderTop: "1px solid #dcdee1", padding: "10px 16px calc(12px + env(safe-area-inset-bottom))" }}>
        {toast && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: INK, color: PAPER, borderRadius: 8, padding: "10px 6px 10px 14px", marginBottom: 8, fontSize: 15 }}>
            {toast.undone ? <span>{toast.late ? "Fjarlægt hér — var þegar komið í skjalið" : "Hætt við"}</span> : <>
              <span>✓ {toast.label}{toast.offline ? " · vistað í síma" : ""}</span>
              <button onClick={undo} style={{ background: "none", border: "2px solid #5b6068", color: "#f2c200", borderRadius: 6, padding: "8px 12px", fontSize: 14, fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>Afturkalla</button>
            </>}
          </div>
        )}
        {!single && (
          <div style={{ display: "flex", gap: 6, overflowX: "auto", marginBottom: 8, paddingBottom: 2 }}>
            {project.locations.map((l) => <button key={l.id} onClick={() => setTarget(l.id)} style={pill(l.id === targetLoc?.id)}>{l.name}</button>)}
          </div>
        )}
        <button onClick={() => targetLoc && setPicking(true)} style={bigBtn}>+ Skrá vinnu</button>
      </div>
    </div>
  );
}

// ── Edit Project Form ─────────────────────────────────────────────────────────
function EditProjectForm({ project, onSave, onCancel }) {
  const savedRegions = JSON.parse(localStorage.getItem("rml_regions")||"null") || DEFAULT_REGIONS;
  const savedSubRegions = JSON.parse(localStorage.getItem("rml_subregions")||"null") || DEFAULT_SUB_REGIONS;
  const savedCars = JSON.parse(localStorage.getItem("rml_cars")||"null") || DEFAULT_CARS;
  const [name, setName] = useState(project.name);
  const [region, setRegion] = useState(project.region || savedRegions[0]);
  const [subRegion, setSubRegion] = useState(project.subRegion || "");
  const [assignedCars, setAssignedCars] = useState(carsOf(project));
  const [client, setClient] = useState(project.client || "");
  const [projectType, setProjectType] = useState(project.projectType || "seasonal");
  const save = () => { if (!name.trim()) return; onSave({ ...project, name:name.trim(), region, subRegion, assignedCars, assignedTo:undefined, client:client.trim(), projectType, unplanned:false }); };
  return (
    <div style={{ background:"#eeeff1", border:"2px solid #c6c9cd", borderRadius:8, padding:14, marginBottom:12 }}>
      <div style={{ fontWeight:600, color:"#16181c", fontSize:13, marginBottom:12 }}>Breyta verkefni</div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Nafn verkefnis</label><input type="text" value={name} onChange={(e)=>setName(e.target.value)} style={inputStyle} /></div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Svæði</label>
        <select value={region} onChange={(e)=>{setRegion(e.target.value);setSubRegion("");}} style={selectStyle}>{savedRegions.map((r)=><option key={r}>{r}</option>)}</select>
      </div>
      {savedSubRegions[region]?.length > 0 && (
        <div style={{ marginBottom:10 }}><label style={labelStyle}>Bær</label>
          <select value={subRegion} onChange={(e)=>setSubRegion(e.target.value)} style={selectStyle}><option value="">Ekkert</option>{savedSubRegions[region].map((s)=><option key={s}>{s}</option>)}</select>
        </div>
      )}
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Úthlutað á</label>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {savedCars.filter((x) => x !== "Óúthlutað").map((cName) => {
            const on = assignedCars.includes(cName);
            return (
              <button key={cName} onClick={() => setAssignedCars(on ? assignedCars.filter((x) => x !== cName) : [...assignedCars, cName])}
                style={{ display:"inline-flex", alignItems:"center", gap:5, background:on?"#e7eefb":"#f7f7f8", color:on?"#1565c0":"#7b8087", border:`2px solid ${on?"#a9c4e8":"#c6c9cd"}`, borderRadius:6, padding:"6px 12px", fontSize:12, fontWeight:on?700:400, cursor:"pointer" }}>
                <Swatch name={cName} />{cName}
              </button>
            );
          })}
        </div>
        {assignedCars.length === 0 && <div style={{ color:"#a4a9af", fontSize:11, marginTop:5 }}>Óúthlutað</div>}
      </div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Viðskiptavinur</label>
        <input type="text" value={client} onChange={(e)=>setClient(e.target.value)} placeholder="t.d. Krónan" style={inputStyle} list="rml-clients" />
      </div>
      <div style={{ marginBottom:12 }}><label style={labelStyle}>Tegund verkefnis</label>
        <div style={{ display:"flex", gap:8 }}>
          {[{val:"seasonal",label:"Árleg verk"},{val:"oneoff",label:"Einstök verk"}].map((t) => (
            <button key={t.val} onClick={() => setProjectType(t.val)} style={{ flex:1, background:projectType===t.val?"#f2c200":"#f7f7f8", color:projectType===t.val?"#16181c":"#7b8087", border:`2px solid ${projectType===t.val?"#f2c200":"#c6c9cd"}`, borderRadius:8, padding:"8px", fontSize:12, fontWeight:projectType===t.val?700:400, cursor:"pointer" }}>{t.label}</button>
          ))}
        </div>
      </div>
      <div style={{ display:"flex", gap:8 }}><button onClick={save} style={btnPrimary}>Vista</button><button onClick={onCancel} style={btnSecondary}>Hætta við</button></div>
    </div>
  );
}

// ── Project Card ──────────────────────────────────────────────────────────────
function ProjectCard({ project, onUpdate, onDelete, onStartWork, onMoveUp, onMoveDown, isFirst, isLast }) {
  const [expanded, setExpanded] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [newLocationName, setNewLocationName] = useState("");
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [editingProject, setEditingProject] = useState(false);

  const addLocation = () => {
    if (!newLocationName.trim()) return;
    const locs = project.locations.map((l) => l._auto ? { ...l, _auto:false } : l);
    onUpdate({ ...project, locations:[...locs, { id:Date.now(), name:newLocationName.trim(), workItems:[], address:"" }] });
    setNewLocationName(""); setShowAddLocation(false);
  };
  const updateLocation = (loc) => onUpdate({ ...project, locations:project.locations.map((l) => l.id===loc.id ? loc : l) });
  const totalItems = project.locations.reduce((sum,l) => sum+l.workItems.length, 0);
  const contactCount = (project.contacts||[]).length;
  const checklist = project.checklist||[];
  const checkDone = checklist.filter((i) => i.done).length;
  const single = isSingleSite(project);
  const locSummary = single ? "" : project.locations.map((l) => l.workItems.length > 0 ? `${l.name} (${l.workItems.length})` : l.name).join(" · ");

  return (
    <div style={{ background:"#ffffff", border:project.finished?"1px solid #b9d6ba":"1px solid #d0d3d7", borderRadius:8, marginBottom:collapsed?6:12, overflow:"hidden" }}>
      <div style={{ padding:"10px 12px", display:"flex", alignItems:"center", gap:8 }}>
        <div style={{ display:"flex", flexDirection:"column", gap:2, flexShrink:0 }}>
          <button onClick={(e) => { e.stopPropagation(); onMoveUp(); }} disabled={isFirst} style={{ background:"none", border:"none", color:isFirst?"#b0b4b9":"#8b9097", cursor:isFirst?"default":"pointer", fontSize:13, padding:"1px 4px", lineHeight:1 }}>▲</button>
          <button onClick={(e) => { e.stopPropagation(); onMoveDown(); }} disabled={isLast} style={{ background:"none", border:"none", color:isLast?"#b0b4b9":"#8b9097", cursor:isLast?"default":"pointer", fontSize:13, padding:"1px 4px", lineHeight:1 }}>▼</button>
        </div>
        <div onClick={() => { if (!collapsed) setExpanded(!expanded); }} style={{ flex:1, cursor:"pointer", minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <span style={{ fontWeight:700, color:project.finished?"#3d6b40":"#16181c", fontSize:15, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{project.name}</span>
            <button onClick={(e) => { e.stopPropagation(); setExpanded(true); setEditingProject(!editingProject); }} style={{ background:"none", border:"none", color:"#a4a9af", cursor:"pointer", padding:"0 4px", flexShrink:0, fontFamily:SIGN, fontWeight:600, fontSize:11, letterSpacing:"0.06em", textTransform:"uppercase" }}>Breyta</button>
          </div>
          {collapsed ? (
            <div style={{ color:"#a4a9af", fontSize:11, marginTop:1, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
              {carsOf(project).length>0 && <span>{carsOf(project).join(" · ")} · </span>}<span>{totalItems} stk</span>{locSummary && <span> · {locSummary}</span>}
            </div>
          ) : (
            <div style={{ color:"#8b9097", fontSize:12, marginTop:2 }}>
              {project.region}{project.subRegion?" > "+project.subRegion:""}
              {carsOf(project).length?" · "+carsOf(project).join(" · "):""}
              {" · "}{totalItems} skráning{totalItems!==1?"ar":""}
              {contactCount>0?" · "+contactCount+" tengiliðir":""}
              {checklist.length>0?` · ${checkDone}/${checklist.length}`:""}
            </div>
          )}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
          {project.unplanned && <span title="Óvænt verk — vantar upplýsingar" style={{ background:"#fdf3d0", color:"#8a6d00", borderRadius:4, padding:"2px 6px", fontSize:11, fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em" }}>Óvænt</span>}
          {project.onHold && !project.finished && <span style={{ background:"#fdf3d0", color:"#8a6d00", borderRadius:4, padding:"2px 6px", fontSize:11 }}>Í bið</span>}
          {project.finished && <span style={{ background:"#dfeddf", color:"#2e7d32", borderRadius:4, padding:"2px 6px", fontSize:11 }}>Lokið</span>}
          <button onClick={(e) => { e.stopPropagation(); setCollapsed(!collapsed); setExpanded(false); }} style={{ background:"none", border:"2px solid #d0d3d7", borderRadius:6, color:"#8b9097", cursor:"pointer", fontSize:11, padding:"3px 8px" }}>{collapsed ? "▼ Opna" : "▲ Loka"}</button>
        </div>
      </div>

      {!collapsed && expanded && (
        <div style={{ padding:"0 16px 16px" }}>
          {editingProject && <EditProjectForm project={project} onSave={(updated) => { onUpdate(updated); setEditingProject(false); }} onCancel={() => setEditingProject(false)} />}
          {!project.finished && (
            <button onClick={onStartWork} style={{ background:PAINT, color:INK, border:"2px solid "+INK, borderRadius:8, padding:"14px 16px", fontSize:16, cursor:"pointer", fontWeight:700, width:"100%", marginBottom:14, fontFamily:SIGN, letterSpacing:"0.06em", textTransform:"uppercase" }}>Byrja vinnu</button>
          )}
          <NotesSection notes={project.notes} onUpdate={(notes) => onUpdate({ ...project, notes })} />
          <div style={{ borderTop:"1px solid #dcdee1", marginTop:4, marginBottom:14 }} />
          <ChecklistSection checklist={project.checklist||[]} onUpdate={(checklist) => onUpdate({ ...project, checklist })} />
          <div style={{ borderTop:"1px solid #dcdee1", marginBottom:14 }} />
          <div style={{ background:"#eaf3ea", border:"2px solid #b9d6ba", borderRadius:8, padding:"12px 14px", marginBottom:14 }}>
            <ContactSection contacts={project.contacts||[]} onUpdate={(contacts) => onUpdate({ ...project, contacts })} />
          </div>
          <DrawingsSection drawings={project.drawings||[]} onUpdate={(drawings) => onUpdate({ ...project, drawings })} />
          <div style={{ borderTop:"1px solid #dcdee1", marginBottom:12 }} />
          <CommentsSection project={project} />
          <div style={{ borderTop:"1px solid #dcdee1", marginBottom:12 }} />
          {single ? (
            <div>
              <LocationLog key={project.locations[0].id} location={project.locations[0]} project={project} onUpdate={updateLocation} hideName />
              {showAddLocation ? (
                <div style={{ display:"flex", gap:8, marginTop:8 }}>
                  <input type="text" value={newLocationName} onChange={(e) => setNewLocationName(e.target.value)} placeholder="Nafn nýs verkefnis" style={{ ...inputStyle, flex:1 }} onKeyDown={(e) => e.key==="Enter" && addLocation()} />
                  <button onClick={addLocation} style={btnPrimary}>Bæta við</button>
                  <button onClick={() => setShowAddLocation(false)} style={btnSecondary}>×</button>
                </div>
              ) : (
                <button onClick={() => setShowAddLocation(true)} style={{ ...btnSecondary, fontSize:12, marginTop:8, width:"100%" }}>+ Skipta upp í verkefni</button>
              )}
            </div>
          ) : (
            <>
            {project.locations.map((loc) => (
              <LocationLog key={loc.id} location={loc} project={project} onUpdate={updateLocation}
                onDelete={(id) => onUpdate({ ...project, locations:project.locations.filter((l) => l.id!==id) })} />
            ))}
            {showAddLocation ? (
              <div style={{ display:"flex", gap:8, marginTop:8 }}>
                <input type="text" value={newLocationName} onChange={(e) => setNewLocationName(e.target.value)} placeholder="Nafn verkefnis" style={{ ...inputStyle, flex:1 }} onKeyDown={(e) => e.key==="Enter" && addLocation()} />
                <button onClick={addLocation} style={btnPrimary}>Bæta við</button>
                <button onClick={() => setShowAddLocation(false)} style={btnSecondary}>×</button>
              </div>
            ) : (
              <button onClick={() => setShowAddLocation(true)} style={{ ...btnSecondary, fontSize:12, marginTop:4 }}>+ Bæta við verkefni</button>
            )}
            </>
          )}
          <div style={{ display:"flex", gap:8, marginTop:14, paddingTop:14, borderTop:"1px solid #d8dade" }}>
            <button onClick={() => onUpdate({ ...project, finished:!project.finished })} style={project.finished?btnSecondary:btnSuccess}>{project.finished?"Enduropna":"Merkja lokið"}</button>
            <button onClick={() => onUpdate({ ...project, onHold:!project.onHold })} style={{ ...btnSecondary, color:project.onHold?"#8a6d00":"#6b7076", borderColor:project.onHold?"#e0c65a":"#c6c9cd" }}>{project.onHold?"Taka úr bið":"Setja í bið"}</button>
            <button onClick={() => { if (window.confirm("Ertu viss um að þú viljir eyða þessu verkefni?")) onDelete(project.id); }} style={{ ...btnSecondary, color:"#b3261e" }}>Eyða</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── New Project Form ──────────────────────────────────────────────────────────
function NewProjectForm({ onAdd, onCancel }) {
  const savedRegions = JSON.parse(localStorage.getItem("rml_regions")||"null") || DEFAULT_REGIONS;
  const savedSubRegions = JSON.parse(localStorage.getItem("rml_subregions")||"null") || DEFAULT_SUB_REGIONS;
  const savedCars = JSON.parse(localStorage.getItem("rml_cars")||"null") || DEFAULT_CARS;
  const [name, setName] = useState("");
  const [region, setRegion] = useState(savedRegions[0]);
  const [subRegion, setSubRegion] = useState("");
  const [assignedCars, setAssignedCars] = useState([]);
  const [client, setClient] = useState("");
  const [notes, setNotes] = useState("");
  const [projectType, setProjectType] = useState("seasonal");
  const handleAdd = () => {
    if (!name.trim()) return;
    onAdd({ id:Date.now(), name:name.trim(), region, subRegion, assignedCars, client:client.trim(), notes, finished:false, onHold:false, drawings:[], locations:[{ id:Date.now()+1, name:name.trim(), workItems:[], address:"", _auto:true }], contacts:[], checklist:[], projectType });
  };
  return (
    <div style={{ background:"#ffffff", border:"2px solid #c6c9cd", borderRadius:8, padding:16, marginBottom:16 }}>
      <div style={{ fontWeight:700, color:"#16181c", marginBottom:14 }}>Nýtt verkefni</div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Nafn verkefnis</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="t.d. Akureyri Bílastæðasjóður" style={inputStyle} /></div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Svæði</label>
        <select value={region} onChange={(e) => { setRegion(e.target.value); setSubRegion(""); }} style={selectStyle}>{savedRegions.map((r) => <option key={r}>{r}</option>)}</select>
      </div>
      {savedSubRegions[region]?.length > 0 && (
        <div style={{ marginBottom:10 }}><label style={labelStyle}>Bær</label>
          <select value={subRegion} onChange={(e) => setSubRegion(e.target.value)} style={selectStyle}><option value="">Ekkert</option>{savedSubRegions[region].map((s) => <option key={s}>{s}</option>)}</select>
        </div>
      )}
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Úthlutað á</label>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {savedCars.filter((x) => x !== "Óúthlutað").map((cName) => {
            const on = assignedCars.includes(cName);
            return (
              <button key={cName} onClick={() => setAssignedCars(on ? assignedCars.filter((x) => x !== cName) : [...assignedCars, cName])}
                style={{ display:"inline-flex", alignItems:"center", gap:5, background:on?"#e7eefb":"#f7f7f8", color:on?"#1565c0":"#7b8087", border:`2px solid ${on?"#a9c4e8":"#c6c9cd"}`, borderRadius:6, padding:"6px 12px", fontSize:12, fontWeight:on?700:400, cursor:"pointer" }}>
                <Swatch name={cName} />{cName}
              </button>
            );
          })}
        </div>
        {assignedCars.length === 0 && <div style={{ color:"#a4a9af", fontSize:11, marginTop:5 }}>Óúthlutað</div>}
      </div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Viðskiptavinur (valkvæmt)</label>
        <input type="text" value={client} onChange={(e) => setClient(e.target.value)} placeholder="t.d. Krónan" style={inputStyle} list="rml-clients" />
      </div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Tegund verkefnis</label>
        <div style={{ display:"flex", gap:8 }}>
          {[{val:"seasonal",label:"Árleg verk"},{val:"oneoff",label:"Einstök verk"}].map((t) => (
            <button key={t.val} onClick={() => setProjectType(t.val)} style={{ flex:1, background:projectType===t.val?"#f2c200":"#f7f7f8", color:projectType===t.val?"#16181c":"#7b8087", border:`2px solid ${projectType===t.val?"#f2c200":"#c6c9cd"}`, borderRadius:8, padding:"8px", fontSize:13, fontWeight:projectType===t.val?700:400, cursor:"pointer" }}>{t.label}</button>
          ))}
        </div>
      </div>
      <div style={{ marginBottom:14 }}><label style={labelStyle}>Verklýsing</label><textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Sérstakar leiðbeiningar…" style={{ ...inputStyle, height:70, resize:"vertical" }} /></div>
      <div style={{ display:"flex", gap:8 }}><button onClick={handleAdd} style={btnPrimary}>Búa til verkefni</button><button onClick={onCancel} style={btnSecondary}>Hætta við</button></div>
    </div>
  );
}

// ── Quick job (unplanned walk-up work) ────────────────────────────────────────
// Minimum needed on the spot: what it's called, who to bill. Everything else
// the office can fill in later — the project is flagged so it's easy to find.
function QuickJobForm({ onAdd, onCancel }) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [kennitala, setKennitala] = useState("");
  const [town, setTown] = useState("");
  // optional second contact, for when the site person isn't the one being billed
  const [showSite, setShowSite] = useState(false);
  const [siteName, setSiteName] = useState("");
  const [sitePhone, setSitePhone] = useState("");

  const onKt = (v) => {
    const d = v.replace(/\D/g, "").slice(0, 10);
    setKennitala(d.length > 6 ? d.slice(0,6) + "-" + d.slice(6) : d);
  };
  const ktDigits = kennitala.replace(/\D/g, "").length;
  const ktIncomplete = ktDigits > 0 && ktDigits < 10;

  const create = () => {
    if (!name.trim()) return;
    const id = Date.now();
    const list = [];
    if (contact.trim() || phone.trim() || email.trim() || kennitala.trim()) {
      list.push({ id:id+2, kind:"billing", name:contact.trim(), phone:phone.trim(),
                  email:email.trim(), kennitala:kennitala.trim(), role:"Verkkaupi" });
    }
    if (siteName.trim() || sitePhone.trim()) {
      list.push({ id:id+3, kind:"site", name:siteName.trim(), phone:sitePhone.trim(),
                  email:"", kennitala:"", role:"Á staðnum" });
    }
    onAdd({
      id, name:name.trim(),
      region:"", subRegion:town.trim(), assignedCars:[], client:contact.trim(),
      notes:"", finished:false, onHold:false, unplanned:true,
      drawings:[], contacts:list, checklist:[], projectType:"oneoff",
      locations:[{ id:id+1, name:name.trim(), workItems:[], address:"", _auto:true }],
    });
  };

  return (
    <div style={{ background:"#ffffff", border:"2px solid #e0c65a", borderRadius:8, padding:16, marginBottom:16 }}>
      <div style={{ fontWeight:700, color:"#8a6d00", marginBottom:4 }}>Óvænt verk</div>
      <div style={{ color:"#7b8087", fontSize:12, marginBottom:14, lineHeight:1.5 }}>
        Bara það sem þarf til að rukka. Restina má fylla inn seinna.
      </div>

      <div style={{ marginBottom:10 }}><label style={labelStyle}>Heiti verks</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="t.d. Bílastæði Hafnarbraut 12" style={inputStyle} autoFocus />
      </div>

      <div style={{ color:"#8a6d00", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, margin:"14px 0 8px" }}>Reikningur sendist á</div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Nafn eða fyrirtæki</label>
        <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="t.d. Húsfélag Hafnarbraut 12" style={inputStyle} />
      </div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Kennitala</label>
        <input type="text" inputMode="numeric" value={kennitala} onChange={(e) => onKt(e.target.value)} placeholder="123456-7890"
          style={{ ...inputStyle, borderColor: ktIncomplete ? "#e0c65a" : "#c6c9cd", letterSpacing:0.5 }} />
        {ktIncomplete && <div style={{ color:"#8a6d00", fontSize:11, marginTop:4 }}>Kennitala er 10 tölustafir</div>}
      </div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Símanúmer</label>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="t.d. 555 1234" style={inputStyle} />
      </div>
      <div style={{ marginBottom:10 }}><label style={labelStyle}>Netfang</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="t.d. nafn@fyrirtaeki.is" style={inputStyle} />
      </div>

      {showSite ? (
        <div style={{ borderTop:"1px solid #d8dade", marginTop:14, paddingTop:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
            <div style={{ color:"#2e7d32", fontSize:11, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5 }}>Tengiliður á staðnum</div>
            <button onClick={() => { setShowSite(false); setSiteName(""); setSitePhone(""); }} style={{ background:"none", border:"none", color:"#8b9097", fontSize:12, cursor:"pointer" }}>Fjarlægja</button>
          </div>
          <div style={{ marginBottom:8 }}><input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="Nafn" style={inputStyle} /></div>
          <div style={{ marginBottom:10 }}><input type="tel" value={sitePhone} onChange={(e) => setSitePhone(e.target.value)} placeholder="Símanúmer" style={inputStyle} /></div>
        </div>
      ) : (
        <button onClick={() => setShowSite(true)} style={{ ...btnSecondary, fontSize:12, padding:"6px 12px", width:"100%", marginBottom:10 }}>
          + Annar tengiliður á staðnum
        </button>
      )}

      <div style={{ marginBottom:14 }}><label style={labelStyle}>Bær (valkvæmt)</label>
        <input type="text" value={town} onChange={(e) => setTown(e.target.value)} placeholder="t.d. Akureyri" style={inputStyle} />
      </div>

      <div style={{ display:"flex", gap:8 }}>
        <button onClick={create} style={{ ...btnPrimary, flex:1, padding:"11px" }}>Stofna og byrja að skrá →</button>
        <button onClick={onCancel} style={btnSecondary}>Hætta við</button>
      </div>
    </div>
  );
}

// ── Staðlar / reference crib sheet ────────────────────────────────────────────
// Values are the company's own — seeded only from what Jón confirmed or what the
// app already holds. Everything else is entered by the user.
const REF_KEY = "rml_reference";
const REF_SEED = [
  { id:1, cat:"Stæði", name:"Venjulegt stæði",      value:"2,5 × 5,0 m", note:"" },
  { id:2, cat:"Stæði", name:"Hreyfihamlaðir",       value:"3,8 m breitt", note:"" },
  { id:3, cat:"Staðsetning", name:"Blár ferningur undir stencil", value:"— staðfesta —", note:"Fjarlægð frá afturkanti stæðis" },
  { id:4, cat:"Gangbrautir", name:"Stærðir",        value:"50×300 · 50×250 · 50×240 · 50×200 · 50×120 cm", note:"" },
  { id:5, cat:"Línubreidd", name:"Mössun / fræsun", value:"10 · 15 · 20 · 30 cm", note:"" },
];
const REF_CATS = ["Stæði","Staðsetning","Línubreidd","Gangbrautir","Spíss","Annað"];

function loadRef() {
  try { const r = JSON.parse(localStorage.getItem(REF_KEY)); if (Array.isArray(r)) return r; } catch {}
  return REF_SEED;
}

function ReferenceTable() {
  const [rows, setRows] = useState(() => loadRef());
  const [cat, setCat] = useState(REF_CATS[0]);
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");

  const save = (next) => { setRows(next); localStorage.setItem(REF_KEY, JSON.stringify(next)); };
  const add = () => {
    if (!name.trim() || !value.trim()) return;
    save([...rows, { id:Date.now(), cat, name:name.trim(), value:value.trim(), note:note.trim() }]);
    setName(""); setValue(""); setNote(""); setAdding(false);
  };
  const remove = (id) => save(rows.filter((r) => r.id !== id));

  const ql = q.trim().toLowerCase();
  const shown = rows.filter((r) => !ql || (r.name+" "+r.value+" "+(r.note||"")+" "+r.cat).toLowerCase().includes(ql));
  const cats = REF_CATS.filter((k) => shown.some((r) => r.cat === k))
    .concat([...new Set(shown.map((r) => r.cat))].filter((k) => !REF_CATS.includes(k)));

  return (
    <div style={{ padding:"4px 0 0" }}>
      <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Leita…"
        style={{ ...inputStyle, marginBottom:14, fontFamily:MONO, fontSize:14 }} />

      {shown.length === 0 && <div style={{ color:MUTED, fontSize:14, padding:"16px 0" }}>Ekkert fannst</div>}

      {cats.map((k) => (
        <div key={k} style={{ marginBottom:18 }}>
          <div style={{ ...sectionLabel, marginBottom:8 }}>{k}</div>
          {shown.filter((r) => r.cat === k).map((r) => (
            <div key={r.id} style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:12,
              padding:"9px 0", borderBottom:"1px solid "+RULE }}>
              <div style={{ minWidth:0 }}>
                <div style={{ fontSize:15, fontWeight:600, color:INK }}>{r.name}</div>
                {r.note && <div style={{ fontSize:12, color:MUTED, marginTop:2 }}>{r.note}</div>}
              </div>
              <div style={{ display:"flex", alignItems:"baseline", gap:8, flexShrink:0 }}>
                <span style={{ fontFamily:MONO, fontSize:15, fontWeight:600,
                  color: r.value.includes("staðfesta") ? "#8a6d00" : INK, whiteSpace:"nowrap" }}>{r.value}</span>
                <button onClick={() => remove(r.id)} style={{ background:"none", border:"none", color:"#c6c9cd", cursor:"pointer", fontSize:15, padding:"0 2px" }}>×</button>
              </div>
            </div>
          ))}
        </div>
      ))}

      {adding ? (
        <div style={{ background:"#f7f7f8", border:"2px solid "+RULE, borderRadius:8, padding:12, marginTop:6 }}>
          <div style={{ marginBottom:8 }}><label style={labelStyle}>Flokkur</label>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {REF_CATS.map((k) => (
                <button key={k} onClick={() => setCat(k)} style={{ background:cat===k?INK:"transparent", color:cat===k?PAPER:MUTED,
                  border:`2px solid ${cat===k?INK:RULE}`, borderRadius:6, padding:"5px 12px", fontSize:12, cursor:"pointer",
                  fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>{k}</button>
              ))}
            </div>
          </div>
          <div style={{ marginBottom:8 }}><label style={labelStyle}>Heiti</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="t.d. Blár ferningur undir stencil" style={inputStyle} />
          </div>
          <div style={{ marginBottom:8 }}><label style={labelStyle}>Gildi</label>
            <input type="text" value={value} onChange={(e) => setValue(e.target.value)} placeholder="t.d. 30 cm frá afturkanti" style={{ ...inputStyle, fontFamily:MONO }} />
          </div>
          <div style={{ marginBottom:10 }}><label style={labelStyle}>Athugasemd (valkvæmt)</label>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="t.d. mælt frá afturkanti stæðis" style={inputStyle} />
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={add} style={btnPrimary}>Bæta við</button>
            <button onClick={() => setAdding(false)} style={btnSecondary}>Hætta við</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} style={{ ...btnSecondary, width:"100%", marginTop:4 }}>+ Bæta við staðli</button>
      )}

      <div style={{ color:MUTED, fontSize:11, marginTop:14, lineHeight:1.5 }}>
        Þessi listi er ykkar eigin — staðfestið gildin áður en þau eru notuð.
      </div>
    </div>
  );
}

// ── Stæðabil / stall spacing calculator ───────────────────────────────────────
/**
 * StallLayout — stall spacing for square and angled parking.
 *
 * Angled geometry (matches the Graco Angle Calc screen):
 *   dot spacing along curb   d = w / sin(angle)
 *   offset                   o = depth / tan(angle)
 *   stall line length        L = depth / sin(angle)
 *   for n stalls:            bay = n*d + o
 *
 * Drop-in: single file, no deps beyond React.
 */

const SL_INK = "#16181c";
const SL_PAPER = "#e9eaec";
const SL_CARD = "#f7f7f8";
const SL_RULE = "#c6c9cd";
const SL_PAINT = "#f2c200";
const SL_MUTED = "#6b7076";

const sl_mono = "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace";
const sl_sign = "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif";

const sl_parseNum = (s) => {
  const v = parseFloat(String(s).replace(",", "."));
  return Number.isFinite(v) ? v : null;
};
const sl_fmt = (n, d = 2) =>
  n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const sl_rad = (deg) => (deg * Math.PI) / 180;

function StallLayout({ onClose }) {
  const [bayRaw, setBayRaw] = useState("38,43");
  const [angleRaw, setAngleRaw] = useState("90");
  const [mode, setMode] = useState("even"); // even | width
  const [countRaw, setCountRaw] = useState("15");
  const [widthRaw, setWidthRaw] = useState("2,5");
  const [depthRaw, setDepthRaw] = useState("5,0");
  const [offsetAtStart, setOffsetAtStart] = useState(false);
  const [markEnds, setMarkEnds] = useState(true);
  const [placed, setPlaced] = useState([]);
  const [view, setView] = useState("walk");

  const bay = sl_parseNum(bayRaw);
  const angle = sl_parseNum(angleRaw);
  const count = sl_parseNum(countRaw);
  const width = sl_parseNum(widthRaw);
  const depth = sl_parseNum(depthRaw);
  const angled = angle !== null && angle < 89.95;

  const calc = useMemo(() => {
    if (!(bay > 0) || !(angle > 0 && angle <= 90)) return null;
    if (!(depth > 0)) return null;

    const s = Math.sin(sl_rad(angle));
    const c = Math.cos(sl_rad(angle));
    const offset = angle >= 89.95 ? 0 : depth / Math.tan(sl_rad(angle));
    const lineLen = depth / s;
    const run = bay - offset;
    if (run <= 0) return { error: "The bay is shorter than the offset." };

    let n, d;
    if (mode === "even") {
      if (!(count >= 1 && Number.isInteger(count))) return null;
      n = count;
      d = run / n;
    } else {
      if (!(width > 0)) return null;
      d = width / s;
      n = Math.floor(run / d + 1e-9);
      if (n < 1) return { error: "Not even one stall fits in that bay." };
    }

    const base = offsetAtStart ? offset : 0;
    const all = Array.from({ length: n + 1 }, (_, i) => base + i * d);
    return {
      n,
      d,
      offset,
      lineLen,
      run,
      effWidth: d * s,
      leftover: run - n * d,
      offset2m: angled ? 2 * Math.tan(sl_rad(angle)) : null,
      dots: markEnds ? all : all.slice(1, -1),
    };
  }, [bay, angle, mode, count, width, depth, markEnds, angled, offsetAtStart]);

  const dots = calc && !calc.error ? calc.dots : [];

  useEffect(() => {
    setPlaced(new Array(dots.length).fill(false));
  }, [dots.length, bay, angle, count, width, depth, markEnds, mode, offsetAtStart]);

  const nextIdx = placed.findIndex((p) => !p);
  const current = nextIdx === -1 ? dots.length - 1 : nextIdx;
  const doneCount = placed.filter(Boolean).length;

  const toggle = (i) => setPlaced((p) => p.map((v, j) => (j === i ? !v : v)));
  const stepBack = () => {
    const last = placed.lastIndexOf(true);
    if (last >= 0) toggle(last);
  };
  const reset = () => setPlaced(new Array(dots.length).fill(false));

  return (
    <div
      style={{
        background: SL_PAPER,
        color: SL_INK,
        minHeight: "100%",
        fontFamily: sl_sign,
        padding: "18px 16px 28px",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        .sl-btn { transition: transform .08s ease, background .15s ease; }
        .sl-btn:active { transform: translateY(1px); }
        .sl-row:focus-visible, .sl-btn:focus-visible { outline: 3px solid ${SL_INK}; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .sl-btn { transition: none; } }
      `}</style>

      <header style={{ marginBottom: 16, display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div>
        <div style={sl_eyebrow}>Vegmerkingar · útsetning</div>
        <h1
          style={{
            fontSize: 30,
            lineHeight: 1,
            margin: "4px 0 0",
            fontWeight: 700,
            letterSpacing: "-0.01em",
            textTransform: "uppercase",
          }}
        >
          Stæðabil
        </h1>
        </div>
        <button onClick={onClose} style={{ background:"none", border:"none", color:SL_MUTED, fontSize:22, cursor:"pointer", lineHeight:1 }}>×</button>
      </header>

      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <SL_Field label="Bay length (m)" value={bayRaw} onChange={setBayRaw} />
        <SL_Field label="Angle (°)" value={angleRaw} onChange={setAngleRaw} width={92} />
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
        {[90, 60, 45, 40, 30].map((a) => (
          <button
            key={a}
            className="sl-btn"
            onClick={() => setAngleRaw(String(a))}
            style={{
              background: String(a) === angleRaw ? SL_INK : "transparent",
              color: String(a) === angleRaw ? SL_PAPER : SL_MUTED,
              border: `2px solid ${String(a) === angleRaw ? SL_INK : SL_RULE}`,
              borderRadius: 6,
              padding: "4px 12px",
              fontFamily: sl_mono,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            {a}°
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <SL_Tab active={mode === "even"} onClick={() => setMode("even")}>
          Fit N stalls
        </SL_Tab>
        <SL_Tab active={mode === "width"} onClick={() => setMode("width")}>
          Fixed width
        </SL_Tab>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        {mode === "even" ? (
          <SL_Field label="Stalls" value={countRaw} onChange={setCountRaw} />
        ) : (
          <SL_Field label="Stall width (m)" value={widthRaw} onChange={setWidthRaw} />
        )}
        <SL_Field label="Bay depth (m)" value={depthRaw} onChange={setDepthRaw} />
      </div>

      {angled && (
        <button
          className="sl-btn"
          onClick={() => setOffsetAtStart((v) => !v)}
          style={{
            width: "100%",
            textAlign: "left",
            background: "transparent",
            color: SL_INK,
            border: `2px solid ${SL_RULE}`,
            borderRadius: 6,
            padding: "10px 12px",
            fontFamily: sl_sign,
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            cursor: "pointer",
            marginBottom: 8,
          }}
        >
          {offsetAtStart
            ? "First dot offset in from the start"
            : "First dot on the start point"}
        </button>
      )}

      <button
        className="sl-btn"
        onClick={() => setMarkEnds((v) => !v)}
        style={{
          width: "100%",
          textAlign: "left",
          background: markEnds ? SL_INK : "transparent",
          color: markEnds ? SL_PAPER : SL_MUTED,
          border: `2px solid ${markEnds ? SL_INK : SL_RULE}`,
          borderRadius: 6,
          padding: "10px 12px",
          fontFamily: sl_sign,
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          cursor: "pointer",
          marginBottom: 16,
        }}
      >
        {markEnds ? "Marking both end lines" : "End lines already there"}
      </button>

      {!calc ? (
        <p style={{ color: SL_MUTED, fontSize: 15 }}>
          Fill in bay length, angle, stall length, and either a stall count or a
          fixed width.
        </p>
      ) : calc.error ? (
        <p style={{ color: SL_INK, fontSize: 15, fontWeight: 600 }}>{calc.error}</p>
      ) : (
        <>
          <div
            style={{
              background: SL_CARD,
              border: `2px solid ${SL_INK}`,
              borderRadius: 8,
              padding: "12px 14px",
              marginBottom: 14,
            }}
          >
            <SL_Stat label="Dot to dot along curb" value={`${sl_fmt(calc.d, 3)} m`} big />
            <SL_Stat
              label={mode === "even" ? "True stall width" : "Stalls that fit"}
              value={
                mode === "even" ? `${sl_fmt(calc.effWidth, 3)} m` : String(calc.n)
              }
            />
            {angled && (
              <>
                <SL_Stat label="Offset" value={`${sl_fmt(calc.offset)} m`} />
                <SL_Stat label="Stall line length" value={`${sl_fmt(calc.lineLen)} m`} />
                <SL_Stat
                  label="Angle set-out: 2,00 m along curb, then"
                  value={`${sl_fmt(calc.offset2m)} m out`}
                />
              </>
            )}
            {mode === "width" && calc.leftover > 0.005 && (
              <SL_Stat label="Left over" value={`${sl_fmt(calc.leftover)} m`} />
            )}
          </div>

          <SL_PlanStrip
            dots={dots}
            span={calc.n * calc.d + calc.offset}
            placed={placed}
            current={current}
          />

          <div style={{ display: "flex", gap: 8, margin: "16px 0 12px" }}>
            <SL_Tab active={view === "walk"} onClick={() => setView("walk")}>
              Walk
            </SL_Tab>
            <SL_Tab active={view === "list"} onClick={() => setView("list")}>
              All dots
            </SL_Tab>
            <button
              className="sl-btn"
              onClick={reset}
              style={{
                marginLeft: "auto",
                background: "transparent",
                border: "none",
                color: SL_MUTED,
                fontFamily: sl_sign,
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Reset
            </button>
          </div>

          {view === "walk" ? (
            <SL_WalkView
              dots={dots}
              placed={placed}
              current={current}
              doneCount={doneCount}
              onPlace={() => toggle(current)}
              onBack={stepBack}
            />
          ) : (
            <SL_ListView dots={dots} placed={placed} onToggle={toggle} />
          )}
        </>
      )}
    </div>
  );
}

const sl_eyebrow = {
  fontSize: 11,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: SL_MUTED,
  fontWeight: 600,
};

function SL_Stat({ label, value, big }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: 12,
        padding: big ? "0 0 8px" : "6px 0 0",
        borderBottom: big ? `1px solid ${SL_RULE}` : "none",
      }}
    >
      <span style={{ ...sl_eyebrow, fontSize: big ? 11 : 10 }}>{label}</span>
      <span
        style={{
          fontFamily: sl_mono,
          fontSize: big ? 26 : 16,
          fontWeight: 600,
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </span>
    </div>
  );
}

function SL_Field({ label, value, onChange, width }) {
  return (
    <label style={{ flex: width ? "0 0 auto" : 1, width }}>
      <span style={{ ...sl_eyebrow, display: "block", marginBottom: 4 }}>{label}</span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: "100%",
          boxSizing: "border-box",
          fontFamily: sl_mono,
          fontSize: 24,
          fontWeight: 600,
          color: SL_INK,
          background: SL_CARD,
          border: `2px solid ${SL_RULE}`,
          borderRadius: 6,
          padding: "8px 10px",
        }}
      />
    </label>
  );
}

function SL_Tab({ active, onClick, children }) {
  return (
    <button
      className="sl-btn"
      onClick={onClick}
      style={{
        background: active ? SL_INK : "transparent",
        color: active ? SL_PAPER : SL_MUTED,
        border: `2px solid ${active ? SL_INK : SL_RULE}`,
        borderRadius: 6,
        padding: "6px 14px",
        fontFamily: sl_sign,
        fontSize: 14,
        fontWeight: 600,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

function SL_PlanStrip({ dots, span, placed, current }) {
  return (
    <div
      style={{
        position: "relative",
        height: 46,
        background: SL_CARD,
        border: `2px solid ${SL_INK}`,
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      {dots.map((d, i) => {
        const pct = span > 0 ? (d / span) * 100 : 0;
        const isCurrent = i === current && !placed[i];
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${pct}%`,
              top: 6,
              bottom: 6,
              width: 3,
              marginLeft: -1.5,
              background: placed[i] ? SL_PAINT : isCurrent ? SL_INK : SL_RULE,
              boxShadow: isCurrent ? `0 0 0 3px ${SL_PAINT}` : "none",
            }}
          />
        );
      })}
    </div>
  );
}

function SL_WalkView({ dots, placed, current, doneCount, onPlace, onBack }) {
  const target = dots[current];
  const prev = current > 0 ? dots[current - 1] : null;
  const allDone = doneCount === dots.length;
  if (!dots.length) return null;

  return (
    <div>
      <div
        style={{
          background: allDone ? SL_PAINT : SL_INK,
          color: allDone ? SL_INK : SL_PAPER,
          borderRadius: 10,
          padding: "18px 16px 16px",
        }}
      >
        <div style={{ ...sl_eyebrow, color: "inherit", opacity: 0.75 }}>
          {allDone
            ? "All dots placed"
            : `Dot ${current + 1} of ${dots.length} — walk the wheel to`}
        </div>
        <div
          style={{
            fontFamily: sl_mono,
            fontSize: 58,
            lineHeight: 1,
            fontWeight: 600,
            margin: "6px 0 2px",
            letterSpacing: "-0.02em",
          }}
        >
          {sl_fmt(target)}
          <span style={{ fontSize: 24, opacity: 0.6 }}> m</span>
        </div>
        {prev !== null && (
          <div style={{ fontFamily: sl_mono, fontSize: 14, opacity: 0.7 }}>
            {sl_fmt(target - prev)} m from the last dot
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button
          className="sl-btn"
          onClick={onBack}
          disabled={doneCount === 0}
          style={{
            flex: "0 0 96px",
            background: "transparent",
            border: `2px solid ${SL_RULE}`,
            borderRadius: 8,
            padding: "16px 0",
            color: doneCount === 0 ? SL_RULE : SL_INK,
            fontFamily: sl_sign,
            fontSize: 17,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            cursor: doneCount === 0 ? "default" : "pointer",
          }}
        >
          Back
        </button>
        <button
          className="sl-btn"
          onClick={onPlace}
          disabled={allDone}
          style={{
            flex: 1,
            background: allDone ? SL_RULE : SL_PAINT,
            border: `2px solid ${SL_INK}`,
            borderRadius: 8,
            padding: "16px 0",
            color: SL_INK,
            fontFamily: sl_sign,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            cursor: allDone ? "default" : "pointer",
          }}
        >
          Dot placed
        </button>
      </div>
    </div>
  );
}

function SL_ListView({ dots, placed, onToggle }) {
  // A 10 m tape can't measure cumulative distances — "milli marka" gives the gap
  // from the previous mark instead, so you reset the tape at every dot.
  const [mode, setMode] = useState(() => localStorage.getItem("sl_measure") || "cum");
  const pick = (m) => { setMode(m); localStorage.setItem("sl_measure", m); };
  const gapOf = (i) => (i === 0 ? dots[0] : dots[i] - dots[i - 1]);

  return (
    <div>
      <div style={{ display:"flex", gap:6, marginBottom:12 }}>
        {[{v:"cum", l:"Frá byrjun"}, {v:"inc", l:"Milli marka"}].map((o) => (
          <button key={o.v} onClick={() => pick(o.v)} style={{
            flex:1, background: mode===o.v ? SL_INK : "transparent",
            color: mode===o.v ? SL_PAPER : SL_MUTED,
            border:`2px solid ${mode===o.v ? SL_INK : SL_RULE}`, borderRadius:6,
            padding:"7px 10px", fontSize:12, cursor:"pointer",
            fontFamily: sl_sign, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase",
          }}>{o.l}</button>
        ))}
      </div>

      <ul style={{ listStyle:"none", margin:0, padding:0 }}>
        {dots.map((d, i) => {
          const primary   = mode === "cum" ? d : gapOf(i);
          const secondary = mode === "cum" ? gapOf(i) : d;
          return (
            <li key={i}>
              <button
                className="sl-btn sl-row"
                onClick={() => onToggle(i)}
                style={{
                  width:"100%", display:"flex", alignItems:"center", gap:12,
                  background: placed[i] ? SL_PAINT : "transparent",
                  border:"none", borderBottom:`1px solid ${SL_RULE}`,
                  padding:"12px 8px", cursor:"pointer", textAlign:"left",
                }}
              >
                <span style={{ fontFamily: sl_mono, fontSize:13, color:SL_MUTED, width:24 }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span style={{
                  fontFamily: sl_mono, fontSize:24, fontWeight:600, color:SL_INK,
                  textDecoration: placed[i] ? "line-through" : "none",
                }}>
                  {sl_fmt(primary)} m
                </span>
                <span style={{ marginLeft:"auto", fontFamily: sl_mono, fontSize:12, color:SL_MUTED }}>
                  {mode === "cum" ? "+" : ""}{sl_fmt(secondary)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div style={{ color:SL_MUTED, fontSize:11, marginTop:10, lineHeight:1.5 }}>
        {mode === "cum"
          ? "Stór tala: frá byrjun. Lítil tala: bil frá síðasta marki."
          : "Stór tala: bil frá síðasta marki — núllstilltu málbandið við hvert mark. Lítil tala: frá byrjun."}
      </div>
    </div>
  );
}

// ── Listar panel ──────────────────────────────────────────────────────────────
function ListsPanel({ projects, carFilter, onClose, onStartWork, onChange }) {
  const [tab, setTab] = useState(() => localStorage.getItem("rml_listtab") || "work");
  const pick = (t) => { setTab(t); localStorage.setItem("rml_listtab", t); };
  const tabs = [{ v:"work", l:"Verk" }, { v:"mine", l:"Minn listi" }];
  return (
    <div style={{ background:"#ffffff", border:"2px solid "+RULE, borderRadius:8, marginBottom:16, overflow:"hidden" }}>
      <div style={{ padding:"14px 16px 0", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ display:"flex", gap:6 }}>
          {tabs.map((t) => (
            <button key={t.v} onClick={() => pick(t.v)} style={{ background:tab===t.v?INK:"transparent", color:tab===t.v?PAPER:MUTED,
              border:`2px solid ${tab===t.v?INK:RULE}`, borderRadius:6, padding:"6px 14px", fontSize:13, cursor:"pointer",
              fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>{t.l}</button>
          ))}
        </div>
        <button onClick={onClose} style={{ background:"none", border:"none", color:MUTED, fontSize:20, cursor:"pointer" }}>×</button>
      </div>
      <div style={{ padding:"14px 16px 18px" }}>
        {tab === "work"
          ? <ListsView bare projects={projects} carFilter={carFilter} onStartWork={onStartWork} onChange={onChange} onClose={onClose} />
          : <PrivateChecklist bare onClose={onClose} />}
      </div>
    </div>
  );
}

// ── Tól panel ─────────────────────────────────────────────────────────────────
function ToolsPanel({ onClose }) {
  const [tab, setTab] = useState(() => localStorage.getItem("rml_tooltab") || "ref");
  const pick = (t) => { setTab(t); localStorage.setItem("rml_tooltab", t); };
  const tabs = [{ v:"ref", l:"Staðlar" }, { v:"calc", l:"Stæðabil" }];
  return (
    <div style={{ background:"#ffffff", border:"2px solid "+RULE, borderRadius:8, marginBottom:16, overflow:"hidden" }}>
      <div style={{ padding:"14px 16px 0", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ display:"flex", gap:6 }}>
          {tabs.map((t) => (
            <button key={t.v} onClick={() => pick(t.v)} style={{ background:tab===t.v?INK:"transparent", color:tab===t.v?PAPER:MUTED,
              border:`2px solid ${tab===t.v?INK:RULE}`, borderRadius:6, padding:"6px 14px", fontSize:13, cursor:"pointer",
              fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>{t.l}</button>
          ))}
        </div>
        {tab === "ref" && <button onClick={onClose} style={{ background:"none", border:"none", color:MUTED, fontSize:20, cursor:"pointer" }}>×</button>}
      </div>
      {tab === "ref"
        ? <div style={{ padding:"14px 16px 18px" }}><ReferenceTable /></div>
        : <StallLayout onClose={onClose} />}
    </div>
  );
}

// ── New Season Modal ──────────────────────────────────────────────────────────
function NewSeasonModal({ onConfirm, onCancel }) {
  const [entered, setEntered] = useState("");
  const [error, setError] = useState(false);
  const SEASON_PIN = "180583";
  const press = (val) => {
    if (entered.length >= SEASON_PIN.length) return;
    const next = entered + val;
    setEntered(next);
    if (next.length === SEASON_PIN.length) {
      if (next === SEASON_PIN) onConfirm();
      else { setError(true); setTimeout(() => { setError(false); setEntered(""); }, 800); }
    }
  };
  const del = () => { setEntered(entered.slice(0, -1)); setError(false); };
  const keys = [["1","2","3"],["4","5","6"],["7","8","9"],["","0","\u232b"]];
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(22,24,28,0.45)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:SIGN, padding:16 }}>
      <div style={{ background:"#ffffff", border:"2px solid #c6c9cd", borderRadius:8, padding:24, width:300, textAlign:"center" }}>
        <div style={{ fontWeight:700, color:"#c62828", fontSize:18, marginBottom:10, fontFamily:SIGN, letterSpacing:"0.04em", textTransform:"uppercase" }}>Nýtt tímabil</div>
        <div style={{ color:"#7b8087", fontSize:13, marginBottom:10, lineHeight:1.5, textAlign:"left" }}>Með því að velja nýtt tímabil hverfa allar skráðar tölur um vinnumagn frá síðasta tímabili. Allar aðrar upplýsingar, svo sem teikningar, tengiliðir og tékklistar haldast óbreyttar.</div>
        <div style={{ color:"#6b7076", fontSize:12, marginBottom:16 }}>Sláðu inn PIN til að staðfesta</div>
        <div style={{ display:"flex", gap:12, justifyContent:"center", marginBottom:20 }}>
          {Array.from({length: SEASON_PIN.length}, (_, i) => (
            <div key={i} style={{ width:12, height:12, borderRadius:"50%", background: error ? "#c05050" : i < entered.length ? "#f2c200" : "transparent", border:`2px solid ${error ? "#c62828" : i < entered.length ? "#f2c200" : "#b8bcc1"}`, transition:"all 0.15s" }} />
          ))}
        </div>
        {error && <div style={{ color:"#c62828", fontSize:12, marginBottom:10 }}>Rangt PIN</div>}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:8, marginBottom:14 }}>
          {keys.flat().map((k, i) => (
            <button key={i} onClick={() => k==="\u232b" ? del() : k ? press(k) : null} style={{ height:52, borderRadius:8, background:k?"#eeeff1":"transparent", border:k?"1px solid #d0d3d7":"none", color:k==="\u232b"?"#7b8087":"#16181c", fontSize:k==="\u232b"?18:22, fontWeight:600, cursor:k?"pointer":"default" }}>{k}</button>
          ))}
        </div>
        <button onClick={onCancel} style={{ background:"none", border:"2px solid #c6c9cd", borderRadius:8, color:"#7b8087", fontSize:13, padding:"8px 24px", cursor:"pointer", width:"100%" }}>Hætta við</button>
      </div>
    </div>
  );
}

// ── App Root ──────────────────────────────────────────────────────────────────
export default function App() {
  const [authed, setAuthed] = useState(() => localStorage.getItem("rml_auth") === "1");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadState, setLoadState] = useState("loading"); // loading | ok | offline | failed | mismatch
  const [reloadTick, setReloadTick] = useState(0);
  const [userEmptied, setUserEmptied] = useState(false);  // true only after an explicit delete
  const [showNew, setShowNew] = useState(false);
  const [showQuick, setShowQuick] = useState(false);
  const [filter, setFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [carFilter, setCarFilter] = useState("all");
  const [workMode, setWorkMode] = useState(() => localStorage.getItem("rml_workmode") || null);
  const [showHours, setShowHours] = useState(false);
  const [showLists, setShowLists] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTools, setShowTools] = useState(false);
  const [seasonFilter, setSeasonFilter] = useState("all");
  const [groupBy, setGroupBy] = useState(() => localStorage.getItem("rml_groupby") || "subRegion");
  const [openGroups, setOpenGroups] = useState(() => { try { return JSON.parse(localStorage.getItem("rml_opengroups")) || {}; } catch { return {}; } });
  const [showNewSeason, setShowNewSeason] = useState(false);
  const [listCount, setListCount] = useState(() => listsBadgeCount());
  const [shift, setShift] = useState(() => loadShift());
  useEffect(() => { const t = setInterval(() => setShift(loadShift()), 30000); return () => clearInterval(t); }, []);

  useEffect(() => {
    if (!authed) return;
    loadProjectsFromSheet()
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("bad payload");
        const local = loadMirror();
        if (local?.dirty) {
          // This phone has changes the sheet never received (e.g. logged in a
          // basement). Never let the older sheet overwrite them — send them instead.
          setProjects((local.projects || []).map(ensureLocations));
          setLoadState("ok");
          return;
        }
        if (data.length > 0) {
          const clean = data.map(ensureLocations);
          setProjects(clean);
          saveMirror(clean);
          setLoadState("ok");
        } else {
          // Sheet is genuinely empty. If we have a local mirror, the sheet was
          // probably wiped — do NOT save over it, let the user decide.
          const mirror = loadMirror();
          if (mirror && mirror.projects?.length) {
            setProjects(mirror.projects);
            setLoadState("mismatch");
          } else {
            setProjects([]);      // genuinely empty — first run
            setLoadState("ok");
          }
        }
      })
      .catch(() => {
        // No signal. If this phone has its own copy, keep working from it —
        // changes are kept on the phone and sent when signal returns.
        // With no copy at all there is nothing safe to show or save.
        const mirror = loadMirror();
        if (mirror && Array.isArray(mirror.projects) && (mirror.projects.length || mirror.dirty)) {
          setProjects(mirror.projects.map(ensureLocations));
          setLoadState("offline");
        } else {
          setProjects([]);
          setLoadState("failed");
        }
      })
      .finally(() => setLoading(false));
  }, [authed, reloadTick]);

  // Send anything waiting: on start, when signal returns, when the app is reopened, and every 30 s.
  useEffect(() => {
    if (!authed) return;
    // Wait until the load has decided whether the phone or the sheet is newer.
    // Sending earlier would mark the phone "clean" while a stale load is still
    // in flight, and that load would then overwrite unsent work.
    if (loadState === "loading") return;
    syncAll();
    const onOnline = () => {
      syncAll();
      if (loadState === "failed") setReloadTick((t) => t + 1);   // never loaded at all — try again
      if (loadState === "offline") setLoadState("ok");
    };
    const onVisible = () => { if (document.visibilityState === "visible") syncAll(); };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    const t = setInterval(syncAll, 30000);
    return () => { window.removeEventListener("online", onOnline); document.removeEventListener("visibilitychange", onVisible); clearInterval(t); };
  }, [authed, loadState]);

  useEffect(() => {
    if (loading || !authed) return;
    if (loadState !== "ok" && loadState !== "offline") return;   // never write back after a failed/ambiguous load
    if (projects.length === 0 && !userEmptied) return;          // empty only saves after a deliberate delete
    saveMirror(projects, true);   // on the phone first, marked unsent
    flushProjects();              // then to the sheet; stays marked until it lands
  }, [projects, loading, authed, loadState, userEmptied]);

  const addProject = (p) => { setUserEmptied(false); setProjects((prev) => [p,...prev]); setShowNew(false); };
  const addQuickJob = (p) => {
    setUserEmptied(false);
    setProjects((prev) => [p, ...prev]);
    setShowQuick(false);
    localStorage.setItem("rml_workmode", String(p.id));
    setWorkMode(String(p.id));   // straight into logging
  };
  const updateProject = (p) => setProjects((prev) => prev.map((x) => x.id===p.id ? p : x));
  const deleteProject = (id) => setProjects((prev) => {
    const next = prev.filter((p) => p.id!==id);
    if (next.length === 0) setUserEmptied(true);  // deliberate, allow the empty save
    return next;
  });

  const restoreProjects = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data) || data.length === 0) { alert("Skráin inniheldur engin verkefni."); return; }
        if (!window.confirm(`Endurheimta ${data.length} verkefni? Þetta skrifar yfir það sem er í skjalinu núna.`)) return;
        const clean = data.map(ensureLocations);
        setUserEmptied(false);
        setProjects(clean);
        setLoadState("ok");
        saveMirror(clean);
      } catch { alert("Gat ekki lesið skrána."); }
    };
    reader.readAsText(file);
  };

  const backupProjects = () => {
    const blob = new Blob([JSON.stringify(projects, null, 2)], { type:"application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vegmerkingar-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const newSeason = () => {
    setProjects((prev) => prev.map((p) => p.projectType !== "seasonal" ? p : ({ ...p, finished:false, locations:p.locations.map((l) => ({ ...l, workItems:[] })) })));
    setShowNewSeason(false);
  };

  const moveProject = (id, dir) => {
    setProjects((prev) => {
      const idx = prev.findIndex((p) => p.id===id);
      if (idx < 0) return prev;
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  };

  const filtered = projects.filter((p) => {
    const matchesFilter = filter==="all"||(filter==="active"&&!p.finished&&!p.onHold)||(filter==="onhold"&&p.onHold&&!p.finished)||(filter==="unplanned"&&p.unplanned)||(filter==="finished"&&p.finished);
    const q = search.toLowerCase();
    const matchesSearch = !search||p.name.toLowerCase().includes(q)||(p.subRegion&&p.subRegion.toLowerCase().includes(q))||(p.client&&p.client.toLowerCase().includes(q));
    const matchesCar = carFilter==="all"||carsOf(p).includes(carFilter);
    const matchesSeason = seasonFilter==="all"||(seasonFilter==="seasonal"&&p.projectType==="seasonal")||(seasonFilter==="oneoff"&&p.projectType==="oneoff");
    return matchesFilter && matchesSearch && matchesCar && matchesSeason;
  });

  const setGroupByPersist = (g) => { setGroupBy(g); localStorage.setItem("rml_groupby", g); };
  const toggleGroup = (key) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("rml_opengroups", JSON.stringify(next));
      return next;
    });
  };

  const GROUP_LABELS = { subRegion:"Bær", assignedTo:"Bíll", client:"Viðskiptavinur" };
  const NO_GROUP = { subRegion:"Án bæjar", assignedTo:"Óúthlutað", client:"Án viðskiptavinar" };

  const grouped = (() => {
    const map = new Map();
    filtered.forEach((p) => {
      const keys = groupBy === "assignedTo"
        ? (carsOf(p).length ? carsOf(p) : [NO_GROUP.assignedTo])
        : [((p[groupBy] || "").trim() || NO_GROUP[groupBy])];
      keys.forEach((key) => {
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(p);
      });
    });
    return [...map.entries()].sort((a, b) => {
      const aNone = a[0] === NO_GROUP[groupBy], bNone = b[0] === NO_GROUP[groupBy];
      if (aNone !== bNone) return aNone ? 1 : -1;
      return a[0].localeCompare(b[0], "is");
    });
  })();

  const allClients = [...new Set(projects.map((p) => (p.client||"").trim()).filter(Boolean))].sort();

  const workProject = workMode ? projects.find((p) => String(p.id)===String(workMode)) : null;

  if (!authed) return <PinScreen onUnlock={() => setAuthed(true)} />;
  if (showNewSeason) return <NewSeasonModal onConfirm={newSeason} onCancel={() => setShowNewSeason(false)} />;

  if (loading) {
    return (
      <div style={{ minHeight:"100vh", background:"#e9eaec", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:SIGN }}>
        <div style={{ color:"#a4a9af", fontSize:14 }}>Hleður verkefni…</div>
      </div>
    );
  }

  if (workProject) {
    return <WorkMode project={workProject} onUpdate={updateProject} onExit={() => { localStorage.removeItem("rml_workmode"); setWorkMode(null); }} />;
  }

  return (
    <div style={{ minHeight:"100vh", background:PAPER, color:INK, fontFamily:SIGN, maxWidth:600, margin:"0 auto", padding:"0 0 40px" }}>
      <style>{"@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');"}</style>
      <div style={{ padding:"20px 16px 16px", borderBottom:"2px solid "+RULE, position:"sticky", top:0, background:"#e9eaec", zIndex:10 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:26, letterSpacing:"-0.01em", textTransform:"uppercase", lineHeight:1 }}>Vegmerkingar</div>
            <div style={{ color:"#a4a9af", fontSize:12 }}>{projects.filter((p) => !p.finished).length} virk · {projects.filter((p) => p.finished).length} lokið</div>
            <PendingBadge />
          </div>
          <div style={{ display:"flex", gap:6 }}>
            <button onClick={() => { setShowQuick(!showQuick); setShowNew(false); }} title="Óvænt verk" style={{ background:showQuick?"#fdf3d0":"none", color:showQuick?"#8a6d00":"#7b8087", border:`2px solid ${showQuick?"#e0c65a":"#c6c9cd"}`, borderRadius:6, padding:"8px 14px", fontWeight:700, fontSize:13, cursor:"pointer" }}>Óvænt</button>
            <button onClick={() => { setShowNew(!showNew); setShowQuick(false); }} style={{ background:"#f2c200", color:"#16181c", border:"none", borderRadius:6, padding:"8px 18px", fontWeight:700, fontSize:13, cursor:"pointer" }}>{showNew ? "Hætta við" : "+ Verkefni"}</button>
          </div>
        </div>
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Leita að verkefnum…" style={{ ...inputStyle, marginBottom:10 }} />
        <div style={{ display:"flex", gap:6, marginBottom:8 }}>
          {["active","onhold","unplanned","finished","all"].map((f) => (
            <button key={f} onClick={() => setFilter(f)} style={{ background:filter===f?"#f2c200":"none", color:filter===f?"#16181c":"#7b8087", border:filter===f?"none":"1px solid #d8dade", borderRadius:6, padding:"5px 12px", fontSize:12, cursor:"pointer", fontFamily:SIGN, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:filter===f?700:400 }}>
              {f==="active"?"Virk":f==="onhold"?"Í bið":f==="unplanned"?"Óvænt":f==="finished"?"Lokið":"Öll"}
            </button>
          ))}
        </div>
        <div style={{ display:"flex", gap:6, marginBottom:8, flexWrap:"wrap" }}>
          <div onClick={() => setCarFilter("all")} style={{ cursor:"pointer", display:"inline-flex", alignItems:"center", background:carFilter==="all"?"#e7eefb":"none", border:`2px solid ${carFilter==="all"?"#a9c4e8":"#d8dade"}`, borderRadius:6, padding:"5px 12px" }}>
            <span style={{ fontSize:12, color:carFilter==="all"?"#1565c0":"#7b8087", fontWeight:carFilter==="all"?700:400 }}>Allir</span>
          </div>
          {(JSON.parse(localStorage.getItem("rml_cars")||"null")||DEFAULT_CARS).filter(c=>c!=="Óúthlutað").map((c) => (
            <div key={c} onClick={() => setCarFilter(c)}><VehicleBadge name={c} active={carFilter===c} /></div>
          ))}
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:8 }}>
          <button onClick={() => { setShowLists(!showLists); setShowTools(false); setShowHours(false); setShowSettings(false); }} style={{ background:showLists?"#eaf3ea":"none", color:showLists?"#2e7d32":"#8b9097", border:`2px solid ${showLists?"#b9d6ba":"#d8dade"}`, borderRadius:6, padding:"5px 12px", fontSize:12, cursor:"pointer", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>Listar{listCount>0 && <span style={{ marginLeft:5, background:"#cfe3d0", color:"#2e7d32", borderRadius:8, padding:"1px 6px", fontSize:10, fontWeight:700 }}>{listCount}</span>}</button>
          <button onClick={() => { setShowHours(!showHours); setShowTools(false); setShowLists(false); setShowSettings(false); }} style={{ background:showHours?"#e7eefb":"none", color:showHours?"#1565c0":"#8b9097", border:`2px solid ${showHours?"#a9c4e8":"#d8dade"}`, borderRadius:6, padding:"5px 12px", fontSize:12, cursor:"pointer", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>{shift ? <span style={{ color:"#2e7d32", fontWeight:700 }}>Á vakt · {shiftElapsed(shift.rounded)}</span> : "Tímar"}</button>
          <button onClick={() => { setShowSettings(!showSettings); setShowTools(false); setShowHours(false); setShowLists(false); }} style={{ background:showSettings?"#fdf3d0":"transparent", color:showSettings?"#8a6d00":MUTED, border:`2px solid ${showSettings?"#e0c65a":RULE}`, borderRadius:6, padding:"5px 12px", fontSize:12, cursor:"pointer", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>Stillingar</button>
          <button onClick={() => { setShowTools(!showTools); setShowLists(false); setShowHours(false); setShowSettings(false); }} style={{ background:showTools?"#fdf3d0":"transparent", color:showTools?"#8a6d00":MUTED, border:`2px solid ${showTools?"#e0c65a":RULE}`, borderRadius:6, padding:"5px 12px", fontSize:12, cursor:"pointer", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>Tól</button>
        </div>
      </div>

      <div style={{ padding:"16px 16px 0" }}>
        {showTools && <ToolsPanel onClose={() => setShowTools(false)} />}
        {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
        {showHours && <HoursTracker onClose={() => setShowHours(false)} onShiftChange={() => setShift(loadShift())} />}
        {showLists && <ListsPanel projects={projects} carFilter={carFilter}
          onChange={() => setListCount(listsBadgeCount())}
          onClose={() => setShowLists(false)}
          onStartWork={(id) => { localStorage.setItem("rml_workmode", String(id)); setWorkMode(String(id)); }} />}
        {showQuick && <QuickJobForm onAdd={addQuickJob} onCancel={() => setShowQuick(false)} />}
        {showNew && <NewProjectForm onAdd={addProject} onCancel={() => setShowNew(false)} />}
        <datalist id="rml-clients">{allClients.map((cl) => <option key={cl} value={cl} />)}</datalist>

        {loadState === "offline" && (
          <div style={{ background:"#fdf3d0", border:"2px solid #e0c65a", borderRadius:8, padding:"12px 14px", marginBottom:14 }}>
            <div style={{ color:"#8a6d00", fontSize:13, fontWeight:700, marginBottom:4, fontFamily:SIGN, letterSpacing:"0.04em", textTransform:"uppercase" }}>Ekkert samband</div>
            <div style={{ color:"#6b5a20", fontSize:12, lineHeight:1.5 }}>
              Unnið úr afriti símans. Allt sem þú skráir vistast í símanum og sendist sjálfkrafa þegar samband næst.
            </div>
          </div>
        )}

        {loadState === "failed" && (
          <div style={{ background:"#fdecea", border:"2px solid #f0b4ae", borderRadius:8, padding:"12px 14px", marginBottom:14 }}>
            <div style={{ color:"#c62828", fontSize:13, fontWeight:700, marginBottom:4 }}>Náði ekki sambandi við skjalið</div>
            <div style={{ color:"#8a5a55", fontSize:12, lineHeight:1.5 }}>
              Engin gögn eru til í þessum síma ennþá. Reyndu aftur þegar samband er komið — engu verður skrifað yfir.
            </div>
            <button onClick={() => window.location.reload()} style={{ ...btnSecondary, fontSize:12, padding:"6px 14px", marginTop:10 }}>Reyna aftur</button>
          </div>
        )}

        {loadState === "mismatch" && (
          <div style={{ background:"#fdf3d0", border:"2px solid #e0c65a", borderRadius:8, padding:"12px 14px", marginBottom:14 }}>
            <div style={{ color:"#8a6d00", fontSize:13, fontWeight:700, marginBottom:4 }}>Skjalið er tómt</div>
            <div style={{ color:"#7a6a3a", fontSize:12, lineHeight:1.5, marginBottom:10 }}>
              Sýni {projects.length} verkefni úr afriti símans. Ekkert vistast fyrr en þú staðfestir.
            </div>
            <button onClick={() => { setLoadState("ok"); }} style={{ ...btnPrimary, fontSize:12, padding:"6px 14px" }}>Endurheimta í skjalið</button>
          </div>
        )}

        {filtered.length===0 && (
          <div style={{ textAlign:"center", color:"#a4a9af", padding:"40px 20px", fontSize:14 }}>
            {search ? "Engin verkefni passa við leitina" : "Engin verkefni hér ennþá"}
          </div>
        )}

        {filtered.length > 0 && grouped.map(([groupKey, items]) => {
          const isOpen = !!openGroups[groupKey] || !!search;
          const activeCount = items.filter((p) => !p.finished && !p.onHold).length;
          return (
            <div key={groupKey} style={{ marginBottom:10 }}>
              <div onClick={() => toggleGroup(groupKey)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:"#dfe1e4", border:"2px solid "+RULE, borderRadius:6, padding:"11px 13px", cursor:"pointer" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, minWidth:0 }}>
                  <span style={{ color:"#8b9097", fontSize:12 }}>{isOpen ? "▾" : "▸"}</span>
                  <span style={{ fontWeight:700, fontSize:15, color:INK, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", fontFamily:SIGN, letterSpacing:"0.04em", textTransform:"uppercase" }}>{groupKey}</span>
                </div>
                <span style={{ color:MUTED, fontSize:11, flexShrink:0, fontFamily:SIGN, letterSpacing:"0.06em", textTransform:"uppercase" }}>
                  {items.length} verkefni{activeCount>0 && activeCount!==items.length ? ` · ${activeCount} virk` : ""}
                </span>
              </div>
              {isOpen && (
                <div style={{ marginTop:8 }}>
                  {items.map((p, i) => (
                    <ProjectCard key={groupKey+"-"+p.id} project={p} onUpdate={updateProject} onDelete={deleteProject}
                      onStartWork={() => { const id = String(p.id); localStorage.setItem("rml_workmode", id); setWorkMode(id); }}
                      onMoveUp={() => moveProject(p.id, -1)}
                      onMoveDown={() => moveProject(p.id, 1)}
                      isFirst={i===0} isLast={i===items.length-1}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <div style={{ display:"flex", gap:6, alignItems:"center", marginTop:20, paddingTop:16, borderTop:"1px solid #dcdee1", flexWrap:"wrap" }}>
          <span style={{ color:"#a4a9af", fontSize:11, marginRight:2 }}>Flokka eftir:</span>
          {["subRegion","assignedTo","client"].map((g) => (
            <button key={g} onClick={() => setGroupByPersist(g)} style={{ background:groupBy===g?"#e7eefb":"none", color:groupBy===g?"#1565c0":"#7b8087", border:`2px solid ${groupBy===g?"#a9c4e8":"#d8dade"}`, borderRadius:6, padding:"5px 10px", fontSize:11, cursor:"pointer", fontFamily:SIGN, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:groupBy===g?700:400 }}>{GROUP_LABELS[g]}</button>
          ))}
        </div>
        <div style={{ display:"flex", gap:6, marginTop:10, flexWrap:"wrap" }}>
          {[{val:"all",label:"Öll"},{val:"seasonal",label:"Árleg"},{val:"oneoff",label:"Einstök"}].map((f) => (
            <button key={f.val} onClick={() => setSeasonFilter(f.val)} style={{ background:seasonFilter===f.val?"#f2c200":"none", color:seasonFilter===f.val?"#16181c":"#7b8087", border:seasonFilter===f.val?"none":"1px solid #d8dade", borderRadius:6, padding:"5px 10px", fontSize:11, cursor:"pointer", fontFamily:SIGN, letterSpacing:"0.06em", textTransform:"uppercase", fontWeight:seasonFilter===f.val?700:400 }}>{f.label}</button>
          ))}
          <button onClick={backupProjects} style={{ marginLeft:"auto", background:"none", border:"2px solid #d8dade", borderRadius:6, padding:"5px 10px", fontSize:11, color:"#8b9097", cursor:"pointer" }}>Afrit</button>
          <label style={{ background:"none", border:"2px solid #d8dade", borderRadius:6, padding:"5px 10px", fontSize:11, color:"#8b9097", cursor:"pointer" }}>
            Endurheimta
            <input type="file" accept="application/json,.json" onChange={restoreProjects} style={{ display:"none" }} />
          </label>
          <button onClick={() => setShowNewSeason(true)} style={{ background:"#fdecea", border:"2px solid #f0b4ae", borderRadius:6, padding:"5px 10px", fontSize:11, color:"#c62828", cursor:"pointer", fontFamily:SIGN, fontWeight:600, letterSpacing:"0.06em", textTransform:"uppercase" }}>Nýtt tímabil</button>
        </div>
      </div>
    </div>
  );
}
