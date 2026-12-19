// DRAFT art for burrow_village strip (3240x1920), waiting for creator look-check. Port to TSX after approval, then trash this.
// Run: node burrow_village.draft.js  -> writes village.svg next to it (render with rsvg-convert).
let seed=7; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const o=[]; const p=s=>o.push(s);
const rect=(x,y,w,h,f,r=0,e='')=>p(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`);
const circ=(x,y,r,f,e='')=>p(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`);
const ell=(x,y,a,b,f,e='')=>p(`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`);
const path=(d,f,e='')=>p(`<path d="${d}" fill="${f}" ${e}/>`);
const G={d:'#3f7d32',m:'#5fa83b',l:'#8fd04f',h:'#c4ec7a'};
p(`<svg xmlns="http://www.w3.org/2000/svg" width="3240" height="1920" viewBox="0 0 3240 1920">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58b7f0"/><stop offset="1" stop-color="#d9f3ff"/></linearGradient>
<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd04f"/><stop offset="1" stop-color="#4f9a33"/></linearGradient>
<linearGradient id="path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c99a"/><stop offset="1" stop-color="#cf9f6d"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfeaff"/><stop offset="1" stop-color="#6fb9e0"/></linearGradient></defs>`);
rect(0,0,3240,1200,'url(#sky)');
function cloud(x,y,s){[[0,20,70],[90,-10,100],[200,15,78],[280,40,52],[-70,45,48]].forEach(([a,b,r])=>circ(x+a*s,y+b*s+14,r*s,'#c9e7f8'));
[[0,20,70],[90,-10,100],[200,15,78],[280,40,52],[-70,45,48]].forEach(([a,b,r])=>circ(x+a*s,y+b*s,r*s,'#fff'));}
cloud(300,150,1);cloud(1450,100,1.2);cloud(2500,190,.9);cloud(1000,330,.55);cloud(2050,360,.6);
// far treeline
for(let x=-50;x<3300;x+=130){circ(x,800+R()*120,150+R()*70,'#6fae8e')}
// far houses
function far(x,w,h,roof){rect(x,900-h,w,h+300,'#f1dcc8',16);path(`M${x-30} ${910-h}L${x+w/2} ${770-h}L${x+w+30} ${910-h}Z`,roof,`stroke="${roof}" stroke-width="28" stroke-linejoin="round"`);rect(x+w*.35,960-h,w*.3,w*.34,'#88bcd4',40);}
far(470,190,230,'#c96f62');far(1420,210,300,'#8b7fc0');far(1780,180,210,'#d98b4e');far(2900,210,260,'#c96f62');
for(let x=-50;x<3300;x+=150){circ(x,1030+R()*70,140+R()*50,G.m);circ(x-40,970+R()*50,45,G.l)}
rect(0,1080,3240,840,'url(#grass)');
function tree(x,y,s){rect(x-38*s,y-420*s,76*s,430*s,'#7a4b2c',30*s);rect(x-38*s,y-420*s,30*s,430*s,'#9b6a3f',15*s);
 const C=[[-230,-520,190],[230,-540,200],[0,-470,240],[-150,-760,210],[160,-780,220],[0,-950,210]];
 C.forEach(([a,b,r])=>circ(x+a*s+22*s,y+b*s+30*s,r*s,G.d));
 C.forEach(([a,b,r])=>circ(x+a*s,y+b*s,r*s,G.m));
 C.forEach(([a,b,r])=>circ(x+(a-r*.28)*s,y+(b-r*.3)*s,r*.6*s,G.l));
 for(let i=0;i<38;i++){const [a,b,r]=C[i%6],t=R()*6.28,d=R()*r*.8;ell(x+(a+Math.cos(t)*d)*s,y+(b+Math.sin(t)*d)*s,(12+R()*14)*s,(9+R()*9)*s,G.h)}}
function bush(x,y,s,fl){[[0,0,90],[110,20,75],[-105,25,70],[30,-55,75]].forEach(([a,b,r])=>{circ(x+a*s+12*s,y+b*s+16*s,r*s,G.d)});[[0,0,90],[110,20,75],[-105,25,70],[30,-55,75]].forEach(([a,b,r])=>{circ(x+a*s,y+b*s,r*s,G.m);circ(x+(a-25)*s,y+(b-28)*s,r*.5*s,G.l)});
 if(fl)for(let i=0;i<7;i++)flower(x-140*s+R()*280*s,y-70*s+R()*110*s,s*.8,fl);}
