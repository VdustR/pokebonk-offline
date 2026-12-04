import {inspectTerrainAssets} from '../scripts/terrain-assets.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moduleGraph} from '../scripts/module-graph.ts';
import {inspectModularAssets,inspectModularFrames,inspectModularIcons,mythicCosmeticIds} from '../scripts/modular-resources.ts';
const graph=(entries:[string,string][])=>moduleGraph(new Map(entries.map(([name,source])=>[name,Buffer.from(source)])));

test('multiple frame consumers must resolve the same declared style catalog',()=>{
  const source="import{styles as names}from './data.js';function one(){for(const style of names)show('look-'+style)}function two(){for(const style of names)show('look-'+style)}";
  const g=graph([['menu.js',source],['data.js',"const styles=['new-style','holo'];export{styles};"]]);
  assert.deepEqual(inspectModularFrames(g,g.get('menu.js')),['new-style','holo']);
  const wrong=graph([['menu.js',source.replace('of names)show', 'of other)show')],['data.js',"const styles=['holo'];export{styles};"]]);
  assert.throws(()=>inspectModularFrames(wrong,wrong.get('menu.js')),/catalog binding/);
});

const iconSource='function icon(id){return url(`ui/icons/${id}.png`)}export{icon};';
const statusSource="import{icon as image}from './icons.js';const states=[{id:'burn'},{id:'new-state'}];function render(){for(const state of states)image('st-'+state.id)}";
const menuSource="import{icon as image}from './icons.js';const reactions=['gg','new-reaction'];function render(){return reactions.map(kind=>image('r-'+kind))}const goals=()=>({caught:{},newGoal:{}});function goal(kind){const info=goals()[kind];return image('goal-'+kind)}const categories=[{id:'new',icon:'news'},{id:'better',icon:'check'},{id:'fix',icon:'repair'}];";
test('dynamic icon families follow their actual catalogs and reject unknown prefixes',()=>{
  const entries:[string,string][]=[['icons.js',iconSource],['main.js',statusSource],['menu.js',menuSource]];
  const result=inspectModularIcons(graph(entries));
  assert.ok(result.statusIcons.includes('assets/ui/icons/st-new-state.png'));
  assert.ok(result.reactionIcons.includes('assets/ui/icons/r-new-reaction.png'));
  assert.ok(result.goalIcons.includes('assets/ui/icons/goal-newGoal.png'));
  assert.doesNotThrow(()=>inspectModularIcons(graph([...entries,['shadow.js',"import{icon as m}from './icons.js';function ui(c){const m=x=>x;m(c+1);return m}"]])));
  assert.throws(()=>inspectModularIcons(graph([...entries,['unknown.js',"import{icon}from './icons.js';icon('unreviewed-'+kind)"]])),/Unsupported dynamic icon prefix/);
});

test('daycare icon names come from job, treat and berry IDs',()=>{
  const source=`import{icon}from './icons.js';
    const jobs=[{id:'grow',build:'garden',lv:1,types:[]}];
    const treats=[{id:'mild',flavor:null,hours:1,cost:{},lv:1}];
    const berries=[{id:'oran',flavor:null,hours:1,yield:2,gold:0}];
    function show(id,job){icon('dc-job-'+job.id);icon('dct-'+id);icon(id==='gold'?'gold':'dcb-'+id)}`;
  const g=graph([['icons.js',iconSource],['main.js',statusSource],['menu.js',menuSource],['daycare.js',source]]);
  assert.deepEqual(inspectModularIcons(g).daycareIcons.sort(),['assets/ui/icons/dc-job-grow.png','assets/ui/icons/dcb-oran.png','assets/ui/icons/dct-mild.png']);
});

