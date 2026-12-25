import { write } from './sculpt.mjs';
import { box, person, rod, turned, prism, plate } from './solid.mjs';
const t=Date.now();
const p = person({coat:true, hair:'bob', hands:[[-14,96,30],[16,100,32]], at:[0,0,0]});
const q = person({pose:'sit', hair:'short', at:[70,0,0], hands:[[-14,62,34],[14,62,34]]});
const o={}; for(const [k,v] of Object.entries(p)) o['a-'+k]=v; for(const [k,v] of Object.entries(q)) o['b-'+k]=v;
o.box=box(150,0,0,60,80,50,6); o.lathe=turned([[10,0],[10,20],[14,30],[14,40]],[210,0,0]); o.rod=rod([230,0,0],[260,60,20],4); const m=prism(plate(40,40,8),4,[plate(20,20,4)]); o.prism=m;
console.log(Date.now()-t); await write('sequencing-lab', o);