function flower(x,y,s,c){for(let k=0;k<5;k++){const t=k*1.2566;circ(x+Math.cos(t)*17*s,y+Math.sin(t)*17*s,16*s,c)}circ(x,y,13*s,'#ffd54a')}
function roof(x,w,y,h,c,dk,hi){const id='r'+x;
 const d=`M${x-70} ${y+h}Q${x-85} ${y+h-30} ${x-40} ${y+h-60}L${x+w*.2} ${y+25}Q${x+w*.23} ${y} ${x+w*.28} ${y}L${x+w*.72} ${y}Q${x+w*.77} ${y} ${x+w*.8} ${y+25}L${x+w+40} ${y+h-60}Q${x+w+85} ${y+h-30} ${x+w+70} ${y+h}Z`;
 p(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
 rect(x-55,y+h-10,w+110,48,dk,24);path(d,c);p(`<g clip-path="url(#${id})">`);
 for(let j=0,yy=y+55;yy<y+h+60;yy+=62,j++)for(let xx=x-110+(j%2)*42;xx<x+w+120;xx+=84){circ(xx,yy+9,47,dk);circ(xx,yy,45,c);ell(xx-13,yy+12,17,11,hi)}
 p('</g>');rect(x+w*.2,y-18,w*.6,44,dk,22);rect(x+w*.21,y-18,w*.58,28,hi,14);}
function win(x,y,w,h,sh){if(sh){rect(x-w*.42,y+w*.35,w*.38,h-w*.35,sh,20);rect(x+w*1.04,y+w*.35,w*.38,h-w*.35,sh,20);}
 const a=(g,f)=>path(`M${x-g} ${y+h+g}V${y+w/2}A${w/2+g} ${w/2+g} 0 0 1 ${x+w+g} ${y+w/2}V${y+h+g}Z`,f);
 a(30,'#d9b98a');a(22,'#fff3d6');a(0,'url(#glass)');
 path(`M${x} ${y+w*.5}Q${x+w*.12} ${y+h*.75} ${x} ${y+h}L${x} ${y+h}Z`,'#ff9db0');
 path(`M${x} ${y+w*.4}Q${x+w*.38} ${y+h*.5} ${x} ${y+h*.85}Z`,'#ff9db0');path(`M${x+w} ${y+w*.4}Q${x+w*.62} ${y+h*.5} ${x+w} ${y+h*.85}Z`,'#ff9db0');
 rect(x+w/2-10,y,20,h,'#fff3d6');rect(x,y+h*.6,w,20,'#fff3d6');
 rect(x-45,y+h+15,w+90,85,'#a8673a',30);rect(x-45,y+h+15,w+90,35,'#c98b55',18);
 for(let i=0;i<5;i++){circ(x+i*w/4,y+h,38,G.m);flower(x+i*w/4,y+h-15,.95,['#ff6f91','#fff','#ff9f43'][i%3])}}
function door(x,y,w,h,c,dk){const a=(g,f)=>path(`M${x-g} ${y+h}V${y+w/2}A${w/2+g} ${w/2+g} 0 0 1 ${x+w+g} ${y+w/2}V${y+h}Z`,f);
 a(34,'#d9b98a');a(25,'#fff3d6');a(0,dk);path(`M${x} ${y+h}V${y+w/2}A${w/2} ${w/2} 0 0 1 ${x+w-22} ${y+w*.3}V${y+h}Z`,c);
 circ(x+w/2,y+w*.55,w*.22,'#fff3d6');circ(x+w/2,y+w*.55,w*.17,'url(#glass)');circ(x+w*.8,y+h*.62,20,'#ffcf3f');
 rect(x-60,y+h-15,w+120,55,'#b9a58e',26);rect(x-60,y+h-15,w+120,28,'#e3d5bf',14);}
function awning(x,y,w,c){const n=8,s=w/n;for(let i=0;i<n;i++){const f=i%2?'#fff3d6':c;path(`M${x+i*s} ${y}H${x+(i+1)*s}V${y+115}A${s/2} ${s/2} 0 0 1 ${x+i*s} ${y+115}Z`,f);}rect(x-15,y-25,w+30,52,'#7b2e3b',26);rect(x,y+27,w,22,'#000','0','opacity=".12"');}
function lamp(x,y){rect(x-17,y-640,34,650,'#3d4670',17);rect(x-55,y-30,110,55,'#3d4670',26);circ(x,y-700,125,'#fff3a8','opacity=".35"');rect(x-62,y-775,124,155,'#ffe27a',48);path(`M${x-100} ${y-745}Q${x} ${y-890} ${x+100} ${y-745}Z`,'#3d4670');}
function crate(x,y,s){rect(x,y,190*s,150*s,'#8a5328',22*s);rect(x,y,175*s,135*s,'#d89a55',20*s);rect(x+18*s,y+58*s,140*s,18*s,'#a8673a',9*s);
 for(let i=0;i<4;i++){path(`M${x+(20+i*40)*s} ${y+10*s}l${20*s} ${-75*s}l${20*s} ${75*s}Z`,G.m);ell(x+(40+i*40)*s,y+5*s,27*s,38*s,'#ff8a2a')}}
// bakery
function house(x,w,top,wall,sh,hi){rect(x,top,w,1185-top,sh,30);rect(x,top,w-45,1185-top,wall,30);rect(x+25,top+30,60,1090-top,hi,30);rect(x-15,1130,w+30,75,'#b9a58e',30);}
function smoke(x,y){circ(x,y,45,'#fff','opacity=".9"');circ(x+55,y-85,62,'#fff','opacity=".75"');circ(x+140,y-190,80,'#fff','opacity=".55"');}
rect(1180,200,120,260,'#9a4a3f',24);rect(1158,175,164,70,'#7b2e3b',30);smoke(1245,120);
house(640,780,610,'#ffb25c','#e07f3a','#ffcf94');roof(640,780,270,390,'#b83b4b','#7b2e3b','#e06b72');
win(770,760,250,270);door(1110,585,240,600,'#4f9e9b','#2f6b70');awning(690,690,400,'#e2495b');
rect(870,455,320,150,'#7b2e3b',70);rect(885,465,290,120,'#fff3d6',58);
ell(1030,525,105,42,'#c97b2d');ell(1020,515,100,37,'#f0aa4f');[-45,0,45].forEach(d=>ell(1020+d,510,11,27,'#ffe0a0'));
// house
rect(2580,230,110,260,'#6b5b9e',24);rect(2558,205,154,70,'#4a3d78',30);smoke(2640,145);
house(2140,690,600,'#c9a6f0','#9272c4','#e6d2ff');roof(2140,690,280,370,'#2f8f9d','#1d5f70','#67c3c9');
door(2230,600,240,585,'#f0725c','#b34436');win(2580,765,190,250,'#2f8f9d');
circ(2485,495,92,'#fff3d6');circ(2485,495,68,'url(#glass)');rect(2476,425,18,140,'#fff3d6');rect(2415,486,140,18,'#fff3d6');
// path
path('M0 1190Q800 1160 1600 1195T3240 1185V1580Q2400 1625 1600 1580T0 1595Z','url(#path)');
for(let j=0,y=1225;y<1570;y+=72,j++)for(let x=-40+(j%2)*65;x<3300;x+=132){const a=48+R()*13,b=25+R()*6,xx=x+R()*22,yy=y+R()*12;ell(xx+5,yy+8,a,b,'#b98a5c');ell(xx,yy,a,b,'#e0bb8d');ell(xx-14,yy-8,a*.45,b*.35,'#f3dcb8');}
// well
ell(1640,1205,250,50,'#000','opacity=".14"');
rect(1470,640,42,450,'#7a4b2c',18);rect(1768,640,42,450,'#7a4b2c',18);rect(1490,780,300,32,'#9b6a3f',16);
rect(1634,800,12,130,'#e8d9b5');rect(1585,905,110,105,'#a8673a',30);
roof(1470,340,450,215,'#e8833a','#a8501f','#ffb271');
rect(1435,990,410,220,'#8d93a8',70);
for(let j=0;j<3;j++)for(let i=0;i<4;i++){rect(1452+i*96+(j%2)*12,1012+j*64,86,52,'#c3c9da',25);rect(1462+i*96+(j%2)*12,1018+j*64,42,18,'#e6eaf4',9)}
// flower cart
ell(1975,1215,200,42,'#000','opacity=".14"');rect(1815,990,310,140,'#a8673a',38);rect(1815,990,310,55,'#c98b55',26);
for(let i=0;i<6;i++){circ(1855+i*46,960-(i%2)*55,58,G.m);flower(1855+i*46,935-(i%2)*65,1.6,['#ff6f91','#ffffff','#ff9f43','#b77cf0'][i%4])}
[1885,2060].forEach(x=>{circ(x,1150,82,'#7a4b2c');circ(x,1150,57,'#e0bb8d');circ(x,1150,25,'#7a4b2c')});
// left tree + bench
tree(300,1190,1);
ell(330,1220,270,42,'#000','opacity=".14"');rect(130,900,400,62,'#e2495b',30);rect(130,980,400,62,'#e2495b',30);rect(160,940,35,260,'#7b2e3b',17);rect(465,940,35,260,'#7b2e3b',17);rect(100,1070,460,70,'#f06a78',34);
lamp(590,1190);lamp(2085,1190);crate(670,1070,1);crate(2820,1100,.75);bush(2105,1150,.65,'#ff6f91');bush(1395,1155,.55,'#fff');
// signpost
tree(3230,1185,.85);
rect(3040,700,42,510,'#7a4b2c',20);
path('M2935 735H3140L3205 800L3140 865H2935Z','#ffd166','stroke="#a8673a" stroke-width="18" stroke-linejoin="round"');
path('M3170 910H2980L2915 970L2980 1030H3170Z','#8fe0c8','stroke="#a8673a" stroke-width="18" stroke-linejoin="round"');
// foreground
function fence(x0,x1,y){rect(x0,y+65,x1-x0,38,'#d9c39c',19);for(let x=x0;x<x1;x+=115){rect(x+10,y+10,72,260,'#d9c39c',36);rect(x,y,72,260,'#fff3d6',36)}}
fence(250,950,1660);fence(2050,2800,1670);
for(let i=0;i<55;i++)flower(R()*3240,1630+R()*270,.8+R()*.7,['#ff6f91','#fff','#ff9f43','#b77cf0'][i%4]);
bush(120,1800,1.6,'#ff6f91');bush(1150,1850,1.3,'#b77cf0');bush(1900,1860,1.2,'#ff9f43');bush(3100,1810,1.6,'#fff');
p('</svg>');
require('fs').writeFileSync(__dirname+'/village.svg',o.join('\n'));