test('new finite resource families include every declared form, reward and appearance',()=>{
  const g=graph([['data.js',"function tile(region,names){return names.map(name=>url(`env/${region}/tiles/${name}.png`))}class Terrain{init(region){if(this.lake||this.summit)tile(region,this.lake?['grass','mud']:['snow','ice']);this.buildPanorama('island');this.landmark([], 'new-pier', 1, 2)}landmark(out,model,x,z){out.push({kind:{model},x,z})}}const ring=(m)=>[{m,x:0,z:0}];ring('lamp');const scenery=[{m:'statue',x:0,z:1}];const mapIcon=id=>`ui/icons/map-${id}.png`;mapIcon('power');function loadModel(name){return url(`models/${name}.glb`)}class Models{add(kind){const models={chest:['chest',1],freechest:['freechest',1],altar:['altar',2],portal:['new-model',3]};return loadModel(models[kind][0])}}const tracks={menu:{loop:1},ingame1:{loop:2},boss:{loop:3},extra:{loop:4}};const badges=[{key:'stone',leader:'A',ace:1}];const refuge=[{key:'garden',levels:['one','two'],desc:'x'}];const factions=[{key:'ranger',role:'R',color:'green',desc:'x'}];const rewards=[{kind:'coins'},{kind:'new-reward'}];function pass(){return rewards.map(reward=>url(`ui/exp/pass-${reward.kind}.png`))}class Map{buildPanorama(){for(const [layer]of [['far',1],['near',2]])load(`env/furia/${layer}.png`)}}const liveAvatars=new Set(['visionary','vp-herald']);function avatarFg(id){return url(`ui/avatars/${id}-fg.png`)}const liveBanners=/^vp-(arena|rift)$/;function bannerGlow(id){return liveBanners.test(id)?url(`ui/banners/${id}-glow.png`):''}const slide=n=>url(`ui/versus/intro-${n}.jpg`);slide(1);slide(2);const ranks=[{id:'roca',short:'R',leader:'B',color:'#1',color2:'#2'}];const champ={id:'campeon',short:'C',leader:'',color:'#3',color2:'#4'};function rankIcon(r){return url(`ui/versus/rank-${r.id}.png`)}const tactics=[{id:'dmg',kind:'frag',name:'D',desc:'x'}];function tacIcon(t){return url(`ui/versus/tac-${t}.png`)}"]]);
  const assets={biomes:[{id:'forest',size:1},{id:'lake-region',size:1,shape:'lake'},{id:'summit-region',size:1,shape:'summit'}],season:{season:4,maxDex:251,biomes:['forest','new-region']}};
  const mythics={mythics:[{key:'new-look',species:[4,6],mats:[]}]};
  const forms={sheets:{30001:{},30099:{}},portraits:['mega-a','new-form']};
  const paths=inspectModularAssets(g,assets,forms,mythics);
  assert.deepEqual(mythicCosmeticIds(mythics),['mlook:new-look']);
  for(const name of ['env/lake-region/tiles/mud.png','env/summit-region/tiles/ice.png','env/island/pano_near.png','models/new-pier.glb','models/lamp.glb','models/statue.glb','ui/icons/map-power.png','models/new-model.glb','music/extra.ogg','pmd-forms/30099.png','portraits-forms/new-form.png','mythic/new-look/p6.png','models/mythic_new-look.glb','ui/maps/new-region.webp','ui/exp/pass-new-reward.png','ui/exp/refuge/garden-2.png','ui/exp/faction-ranger.png','ui/badges/stone.png','env/furia/near.png','ui/avatars/visionary-fg.png','ui/avatars/vp-herald-fg.png','ui/banners/vp-arena-glow.png','ui/banners/vp-rift-glow.png','ui/versus/intro-1.jpg','ui/versus/intro-2.jpg','ui/versus/rank-roca.png','ui/versus/rank-campeon.png','ui/versus/tac-dmg.png'])assert.ok(paths.includes('assets/'+name),name);
  assert.throws(()=>inspectModularAssets(g,assets,{...forms,portraits:['../escape']},mythics),/Unsafe resource/);
});

test('terrain catalogs resolve shared tiles and single-layer panoramas by region',()=>{
  const g=graph([['terrain.js',`
    const shore=['sand','rock'];
    function tiles(pack,names){return names.map(name=>url(\`env/\${pack}/tiles/\${name}.png\`))}
    class World {
      load(region){if(this.grotto)tiles(region,this.grotto?shore:['mud']);this.buildPanorama('coast')}
      buildPanorama(region){const layers=region==='deep'||region==='sky'?[['pano_far']]:[['pano_near'],['pano_far']];return layers}
    }`]]);
  const paths=inspectTerrainAssets(g,{biomes:[{id:'forest',size:1},{id:'deep',shape:'grotto',size:1}]});
  assert.ok(paths.includes('assets/env/deep/tiles/sand.png'));
  assert.ok(paths.includes('assets/env/deep/pano_far.png'));
  assert.ok(paths.includes('assets/env/coast/pano_near.png'));
  assert.ok(!paths.includes('assets/env/deep/pano_near.png'));
});
