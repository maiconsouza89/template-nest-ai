// Read-only snippets run one by one in use_figma (each switches page once).

// 1) Componentes (22:4): the variants of AccountHeader (557:2725) and OrganizationHeader (557:2917):
//    property definitions, and every visible node of each variant with position, size, text, main component.
//    Then: clipsContent, the variant layout, the Button radius and bindings, the color variable of the line.
//    Then: unbound padding/gap/radius, raw SOLID paints and texts without style or variable inside both sets.

// 2) Telas no computador (22:5): the "Conventions" frame (154:7) texts that mention avatar/câmera/foto/logo;
//    instances of any ImageUpload component and instances whose main component is removed, on both pages;
//    the DropdownMenuItem variants and heights in the menus 551:32976, 551:33142 (22:5) and 553:2940 (22:6).

// 3) Headers of the dialog-* and organization / * frames on both pages: variant, avatar size, initials/image,
//    button presence, header texts, and no "Foto"/"Logo" text.

// 4) Every TEXT "Sem nome" on 22:5: the frame, the instance it sits in, the color variable and the size.
const page = await figma.getNodeByIdAsync('22:5');
await figma.setCurrentPageAsync(page);
const ts = page.findAllWithCriteria({ types: ['TEXT'] }).filter(t => t.characters === 'Sem nome');
const out = [];
for (const t of ts) {
  let frame = t; while (frame.parent && frame.parent.type !== 'SECTION') frame = frame.parent;
  let inst = null; for (let p = t.parent; p; p = p.parent) if (p.type === 'INSTANCE') { inst = p.mainComponent && p.mainComponent.parent && p.mainComponent.parent.type === 'COMPONENT_SET' ? p.mainComponent.parent.name : p.mainComponent && p.mainComponent.name; }
  const f = t.fills[0];
  const c = f && f.boundVariables && f.boundVariables.color ? (await figma.variables.getVariableByIdAsync(f.boundVariables.color.id)).name : 'raw';
  out.push(frame.name + ' | ' + inst + ' | ' + c + ' | ' + t.fontSize);
}
return out;

// 5) Glyph overlap: absoluteRenderBounds of the initials vs the Button box in 480:46932, 480:33479, 480:34453,
//    and node.screenshot({ scale: 3 }) of the header (zoom-header-*.png).
