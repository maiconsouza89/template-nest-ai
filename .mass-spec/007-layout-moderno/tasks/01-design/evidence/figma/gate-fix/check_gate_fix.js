// Passo 12 (correção do gate), conferência por use_figma, só leitura. Rodar uma vez por página de telas, trocando __PAGE__ por 22:5 (computador) e 22:6 (celular).
// Campos: Input, SelectTrigger, Textarea, InputGroup, PasswordInput, DatePickerTrigger, TimeInput visíveis num frame com AuthSplit, em qualquer profundidade, com altura < 44 ou texto != 16px.
// Controles: os componentes de CTRL visíveis num frame 390 com sessão, em qualquer profundidade, com altura < 44; o botão dentro de um PasswordInput ou InputGroup sai em 'inner' (é parte do campo de 44px).
const PAGE_ID = '__PAGE__';
const CONTRACT = '452:15345,452:15866,452:16271,452:16411,452:16513,454:16346,454:16519,454:16671,454:16828,454:16985,454:17131,457:16963,457:17761,457:18050,457:19077,457:19511,459:18437,459:18788,459:19097,459:19308,459:19479,459:19673,459:19749,459:19835,461:20447,461:20583,461:20712,461:20837,461:20975,461:21102,461:21207,461:21340,461:21427,463:21762,463:21835,463:21938,463:22048,463:22141,463:22331,464:2077,464:2411,464:2709,464:2891,465:2278,465:2674,465:3254'.split(',').filter(Boolean);
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const nameOf = n => { const mc = n.mainComponent; if(!mc) return '?'; return mc.parent && mc.parent.type==='COMPONENT_SET' ? mc.parent.name : mc.name; };
const FIELDS = ['Input','SelectTrigger','Textarea','InputGroup','PasswordInput','DatePickerTrigger','TimeInput'];
const CTRL = ['Button','Input','InputGroup','SelectTrigger','Textarea','TabsTrigger','StatusChip','PasswordInput','SidebarTrigger','CommandTrigger','SidebarMenuButton','DropdownMenuItem','DropdownMenuSubTrigger','DropdownMenuRadioItem','SelectItem','CalendarDay','DatePickerTrigger','TimeInput'];
function visible(n, root){ let p=n; while(p && p!==root){ if(!p.visible) return false; p=p.parent;} return true; }
function inField(n, root){ let p=n.parent; while(p && p!==root){ if(p.type==='INSTANCE' && ['PasswordInput','InputGroup'].includes(nameOf(p))) return nameOf(p); p=p.parent;} return null; }
const frames=[]; for (const sec of page.children) if (sec.type==='SECTION') for (const f of sec.children) if (f.type==='FRAME') frames.push({f, sec:sec.name});
const rows=[]; const names={};
let detachedTotal=0, textOutTotal=0;
for (const {f,sec} of frames){
  names[f.name]=(names[f.name]||0)+1;
  const all = f.findAll(()=>true);
  const auth = all.some(n=>n.type==='INSTANCE' && nameOf(n)==='AuthSplit');
  const session = f.children.some(c=>c.name==='SidebarInset') || all.some(n=>n.type==='INSTANCE' && nameOf(n)==='ShellFrame');
  const detached = all.filter(n=>n.detachedInfo).length; detachedTotal+=detached;
  const fb=f.absoluteBoundingBox; let textOut=0;
  for (const t of all) { if (t.type!=='TEXT' || !visible(t,f) || !t.characters.trim()) continue; const b=t.absoluteRenderBounds||t.absoluteBoundingBox; if(!b) continue; if (b.x < fb.x-0.5 || b.y < fb.y-0.5 || b.x+b.width > fb.x+fb.width+0.5 || b.y+b.height > fb.y+fb.height+0.5) textOut++; }
  textOutTotal+=textOut;
  const smallFields=[], smallCtrls=[], inner=[];
  for (const n of all){
    if (n.type!=='INSTANCE' || !visible(n,f)) continue;
    const nm=nameOf(n);
    if (auth && FIELDS.includes(nm)) { const fs=n.findAllWithCriteria({types:['TEXT']}).filter(t=>t.visible).map(t=>t.fontSize); if (n.height<44 || fs.some(x=>x!==16)) smallFields.push(`${nm}:${Math.round(n.height)}:${fs.join('/')}`); }
    if (f.width===390 && session && CTRL.includes(nm) && n.height<44) { const fld=inField(n,f); if (fld) inner.push(`${nm}:${Math.round(n.height)} in ${fld}`); else smallCtrls.push(`${n.id} ${nm}:${Math.round(n.width)}x${Math.round(n.height)}`); }
  }
  rows.push({id:f.id, name:f.name, sec, w:f.width, h:f.height, auth, session, detached, textOut, smallFields, smallCtrls, inner});
}
const dup = Object.entries(names).filter(([k,v])=>v>1).map(([k])=>k);
const present = new Set(frames.map(x=>x.f.id));
const contractHere = [];
for (const id of CONTRACT){ const n = await figma.getNodeByIdAsync(id); if (n && present.has(id)) contractHere.push(id); }
const scrims=[];
for (const id of ['480:71532','480:71063','480:71168','480:68706','480:62980']){ const n = await figma.getNodeByIdAsync(id); if(!n || !present.has(n.parent.id)) continue; const p=n.fills[0]; let vn=null; if (p.boundVariables?.color){ const v=await figma.variables.getVariableByIdAsync(p.boundVariables.color.id); vn=v?.name; } scrims.push({id, frame:n.parent.name, frameId:n.parent.id, scrim:n.name, paintOpacity:p.opacity, nodeOpacity:n.opacity, variable:vn}); }
return {page: page.name, frames: rows.length, authFrames: rows.filter(r=>r.auth).length, session390: rows.filter(r=>r.session&&r.w===390).length, dup, detachedTotal, textOutTotal, contractHere, scrims, flagged: rows.filter(r=>r.smallFields.length||r.smallCtrls.length||r.inner.length||r.detached||r.textOut).map(r=>({id:r.id,name:r.name,auth:r.auth,session:r.session,detached:r.detached,textOut:r.textOut,smallFields:r.smallFields,smallCtrls:r.smallCtrls,inner:r.inner}))};
