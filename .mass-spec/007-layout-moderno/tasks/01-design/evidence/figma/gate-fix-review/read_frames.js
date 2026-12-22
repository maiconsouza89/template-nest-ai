// Leitura só de leitura de uma página de telas do andaime-ai (use_figma). PAGE_ID = '22:5' ou '22:6'.
// Por quadro: id, nome, Section, tamanho, molde, desanexados, textos fora do quadro, textos cortados por
// um ancestral que recorta, controles abaixo de 44px (com o componente pai), tamanho de fonte nos campos,
// sobreposição entre controles irmãos e as camadas de fundo dos diálogos.
const PAGE_ID = '__PAGE__'; // troque por '22:5' (computador) ou '22:6' (celular) antes de rodar
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const FIELDS = new Set(['Input','PasswordInput','SelectTrigger','Textarea','InputGroup','DatePickerTrigger','TimeInput']);
const CONTROLS = new Set([...FIELDS,'Button','StatusChip','TabsTrigger','SidebarMenuButton','CommandTrigger','DropdownMenuItem',
  'DropdownMenuRadioItem','DropdownMenuSubTrigger','SelectItem','CalendarDay','OrganizationSwitcher','UserMenu','CommandItem',
  'TaskListItem','BreadcrumbItem','Slider','Checkbox','Switch','SidebarTrigger','TaskTableRow']);
// No computador, a regra dos 44px só vale nos quadros com AuthSplit: lá o detalhe de controles e sobreposições é só deles.
const DESK = PAGE_ID === '22:5';
const r = n => Math.round(n*10)/10;
const compName = async i => { const mc = await i.getMainComponentAsync(); if (!mc) return '<none>';
  return mc.parent && mc.parent.type==='COMPONENT_SET' ? mc.parent.name : mc.name; };
