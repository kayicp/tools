// Random-story stress test: `npx tsx scripts/fuzz.ts 2000`. Reports crashes, jumps, hidden speakers, stacked characters, things off the set.
// Known leftovers (2026-12-27, per 2000): speaker off screen 4, jump 2.
import { compileScripts } from "../src/compile"; import { estimate, anchorTime } from "../src/timing";
import { buildWorld, sample, sampleThings } from "../src/world"; import { buildCameras, camX } from "../src/camera";
const ids=["momo","kiki","pip"], places=["park","market","home_living","burrow_village","bakery_inside"];
const series:any={schemaVersion:"1.0",series:{title:"F",slug:"f"},cast:ids.map(id=>({id,displayName:id,species:"bunny",colors:{main:"mint"}})),locations:places.map(id=>({id,backdrop:id}))};
const acts=["X waves","X hugs Y","X leaves","X comes back","X runs away","X walks to Y","X sneaks away","X takes out cookie","X takes out bread","X puts cookie down","X puts bread down","X takes cookie","X gives cookie to Y","X eats cookie","X drops cookie","X feeds Y cookie","X sits","X stands up","X lies down","X gets up","X trips","X jumps","X chases Y","X follows Y","X goes outside","X goes home","X pats Y","X holds hands with Y","X and Y share the pie","X puts hat on Y","X tucks Y in","X goes to bed","X stirs the soup","X sweeps","X backs away","X peeks","fireworks","X shows cookie","X hides cookie","X opens the door","X knocks","X high fives Y","X dances","X faints"];
let seed=1; const rnd=(n:number)=>{seed=(seed*48271)%2147483647; return seed%n;};
const found=new Map<string,{n:number,ex:string}>();
const hit=(k:string,ex:string)=>{const f=found.get(k)??{n:0,ex}; f.n++; if(ex.length<f.ex.length) f.ex=ex; found.set(k,f);};
const N=Number(process.argv[2]??300);
for(let r=0;r<N;r++){
  seed=r*7919+13; const l=places[rnd(5)]!; const here=ids.slice(0,2+rnd(2));
  const sees=Array.from({length:6},()=>{const x=here[rnd(here.length)]!; const o=here.filter(h=>h!==x); return acts[rnd(acts.length)]!.replace("X",x).replace("Y",o[rnd(o.length)]!);});
  const src=`EPISODE 1: T\nSCENE: ${l} | day | cozy_slow\nHERE: ${here.join(", ")}\n`+sees.map((s,i)=>`${here[i%here.length]}: Look at this one now.\nSEE: ${s}`).join("\n");
  const id=`${r} ${l} ${here.length}: ${sees.join(" / ")}`;
  try{
    const ep=compileScripts(src,series)[0]!.episode, tm=estimate(ep), ws=buildWorld(series,ep,{lines:tm.lines,anchor:(a:any)=>anchorTime(ep,tm,a)});
    const spk=(t:number)=>ep.voiceover.find((v:any)=>t>=tm.lines[v.id]!.start&&t<tm.lines[v.id]!.end)?.speaker;
    const quiet=(t:number)=>!Object.values(tm.lines).some((v:any)=>t>=v.start-0.8&&t<v.end+0.25), talking=(t:number)=>Object.values(tm.lines).some((v:any)=>t>=v.start&&t<v.end);
    const cams=buildCameras(ws,spk,quiet,talking); const seen=new Set<string>(); const once=(k:string,t:number)=>{if(!seen.has(k)){seen.add(k);hit(k,`t=${t.toFixed(1)} ${id}`);}};
    ws.forEach((w,i)=>{ let last=new Map<string,number>(); let off=0; const inside=new Map<string,number>();
      for(let t=w.t0;t<Math.min(w.t1,tm.total);t+=1/30){
        const ps=sample(w,t,spk(t)).filter(p=>p.visible), c=camX(cams[i]!,t), th=sampleThings(w,t);
        for(const p of ps){ if(Number.isNaN(p.x)) once("NaN x",t); const d=Math.abs(p.x-(last.get(p.character)??p.x)); if(d>50) once("jump",t); }
        const m=ps.find(p=>p.character===spk(t)&&p.x>=0&&p.x<=w.width); if(m&&(m.x-c<60||m.x-c>1020)) { if(++off===20) once("speaker off screen >0.7s",t); }
        for(const a of ps) for(const b of ps) if(a.character<b.character){ const k=a.character+b.character; const still=Math.abs(a.x-(last.get(a.character)??a.x))<0.5&&Math.abs(b.x-(last.get(b.character)??b.x))<0.5;
          if(still&&Math.abs(a.x-b.x)<100){ inside.set(k,(inside.get(k)??0)+1); if(inside.get(k)===45) once("two standing inside each other >1.5s",t);} else inside.set(k,0); }
        for(const q of th) if(q.shown&&!q.holder&&q.x!==undefined&&(q.x+(q.dx??0)<0||q.x+(q.dx??0)>w.width)) once("floor thing outside the world",t);
        last=new Map(ps.map(p=>[p.character,p.x]));
      }});
  }catch(e){ hit("CRASH "+(e as Error).message.slice(0,80),id); }
}
for(const [k,v] of [...found].sort((a,b)=>b[1].n-a[1].n)) console.log(`${v.n}x ${k}\n     ${v.ex}`);
console.log("done",N);
