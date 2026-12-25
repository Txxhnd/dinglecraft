/* u_creative.js (Release 1.5, lane UI, gate x1): organized Creative Inventory (src/ui/p06d_modal_inventory.js).
   Headless (creativity boot: real openModal, no network, deterministic).
   1 seams & tab definitions on __vox
   2 Overworld completeness, zero duplicates, valid categories, logical grouping
   3 Purgatory completeness, zero duplicates, dimension isolation, empty-tab hiding
   4 search across all tabs (by item name and category label) & empty state
   5 modal DOM construction, tab switching, armor/trash/clear actions, clean close */
'use strict';
const boot=require('../lib/c_boot.js'),{ok}=boot;
const V=boot({});
const doc=global.document;
const el=id=>doc.getElementById(id);

boot.run(async()=>{
  /* ===== 1. Seams ===== */
  ok('creative inventory seams are on __vox',
    ['creativeCatOf','creativeAllIds','creativeList','setCreativeTab','clearCreativeInv','getCreativeState']
      .every(k=>typeof V[k]==='function')&&Array.isArray(V.CREATIVE_TABS)&&V.CREATIVE_TABS.length>=8);

  const tabIds=V.CREATIVE_TABS.map(t=>t.id);
  const nonAllTabs=tabIds.filter(id=>id!=='all');
  ok('CREATIVE_TABS starts with all and has unique ids',tabIds[0]==='all'&&new Set(tabIds).size===tabIds.length);

  /* ===== 2. Overworld completeness & organization ===== */
  V.startNewWorld('CreativeTest','42','creative');
  const expectedOW=Object.keys(V.DEFS).map(Number)
    .filter(id=>id!==V.B.AIR&&id!==V.B.BEDROCK&&V.DEFS[id]&&!V.DEFS[id].hide&&!V.DEFS[id].pg)
    .sort((a,b)=>a-b);
  const owAll=V.creativeAllIds();
  const owSorted=[...owAll].sort((a,b)=>a-b);
  ok('Overworld creativeAllIds has exact visible item set ('+owAll.length+' items, zero missing/extra)',
    owAll.length===expectedOW.length&&owSorted.every((id,i)=>id===expectedOW[i]));
  ok('Overworld creativeAllIds has no duplicates',new Set(owAll).size===owAll.length);
  ok('every Overworld item maps to a valid non-all category',
    owAll.every(id=>nonAllTabs.includes(V.creativeCatOf(id))));

  const unionOW=[];
  for(const tid of nonAllTabs)unionOW.push(...V.creativeList(tid,''));
  ok('union of Overworld category tabs equals All ('+unionOW.length+' === '+owAll.length+')',
    unionOW.length===owAll.length&&new Set(unionOW).size===owAll.length);

  const buildIds=V.creativeList('build','');
  ok('Building tab groups Oak/Birch/Spruce Planks contiguously',
    buildIds.indexOf(5)>=0&&buildIds.indexOf(6)===buildIds.indexOf(5)+1&&buildIds.indexOf(7)===buildIds.indexOf(6)+1);
  const toolIds=V.creativeList('tools','');
  ok('Tools tab keeps Iron armor set in Helmet->Chest->Legs->Boots order',
    toolIds.indexOf(230)>=0&&toolIds.indexOf(231)===toolIds.indexOf(230)+1&&
    toolIds.indexOf(232)===toolIds.indexOf(231)+1&&toolIds.indexOf(233)===toolIds.indexOf(232)+1);
  const eggIds=V.creativeList('eggs','');
  ok('Eggs tab contains passive, hostile, boss, and structure eggs ('+eggIds.length+')',
    eggIds.includes(250)&&eggIds.includes(253)&&eggIds.includes(264)&&eggIds.includes(220));

  /* ===== 3. Search ===== */
  const swordSearch=V.creativeList('build','sword');
  ok('search finds swords across all tabs even when active tab is build ('+swordSearch.length+')',
    swordSearch.length>=5&&swordSearch.includes(123)&&swordSearch.includes(135));
  const eggCatSearch=V.creativeList('build','eggs');
  ok('search matches category labels too',eggCatSearch.length>=eggIds.length&&eggCatSearch.includes(250));
  const emptySearch=V.creativeList('all','zzzz_no_such_item_xyz');
  ok('non-matching search returns empty array',emptySearch.length===0);

  /* ===== 4. Modal UI & actions ===== */
  V.openModal('creative');
  ok('openModal(creative) mounts creative modal with all '+V.CREATIVE_TABS.length+' tabs',
    V.modalOpen()&&V.getCreativeState().tabs===V.CREATIVE_TABS.length);
  ok('palette renders all '+owAll.length+' slots on All tab',V.getCreativeState().shown===owAll.length);

  V.setCreativeTab('combat');
  const combatIds=V.creativeList('combat','');
  ok('setCreativeTab(combat) filters palette to '+combatIds.length+' combat items',
    V.getCreativeState().tab==='combat'&&V.getCreativeState().shown===combatIds.length);

  /* Clear inventory action */
  V.P.inv[0]={id:1,count:64};
  V.P.inv[12]={id:104,count:16};
  V.clearCreativeInv();
  ok('clearCreativeInv empties all 36 inventory slots',V.P.inv.every(s=>s===null));

  V.closeModal(true);
  ok('closeModal closes creative modal cleanly',!V.modalOpen());

  /* ===== 5. Purgatory dimension isolation ===== */
  V.setDim('puppet');
  const expectedPG=Object.keys(V.DEFS).map(Number)
    .filter(id=>id!==V.B.AIR&&id!==V.B.BEDROCK&&V.DEFS[id]&&!V.DEFS[id].hide&&!!V.DEFS[id].pg)
    .sort((a,b)=>a-b);
  const pgAll=V.creativeAllIds();
  const pgSorted=[...pgAll].sort((a,b)=>a-b);
  ok('Purgatory creativeAllIds has exact visible pg item set ('+pgAll.length+' items)',
    pgAll.length===expectedPG.length&&pgSorted.every((id,i)=>id===expectedPG[i]));
  ok('Purgatory creativeAllIds has no Overworld items',pgAll.every(id=>!!V.DEFS[id].pg));

  /* Opening creative on eggs tab in Purgatory (where eggs is empty) falls back to all */
  V.setCreativeTab('eggs');
  V.openModal('creative');
  ok('empty tab in Purgatory falls back to all and hides empty tab buttons',
    V.getCreativeState().tab==='all'&&V.getCreativeState().shown===pgAll.length&&V.getCreativeState().tabs===V.CREATIVE_TABS.length-1);
  V.closeModal(true);
  V.setDim('over');
});
