const MapGen = (() => {
  function generate(cityIndex){
    const city = CITIES[cityIndex];
    const layers = [];
    layers.push([{id:'n0_0', type:NODE_TYPES.START, layer:0, col:0, visited:true, accessible:false}]);
    // Important v4 rule: the first real decision is always punchy.
    layers.push([
      {id:'n1_0', type:NODE_TYPES.BATTLE, layer:1, col:0},
      {id:'n1_1', type:NODE_TYPES.RECRUIT, layer:1, col:1},
    ]);
    const contentSizes = city.final ? [3,3,3,2] : [3,4,3,3];
    for(let i=0;i<contentSizes.length;i++){
      const size = contentSizes[i];
      const layer = i+2;
      layers.push(Array.from({length:size},(_,col)=>({
        id:`n${layer}_${col}`,
        type: pickType(city, i, col),
        layer,
        col,
      })));
    }
    const bossLayer = layers.length;
    layers.push([{id:`n${bossLayer}_0`, type:NODE_TYPES.BOSS, layer:bossLayer, col:0, boss:city.boss}]);

    const edges = [];
    for(let i=0;i<layers.length-1;i++) edges.push(...connect(layers[i], layers[i+1]));
    const nodes = {};
    layers.flat().forEach(n=>{ n.visited=!!n.visited; n.accessible=false; nodes[n.id]=n; });
    edges.filter(e=>e.from==='n0_0').forEach(e=>nodes[e.to].accessible=true);
    return {cityIndex, nodes, edges, layers};
  }

  function pickType(city, layerIndex, col){
    if(city.final){
      const final = [NODE_TYPES.ELITE, NODE_TYPES.ITEM, NODE_TYPES.ELITE, NODE_TYPES.REST, NODE_TYPES.ELITE, NODE_TYPES.EVENT];
      return final[(layerIndex*2+col)%final.length];
    }
    const table = [
      [NODE_TYPES.BATTLE,NODE_TYPES.RECRUIT,NODE_TYPES.ITEM,NODE_TYPES.BATTLE,NODE_TYPES.EVENT],
      [NODE_TYPES.BATTLE,NODE_TYPES.ITEM,NODE_TYPES.ELITE,NODE_TYPES.REST,NODE_TYPES.RECRUIT],
      [NODE_TYPES.ELITE,NODE_TYPES.EVENT,NODE_TYPES.ITEM,NODE_TYPES.BATTLE],
      [NODE_TYPES.REST,NODE_TYPES.ELITE,NODE_TYPES.ITEM,NODE_TYPES.RECRUIT],
    ];
    return pick(table[layerIndex] || table[0]);
  }

  function connect(fromLayer, toLayer){
    const N=fromLayer.length, M=toLayer.length, edges=[];
    if(N===1) return toLayer.map(t=>({from:fromLayer[0].id,to:t.id}));

    // Base fan-out from each origin.
    for(let i=0;i<N;i++){
      const pos = M===1 ? 0 : i*(M-1)/(N-1);
      const left = Math.max(0, Math.floor(pos));
      const right = Math.min(M-1, Math.ceil(pos));
      edges.push({from:fromLayer[i].id,to:toLayer[left].id});
      if(right!==left) edges.push({from:fromLayer[i].id,to:toLayer[right].id});
      // Add a tiny cross-link on wide layers so branches do not die visually.
      if(M > 2){
        const extra = Math.min(M-1, Math.max(0, Math.round(pos + (i%2===0 ? 1 : -1))));
        if(extra!==left && extra!==right) edges.push({from:fromLayer[i].id,to:toLayer[extra].id});
      }
    }

    // Ensure every destination has at least one incoming edge.
    for(let j=0;j<M;j++){
      const targetId = toLayer[j].id;
      if(!edges.some(e=>e.to===targetId)){
        const sourceIdx = N===1 ? 0 : Math.round(j*(N-1)/Math.max(1,M-1));
        edges.push({from:fromLayer[sourceIdx].id,to:targetId});
      }
    }

    // Deduplicate.
    const seen = new Set();
    return edges.filter(e=>{
      const key = `${e.from}->${e.to}`;
      if(seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function advance(map,nodeId){
    const n=map.nodes[nodeId];
    if(!n) return;
    n.visited=true; n.accessible=false;
    Object.values(map.nodes).forEach(x=>{ if(x.layer===n.layer && x.id!==n.id) x.accessible=false; });
    map.edges.filter(e=>e.from===nodeId).forEach(e=>{ if(map.nodes[e.to]) map.nodes[e.to].accessible=true; });
  }

  return {generate, advance};
})();
