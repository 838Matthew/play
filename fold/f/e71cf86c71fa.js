// The five sheets of paper: colours first, then what grows on each.
(function(root){
'use strict';
const W=[
{name:'Morning',sky:['#f8efe0','#f8e6d6','#f3d6c6'],sun:['#fbe9d2','#fce1c4','#fbd3ae','#fff6e6'],sunAt:[.68,9.2,2.5],
 hills:[['#f0d9cb','#ead0c2'],['#dfd3c4','#d3cbb9'],['#c9d3bd','#bac8b0'],['#acc2a9','#9cb59c']],
 ground:['#8fb39a','#7ea78f','#6a9785','#57847a','#46716c'],fore:['#3c6664','#2f5557'],water:['#a9d3d8','#86bfcc','#5f9fb5'],sh:'#4a3b52',
 tree:['#7fa88b','#97bb9a','#b4cfae','#d8a7a0','#efc6b6','#8a6f63'],roof:'#d98d78',wall:'#fbf1e2',spike:['#8c4a5f','#a85f6d','#c98088'],pad:['#7fb58f','#9fcaa0','#f2b8b4'],cloud:['#fffaf1','#fdeee0'],conf:['#fff4e4','#f2b8a0','#b4cfae','#f6d58c','#9cc6cf'],dust:'petal'},
{name:'Shore',sky:['#dfeef0','#eef1ea','#f9e7d6'],sun:['#fbf3e2','#fdead0','#fcdcb8','#fffaf0'],sunAt:[.30,10.2,2.1],
 hills:[['#d3e3e6','#c6dadf'],['#b5d0da','#a4c3d1'],['#8fb6c9','#7fa9be'],['#e7d3b6','#dcc4a3']],
 ground:['#f0d7b0','#e6c799','#d9b384','#c79c72','#b08464'],fore:['#4f8299','#3b6b83'],water:['#9bd0d6','#69b0c4','#3f86a6'],sh:'#2f4660',
 tree:['#6f9f8d','#8bb79b','#a9ccab','#d8866f','#f3ead8','#8d6e5d'],roof:'#cf6f5c',wall:'#fdf6ea',spike:['#7a3f63','#96527a','#b9779b'],pad:['#6fae97','#92c7a6','#f6c7b2'],cloud:['#ffffff','#eaf2f1'],conf:['#ffffff','#f0a58c','#8cc3cf','#f6d58c','#b8dccb'],dust:'gull'},
{name:'Harvest',sky:['#fdebc9','#fbd9b0','#f3bd96'],sun:['#fde3b4','#fcd193','#f9b873','#fff1cf'],sunAt:[.62,7.4,3.1],
 hills:[['#f0c8a4','#e9bb98'],['#dfa48f','#d2947f'],['#b97b7e','#a96c73'],['#8d5c70','#7e5066']],
 ground:['#e3ab55','#d69845','#c17f3c','#a26537','#824f38'],fore:['#5f3a3f','#4a2d37'],water:['#a8c6c1','#7fabb0','#55868f'],sh:'#4a2238',
 tree:['#c8644a','#dd8450','#eeb05e','#8a4a5c','#f5d08a','#6b4148'],roof:'#8b4a52',wall:'#f8e6c6',spike:['#4c2f4e','#64405f','#855a78'],pad:['#8aa56a','#a9bd7c','#f0a878'],cloud:['#fff3dc','#fbdfc0'],conf:['#fff1d6','#e58a4c','#c8644a','#f5cf78','#a96c73'],dust:'leaf'},
{name:'Lantern night',sky:['#2b3158','#4a4a7c','#8a6a90'],sun:['#5a5a8c','#77719c','#b9a9bf','#fdf3d9'],sunAt:[.70,11.0,1.5],
 hills:[['#6a5f8d','#5f5684'],['#544f80','#4a4675'],['#434272','#3a3a67'],['#34355f','#2d2e55']],
 ground:['#8d86ba','#7a74ac','#666199','#524e84','#403d6d'],fore:['#25264b','#1b1c3b'],water:['#7a8fc4','#586fae','#3b4d8e'],sh:'#0e1030',
 tree:['#4d5b8c','#5f6ea0','#7b86b4','#f2b75f','#fbe0a0','#39365f'],roof:'#b9617a',wall:'#c9b9d6',spike:['#b2476b','#cf6482','#e88fa0'],pad:['#6fa3a8','#8fbdbb','#f4b0c0'],cloud:['#6f6a9a','#5b588a'],conf:['#fff0c8','#f2b75f','#e88fa0','#a9b4e6','#ffffff'],dust:'glow',night:1},
{name:'First snow',sky:['#cfdcee','#e4e6f2','#f9e6e6'],sun:['#f4e9ee','#fbe3e2','#fbd3cf','#fffaf6'],sunAt:[.36,8.6,2.3],
 hills:[['#dbe2f0','#d0d9ea'],['#c0cce3','#b2c0db'],['#a0b1d3','#92a4c9'],['#8093bd','#7386b1']],
 ground:['#fbfaf9','#e9edf6','#d3dcec','#b8c5df','#9aabce'],fore:['#6479a8','#506594'],water:['#bfe0ea','#93c3da','#659cc2'],sh:'#38446e',
 tree:['#5f8a92','#7ba3a5','#fbfaf9','#c9808a','#dfe7f2','#6d5e6f'],roof:'#fbfaf9',wall:'#d69a86',spike:['#4b5f96','#6b80b3','#94a7d0'],pad:['#d8eaf2','#f3f9fb','#f4bcc0'],cloud:['#ffffff','#e6ebf6'],conf:['#ffffff','#f2a9a4','#b2c4e6','#f8dca0','#93c3da'],dust:'snow'}];
const hex=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const css=(c,a)=>`rgba(${c.map(v=>Math.round(v*255)).join()},${a==null?1:a})`;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const shade=(h,k)=>{const c=typeof h==='string'?hex(h):h;return k<0?mix(c,[.16,.10,.24],-k):mix(c,[1,.99,.95],k)};
root.FoldWorlds={W,hex,css,mix,shade};
})(typeof window!=='undefined'?window:globalThis);
