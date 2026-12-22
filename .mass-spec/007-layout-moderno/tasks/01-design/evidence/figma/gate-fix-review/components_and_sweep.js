// Só leitura. PAGE_ID = '22:5' ou '22:6'.
// 1) Campos nos quadros com AuthSplit (e, no celular, nos quadros com sessão): de que componente/variante vem cada instância,
//    a altura do componente principal e a da instância (instância maior que o principal = altura forçada no quadro, não na variante).
// 2) Varredura por nome, fora das instâncias de controle já conferidas: nós visíveis com nome de controle e altura < 44
//    nos quadros 390 com sessão (pega controle desenhado como frame, e camadas internas de componentes).
const PAGE_ID = '__PAGE__'; // troque por '22:5' (computador) ou '22:6' (celular) antes de rodar
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const FIELDS = new Set(['Input','PasswordInput','SelectTrigger','Textarea','InputGroup','DatePickerTrigger','TimeInput']);
const setName = mc => mc.parent && mc.parent.type==='COMPONENT_SET' ? mc.parent.name : mc.name;
const RX = /(button|btn|link|trigger|close|submit|cancel|confirm|chip|tab|toggle|item|calendar|menu|select|input|field|control|search|zoom|fechar)/i;
const variants = {}; const sweep = {};
for (const s of page.children) if (s.type==='SECTION') for (const f of s.children) if (f.type==='FRAME') {
  const insts = f.findAllWithCriteria({types:['INSTANCE']});
  const names = []; for (const i of insts) { const mc = await i.getMainComponentAsync(); names.push([i, mc]); }
  const auth = names.some(([,mc])=>mc && setName(mc)==='AuthSplit');
  const session = names.some(([,mc])=>mc && ['ShellFrame','Sidebar','PageBar'].includes(setName(mc))) || f.findOne(n=>n.type==='FRAME' && (n.name==='Topbar'||n.name==='SidebarInset'));
  for (const [i,mc] of names) {
    if (!mc || !FIELDS.has(setName(mc))) continue;
    if (!(auth || (session && f.width===390))) continue;
    const k = `${auth?'auth':'session390'} | ${setName(mc)} | ${mc.name} (${mc.id}) | main h=${Math.round(mc.height)} | inst h=${Math.round(i.height)}`;
    variants[k] = (variants[k]||0)+1;
  }
  if (session && f.width===390) {
    for (const n of f.findAll(n => n.visible && n.type!=='TEXT' && n.type!=='VECTOR' && RX.test(n.name) && n.height < 44 && n.height > 0)) {
      let hidden=false, p=n.parent; while(p && p.id!==f.id){ if('visible' in p && !p.visible){hidden=true;break;} p=p.parent; }
      if (hidden) continue;
      const k = `${n.type} "${n.name}" h=${Math.round(n.height)} w=${Math.round(n.width)} parent="${n.parent.name}"`;
      sweep[k] = sweep[k] || {count:0, frames:new Set(), example:n.id};
      sweep[k].count++; sweep[k].frames.add(f.name);
    }
  }
}
return {page: page.name, variants, sweep: Object.fromEntries(Object.entries(sweep).map(([k,v])=>[k,{count:v.count, example:v.example, frames:[...v.frames].slice(0,6)}]))};