const frames = [];
for (const s of page.children) if (s.type==='SECTION') for (const f of s.children) if (f.type==='FRAME') frames.push([s.name,f]);
const rows = [];
for (const [sec,f] of frames) {
  const fb = f.absoluteBoundingBox;
  const insts = f.findAllWithCriteria({types:['INSTANCE']});
  const named = [];
  for (const i of insts) named.push([i, await compName(i)]);
  const has = nm => named.some(([,n])=>n===nm);
  const auth = has('AuthSplit'), shell = has('ShellFrame');
  const frameNames = f.findAll(n=>n.type==='FRAME').map(n=>n.name);
  const session = shell || has('Sidebar') || frameNames.includes('Topbar') || frameNames.includes('SidebarInset') || has('PageBar');
  const all = f.findAll(()=>true);
  const detached = all.filter(n=>'detachedInfo' in n && n.detachedInfo).length;
  // textos fora do quadro e textos cortados por um ancestral com clipsContent
  let textOut = [], clipped = [];
  for (const t of f.findAllWithCriteria({types:['TEXT']})) {
    if (!t.visible) continue;
    const b = t.absoluteRenderBounds || t.absoluteBoundingBox; if (!b) continue;
    if (b.x < fb.x-0.5 || b.y < fb.y-0.5 || b.x+b.width > fb.x+fb.width+0.5 || b.y+b.height > fb.y+fb.height+0.5) textOut.push(t.id);
    let p = t.parent;
    while (p && p.id !== f.id) {
      if ('clipsContent' in p && p.clipsContent && p.absoluteBoundingBox) {
        const pb = p.absoluteBoundingBox;
        const tb = t.absoluteBoundingBox;
        if (tb.x < pb.x-0.5 || tb.y < pb.y-0.5 || tb.x+tb.width > pb.x+pb.width+0.5 || tb.y+tb.height > pb.y+pb.height+0.5) {
          clipped.push({id:t.id, txt:t.characters.slice(0,30), in:p.name, trunc:t.textTruncation}); break; }
      }
      p = p.parent;
    }
  }
  // controles
  const small = [], fieldFont = [], ctrls = [];
  for (const [i,nm] of named) {
    if (!i.visible || !CONTROLS.has(nm)) continue;
    // controle visível? ignora os escondidos por um ancestral invisível
    let vis = true, p = i.parent; while (p && p.id!==f.id) { if ('visible' in p && !p.visible) { vis=false; break; } p = p.parent; }
    if (!vis) continue;
    let outer = null; p = i.parent;
    while (p && p.id!==f.id) { if (p.type==='INSTANCE') { const pn = await compName(p); if (CONTROLS.has(pn)) { outer = pn; break; } } p = p.parent; }
    const h = r(i.height);
    if (h < 44 && (!DESK || auth)) small.push({id:i.id, c:nm, h, w:r(i.width), in: outer, name:i.name});
    if (auth && FIELDS.has(nm)) {
      const sizes = [...new Set(i.findAllWithCriteria({types:['TEXT']}).filter(t=>t.visible).map(t=> typeof t.fontSize==='number'? t.fontSize : 'mixed'))];
      fieldFont.push({id:i.id, c:nm, h, sizes});
    }
    if (!outer && (!DESK || auth)) ctrls.push(i);
  }
  // sobreposição entre controles (nenhum é ancestral do outro)
  const overlaps = [];
  for (let a=0;a<ctrls.length;a++) for (let b=a+1;b<ctrls.length;b++) {
    const A = ctrls[a].absoluteBoundingBox, B = ctrls[b].absoluteBoundingBox;
    const ix = Math.min(A.x+A.width,B.x+B.width)-Math.max(A.x,B.x), iy = Math.min(A.y+A.height,B.y+B.height)-Math.max(A.y,B.y);
    if (ix>1 && iy>1) {
      let anc=false, q=ctrls[b].parent; while(q){ if(q.id===ctrls[a].id){anc=true;break;} q=q.parent; }
      q=ctrls[a].parent; while(q){ if(q.id===ctrls[b].id){anc=true;break;} q=q.parent; }
      if (!anc) overlaps.push([ctrls[a].id, ctrls[a].name, ctrls[b].id, ctrls[b].name, r(ix), r(iy)]);
    }
  }
  // camadas que cobrem quase o quadro inteiro e pintam (fundo de diálogo)
  const scrims = [];
  for (const n of all) {
    if (n.id===f.id || !n.visible || !n.absoluteBoundingBox || !('fills' in n) || !Array.isArray(n.fills)) continue;
    const b = n.absoluteBoundingBox;
    if (b.width >= fb.width*0.98 && b.height >= fb.height*0.98) {
      const fills = n.fills.filter(p=>p.visible!==false);
      if (!fills.length) continue;
      const nm = n.type==='INSTANCE' ? await compName(n) : n.name;
      if (['AuthSplit','ShellFrame','Sidebar','Sheet','SheetContent','AppSidebar'].includes(nm)) continue;
      scrims.push({id:n.id, name:n.name, comp:nm, type:n.type, nodeOpacity:n.opacity,
        fills: fills.map(p=>({t:p.type, o:r(p.opacity??1), v: p.boundVariables && p.boundVariables.color ? p.boundVariables.color.id : null}))});
    }
  }
  rows.push({id:f.id, name:f.name, sec, w:r(f.width), h:r(f.height), auth, session, detached, textOut, clipped, small, fieldFont, overlaps, scrims});
}
const names = rows.map(x=>x.name); const dup = names.filter((n,i)=>names.indexOf(n)!==i);
// Saída compacta: todos os quadros como [id, nome, auth, session, w, h]; o detalhe só dos que têm algo a ver.
const badField = x => x.h < 44 || x.sizes.length !== 1 || x.sizes[0] !== 16;
const notable = rows.map(x => ({...x, fieldFont: x.fieldFont.filter(badField)}))
  .filter(x => x.detached || x.textOut.length || x.clipped.length || x.small.length || x.fieldFont.length || x.overlaps.length || x.scrims.length);
return {page: page.name, n: rows.length, dup, auth: rows.filter(x=>x.auth).length,
  fieldsChecked: rows.reduce((a,x)=>a+x.fieldFont.length,0),
  frames: rows.map(x=>[x.id,x.name,x.auth?1:0,x.session?1:0,x.w,x.h]), notable};
