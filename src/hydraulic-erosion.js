// hydraulic-erosion.js
// Erosão hidráulica por gotas + talude térmico. Simulação sob demanda, não roda no boot.
function rng32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function noise2(x, y, seed) {
  const hash = (a,b) => {
    let n = Math.imul(a|0,0x45d9f3b) ^ Math.imul(b|0,0x119de1f3) ^ seed;
    n = Math.imul(n ^ (n>>>16),0x45d9f3b); n = Math.imul(n ^ (n>>>16),0x45d9f3b);
    return ((n ^ (n>>>16))>>>0)/4294967296;
  };
  const ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy;
  const u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy);
  const a=hash(ix,iy), b=hash(ix+1,iy), c=hash(ix,iy+1), d=hash(ix+1,iy+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function erodeBatch(w,h,map,sediment,flow,erosion,deposition,p,start,count,seed) {
  const rand=rng32(seed), radius=Math.max(1,Math.min(4,p.erosionRadius|0));
  for(let drop=start;drop<start+count;drop++) {
    let x=1+rand()*(w-3), y=1+rand()*(h-3), dx=0,dy=0,speed=1,water=1,carried=0;
    for(let life=0;life<p.maxLifetime;life++) {
      const ix=x|0, iy=y|0, fx=x-ix, fy=y-iy;
      if(ix<1||iy<1||ix>=w-2||iy>=h-2) break;
      const i=iy*w+ix, h00=map[i],h10=map[i+1],h01=map[i+w],h11=map[i+w+1];
      const gx=(h10-h00)*(1-fy)+(h11-h01)*fy, gy=(h01-h00)*(1-fx)+(h11-h10)*fx;
      dx=dx*p.inertia-gx*(1-p.inertia); dy=dy*p.inertia-gy*(1-p.inertia);
      const len=Math.hypot(dx,dy);
      if(len<1e-6){const a=rand()*Math.PI*2;dx=Math.cos(a);dy=Math.sin(a);}else{dx/=len;dy/=len;}
      const nx=x+dx,ny=y+dy;
      if(nx<1||ny<1||nx>=w-2||ny>=h-2) break;
      const old=h00*(1-fx)*(1-fy)+h10*fx*(1-fy)+h01*(1-fx)*fy+h11*fx*fy;
      const nxi=nx|0,nyi=ny|0, nidx=nyi*w+nxi;
      const nfx=nx-nxi,nfy=ny-nyi;
      const nh=map[nidx]*(1-nfx)*(1-nfy)+map[nidx+1]*nfx*(1-nfy)+map[nidx+w]*(1-nfx)*nfy+map[nidx+w+1]*nfx*nfy;
      const delta=nh-old, slope=Math.max(p.minSlope,-delta);
      const capacity=Math.max(p.minSlope,slope*speed*water*p.sedimentCapacity);
      if(carried>capacity||delta>0){
        const amount=Math.max(0,delta>0?Math.min(delta,carried):(carried-capacity)*p.depositRate);
        map[i]+=amount;carried-=amount;deposition[i]+=amount;sediment[i]=Math.max(0,sediment[i]-amount);
      }else{
        const amount=Math.min((capacity-carried)*p.dissolveRate,Math.max(0,map[i]));
        if(amount>0){
          let samples=0;
          for(let oy=-radius;oy<=radius;oy++)for(let ox=-radius;ox<=radius;ox++)if(ox*ox+oy*oy<=radius*radius)samples++;
          const each=amount/Math.max(1,samples);
          for(let oy=-radius;oy<=radius;oy++)for(let ox=-radius;ox<=radius;ox++){
            if(ox*ox+oy*oy>radius*radius)continue;
            const pi=(iy+oy)*w+ix+ox,take=Math.min(each,Math.max(0,map[pi]));
            map[pi]-=take;erosion[pi]+=take;sediment[pi]+=take;carried+=take;
          }
        }
      }
      speed=Math.sqrt(Math.max(0.01,speed*speed-delta*p.gravity));
      water*=1-p.evaporationRate;flow[i]+=speed*water;
      x=nx;y=ny;if(water<0.01)break;
    }
    if(carried>0){const i=Math.max(0,Math.min(h-1,y|0))*w+Math.max(0,Math.min(w-1,x|0));map[i]+=carried;deposition[i]+=carried;}
  }
}
function workerTask(data) {
  const {w,h,map,sediment,flow,erosion,deposition,p,iterations,seed}=data;
  const rand=rng32(seed);
  for(let n=0;n<iterations;n++){
    // Worker usa o mesmo algoritmo de gota, implementado sem dependências externas.
    let x=1+rand()*(w-3),y=1+rand()*(h-3),dx=0,dy=0,spd=1,water=1,carry=0;
    for(let life=0;life<p.maxLifetime;life++){
      const ix=x|0,iy=y|0;if(ix<1||iy<1||ix>=w-2||iy>=h-2)break;
      const i=iy*w+ix,fx=x-ix,fy=y-iy;
      const gx=(map[i+1]-map[i])*(1-fy)+(map[i+w+1]-map[i+w])*fy;
      const gy=(map[i+w]-map[i])*(1-fx)+(map[i+w+1]-map[i+1])*fx;
      dx=dx*p.inertia-gx*(1-p.inertia);dy=dy*p.inertia-gy*(1-p.inertia);
      const l=Math.hypot(dx,dy);if(l<1e-6){dx=rand()-.5;dy=rand()-.5;}else{dx/=l;dy/=l;}
      const nx=x+dx,ny=y+dy;if(nx<1||ny<1||nx>=w-2||ny>=h-2)break;
      const old=map[i]*(1-fx)*(1-fy)+map[i+1]*fx*(1-fy)+map[i+w]*(1-fx)*fy+map[i+w+1]*fx*fy;
      const j=(ny|0)*w+(nx|0),ax=nx-(nx|0),ay=ny-(ny|0);
      const next=map[j]*(1-ax)*(1-ay)+map[j+1]*ax*(1-ay)+map[j+w]*(1-ax)*ay+map[j+w+1]*ax*ay;
      const delta=next-old,cap=Math.max(p.minSlope,Math.max(p.minSlope,-delta)*spd*water*p.sedimentCapacity);
      if(carry>cap||delta>0){const dep=Math.max(0,delta>0?Math.min(delta,carry):(carry-cap)*p.depositRate);map[i]+=dep;carry-=dep;deposition[i]+=dep;sediment[i]=Math.max(0,sediment[i]-dep);}
      else{const take=Math.min((cap-carry)*p.dissolveRate,Math.max(0,map[i]));map[i]-=take;carry+=take;erosion[i]+=take;sediment[i]+=take;}
      spd=Math.sqrt(Math.max(.01,spd*spd-delta*p.gravity));water*=1-p.evaporationRate;flow[i]+=spd*water;x=nx;y=ny;if(water<.01)break;
    }
    if(carry>0){const i=(Math.max(0,Math.min(h-1,y|0)))*w+Math.max(0,Math.min(w-1,x|0));map[i]+=carry;deposition[i]+=carry;}
  }
  postMessage({type:'done',map,sediment,flow,erosion,deposition},[map.buffer,sediment.buffer,flow.buffer,erosion.buffer,deposition.buffer]);
}
export const ErosionPresets=Object.freeze({
  fast:Object.freeze({iterations:5000,thermalIterations:1}),
  balanced:Object.freeze({iterations:16000,thermalIterations:2}),
  quality:Object.freeze({iterations:40000,thermalIterations:3}),
  ultra:Object.freeze({iterations:80000,thermalIterations:4})
});
const DEFAULTS=Object.freeze({
  seed:12345,scale:.004,amplitude:42,octaves:5,persistence:.5,lacunarity:2,
  iterations:5000,erosionRadius:2,inertia:.3,sedimentCapacity:4,minSlope:.01,
  depositRate:.3,dissolveRate:.3,evaporationRate:.02,gravity:4,maxLifetime:32,
  thermalIterations:1,thermalRate:.12,talusAngle:.8,batchSize:1000
});
export class HydraulicErosion {
  constructor(width,height,opts={}){
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<8||height<8)throw new RangeError('Resolução mínima: 8×8.');
    this.width=width;this.height=height;this.seed=(opts.seed??12345)|0;
    this.useWorker=!!opts.useWorker&&typeof Worker!=='undefined'&&typeof Blob!=='undefined';
    this.onProgress=typeof opts.onProgress==='function'?opts.onProgress:()=>{};
    this.params={...DEFAULTS,...opts,seed:this.seed};
    const n=width*height;this.heightmap=new Float32Array(n);this.sediment=new Float32Array(n);
    this.flow=new Float32Array(n);this.erosion=new Float32Array(n);this.deposition=new Float32Array(n);this._worker=null;
  }
  initFractal(options={}){
    const p={...this.params,...options};
    for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){
      let amp=1,freq=1,sum=0,norm=0;
      for(let o=0;o<p.octaves;o++){sum+=(noise2((x+(p.offsetX||0))*p.scale*freq,(y+(p.offsetY||0))*p.scale*freq,this.seed+o*1013)*2-1)*amp;norm+=amp;amp*=p.persistence;freq*=p.lacunarity;}
      this.heightmap[y*this.width+x]=sum/Math.max(.0001,norm)*p.amplitude;
    }
    this._normalize();return this;
  }
  loadHeightmap(data,scale=100){
    if(!data||data.length!==this.heightmap.length)throw new RangeError('Heightmap com tamanho incorreto.');
    for(let i=0;i<data.length;i++)this.heightmap[i]=data instanceof Float32Array?data[i]:data[i]/255*scale;
    this._normalize();return this;
  }
  _normalize(){
    let min=Infinity,max=-Infinity;for(const v of this.heightmap){min=Math.min(min,v);max=Math.max(max,v);}
    const range=max-min||1;for(let i=0;i<this.heightmap.length;i++)this.heightmap[i]=(this.heightmap[i]-min)/range;
  }
  async erode(options={}){
    const p={...this.params,...options},iterations=Math.max(0,Math.min(100000,p.iterations|0));
    let nonzero=false;for(let i=0;i<this.heightmap.length;i++)if(this.heightmap[i]!==0){nonzero=true;break;}
    if(!nonzero)this.initFractal(p);
    if(this.useWorker&&iterations)return this._workerRun(p,iterations);
    return this._mainRun(p,iterations);
  }
  _mainRun(p,iterations){
    let done=0;
    return new Promise((resolve,reject)=>{
      const step=()=>{
        try{
          const n=Math.min(Math.max(100,p.batchSize|0),iterations-done);
          if(n)erodeBatch(this.width,this.height,this.heightmap,this.sediment,this.flow,this.erosion,this.deposition,p,done,n,this.seed+done);
          done+=n;this.onProgress(iterations?done/iterations:1);
          if(done<iterations){setTimeout(step,0);return;}
          this._thermal(p);resolve(this._results());
        }catch(e){reject(e);}
      };step();
    });
  }
  _thermal(p){
    const w=this.width,h=this.height;
    for(let pass=0;pass<Math.max(0,p.thermalIterations|0);pass++){
      const delta=new Float32Array(w*h);
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const i=y*w+x,base=this.heightmap[i];let best=-1,diff=p.talusAngle;
        for(const j of [i-1,i+1,i-w,i+w]){const d=base-this.heightmap[j];if(d>diff){diff=d;best=j;}}
        if(best>=0){const move=Math.min(diff*p.thermalRate*.5,diff*.25);delta[i]-=move;delta[best]+=move;this.erosion[i]+=move;this.deposition[best]+=move;}
      }
      for(let i=0;i<delta.length;i++)this.heightmap[i]+=delta[i];
    }
  }
  _workerRun(p,iterations){
    return new Promise((resolve,reject)=>{
      // .name: na versão compactada as funções mudam de nome, e o worker precisa usar o mesmo
      const source='const '+rng32.name+' = ('+rng32.toString()+'); const workerTask = ('+workerTask.toString()+'); self.onmessage = (e) => workerTask(e.data);';
      const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      const worker=this._worker=new Worker(url);
      worker.onmessage=e=>{
        if(e.data.type==='done'){
          this.heightmap=e.data.map;this.sediment=e.data.sediment;this.flow=e.data.flow;
          this.erosion=e.data.erosion;this.deposition=e.data.deposition;
          worker.terminate();URL.revokeObjectURL(url);this._worker=null;
          this.onProgress(1);this._thermal(p);resolve(this._results());
        }
      };
      worker.onerror=e=>{worker.terminate();URL.revokeObjectURL(url);this._worker=null;reject(e.error||new Error(e.message));};
      worker.postMessage({w:this.width,h:this.height,map:this.heightmap,sediment:this.sediment,flow:this.flow,
        erosion:this.erosion,deposition:this.deposition,p,iterations,seed:this.seed},
        [this.heightmap.buffer,this.sediment.buffer,this.flow.buffer,this.erosion.buffer,this.deposition.buffer]);
    });
  }
  _results(){
    const w=this.width,h=this.height,normals=new Float32Array(w*h*3);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x,l=this.heightmap[y*w+Math.max(0,x-1)],r=this.heightmap[y*w+Math.min(w-1,x+1)];
      const d=this.heightmap[Math.max(0,y-1)*w+x],u=this.heightmap[Math.min(h-1,y+1)*w+x];
      let nx=l-r,ny=d-u,nz=2,len=Math.hypot(nx,ny,nz)||1;
      normals[i*3]=nx/len;normals[i*3+1]=ny/len;normals[i*3+2]=nz/len;
    }
    return {width:w,height:h,heightmap:this.heightmap,sediment:this.sediment,flow:this.flow,erosion:this.erosion,deposition:this.deposition,normals};
  }
  dispose(){this._worker?.terminate();this._worker=null;}
}
export default HydraulicErosion;
