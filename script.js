

const AU={ctx:null,musicOn:true,sfxOn:true,vary:1,lvl:{master:1,music:1,sfx:1},song:null,step:0,next:0,intensity:0};
function auInit(){
  if(AU.ctx){if(AU.ctx.state!=='running')AU.ctx.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  const c=AU.ctx=new C();

  AU.master=c.createGain();AU.master.connect(c.destination);
  const comp=c.createDynamicsCompressor();comp.connect(AU.master);
  const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=8500;lp.connect(comp);
  AU.sfxVol=c.createGain();AU.sfxVol.connect(lp);AU.musVol=c.createGain();AU.musVol.connect(lp);
  AU.sfx=c.createGain();AU.sfx.gain.value=.55;AU.sfx.connect(AU.sfxVol);
  AU.mus=c.createGain();AU.mus.gain.value=.34;
  AU.tape=c.createBiquadFilter();AU.tape.type='lowpass';AU.tape.frequency.value=4200;AU.mus.connect(AU.tape);AU.tape.connect(AU.musVol);
  AU.echo=c.createDelay(1);AU.echo.delayTime.value=.29;const fb=c.createGain();fb.gain.value=.38;
  const el=c.createBiquadFilter();el.type='lowpass';el.frequency.value=2600;
  AU.echo.connect(el);el.connect(fb);fb.connect(AU.echo);el.connect(lp);
  const n=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);let h=0;
  for(let i=0;i<d.length;i++){if(i%3===0)h=Math.random()*2-1;d[i]=h}
  AU.noise=n;
  AU.wow=c.createOscillator();AU.wow.frequency.value=.37;AU.wowG=c.createGain();AU.wowG.gain.value=14;AU.wow.connect(AU.wowG);AU.wow.start();
  applyVolume();AU.next=c.currentTime+.1;setInterval(musicTick,40);
}
function tone(f,dur,o={}){
  const c=AU.ctx;if(!c)return;const t=o.at||c.currentTime;
  const os=c.createOscillator(),g=c.createGain();os.type=o.type||'square';os.frequency.setValueAtTime(f*AU.vary,t);
  if(o.to)os.frequency.exponentialRampToValueAtTime(Math.max(20,o.to*AU.vary),t+dur);
  if(o.wow)AU.wowG.connect(os.detune);
  if(o.det)os.detune.value=o.det;
  const v=o.v??.2,a=o.a??.005;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  os.connect(g);g.connect(o.out||AU.sfx);
  if(o.echo){const s=c.createGain();s.gain.value=o.echo*(o.out===AU.mus?AU.lvl.music:AU.lvl.sfx);g.connect(s);s.connect(AU.echo)}
  os.start(t);os.stop(t+dur+.02);
}
function hiss(dur,o={}){
  const c=AU.ctx;if(!c)return;const t=o.at||c.currentTime;
  const s=c.createBufferSource();s.buffer=AU.noise;s.loop=true;
  const f=c.createBiquadFilter();f.type=o.type||'bandpass';f.Q.value=o.q??1;f.frequency.setValueAtTime((o.f||1500)*AU.vary,t);
  if(o.to)f.frequency.exponentialRampToValueAtTime(o.to*AU.vary,t+dur);
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.v??.2,t+(o.a??.004));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(o.out||AU.sfx);
  if(o.echo){const e=c.createGain();e.gain.value=o.echo*(o.out===AU.mus?AU.lvl.music:AU.lvl.sfx);g.connect(e);e.connect(AU.echo)}
  s.start(t,Math.random()*.5);s.stop(t+dur+.02);
}
function sfx(k,p=1){
  if(!AU.ctx||!AU.sfxOn)return;const now=AU.ctx.currentTime,r=()=>.94+Math.random()*.12;
  switch(k){
    case'swish':hiss(.11,{f:900*p,to:3800*p,v:.22,q:2.5});break;
    case'bigswish':hiss(.24,{f:300,to:2600,v:.32,q:2});break;
    case'hit':hiss(.07,{f:2400,to:500,v:.55,type:'lowpass'});tone(190*r()*p,.11,{to:55,v:.45,type:'triangle'});tone(760*p,.04,{to:300,v:.12});break;
    case'heavy':hiss(.22,{f:3200,to:180,v:.7,type:'lowpass'});tone(130*r(),.3,{to:30,v:.7,type:'sine'});tone(420,.09,{to:80,v:.2,type:'sawtooth'});break;
    case'heel':tone(1250*r(),.13,{to:640,v:.2,type:'square',echo:.3});hiss(.06,{f:5000,v:.35,q:1});tone(160,.12,{to:50,v:.4,type:'triangle'});break;
    case'launch':tone(220,.28,{to:1300,v:.25,type:'square',echo:.35});hiss(.2,{f:500,to:5000,v:.3});break;
    case'jump':tone(300,.12,{to:620,v:.14});break;
    case'djump':tone(430,.14,{to:980,v:.14,echo:.4});break;
    case'dash':hiss(.18,{f:5200,to:700,v:.3,q:1.5});break;
    case'chase':[0,4,7,12,16].forEach((s,i)=>tone(660*2**(s/12),.14,{at:now+i*.035,v:.13,echo:.5}));break;
    case'ping':tone(1760,.18,{v:.09,type:'sine',echo:.5});tone(2640,.12,{at:now+.03,v:.05,type:'sine'});break;
    case'charge':tone(180+p*220,.12,{to:260+p*300,v:.08+p*.03,type:'sawtooth'});break;
    case'full':[0,7,12].forEach(s=>tone(880*2**(s/12),.25,{v:.12,echo:.4}));break;
    case'hurt':tone(320,.25,{to:80,v:.35,type:'sawtooth'});hiss(.2,{f:900,v:.4});break;
    case'die':tone(520*r(),.35,{to:60,v:.22,echo:.4});hiss(.3,{f:2000,to:200,v:.3});[12,7,0].forEach((s,i)=>tone(523*2**(s/12),.12,{at:now+.05+i*.06,v:.08,type:'triangle',echo:.5}));break;
    case'shoot':tone(700*r(),.14,{to:180,v:.18,type:'triangle'});hiss(.06,{f:1200,v:.25});break;
    case'chomp':hiss(.08,{f:700,v:.45,type:'lowpass'});tone(110,.1,{to:60,v:.35,type:'square'});break;
    case'warn':tone(1180,.07,{v:.09});tone(1180,.07,{at:now+.1,v:.09});break;
    case'reflect':tone(1900,.2,{to:2600,v:.14,type:'triangle',echo:.5});break;

    case'mdown':hiss(.016,{f:3400*r(),v:.55,q:1.4});hiss(.008,{at:now+.002,f:8200,v:.3,type:'highpass'});tone(210*r(),.04,{to:85,v:.4,type:'sine'});tone(2300*r(),.012,{v:.07,type:'square'});break;
    case'mup':hiss(.011,{f:5200*r(),v:.36,q:1.8});tone(320*r(),.025,{to:170,v:.16,type:'sine'});break;
    case'openDir':hiss(.016,{f:3400,v:.5,q:1.4});tone(523,.09,{at:now+.04,v:.09,type:'triangle',echo:.4});tone(784,.13,{at:now+.1,v:.08,type:'triangle',echo:.5});hiss(.18,{at:now+.02,f:700,to:4200,v:.1,q:1.2});break;
    case'back':tone(660,.08,{v:.08,type:'triangle'});tone(440,.12,{at:now+.06,v:.08,type:'triangle',echo:.35});hiss(.12,{f:3200,to:700,v:.09});break;
    case'exec':hiss(.016,{f:3600,v:.55,q:1.4});hiss(.42,{f:260,to:6000,v:.2,q:1.1,echo:.3});[0,7,12,16,19].forEach((s,i)=>tone(440*2**(s/12),.34,{at:now+.07+i*.055,v:.07,type:'sine',echo:.55}));tone(70,.4,{to:220,v:.2,type:'sine'});break;
    case'ui':tone(660,.07,{v:.1});tone(990,.09,{at:now+.06,v:.1,echo:.3});break;
    case'error':tone(220,.18,{v:.2});tone(165,.3,{at:now+.12,v:.2,echo:.3});break;
    case'wave':[0,3,7,10,14].forEach((s,i)=>tone(392*2**(s/12),.5,{at:now+i*.08,v:.09,type:'triangle',echo:.6}));break;
    case'moon':tone(80,1.4,{to:28,v:.7,type:'sine'});hiss(1.2,{f:200,to:3000,v:.3,a:.6});break;
    case'boom':hiss(.45,{f:2600,to:90,v:.8,type:'lowpass',echo:.3});tone(150,.45,{to:26,v:.7,type:'sine'});tone(900,.12,{to:120,v:.18});break;
    case'meow':[0,.13].forEach((d,i)=>tone(i?980:620,.24,{at:now+d,to:i?560:1050,v:.17,type:'triangle',echo:.5}));[0,.07,.14].forEach(d=>tone(1320,.05,{at:now+d,v:.08}));break;
    case'grow':tone(110,.5,{to:620,v:.3,type:'triangle',echo:.35});tone(220,.35,{to:880,v:.1});break;
    case'porcelain':[1,1.34,1.78,2.4].forEach((k,i)=>tone(1250*k*r(),.3,{at:now+i*.018,v:.09,type:'sine',echo:.4}));hiss(.18,{f:5200,v:.35,type:'highpass'});break;
    case'glitchdie':for(let i=0;i<9;i++)tone(R(90,1600),.06,{at:now+i*.045,v:.2,type:i%2?'square':'sawtooth'});hiss(.5,{f:3000,v:.45,q:.4});break;
    case'crtoff':tone(2400,.5,{to:60,v:.22,type:'sine',echo:.5});tone(15000/4,.18,{to:900,v:.06});hiss(.08,{f:900,v:.4,type:'lowpass'});[0,-5,-12].forEach((s,i)=>tone(196*2**(s/12),1.3,{at:now+.35+i*.34,v:.1,type:'triangle',wow:1,echo:.6}));break;
    case'thud':hiss(.09,{f:500,to:120,v:.5*p,type:'lowpass'});tone(95*r(),.12,{to:45,v:.4*p,type:'sine'});break;
    case'tock':tone(430*r(),.09,{to:240,v:.25*p,type:'triangle',echo:.3});hiss(.04,{f:1800,v:.2*p});break;
    case'zap':tone(R(1500,3500),.04,{to:200,v:.07,type:'sawtooth'});break;
    case'sand':hiss(.6,{f:6000,to:900,v:.28,q:.7,echo:.4});tone(520,.5,{to:130,v:.18,type:'triangle',echo:.5});break;
    case'whip':hiss(.1,{f:1200,to:7000,v:.35,q:3});hiss(.05,{at:now+.09,f:4500,v:.6,type:'highpass'});break;
    case'splash':hiss(.4,{f:900*r(),to:3600,v:.3,q:.5,echo:.3});hiss(.25,{at:now+.05,f:5200,to:1400,v:.2,type:'highpass'});tone(160,.18,{to:60,v:.18,type:'sine'});break;
    case'drip':tone(520*r(),.13,{to:1500,v:.14,type:'sine',echo:.5});break;
    case'neigh':for(let i=0;i<7;i++)tone(980-i*85+(i%2)*160,.085,{at:now+i*.055,v:.1,type:'sawtooth',echo:.25});[0,.14,.28].forEach(d=>hiss(.05,{at:now+.1+d,f:800,v:.3,type:'lowpass'}));break;
    case'rev':tone(70,.55,{to:330,v:.25,type:'sawtooth'});tone(105,.55,{to:480,v:.1,type:'square'});hiss(.4,{f:600,to:2400,v:.2});break;
    case'horn':[0,.3].forEach(d=>{tone(392,.24,{at:now+d,v:.14,type:'square'});tone(494,.24,{at:now+d,v:.12,type:'square'})});break;
    case'siren':for(let i=0;i<4;i++)tone(i%2?960:700,.26,{at:now+i*.25,to:i%2?700:960,v:.11,type:'sawtooth',echo:.25});break;
    case'vroom':hiss(.8,{f:300,to:2200,v:.4,q:1});tone(90,.75,{to:190,v:.22,type:'sawtooth'});break;
    case'rumble':hiss(1.3,{f:190,to:60,v:.5,type:'lowpass',a:.25});tone(52,1.2,{to:30,v:.35,type:'sine'});break;
    case'slam':hiss(.35,{f:1800,to:90,v:.75,type:'lowpass'});tone(100*r(),.35,{to:28,v:.75,type:'sine'});tone(310,.07,{to:90,v:.15,type:'square'});break;
    case'clank':[1,1.47,2.09].forEach(k=>tone(520*k*r(),.12,{v:.09,type:'square'}));hiss(.05,{f:4200,v:.25});break;
    case'flicker':for(let i=0;i<5;i++)tone(1500-i*210,.035,{at:now+i*.028,v:.09,type:'square'});hiss(.12,{f:6000,to:900,v:.18});break;
    case'hold':[0,4,7,4].forEach((s,i)=>tone(784*2**(s/12),.14,{at:now+i*.13,v:.07,type:'sine',echo:.4}));break;
    case'heal':tone(880*r(),.12,{to:1320,v:.08,type:'sine',echo:.5});break;
    case'scratch':[0,.09,.16].forEach((d,i)=>hiss(.07,{at:now+d,f:i%2?2600:700,to:i%2?700:2600,v:.4,q:4}));break;
    case'beatdrop':[0,.16,.24,.4].forEach((d,i)=>{tone(150,.14,{at:now+d,to:40,v:.5,type:'sine'});if(i%2)hiss(.1,{at:now+d,f:2200,v:.35,q:.8})});break;
    case'rattle':for(let i=0;i<6;i++){tone(R(700,2100),.03,{at:now+i*.03,v:.05,type:'square'});hiss(.025,{at:now+i*.036,f:R(2000,6000),v:.18})}break;
    case'rank':[0,7,12].forEach((s,i)=>tone(523*2**((s+p)/12),.16,{at:now+i*.045,v:.07,echo:.4}));break;
  }
}

const SONGS={
 title:{bpm:72,root:220,ch:[[0,4,7,11],[-3,0,4,7],[-7,-3,0,4],[-8,-5,-1,4]],mel:[16,-99,19,-99,23,-99,-99,21,-99,-99,16,-99,14,-99,-99,-99],drum:0,wave:'triangle'},
 field:{bpm:96,root:196,ch:[[0,4,7,11],[2,5,9,12],[-3,0,4,7],[-7,-3,0,5]],mel:[12,-99,16,19,-99,23,-99,19,-99,16,-99,14,12,-99,-99,-99],drum:1,wave:'square'},
 hall:{bpm:84,root:174.6,ch:[[0,3,7,14],[-4,0,3,10],[1,5,8,12],[-5,-1,2,8]],mel:[19,-99,-99,18,-99,-99,15,-99,14,-99,-99,-99,20,-99,19,-99],drum:2,wave:'sine'},
 sky:{bpm:122,root:207.6,ch:[[0,3,7,10],[-2,2,5,9],[-4,0,3,7],[-5,-1,2,5]],mel:[24,19,-99,15,22,-99,19,-99,14,-99,19,22,-99,24,-99,26],drum:3,wave:'triangle'},
 road:{bpm:108,root:185,ch:[[0,3,7,10],[-4,0,3,7],[-2,2,5,9],[-5,-2,2,5]],mel:[15,-99,-99,19,22,-99,19,-99,-99,17,-99,15,-99,14,-99,-99],drum:1,wave:'square'},
 garden:{bpm:78,root:233,ch:[[0,4,7,14],[-5,-1,2,9],[-3,0,4,11],[-7,-3,0,7]],mel:[19,-99,23,-99,26,-99,23,19,-99,-99,21,-99,16,-99,-99,-99],drum:2,wave:'triangle'},
 pool:{bpm:100,root:220,ch:[[0,4,7,11],[-3,0,4,7],[-7,-3,0,4],[-5,-1,2,5]],mel:[19,-99,23,-99,24,23,-99,19,-99,16,-99,19,21,-99,-99,-99],drum:1,wave:'triangle'},
 porcelain:{bpm:88,root:261.6,ch:[[0,4,7,14],[-7,-3,0,4],[-3,0,4,11],[-5,-1,2,9]],mel:[24,28,31,-99,28,-99,26,-99,24,-99,19,21,23,-99,-99,-99],drum:0,wave:'sine'},
 deep:{bpm:132,root:164.8,ch:[[0,3,7,14],[-4,0,3,7],[-7,-4,0,5],[-5,-1,2,8]],mel:[19,-99,22,19,-99,26,-99,24,22,-99,19,-99,18,19,-99,15],drum:3,wave:'triangle'},
 city:{bpm:128,root:155.6,ch:[[0,3,7,10],[-4,0,3,8],[-2,1,5,8],[-5,-2,2,5]],mel:[12,-99,12,15,-99,19,18,-99,12,-99,22,-99,19,-99,15,13],drum:3,wave:'square'},
 office:{bpm:94,root:207.6,ch:[[0,4,7,11],[1,5,8,12],[-3,0,4,7],[-4,0,3,6]],mel:[16,-99,-99,19,-99,23,-99,-99,22,-99,-99,16,-99,15,-99,-99],drum:2,wave:'sine'},
 broadcast:{bpm:150,root:146.8,ch:[[0,3,7,10],[-4,0,3,7],[1,5,8,12],[-1,2,5,11]],mel:[24,-99,19,22,-99,24,26,-99,27,-99,26,24,22,-99,19,23],drum:3,wave:'sawtooth'},
 maze:{bpm:74,root:233,ch:[[0,4,7,11],[2,6,9,14],[0,4,7,14],[-4,0,3,7]],mel:[19,-99,-99,23,-99,-99,26,-99,30,-99,-99,26,-99,-99,23,-99],drum:0,wave:'sine'},
 columns:{bpm:66,root:196,ch:[[0,4,7,14],[-3,0,4,11],[-7,-3,0,4],[-6,-1,2,6]],mel:[24,-99,-99,-99,19,-99,23,-99,-99,-99,26,-99,25,-99,-99,-99],drum:0,wave:'triangle'},
 firefly:{bpm:60,root:174.6,ch:[[0,3,7,14],[-4,0,3,10],[-2,2,5,9],[-5,-2,3,7]],mel:[-99,-99,22,-99,-99,26,-99,-99,-99,-99,19,-99,-99,-99,27,-99],drum:0,wave:'sine'},
 mushroom:{bpm:86,root:220,ch:[[0,4,7,11],[-1,3,6,10],[-3,0,4,7],[-4,0,3,8]],mel:[16,-99,19,-99,18,-99,-99,23,-99,-99,16,-99,15,-99,-99,-99],drum:2,wave:'triangle'},
 lacewing:{bpm:138,root:155.6,ch:[[0,3,6,11],[1,4,7,12],[0,3,7,14],[-1,2,6,11]],mel:[24,23,-99,24,-99,18,-99,-99,27,26,-99,23,-99,19,18,-99],drum:3,wave:'triangle'},
 motel:{bpm:70,root:185,ch:[[0,3,7,11],[-4,0,3,7],[2,5,8,12],[-5,-1,2,6]],mel:[19,-99,-99,22,23,-99,19,-99,-99,18,-99,-99,15,-99,-99,-99],drum:0,wave:'triangle'},
 backroom:{bpm:80,root:146.8,ch:[[0,3,6,10],[1,5,8,12],[-2,1,5,8],[-1,2,5,8]],mel:[-99,-99,18,-99,-99,-99,19,-99,-99,-99,-99,13,-99,-99,12,-99],drum:2,wave:'sine'},
 ambush:{bpm:132,root:185,ch:[[0,3,7,11],[-4,0,3,7],[1,4,8,13],[-5,-1,2,6]],mel:[19,19,-99,22,23,-99,19,-99,18,-99,19,-99,15,-99,14,13],drum:3,wave:'square'},
 motel2:{bpm:62,root:164.8,ch:[[0,3,7,14],[-1,3,6,11],[-5,-2,2,7],[-6,-2,1,6]],mel:[24,-99,-99,-99,23,-99,-99,-99,18,-99,-99,-99,19,-99,-99,13],drum:0,wave:'sine'},
 motel3:{bpm:90,root:174.6,ch:[[0,4,8,11],[1,5,8,12],[0,3,6,11],[-1,3,6,10]],mel:[20,-99,16,-99,23,-99,-99,22,-99,16,-99,-99,15,-99,19,-99],drum:2,wave:'triangle'},
 voidfloor:{bpm:112,root:130.8,ch:[[0,1,7,12],[0,3,6,12],[-1,2,6,11],[0,1,6,13]],mel:[-99,24,-99,-99,25,-99,-99,-99,18,-99,19,-99,-99,-99,13,-99],drum:1,wave:'sine'},
 lift:{bpm:96,root:233,ch:[[0,4,7,11],[2,5,9,12],[4,7,11,14],[2,5,9,12]],mel:[16,-99,19,-99,23,-99,21,19,-99,16,-99,19,21,-99,-99,-99],drum:0,wave:'triangle'},
 janitor:{bpm:136,root:138.6,ch:[[0,3,7,10],[1,4,7,12],[0,3,6,10],[-1,2,6,9]],mel:[12,-99,15,12,-99,18,-99,12,19,-99,18,-99,15,13,12,-99],drum:3,wave:'square'},
 rich:{bpm:150,root:138.6,ch:[[0,3,7,12],[-4,0,3,8],[1,4,8,13],[-1,3,6,11]],mel:[24,-99,24,23,-99,19,-99,18,24,-99,27,-99,26,24,23,19],drum:3,wave:'sawtooth'},
 boss:{bpm:142,root:146.8,ch:[[0,3,7,12],[1,4,8,13],[0,3,6,12],[-1,3,6,11]],mel:[12,12,-99,13,-99,18,-99,19,12,-99,24,-99,23,19,-99,13],drum:3,wave:'sawtooth'}
};
function setSong(n){if(AU.song!==n){AU.song=n;AU.step=0}}
function musicTick(){
  const c=AU.ctx;if(!c||!AU.song||c.state!=='running')return;
  const S=SONGS[AU.song],d=60/S.bpm/4;
  if(AU.next<c.currentTime-.2)AU.next=c.currentTime+.05;
  while(AU.next<c.currentTime+.15){
    const s=AU.step%16,bar=Math.floor(AU.step/16),ch=S.ch[bar%4],t=AU.next,F=n=>S.root*2**(n/12);
    if(AU.musicOn){
      const M=AU.mus,hot=AU.intensity;
      if(s===0)ch.forEach((n,i)=>{tone(F(n),d*17,{at:t,v:.07,a:d*4,type:'sawtooth',det:i%2?9:-9,wow:1,out:M});tone(F(n+12),d*17,{at:t,v:.045,a:d*5,type:'sine',wow:1,out:M})});
      const m=S.mel[s];
      if(m>-90&&(bar%8<6||s<8))tone(F(m+(bar%4===2?-2:0)),d*5,{at:t,v:.09,type:S.wave==='sawtooth'?'square':S.wave,wow:1,out:M,echo:.35});
      if(s%2===0)tone(F(ch[(s/2)%4]+24),d*1.5,{at:t,v:.022,type:'sine',out:M,echo:.5});
      if(s===0||s===6||s===10||(hot&&s===14))tone(F(ch[0]-12),d*3,{at:t,v:.2,type:'triangle',out:M});
      if(S.drum&&(hot||S.drum===3)){
        const K={1:[0,8,10],2:[0,11],3:[0,3,10,11]}[S.drum],Sn={1:[4,12],2:[8],3:[4,7,12,15]}[S.drum];
        if(K.includes(s))tone(140,.16,{at:t,to:38,v:.5,type:'sine',out:M});
        if(Sn.includes(s))hiss(.12,{at:t,f:1900,v:.26,q:.8,out:M});
        if(S.drum===3||s%2===0)hiss(.03,{at:t,f:7000,v:s%4===2?.14:.07,type:'highpass',out:M});
      }
      if(AU.hype&&s%2===1)hiss(.025,{at:t,f:9000,v:.07,type:'highpass',out:M});
      if(s%16===5&&bar%2)hiss(.5,{at:t,f:3000,v:.015,q:.3,out:M});
    }
    AU.step++;AU.next+=d;
  }
}

const AWAY={blur:false,unseen:false,gone:false,beat:performance.now()};
const audioAway=()=>document.hidden||AWAY.blur||AWAY.unseen||AWAY.gone||performance.now()-AWAY.beat>1200;
function audioWatch(){
  const c=AU.ctx;if(!c||c.state==='closed')return;
  if(audioAway()){if(c.state==='running')c.suspend().catch(()=>{})}
  else if(c.state!=='running')c.resume().catch(()=>{});
}
function audioLeft(){audioWatch();if(typeof G!=='undefined'&&G.mode==='play')togglePause()}
function audioBack(){AWAY.blur=AWAY.gone=false;AWAY.beat=performance.now();audioWatch()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)audioWatch();else audioBack()});
document.addEventListener('freeze',()=>{AWAY.gone=true;audioWatch()});
addEventListener('pagehide',()=>{AWAY.gone=true;audioWatch()});
addEventListener('pageshow',audioBack);
addEventListener('blur',()=>{AWAY.blur=true;audioLeft()});
addEventListener('focus',audioBack);

for(const n of['pointerdown','touchend','keydown'])addEventListener(n,audioBack,{capture:true,passive:true});
if(window.IntersectionObserver)new IntersectionObserver(es=>{AWAY.unseen=!es[es.length-1].isIntersecting;if(AWAY.unseen)audioLeft();else audioWatch()}).observe(document.documentElement);
setInterval(audioWatch,250);

const FS={ready:null,bank:{},last:{},bag:{}};
const fsTau=Math.PI*2;

function fsFilter(sr){
  let a=0,b=0;
  return (v,f,q)=>{const g=Math.tan(Math.PI*Math.min(f,sr*.45)/sr),k=1/q,a1=1/(1+g*(g+k)),a2=g*a1,v3=v-b,v1=a1*a+a2*v3,v2=b+a2*a+g*a2*v3;a=2*v1-a;b=2*v2-b;return [v2,v1,v-k*v1-v2]};
}
const fsEnv=(t,a,d)=>t<0?0:t<a?t/a:Math.exp(-(t-a)/d);

function fsDrop(f0,f1,fall){let ph=0;return (t,sr)=>{ph+=fsTau*(f1+(f0-f1)*Math.exp(-t/fall))/sr;return Math.sin(ph)}}
const fsNoise=()=>Math.random()*2-1;
function fsBake(c,dur,drive,peak,make){
  const sr=c.sampleRate,n=Math.floor(sr*dur),buf=c.createBuffer(1,n,sr),d=buf.getChannelData(0),f=make(sr);
  let top=1e-6;
  for(let i=0;i<n;i++){const t=i/sr;d[i]=Math.tanh(f(t,sr)*drive);top=Math.max(top,Math.abs(d[i]))}
  const tail=Math.floor(sr*.012);
  for(let i=0;i<n;i++){d[i]*=peak/top;if(i>n-tail)d[i]*=(n-i)/tail}
  return buf;
}
const FS_KINDS={

  pillow:[.36,1.35,.9,()=>{const tune=R(.88,1.12),body=fsDrop(150*tune,58,.04);
    return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>body(t,s)*fsEnv(t,.008,.07)*.9+A(fsNoise(),520*tune+900*Math.exp(-t/.05),.8)[0]*fsEnv(t,.006,.06)*1.7+B(fsNoise(),2600*tune,.9)[1]*fsEnv(t-.015,.02,.075)*.75}}],

  hit:[.17,1.9,.78,()=>{const tune=R(.88,1.14),body=fsDrop(240*tune,72,.022),knock=fsDrop(720*tune,300,.012);
    return sr=>{const sA=fsFilter(sr),sB=fsFilter(sr);return (t,s)=>sA(fsNoise(),4200,.8)[2]*fsEnv(t,.0004,.003)*1.5+sB(fsNoise(),1500*tune,1.1)[1]*fsEnv(t,.001,.027)*3.2+knock(t,s)*fsEnv(t,.001,.026)*.85+body(t,s)*fsEnv(t,.0015,.04)*.5}}],

  heavy:[.46,2.4,.95,()=>{const tune=R(.9,1.1),body=fsDrop(190*tune,44,.035),knock=fsDrop(540*tune,170,.022),sub=fsDrop(88,36,.09);let grain=1;
    return sr=>{const A=fsFilter(sr),B=fsFilter(sr),C=fsFilter(sr);let i=0;return (t,s)=>{if(i++%90===0)grain=.25+Math.random()*1.25;
      return A(fsNoise(),3200,.7)[2]*fsEnv(t,.0004,.007)*1.6+B(fsNoise(),1250*tune+2200*Math.exp(-t/.03),1)[1]*grain*fsEnv(t,.002,.075)*3.3+knock(t,s)*fsEnv(t,.001,.05)*.8+body(t,s)*fsEnv(t,.002,.09)*.55+sub(t,s)*fsEnv(t,.012,.13)*.3+C(fsNoise(),640,2)[1]*fsEnv(t-.035,.004,.06)*1.4}}}],

  heel:[.3,1.7,.84,()=>{const tune=R(.93,1.09),body=fsDrop(210,68,.02),ring=[[2380,.055,.4],[3515,.04,.3],[5230,.026,.2],[1460,.07,.22]];
    return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>{let m=0;for(const [f,d,v] of ring)m+=Math.sin(fsTau*f*tune*t)*v*fsEnv(t,.0006,d);
      return m*.8+A(fsNoise(),6800,.9)[2]*fsEnv(t,.0003,.003)*1.3+B(fsNoise(),2200*tune,1.4)[1]*fsEnv(t,.001,.022)*2.4+body(t,s)*fsEnv(t,.0015,.034)*.55}}}],

  swish:[.17,1.1,.34,()=>{const tune=R(.85,1.18);return sr=>{const A=fsFilter(sr);return t=>{const k=t/.17;return A(fsNoise(),(520+2900*Math.sin(Math.PI*Math.min(1,k*.9)))*tune,2.4)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,k)),2.2)}}}],
  bigswish:[.34,1.3,.46,()=>{const tune=R(.86,1.14);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>{const k=t/.34,e=Math.pow(Math.sin(Math.PI*Math.min(1,Math.pow(k,.75))),2);
    return (A(fsNoise(),(260+1900*Math.sin(Math.PI*k))*tune,2)[1]+B(fsNoise(),(130+420*k)*tune,3)[1]*.8)*e*(1+.25*Math.sin(fsTau*31*t))}}}],
  dash:[.24,1.2,.36,()=>sr=>{const A=fsFilter(sr);return t=>A(fsNoise(),6000*Math.exp(-t/.09)+500,1.7)[1]*fsEnv(t,.012,.07)}],

  launch:[.4,1.8,.82,()=>{const body=fsDrop(200,55,.025);let ph=0;return sr=>{const A=fsFilter(sr);return (t,s)=>{ph+=fsTau*(240+1000*Math.pow(Math.min(1,t/.3),1.5))/s;
    return body(t,s)*fsEnv(t,.001,.05)*.55+A(fsNoise(),500+5200*t/.4,2.2)[1]*fsEnv(t,.05,.11)*1.9+Math.sin(ph)*fsEnv(t-.01,.02,.11)*.42}}}],

  clank:[.34,1.5,.62,()=>{const tune=R(.9,1.12),parts=[[412,.09,.6],[963,.075,.45],[1737,.05,.34],[2689,.034,.25],[3911,.02,.16]];
    return sr=>{const A=fsFilter(sr);return t=>{let m=0;for(const [f,d,v] of parts)m+=Math.sin(fsTau*f*tune*t+Math.sin(fsTau*f*1.41*t)*1.2*Math.exp(-t/.03))*v*fsEnv(t,.0006,d);return m+A(fsNoise(),3200,1)[1]*fsEnv(t,.0004,.007)*1.2}}}],

  hurt:[.4,2.2,.82,()=>{const body=fsDrop(150,40,.04);let ph=0;return sr=>{const A=fsFilter(sr);return (t,s)=>{ph+=fsTau*(190-190*t)/s;
    return body(t,s)*fsEnv(t,.002,.07)*.55+A(fsNoise(),1300*Math.exp(-t/.09)+420,.9)[1]*fsEnv(t,.001,.085)*2.8+((ph/fsTau)%1*2-1)*fsEnv(t,.01,.1)*.42*(Math.sin(fsTau*37*t)>0?1:.35)}}}],

  die:[.55,1.8,.8,()=>{const body=fsDrop(260,48,.03),bits=Array.from({length:14},()=>[R(.03,.34),R(900,4200),R(.25,.8)]);
    return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>{let m=0;for(const [at,f,v] of bits){const u=t-at;if(u>0&&u<.05)m+=Math.sin(fsTau*f*u)*v*Math.exp(-u/.007)}
      return body(t,s)*fsEnv(t,.001,.05)*.55+A(fsNoise(),2800*Math.exp(-t/.07)+500,.9)[1]*fsEnv(t,.001,.07)*2.6+B(fsNoise(),5200,.8)[2]*fsEnv(t,.0003,.006)+m*.55}}}],

  reflect:[.5,1.2,.58,()=>sr=>{const A=fsFilter(sr);return t=>(Math.sin(fsTau*1865*t)*.6+Math.sin(fsTau*2794*t)*.4+Math.sin(fsTau*3729*t)*.22)*fsEnv(t,.001,.13)+A(fsNoise(),6500,.8)[2]*fsEnv(t,.0004,.006)}],

  slam:[.75,2.6,.96,()=>{const body=fsDrop(130,31,.07),knock=fsDrop(420,140,.03),rocks=Array.from({length:22},()=>[R(.05,.52),R(.2,.8)]);let hold=0,i=0;
    return sr=>{const A=fsFilter(sr),B=fsFilter(sr),C=fsFilter(sr);return (t,s)=>{if(i++%7===0)hold=fsNoise();let g=0;for(const [at,v] of rocks){const u=t-at;if(u>0&&u<.03)g+=v*Math.exp(-u/.006)}
      return body(t,s)*fsEnv(t,.002,.16)*.75+knock(t,s)*fsEnv(t,.001,.08)*.7+A(fsNoise(),520+2200*Math.exp(-t/.05),.8)[1]*fsEnv(t,.001,.14)*3.2+B(fsNoise(),4000,.8)[2]*fsEnv(t,.0003,.006)+C(hold,1300,1.4)[1]*g*1.5}}}]
};

const fsRing=(t,list,tune)=>{let m=0;for(const [f,d,v] of list)m+=Math.sin(fsTau*f*tune*t)*v*fsEnv(t,.0006,d);return m};
const FS_MORE={

  hit:[

    [.15,1.8,.76,()=>{const tune=R(.9,1.12),body=fsDrop(340*tune,185*tune,.012);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>body(t,s)*fsEnv(t,.001,.032)*.7+A(fsNoise(),2700*tune,.8)[1]*fsEnv(t,.0008,.03)*2.6+B(fsNoise(),5600,.8)[2]*fsEnv(t,.0004,.016)*.9}}],

    [.18,1.5,.78,()=>{const tune=R(.9,1.12),a=fsDrop(560*tune,392*tune,.009),b=fsDrop(890*tune,624*tune,.009),low=fsDrop(180,80,.02);return sr=>{const A=fsFilter(sr);return (t,s)=>a(t,s)*fsEnv(t,.0008,.05)*.85+b(t,s)*fsEnv(t,.0008,.026)*.4+low(t,s)*fsEnv(t,.001,.028)*.45+A(fsNoise(),2100,1.2)[1]*fsEnv(t,.0004,.007)*2.4}}],

    [.24,1.6,.8,()=>{const tune=R(.9,1.1),a=fsDrop(290*tune,176*tune,.016),b=fsDrop(610*tune,372*tune,.016);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>a(t,s)*fsEnv(t,.0012,.07)*.85+b(t,s)*fsEnv(t,.001,.024)*.45+A(fsNoise(),980*tune,1.5)[1]*fsEnv(t,.0006,.014)*2.8+B(fsNoise(),4600,.8)[2]*fsEnv(t,.0004,.004)}}],

    [.15,1.7,.74,()=>{const tune=R(.9,1.1),low=fsDrop(175,88,.016);return sr=>{const A=fsFilter(sr);return (t,s)=>fsRing(t,[[815,.028,.75],[1372,.018,.45],[2146,.01,.3]],tune)+low(t,s)*fsEnv(t,.001,.033)*.65+A(fsNoise(),3800,.9)[2]*fsEnv(t,.0003,.004)*1.3}}],

    [.16,2,.76,()=>{const tune=R(.88,1.14),low=fsDrop(200,78,.018);return sr=>{const A=fsFilter(sr);return (t,s)=>{const e=fsEnv(t,.0005,.004)+fsEnv(t-.008,.0005,.004)*.8+fsEnv(t-.017,.0008,.026)*.9;return A(fsNoise(),1750*tune,1.3)[1]*e*3+low(t,s)*fsEnv(t,.0015,.038)*.6}}}],

    [.2,1.8,.8,()=>{const tune=R(.9,1.12),low=fsDrop(172*tune,56,.015);return sr=>{const A=fsFilter(sr);return (t,s)=>low(t,s)*fsEnv(t,.001,.058)*.85+Math.sin(fsTau*1740*tune*t)*fsEnv(t,.0004,.012)*.5+A(fsNoise(),3100,1)[2]*fsEnv(t,.0003,.009)*1.4}}]
  ],
  heavy:[

    [.52,2,.95,()=>{const tune=R(.9,1.1),a=fsDrop(205*tune,64*tune,.045),b=fsDrop(318*tune,99*tune,.045),sub=fsDrop(80,38,.1);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>a(t,s)*fsEnv(t,.0015,.15)*.85+b(t,s)*fsEnv(t,.001,.075)*.45+sub(t,s)*fsEnv(t,.012,.13)*.3+A(fsNoise(),2200*Math.exp(-t/.05)+350,.8)[1]*fsEnv(t,.001,.04)*3.2+B(fsNoise(),3600,.8)[2]*fsEnv(t,.0004,.007)*1.5}}],

    [.44,2.5,.93,()=>{const tune=R(.9,1.12),k1=fsDrop(620*tune,160,.018),k2=fsDrop(470*tune,110,.02),low=fsDrop(170,46,.04);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>{const u=t-.058;return A(fsNoise(),1900*tune,1)[1]*(fsEnv(t,.0005,.018)+fsEnv(u,.0005,.045)*1.15)*3+B(fsNoise(),4200,.8)[2]*(fsEnv(t,.0003,.004)+fsEnv(u,.0003,.005))+k1(t,s)*fsEnv(t,.001,.03)*.7+(u>0?k2(u,s)*fsEnv(u,.001,.06)*.8:0)+low(t,s)*fsEnv(t,.003,.11)*.5}}}],

    [.6,1.9,.92,()=>{const tune=R(.9,1.1),low=fsDrop(190*tune,46,.03);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>low(t,s)*fsEnv(t,.0015,.1)*.95+A(fsNoise(),4300,.7)[2]*fsEnv(t,.001,.13)*.75+fsRing(t,[[527,.09,.2],[811,.075,.17],[1249,.06,.13],[1873,.045,.1]],tune)+B(fsNoise(),1100,1)[1]*fsEnv(t,.001,.045)*2.4}}],

    [.46,2.8,.93,()=>{const tune=R(.9,1.1),low=fsDrop(150*tune,42,.045),knock=fsDrop(430*tune,130,.026);let grain=1,i=0;return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>{if(i++%240===0)grain=Math.random()<.3?.12:.5+Math.random();return A(fsNoise(),3600*Math.exp(-t/.075)+280,2.1)[1]*grain*fsEnv(t,.001,.09)*3+low(t,s)*fsEnv(t,.002,.1)*.7+knock(t,s)*fsEnv(t,.001,.045)*.75+B(fsNoise(),5000,.8)[2]*fsEnv(t,.0003,.005)}}}]
  ],
  heel:[

    [.22,1.5,.8,()=>{const tune=R(.93,1.09),low=fsDrop(240,100,.015);return sr=>{const A=fsFilter(sr);return (t,s)=>fsRing(t,[[3150,.042,.42],[4721,.028,.3],[6893,.015,.2],[1999,.025,.2]],tune)+low(t,s)*fsEnv(t,.001,.028)*.6+A(fsNoise(),7600,.9)[2]*fsEnv(t,.0003,.004)*1.3}}],

    [.26,1.6,.82,()=>{const tune=R(.92,1.1),low=fsDrop(190,64,.02);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>A(fsNoise(),(2800+5600*Math.min(1,t/.08))*tune,6)[1]*fsEnv(t,.006,.05)*2.2+fsRing(t,[[2054,.075,.32],[3271,.045,.18]],tune)+low(t,s)*fsEnv(t,.0015,.035)*.65+B(fsNoise(),1700,1.2)[1]*fsEnv(t,.0006,.014)*2}}],

    [.18,1.9,.82,()=>{const tune=R(.9,1.12),low=fsDrop(300,118,.013);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>fsRing(t,[[1182,.019,.7],[1963,.013,.5],[3310,.008,.35]],tune)+low(t,s)*fsEnv(t,.001,.032)*.7+A(fsNoise(),4400,.9)[2]*fsEnv(t,.0003,.006)*1.5+B(fsNoise(),2500,1.2)[1]*fsEnv(t-.021,.0005,.006)*1.6}}]
  ],
  swish:[
    [.19,1.1,.34,()=>{const tune=R(.85,1.18);return sr=>{const A=fsFilter(sr);return t=>{const k=t/.19;return A(fsNoise(),(300+1400*k)*tune,1.9)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,k)),1.8)}}}],
    [.12,1.1,.3,()=>{const tune=R(.86,1.16);return sr=>{const A=fsFilter(sr);return t=>{const k=t/.12;return A(fsNoise(),(2300+4800*k)*tune,3.6)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,Math.pow(k,.6))),2)}}}],
    [.18,1.1,.32,()=>{const tune=R(.86,1.16);return sr=>{const A=fsFilter(sr);return t=>{const b=(a,len)=>t>a&&t<a+len?Math.pow(Math.sin(Math.PI*(t-a)/len),2):0;return A(fsNoise(),(t<.075?1500+9000*t:900+14000*(t-.075))*tune,2.8)[1]*(b(0,.075)*.75+b(.07,.1))}}}]
  ],
  bigswish:[
    [.36,1.3,.46,()=>{const tune=R(.88,1.12);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>{const k=t/.36,e=Math.min(1,Math.pow(k/.7,1.6))*(k<.7?1:Math.max(0,1-(k-.7)/.3));return (A(fsNoise(),(220+2700*k*k)*tune,2.6)[1]+B(fsNoise(),(110+260*k)*tune,2.4)[1])*e}}}],
    [.38,1.3,.46,()=>{const tune=R(.88,1.12),beat=R(15,21);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>{const k=t/.38,e=Math.pow(Math.sin(Math.PI*Math.min(1,k)),1.5),w=.35+.65*Math.pow(Math.sin(Math.PI*beat*t),2);return (A(fsNoise(),(700+900*Math.sin(Math.PI*k))*tune,3)[1]+B(fsNoise(),240*tune,3)[1]*.9)*e*w}}}]
  ],
  dash:[
    [.22,1.2,.35,()=>{const tune=R(.88,1.12);return sr=>{const A=fsFilter(sr);return t=>A(fsNoise(),(700+4200*Math.min(1,t/.14))*tune,2)[1]*fsEnv(t,.035,.055)}}],
    [.2,1.2,.34,()=>{const tune=R(.88,1.12);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>(A(fsNoise(),2600*tune*Math.exp(-t/.12)+300,1.4)[1]+B(fsNoise(),7000,1)[2]*.25)*fsEnv(t,.006,.055)}}]
  ],
  launch:[
    [.42,1.7,.8,()=>{const low=fsDrop(230,60,.022),tune=R(.9,1.1);let p1=0,p2=0;return sr=>{const A=fsFilter(sr);return (t,s)=>{const f=(190+820*Math.min(1,t/.28))*tune;p1+=fsTau*f/s;p2+=fsTau*f*1.5/s;return low(t,s)*fsEnv(t,.001,.05)*.6+(Math.sin(p1)+Math.sin(p2)*.5)*fsEnv(t-.012,.03,.11)*.34+A(fsNoise(),700+4200*t/.42,1.6)[1]*fsEnv(t,.07,.1)*1.7}}}],
    [.4,1.8,.8,()=>{const low=fsDrop(180,52,.028),tune=R(.9,1.1);let ph=0;return sr=>{const A=fsFilter(sr);return (t,s)=>{ph+=fsTau*(310+760*Math.min(1,t/.24))*tune*(1+.09*Math.sin(fsTau*27*t))/s;return low(t,s)*fsEnv(t,.001,.055)*.65+Math.sin(ph)*fsEnv(t-.008,.012,.1)*.45+A(fsNoise(),2000+3000*t/.4,3)[1]*fsEnv(t,.03,.09)*1.5}}}]
  ],
  clank:[
    [.38,1.5,.62,()=>{const tune=R(.9,1.12),low=fsDrop(260,120,.016);return sr=>{const A=fsFilter(sr);return (t,s)=>fsRing(t,[[318,.11,.55],[701,.09,.45],[1148,.06,.35],[2233,.03,.2]],tune)+low(t,s)*fsEnv(t,.001,.03)*.5+A(fsNoise(),2500,1)[1]*fsEnv(t,.0004,.009)*1.8}}],
    [.24,1.6,.6,()=>{const tune=R(.9,1.12);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>fsRing(t,[[886,.045,.5],[1530,.036,.45],[2411,.026,.3],[4177,.013,.2]],tune)+A(fsNoise(),3600*tune,5)[1]*fsEnv(t,.001,.03)*1.3+B(fsNoise(),5000,.8)[2]*fsEnv(t,.0003,.004)}}]
  ],
  hurt:[
    [.34,2.4,.82,()=>{const tune=R(.9,1.1),low=fsDrop(210*tune,52,.025);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>low(t,s)*fsEnv(t,.0015,.065)*.75+A(fsNoise(),720*tune,.8)[1]*fsEnv(t,.001,.07)*3.1+B(fsNoise(),3000,.8)[2]*fsEnv(t,.0003,.006)}}],

    [.38,2,.76,()=>{const tune=R(.9,1.1),low=fsDrop(155,44,.035);let hold=0,i=0,ph=0;return sr=>{const A=fsFilter(sr);return (t,s)=>{if(i++%22===0)hold=fsNoise();ph+=fsTau*(430-760*t)*tune/s;return low(t,s)*fsEnv(t,.002,.065)*.65+A(hold,2100*tune,1)[1]*fsEnv(t,.002,.08)*1.7*(Math.sin(fsTau*29*t)>-.2?1:.15)+(Math.sin(ph)>0?1:-1)*fsEnv(t,.004,.07)*.2}}}]
  ],
  die:[

    [.55,1.7,.78,()=>{const low=fsDrop(430,96,.022),bits=Array.from({length:18},()=>[R(.02,.38),R(2400,6800),R(.2,.6)]);return sr=>{const A=fsFilter(sr);return (t,s)=>{let m=0;for(const [at,f,v] of bits){const u=t-at;if(u>0&&u<.06)m+=Math.sin(fsTau*f*u)*v*Math.exp(-u/.011)}return low(t,s)*fsEnv(t,.001,.055)*.8+A(fsNoise(),1800,.9)[1]*fsEnv(t,.001,.045)*2.4+m*.5}}}],

    [.55,2.1,.8,()=>{const low=fsDrop(200,40,.04),bits=Array.from({length:20},()=>[R(.02,.36),R(.3,.9)]);let hold=0,i=0;return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>{if(i++%11===0)hold=fsNoise();let g=0;for(const [at,v] of bits){const u=t-at;if(u>0&&u<.04)g+=v*Math.exp(-u/.008)}return low(t,s)*fsEnv(t,.001,.07)*.65+A(fsNoise(),1500*Math.exp(-t/.1)+300,.9)[1]*fsEnv(t,.001,.08)*2.4+B(hold,900,1.2)[1]*g*1.8}}}]
  ],
  reflect:[
    [.46,1.2,.56,()=>sr=>{const A=fsFilter(sr);return t=>fsRing(t,[[1397,.14,.6],[2093,.12,.4],[3520,.08,.22]],1)+A(fsNoise(),6000,.8)[2]*fsEnv(t,.0004,.006)}]
  ],
  slam:[
    [.8,2.4,.96,()=>{const body=fsDrop(110,28,.09),knock=fsDrop(330,100,.04);let hold=0,i=0;return sr=>{const A=fsFilter(sr),B=fsFilter(sr),C=fsFilter(sr);return (t,s)=>{if(i++%19===0)hold=fsNoise();return body(t,s)*fsEnv(t,.003,.2)*.85+knock(t,s)*fsEnv(t,.001,.1)*.75+A(fsNoise(),340+900*Math.exp(-t/.07),.8)[1]*fsEnv(t,.001,.17)*3.4+B(fsNoise(),3000,.8)[2]*fsEnv(t,.0003,.008)+C(hold,480,1)[1]*fsEnv(t-.08,.03,.16)*1.1}}}]
  ]
};
const fsDesigns=k=>[FS_KINDS[k],...(FS_MORE[k]||[])];

const fsTakes=k=>k==='hit'||k==='swish'||k==='heel'||k==='heavy'?2:1;

function fsLoud(buf){const d=buf.getChannelData(0),a=Math.exp(-fsTau*180/buf.sampleRate);let y=0,x=0,e=0;for(let i=0;i<d.length;i++){y=a*(y+d[i]-x);x=d[i];e+=y*y}return e/buf.sampleRate}

const BAGS={};
function bagPick(key,n){
  const B=BAGS[key]||(BAGS[key]={left:[],last:-1});
  if(!B.left.length){for(let i=0;i<n;i++)B.left.push(i);for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[B.left[i],B.left[j]]=[B.left[j],B.left[i]]}
    if(n>1&&B.left[B.left.length-1]===B.last)B.left.unshift(B.left.pop())}
  return B.last=B.left.pop();
}
function fsReady(){
  const c=AU.ctx;if(FS.ready===c)return;FS.ready=c;FS.bank={};
  const comp=c.createDynamicsCompressor();comp.threshold.value=-11;comp.knee.value=6;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.09;comp.connect(AU.master);

  AU.fight=c.createGain();AU.fight.gain.value=.62;AU.fightVol=c.createGain();AU.fight.connect(AU.fightVol);AU.fightVol.connect(comp);applyVolume();

  const jobs=[];for(let v=0;v<2;v++)for(let d=0;d<8;d++)for(const k in FS_KINDS)if(d<fsDesigns(k).length&&v<fsTakes(k))jobs.push([k,d]);
  const next=()=>{if(FS.ready!==c||!jobs.length)return;fsAdd(...jobs.shift());setTimeout(next,16)};setTimeout(next,60);
}
function fsAdd(k,d){
  const all=FS.bank[k]||(FS.bank[k]=fsDesigns(k).map(()=>[])),set=all[d];if(set.length>=fsTakes(k))return;

  if(d&&!all[0].length)fsAdd(k,0);
  const [dur,drive,peak,make]=fsDesigns(k)[d],buf=fsBake(AU.ctx,dur,drive,peak,make());
  if(d){const want=fsLoud(all[0][0]),got=fsLoud(buf),data=buf.getChannelData(0);let top=0;for(let i=0;i<data.length;i++)top=Math.max(top,Math.abs(data[i]));
    const g=Math.min(clamp(Math.sqrt(want/Math.max(1e-9,got)),.55,1.7),.97/top);for(let i=0;i<data.length;i++)data[i]*=g}
  set.push(buf);
}
function fsPlay(k,p){
  fsReady();const c=AU.ctx,now=c.currentTime;

  if(now-(FS.last[k]??-1)<.028)return;FS.last[k]=now;
  const d=bagPick('fs-'+k,fsDesigns(k).length);if(!FS.bank[k]||!FS.bank[k][d].length)fsAdd(k,d);
  const set=FS.bank[k][d];let i=Math.floor(Math.random()*set.length);
  const s=c.createBufferSource(),g=c.createGain();s.buffer=set[i];

  const climb=(k==='hit'||k==='heel')&&typeof G!=='undefined'?1+Math.min(.16,(G.combo||0)*.004):1;
  s.playbackRate.value=clamp(p,.75,1.3)*R(.95,1.05)*climb;g.gain.value=R(.9,1.05);
  s.connect(g);g.connect(AU.fight);
  if(k==='heel'||k==='reflect'||k==='slam'){const e=c.createGain();e.gain.value=(k==='slam'?.1:.18)*AU.lvl.sfx;g.connect(e);e.connect(AU.echo)}
  s.start(now);
}

const SFX_ALT={
  jump:[(p)=>{tone(260,.13,{to:700,v:.13,type:'triangle'});hiss(.07,{f:900,to:2600,v:.08})},(p)=>{tone(350,.1,{to:560,v:.13});tone(175,.08,{to:300,v:.1,type:'sine'})},(p)=>{tone(240,.14,{to:520,v:.16,type:'triangle'})}],
  djump:[()=>{tone(520,.09,{to:760,v:.12,echo:.3});tone(780,.12,{at:AU.ctx.currentTime+.055,to:1170,v:.1,echo:.4})},()=>{tone(390,.16,{to:1180,v:.17,type:'triangle',echo:.4});hiss(.1,{f:2000,to:6000,v:.09})},()=>{tone(660,.12,{to:1320,v:.15,type:'sine',echo:.5})}],
  thud:[(p)=>{hiss(.12,{f:340,to:90,v:.55*p,type:'lowpass'});tone(72*R(.94,1.06),.16,{to:38,v:.42*p,type:'sine'})},(p)=>{hiss(.05,{f:1100,to:300,v:.35*p,type:'lowpass'});tone(128,.09,{to:62,v:.4*p,type:'triangle'})}],
  tock:[(p)=>{tone(560,.07,{to:320,v:.22*p,type:'triangle',echo:.3});tone(840,.03,{v:.07*p,type:'sine'})},(p)=>{tone(330,.1,{to:200,v:.28*p,type:'sine',echo:.3});hiss(.025,{f:2600,v:.22*p})}],
  splash:[()=>{hiss(.3,{f:2200,to:600,v:.3,q:.6,echo:.3});[0,.05,.09].forEach(d=>tone(R(500,900),.07,{at:AU.ctx.currentTime+d,to:R(1200,1900),v:.07,type:'sine'}))},()=>{hiss(.5,{f:600,to:2600,v:.27,q:.4,echo:.3});tone(120,.22,{to:48,v:.2,type:'sine'})}],
  porcelain:[()=>{[1,1.5,2.12].forEach((k,i)=>tone(1620*k*R(.95,1.05),.22,{at:AU.ctx.currentTime+i*.011,v:.1,type:'sine',echo:.35}));hiss(.09,{f:6800,v:.34,type:'highpass'})},
    ()=>{for(let i=0;i<7;i++)tone(R(1400,4200),.09,{at:AU.ctx.currentTime+i*.024+R(0,.012),v:.065,type:'sine',echo:.4});hiss(.24,{f:3800,v:.26,type:'highpass'});tone(210,.08,{to:90,v:.2,type:'triangle'})},
    ()=>{[1,1.26,1.9].forEach(k=>tone(930*k*R(.96,1.04),.36,{v:.085,type:'sine',echo:.45}));hiss(.05,{f:3000,v:.35})}],
  shoot:[()=>{tone(980,.1,{to:260,v:.14,type:'square'});hiss(.05,{f:2600,v:.18})},()=>{tone(420,.18,{to:120,v:.22,type:'triangle'});tone(840,.09,{to:300,v:.08,type:'sine',echo:.3})},()=>{hiss(.14,{f:3200,to:600,v:.3,q:3});tone(260,.11,{to:90,v:.18,type:'sine'})}],
  chomp:[()=>{hiss(.05,{f:1400,v:.4,type:'lowpass'});hiss(.06,{at:AU.ctx.currentTime+.06,f:800,v:.45,type:'lowpass'});tone(140,.08,{at:AU.ctx.currentTime+.06,to:70,v:.3,type:'square'})},()=>{hiss(.1,{f:1800,to:300,v:.45,q:1.6});tone(86,.14,{to:52,v:.38,type:'triangle'})}],
  whip:[()=>{hiss(.14,{f:700,to:5200,v:.3,q:2.4});hiss(.03,{at:AU.ctx.currentTime+.125,f:6200,v:.65,type:'highpass'});tone(1300,.03,{at:AU.ctx.currentTime+.125,to:400,v:.1})},()=>{hiss(.08,{f:2000,to:8000,v:.32,q:3.5});hiss(.045,{at:AU.ctx.currentTime+.075,f:3200,v:.6,q:1})}],
  drip:[()=>tone(760*R(.9,1.15),.09,{to:1900,v:.12,type:'sine',echo:.55}),()=>{tone(430*R(.9,1.12),.16,{to:1080,v:.14,type:'sine',echo:.45});tone(1500,.05,{at:AU.ctx.currentTime+.07,v:.04,type:'sine',echo:.5})}],
  scratch:[()=>[0,.07].forEach((d,i)=>hiss(.09,{at:AU.ctx.currentTime+d,f:i?900:3200,to:i?3200:900,v:.42,q:5})),()=>[0,.05,.1,.15].forEach((d,i)=>hiss(.045,{at:AU.ctx.currentTime+d,f:i%2?3000:1200,v:.38,q:3.5}))],
  rattle:[()=>{for(let i=0;i<8;i++)hiss(.022,{at:AU.ctx.currentTime+i*.021+R(0,.008),f:R(1200,4200),v:.22,q:5})},()=>{for(let i=0;i<5;i++)tone(R(300,800),.045,{at:AU.ctx.currentTime+i*.037,v:.09,type:'triangle'})}]
};

const SFX_WOBBLE=new Set([...Object.keys(SFX_ALT),'boom','chomp','zap','sand','neigh','rev','vroom','grow','meow','heal','moon','rumble','glitchdie','flicker']);
const sfxSynth=sfx;
sfx=function(k,p=1){
  if(!AU.ctx||!AU.sfxOn)return;
  if(FS_KINDS[k]){fsPlay(k,p);return}
  if(!SFX_WOBBLE.has(k)){sfxSynth(k,p);return}
  const alts=SFX_ALT[k];AU.vary=R(.93,1.07);
  const n=alts?bagPick('s-'+k,alts.length+1):0;
  if(n)alts[n-1](p);else sfxSynth(k,p);
  AU.vary=1;
};

const auInitPlain=auInit;
auInit=function(){auInitPlain();if(AU.ctx)fsReady()};

const MIX={on:false,v:{master:100,music:100,sfx:100},was:null,test:0};
const MIX_ROWS=[['master','overall'],['music','music'],['sfx','sound fx']];
try{const s=JSON.parse(localStorage.getItem('lh-volume')||'null');if(s)for(const [k] of MIX_ROWS)if(Number.isFinite(s[k]))MIX.v[k]=Math.max(0,Math.min(100,Math.round(s[k])))}catch(_){}

const mixCurve=v=>Math.pow(v/100,1.8);
function applyVolume(){
  const m=mixCurve(MIX.v.master),mu=mixCurve(MIX.v.music),fx=mixCurve(MIX.v.sfx);
  AU.lvl={master:m,music:mu,sfx:fx};AU.musicOn=m>0&&mu>0;AU.sfxOn=m>0&&fx>0;
  if(!AU.ctx)return;const t=AU.ctx.currentTime,set=(n,v)=>{if(n)n.gain.setTargetAtTime(v,t,.02)};
  set(AU.master,m);set(AU.musVol,mu);set(AU.sfxVol,fx);set(AU.fightVol,fx);
}
applyVolume();
function mixSave(){try{localStorage.setItem('lh-volume',JSON.stringify(MIX.v))}catch(_){}}
function mixDraw(){
  for(const [k] of MIX_ROWS){const i=$('vol-'+k),v=MIX.v[k];if(+i.value!==v)i.value=v;i.style.setProperty('--v',v+'%');$('volout-'+k).textContent=v?v:'off';i.setAttribute('aria-valuetext',v?v+' percent':'off')}
}

function mixTest(force){const n=performance.now();if(!force&&n-MIX.test<260)return;MIX.test=n;sfx('hit')}
function openMixer(){
  openOptions('sound');
}
function closeMixer(){
  if(!MIX.on)return;MIX.on=false;$('mixer').hidden=true;mixSave();if(MIX.was&&MIX.was.focus)MIX.was.focus({preventScroll:true});
}
function setupMixer(){
  $('mixrows').innerHTML=MIX_ROWS.map(([k,name])=>`<label class="mixrow" for="vol-${k}"><span>${name}</span><input type="range" id="vol-${k}" min="0" max="100" step="5"><output id="volout-${k}" for="vol-${k}"></output></label>`).join('');
  for(const [k] of MIX_ROWS){
    const i=$('vol-'+k);
    i.addEventListener('input',()=>{MIX.v[k]=+i.value;applyVolume();mixDraw();mixSave();if(k!=='music')mixTest()});
    i.addEventListener('change',()=>{if(k!=='music')mixTest(true)});
  }
  $('mixtest').onclick=()=>mixTest(true);
  $('mixreset').onclick=()=>{MIX.v={master:100,music:100,sfx:100};applyVolume();mixDraw();mixSave();sfx('ui')};
  $('mixdone').onclick=$('mixclose').onclick=()=>{sfx('ui');closeMixer()};
  $('mixer').addEventListener('pointerdown',e=>{if(e.target===$('mixer'))closeMixer()});
  $('dvol').addEventListener('click',()=>{auInit();sfx('mdown');sfx('mup');openMixer()});
  $('volopen').onclick=()=>{sfx('ui');openOptions()};
  mixDraw();
}

const PACKS=[
  ['drum','Drum kit','the layered smacks and thumps'],
  ['retro','Retro','the original square-wave arcade sounds'],
  ['food','Food fight','crunches, splats, pops and a frying pan'],
  ['scifi','Sci-fi','lasers, plasma and warp drives'],
  ['jazz','Jazz club','bass plucks, brushes, rimshots and brass']
];
const PK={cur:'drum',bank:{},job:0};
try{const s=localStorage.getItem('lh-sfxpack');if(PACKS.some(p=>p[0]===s))PK.cur=s}catch(_){}
const RETRO_KEYS=new Set(['hit','heavy','heel','swish','bigswish','dash','launch','clank','hurt','die','reflect','slam','jump','djump']);

const pkNoise=(f,q,band)=>sr=>{const F=fsFilter(sr);return (t,fr)=>F(fsNoise(),fr??f,q)[band]};
const pkOsc=()=>{let ph=0;return (f,sr)=>{ph+=fsTau*f/sr;return ph}};
const pkSq=p=>Math.sin(p)>0?1:-1;

function pkCrunch(sr,rate,f,q){const F=fsFilter(sr);let i=0,g=1,fr=f;const every=Math.max(1,Math.floor(sr/rate));
  return ()=>{if(i++%every===0){g=Math.random()<.42?0:.25+Math.random()*1.6;fr=f*R(.6,1.5)}return F(fsNoise(),fr,q)[1]*g}}

function pkBlip(f0,f1,len){const o=pkOsc();return (t,sr)=>t<0||t>len?0:Math.sin(o(f0*Math.pow(f1/f0,t/len),sr))*Math.sin(Math.PI*t/len)}

function pkBass(f){const o=pkOsc();return (t,sr)=>{if(t<0)return 0;const p=o(f*(1+.012*Math.exp(-t/.02)),sr);return Math.sin(p)*fsEnv(t,.004,.13)+Math.sin(p*2)*.55*fsEnv(t,.003,.065)+Math.sin(p*3)*.3*fsEnv(t,.002,.03)}}

function pkBrass(f,bend){const o=pkOsc();return (t,sr,len)=>{if(t<0||t>len)return 0;const p=o(f*(1+(bend?bend(t):0)+.006*Math.sin(fsTau*5.6*t)*Math.min(1,t/.1)),sr),open=Math.min(1,t/.035);let m=0;for(let h=1;h<=7;h++)m+=Math.sin(p*h)*Math.pow(.42+.38*open,h-1);return m*.4*Math.min(1,t/.018)*Math.min(1,(len-t)/.05)}}
const pkPick=a=>a[Math.floor(Math.random()*a.length)];
const BLUES=[98,116.5,130.8,138.6,146.8,174.6,196];

const PK_KINDS={
food:{

  hit:[.17,1.7,.78,()=>sr=>{const c=pkCrunch(sr,R(380,520),R(2300,3400),1.6),b=pkBlip(R(300,420),120,.07);return (t,s)=>c()*fsEnv(t,.001,.04)*2.2+b(t,s)*.7}],

  heavy:[.44,2,.95,()=>sr=>{const W=fsFilter(sr),c=pkCrunch(sr,150,1100,2.4),body=fsDrop(170,46,.035),drips=Array.from({length:7},()=>[R(.05,.3),R(260,700),pkBlip(1,1,1)]),bl=drips.map(([,f])=>pkBlip(f,f*2.4,.035));
    return (t,s)=>{let m=0;drips.forEach(([at],i)=>m+=bl[i](t-at,s)*.28);return W(fsNoise(),380+2400*Math.exp(-t/.045),3.2)[1]*fsEnv(t,.003,.085)*3+c()*fsEnv(t,.002,.09)*1.1+body(t,s)*fsEnv(t,.002,.08)+m}}],

  heel:[.22,1.8,.84,()=>sr=>{const H=fsFilter(sr),c=pkCrunch(sr,700,R(4200,5600),2);return (t,s)=>H(fsNoise(),3600,.8)[2]*(fsEnv(t,.0003,.004)+fsEnv(t-.022,.0003,.005))*2.2+c()*fsEnv(t,.001,.036)*1.9}],
  swish:[.19,1.1,.34,()=>sr=>{const F=fsFilter(sr);return t=>F(fsNoise(),700+1900*Math.sin(Math.PI*Math.min(1,t/.17))+500*Math.sin(fsTau*38*t),3.4)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,t/.19)),1.5)}],

  bigswish:[.36,1.3,.46,()=>sr=>{const F=fsFilter(sr),r=R(24,32);return t=>{const k=t/.36;return F(fsNoise(),350+2100*k*k+380*Math.sin(fsTau*r*t),7)[1]*Math.sin(Math.PI*Math.min(1,k))*(.55+.45*Math.abs(Math.sin(fsTau*r*.5*t)))}}],

  dash:[.28,1.1,.36,()=>sr=>{const c=pkCrunch(sr,1100,6200,1.1);return t=>c()*fsEnv(t,.02,.085)}],

  launch:[.42,1.7,.82,()=>sr=>{const A=fsFilter(sr),b=pkBlip(240,1150,.085),fizz=pkCrunch(sr,900,7400,1.4);return (t,s)=>b(t,s)*1.1+A(fsNoise(),1500,1)[1]*fsEnv(t,.0004,.012)*3+fizz()*fsEnv(t-.06,.03,.11)*.8}],

  clank:[.5,1.4,.62,()=>{const tune=R(.92,1.08),parts=[[520,.16,.6],[1288,.12,.45],[2150,.08,.28],[3320,.05,.16]];return sr=>{const A=fsFilter(sr);return t=>fsRing(t,parts,tune*(1+.006*Math.sin(fsTau*13*t)))+A(fsNoise(),2600,1)[1]*fsEnv(t,.0004,.01)*1.6}}],
  hurt:[.38,2,.82,()=>sr=>{const F=fsFilter(sr),body=fsDrop(155,48,.045),o=pkOsc();return (t,s)=>body(t,s)*fsEnv(t,.002,.075)*.7+F(fsNoise(),900*Math.exp(-t/.1)+240,4)[1]*fsEnv(t,.002,.09)*2.6+Math.sin(o(310*Math.exp(-t*2.6),s)+2.4*Math.sin(fsTau*29*t))*fsEnv(t,.02,.09)*.45}],

  die:[.6,1.6,.8,()=>{const pops=Array.from({length:11},(_,i)=>[i?R(.03,.42):0,R(260,760)]);return sr=>{const bl=pops.map(([,f])=>pkBlip(f,f*2.2,.03)),A=fsFilter(sr);return (t,s)=>{let m=0,n=0;pops.forEach(([at],i)=>{m+=bl[i](t-at,s)*.6;n+=fsEnv(t-at,.0004,.007)});return m+A(fsNoise(),2600,1)[1]*n*1.7}}}],

  reflect:[.55,1.1,.58,()=>sr=>t=>(Math.sin(fsTau*1976*t)*.7+Math.sin(fsTau*1983*t)*.5+Math.sin(fsTau*4690*t)*.18*Math.exp(-t/.05))*fsEnv(t,.001,.17)],

  slam:[.7,2.4,.96,()=>sr=>{const W=fsFilter(sr),c=pkCrunch(sr,210,1500,1.7),body=fsDrop(135,33,.065);return (t,s)=>body(t,s)*fsEnv(t,.002,.15)*.9+W(fsNoise(),260+1700*Math.exp(-t/.08),2.6)[1]*fsEnv(t,.003,.15)*3+c()*fsEnv(t,.004,.17)*1.3}],
  jump:[.15,1.2,.3,()=>sr=>{const b=pkBlip(R(260,300),R(640,760),.12);return (t,s)=>b(t,s)}],
  djump:[.22,1.2,.3,()=>sr=>{const a=pkBlip(420,980,.08),b=pkBlip(560,1380,.09);return (t,s)=>a(t,s)+b(t-.085,s)}]
},
scifi:{

  hit:[.18,1.5,.76,()=>{const top=R(1500,2300);return sr=>{const o=pkOsc(),A=fsFilter(sr),body=fsDrop(210,70,.025);return (t,s)=>pkSq(o(150+top*Math.exp(-t/.028),s))*fsEnv(t,.001,.035)*.5+body(t,s)*fsEnv(t,.001,.045)*.8+A(fsNoise(),5200,1)[2]*fsEnv(t,.0004,.004)}}],
  heavy:[.52,2,.95,()=>{const tune=R(.88,1.12);return sr=>{const o=pkOsc(),A=fsFilter(sr),body=fsDrop(150,34,.06);return (t,s)=>Math.sin(o((70+700*Math.exp(-t/.07))*tune,s)+6*Math.exp(-t/.16)*Math.sin(fsTau*113*tune*t))*fsEnv(t,.002,.14)*.9+body(t,s)*fsEnv(t,.002,.12)*.8+A(fsNoise(),700+5000*Math.exp(-t/.05),.8)[0]*fsEnv(t,.001,.07)*1.2}}],
  heel:[.28,1.4,.82,()=>{const f=R(2100,2700);return sr=>{const o=pkOsc(),A=fsFilter(sr);return (t,s)=>Math.sin(o(f-1500*Math.min(1,t/.12),s)+1.6*Math.sin(fsTau*f*.51*t)*Math.exp(-t/.05))*fsEnv(t,.0006,.06)+A(fsNoise(),7600,1.2)[2]*fsEnv(t,.0004,.005)*1.2}}],

  swish:[.2,1.1,.32,()=>{const f=R(92,124);return sr=>{const o=pkOsc(),F=fsFilter(sr);return (t,s)=>{const k=Math.min(1,t/.2),e=Math.pow(Math.sin(Math.PI*k),1.4),p=o(f*(1+.55*Math.sin(Math.PI*k)),s);return F((p/fsTau%1*2-1)+.5*Math.sin(p*1.013),600+2200*e,3)[1]*e}}}],
  bigswish:[.4,1.2,.46,()=>{const f=R(70,92);return sr=>{const o=pkOsc(),o2=pkOsc(),F=fsFilter(sr);return (t,s)=>{const k=Math.min(1,t/.4),e=Math.pow(Math.sin(Math.PI*k),1.6),w=1+.8*Math.sin(Math.PI*k),a=o(f*w,s),b=o2(f*w*1.506,s);return F((a/fsTau%1*2-1)+(b/fsTau%1*2-1)*.7+fsNoise()*.25,300+2600*e,4)[1]*e}}}],

  dash:[.3,1.2,.36,()=>sr=>{const o=pkOsc(),F=fsFilter(sr);return (t,s)=>{const k=t/.3;return (Math.sin(o(180+1700*k*k,s)+3*Math.sin(fsTau*61*t))*.5+F(fsNoise(),500+7000*k,2.5)[1])*Math.sin(Math.PI*Math.min(1,k))}}],
  launch:[.46,1.3,.78,()=>sr=>{const o=pkOsc(),body=fsDrop(190,56,.025);return (t,s)=>body(t,s)*fsEnv(t,.001,.05)*.7+Math.sin(o(210*Math.pow(8,Math.min(1,t/.36))*(1+.07*Math.sin(fsTau*26*t)),s))*fsEnv(t-.01,.03,.14)*.75}],

  clank:[.4,1.3,.6,()=>{const f=R(300,380);return sr=>{const o=pkOsc();return (t,s)=>Math.sin(o(f,s)+4*Math.sin(fsTau*f*2.76*t)*Math.exp(-t/.12))*fsEnv(t,.001,.11)*(.65+.35*Math.sin(fsTau*34*t))}}],
  hurt:[.42,2,.82,()=>sr=>{const o=pkOsc(),body=fsDrop(150,40,.045);let hold=0,i=0;return (t,s)=>{if(i++%Math.floor(s/900)===0)hold=fsNoise();return body(t,s)*fsEnv(t,.002,.08)*.8+pkSq(o(240*Math.exp(-t*3.4)+hold*90,s))*fsEnv(t,.004,.11)*.5+hold*fsEnv(t,.001,.06)*.45}}],
  die:[.62,1.5,.78,()=>sr=>{const o=pkOsc();let step=-1,f=900;return (t,s)=>{const n=Math.floor(t/.034);if(n!==step){step=n;f=(1900-n*100)*R(.55,1.45)}return pkSq(o(Math.max(80,f),s))*fsEnv(t,.002,.19)*.55+fsNoise()*fsEnv(t-.4,.01,.05)*.4}}],
  reflect:[.5,1.1,.56,()=>sr=>{const o=pkOsc(),o2=pkOsc();return (t,s)=>{const f=900+2100*Math.min(1,t/.09);return (Math.sin(o(f,s))+.5*Math.sin(o2(f*1.5,s)))*fsEnv(t,.001,.13)*(.7+.3*Math.sin(fsTau*42*t))}}],
  slam:[.85,2.4,.96,()=>sr=>{const o=pkOsc(),A=fsFilter(sr),body=fsDrop(120,27,.09);return (t,s)=>body(t,s)*fsEnv(t,.002,.24)+Math.sin(o(46+300*Math.exp(-t/.1),s)+5*Math.sin(fsTau*37*t)*Math.exp(-t/.25))*fsEnv(t,.004,.19)*.6+A(fsNoise(),200+3400*Math.exp(-t/.1),.7)[0]*fsEnv(t,.001,.2)*1.4}],
  jump:[.17,1.1,.28,()=>sr=>{const o=pkOsc();return (t,s)=>Math.sin(o(300+900*Math.min(1,t/.13),s)+1.4*Math.sin(fsTau*90*t))*fsEnv(t,.008,.055)}],
  djump:[.24,1.1,.28,()=>sr=>{const o=pkOsc();return (t,s)=>Math.sin(o(520+1500*((t*9)%1),s))*fsEnv(t,.008,.085)}]
},
jazz:{

  hit:[.3,1.5,.78,()=>{const f=pkPick(BLUES);return sr=>{const b=pkBass(f),A=fsFilter(sr);return (t,s)=>b(t,s)+A(fsNoise(),3200,1)[1]*fsEnv(t,.001,.016)*1.4}}],

  heavy:[.55,1.8,.95,()=>{const root=pkPick([196,220,233.1,261.6]);return sr=>{const kick=fsDrop(150,46,.03),H=fsFilter(sr),ch=[root,root*1.2599,root*1.4983,root*1.7818].map(f=>pkBrass(f));
    return (t,s)=>{let m=0;for(const v of ch)m+=v(t-.008,s,.24);return kick(t,s)*fsEnv(t,.002,.09)*1.1+H(fsNoise(),5200,.7)[2]*fsEnv(t,.001,.15)*.75+m*.28}}}],

  heel:[.2,1.8,.82,()=>{const tune=R(.94,1.07),ring=[[1720,.022,.7],[460,.03,.5],[2890,.012,.35]];return sr=>{const A=fsFilter(sr);return t=>fsRing(t,ring,tune)+A(fsNoise(),2400,.9)[1]*fsEnv(t,.0004,.02)*2}}],

  swish:[.22,1,.32,()=>sr=>{const A=fsFilter(sr),r=R(55,75);return t=>A(fsNoise(),3400+1500*t/.22,.8)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,t/.22)),1.3)*(.7+.3*Math.sin(fsTau*r*t))}],
  bigswish:[.42,1.1,.44,()=>sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>{const k=Math.min(1,t/.42);return (A(fsNoise(),1800+3600*k,.7)[1]+B(fsNoise(),7800,.8)[2]*.5*k)*Math.pow(Math.sin(Math.PI*Math.pow(k,.8)),1.6)}}],

  dash:[.26,1.2,.34,()=>sr=>{const A=fsFilter(sr),parts=[[3150,.07,.2],[4470,.06,.16],[6110,.05,.12]];return t=>A(fsNoise(),8000,.9)[2]*fsEnv(t,.003,.07)+fsRing(t,parts,1)*.6}],

  launch:[.55,1.2,.74,()=>sr=>{const kick=fsDrop(170,55,.025),base=pkPick([349.2,392,440]),notes=[0,4,7,10,14].map(n=>base*2**(n/12));return (t,s)=>{let m=0;notes.forEach((f,i)=>{const u=t-i*.04;m+=(Math.sin(fsTau*f*u)+.25*Math.sin(fsTau*f*4*u)*Math.exp(-u/.03))*fsEnv(u,.002,.11)*.5});return kick(t,s)*fsEnv(t,.001,.05)*.6+m}}],

  clank:[.6,1.2,.56,()=>{const tune=R(.95,1.05),parts=[[690,.2,.35],[1427,.18,.3],[2250,.14,.25],[3370,.1,.2],[5110,.07,.14]];return sr=>{const A=fsFilter(sr);return t=>fsRing(t,parts,tune)+A(fsNoise(),7000,.8)[2]*fsEnv(t,.001,.09)*.5}}],

  hurt:[.45,1.7,.78,()=>sr=>{const kick=fsDrop(140,44,.04),a=pkBrass(233.1,t=>-.16*t/.4),b=pkBrass(246.9,t=>-.16*t/.4);return (t,s)=>kick(t,s)*fsEnv(t,.002,.07)*.9+(a(t,s,.36)+b(t,s,.36))*.42*(.65+.35*Math.sin(fsTau*8*t))}],

  die:[.75,1.6,.78,()=>sr=>{const a=fsDrop(210,120,.03),b=fsDrop(150,80,.03),H=fsFilter(sr);return (t,s)=>a(t,s)*fsEnv(t,.001,.06)+(t>.12?b(t-.12,s)*fsEnv(t-.12,.001,.075):0)+H(fsNoise(),5600,.7)[2]*fsEnv(t-.27,.002,.15)*.85}],
  reflect:[.7,1.1,.55,()=>sr=>t=>{const trem=.65+.35*Math.sin(fsTau*6.5*t);return (Math.sin(fsTau*880*t)+Math.sin(fsTau*1318.5*t)*.7+Math.sin(fsTau*1661*t)*.45)*fsEnv(t,.003,.22)*trem}],

  slam:[.85,2.2,.96,()=>sr=>{const kick=fsDrop(125,34,.07),H=fsFilter(sr),b=pkBass(65.4),toms=[[.07,190],[.14,145],[.22,108]].map(([at,f])=>[at,fsDrop(f,f*.62,.04)]);return (t,s)=>{let m=0;for(const [at,v] of toms)if(t>at)m+=v(t-at,s)*fsEnv(t-at,.001,.07)*.55;return kick(t,s)*fsEnv(t,.002,.17)+b(t,s)*.5+m+H(fsNoise(),4800,.7)[2]*fsEnv(t,.001,.24)*.55}}],
  jump:[.2,1.1,.3,()=>{const f=pkPick([261.6,293.7,329.6]);return sr=>{const o=pkOsc();return (t,s)=>{const p=o(f*(1+.5*Math.min(1,t/.1)),s);return (Math.sin(p)+.3*Math.sin(p*2))*fsEnv(t,.006,.065)}}}],
  djump:[.32,1.1,.3,()=>{const f=pkPick([523.3,587.3,659.3]);return sr=>t=>Math.sin(fsTau*f*t)*fsEnv(t,.002,.07)+Math.sin(fsTau*f*1.335*t)*fsEnv(t-.075,.002,.09)}]
}};

const pkDesigns=(pack,k)=>[PK_KINDS[pack][k],...(PK_MORE[pack][k]||[])];

function pkBake(pack,k,d=0){
  const [dur,drive,peak,make]=pkDesigns(pack,k)[d],buf=fsBake(AU.ctx,dur,drive,peak,make());
  if(FS_KINDS[k]){fsAdd(k,0);const want=fsLoud(FS.bank[k][0][0]),got=fsLoud(buf),d=buf.getChannelData(0);let top=0;for(let i=0;i<d.length;i++)top=Math.max(top,Math.abs(d[i]));
    const g=Math.min(clamp(Math.sqrt(want/Math.max(1e-9,got)),.4,2),.97/top);for(let i=0;i<d.length;i++)d[i]*=g}
  return buf;
}
function pkSet(pack,k){
  if(PK.ctx!==AU.ctx){PK.ctx=AU.ctx;PK.bank={}}
  const key=pack+'|'+k;return PK.bank[key]||(PK.bank[key]=[]);
}

function pkPrepare(){
  const pack=PK.cur,job=++PK.job;if(!AU.ctx||!PK_KINDS[pack])return;fsReady();
  const todo=[];for(let d=0;d<8;d++)for(const k in PK_KINDS[pack])if(d<pkDesigns(pack,k).length)todo.push([k,d]);
  const next=()=>{if(job!==PK.job||!todo.length)return;const [k,d]=todo.shift(),set=pkSet(pack,k);if(!set[d])set[d]=pkBake(pack,k,d);setTimeout(next,24)};setTimeout(next,30);
}
function pkPlay(pack,k,p){
  fsReady();const c=AU.ctx,now=c.currentTime,key='pk'+k;
  if(now-(FS.last[key]??-1)<.028)return;FS.last[key]=now;

  const set=pkSet(pack,k),d=bagPick('p-'+pack+k,pkDesigns(pack,k).length);if(!set[d])set[d]=pkBake(pack,k,d);
  const s=c.createBufferSource(),g=c.createGain();s.buffer=set[d];

  const climb=(k==='hit'||k==='heel')&&typeof G!=='undefined'?1+Math.min(.16,(G.combo||0)*.004):1;
  s.playbackRate.value=pack==='jazz'?1:clamp(p,.75,1.3)*R(.95,1.05)*climb;
  g.gain.value=R(.9,1.05)*(k==='jump'||k==='djump'?.8:1);
  s.connect(g);g.connect(AU.fight);
  if(k==='reflect'||k==='slam'){const e=c.createGain();e.gain.value=.12*AU.lvl.sfx;g.connect(e);e.connect(AU.echo)}
  s.start(now);
}
const sfxDrum=sfx;
sfx=function(k,p=1){
  if(!AU.ctx||!AU.sfxOn)return;
  if(PK.cur==='retro'&&RETRO_KEYS.has(k)){const now=AU.ctx.currentTime,key='rt'+k;if(now-(FS.last[key]??-1)<.028)return;FS.last[key]=now;
    const alts=RETRO_ALT[k]||[],n=bagPick('rt-'+k,alts.length+1);if(n)alts[n-1](p);else sfxSynth(k,p);return}
  const set=PK_KINDS[PK.cur];if(set&&set[k]){pkPlay(PK.cur,k,p);return}
  sfxDrum(k,p);
};
function setPack(id){
  if(!PACKS.some(p=>p[0]===id))return;PK.cur=id;try{localStorage.setItem('lh-sfxpack',id)}catch(_){}pkPrepare();
}
const auInitDrum=auInit;
auInit=function(){const had=!!AU.ctx;auInitDrum();if(!had&&AU.ctx)pkPrepare()};

function pkPiano(f){
  const sr=AU.ctx.sampleRate,P_=[1,2.003,3.011,4.024,5.044].map((m,i)=>{const w=fsTau*m*f/sr,d=[.3,.2,.13,.09,.06][i];return {c:Math.cos(w),s:Math.sin(w),x:1,y:0,v:[1,.55,.36,.2,.12][i],r:Math.exp(-1/(d*sr)),e:1}});
  return t=>{if(t<0)return 0;let m=0;const up=t<.002;
    for(let i=0;i<5;i++){const p=P_[i],x=p.x*p.c-p.y*p.s;p.y=p.x*p.s+p.y*p.c;p.x=x;if(!up)p.e*=p.r;m+=p.y*p.v*(up?t/.002:p.e)}
    return m*.55};
}

function pkReed(f,bend,formant,q){const o=pkOsc();let F;return (t,sr,len)=>{if(t<0||t>len)return 0;F=F||fsFilter(sr);
  const p=o(f*(1+(bend?bend(t):0)+.008*Math.sin(fsTau*5.2*t)),sr),saw=(p/fsTau)%1*2-1;return F(saw+fsNoise()*.07,formant,q)[1]*Math.min(1,t/.025)*Math.min(1,(len-t)/.06)*1.5}}

const pkBar=(f,d)=>t=>t<0?0:(Math.sin(fsTau*f*t)+.3*Math.sin(fsTau*f*3.93*t)*Math.exp(-t/.025)+.12*Math.sin(fsTau*f*9.5*t)*Math.exp(-t/.01))*fsEnv(t,.0015,d);

const pkTaps=(t,list,d)=>{let m=0;for(const [at,v] of list)m+=v*fsEnv(t-at,.0005,d);return m};
const PK_MORE={
food:{
  hit:[

    [.16,1.8,.76,()=>sr=>{const A=fsFilter(sr),body=fsDrop(180,80,.02);return (t,s)=>A(fsNoise(),R(850,950),1.1)[1]*pkTaps(t,[[0,1],[.012,.6]],.022)*3.4+body(t,s)*fsEnv(t,.002,.04)*.7}],

    [.14,1.9,.74,()=>sr=>{const c=pkCrunch(sr,1400,R(3200,3900),2.6),o=pkOsc();return (t,s)=>c()*pkTaps(t,[[0,1],[.018,.8],[.043,.45]],.009)*3+Math.sin(o(520,s))*fsEnv(t,.001,.018)*.5}],

    [.2,1.5,.78,()=>sr=>{const W=fsFilter(sr),body=fsDrop(R(250,300),95,.03),b=pkBlip(150,340,.06);return (t,s)=>body(t,s)*fsEnv(t,.004,.055)+W(fsNoise(),650*Math.exp(-t/.04)+260,4)[1]*fsEnv(t,.004,.04)*2+b(t-.03,s)*.45}],

    [.24,1.3,.74,()=>sr=>{const o=pkOsc(),f=R(300,380),A=fsFilter(sr);return (t,s)=>Math.sin(o(f*(1+.28*Math.sin(fsTau*19*t)*Math.exp(-t/.1)),s))*fsEnv(t,.002,.08)+A(fsNoise(),2200,1)[1]*fsEnv(t,.0004,.008)*1.8}]
  ],
  heavy:[

    [.6,1.7,.92,()=>{const tune=R(.9,1.1);return sr=>{const body=fsDrop(190,52,.035),A=fsFilter(sr);return (t,s)=>fsRing(t,[[243,.22,.6],[611,.18,.45],[1019,.12,.3],[1687,.08,.2]],tune*(1+.008*Math.sin(fsTau*9*t)))+body(t,s)*fsEnv(t,.002,.09)*.9+A(fsNoise(),1700,.9)[1]*fsEnv(t,.0004,.025)*3}}],

    [.48,2.4,.93,()=>sr=>{const c=pkCrunch(sr,300,R(2100,2600),1.5),d=pkCrunch(sr,170,950,1.8),body=fsDrop(160,50,.035);return (t,s)=>c()*(fsEnv(t,.001,.07)+fsEnv(t-.09,.004,.08)*.7)*2.3+d()*fsEnv(t,.002,.12)*1.7+body(t,s)*fsEnv(t,.002,.07)*.8}],

    [.4,2,.95,()=>sr=>{const A=fsFilter(sr),B=fsFilter(sr),body=fsDrop(120,42,.05);return (t,s)=>A(fsNoise(),1300*Math.exp(-t/.03)+160,.9)[0]*fsEnv(t,.002,.07)*3.2+B(fsNoise(),2800,1)[1]*fsEnv(t,.001,.016)*2.4+body(t,s)*fsEnv(t,.004,.1)*.8}],

    [.42,2.8,.9,()=>{const tune=R(.9,1.12);return sr=>{const a=fsDrop(520*tune,330*tune,.012),body=fsDrop(170,58,.03),A=fsFilter(sr);return (t,s)=>{const u=t-.085;return a(t,s)*fsEnv(t,.001,.07)+(u>0?Math.sin(fsTau*252*tune*u)*fsEnv(u,.001,.09)*.7:0)+body(t,s)*fsEnv(t,.002,.08)*.8+A(fsNoise(),2000,1.2)[1]*(fsEnv(t,.0004,.01)+fsEnv(u,.0004,.012)*.6)*2.4}}}],

    [.55,1.8,.92,()=>sr=>{const A=fsFilter(sr),fizz=pkCrunch(sr,1500,6800,1.2),body=fsDrop(220,48,.04),b=pkBlip(200,900,.07);return (t,s)=>A(fsNoise(),900,.7)[1]*fsEnv(t,.0004,.03)*3.4+b(t,s)*.8+body(t,s)*fsEnv(t,.001,.09)*.9+fizz()*fsEnv(t-.04,.02,.18)*1.1}]
  ],
  heel:[

    [.3,1.3,.8,()=>{const tune=R(.93,1.08);return sr=>{const A=fsFilter(sr);return t=>fsRing(t,[[2790,.09,.4],[4120,.07,.3],[5870,.04,.2]],tune)+fsRing(t-.026,[[3340,.07,.25]],tune)+A(fsNoise(),5200,1)[1]*fsEnv(t,.0004,.007)*1.6}}],

    [.18,2,.84,()=>{const tune=R(.9,1.1),body=fsDrop(260,120,.012);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>A(fsNoise(),6800,1)[2]*fsEnv(t,.0004,.012)*1.5+B(fsNoise(),1300*tune,2.5)[1]*fsEnv(t,.001,.02)*3+body(t,s)*fsEnv(t,.001,.035)*.7+fsRing(t,[[690,.03,.4]],tune)}}],

    [.16,1.6,.8,()=>sr=>{const b=pkBlip(R(700,820),2100,.05),A=fsFilter(sr);return (t,s)=>b(t,s)+A(fsNoise(),3400,2)[1]*fsEnv(t,.0004,.01)*2.2}]
  ],
  swish:[

    [.18,1.2,.32,()=>sr=>{const F=fsFilter(sr),f=R(1500,2100);return t=>{const k=t/.18;return F(fsNoise(),f-900*k+260*Math.sin(fsTau*72*t),6)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,k)),.8)}}],

    [.2,1.1,.3,()=>sr=>{const c=pkCrunch(sr,1800,R(5600,7200),2);return t=>c()*Math.pow(Math.sin(Math.PI*Math.min(1,t/.2)),1.7)}],

    [.15,1.3,.34,()=>sr=>{const F=fsFilter(sr),H=fsFilter(sr);return t=>F(fsNoise(),280+2200*Math.min(1,t/.1),1.6)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,t/.11)),2)+H(fsNoise(),4800,1)[2]*fsEnv(t-.095,.0004,.008)*2.4}]
  ],
  bigswish:[

    [.34,1.2,.46,()=>sr=>{const F=fsFilter(sr);return t=>{const e=Math.pow(Math.sin(Math.PI*Math.min(1,t/.34)),1.8);return F(fsNoise(),260+1500*e,2.2)[1]*e+Math.sin(fsTau*611*t*(1+.1*e))*e*e*.16}}],

    [.34,1.3,.46,()=>sr=>{const F=fsFilter(sr),r=R(17,22);return t=>F(fsNoise(),1700+1100*Math.sin(fsTau*r*t),3)[1]*Math.sin(Math.PI*Math.min(1,t/.34))*Math.pow(Math.abs(Math.sin(fsTau*r*t)),.6)}]
  ],
  dash:[

    [.28,1.2,.36,()=>sr=>{const o=pkOsc(),F=fsFilter(sr),f=R(750,900);return (t,s)=>(Math.sin(o(f*(1+.5*t/.28+.05*Math.sin(fsTau*43*t)),s))*.35+F(fsNoise(),1400,.8)[1])*fsEnv(t,.025,.08)}],

    [.26,1.2,.36,()=>sr=>{const A=fsFilter(sr),c=pkCrunch(sr,2400,4200,.9);return t=>(A(fsNoise(),5600-12000*t,.8)[1]+c()*.5)*fsEnv(t,.008,.07)}]
  ],
  launch:[

    [.46,1.6,.8,()=>sr=>{const A=fsFilter(sr),o=pkOsc();return (t,s)=>A(fsNoise(),2100,1)[1]*pkTaps(t,[[0,1],[.045,.6]],.01)*2.8+Math.sin(o(300+700*Math.min(1,t/.14),s))*fsEnv(t,.008,.07)*.6+fsRing(t-.05,[[1318,.16,.45],[2637,.1,.2]],1)}],

    [.45,1.4,.8,()=>sr=>{const o=pkOsc(),body=fsDrop(180,60,.03),f=R(190,240);return (t,s)=>body(t,s)*fsEnv(t,.001,.04)*.6+Math.sin(o(f*(1+2*Math.min(1,t/.3))*(1+.22*Math.sin(fsTau*21*t)*Math.exp(-t/.2)),s))*fsEnv(t,.006,.15)}]
  ],
  clank:[

    [.5,1.5,.62,()=>{const tune=R(.92,1.08);return sr=>t=>fsRing(t,[[377,.14,.5],[903,.12,.4],[1741,.09,.3]],tune)+fsRing(t-.06,[[451,.1,.35],[1109,.08,.25],[2650,.05,.2]],tune)+fsRing(t-.13,[[533,.09,.25],[1327,.06,.18]],tune)}],

    [.26,1.5,.62,()=>{const tune=R(.92,1.1),body=fsDrop(240,140,.012);return sr=>{const A=fsFilter(sr);return (t,s)=>fsRing(t,[[1460,.05,.55],[2380,.035,.35],[3790,.02,.2]],tune)+body(t,s)*fsEnv(t,.001,.03)*.6+A(fsNoise(),3000,1)[1]*fsEnv(t,.0004,.007)*1.5}}]
  ],
  hurt:[

    [.4,1.9,.82,()=>sr=>{const body=fsDrop(150,50,.03),v=pkReed(R(470,540),t=>-.34*t/.34+.05*Math.sin(fsTau*14*t),1500,2.2);return (t,s)=>body(t,s)*fsEnv(t,.002,.06)*.7+v(t,s,.34)*1.1}],

    [.34,2.1,.82,()=>sr=>{const c=pkCrunch(sr,600,3300,2),W=fsFilter(sr),body=fsDrop(170,46,.035);return (t,s)=>c()*fsEnv(t,.0006,.022)*2.8+W(fsNoise(),1500*Math.exp(-t/.07)+300,3)[1]*fsEnv(t-.02,.01,.08)*2.2+body(t,s)*fsEnv(t,.002,.07)*.8}]
  ],
  die:[

    [.6,1.5,.8,()=>sr=>{const v=pkReed(R(720,820),t=>-.62*t/.5,1700,3),A=fsFilter(sr);return (t,s)=>v(t,s,.5)*.9+A(fsNoise(),2600,.8)[1]*fsEnv(t-.34,.05,.07)*.8}],

    [.62,1.9,.8,()=>{const bits=Array.from({length:9},()=>[R(.02,.34),R(1100,3900),R(.3,.8)]);return sr=>{const c=pkCrunch(sr,260,2000,1.6),body=fsDrop(150,45,.04);return (t,s)=>{let m=0;for(const [at,f,v] of bits){const u=t-at;if(u>0&&u<.12)m+=Math.sin(fsTau*f*u)*v*Math.exp(-u/.028)}return m*.6+c()*fsEnv(t,.002,.13)*1.6+body(t,s)*fsEnv(t,.002,.07)*.7}}}]
  ],
  reflect:[

    [.6,1.1,.58,()=>sr=>t=>fsRing(t,[[2093,.2,.7],[4190,.08,.2]],1)],

    [.55,1.1,.58,()=>sr=>t=>fsRing(t,[[2349,.16,.45],[3135,.1,.2]],1)+fsRing(t-.05,[[2637,.18,.5],[5274,.05,.15]],1)]
  ],
  slam:[

    [.85,2.2,.96,()=>sr=>{const body=fsDrop(125,30,.08),A=fsFilter(sr),clat=[[.07,520],[.13,880],[.19,390],[.27,1210],[.38,660]];return (t,s)=>{let m=0;for(const [at,f] of clat)m+=fsRing(t-at,[[f,.07,.28],[f*2.41,.05,.16]],1);return body(t,s)*fsEnv(t,.002,.2)+A(fsNoise(),300+1400*Math.exp(-t/.07),.8)[1]*fsEnv(t,.001,.13)*3+m}}],

    [.75,2.4,.96,()=>sr=>{const body=fsDrop(105,28,.11),W=fsFilter(sr),bl=Array.from({length:12},()=>[R(.07,.45),R(120,420)]).map(([at,f])=>[at,pkBlip(f,f*2.1,.05)]);return (t,s)=>{let m=0;for(const [at,b] of bl)m+=b(t-at,s)*.3;return body(t,s)*fsEnv(t,.004,.22)+W(fsNoise(),180+2100*Math.exp(-t/.05),1.8)[0]*fsEnv(t,.002,.16)*2.8+m}}]
  ],
  jump:[
    [.17,1.2,.3,()=>sr=>{const o=pkOsc(),f=R(230,280);return (t,s)=>Math.sin(o(f*(1+1.2*Math.min(1,t/.12))*(1+.12*Math.sin(fsTau*34*t)),s))*fsEnv(t,.005,.06)}],
    [.14,1.2,.3,()=>sr=>{const b=pkBlip(R(520,600),R(1100,1350),.07),A=fsFilter(sr);return (t,s)=>b(t,s)+A(fsNoise(),2400,1)[1]*fsEnv(t,.0004,.008)}]
  ],
  djump:[
    [.24,1.2,.3,()=>sr=>{const a=pkBlip(300,700,.07),b=pkBlip(450,1000,.07),c=pkBlip(640,1500,.07);return (t,s)=>a(t,s)+b(t-.06,s)+c(t-.12,s)}],
    [.24,1.2,.3,()=>sr=>{const o=pkOsc(),fizz=pkCrunch(sr,900,6000,1.5);return (t,s)=>Math.sin(o(380+1100*Math.min(1,t/.16),s))*fsEnv(t,.006,.08)+fizz()*fsEnv(t-.04,.02,.06)*.5}]
  ]
},
scifi:{
  hit:[

    [.16,1.5,.76,()=>sr=>{const o=pkOsc(),f=R(900,1300),body=fsDrop(200,80,.02);let h=0,i=0;return (t,s)=>{if(i++%Math.floor(s/2600)===0)h=fsNoise();return pkSq(o(f+h*700,s))*fsEnv(t,.001,.03)*.5+body(t,s)*fsEnv(t,.001,.04)*.8}}],

    [.18,1.4,.78,()=>sr=>{const o=pkOsc(),f=R(190,260),A=fsFilter(sr);return (t,s)=>Math.sin(o(f*(1+2.6*Math.exp(-t/.018)),s)+3.5*Math.sin(fsTau*f*1.5*t)*Math.exp(-t/.04))*fsEnv(t,.001,.05)+A(fsNoise(),3200,2)[1]*fsEnv(t,.0004,.012)*1.4}],

    [.2,1.6,.76,()=>{const tune=R(.9,1.12),body=fsDrop(260,90,.015);return sr=>(t,s)=>(Math.sin(fsTau*533*tune*t+3*Math.sin(fsTau*877*tune*t)*Math.exp(-t/.03)))*fsEnv(t,.0008,.045)*.8+body(t,s)*fsEnv(t,.001,.045)*.8}],

    [.14,1.3,.74,()=>sr=>{const o=pkOsc(),o2=pkOsc(),f=R(480,640),body=fsDrop(170,70,.02);return (t,s)=>(Math.sin(o(f*(1+2.4*t/.14),s))+Math.sin(o2(f*1.01*(1+2.4*t/.14),s)))*fsEnv(t,.001,.03)*.5+body(t,s)*fsEnv(t,.001,.035)}]
  ],
  heavy:[

    [.55,1.9,.95,()=>sr=>{const o=pkOsc(),A=fsFilter(sr),body=fsDrop(170,38,.045),f=R(2600,3400);return (t,s)=>A(fsNoise(),2000,.5)[1]*fsEnv(t,.0004,.016)*3.2+Math.sin(o(70+f*Math.exp(-t/.035),s))*fsEnv(t,.001,.09)*.8+body(t,s)*fsEnv(t,.002,.15)+Math.sin(fsTau*1730*t)*fsEnv(t-.03,.02,.12)*.14}],

    [.58,2,.95,()=>sr=>{const A=fsFilter(sr),o=pkOsc(),body=fsDrop(130,30,.07);return (t,s)=>{const u=t-.1;return (u<0?A(fsNoise(),200+4200*(t/.1)**2,2.5)[1]*(t/.1)**2*2:body(u,s)*fsEnv(u,.001,.16)*1.1+Math.sin(o(52,s)+7*Math.exp(-u/.12)*Math.sin(fsTau*29*u))*fsEnv(u,.002,.14)*.6)}}],

    [.5,2.2,.93,()=>sr=>{const A=fsFilter(sr),o=pkOsc(),body=fsDrop(180,48,.035);let g=1,i=0;const f=R(105,135);return (t,s)=>{if(i++%Math.floor(s/140)===0)g=Math.random()<.35?0:.5+Math.random();return A((o(f,s)/fsTau%1*2-1)+fsNoise()*.8,2100,.9)[1]*g*fsEnv(t,.002,.15)*2.1+body(t,s)*fsEnv(t,.002,.09)*.9}}],

    [.56,1.7,.93,()=>sr=>{const body=fsDrop(160,42,.04),A=fsFilter(sr),o=[pkOsc(),pkOsc(),pkOsc()],base=R(180,230);return (t,s)=>{let m=0;[1,1.19,1.5].forEach((k,i)=>m+=Math.sin(o[i](base*k*(1+1.5*Math.exp(-t/.1))*(1+.04*Math.sin(fsTau*19*t)),s)));return m*fsEnv(t,.003,.15)*.34+body(t,s)*fsEnv(t,.002,.11)+A(fsNoise(),5200,.9)[2]*fsEnv(t,.0004,.03)*1.2}}],

    [.46,2.4,.93,()=>sr=>{const body=fsDrop(150,40,.045);let h=0,i=0,step=-1,f=300;const A=fsFilter(sr);return (t,s)=>{const n=Math.floor(t/.045);if(n!==step){step=n;f=R(90,900)}if(i++%Math.max(1,Math.floor(s/(5200-t*9000)))===0)h=fsNoise();return h*fsEnv(t,.001,.1)*.9+pkSq(fsTau*f*t)*fsEnv(t,.002,.09)*.4+body(t,s)*fsEnv(t,.002,.1)+A(fsNoise(),4000,.9)[2]*fsEnv(t,.0004,.012)}}]
  ],
  heel:[

    [.3,1.2,.8,()=>{const tune=R(.93,1.09);return sr=>t=>fsRing(t,[[2640,.08,.5],[3960,.06,.3],[6200,.03,.2]],tune)+Math.sin(fsTau*1320*tune*t+2*Math.sin(fsTau*181*t))*fsEnv(t,.001,.04)*.4}],

    [.2,1.4,.82,()=>sr=>{const o=pkOsc(),f=R(3600,4600),A=fsFilter(sr);return (t,s)=>pkSq(o(f*Math.exp(-t*9),s))*fsEnv(t,.001,.04)*.5+A(fsNoise(),8200,1.5)[1]*fsEnv(t,.0004,.012)}],

    [.26,1.5,.8,()=>sr=>{const o=pkOsc(),A=fsFilter(sr),f=R(160,200);return (t,s)=>A((o(f,s)/fsTau%1*2-1)+fsNoise()*.6,4600-9000*Math.min(.3,t),3.5)[1]*fsEnv(t,.001,.07)*2.4}]
  ],
  swish:[

    [.22,1.1,.32,()=>sr=>{const o=pkOsc(),f=R(380,520);return (t,s)=>Math.sin(o(f*(1+.9*Math.sin(Math.PI*Math.min(1,t/.22))),s)+2.5*Math.sin(fsTau*47*t))*Math.pow(Math.sin(Math.PI*Math.min(1,t/.22)),1.8)}],

    [.18,1.1,.3,()=>sr=>{const F=fsFilter(sr),f=R(3800,5200);return t=>F(fsNoise()*(Math.sin(fsTau*190*t)>0?1:.15),f-9000*Math.abs(t-.09),4)[1]*Math.pow(Math.sin(Math.PI*Math.min(1,t/.18)),1.4)}],

    [.2,1.1,.3,()=>sr=>{const o=pkOsc(),f=R(1300,1700);return (t,s)=>Math.sin(o(f*Math.exp(-t*5),s))*Math.pow(Math.sin(Math.PI*Math.min(1,t/.2)),1.5)}]
  ],
  bigswish:[

    [.42,1.3,.46,()=>sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>{const e=Math.pow(Math.sin(Math.PI*Math.min(1,t/.42)),1.4);return (A(fsNoise(),200+900*e,1.2)[0]+B(fsNoise(),2800+1500*e,5)[1]*.4)*e*(.7+.3*Math.sin(fsTau*52*t))}}],

    [.4,1.2,.46,()=>sr=>{const o=pkOsc(),o2=pkOsc(),f=R(220,300);return (t,s)=>(Math.sin(o(f*(1+1.8*t/.4),s))+Math.sin(o2(f*1.02*(1+2.1*t/.4),s))+fsNoise()*.12)*Math.pow(Math.sin(Math.PI*Math.min(1,t/.4)),1.6)*.55}]
  ],
  dash:[

    [.26,1.2,.36,()=>sr=>{const o=pkOsc();return (t,s)=>{const n=Math.floor(t/.022);return Math.sin(o(500*Math.pow(2,(n*7%12)/12)*(1+n*.14),s))*fsEnv(t,.003,.09)}}],

    [.3,1.2,.36,()=>sr=>{const A=fsFilter(sr),body=fsDrop(200,90,.03);return (t,s)=>A(fsNoise(),4800-11000*t,1.1)[1]*fsEnv(t,.01,.08)*1.4+body(t,s)*fsEnv(t,.001,.03)*.6}]
  ],
  launch:[

    [.5,1.3,.78,()=>sr=>{const o=pkOsc(),o2=pkOsc(),body=fsDrop(150,60,.03);return (t,s)=>body(t,s)*fsEnv(t,.001,.05)*.7+(Math.sin(o(330+660*t/.5,s))+Math.sin(o2(336+690*t/.5,s)))*fsEnv(t-.02,.05,.17)*.45*(.6+.4*Math.sin(fsTau*(12+30*t)*t))}],

    [.46,1.7,.8,()=>sr=>{const A=fsFilter(sr),body=fsDrop(240,50,.03),o=pkOsc();return (t,s)=>body(t,s)*fsEnv(t,.001,.07)+A(fsNoise(),300+3600*Math.min(1,t/.35),1.5)[1]*fsEnv(t,.02,.14)*1.8+Math.sin(o(700+2400*t,s))*fsEnv(t-.08,.06,.1)*.2}]
  ],
  clank:[

    [.5,1.2,.6,()=>sr=>{const o=pkOsc(),f=R(640,760);return (t,s)=>Math.sin(o(f*(1+.18*Math.sin(fsTau*27*t)*Math.exp(-t/.2)),s))*fsEnv(t,.001,.13)+Math.sin(fsTau*f*2.01*t)*fsEnv(t,.001,.05)*.4}],

    [.4,1.6,.62,()=>{const tune=R(.9,1.1),body=fsDrop(190,80,.02);return sr=>{const A=fsFilter(sr);return (t,s)=>fsRing(t,[[227,.12,.6],[518,.1,.45],[1390,.05,.3],[3040,.025,.2]],tune)+body(t,s)*fsEnv(t,.001,.04)*.6+A(fsNoise(),2300,1)[1]*fsEnv(t,.0004,.01)*1.8}}]
  ],
  hurt:[

    [.4,1.9,.82,()=>sr=>{const o=pkOsc(),body=fsDrop(140,45,.04),A=fsFilter(sr);return (t,s)=>body(t,s)*fsEnv(t,.002,.08)*.9+pkSq(o(t<.11?440:330,s))*(t<.24?1:fsEnv(t-.24,.001,.03))*Math.min(1,t/.004)*.34+A(fsNoise(),1200,.8)[1]*fsEnv(t,.001,.04)*1.6}],

    [.34,2.2,.82,()=>sr=>{const A=fsFilter(sr),body=fsDrop(180,50,.03);let h=0,i=0;return (t,s)=>{if(i++%Math.floor(s/1700)===0)h=fsNoise();return A(h,1500*Math.exp(-t/.12)+300,1.4)[1]*fsEnv(t,.001,.09)*2.8+body(t,s)*fsEnv(t,.002,.07)*.8}}]
  ],
  die:[

    [.66,1.5,.78,()=>sr=>{const o=pkOsc(),o2=pkOsc();return (t,s)=>{const f=760*Math.exp(-t*4.6)+40;return (Math.sin(o(f,s))+pkSq(o2(f*.501,s))*.3)*fsEnv(t,.003,.24)+fsNoise()*fsEnv(t,.001,.02)*.5}}],

    [.62,1.6,.78,()=>sr=>{const A=fsFilter(sr),c=pkCrunch(sr,1300,5000,3),o=pkOsc();return (t,s)=>A(fsNoise(),400+7000*t/.5,5)[1]*fsEnv(t,.02,.2)*1.6+c()*fsEnv(t,.001,.14)+Math.sin(o(1200+2600*t,s))*fsEnv(t,.05,.16)*.25}]
  ],
  reflect:[
    [.5,1.1,.56,()=>sr=>t=>{let m=0;[1568,2093,2637,3136].forEach((f,i)=>m+=Math.sin(fsTau*f*(t-i*.028))*fsEnv(t-i*.028,.001,.09));return m}],
    [.46,1.2,.56,()=>sr=>{const o=pkOsc();return (t,s)=>Math.sin(o(2600-1500*Math.min(1,t/.06)+900*Math.min(1,Math.max(0,t-.06)/.2),s)+1.5*Math.sin(fsTau*420*t))*fsEnv(t,.001,.14)}]
  ],
  slam:[

    [.9,2.2,.96,()=>sr=>{const o=pkOsc(),A=fsFilter(sr),body=fsDrop(110,26,.1);return (t,s)=>{const u=t-.12;return u<0?Math.sin(o(3200*Math.exp(-t*16)+200,s))*.4*(t/.12):body(u,s)*fsEnv(u,.001,.26)+A(fsNoise(),150+4200*Math.exp(-u/.09),.7)[0]*fsEnv(u,.001,.19)*2.2}}],

    [.85,2.4,.96,()=>sr=>{const body=fsDrop(96,30,.12),o=pkOsc(),A=fsFilter(sr);return (t,s)=>body(t,s)*fsEnv(t,.003,.25)+Math.sin(o(62,s)+9*Math.exp(-t/.2)*Math.sin(fsTau*93*t))*fsEnv(t,.003,.2)*.7+A(fsNoise(),900,.8)[1]*fsEnv(t,.001,.07)*2.6+Math.sin(fsTau*620*t)*Math.sin(fsTau*31*t)*fsEnv(t-.05,.03,.18)*.3}]
  ],
  jump:[
    [.16,1.1,.28,()=>sr=>{const o=pkOsc(),f=R(180,220);return (t,s)=>pkSq(o(f*(1+3*Math.min(1,t/.11)),s))*fsEnv(t,.004,.05)*.5}],
    [.18,1.1,.28,()=>sr=>{const A=fsFilter(sr),o=pkOsc();return (t,s)=>A(fsNoise(),600+5000*t/.18,3)[1]*fsEnv(t,.01,.06)+Math.sin(o(700+700*t/.18,s))*fsEnv(t,.01,.05)*.5}]
  ],
  djump:[
    [.26,1.1,.28,()=>sr=>{const o=pkOsc();return (t,s)=>Math.sin(o((t<.075?660:t<.15?990:1480),s))*fsEnv(t,.004,.12)}],
    [.26,1.1,.28,()=>sr=>{const o=pkOsc();return (t,s)=>Math.sin(o(450+1300*Math.min(1,t/.2),s)+3*Math.sin(fsTau*38*t))*fsEnv(t,.008,.09)}]
  ]
},
jazz:{
  hit:[

    [.28,1.5,.76,()=>{const f=pkPick(BLUES)*2;return sr=>{const a=pkPiano(f),b=pkPiano(f*1.189),A=fsFilter(sr);return t=>a(t)+b(t)*.7+A(fsNoise(),1900,1)[1]*fsEnv(t,.0004,.012)*1.7}}],

    [.2,1.5,.76,()=>sr=>{const A=fsFilter(sr),body=fsDrop(230,175,.012),f=R(2600,3500);return (t,s)=>A(fsNoise(),f,.7)[1]*pkTaps(t,[[0,1],[.011,.7],[.024,.55]],.028)*2.6+body(t,s)*fsEnv(t,.001,.045)*.8}],

    [.26,1.5,.78,()=>{const f=pkPick([130.8,146.8,174.6,196]);return sr=>{const a=fsDrop(f*1.5,f,.018),b=fsDrop(f*2.4,f*1.59,.018),A=fsFilter(sr);return (t,s)=>a(t,s)*fsEnv(t,.001,.085)+b(t,s)*fsEnv(t,.001,.03)*.4+A(fsNoise(),1500,1.2)[1]*fsEnv(t,.0004,.01)*2}}],

    [.22,1.7,.7,()=>{const tune=R(.95,1.06),body=fsDrop(200,90,.02);return sr=>(t,s)=>(pkSq(fsTau*562*tune*t)+pkSq(fsTau*845*tune*t))*fsEnv(t,.001,.045)*.28+body(t,s)*fsEnv(t,.001,.04)*.7}],

    [.18,1.6,.74,()=>sr=>{const A=fsFilter(sr),f=R(1900,2500),body=fsDrop(320,150,.012);return (t,s)=>A(fsNoise(),f,3.5)[1]*pkTaps(t,[[0,.45],[.014,1.2]],.015)*3.4+body(t,s)*fsEnv(t-.014,.001,.025)*.5}],

    [.24,1.3,.74,()=>{const f=pkPick(BLUES)*4;return sr=>{const a=pkBar(f,.06),body=fsDrop(190,85,.02);return (t,s)=>a(t)+body(t,s)*fsEnv(t,.001,.035)*.7}}]
  ],
  heavy:[

    [.6,1.8,.93,()=>{const root=pkPick([65.4,73.4,82.4]);return sr=>{const ks=[1,2,2.378,2.997,3.564,4.49].map(k=>pkPiano(root*k)),body=fsDrop(150,45,.03),A=fsFilter(sr);return (t,s)=>{let m=0;for(const k of ks)m+=k(t);return m*.42+body(t,s)*fsEnv(t,.001,.08)*.9+A(fsNoise(),2400,.8)[1]*fsEnv(t,.0004,.018)*2.4}}}],

    [.48,2.3,.95,()=>{const f=pkPick([49,55,65.4]);return sr=>{const b=pkBass(f),b2=pkBass(f*2),A=fsFilter(sr),B=fsFilter(sr),body=fsDrop(250,180,.012);return (t,s)=>b(t,s)*1.1+b2(t-.07,s)*.7+A(fsNoise(),2300,.7)[1]*fsEnv(t,.001,.06)*3+B(fsNoise(),4800,1.5)[1]*fsEnv(t,.0004,.007)*2+body(t,s)*fsEnv(t,.001,.07)*.7}}],

    [.52,2.1,.93,()=>{const f=pkPick([73.4,87.3,98]);return sr=>{const a=pkReed(f,t=>-.1*Math.exp(-t/.04),620,2),b=pkReed(f*2,t=>-.1*Math.exp(-t/.04),1250,2.4),kick=fsDrop(140,46,.03);return (t,s)=>a(t,s,.4)*1.2+b(t,s,.4)*.7+kick(t,s)*fsEnv(t,.002,.09)}}],

    [.6,1.7,.95,()=>{const f=pkPick([87.3,98,110]);return sr=>{const a=fsDrop(f*1.35,f,.03),A=fsFilter(sr),H=fsFilter(sr);return (t,s)=>a(t,s)*fsEnv(t,.002,.22)+fsRing(t,[[f*1.5,.16,.45],[f*1.98,.12,.3],[f*2.44,.08,.2]],1)+A(fsNoise(),700,.8)[0]*fsEnv(t,.001,.03)*2.4+H(fsNoise(),4600,.7)[2]*fsEnv(t,.001,.2)*(t<.17?1:fsEnv(t-.17,.001,.012))*.9}}],

    [.56,1.9,.93,()=>{const tune=R(.9,1.12);return sr=>{const hits=[[0,247],[.022,247],[.1,165],[.19,110]].map(([at,f])=>[at,fsDrop(f*1.5*tune,f*tune,.022)]),A=fsFilter(sr);return (t,s)=>{let m=0,n=0;for(const [at,v] of hits)if(t>=at){m+=v(t-at,s)*fsEnv(t-at,.001,.09);n+=fsEnv(t-at,.0004,.012)}return m*.8+A(fsNoise(),1800,.9)[1]*n*1.9}}}],

    [.6,1.4,.9,()=>{const root=pkPick([196,220,261.6]);return sr=>{const ks=[1,1.26,1.682,2.119,2.52].map(k=>pkBar(root*k,.24)),kick=fsDrop(150,48,.03),H=fsFilter(sr);return (t,s)=>{let m=0;for(const k of ks)m+=k(t);return m*.36+kick(t,s)*fsEnv(t,.002,.1)*1.1+H(fsNoise(),6500,.7)[2]*fsEnv(t,.001,.07)*.7}}}],

    [.58,1.8,.92,()=>{const f=pkPick([116.5,130.8,146.8]);return sr=>{const a=pkBrass(f,t=>-.42*Math.max(0,t-.09)/.35),b=pkBrass(f*1.498,t=>-.42*Math.max(0,t-.09)/.35),kick=fsDrop(160,50,.025),A=fsFilter(sr);return (t,s)=>a(t,s,.48)*.7+b(t,s,.48)*.45+kick(t,s)*fsEnv(t,.002,.07)+A(fsNoise(),1500,.9)[1]*fsEnv(t,.0004,.025)*2}}]
  ],
  heel:[

    [.18,1.5,.82,()=>{const tune=R(.95,1.06),body=fsDrop(230,110,.015);return sr=>(t,s)=>fsRing(t,[[2480,.03,.8],[3730,.012,.25]],tune)+body(t,s)*fsEnv(t,.001,.03)*.6}],

    [.4,1.2,.76,()=>{const tune=R(.96,1.04);return sr=>{const A=fsFilter(sr);return t=>fsRing(t,[[4180,.15,.4],[5920,.12,.3],[7350,.08,.2],[2810,.1,.2]],tune)+A(fsNoise(),3000,1)[1]*fsEnv(t,.0004,.008)*1.6}}],

    [.3,1.4,.8,()=>{const f=pkPick(BLUES)*6;return sr=>{const a=pkPiano(f),A=fsFilter(sr),body=fsDrop(210,90,.018);return (t,s)=>a(t)+A(fsNoise(),5200,1)[2]*fsEnv(t,.0004,.007)+body(t,s)*fsEnv(t,.001,.03)*.6}}],

    [.16,1.7,.8,()=>sr=>{const A=fsFilter(sr),body=fsDrop(280,140,.012);return (t,s)=>A(fsNoise(),R(7200,7800),1.2)[2]*fsEnv(t,.0005,.02)*1.6+fsRing(t,[[3420,.018,.3],[5170,.014,.25]],1)+body(t,s)*fsEnv(t,.001,.03)*.7}]
  ],
  swish:[

    [.2,1.1,.28,()=>{const f=pkPick([392,440,466.2]);return sr=>{const o=pkOsc();return (t,s)=>{const n=Math.min(5,Math.floor(t/.028)),p=o(f*2**([0,3,5,6,7,10][n]/12),s);return (Math.sin(p)+.3*Math.sin(p*3))*Math.pow(Math.sin(Math.PI*Math.min(1,t/.2)),.7)}}}],

    [.24,1.1,.32,()=>sr=>{const A=fsFilter(sr);return t=>A(fsNoise(),5200,.7)[2]*Math.pow(Math.min(1,t/.2),3)*(t<.2?1:Math.max(0,1-(t-.2)/.04))}],

    [.2,1,.32,()=>sr=>{const A=fsFilter(sr),f=R(1700,2300);return t=>{const b=(a,len)=>t>a&&t<a+len?Math.sin(Math.PI*(t-a)/len)**2:0;return A(fsNoise(),t<.09?f:f*2.1,1.4)[1]*(b(0,.085)*.8+b(.095,.1))}}],

    [.2,1.1,.28,()=>{const f=pkPick([587.3,659.3,784]);return sr=>{const A=fsFilter(sr),o=pkOsc();return (t,s)=>{const e=Math.pow(Math.sin(Math.PI*Math.min(1,t/.2)),1.4),m=f*(1+.12*t/.2);return (Math.sin(o(m,s))*.6+A(fsNoise(),m*2,6)[1]*.9)*e}}}]
  ],
  bigswish:[

    [.4,1.2,.42,()=>{const f=pkPick([116.5,130.8]);return sr=>{const a=pkBrass(f,t=>1*Math.min(1,t/.34));return (t,s)=>a(t,s,.4)*Math.pow(Math.sin(Math.PI*Math.min(1,t/.4)),.8)}}],

    [.4,1.3,.46,()=>sr=>{const A=fsFilter(sr),r=R(27,33);return t=>A(fsNoise(),2600,.8)[1]*Math.pow(Math.min(1,t/.34),1.5)*(t<.34?1:Math.max(0,1-(t-.34)/.06))*(.25+.75*Math.pow(Math.abs(Math.sin(Math.PI*r*t)),3))}],

    [.42,1.3,.46,()=>sr=>{const base=pkPick([196,220]),ks=[0,2,4,7,9,12,14,16].map((n,i)=>[i*.036,pkPiano(base*2**(n/12))]);return t=>{let m=0;for(const [at,k] of ks)if(t>at)m+=k(t-at)*fsEnv(1,0,9)*(t-at<.12?1:fsEnv(t-at-.12,.001,.04));return m*.6}}]
  ],
  dash:[

    [.24,1.2,.34,()=>sr=>{const A=fsFilter(sr);return t=>A(fsNoise(),1400+5200*Math.min(1,t/.16),.9)[1]*fsEnv(t,.03,.065)}],

    [.28,1.3,.4,()=>{const f=pkPick([65.4,73.4,82.4]);return sr=>{const o=pkOsc(),A=fsFilter(sr);return (t,s)=>{const p=o(f*(1+1.1*Math.min(1,t/.2)),s);return (Math.sin(p)+.5*Math.sin(p*2)+.3*Math.sin(p*3))*fsEnv(t,.008,.1)+A(fsNoise(),1800,2)[1]*fsEnv(t,.02,.06)*.5}}}]
  ],
  launch:[

    [.5,1.4,.76,()=>{const f=pkPick([293.7,329.6,349.2]);return sr=>{const a=pkBrass(f,t=>-.45*(1-Math.min(1,t/.2))),kick=fsDrop(170,55,.025);return (t,s)=>a(t,s,.42)*.9+kick(t,s)*fsEnv(t,.001,.05)*.7}}],

    [.55,1.3,.76,()=>sr=>{const base=pkPick([220,246.9,261.6]),ks=[0,4,7,11,12,16,19].map((n,i)=>[i*.034,pkPiano(base*2**(n/12))]),kick=fsDrop(170,55,.025);return (t,s)=>{let m=0;for(const [at,k] of ks)m+=k(t-at);return m*.5+kick(t,s)*fsEnv(t,.001,.05)*.6}}]
  ],
  clank:[

    [.34,1.5,.6,()=>{const f=pkPick([349.2,370,415.3]);return sr=>{const o=pkOsc(),F=fsFilter(sr);return (t,s)=>{const p=o(f,s),saw=(p/fsTau)%1*2-1;return F(saw,700+1700*Math.sin(Math.PI*Math.min(1,t/.24)),4)[1]*fsEnv(t,.008,.12)}}}],

    [.46,1.6,.58,()=>{const tune=R(.93,1.07);return sr=>{const A=fsFilter(sr);return t=>fsRing(t,[[587,.1,.25],[933,.09,.25],[1511,.07,.2],[2377,.06,.18],[3989,.05,.15]],tune)+A(fsNoise(),3800,1.4)[1]*fsEnv(t,.001,.08)*1.2}}]
  ],
  hurt:[

    [.5,1.8,.8,()=>{const f=pkPick([103.8,110,123.5]);return sr=>{const ks=[1,1.059,1.414,2.12].map(k=>pkPiano(f*k)),kick=fsDrop(140,44,.04);return (t,s)=>{let m=0;for(const k of ks)m+=k(t);return m*.5+kick(t,s)*fsEnv(t,.002,.08)*.9}}}],

    [.4,1.9,.78,()=>{const f=pkPick([277.2,311.1]);return sr=>{const a=pkReed(f,t=>.07*Math.sin(fsTau*23*t)-.22*t/.34,1350,3),kick=fsDrop(150,46,.035);return (t,s)=>a(t,s,.34)*1.2+kick(t,s)*fsEnv(t,.002,.07)*.9}}]
  ],
  die:[

    [.78,1.5,.78,()=>sr=>{const n=[[0,.18,233.1],[.19,.18,220],[.38,.38,196]].map(([at,len,f])=>[at,len,pkBrass(f,t=>-.05*t/len+(len>.3?.025*Math.sin(fsTau*7*t):0))]);return (t,s)=>{let m=0;for(const [at,len,v] of n)m+=v(t-at,s,len);return m*.8}}],

    [.75,1.5,.78,()=>sr=>{const ks=[784,659.3,554.4,466.2,392,293.7].map((f,i)=>[i*.055,pkPiano(f)]),H=fsFilter(sr);return t=>{let m=0;for(const [at,k] of ks)m+=k(t-at);return m*.55+H(fsNoise(),5600,.7)[2]*fsEnv(t-.36,.002,.14)*.8}}]
  ],
  reflect:[
    [.6,1.1,.55,()=>sr=>{const a=pkBar(1046.5,.2),b=pkBar(1568,.2);return t=>a(t)+b(t-.07)}],
    [.6,1.1,.55,()=>sr=>{const ks=[784,987.8,1174.7,1480].map((f,i)=>[i*.022,pkPiano(f)]);return t=>{let m=0;for(const [at,k] of ks)m+=k(t-at);return m}}]
  ],
  slam:[

    [.85,2,.96,()=>{const r=pkPick([98,110]);return sr=>{const ch=[r,r*1.498,r*2,r*2.52,r*2.997].map(f=>pkBrass(f)),kick=fsDrop(125,34,.07),H=fsFilter(sr);return (t,s)=>{let m=0;for(const v of ch)m+=v(t-.01,s,.5);return m*.28+kick(t,s)*fsEnv(t,.002,.2)+H(fsNoise(),4400,.7)[2]*fsEnv(t,.001,.24)*.6}}}],

    [.9,2,.96,()=>sr=>{const ks=[[0,55],[0,77.8],[0,116.5],[.11,65.4],[.11,92.5],[.23,49],[.23,69.3],[.36,41.2],[.36,58.3]].map(([at,f])=>[at,pkPiano(f),pkPiano(f*4.07)]),kick=fsDrop(120,32,.08),A=fsFilter(sr);return (t,s)=>{let m=0,n=0;for(const [at,k,h] of ks)if(t>=at){m+=k(t-at)+h(t-at)*.4;n+=fsEnv(t-at,.0004,.01)}return m*.4+kick(t,s)*fsEnv(t,.002,.2)*.9+A(fsNoise(),1700,.9)[1]*n}}]
  ],
  jump:[
    [.2,1.1,.3,()=>{const f=pkPick([523.3,587.3,698.5]);return sr=>{const a=pkBar(f,.07);return t=>a(t)}}],
    [.2,1.1,.32,()=>{const f=pkPick([98,110,130.8]);return sr=>{const b=pkBass(f*2);return (t,s)=>b(t,s)}}],
    [.2,1.1,.28,()=>{const f=pkPick([293.7,349.2]);return sr=>{const a=pkReed(f,t=>.35*Math.min(1,t/.1),1400,2);return (t,s)=>a(t,s,.15)}}]
  ],
  djump:[
    [.3,1.1,.3,()=>{const f=pkPick([392,440]);return sr=>{const a=pkPiano(f),b=pkPiano(f*1.5),c=pkPiano(f*2);return t=>a(t)+b(t-.06)+c(t-.12)}}],
    [.3,1.1,.28,()=>{const f=pkPick([440,493.9]);return sr=>{const a=pkBrass(f),b=pkBrass(f*1.335);return (t,s)=>a(t,s,.08)+b(t-.1,s,.14)}}]
  ]
}};

const fsAddDesigns=(k,list)=>(FS_MORE[k]||(FS_MORE[k]=[])).push(...list);
fsAddDesigns('pillow',[
  [.34,1.4,.9,()=>{const body=fsDrop(115,48,.05);return sr=>{const A=fsFilter(sr),B=fsFilter(sr);return (t,s)=>body(t,s)*fsEnv(t,.012,.09)+A(fsNoise(),330+500*Math.exp(-t/.05),.8)[0]*fsEnv(t,.008,.08)*2+B(fsNoise(),3600,.8)[1]*fsEnv(t-.03,.04,.07)*.5}}],
  [.32,1.35,.88,()=>{const body=fsDrop(185,72,.03);return sr=>{const A=fsFilter(sr);return (t,s)=>body(t,s)*(fsEnv(t,.006,.045)+fsEnv(t-.065,.008,.05)*.55)*.9+A(fsNoise(),1100,.7)[1]*(fsEnv(t,.005,.035)+fsEnv(t-.065,.008,.06)*.8)*2}}],
  [.38,1.3,.88,()=>{const body=fsDrop(140,55,.045);return sr=>{const A=fsFilter(sr),c=pkCrunch(sr,420,2100,.9);return (t,s)=>body(t,s)*fsEnv(t,.008,.065)*.9+A(fsNoise(),700,.8)[0]*fsEnv(t,.006,.05)*1.6+c()*fsEnv(t-.02,.015,.11)*.7}}]
]);
fsAddDesigns('reflect',[
  [.44,1.2,.56,()=>sr=>{const A=fsFilter(sr);return t=>fsRing(t,[[2489,.11,.55],[3136,.09,.4]],1)+fsRing(t-.045,[[3729,.1,.4]],1)+A(fsNoise(),5000,1)[1]*fsEnv(t,.0004,.01)}],
  [.5,1.2,.56,()=>sr=>t=>fsRing(t,[[988,.19,.6],[1480,.16,.4],[2217,.1,.25],[4435,.05,.15]],1+.004*Math.sin(fsTau*11*t))]
]);
fsAddDesigns('slam',[
  [.8,2.4,.96,()=>{const a=fsDrop(150,36,.05),b=fsDrop(105,29,.09);return sr=>{const A=fsFilter(sr),H=fsFilter(sr);return (t,s)=>{const u=t-.09;return a(t,s)*fsEnv(t,.001,.09)+(u>0?b(u,s)*fsEnv(u,.002,.19)*.9:0)+A(fsNoise(),900,.8)[1]*(fsEnv(t,.001,.05)+fsEnv(u,.001,.09))*2.6+H(fsNoise(),4200,.7)[2]*fsEnv(u,.001,.18)*.6}}}],
  [.78,2.5,.96,()=>{const body=fsDrop(170,33,.055);return sr=>{const A=fsFilter(sr),c=pkCrunch(sr,120,780,1.6);return (t,s)=>body(t,s)*fsEnv(t,.002,.17)+A(fsNoise(),2600*Math.exp(-t/.03)+200,.7)[0]*fsEnv(t,.001,.09)*2.8+c()*fsEnv(t-.04,.02,.18)*2}}]
]);
fsAddDesigns('dash',[
  [.22,1.2,.35,()=>sr=>{const A=fsFilter(sr),B=fsFilter(sr);return t=>(A(fsNoise(),1500+2600*Math.sin(Math.PI*Math.min(1,t/.18)),3.5)[1]+B(fsNoise(),300,2)[1]*.7)*fsEnv(t,.025,.05)}]
]);
fsAddDesigns('bigswish',[
  [.34,1.3,.46,()=>sr=>{const A=fsFilter(sr);return t=>{const b=(a,len)=>t>a&&t<a+len?Math.sin(Math.PI*(t-a)/len)**2:0;return A(fsNoise(),t<.15?500+4000*t:700+9000*(t-.15),2.2)[1]*(b(0,.17)*.7+b(.14,.2))}}]
]);
fsAddDesigns('clank',[
  [.34,1.5,.62,()=>{const tune=R(.92,1.1),low=fsDrop(150,90,.02);return sr=>(t,s)=>fsRing(t,[[1033,.1,.5],[1549,.08,.4],[2776,.04,.25]],tune)+low(t,s)*fsEnv(t,.001,.04)*.7}]
]);

const rtAt=d=>AU.ctx.currentTime+d;
const rtRun=(notes,step,len,o)=>notes.forEach((f,i)=>tone(f,len,{...o,at:rtAt(i*step)}));
const RETRO_ALT={
  hit:[p=>{tone(330*p,.07,{to:90,v:.3,type:'square'});hiss(.04,{f:3000,v:.3})},p=>{tone(140*p,.12,{to:48,v:.5,type:'triangle'});tone(1100*p,.025,{to:600,v:.13,type:'square'})},p=>{rtRun([520*p,260*p],.028,.05,{v:.2,type:'square'});hiss(.06,{f:1500,v:.35,type:'lowpass'})},p=>{tone(240*p,.09,{to:70,v:.28,type:'sawtooth'});hiss(.03,{f:5600,v:.3,type:'highpass'})}],
  heavy:[()=>{tone(220,.3,{to:34,v:.4,type:'square'});hiss(.18,{f:1400,to:120,v:.7,type:'lowpass'})},()=>{rtRun([392,294,196,98],.045,.09,{v:.24,type:'square'});tone(70,.3,{to:30,v:.6,type:'sine'});hiss(.14,{f:2600,to:300,v:.45})},()=>{for(let i=0;i<7;i++)tone(R(80,420),.045,{at:rtAt(i*.028),v:.26,type:'sawtooth'});hiss(.3,{f:900,to:90,v:.65,type:'lowpass'})},()=>{tone(90,.34,{to:28,v:.75,type:'triangle'});tone(1400,.12,{to:90,v:.22,type:'square',echo:.3});hiss(.07,{f:6000,v:.4,type:'highpass'})},()=>{hiss(.34,{f:5200,to:200,v:.6,q:.6,echo:.25});tone(175,.22,{to:44,v:.5,type:'square'})}],
  heel:[()=>{rtRun([1760,2637],.03,.08,{v:.14,type:'square',echo:.3});hiss(.04,{f:6400,v:.3,q:1});tone(180,.09,{to:60,v:.35,type:'triangle'})},()=>{tone(2200,.09,{to:520,v:.2,type:'square'});hiss(.05,{f:4000,v:.3,q:1.5});tone(150,.1,{to:55,v:.35,type:'triangle'})},()=>{tone(932,.18,{v:.16,type:'triangle',echo:.35});tone(1397,.12,{v:.08,type:'square'});hiss(.03,{f:7000,v:.35,type:'highpass'})}],
  swish:[p=>tone(300*p,.1,{to:900*p,v:.07,type:'square'}),p=>hiss(.09,{f:4200*p,to:1100,v:.22,q:3}),p=>hiss(.13,{f:600*p,to:2200,v:.24,q:5})],
  bigswish:[()=>{tone(140,.24,{to:700,v:.12,type:'sawtooth'});hiss(.2,{f:500,to:3200,v:.22,q:2})},()=>hiss(.28,{f:3600,to:260,v:.34,q:2.6})],
  dash:[()=>{tone(900,.14,{to:160,v:.11,type:'square'});hiss(.1,{f:3000,v:.18})},()=>hiss(.2,{f:600,to:6200,v:.28,q:2})],
  launch:[()=>{rtRun([262,330,392,523,659,784],.032,.08,{v:.17,type:'square',echo:.3});hiss(.18,{f:700,to:4800,v:.22})},()=>{tone(160,.32,{to:960,v:.3,type:'sawtooth',echo:.3});tone(320,.32,{to:1920,v:.07,type:'square'})}],
  jump:[()=>rtRun([330,494],.04,.07,{v:.12,type:'square'}),()=>tone(240,.13,{to:760,v:.2,type:'triangle'})],
  djump:[()=>rtRun([523,784,1047],.035,.07,{v:.11,type:'square',echo:.3}),()=>{tone(500,.07,{to:900,v:.14,type:'square'});tone(700,.1,{at:rtAt(.07),to:1400,v:.12,type:'square',echo:.35})}],
  clank:[()=>{[1,1.34,1.79].forEach(k=>tone(760*k,.09,{v:.09,type:'square'}));hiss(.04,{f:3000,v:.3})},()=>{tone(220,.14,{to:190,v:.22,type:'square'});tone(1480,.1,{v:.09,type:'triangle',echo:.3})}],
  hurt:[()=>{rtRun([330,247,185],.07,.1,{v:.24,type:'square'});hiss(.15,{f:700,v:.35})},()=>{tone(200,.3,{to:55,v:.38,type:'square',wow:1});hiss(.1,{f:1600,v:.35})}],
  die:[()=>{rtRun([784,659,523,392,330,262],.05,.09,{v:.15,type:'square',echo:.4});hiss(.2,{f:1800,to:200,v:.25})},()=>{tone(900,.45,{to:70,v:.2,type:'square',echo:.4});for(let i=0;i<5;i++)hiss(.04,{at:rtAt(.05+i*.055),f:R(900,3600),v:.22,q:2})}],
  reflect:[()=>rtRun([1319,1976,2637],.045,.13,{v:.12,type:'square',echo:.5}),()=>{tone(2400,.2,{to:1200,v:.13,type:'triangle',echo:.5});tone(1800,.24,{at:rtAt(.06),to:3000,v:.09,type:'sine',echo:.5})}],
  slam:[()=>{tone(160,.4,{to:26,v:.65,type:'square'});hiss(.4,{f:700,to:70,v:.8,type:'lowpass'})},()=>{rtRun([196,147,98,65],.06,.14,{v:.3,type:'sawtooth'});tone(55,.45,{to:24,v:.75,type:'sine'});hiss(.25,{f:2400,to:150,v:.55,type:'lowpass'})}]
};

const cv=document.getElementById('c'),X=cv.getContext('2d',{alpha:false});
let W=854,H=480;let FLOOR=402;const GRAV=1900;
const IMG={};let loaded=0;
for(const k in SRC){const i=new Image();i.onload=()=>{loaded++;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);IMG[k]=c};i.src=SRC[k];IMG[k]=i}

const GFX={fast:false,q:1};
const SIZED=new Map();
function sized(k,w){
  const i=IMG[k],tw=Math.min(i.width,Math.max(8,Math.ceil(w*GFX.q/8)*8));
  if(tw>=i.width*.85)return i;
  const id=k+'|'+tw;let c=SIZED.get(id);
  if(!c){c=document.createElement('canvas');c.width=tw;c.height=Math.max(1,Math.round(tw*i.height/i.width));c.getContext('2d').drawImage(i,0,0,c.width,c.height);SIZED.set(id,c)}
  return c;
}
const R=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const ease=t=>1-(1-t)*(1-t)*(1-t);
function spr(k,x,y,w,rot=0,sx=1,sy=1,al=1,c=X){
  const i=IMG[k];if(!i||!i.width)return;const h=w*i.height/i.width;
  c.save();c.translate(x,y);if(rot)c.rotate(rot);if(sx!==1||sy!==1)c.scale(sx,sy);
  if(al!==1)c.globalAlpha*=al;c.drawImage(c===X&&i.getContext?sized(k,w):i,-w/2,-h/2,w,h);c.restore();
}

const TINT={};
function tinted(k,col){
  const id=k+col;if(TINT[id])return TINT[id];const i=IMG[k],c=document.createElement('canvas');c.width=i.width;c.height=i.height;
  const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return TINT[id]=c;
}
function part(k,x,y,w,rot,flash,sx=1,sy=1){
  spr(k,x,y,w,rot,sx,sy);
  if(flash){const i=IMG[k],h=w*i.height/i.width;X.save();X.translate(x,y);X.rotate(rot);X.scale(sx,sy);X.globalAlpha*=.75;X.drawImage(tinted(k,flash),-w/2,-h/2,w,h);X.restore()}
}

let FX=[],shake=0,hitstop=0,flash=0,flashCol='#fff',slowmo=0,glitch=0;
function fx(o){o.t=0;o.life=o.life||.3;FX.push(o);return o}
function star(x,y,r1,r2,n,rot){X.beginPath();for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,r=i%2?r2:r1;X[i?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r)}X.closePath()}
const PAL=['#fff','#9ff6ff','#ffe56b','#ff7ad9','#b99cff'];
function spark(x,y,big){
  fx({k:'flare',x,y,r:big?72:36,col:big?'#ff7ad9':'#7ae8ff',life:big?.24:.16});
  fx({k:'burst',x,y,r:big?48:28,rot:R(0,TAU),life:big?.18:.13,col:big?'#ffe56b':'#9ff6ff'});
  fx({k:'ring',x,y,r:big?96:42,life:big?.28:.18,col:big?'#ff3fb4':'#8f5fe0'});
  for(let i=0;i<(GFX.fast?(big?5:2):(big?9:4));i++){const a=R(0,TAU),s=R(150,big?600:400);fx({k:'shard',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-80,r:R(4,big?12:8),rot:R(0,TAU),vr:R(-18,18),col:PAL[i%5],life:R(.25,.55)})}
}

function impactFx(x,y,h){
  spark(x,y,h.big);
  const kx=h.kx||0,ky=h.spike?Math.max(500,h.ky||0):(h.ky||0),dir=Math.abs(kx)+Math.abs(ky)<40?(P.face>0?0:Math.PI):Math.atan2(ky,kx||P.face*60);
  fx({k:'cut',x,y,rot:dir+R(-.14,.14),r:h.big?135:72,w:h.big?11:6,life:h.big?.22:.15});
  if(h.big)fx({k:'cut',x,y,rot:dir+Math.PI/2+R(-.2,.2),r:70,w:6,life:.16});
  for(let i=0;i<(GFX.fast?(h.big?6:3):(h.big?13:6));i++){const a=dir+R(-.55,.55),s=R(420,h.big?1250:800);fx({k:'streak',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:R(5,h.big?11:7),col:i%3===0?'#fff':h.big?(i%2?'#ffb02e':'#ff3fb4'):(i%2?'#27c8f0':'#8f5fe0'),life:R(.16,.34)})}
  if(h.big){for(let i=0;i<(GFX.fast?5:10);i++){const a=R(0,TAU),s=R(70,260);fx({k:'pix',x:x+R(-14,14),y:y+R(-14,14),vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,r:R(4,10),col:PAL[1+i%4],life:R(.28,.6)})}}
  if((h.stop||0)>=.12)fx({k:'focus',x,y,r:105,rot:R(0,TAU),n:GFX.fast?11:18,life:.22});
}
function dust(x,y,n=6){for(let i=0;i<n;i++)fx({k:'puff',x:x+R(-18,18),y:y+R(-4,2),vx:R(-90,90),vy:R(-50,-8),r:R(5,12),life:R(.25,.5)})}
function word(x,y,s,col='#fff',size=22){fx({k:'word',x,y,s,col,size,life:.85})}
function stars(x,y,n,col){for(let i=0;i<n;i++)fx({k:'twinkle',x:x+R(-30,30),y:y+R(-40,30),vx:R(-60,60),vy:R(-130,20),r:R(5,12),col:col||PAL[i%5],life:R(.4,.9)})}
function fxUpdate(dt){
  for(const f of FX){f.t+=dt;if(f.vx!==undefined){f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.k==='shard'){f.vy+=900*dt;f.rot+=f.vr*dt}else if(f.k==='feather'){f.vx*=Math.pow(.04,dt);f.vy=Math.min(70,f.vy+520*dt);f.rot+=f.vr*dt}else if(f.k==='streak'){const d=Math.pow(.0016,dt);f.vx*=d;f.vy*=d}else{f.vx*=.92;f.vy*=.94}}}
  FX=FX.filter(f=>f.t<f.life);const cap=GFX.fast?130:450;if(FX.length>cap)FX.splice(0,FX.length-cap);
}
const GLOW={};
function glowImg(col){
  if(GLOW[col])return GLOW[col];
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  g.fillStyle=col;g.fillRect(0,0,64,64);
  const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.35,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');
  g.globalCompositeOperation='destination-in';g.fillStyle=r;g.fillRect(0,0,64,64);
  return GLOW[col]=c;
}

function drawSlash(f,p,q){
  const sw=f.a1-f.a0,head=f.a0+sw*(1-Math.pow(1-clamp(p/.5,0,1),3)),tail=f.a0-sw*.12+sw*1.04*ease(clamp((p-.12)/.88,0,1));
  const span=head-tail;if(Math.abs(span)<.05)return;
  X.translate(f.x,f.y);X.scale(f.face,f.sy||.62);
  const N=GFX.fast?12:20,r=f.r*(1+.08*ease(p));
  const moon=(outer,thick,col,al)=>{X.globalAlpha=al;X.fillStyle=col;X.beginPath();
    for(let i=0;i<=N;i++){const a=tail+span*i/N;X[i?'lineTo':'moveTo'](Math.cos(a)*outer,Math.sin(a)*outer)}
    for(let i=N;i>=0;i--){const u=i/N,a=tail+span*u,ri=outer-thick*Math.pow(u,1.5)*Math.min(1,(1-u)*5+.08);X.lineTo(Math.cos(a)*ri,Math.sin(a)*ri)}
    X.closePath();X.fill()};
  const fade=Math.min(1,q*1.7);

  moon(r+7,r*.52,'#c23bd0',fade*.34);
  moon(r+1,r*.38,'#ff5fc8',fade*.6);
  moon(r-1,r*.25,f.col,fade*.8);
  moon(r-3,r*.1,'#fff',fade*.95);

  X.strokeStyle='#8f5fe0';X.lineCap='round';
  for(const[dr,from,lw] of[[13,.42,2.2],[22,.68,1.4]]){X.globalAlpha=fade*.7;X.lineWidth=lw;X.beginPath();X.arc(0,0,r+dr,tail+span*from,head-span*.04,span<0);X.stroke()}
  X.globalAlpha=fade;X.fillStyle='#fff';star(Math.cos(head)*(r-5),Math.sin(head)*(r-5),11*q+3,2,4,f.t*14);X.fill();
}
function fxDraw(){
  for(const f of FX){
    const p=f.t/f.life,q=1-p;X.save();
    switch(f.k){
      case'burst':if(!GFX.fast)X.globalCompositeOperation='lighter';X.globalAlpha=q;X.fillStyle=f.col;star(f.x,f.y,f.r*(.5+ease(p)),f.r*.14,8,f.rot+p);X.fill();X.fillStyle='#fff';star(f.x,f.y,f.r*.75*q,f.r*.13,4,-f.rot);X.fill();break;
      case'ring':X.globalAlpha=q;X.strokeStyle=f.col;X.lineWidth=2+9*q;X.beginPath();X.ellipse(f.x,f.y,f.r*ease(p),f.r*ease(p)*(f.flat?.24:1),0,0,TAU);X.stroke();break;
      case'feather':{X.globalAlpha=Math.min(1,q*1.6);X.translate(f.x+Math.sin(f.t*9+f.rot)*7,f.y);X.rotate(f.rot+Math.sin(f.t*7+f.r)*.7);
        X.fillStyle='#f4eefa';X.beginPath();X.ellipse(0,0,f.r,f.r*.34,0,0,TAU);X.fill();X.strokeStyle='#9d8cb0';X.lineWidth=1;X.beginPath();X.moveTo(-f.r*1.15,0);X.lineTo(f.r*.8,0);X.stroke();break}
      case'shard':X.globalAlpha=q;X.fillStyle=f.col;X.translate(f.x,f.y);X.rotate(f.rot);X.beginPath();X.moveTo(0,-f.r);X.lineTo(f.r*.8,f.r*.6);X.lineTo(-f.r*.8,f.r*.4);X.fill();break;
      case'puff':X.globalAlpha=q*.6;X.fillStyle='#e9e4f5';X.beginPath();X.arc(f.x,f.y,f.r*(1+p),0,TAU);X.fill();break;
      case'twinkle':X.globalCompositeOperation='lighter';X.globalAlpha=q;X.fillStyle=f.col;star(f.x,f.y,f.r*(1-p*.5),f.r*.22,4,f.t*5);X.fill();break;
      case'slash':drawSlash(f,p,q);break;
      case'flare':{if(!GFX.fast)X.globalCompositeOperation='lighter';const r=f.r*(.6+.4*ease(p));X.globalAlpha=q*q*(f.a??.55);X.drawImage(glowImg(f.col),f.x-r,f.y-r,r*2,r*2);break}
      case'cut':{const grow=ease(clamp(p/.25,0,1)),len=f.r*(.45+.55*grow),th=f.w*q*q;X.translate(f.x,f.y);X.rotate(f.rot);
        const needle=(ox,oy,l,t,col)=>{X.fillStyle=col;X.beginPath();X.moveTo(ox-l,oy);X.lineTo(ox,oy-t);X.lineTo(ox+l,oy);X.lineTo(ox,oy+t);X.closePath();X.fill()};
        X.globalAlpha=Math.min(1,q*1.6)*.8;needle(-3,2,len,th*1.5,'#ff3fb4');needle(3,-2,len,th*1.5,'#35e8ff');X.globalAlpha=Math.min(1,q*2);needle(0,0,len*.92,th*.6,'#fff');break}
      case'streak':{const sp=Math.hypot(f.vx,f.vy)||1,l=Math.min(60,sp*.075)*(.35+.65*q),ux=f.vx/sp,uy=f.vy/sp,t=f.r*q*.5;X.globalAlpha=Math.min(1,q*1.8);X.fillStyle=f.col;
        X.beginPath();X.moveTo(f.x+ux*t*2,f.y+uy*t*2);X.lineTo(f.x-uy*t,f.y+ux*t);X.lineTo(f.x-ux*l,f.y-uy*l);X.lineTo(f.x+uy*t,f.y-ux*t);X.closePath();X.fill();break}

      case'pix':{if(Math.floor(f.t*22+f.r)%4===0)break;X.globalAlpha=Math.min(1,q*2);const z=Math.max(2,Math.round(f.r*(.4+.6*q)));X.fillStyle='#16061f';X.fillRect(Math.round(f.x)+2,Math.round(f.y)+2,z,z);X.fillStyle=f.col;X.fillRect(Math.round(f.x),Math.round(f.y),z,z);break}
      case'focus':{X.globalAlpha=q*.8;X.fillStyle='#fff';X.translate(f.x,f.y);for(let i=0;i<f.n;i++){const a=f.rot+i*TAU/f.n+Math.sin(i*7.3)*.18,r0=f.r*(.5+.5*ease(p))+(i%3)*9,r1=r0+f.r*(.45+(i%4)*.16)*q;
        X.beginPath();X.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);X.lineTo(Math.cos(a-.022)*r1,Math.sin(a-.022)*r1);X.lineTo(Math.cos(a+.022)*r1,Math.sin(a+.022)*r1);X.closePath();X.fill()}break}
      case'ghost':X.globalAlpha=q*.45;f.draw();break;
      case'line':X.globalCompositeOperation='lighter';X.globalAlpha=q;X.strokeStyle=f.col;X.lineWidth=f.w*q;X.beginPath();X.moveTo(f.x,f.y);X.lineTo(f.x2,f.y2);X.stroke();break;
      case'word':{X.globalAlpha=Math.min(1,q*3);X.font=`${f.size}px "VT323",monospace`;X.textAlign='center';const y=f.y-ease(p)*34,s=p<.14?1.9-p*6.4:1;X.translate(f.x,y);X.scale(s,s);X.fillStyle='#ff3fb4';X.fillText(f.s,2,1);X.fillStyle='#35e8ff';X.fillText(f.s,-2,-1);X.fillStyle=f.col;X.fillText(f.s,0,0);break}
    }
    X.restore();
  }
}

const IN={held:{},queue:[],dirs:[],stickX:0,stickY:0};
const isDown=k=>!!IN.held[k];
function press(a){
  if(!IN.held[a]){IN.held[a]=true;

    if(a==='up')IN.upTap=G.time;
    if(a==='left'||a==='right'||a==='down'||a==='up')pushDir(a);else IN.queue.push({a,t:G.time})}
}
function pushDir(d){guideDir(d);IN.dirs.push({d,t:G.time,f:P.face});if(IN.dirs.length>12)IN.dirs.shift()}
function release(a){IN.held[a]=false}
addEventListener('keydown',e=>{if(MIX.on){if(isPauseKey(e)){e.preventDefault();e.stopImmediatePropagation();closeMixer()}return}if(CTL.on){if(isPauseKey(e))closeControls();return}if(isPauseKey(e)){togglePause();return}const a=bindOf(e);if(a){e.preventDefault();auInit();if(!e.repeat)press(a)}});
addEventListener('keyup',e=>{const a=bindOf(e);if(a&&a!=='pause')release(a)});
cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',()=>{IN.held={}});
function setupTouch(){
  const ui=document.getElementById('touch');
  cv.addEventListener('auxclick',e=>e.preventDefault());
  ui.addEventListener('contextmenu',e=>e.preventDefault());
  for(const b of ui.querySelectorAll('[data-a]')){
    const a=b.dataset.a;
    const up=e=>{release(a);b.classList.remove('on')};
    b.addEventListener('pointerdown',e=>{e.preventDefault();auInit();G.touchRecent=performance.now();try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('on');press(a)});
    b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
  }

  const pad=document.getElementById('dpad'),fingers=new Map(),on={};
  const dirAt=e=>{const r=pad.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
    if(Math.hypot(dx,dy)<r.width*.078)return null;return Math.abs(dx)>=Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down')};
  const sync=()=>{const want=new Set(fingers.values());
    for(const d of['left','right','up','down']){const w=want.has(d);if(w===!!on[d])continue;on[d]=w;w?press(d):release(d);pad.querySelector('[data-d='+d+']').classList.toggle('on',w)}};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();auInit();G.touchRecent=performance.now();try{pad.setPointerCapture(e.pointerId)}catch(_){}fingers.set(e.pointerId,dirAt(e));sync()});
  pad.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;const d=dirAt(e);if(d){fingers.set(e.pointerId,d);sync()}});
  const end=e=>{if(fingers.delete(e.pointerId))sync()};
  pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end);pad.addEventListener('lostpointercapture',end);

  const stick=document.getElementById('stick'),nub=document.getElementById('nub');let thumb=null;
  const steer=e=>{
    const r=stick.getBoundingClientRect(),R_=r.width/2,dx=e.clientX-r.x-R_,dy=e.clientY-r.y-r.height/2,d=Math.hypot(dx,dy),reach=Math.min(d,R_*.62);
    nub.style.translate=d?(dx/d*reach)+'px '+(dy/d*reach)+'px':'0 0';
    let dir=null;
    if(d>R_*.24){const was=fingers.get(e.pointerId);

      const kx=Math.abs(dx)*(was==='left'||was==='right'?1.25:1),ky=Math.abs(dy)*(was==='up'||was==='down'?1.25:1);
      dir=kx>=ky?(dx<0?'left':'right'):(dy<0?'up':'down')}
    fingers.set(e.pointerId,dir);sync();
  };
  const sync2=()=>{stick.classList.toggle('on',thumb!==null)};
  stick.addEventListener('pointerdown',e=>{e.preventDefault();auInit();G.touchRecent=performance.now();if(thumb!==null)return;thumb=e.pointerId;try{stick.setPointerCapture(e.pointerId)}catch(_){}sync2();steer(e)});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===thumb)steer(e)});
  const let_go=e=>{if(e.pointerId!==thumb)return;thumb=null;nub.style.translate='0 0';sync2();end(e)};
  stick.addEventListener('pointerup',let_go);stick.addEventListener('pointercancel',let_go);stick.addEventListener('lostpointercapture',let_go);

  IN.resetPad=()=>{fingers.clear();thumb=null;nub.style.translate='0 0';sync2();sync()};
}

const BIND_DEF={
  left:['KeyA','ArrowLeft','Pad14','PadLeft'],
  right:['KeyD','ArrowRight','Pad15','PadRight'],
  up:['KeyW','ArrowUp','Pad12','PadUp'],
  down:['KeyS','ArrowDown','Pad13','PadDown'],
  jump:['Space','Pad0'],
  light:['KeyJ','KeyZ','Mouse0','Pad2'],
  heavy:['KeyK','KeyX','Mouse2','Pad3'],
  special:['KeyI','KeyC','Mouse1','Pad5'],
  dash:['KeyL','ShiftLeft','ShiftRight','Pad1'],
  pause:['KeyP','Pad9']
};
const BIND_NAMES={left:'LEFT',right:'RIGHT',up:'UP (^)',down:'DOWN',jump:'JUMP',light:'LIGHT',heavy:'HEAVY',special:'S',dash:'DASH',pause:'PAUSE'};
const BIND_MAX=6;
const BIND={};
let BMAP={};
let BCAP=null;
function bindDefaults(){for(const a in BIND_DEF)BIND[a]=BIND_DEF[a].slice()}
function bindRebuild(){BMAP={};for(const a in BIND)for(const c of BIND[a])BMAP[c]=a}
function bindLoad(){
  bindDefaults();
  try{
    const s=JSON.parse(localStorage.getItem('lh-binds')||'null');
    if(s&&typeof s==='object')for(const a in BIND_DEF)if(Array.isArray(s[a])){
      const l=s[a].filter(c=>typeof c==='string'&&c.length<24).slice(0,BIND_MAX);BIND[a]=[...new Set(l)];
    }
  }catch(_){}
  bindRebuild();
}
function bindSave(){try{localStorage.setItem('lh-binds',JSON.stringify(BIND))}catch(_){}}
const kcode=e=>e.code&&e.code!=='Unidentified'?e.code:'Key#'+(e.keyCode||e.which||0);
const bindOf=e=>BMAP[kcode(e)];
const isPauseKey=e=>e.code==='Escape'||bindOf(e)==='pause';
const PAD_NAMES=['A','B','X','Y','LB','RB','LT','RT','BACK','START','L3','R3','D-UP','D-DOWN','D-LEFT','D-RIGHT','HOME'];
function bindLabel(c){
  if(/^Key[A-Z]$/.test(c))return c.slice(3);
  if(/^Digit\d$/.test(c))return c.slice(5);
  if(/^Numpad/.test(c))return 'NUM '+c.slice(6).replace('Decimal','.').replace('Add','+').replace('Subtract','-').replace('Multiply','*').replace('Divide','/').toUpperCase();
  const m=c.match(/^Mouse(\d+)$/);
  if(m){const n=+m[1];return n===0?'LEFT CLICK':n===1?'MIDDLE CLICK':n===2?'RIGHT CLICK':n===3?'MOUSE 4 (BACK)':n===4?'MOUSE 5 (FWD)':'MOUSE '+(n+1)}
  const p=c.match(/^Pad(\d+)$/);if(p)return 'PAD '+(PAD_NAMES[+p[1]]||'BTN '+p[1]);
  const sp={PadLeft:'STICK LEFT',PadRight:'STICK RIGHT',PadUp:'STICK UP',PadDown:'STICK DOWN',WheelUp:'WHEEL UP',WheelDown:'WHEEL DOWN',
    ArrowLeft:'LEFT ARROW',ArrowRight:'RIGHT ARROW',ArrowUp:'UP ARROW',ArrowDown:'DOWN ARROW',Space:'SPACE',ShiftLeft:'L-SHIFT',ShiftRight:'R-SHIFT',
    ControlLeft:'L-CTRL',ControlRight:'R-CTRL',AltLeft:'L-ALT',AltRight:'R-ALT',Tab:'TAB',Enter:'ENTER',Backspace:'BACKSPACE',CapsLock:'CAPS',
    Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',
    Insert:'INSERT',Home:'HOME',End:'END',PageUp:'PAGE UP',PageDown:'PAGE DOWN',MetaLeft:'L-WIN',MetaRight:'R-WIN',ContextMenu:'MENU'};
  if(sp[c])return sp[c];
  if(/^F\d{1,2}$/.test(c))return c;
  const k=c.match(/^Key#(\d+)$/);if(k)return 'KEY #'+k[1];
  return c.toUpperCase();
}
function bindDown(code){
  const a=BMAP[code];if(!a)return;
  if(a==='pause'){if(MIX.on)closeMixer();else if(CTL.on)closeControls();else togglePause();return}
  if(MIX.on||CTL.on)return;
  press(a);
}
function bindUp(code){const a=BMAP[code];if(a&&a!=='pause')release(a)}
function bindSet(a,i,code){
  let stolen='';
  for(const o in BIND){if(o===a)continue;const k=BIND[o].indexOf(code);if(k>=0){BIND[o].splice(k,1);stolen=BIND_NAMES[o]}}
  const l=BIND[a],dup=l.indexOf(code);
  if(i>=0&&i<l.length){if(dup>=0&&dup!==i){l.splice(dup,1);if(dup<i)i--}l[i]=code}
  else if(dup<0&&l.length<BIND_MAX)l.push(code);
  IN.held={};bindRebuild();bindSave();
  bindMsg(stolen?bindLabel(code)+' MOVED HERE FROM '+stolen:bindLabel(code)+' → '+BIND_NAMES[a]);
}
function bindClear(a,i){if(i>=0&&i<BIND[a].length){BIND[a].splice(i,1);IN.held={};bindRebuild();bindSave();bindMsg('CLEARED')}}
function bindMsg(t){const m=document.getElementById('kbmsg');if(m)m.textContent=t}
function bindEndCap(){BCAP=null;bindRender()}
function bindCapKey(e){
  if(!BCAP)return false;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat||['Meta'].includes(e.key))return true;
  if(e.code==='Escape'){bindEndCap();bindMsg('CANCELLED');return true}
  if(e.code==='Delete'){bindClear(BCAP.a,BCAP.i);bindEndCap();return true}
  bindSet(BCAP.a,BCAP.i,kcode(e));bindEndCap();sfx('ui');return true;
}
function bindRender(){
  const box=document.getElementById('kbbox');if(!box)return;
  box.textContent='';
  for(const a in BIND_NAMES){
    const row=document.createElement('div');row.className='kbrow';row.dataset.k=a;
    const nm=document.createElement('span');nm.textContent=BIND_NAMES[a];row.appendChild(nm);
    const chip=(txt,i)=>{
      const b=document.createElement('button');b.type='button';b.className='kbchip';b.textContent=txt;
      const on=BCAP&&BCAP.a===a&&BCAP.i===i;
      if(on){b.classList.add('wait');b.textContent='PRESS ANYTHING…'}
      b.addEventListener('click',()=>{sfx('ui');if(on){bindEndCap();bindMsg('CANCELLED');return}BCAP={a,i};bindMsg('PRESS A KEY, MOUSE BUTTON, WHEEL OR PAD BUTTON · ESC CANCELS · DEL CLEARS');bindRender()});
      row.appendChild(b);
    };
    BIND[a].forEach((c,i)=>chip(bindLabel(c),i));
    if(BIND[a].length<BIND_MAX)chip('+',-1);
    box.appendChild(row);
  }
}
let BPAD={};
function bindPoll(){
  requestAnimationFrame(bindPoll);
  let gp=null;try{for(const g of navigator.getGamepads?navigator.getGamepads():[])if(g&&g.connected){gp=g;break}}catch(_){}
  const now={};
  if(gp){
    gp.buttons.forEach((b,i)=>{if(b.pressed||b.value>.55)now['Pad'+i]=1});
    const x=gp.axes[0]||0,y=gp.axes[1]||0;
    if(x<-.5)now.PadLeft=1;if(x>.5)now.PadRight=1;if(y<-.5)now.PadUp=1;if(y>.5)now.PadDown=1;
  }
  if(BCAP){
    for(const c in now)if(!BPAD[c]){bindSet(BCAP.a,BCAP.i,c);bindEndCap();sfx('ui');break}
  }else{
    for(const c in now)if(!BPAD[c])bindDown(c);
    for(const c in BPAD)if(!now[c])bindUp(c);
  }
  BPAD=now;
  const mix=document.getElementById('mixer');
  if(mix&&!mix.hidden)for(const r of document.querySelectorAll('.kbrow'))r.classList.toggle('on',!!IN.held[r.dataset.k]);
}
function setupBinds(){
  bindLoad();
  window.addEventListener('mousedown',e=>{
    const c='Mouse'+e.button;
    if(BCAP){
      if(e.target.closest&&e.target.closest('.kbchip'))return;
      e.preventDefault();e.stopImmediatePropagation();bindSet(BCAP.a,BCAP.i,c);bindEndCap();sfx('ui');return;
    }
    const a=BMAP[c];if(!a)return;
    if(G.touchRecent>performance.now()-800)return;
    if(e.button>=3){e.preventDefault();auInit();bindDown(c);return}
    if(e.target!==cv)return;
    auInit();if(e.button===1||e.button===2)e.preventDefault();bindDown(c);
  },true);
  window.addEventListener('mouseup',e=>{
    const c='Mouse'+e.button;
    if(BMAP[c]){if(e.button>=3||e.button===1)e.preventDefault();bindUp(c)}
  },true);
  window.addEventListener('auxclick',e=>{if(e.button>=3||BMAP['Mouse'+e.button])e.preventDefault()},true);
  window.addEventListener('wheel',e=>{
    const c=e.deltaY<0?'WheelUp':e.deltaY>0?'WheelDown':'';
    if(BCAP&&c){e.preventDefault();bindSet(BCAP.a,BCAP.i,c);bindEndCap();sfx('ui');return}
    if(!c||!BMAP[c]||e.target!==cv)return;
    e.preventDefault();bindDown(c);setTimeout(()=>bindUp(c),90);
  },{passive:false,capture:true});
  window.addEventListener('keydown',bindCapKey,true);
  const reset=document.getElementById('kbreset');
  if(reset)reset.onclick=()=>{bindDefaults();bindRebuild();bindSave();IN.held={};BCAP=null;bindMsg('BACK TO NORMAL');bindRender();sfx('back')};
  bindRender();bindPoll();
}
setupBinds();

const PZ=.17;
const H_=(t,x,y,w,h,dmg,kx,ky,o={})=>Object.assign({t,x,y,w,h,dmg,kx,ky,stun:.38,stop:.045,snd:'hit'},o);
const multi=(from,gap,n,x,y,w,h,dmg,kx,ky,o)=>Array.from({length:n},(_,i)=>H_(from+i*gap,x,y,w,h,dmg,kx,ky,o));
const MOVES={
 l1:{name:'Poke',dur:.30,cancel:.16,lunge:90,anim:'jab',hits:[H_(.07,52,-55,90,80,5,90,0)],next:{light:'l2',heavy:'h1'}},
 l2:{name:'Backhand',dur:.32,cancel:.17,lunge:90,anim:'slashB',hits:[H_(.08,54,-55,100,90,5,90,0)],next:{light:'l3',heavy:'h1'},pause:{light:'p1'}},
 l3:{name:'Stiletto Jab',dur:.34,cancel:.19,lunge:140,anim:'kick',hits:[H_(.09,62,-45,110,70,7,130,0,{snd:'heel'})],next:{light:'l4',heavy:'h2'},pause:{light:'q1'}},
 l4:{name:'Clap',dur:.36,cancel:.22,lunge:80,anim:'clap',hits:[H_(.12,56,-55,110,100,8,60,0,{stun:.45,stop:.07})],next:{light:'l5',heavy:'drill'}},
 l5:{name:'Pirouette',dur:.52,cancel:.38,lunge:190,anim:'spin',hits:[H_(.10,20,-50,170,100,4,60,0,{snd:'heel'}),H_(.19,20,-50,170,100,4,60,0,{snd:'heel'}),H_(.29,30,-50,180,100,10,430,-330,{big:1,stop:.09,snd:'heavy',launch:1})],next:{}},
 p1:{name:'Static Flurry',dur:.66,cancel:.54,lunge:60,anim:'flurry',hits:multi(.05,.075,7,60,-55,115,100,3,35,0,{stop:.025,stun:.4}),next:{light:'p2'}},
 p2:{name:'Screen Bash',dur:.52,cancel:.38,lunge:330,anim:'headbutt',hits:[H_(.15,55,-65,120,100,15,520,-260,{big:1,stop:.11,snd:'heavy',launch:1})],next:{}},
 q1:{name:'Heel Sewing Machine',dur:.62,cancel:.5,lunge:130,anim:'rapidKick',hits:multi(.05,.08,6,66,-45,125,90,3,60,0,{stop:.025,snd:'heel'}),next:{light:'q2'}},
 q2:{name:'Runway Exit',dur:.5,cancel:.34,lunge:100,anim:'flip',hits:[H_(.12,48,-80,125,150,13,90,-700,{big:1,stop:.1,launch:1,snd:'heel'})],next:{},follow:1},
 drill:{name:'Cone Drill',dur:.72,cancel:.58,lunge:360,anim:'drill',hits:[...multi(.1,.08,5,56,-60,130,90,4,160,-60,{stop:.025}),H_(.54,60,-60,140,110,10,500,-300,{big:1,stop:.1,snd:'heavy',launch:1})],next:{}},

 h1:{name:'Big Hand',dur:.52,cancel:.34,lunge:120,anim:'chop',hits:[H_(.19,66,-55,125,130,12,190,0,{stun:.5,stop:.085,snd:'heavy'})],next:{heavy:'h2',light:'l1'},pause:{heavy:'s1'}},
 h2:{name:'Heel Sweep',dur:.54,cancel:.36,lunge:150,anim:'sweep',hits:[H_(.2,52,-30,165,80,13,150,-200,{stop:.085,snd:'heel',stun:.55})],next:{heavy:'h3',light:'l1'},pause:{heavy:'s1'}},
 h3:{name:'Cone Slam',dur:.82,cancel:.66,lunge:40,anim:'coneSlam',hits:[H_(.4,82,-50,170,170,24,380,-420,{big:1,stop:.14,snd:'heavy',launch:1,shock:1})],next:{}},
 s1:{name:'Channel Surf',dur:.6,cancel:.46,lunge:0,anim:'surf',hits:[H_(.2,0,-60,290,160,8,40,-120,{stun:.55,snd:'heavy',stop:.06})],next:{heavy:'s2'},glitch:1},
 s2:{name:'No Signal',dur:.74,cancel:.56,lunge:0,anim:'burst',hits:[H_(.28,0,-70,390,220,24,520,-480,{big:1,stop:.15,snd:'heavy',launch:1,radial:1})],next:{},glitch:1},

 bl:{name:'Stiletto Uppercut',dur:.46,cancel:.2,lunge:50,anim:'upper',hits:[H_(.11,48,-85,115,170,10,45,-790,{launch:1,stop:.1,snd:'heel',stun:.9,rise:1})],next:{},follow:1},
 bh:{name:'Wake-Up Call',dur:.62,cancel:.46,lunge:130,anim:'bigUpper',hits:[H_(.1,55,-85,140,180,18,620,-610,{big:1,launch:1,stop:.17,snd:'heavy',chase:1,stun:1.1})],next:{},charge:1},

 fl:{name:'Heel Lunge',dur:.48,cancel:.3,lunge:620,anim:'lungeKick',hits:[H_(.07,62,-48,120,70,6,300,0,{snd:'heel'}),H_(.18,62,-48,120,70,6,320,-100,{snd:'heel'})],next:{light:'l3',heavy:'h1'}},
 fh:{name:'Hand Delivery',dur:.62,cancel:.46,lunge:90,anim:'rocket',hits:[H_(.2,150,-58,250,80,15,540,-180,{big:1,stop:.09,snd:'heavy'})],next:{}},
 dl:{name:'Ankle Biter',dur:.36,cancel:.2,lunge:210,anim:'low',hits:[H_(.09,58,-18,125,45,7,50,-330,{snd:'heel',stun:.6})],next:{light:'l1',heavy:'h1'}},
 dh:{name:'Floor Is Soft',dur:.66,cancel:.5,lunge:0,anim:'pound',hits:[H_(.25,0,-22,320,60,14,60,-600,{big:1,launch:1,stop:.1,snd:'heavy',radial:1,shock:1})],next:{},follow:1},

 a1:{name:'Air Poke',air:1,dur:.27,cancel:.14,anim:'jab',hits:[H_(.06,52,-55,100,110,5,70,-250)],next:{light:'a2',heavy:'ah1'}},
 a2:{name:'Air Backhand',air:1,dur:.28,cancel:.15,anim:'slashB',hits:[H_(.07,52,-55,105,115,5,70,-250)],next:{light:'a3',heavy:'ah1'},pause:{light:'ap1'}},
 a3:{name:'Air Heels',air:1,dur:.34,cancel:.2,anim:'rapidKick',hits:[H_(.07,55,-45,120,110,4,60,-250,{snd:'heel'}),H_(.16,55,-45,120,110,4,60,-260,{snd:'heel'})],next:{light:'a4',heavy:'ah1'}},
 a4:{name:'Cartwheel',air:1,dur:.46,cancel:.34,anim:'flip',hits:[H_(.14,42,-60,150,150,12,300,-380,{big:1,stop:.09,snd:'heel',launch:1})],next:{heavy:'ah2'}},
 ap1:{name:'Satellite',air:1,dur:.62,cancel:.5,anim:'spin',hits:multi(.05,.09,6,0,-55,200,140,3,20,-240,{stop:.025,snd:'heel',radial:1}),next:{light:'ap2',heavy:'ah2'}},
 ap2:{name:'Dial Tone',air:1,dur:.48,cancel:.36,anim:'clap',hits:[H_(.16,45,-60,170,160,16,440,-300,{big:1,stop:.12,snd:'heavy',launch:1,chase:1})],next:{}},
 ah1:{name:'Swat',air:1,dur:.42,cancel:.26,anim:'chop',hits:[H_(.13,55,-55,130,140,10,130,-340,{stop:.08,snd:'heavy'})],next:{heavy:'ah2',light:'a1'}},
 ah2:{name:'Hang Up',air:1,dur:.5,cancel:.38,anim:'slam',hits:[H_(.19,48,-35,145,150,16,160,980,{big:1,stop:.13,snd:'heavy',spike:1,launch:1})],next:{}},
 dive:{name:'Heel Meteor',air:1,dur:3,cancel:3,anim:'dive',dive:[430,940],hits:[],next:{}},
 pogo:{name:'Pogo Heel',air:1,dur:.4,cancel:.24,anim:'pogo',hits:[H_(.08,12,-5,90,70,7,40,-120,{snd:'heel',pogo:1})],next:{light:'a1',heavy:'ah1'}},

 rewind:{name:'REWIND RUSH',dur:.64,cancel:.5,anim:'rush',invuln:.5,special:1,hits:[...multi(.08,.07,6,0,-60,190,130,4,10,-190,{stop:.03,snd:'heel',radial:1}),H_(.52,0,-60,210,140,14,380,-430,{big:1,stop:.14,snd:'heavy',launch:1})],next:{},cost:0},
 hands:{name:'HOUSE CALL',dur:.46,cancel:.34,anim:'summon',special:1,hits:[],next:{},shoot:.16},
 sure:{name:'ARE YOU SURE?',dur:.8,cancel:.62,anim:'summon',special:1,hits:[],next:{},drop:.18,cost:35,invuln:.4},
 moon:{name:'BLUE MOON',dur:1.5,cancel:1.3,anim:'moonpose',special:1,hits:[],next:{},moon:.85,cost:100,invuln:1.5},
};

Object.assign(MOVES,{
 x1:{name:'Twin Heel',dur:.44,cancel:.3,lunge:130,anim:'twin',hits:[H_(.08,60,-60,125,95,5,50,0,{snd:'heel'}),H_(.2,64,-40,130,95,5,50,0,{snd:'heel'})],next:{heavy:'x2',light:'l2'}},
 x2:{name:'Pop Rocks',dur:.58,cancel:.42,lunge:100,anim:'twinBoom',hits:[H_(.1,62,-60,125,100,6,40,0,{snd:'heel'}),H_(.22,80,-55,175,140,17,420,-420,{big:1,stop:.12,snd:'heavy',launch:1,boom:1})],next:{}},

 rise2:{name:'Up You Go',dur:.72,cancel:.36,lunge:90,anim:'riser',follow:1,hits:[H_(.12,58,-35,135,100,7,20,-380,{launch:1,snd:'heel'}),H_(.24,54,-80,135,170,8,15,-480,{launch:1,snd:'heel'}),H_(.38,50,-120,140,230,13,25,-640,{big:1,launch:1,stop:.12,snd:'heavy',stun:1.1})],next:{}},

 k1:{name:'Double Smack',dur:.42,cancel:.27,lunge:90,anim:'dsmack',hits:[H_(.07,56,-62,115,100,5,50,0),H_(.17,60,-50,115,100,5,50,0)],next:{light:'k2'}},
 k2:{name:'Heel Turn',dur:.46,cancel:.31,lunge:110,anim:'heelturn',hits:[H_(.16,48,-52,175,100,10,60,-140,{snd:'heel',stop:.08,stun:.7})],next:{heavy:'k3'}},
 k3:{name:'Helping Hand',dur:.8,cancel:.64,lunge:0,anim:'summon',hits:[],next:{},act:{t:.05,id:'bighand'}},

 ax1:{name:'Spin Cycle Up',air:1,lift:-330,dur:.48,cancel:.3,anim:'spinUp',hits:[H_(.08,35,-45,150,130,5,40,-380,{snd:'heel'}),H_(.2,35,-85,155,160,9,40,-500,{big:1,snd:'heel',launch:1,stop:.08,rise:1})],next:{heavy:'ax2'}},
 ax2:{name:'Spin Cycle Down',air:1,pz:.04,lift:-230,dur:.5,cancel:.3,anim:'spinDown',hits:[H_(.08,40,-75,155,160,5,40,-220,{snd:'heel'}),H_(.2,42,-35,160,160,9,40,-190,{big:1,snd:'heel',stop:.1,stun:.9})],next:{},pause:{light:'ax3'}},
 ax3:{name:'Get Out Of My Dream',air:1,lift:-150,dur:.52,cancel:.4,anim:'whack',hits:[H_(.17,60,-55,170,170,18,780,-240,{big:1,stop:.16,snd:'heavy',launch:1,chase:1})],next:{}},

 sp1:{name:'Sucker Punch',dur:.32,cancel:.17,lunge:260,anim:'sucker',hits:[H_(.07,66,-56,125,90,7,60,0,{stun:.65,stop:.09})],next:{light:'l2',heavy:'h2'},dir:{'<light':'call'}},
 call:{name:'Missed Call',dur:.9,cancel:.7,anim:'phone',hits:[],next:{},act:{t:.22,id:'cat'},invuln:.45},

 shroom:{name:'GROWTH SPURT',dur:.92,cancel:.62,anim:'grow',special:1,follow:1,hits:[],next:{},act:{t:.36,id:'shroom'}},
 bandaid:{name:'KISS IT BETTER',dur:.5,cancel:.36,anim:'summon',special:1,hits:[],next:{},act:{t:.14,id:'bandaid'}},
 pillar:{name:'LOAD BEARING',dur:.7,cancel:.52,anim:'command',special:1,hits:[],next:{},act:{t:.2,id:'pillar'},cost:20},
 bite:{name:'DINNER TIME',dur:.85,cancel:.66,anim:'summon',special:1,hits:[],next:{},act:{t:.1,id:'bite'},cost:30,invuln:.5},
 static:{name:'Static Pop',dur:.52,cancel:.3,anim:'burst',hits:[H_(.2,40,-60,230,180,8,45,-250,{launch:1,stun:.95,snd:'heavy',stop:.07})],next:{heavy:'giant',special:'surge'},cost:12,invuln:.3,glitch:1},
 giant:{name:'BIG TALK',dur:.92,cancel:.72,lunge:90,anim:'giantpunch',hits:[H_(.36,120,-80,240,230,40,820,-430,{big:1,stop:.22,snd:'heavy',launch:1,chase:1,stun:1.2})],next:{}},
 surge:{name:'Rising Static',dur:.56,cancel:.34,lunge:70,lift:-640,anim:'surge',toAir:1,cost:10,invuln:.25,glitch:1,hits:[H_(.06,45,-60,160,170,6,25,-640,{launch:1,snd:'heavy',stun:1}),H_(.17,40,-80,160,190,5,20,-300,{stun:1}),H_(.28,40,-80,160,190,5,20,-260,{stun:1})],next:{light:'whip'}},
 whip:{name:'Wrist Whip',air:1,lift:-190,dur:.46,cancel:.28,anim:'whip',hits:[H_(.15,95,-60,215,140,10,40,-340,{stop:.09,snd:'heel',stun:1})],next:{light:'glass'}},
 glass:{name:"TIME'S UP",air:1,lift:-210,dur:.7,cancel:.54,anim:'hourglass',hits:[H_(.26,75,-60,200,210,28,420,950,{big:1,stop:.2,snd:'heavy',spike:1,launch:1,sand:1})],next:{}},
});
MOVES.l1.next.heavy='x1';MOVES.l2.next.heavy='k1';MOVES.a1.next.heavy='ax1';MOVES.h1.next.light='sp1';
MOVES.dl.dir={'>heavy':'rise2'};

Object.assign(MOVES,{
 sw1:{name:'Sudden Whack',dur:.34,cancel:.18,lunge:210,anim:'swhack',hits:[H_(.07,72,-58,140,110,7,40,0,{stun:.75,stop:.09,snd:'heavy'})],next:{},dir:{'>heavy':'uk'}},
 uk:{name:'Wound-Up Under-Kick',dur:.66,cancel:.42,lunge:130,anim:'underkick',hits:[H_(.26,66,-34,160,120,14,760,-560,{big:1,launch:1,stop:.14,snd:'heel',stun:1.3})],next:{},dir:{'^light':'boom1'}},
 boom1:{name:'Leg Boomerang',dur:.95,cancel:.74,anim:'toss',hits:[],next:{special:'halt'},act:{t:.09,id:'boomleg'},invuln:.3},
 halt:{name:'Hard Stop',dur:.82,cancel:.62,lunge:50,anim:'stopswing',cost:0,invuln:.35,hits:[H_(.24,95,-74,220,200,30,1050,-330,{big:1,stop:.24,launch:1,chase:1,snd:'heavy',stun:1.2})],next:{}},
});
MOVES.h1.dir={'>light':'sw1'};

function dirFollow(m,btn){
  if(!m.dir)return null;
  if(m.dir['^'+btn]&&(isDown('up')||IN.dirs.some(e=>e.d==='up'&&G.time-e.t<.4)))return m.dir['^'+btn];
  let r=relHeld();
  if(r===0){for(let k=IN.dirs.length-1;k>=0;k--){const e=IN.dirs[k];if(G.time-e.t>.35)break;if(e.d==='left'||e.d==='right'){r=(e.d==='right'?1:-1)*P.face;break}}}
  return r?m.dir[(r>0?'>':'<')+btn]||null:null;
}

const P={x:300,y:FLOOR,vx:0,vy:0,face:1,hp:100,meter:0,state:'free',move:null,mt:0,hitDone:null,buf:null,ground:true,jumps:2,airDash:1,
 dashT:0,dashCd:0,inv:0,hurtT:0,walk:0,charge:0,t:0,airUsed:{},last:null,lastEnd:-9,pinged:false,sq:0,
 cone:{a:0,va:0,y:0,vy:0},prevVY:0,blink:2};
function resetPlayer(){Object.assign(P,{skyT:0,x:220,y:FLOOR,vx:0,vy:0,face:1,hp:100,state:'free',move:null,buf:null,ground:true,jumps:2,inv:1,hurtT:0,last:null,dashT:0,charge:0,hop:0,hopBuf:-9,landAt:-9,spd:0,slideUntil:-9,boostOk:false,primed:false,dashT:0});P.cone={a:0,va:0,y:0,vy:0}}

function nearestEnemy(range=260,vr=240,ok){
  let best=null,bd=range;for(const e of G.enemies){if(e.dead||e.spawnT>0||!inReach(e)||ok&&!ok(e))continue;const d=Math.abs(e.x-P.x);if(d<bd&&Math.abs((e.y-e.h/2)-(P.y-55))<vr){bd=d;best=e}}return best;
}
const inReach=e=>!e.mz||P.y>e.mz.y-280&&P.y<e.mz.y+40&&!G.area.solids.some(s=>s.h>s.w&&s.x+s.w>Math.min(P.x,e.x)&&s.x<Math.max(P.x,e.x)&&s.y<e.mz.y-30&&s.y+s.h>e.mz.y-60);

function motion(seq,gap=.45){
  const useD=seq.includes('D'),useU=seq.includes('U');
  const list=IN.dirs.filter(e=>(e.d!=='down'||useD)&&(e.d!=='up'||useU));
  if(list.length<seq.length)return false;
  const part=list.slice(-seq.length),f=part[0].f;
  let prev=G.time;
  for(let i=seq.length-1;i>=0;i--){
    const e=part[i];if(prev-e.t>gap)return false;prev=e.t;
    const r=e.d==='down'?'D':e.d==='up'?'U':((e.d==='right')===(f>0)?'F':'B');
    if(r!==seq[i])return false;
  }
  motion.face=f;return true;
}
const relHeld=()=>{const dx=(isDown('right')?1:0)-(isDown('left')?1:0);return dx===0?0:dx*P.face};
function chooseOpener(btn){
  const L=btn==='light';
  let sp=null;

  if(!L&&motion(['F','B','F','B']))sp='bandaid';
  else if(L&&motion(['F','D','B']))sp='baldog';
  else if(!L&&motion(['D','D','B']))sp='plantcone';
  else if(L&&motion(['D','D','F']))sp='conebomb';
  else if(!L&&motion(['U','D'],.26))sp='cyclone';
  else if(L&&motion(['D','F','B']))sp='bite';

  else if(L&&motion(['F','D'])&&!(!P.ground&&isDown('down')&&G.time-(P.runT??-9)<.3))sp='shroom';
  else if(!L&&motion(['U','F'],.28))sp='pillar';
  else if(L&&motion(['B','F']))sp='rewind';
  else if(L&&motion(['D','F']))sp='hands';
  else if(!L&&motion(['D','D']))sp='moon';
  else if(!L&&motion(['B','F']))sp='sure';
  if(sp){
    const c=MOVES[sp].cost||0;
    if(sp==='bandaid'&&G.bandCd>0){word(P.x,P.y-150,'STILL STICKY '+Math.ceil(G.bandCd)+'s','#ff8a8a',20);sfx('error')}
    else if(P.meter>=c){P.face=motion.face;IN.dirs.length=0;return sp}
    else{word(P.x,P.y-150,'NEED MORE SIGNAL','#ff8a8a',20);sfx('error')}
  }
  if(adReady()){P.adUntil=0;return L?'adl':'adh'}
  if(upHeld())return L?'ul':'uh';
  if(!P.ground){if(isDown('down'))return L?'pogo':'dive';return L?'a1':'ah1'}
  if(isDown('down'))return L?'dl':'dh';
  const r=relHeld();
  if(r<0)return L?'bl':'bh';
  if(r>0&&Math.abs(P.vx)>40&&G.time-lastDirTime()<.22)return L?'fl':'fh';
  return L?'l1':'h1';
}

chooseOpener.peek=btn=>btn==='light'?motion(['F','D','B'])||motion(['D','D','F'])||motion(['D','F','B'])||motion(['F','D'])||motion(['B','F'])||motion(['D','F']):motion(['D','D','B'])||motion(['U','D'],.26)||motion(['F','B','F','B'])||motion(['U','F'],.28)||motion(['D','D'])||motion(['B','F']);
function lastDirTime(){for(let k=IN.dirs.length-1;k>=0;k--)if(IN.dirs[k].d==='left'||IN.dirs[k].d==='right')return IN.dirs[k].t;return -9}
function startMove(id){
  if(CONE_IN_HAND.includes(id)&&coneAway())recallCone();
  P.adUntil=0;
  const m=MOVES[id];
  if(m.air&&P.ground)id=id.startsWith('ah')?'h1':'l1';
  const M=MOVES[id];
  guideMove(id);

  P.pogoRun=null;
  if(id==='pogo'){
    if(P.dashT>0)dashCarry();
    const v=G.time-(P.runT??-9)<.3?P.runV:0,dx=(isDown('right')?1:0)-(isDown('left')?1:0);
    if(v&&!(dx&&dx!==Math.sign(v)))P.pogoRun={dir:Math.sign(v),v:P.hop?P.spd:Math.min(Math.abs(v),hopSpeed(1))};
  }
  if(id==='dive')P.diveY=P.y;
  const hopWas=P.hop;
  P.moveAt=(P.moveAt||0)+1;P.state=M.charge?'charge':'attack';P.move=id;P.mt=0;P.hitDone=new Set();P.buf=null;P.pinged=false;P.charge=0;P.fired=false;P.summonHit=false;P.dashT=0;
  if(M.cost)P.meter-=M.cost;
  if(M.invuln)P.inv=Math.max(P.inv,M.invuln);
  if(M.special){word(P.x,P.y-165,M.name,'#ffe56b',34);sfx('chase');flash=.25;flashCol='#7a5cff';slowmo=.18}
  if(M.air||M.hang&&!P.ground){const n=P.airUsed[id]||0;P.airUsed[id]=n+1;P.vy=n<2?Math.min(P.vy*.15,-60):Math.max(P.vy*.5,40);P.vx=P.pogoRun?P.pogoRun.dir*P.pogoRun.v:P.vx*.35}
  if(M.lunge){const e=nearestEnemy(230,150);let l=M.lunge;if(P.hop>=3&&!M.air&&P.ground){l=Math.max(l,P.spd*1.5);word(P.x,P.y-170,'SLIDE IN','#9ff6ff',22);dust(P.x,P.y,9)}if(e&&!M.air){const d=(e.x-P.x)*P.face-e.w*.5-35;if(d<l/6)l=Math.max(0,d*6)}P.vx=P.face*l}
  if(M.lift&&(P.airUsed[id]||0)<=2)P.vy=M.lift;
  if(M.hopUp&&P.ground){P.vy=M.hopUp;P.ground=false;P.y-=2;P.jumps=1}
  if(hopWas&&!P.pogoRun)hopReset();
  if(M.glitch)glitch=.35;
  if(id==='cboom')sfx('grow');
  if(!M.charge)sfx(M.hits[0]&&(M.hits[0].big)?'bigswish':'swish',R(.85,1.2));
}
function swingFx(m){
  const f=P.face,x=P.x+f*18,y=P.y-60;
  const S=(a0,a1,r,col,sy,ox=0,oy=0)=>fx({k:'slash',x:x+f*ox,y:y+oy,a0,a1,r,col,sy,face:f,life:.22});
  switch(m.anim){
    case'jab':S(-1.3,.7,72,'#cfffff',.5,10);break;
    case'upsmack':S(1.2,-1.5,92,'#cfffff',1,24);break;case'upheavy':S(1.5,-1.6,118,'#ffd0ee',1,26);break;
    case'adsweep':S(2.5,-.2,108,'#ff9ee6',.3,16,40);break;case'adflip':S(-2.2,1,125,'#ffe56b',.95,24);break;case'slashB':S(1.3,-.9,80,'#e8d4ff',.6,8);break;
    case'kick':case'lungeKick':S(1.1,-.5,88,'#fff2a8',.4,18,18);break;case'clap':S(-1.6,.4,82,'#fff',.8,10);S(1.6,-.4,82,'#fff',.8,10);break;
    case'spin':S(-3,3,105,'#cfffff',.34);break;case'chop':S(-2,1.1,112,'#ffd27a',.9);break;case'sweep':S(-.4,2.9,125,'#ffd27a',.32,0,42);break;
    case'upper':S(1.7,-1.9,108,'#9ff6ff',1.1);break;case'bigUpper':S(2,-2.1,142,'#ffe56b',1.2);break;case'flip':S(2.4,-2.4,115,'#ff9ee6',1);break;
    case'twin':case'twinBoom':S(1.1,-.6,92,'#fff2a8',.45,14,P.hitDone.size%2?-4:20);break;
    case'dsmack':S(P.hitDone.size%2?-1.4:1.4,P.hitDone.size%2?.8:-.8,84,'#fff',.7,8);break;
    case'heelturn':S(-3,2.6,115,'#ff9ee6',.34);break;case'sucker':S(-1,.5,90,'#fff',.35,20);break;
    case'riser':S(1.9,-1.9,105+P.hitDone.size*16,'#9ff6ff',1.15,0,-P.hitDone.size*14);break;
    case'spinUp':S(2.6,-2.4,118,'#9ff6ff',1);break;case'spinDown':S(-2.6,2.4,118,'#ff9ee6',1);break;case'whack':S(-2.3,1,145,'#ffe56b',.8);break;
    case'giantpunch':S(-.9,.8,175,'#ffe56b',.75,40);break;case'surge':S(2.8,-2.6,95+P.hitDone.size*14,'#7ae8ff',1,0,-P.hitDone.size*16);break;
    case'whip':S(-1.9,.9,150,'#e8d4ff',.55,40);break;case'hourglass':S(-2.5,1.8,150,'#ffd27a',1);break;
    case'slam':S(-2.4,1.7,118,'#ffb27a',1);break;
    case'lampup':S(1.3,-1.9,175,'#ffe56b',1,30);break;case'lampslam':S(-2.6,.9,200,'#ffe56b',.95,40);break;case'backkick':S(1.3,-1.7,125,'#9ff6ff',1,14);break;
    case'swhack':S(-1.3,.8,112,'#fff',.55,30);break;case'conejab':S(-.5,.3,86,'#ffb27a',.28,48,-10);break;case'coneraise':S(1.3,-1.9,130,'#ffb27a',1.15,20,-14);break;case'underkick':S(2.3,-.7,128,'#9ff6ff',.7,20,30);break;case'stopswing':S(-2.7,1.1,185,'#ff5a5a',.85,35);break;case'low':S(-.5,1.9,92,'#cfffff',.28,12,44);break;
  }
}
function playerHits(){
  const m=MOVES[P.move];if(!m)return;
  m.hits.forEach((h,i)=>{
    if(P.hitDone.has(i)||P.mt<h.t)return;

    if(h.pogo&&P.pogoRun&&P.mt<.24){const bx=P.x+P.face*h.x,by=P.y+h.y;
      if(!G.enemies.some(e=>!e.dead&&e.spawnT<=0&&Math.abs(e.x-bx)<h.w/2+e.w/2&&Math.abs((e.y-e.h/2)-by)<h.h/2+e.h/2))return}
    P.hitDone.add(i);
    swingFx(m);if(i>0)sfx('swish',1.4);
    const cx=P.x+P.face*h.x,cy=P.y+h.y;
    if(h.boom)boom(cx,cy);
    if(h.sand){sfx('sand');slowmo=Math.max(slowmo,.3);for(let j=0;j<40;j++)fx({k:'shard',x:cx+R(-40,40),y:cy+R(-60,30),vx:R(-260,260),vy:R(-380,120),r:R(2,5),rot:R(0,TAU),vr:R(-9,9),col:j%3?'#f0d38a':'#fff3c4',life:R(.4,.9)});word(cx,cy-80,"TIME'S UP",'#ffe56b',40)}
    if(P.move==='giant'){boom(cx+P.face*20,cy);fx({k:'ring',x:cx,y:cy,r:230,col:'#fff',life:.45});shake=24;flash=.4;flashCol='#fff'}
    if(P.move==='whip')sfx('whip');
    if(P.move==='cboom'){const bx=cx+P.face*20;word(bx,cy-120,'BWOMP!','#ff9a3c',56);for(const [r,col] of[[250,'#ff9a3c'],[180,'#fff'],[110,'#ffe56b']])fx({k:'ring',x:bx,y:cy,r,col,life:.42});fx({k:'burst',x:bx,y:cy,r:130,rot:R(0,TAU),life:.3,col:'#ff9a3c'});for(let j=0;j<26;j++){const a=R(-1,1),v=R(200,720);fx({k:'shard',x:bx,y:cy,vx:P.face*Math.cos(a)*v,vy:Math.sin(a)*v-100,r:R(4,11),rot:R(0,TAU),vr:R(-14,14),col:['#ff7a1c','#fff','#ffb27a'][j%3],life:R(.3,.65)})}shake=26;flash=.42;flashCol='#ffb27a';sfx('boom');sfx('porcelain')}
    if(P.move==='halt'){word(cx+P.face*20,cy-95,'STOP.','#ff4d4d',58);fx({k:'ring',x:cx,y:cy,r:200,col:'#ff4d4d',life:.45});shake=24;flash=.35;flashCol='#ff3030';sfx('porcelain')}
    if(h.shock){const gx=cx;fx({k:'ring',x:gx,y:FLOOR,r:h.w*.9,flat:1,life:.45,col:'#ffe56b'});dust(gx,FLOOR,16);shake=Math.max(shake,13);sfx('heavy')}
    if(m.anim==='surf'||m.anim==='burst'||m.anim==='adburst'){fx({k:'ring',x:cx,y:cy,r:h.w*.6,life:.4,col:'#7ae8ff'});for(let j=0;j<16;j++){const yy=cy+R(-90,70);fx({k:'line',x:cx-R(40,h.w/2),y:yy,x2:cx+R(40,h.w/2),y2:yy,w:R(2,12),col:PAL[j%5],life:R(.12,.35)})}glitch=.3}
    const mult=P.chargeMult||1;
    let any=coneTouch(cx,cy,h.w,h.h);
    if(wallHit(cx,cy,h.w,h.h))any=true;
    for(const e of G.enemies){
      if(e.dead||e.spawnT>0)continue;
      if(Math.abs(e.x-cx)<h.w/2+e.w/2&&Math.abs((e.y-e.h/2)-cy)<h.h/2+e.h/2){
        any=true;
        let dir=h.radial?(e.x>=P.x?1:-1):P.face;
        hitEnemy(e,{dmg:h.dmg*mult,kx:h.kx*dir*(h.chase?mult*.85:1),ky:h.ky,stun:h.stun,stop:h.stop,big:h.big,launch:h.launch,spike:h.spike,chase:h.chase,rise:h.rise,snd:h.snd,bounce:h.bounce,id:P.move});
      }
    }
    for(const s of G.shots){
      if(!s.friend&&Math.abs(s.x-cx)<h.w/2+s.r&&Math.abs(s.y-cy)<h.h/2+s.r){s.friend=1;s.vx=P.face*Math.max(520,Math.abs(s.vx)*1.7);s.vy*=.15;s.g=0;s.dmg=18;s.life=3;sfx('reflect');spark(s.x,s.y);word(s.x,s.y-20,'RETURN TO SENDER','#9ff6ff',20);bonus('RETURN TO SENDER',250,10,.3);hitstop=Math.max(hitstop,.06)}
    }
    if(any&&h.pogo){P.vy=-640;P.jumps=1;P.airDash=1;P.airUsed={};P.state='free';P.move=null;
      if(P.pogoRun)pogoBoost()}
    if(any&&!P.ground&&!h.pogo&&!h.spike)P.vy=Math.min(P.vy,h.ky<-500?h.ky*.8:-130);
  });
}
function pogoBoost(){
  const r=P.pogoRun,v=Math.max(r.v,Math.min(HOP.cap,r.v+HOP.pogo));
  P.hop=Math.max(1,P.hop);P.spd=v;P.vx=r.dir*v;P.boostOk=true;P.primed=false;P.slideUntil=-9;P.pogoRun=null;
  const top=v>=HOP.cap;word(P.x,P.y-150,top?'TOP SPEED!':'POGO +SPEED',top?'#ffe56b':'#8dffb0',top?32:26);
  fx({k:'ring',x:P.x,y:P.y,r:62,flat:1,col:'#8dffb0',life:.3});sfx('charge',clamp((v-300)/900,0,.7));
}

const meteorPower=()=>clamp((P.y-(P.diveY??P.y)-70)/430,0,1);
function endMove(){
  const id=P.move;P.last={id,at:G.time,mt:P.mt};P.move=null;P.state='free';P.chargeMult=1;P.lastEnd=G.time;
}
function doDash(){
  P.dashAt=P.t;guideDash();

  const t=G.enemies.find(e=>!e.dead&&e.chaseT>0&&inReach(e));
  if(t){
    hopReset();afterimage();const ox=P.x,oy=P.y-55;
    const dir=t.vx>=0?1:-1;P.face=dir;P.x=clamp(t.x-dir*66,40,G.area.w-40);P.y=Math.min(FLOOR-6,t.y-t.h/2+58);
    P.ground=false;P.vx=0;P.vy=-150;P.jumps=1;P.airDash=1;P.airUsed={};P.state='free';P.move=null;P.last=null;P.inv=.45;P.chargeMult=1;
    t.chaseT=0;t.vx=dir*40;t.vy=-300;t.stun=1.15;t.juggle=Math.max(0,t.juggle-4);t.wall=0;
    for(let j=0;j<9;j++)fx({k:'line',x:ox,y:oy+R(-40,40),x2:P.x,y2:P.y-55+R(-30,30),w:R(2,9),col:PAL[j%5],life:.25});
    stars(P.x,P.y-60,14);word(P.x,P.y-150,'CHASE!','#9ff6ff',38);sfx('chase');slowmo=.35;flash=.22;flashCol='#9ff6ff';bonus('CHASE',500,11,.8);trialEvent('chase');return;
  }
  if(P.dashCd>0||(!P.ground&&P.airDash<=0))return;
  const dx=(isDown('right')?1:0)-(isDown('left')?1:0);const d=dx||P.face;
  if(!P.ground)P.airDash--;

  if(P.hop&&Math.sign(P.vx)&&d!==Math.sign(P.vx))hopReset();
  P.state='free';P.move=null;P.chargeMult=1;P.adUntil=P.ground?P.t+AD_WINDOW:0;P.dashT=.19;P.dashDir=d;P.dashCd=.3;P.inv=Math.max(P.inv,.22);P.vy=0;sfx('dash');dust(P.x,P.y,5);afterimage();
}

const HOP={after:.13,before:.11,max:5,min:150,

  dash:560,boost:90,cap:920,slide:.16,

  pogo:45};
const hopSpeed=n=>290+n*66;
function hopReset(){P.pogoRun=null;P.runT=-9;P.hop=0;P.hopBuf=-9;P.landAt=-9;P.spd=0;P.slideUntil=-9;P.boostOk=false;P.primed=false}

function dashCarry(){
  const had=P.hop?P.spd:0,d=P.dashDir;
  const v=Math.min(HOP.cap,Math.max(HOP.dash,had+(had&&P.boostOk?HOP.boost:0)));
  if(!had){P.hop=1;P.primed=true}
  P.boostOk=false;P.spd=v;P.vx=d*v;P.dashT=0;if(P.ground)P.slideUntil=G.time+HOP.slide;
}
function landsSoon(){
  if(P.vy<=0)return false;const reach=P.y+P.vy*HOP.before+GRAV*HOP.before*HOP.before/2;
  return reach>=FLOOR||!!G.area.solids&&G.area.solids.some(s=>P.x>s.x&&P.x<s.x+s.w&&P.y<=s.y+1&&reach>=s.y)||!isDown('down')&&G.area.plats.some(p=>Math.abs(P.x-p.x)<p.w/2&&P.y<=p.y+1&&reach>=p.y);
}
function hopJump(){
  const dx=(isDown('right')?1:0)-(isDown('left')?1:0),dir=dx||Math.sign(P.vx)||P.face;
  const had=P.hop?P.spd:0,first=P.primed&&P.hop>0;
  if(!first)P.hop=Math.min(HOP.max,P.hop+1);const n=P.hop;
  P.spd=first?had:Math.max(hopSpeed(n),had);
  P.primed=false;P.boostOk=true;P.slideUntil=-9;
  P.vx=dir*P.spd;P.vy=first?-720:-640;P.ground=false;P.jumps=1;P.landAt=-9;P.hopBuf=-9;P.cone.vy+=100+n*18;P.cone.va-=dir*P.face*n*.7;
  sfx('jump');sfx('charge',n*.15);dust(P.x-dir*14,P.y,5+n);
  fx({k:'ring',x:P.x,y:P.y,r:34+n*10,flat:1,col:PAL[n%5],life:.28});
  {const top=P.spd>=HOP.cap;word(P.x,P.y-155,top?'TOP SPEED!':first?'DASH HOP':'HOP ×'+n+(n>=HOP.max?'+':''),top?'#ffe56b':'#9ff6ff',20+n*3)}
  if(G.combo>0&&n>=3)bonus('B-HOP',60*n,6,.5);
  P.state='free';P.move=null;P.dashT=0;P.chargeMult=1;P.last=null;
}
function doJump(){
  P.adUntil=0;
  if(P.ground&&(P.dashT>0||P.hop&&G.time<=P.slideUntil)){if(P.dashT>0)dashCarry();hopJump();return true}
  const fast=Math.abs(P.vx)>HOP.min&&P.dashT<=0;
  if(P.ground&&fast&&G.time-P.landAt<=HOP.after){hopJump();return true}

  if(!P.ground&&fast&&P.state==='free'&&landsSoon()){P.hopBuf=G.time;return true}
  if(P.ground){P.vy=-720;P.ground=false;P.jumps=1;sfx('jump');dust(P.x,P.y,5);P.cone.vy+=120}
  else if(P.jumps>0){P.vy=-650;P.jumps--;sfx('djump');fx({k:'ring',x:P.x,y:P.y,r:52,flat:1,col:'#b99cff',life:.35});stars(P.x,P.y,5);P.airUsed={}}
  else return false;

  if(P.dashT>0)dashCarry();
  P.state='free';P.move=null;P.chargeMult=1;P.last=null;return true;
}
function trySpecial(next){

  const id=next==='catslam'&&!liveCat()?'static':next||'static';
  if(P.meter>=(MOVES[id].cost||0))startMove(id);else{word(P.x,P.y-150,'NEED MORE SIGNAL','#ff8a8a',20);sfx('error');if(P.buf&&P.buf.a==='special')P.buf=null}
}
function handleInput(){
  const now=G.time;
  while(IN.queue.length){
    const q=IN.queue.shift();if(P.state==='hurt'||P.state==='dead')continue;
    if(q.a==='dash'){doDash();continue}
    if(q.a==='special'){
      if(P.state==='free'){const L=P.last,nx=L&&now-L.at<.42?MOVES[L.id].next.special:null,mo=specialMotion(nx);trySpecial(mo||nx)}
      else if(P.state==='attack'){const nx=MOVES[P.move].next.special,mo=specialMotion(nx);
        if(P.mt>=MOVES[P.move].cancel)trySpecial(mo||nx);else P.buf={a:'special',mt:P.mt,t:now,motion:mo}}
      continue;
    }
    const m=P.move&&MOVES[P.move];
    if(q.a==='jump'){
      if(P.state==='free'||(m&&((P.hitDone.size&&P.mt>=Math.min(m.cancel,.16))||P.mt>=m.cancel)))doJump();
      else P.buf={a:'jump',mt:P.mt,t:now};
      continue;
    }
    if(P.state==='free'){

      let id=null;const L=P.last;
      const df=L&&now-L.at<.42&&dirFollow(MOVES[L.id],q.a);
      if(df)id=df;
      else if(L&&now-L.at<.42){const lm=MOVES[L.id];const late=(L.mt-lm.cancel)+(now-L.at)>=(lm.pz??PZ);
        if(!(lm.air&&P.ground)&&!(!lm.air&&!lm.toAir&&!P.ground)){
          const special=(relHeld()<0||isDown('down')||upHeld()||adReady());
          const o=chooseOpener.peek(q.a);if(lm.strict&&lm.next[q.a])id=lm.next[q.a];else if(o)id=null;else
          if(!special)id=(late&&lm.pause&&lm.pause[q.a])||lm.next[q.a]||null}}
      startMove(id||chooseOpener(q.a));
    }else if(P.state==='attack'){
      const follow=dirFollow(MOVES[P.move],q.a);

      if(MOVES[P.move].toAir&&P.buf&&P.buf.a===q.a){P.buf.again=1;continue}
      P.buf={a:q.a,mt:P.mt,t:now,follow,opener:!follow&&(isDown('down')||upHeld()||adReady()||relHeld()<0||IN.dirs.length&&now-IN.dirs[IN.dirs.length-1].t<.3)?chooseOpener(q.a):null};
    }
  }
  if(P.buf&&P.state==='attack'){
    const m=MOVES[P.move],b=P.buf;
    if(b.a==='jump'){if(P.mt>=m.cancel||(P.hitDone.size&&P.mt>=.16))doJump()}
    else if(P.mt>=m.cancel){
      const late=b.mt>=m.cancel+(m.pz??PZ);
      if(b.a==='special'){P.buf=null;trySpecial(b.motion||m.next.special);return}
      let id=b.follow||(late&&m.pause&&m.pause[b.a])||m.next[b.a];

      if(m.strict&&m.next[b.a])id=m.next[b.a];
      else if(UP_MOVES.includes(b.opener))id=b.opener;
      else if(['adl','adh'].includes(b.opener))id=b.opener;
      else if(b.opener&&['baldog','plantcone','cyclone','conebomb','bl','bh','dl','dh','dive','pogo','rewind','hands','sure','moon','stampede','weather','road','shroom','bandaid','pillar','bite'].includes(b.opener)&&P.move!==b.opener)id=b.opener;
      if(id){startMove(id);if(b.again)P.buf={a:b.a,mt:0,t:G.time}}
    }
  }
}
function afterimage(){
  const s={x:P.x,y:P.y,f:P.face};
  fx({k:'ghost',x:0,y:0,life:.24,draw(){const t=(k,x,y,w)=>{const i=IMG[k],h=w*i.height/i.width;X.drawImage(tinted(k,'#7ae8ff'),x-w/2,y-h/2,w,h)};X.translate(s.x,s.y);X.scale(s.f,1);t('tv',0,-66,58);t('cone',-3,-112,38);t('handF',40,-48,44);t('handB',-38,-50,36);t('shoeF',16,-12,46);t('shoeB',-20,-12,46)}});
}
function updatePlayer(dt){
  P.t+=dt;P.skyT=Math.max(0,(P.skyT||0)-dt);P.bounced-=dt;P.inv-=dt;P.dashCd-=dt;P.sq=Math.max(0,P.sq-dt*5);P.blink-=dt;if(P.blink<-.12)P.blink=R(1.5,4);
  const wasGround=P.ground;
  if(P.state==='dead'){IN.queue.length=0;updateGibs(dt);return}
  handleInput();

  if(P.state==='free'&&P.last&&!P.pinged&&G.time-P.last.at<.42){const lm=MOVES[P.last.id];
    if(lm.pause&&(P.last.mt-lm.cancel)+(G.time-P.last.at)>=(lm.pz??PZ)){P.pinged=true;sfx('ping');fx({k:'burst',x:P.x,y:P.y-135,r:24,rot:0,life:.28,col:'#ffe56b'})}}
  const dx=(isDown('right')?1:0)-(isDown('left')?1:0);
  if(P.state==='free'){
    const e=nearestEnemy(230,170);
    const holdFace=P.last&&G.time-P.last.at<.42&&MOVES[P.last.id].dir&&(MOVES[P.last.id].dir['<light']||MOVES[P.last.id].dir['<heavy']);
    if(holdFace){}else if(e&&Math.abs(e.x-P.x)>8)P.face=e.x>P.x?1:-1;else if(dx&&!(P.bounced>0))P.face=dx;
    if(P.hop&&dx&&Math.sign(P.vx)&&dx!==Math.sign(P.vx))P.hop=0;
    const fresh=P.ground&&(G.time-P.landAt<=HOP.after||G.time<=P.slideUntil);
    if(P.hop&&P.ground&&!fresh)P.hop=0;
    const spd=P.hop?P.spd:P.ground?(e&&dx&&dx!==P.face?210:290):270;

    if(!(P.hop&&(fresh||!P.ground&&!dx)))P.vx=lerp(P.vx,dx*spd,1-Math.pow(P.ground?.0001:.004,dt));
    if(P.hop>=3&&!P.ground){P.hopFx=(P.hopFx||0)-dt;if(P.hopFx<=0){P.hopFx=.09-P.hop*.008;afterimage();const v=Math.sign(P.vx);fx({k:'line',x:P.x-v*34,y:P.y-R(10,110),x2:P.x-v*(80+P.hop*16),y2:P.y-R(10,110),w:R(2,5),col:PAL[P.hop%5],life:.18})}}
    if(P.ground&&dx&&Math.random()<dt*9)dust(P.x-dx*18,P.y,1);
  }else if(P.state==='attack'){
    const m=MOVES[P.move],old=P.mt;P.mt+=dt;
    if(!(P.move==='pogo'&&P.pogoRun))P.vx*=Math.pow(P.ground?.004:.04,dt);
    if(m.pause&&!P.pinged&&P.mt>=m.cancel+(m.pz??PZ)&&!P.buf){P.pinged=true;sfx('ping');fx({k:'burst',x:P.x,y:P.y-135,r:24,rot:0,life:.28,col:'#ffe56b'})}
    if(m.barge){onMyFloor(()=>bargeUpdate(m,old));if(P.move!=='barge')return}
    if(m.dive){if(P.mt>=.12)coneTouch(P.x+P.face*18,P.y-25,68,80);if(P.mt<.12){P.vy=-40;P.vx=0;P.diveY=Math.min(P.diveY??P.y,P.y)}else{P.vy=m.dive[1];P.vx=P.face*m.dive[0];if(Math.random()<.7)afterimage();
      for(const en of G.enemies){if(en.dead||en.spawnT>0||P.hitDone.has(en))continue;if(Math.abs(en.x-P.x-P.face*18)<en.w/2+34&&Math.abs((en.y-en.h/2)-(P.y-25))<en.h/2+40){P.hitDone.add(en);hitEnemy(en,{dmg:9+11*meteorPower(),kx:P.face*120,ky:700,stun:.6,stop:.06,spike:1,launch:1,snd:'heel',id:'dive'})}}}}
    if(m.anim==='rush'){const e=nearestEnemy(360,320);if(!P.rushT)P.rushT=e;if(P.mt<.55){const t=P.rushT&&!P.rushT.dead?P.rushT:null;const n=Math.floor(P.mt/.07);if(n!==P.rushN){P.rushN=n;afterimage();const cx=t?t.x:P.x+P.face*30;P.x=clamp(cx+(n%2?1:-1)*58,40,G.area.w-40);P.face=cx>P.x?1:-1;if(t){const fl=surfaceAt(P.x,Math.min(P.y,t.y)).y;P.y=Math.min(fl,t.y-t.h/2+55);P.ground=P.y>=fl}fx({k:'line',x:cx-90,y:P.y-55+R(-60,60),x2:cx+90,y2:P.y-55+R(-60,60),w:7,col:PAL[n%5],life:.22})}P.vy=0}}else P.rushT=null;
    if(m.shoot&&!P.fired&&P.mt>=m.shoot){P.fired=true;for(const j of[-1,1])G.shots.push({k:j>0?'handF':'handB',friend:1,x:P.x+P.face*30,y:P.y-62+j*22,vx:P.face*560,vy:j*18,g:0,r:30,w:62,dmg:11,life:1.2,pierce:new Set(),spin:j*14});sfx('bigswish')}
    if(m.drop&&!P.fired&&P.mt>=m.drop){P.fired=true;const e=nearestEnemy(500,400);const tx=e?e.x:P.x+P.face*160;const fl=surfaceAt(tx,P.y).y;G.drops.push({k:'dialog',x:tx,fl,y:Math.min(fl,P.y,e?e.y:fl)-492,vy:300,w:250,dmg:34,done:false,t:0});sfx('error')}
    if(m.moon){if(!P.fired&&P.mt>.15){P.fired=true;G.moonT=0.001;sfx('moon')}if(old<m.moon&&P.mt>=m.moon){flash=.8;flashCol='#cfe4ff';shake=22;hitstop=.2;sfx('heavy');for(const en of G.enemies){if(en.dead||en.spawnT>0)continue;if(Math.abs(en.x-P.x)<W)hitEnemy(en,{dmg:60,kx:(en.x>P.x?1:-1)*220,ky:-650,stun:1,stop:0,big:1,launch:1,snd:'heavy',id:'moon'})}G.shots=G.shots.filter(s=>s.friend)}}
    if(m.act&&!P.fired&&P.mt>=m.act.t){P.fired=true;if(m.act.id==='catslam')catDrop();else{summon(m.act.id);if(m.kickoff)kickBounce()}}
    if(m.anim==='grow'&&P.mt<.36&&Math.random()<dt*40)fx({k:'twinkle',x:P.x+P.face*95+R(-45,45),y:surfaceAt(P.x,P.y).y-R(0,12),vx:0,vy:-R(60,200),r:R(4,9),col:'#ff6b6b',life:.35});
    if(m.anim==='cyclone')onMyFloor(()=>cycloneUpdate(m,old));
    if(m.anim==='savekick')onMyFloor(()=>saveUpdate(m,old));
    if(m.anim==='skypose'||m.anim==='balloon')onMyFloor(()=>moveFx7(m,old));
    if(m.anim==='dig'||m.anim==='skyblast'||m.anim==='adflip')onMyFloor(()=>moveFx6(m,old));
    if(m.anim==='dropin'){onMyFloor(()=>dropinUpdate(m,old));if(P.move!=='lamp4')return}
    onMyFloor(playerHits);
    if(P.move&&P.mt>=MOVES[P.move].dur){endMove()}

    else if(P.move&&MOVES[P.move].follow&&P.ground&&P.mt>(P.move==='shroom'?.5:P.move==='rise2'?.44:.2)&&old<=(P.move==='shroom'?.5:P.move==='rise2'?.44:.2)&&(P.hitDone.size||P.move==='shroom'&&P.summonHit)&&(isDown('light')&&P.move!=='dh'&&P.move!=='rise2'||isDown('heavy')&&(P.move==='dh'||P.move==='rise2')||isDown('jump'))){const follow2=P.move==='rise2';doJump();P.vy=follow2?-940:-800;P.following=true;word(P.x,P.y-150,'FOLLOW','#b99cff',24)}
  }else if(P.state==='charge'){
    const was=P.charge;P.charge+=dt;P.vx*=Math.pow(.001,dt);if(!P.ground)P.vy=Math.min(P.vy,60);
    if(Math.floor(P.charge/.1)!==Math.floor(was/.1)&&P.charge<.8){sfx('charge',P.charge);const a=R(0,TAU);fx({k:'line',x:P.x+Math.cos(a)*90,y:P.y-55+Math.sin(a)*90,x2:P.x+Math.cos(a)*35,y2:P.y-55+Math.sin(a)*35,w:5,col:'#ffe56b',life:.18})}
    if(was<.75&&P.charge>=.75){sfx('full');fx({k:'ring',x:P.x,y:P.y-55,r:100,col:'#ffe56b',life:.35});word(P.x,P.y-150,'FULL!','#ffe56b',28)}
    if((!isDown('heavy')&&P.charge>.14)||P.charge>1.5){const c=clamp(P.charge/.75,0,1);P.state='attack';P.mt=0;P.chargeMult=1+c*.75;P.vx=P.face*MOVES.bh.lunge;sfx('bigswish');sfx('launch');if(c>=1)glitch=.2}
  }else if(P.state==='hurt'){P.hurtT-=dt;P.vx*=Math.pow(.03,dt);if(P.hurtT<=0)P.state='free'}

  if(P.dashT>0){P.dashT-=dt;P.vx=P.dashDir*720;P.vy=0;if(Math.floor(P.dashT/.045)!==Math.floor((P.dashT+dt)/.045))afterimage();if(P.dashT<=0){const held=(isDown('right')?1:0)-(isDown('left')?1:0);

    if(P.state==='free'&&held!==-P.dashDir)dashCarry();else{P.vx=P.dashDir*230;hopReset()}}}
  else if(P.state!=='charge'){
    let g=GRAV;if(P.state==='attack'&&MOVES[P.move]&&(MOVES[P.move].air||MOVES[P.move].hang&&!P.ground))g*=.32;else if(P.move==='barge'&&P.mt<MOVES.barge.barge[1])g=0;else if(P.move==='cyclone'&&P.mt<CYC.end||P.move==='savekick'||P.move==='lamp4'&&P.mt>=.17)g=0;else if(P.move==='shoe')g*=.7;else if(P.vy<0&&!isDown('jump')&&!P.following&&P.state==='free')g*=1.55;
    if(P.vy>=0)P.following=false;
    P.vy+=g*dt;
  }else P.vy+=GRAV*.15*dt;
  const prevY=P.y,prevX=P.x;P.x+=P.vx*dt;P.y+=P.vy*dt;if(P.x<34||P.x>G.area.w-34)P.hop=0;P.x=clamp(P.x,34,G.area.w-34);

  if(P.dashT<=0&&P.state!=='hurt'&&Math.abs(P.vx)>=230&&(P.hop||dx===Math.sign(P.vx))){P.runV=P.vx;P.runT=G.time}
  let land=solidMove(prevX,prevY);
  if(P.y>=FLOOR&&prevY<=FLOOR+14&&!overPit(P.x))land=FLOOR;
  else if(land!==null){}
  else if(P.vy>0&&!isDown('down'))for(const p of G.area.plats)if(Math.abs(P.x-p.x)<p.w/2&&prevY<=p.y+1&&P.y>=p.y)land=p.y;
  if(land!==null&&P.vy>=0){
    const hard=P.vy;P.y=land;P.vy=0;P.ground=true;P.jumps=2;P.airDash=1;P.airUsed={};
    if(!wasGround){P.sq=Math.min(1,hard/700);dust(P.x,P.y,hard>700?12:5);P.cone.vy+=hard*.28;P.cone.va+=R(-3,3);
      const m=P.move&&MOVES[P.move];
      if(m&&m.dive){const k=meteorPower();
        fx({k:'ring',x:P.x,y:P.y,r:150+130*k,flat:1,col:k>.6?'#ffe56b':'#ff7ad9',life:.4+.2*k});shake=14+16*k;sfx('heavy');
        if(k>.55){flash=Math.max(flash,.12+.22*k);flashCol='#fff';hitstop=Math.max(hitstop,.05+.08*k);dust(P.x,P.y,18);sfx('slam')}
        if(k>.25)word(P.x,P.y-175,k>=1?'SKYFALL!!':k>.6?'HUGE DROP!':'BIG DROP',k>.6?'#ffe56b':'#ff9ee6',24+Math.round(k*22));
        for(const en of G.enemies)if(!en.dead&&en.spawnT<=0&&inReach(en)&&Math.abs(en.x-P.x)<120+60*k+en.w/2&&en.y>P.y-90)hitEnemy(en,{dmg:10+50*k,kx:(en.x>P.x?1:-1)*140,ky:-480-140*k,stun:.7+.3*k,stop:.07,big:1,launch:1,snd:'heavy',id:'divebomb'});
        startMoveRecover()}
      else if(m&&m.air){endMove();P.last=null}
      P.landAt=G.time;
      if(G.time-P.hopBuf<=HOP.before+.08&&P.state==='free')hopJump();
    }
  }else if(P.ground){
    const on=P.y>=FLOOR-1&&P.y<=FLOOR+14&&!overPit(P.x)||standingOnSolid()||G.area.plats.some(p=>Math.abs(P.x-p.x)<p.w/2&&Math.abs(P.y-p.y)<3);
    if(!on||P.vy<0)P.ground=false;
  }

  const c=P.cone,airLift=P.ground?0:clamp(P.vy*.028,-20,24);
  const walkK=P.ground&&Math.abs(P.vx)>50;
  if(walkK){const o=P.walk;P.walk+=dt*Math.abs(P.vx)*.05;if(Math.floor(o/Math.PI)!==Math.floor(P.walk/Math.PI)){c.vy-=62;c.va+=(Math.floor(P.walk/Math.PI)%2?1:-1)*2.6}}
  const accel=(P.vx-(P.pvx||0));P.pvx=P.vx;c.va-=clamp(accel*P.face*.012,-5,5);
  c.va+=(-c.a*110-c.va*5)*dt;c.a+=c.va*dt;c.a=clamp(c.a,-.8,.8);
  const dvy=P.vy-P.prevVY;P.prevVY=P.vy;if(dvy<-300)c.vy+=110;
  c.vy+=(-(c.y-airLift)*190-c.vy*7)*dt;c.y+=c.vy*dt;
  if(c.y>7){c.y=7;if(c.vy>40){c.vy*=-.55;c.va+=R(-1.5,1.5)}}c.y=Math.max(c.y,-30);
}
function startMoveRecover(){P.state='hurt';P.hurtT=.12;P.move=null;P.recover=true}
function hurtPlayer(dmg,fromX){
  if(P.inv>0||P.state==='dead'||G.won)return false;
  if(G.training){dmg=0}
  dmg=endlessDmg(dmg);
  P.hp-=dmg;if(!G.training)MS.taken++;hopReset();P.state='hurt';P.hurtT=.32;P.recover=false;P.inv=.85;P.move=null;P.chargeMult=1;P.dashT=0;
  P.vx=(P.x>=fromX?1:-1)*280;P.vy=-260;P.ground=false;P.cone.va+=R(-9,9);P.cone.vy-=240;
  sfx('hurt');shake=11;flash=.28;flashCol='#ff2d6a';glitch=.25;hitstop=.07;styleHurt();
  if(P.hp<=0){startDeath(fromX);P.hp=0;P.state='dead';P.move=null;G.deadT=0}
  return true;
}

const signAngle=t=>t<.18?lerp(-.8,-2.7,ease(t/.18)):lerp(-2.7,.45,ease(clamp((t-.18)/.11,0,1)));
const glassAngle=t=>t<.2?lerp(-.6,-2.5,ease(t/.2)):lerp(-2.5,1.35,ease(clamp((t-.2)/.12,0,1)));
function pose(){
  const t=P.t,j=(s,a)=>(Math.sin(t*s)+Math.sin(t*s*1.73+1.3))*.5*a;
  const bob=Math.sin(t*3)*3;
  const o={tv:[0,-66+bob,0,1],hf:[43+j(47,2.2),-48+Math.sin(t*3-1)*4+j(61,2.2),j(39,.09),1],hb:[-41+j(53,2),-52+Math.sin(t*3-2)*4+j(43,2),j(57,.09),1],sf:[18,-12,0,1],sb:[-20,-13,0,1],coneAdd:[0,0,0,1],body:0};
  if(P.ground&&Math.abs(P.vx)>50&&P.state==='free'){
    const w=P.walk,mv=Math.sign(P.vx)*P.face;

    o.sf=[8+Math.cos(w)*24*mv,-12-Math.max(0,-Math.sin(w))*16,-Math.cos(w)*mv*.28,1];
    o.sb=[-8-Math.cos(w)*24*mv,-13-Math.max(0,Math.sin(w))*16,Math.cos(w)*mv*.28,1];
    o.tv[1]+=Math.abs(Math.sin(w))*-5+2;o.tv[2]=mv*.07;
    o.hf[0]-=Math.cos(w)*13;o.hb[0]+=Math.cos(w)*13;
  }else if(!P.ground){
    const u=clamp(P.vy/600,-1,1);
    o.sf=[20,-22-u*6,-.25+u*.45,1];o.sb=[-18,-10+u*2,.1+u*.45,1];o.hf[1]-=12+u*14;o.hb[1]-=12+u*14;o.hf[2]-=u*.5;o.hb[2]+=u*.5;o.tv[2]=u*.06;
  }
  if(P.dashT>0){o.tv[2]=.25*P.dashDir*P.face;o.hf=[-8,-52,.5,1];o.hb=[-56,-56,.6,1]}
  if(P.state==='hurt'&&!P.recover){o.tv[2]=-.35;o.hf=[30,-95,-1.2,1];o.hb=[-55,-90,1.2,1];o.sf=[28,-30,-.5,1]}
  if(P.state==='charge'){const c=clamp(P.charge/.75,0,1),sh=()=>R(-3,3)*(.3+c);o.tv=[-4+sh()*.4,-52+sh()*.4,-.12,1];o.sf=[-14+sh(),-14,.5,1+c*.35];o.sb=[-28,-11,0,1];o.hf=[10+sh(),-26+sh(),1,1];o.hb=[-48+sh(),-30+sh(),-.6,1]}
  if(P.state==='attack'&&MOVES[P.move])attackPose(o,MOVES[P.move]);
  return o;
}
function attackPose(o,m){
  const t=P.mt,hit=m.hits[0]?m.hits[0].t:(m.shoot||m.drop||.2),p=clamp(t/m.dur,0,1);

  const k=t<hit?-.35*(t/hit):ease(clamp((t-hit)/.06,0,1))*(1-clamp((t-hit-.14)/(m.dur-hit-.14||1),0,1));
  const kk=t<hit?-(t/hit)*.35:k;
  const L=(a,b,v=kk)=>[lerp(a[0],b[0],v),lerp(a[1],b[1],v),lerp(a[2],b[2],v),lerp(a[3]??1,b[3]??1,v)];
  const set=(key,to)=>o[key]=L(o[key],to);
  if(pose5(o,m,t)||pose6(o,m,t)||pose7(o,m,t)||pose8(o,m,t))return;
  switch(m.anim){
    case'twin':case'twinBoom':{const second=t>.15,q=Math.sin(clamp((t-(second?.15:.03))/.14,0,1)*Math.PI);o.sf=second?[18+10*q,-12,0,1]:[18+76*q,-12-52*q,-.3*q,1+.6*q];o.sb=second?[-20+112*q,-13-27*q,-.1*q,1+.65*q]:[-20,-13,0,1];o.tv[2]=-.24;o.hf=[-18,-72,.7,1];o.hb=[-54,-62,.4,1];break}
    case'dsmack':{const n=t>.13?1:0;o.hf=n?[36,-84,-.9,1.2]:[96,-64,-.5,1.7];o.hb=n?[92,-48,-1.3,1.7]:[0,-60,.4,1];o.tv[2]=.15;break}
    case'heelturn':{const s=ease(clamp(t/.24,0,1));o.sf=[Math.cos(Math.PI*(1-s*1.05))*88,-40,-.25,1.55];o.sx=s<.45?-1:1;o.tv[2]=-.2;o.hf=[-30,-84,1,1];o.hb=[-50,-46,.7,1];break}
    case'sucker':set('hf',[118,-54,-.15,1.6]);set('hb',[-50,-62,.9,1]);o.tv[0]+=kk*16;o.tv[2]+=kk*.2;break;
    case'riser':{const s=clamp((t-.06)/.38,0,1),r=clamp((t-.48)/.24,0,1),a=s*TAU*1.5;o.sf=[lerp(34+Math.cos(a)*30,18,r),lerp(-14-s*132,-12,r),lerp(-1.5*s,0,r),lerp(1.55,1,r)];o.tv[2]=-.35*s*(1-r);o.hf=[-26,-50-s*44,.8,1];o.hb=[-52,-74,.5,1];break}
    case'spinUp':case'spinDown':{const d=m.anim==='spinUp'?-1:1;o.body=d*ease(clamp((t-.03)/.3,0,1))*TAU;o.sf=[66,-52,d*.5,1.6];o.sb=[30,-36,d*.3,1.2];o.hf=[-30,-70,.6,1];o.hb=[-48,-42,.9,1];break}
    case'whack':if(t<.17){o.hf=[-34,-112,-1.6,1.9];o.hb=[-52,-84,1,1.4];o.tv[2]=-.3}else{o.hf=[102,-54,.1,2.3];o.hb=[76,-34,-.8,1.7];o.tv[2]=.3}break;
    case'phone':{const s=ease(clamp(t/.14,0,1));o.hf=[lerp(43,36,s),lerp(-48,-62,s),-1.3*s,1.1];o.hb=[-34,-76,.9,1];o.tv[2]=-.12*s;break}
    case'grow':{if(t<.36){const s=t/.36;o.tv=[R(-2,2),-66+22*s,.12,1];o.hf=[52,-34+14*s,.8,1+.3*s];o.hb=[-40,-30,-.6,1]}else{o.hf=[52,-132,-1.7,1.4];o.hb=[-44,-124,1.7,1.4];o.tv[1]=-78}break}
    case'command':{if(t<.2){o.hf=[28,-138,-1.7,1.5]}else{o.hf=[78,-34,.7,1.7];o.tv[2]=.22}break}
    case'giantpunch':{if(t<.3){const s=ease(t/.3),j=R(-2,2)*s;o.hf=[lerp(43,-62,s)+j,lerp(-48,-76,s)+j,lerp(0,-.35,s),1+3.2*s];o.tv[2]=-.22*s;o.tv[0]=-8*s}else{const s=ease(clamp((t-.3)/.08,0,1)),r=clamp((t-.62)/.28,0,1);o.hf=[lerp(lerp(-62,128,s),43,r),lerp(lerp(-76,-72,s),-48,r),lerp(lerp(-.35,-.5,s),0,r),lerp(4.4+.5*s,1,r)];o.tv[2]=.3*(1-r);o.tv[0]=14*s*(1-r)}o.hb=[-48,-60,.7,1];break}
    case'surge':{const a=t*30,r=clamp((t-.38)/.18,0,1);o.hf=[lerp(Math.cos(a)*62,43,r),lerp(-84+Math.sin(a)*16,-48,r),lerp(-1.5,0,r),1.25];o.hb=[lerp(-Math.cos(a)*62,-41,r),lerp(-84-Math.sin(a)*16,-52,r),lerp(1.5,0,r),1.25];o.sf=[18+Math.cos(a)*14*(1-r),-8,.35*(1-r),1];o.sb=[-18-Math.cos(a)*14*(1-r),-10,.35*(1-r),1];if(Math.random()<.7)fx({k:'line',x:P.x-R(20,60),y:P.y-R(0,110),x2:P.x+R(20,80),y2:P.y-R(0,110),w:R(2,8),col:PAL[Math.floor(R(0,5))],life:.18});break}
    case'whip':{if(t<.1){const s=t/.1;o.hf=[lerp(43,-58,s),lerp(-48,-102,s),-1.7*s,1.2]}else{const s=ease(clamp((t-.1)/.07,0,1)),r=clamp((t-.26)/.2,0,1);o.hf=[lerp(lerp(-58,176,s),43,r),lerp(lerp(-102,-52,s),-48,r)+Math.sin(s*Math.PI)*-40,lerp(-1.7+2.1*s,0,r),1.2+.5*s*(1-r)]}o.tv[2]=t<.1?-.2:.2;o.hb=[-46,-66,.8,1];break}
    case'hourglass':{const a=glassAngle(t);o.hf=[Math.cos(a)*62+6,-66+Math.sin(a)*62,a*.5,1.3];o.hb=[Math.cos(a)*38-8,-66+Math.sin(a)*38,a*.5,1];o.tv[2]=clamp(a*.2,-.3,.3);break}
    case'shoekick':{const u=ease(clamp((t-.05)/.05,0,1)),r=clamp((t-.24)/.2,0,1);if(t<.05){o.sf=[-14,-24,.6,1.2];o.tv[2]=.12}else{o.sf=[lerp(lerp(-14,76,u),18,r),lerp(lerp(-24,-52,u),-12,r),lerp(lerp(.6,-.9,u),0,r),1.3-.3*r];o.tv[2]=-.3*(1-r)}o.hf=[-14,-86,.8,1];o.hb=[-56,-64,1,1];break}
    case'barge':{if(t<.13){const s_=ease(t/.13),j=R(-2,2)*s_;o.tv=[-16*s_+j,-60+j,-.3*s_,1];o.hf=[10,-52,.5,1];o.hb=[-52,-60,.7,1];o.sf=[26,-12,0,1];o.sb=[-34,-12,0,1]}else{const r=clamp((t-.5)/.2,0,1);o.tv=[lerp(34,0,r),lerp(-64,-66,r),lerp(.5,0,r),lerp(1.22,1,r)];o.hf=[lerp(-18,43,r),lerp(-58,-48,r),lerp(1.2,0,r),1.1];o.hb=[lerp(-62,-41,r),lerp(-70,-52,r),lerp(1.4,0,r),1];o.sf=[lerp(-4,18,r),lerp(-20,-12,r),lerp(.5,0,r),1];o.sb=[lerp(-48,-20,r),lerp(-28,-13,r),lerp(.8,0,r),1]}o.coneAdd=[0,0,t>.13&&t<.5?.7:0,1];if(t>.13&&t<.5){o.coneAdd[0]=16;o.coneAdd[1]=6}break}
    case'conejab':{const u=ease(clamp((t-.04)/.05,0,1)),r=clamp((t-.28)/.1,0,1);o.hf=[lerp(lerp(-6,62,u),43,r),lerp(-64,-52,r),lerp(.2,0,r),1.15];o.hb=[-46,-58,.7,1];o.tv[2]=.18*u*(1-r);o.tv[0]+=8*u*(1-r);o.sf=[34,-12,0,1];break}
    case'conebloom':{const big=t>.31&&t<.62,j=t>.1&&t<.31?R(-3,3):0,r=clamp((t-.64)/.18,0,1);o.hf=[lerp(50,43,r)+j,lerp(-56,-48,r)+j,lerp(.5,0,r),1.2];o.hb=[lerp(26,-41,r)-j,lerp(-92,-52,r),lerp(-.5,0,r),1.15];o.tv[2]=(big?-.3:.12)*(1-r);o.tv[0]=(big?-14:0)+j;o.sf=[34,-12,0,1.05];o.sb=[-34,-12,0,1.05];break}
    case'coneraise':{const u=ease(clamp((t-.02)/.1,0,1)),r=clamp((t-.3)/.13,0,1);o.hf=[lerp(lerp(62,34,u),43,r),lerp(lerp(-64,-114,u),-48,r),lerp(-1.1*u,0,r),1.2];o.hb=[-50,-56,.8,1];o.tv[2]=-.16*u*(1-r);break}
    case'jab':set('hf',[102,-60,-.35,1.35]);o.tv[2]+=kk*.12;break;
    case'slashB':set('hb',[88,-52,-1.5,1.45]);set('hf',[0,-70,.4,1]);o.tv[2]+=kk*.16;break;
    case'kick':set('sf',[84,-46,-.2,1.5]);o.tv[0]-=kk*10;o.tv[2]-=kk*.2;break;
    case'lungeKick':set('sf',[90,-40,-.05,1.7]);set('sb',[-36,-30,.5,1]);o.tv[2]-=kk*.35;break;
    case'clap':if(t<hit){o.hf=[44,-110,-1,1.2];o.hb=[40,5-20,1,1.2]}else{o.hf=[76,-66,.35,1.5];o.hb=[74,-44,-.9,1.5]}break;
    case'spin':{const a=t*26;o.sf=[Math.cos(a)*78,-38+Math.sin(a)*14,-.2,1.35];o.sb=[Math.cos(a+Math.PI)*70,-30+Math.sin(a+Math.PI)*14,.1,1.2];o.hf=[Math.cos(a+1.6)*72,-70,a,1.1];o.hb=[Math.cos(a+4.7)*72,-70,-a,1.1];o.sx=Math.cos(a*.5)>0?1:-1;break}
    case'flurry':{const n=Math.floor(t/.055);o.hf=[n%2?100:48,-62+((n*37)%50-25),R(-.6,.2),1.4];o.hb=[n%2?40:94,-52+((n*53)%50-25),R(-1.6,-.8),1.4];o.tv[2]=.14;o.tv[0]=8;break}
    case'headbutt':o.tv=L(o.tv,[48,-62,.4,1.35]);set('hf',[-30,-80,1,1]);set('hb',[-62,-66,1,1]);break;
    case'rapidKick':{const n=Math.floor(t/.06);o.sf=[n%2?88:36,-52+((n*31)%46-23),-.2,1.4];o.sb=[n%2?30:76,-30+((n*17)%36-18),.1,1.25];o.tv[2]=-.25;break}
    case'drill':{const a=t*34;o.tv=[10,-60,1.25,1];o.coneAdd=[58+Math.sin(a)*5,34,1.5,1.7];o.hf=[26+Math.cos(a)*14,-60+Math.sin(a)*32,a,1];o.hb=[22-Math.cos(a)*14,-60-Math.sin(a)*32,-a,1];o.sf=[-48,-48,.9,1];o.sb=[-62,-32,.9,1];break}
    case'chop':if(t<hit){o.hf=[-12,-132,-1.8,1.9]}else o.hf=L([-12,-132,-1.8,1.9],[88,-30,.55,2.2],ease(clamp((t-hit+.04)/.08,0,1)));o.tv[2]+=kk*.2;break;
    case'sweep':{const s=ease(clamp((t-hit+.07)/.14,0,1));o.sf=[lerp(-66,92,s),-14,lerp(.4,-.1,s),1.65];o.tv=[-6,-50,-.15,1];o.hf=[-34,-40,.8,1];o.hb=[-56,-60,.6,1];break}
    case'coneSlam':{if(t<hit){const s=t/hit;o.coneAdd=[lerp(0,26,s),-ease(s)*72,-s*1.1,1+ease(s)*1.7];o.hf=[34,-122-s*22,-1.6,1.2];o.hb=[-30,-122-s*22,1.6,1.2]}else{const s=ease(clamp((t-hit)/.07,0,1)),r=clamp((t-.6)/.2,0,1);o.coneAdd=[lerp(lerp(26,92,s),0,r),lerp(lerp(-72,74,s),0,r),lerp(lerp(-1.1,2.4,s),0,r),lerp(2.7,1,r)];o.hf=[72,-30,.6,1.2];o.hb=[40,-26,-.6,1.2];o.tv[2]=.28*(1-r)}break}
    case'surf':{const s=Math.sin(clamp(p*1.6,0,1)*Math.PI);o.hf=[44+s*54,-70,-1.5,1.4];o.hb=[-44-s*54,-70,1.5,1.4];o.tv[0]=R(-5,5);break}
    case'burst':if(t<hit){o.hf=[16,-56+R(-3,3),.3,1];o.hb=[-14,-56+R(-3,3),-.3,1];o.tv=[R(-4,4),-52,R(-.1,.1),.9]}else{const s=1-clamp((t-hit-.2)/.25,0,1);o.hf=[44+70*s,-70-40*s,-1,1+s*.8];o.hb=[-44-70*s,-70-40*s,1,1+s*.8];o.tv[3]=1+s*.4;o.coneAdd=[0,-46*s,s*2,1+s*.5]}break;
    case'swhack':{const s=ease(clamp((t-.03)/.07,0,1)),r=clamp((t-.2)/.14,0,1);o.hf=[lerp(lerp(-34,112,s),43,r),lerp(lerp(-92,-60,s),-48,r),lerp(lerp(-1.3,.5,s),0,r),1+.75*s*(1-r)];o.tv[2]=.2*s*(1-r);o.tv[0]+=10*s*(1-r);break}
    case'underkick':{const w=ease(clamp(t/.2,0,1)),s=ease(clamp((t-.21)/.1,0,1)),r=clamp((t-.46)/.2,0,1),q=a=>lerp(a,0,r);
      o.sf=[lerp(lerp(lerp(18,-84,w),98,s),18,r),lerp(lerp(lerp(-12,-50,w),-54,s),-12,r)+Math.sin(s*Math.PI)*46,lerp(lerp(1.15*w,-.75,s),0,r),1+q(.35*w+.55*s)];
      o.tv=[q(lerp(-14*w,-4,s)),-66+q(18*w),q(lerp(.3*w,-.34,s)),1];o.hf=[lerp(lerp(lerp(43,-24,w),-40,s),43,r),-54,q(.9*w),1];o.hb=[-52,-72+q(-14*s),q(-.7*w),1];break}
    case'toss':{const w=ease(clamp(t/.08,0,1)),s=ease(clamp((t-.08)/.09,0,1)),r=clamp((t-.72)/.2,0,1);
      o.hf=[lerp(lerp(lerp(43,-46,w),86,s),43,r),lerp(lerp(lerp(-48,-96,w),-86,s),-48,r),lerp(lerp(-1.6*w,.35,s),0,r),1.35-.35*r];o.tv[2]=lerp(lerp(-.2*w,.16,s),0,r);break}
    case'stopswing':{const a=signAngle(t),r=clamp((t-.56)/.22,0,1);o.hf=[lerp(10+Math.cos(a)*34,43,r),lerp(-68+Math.sin(a)*34,-48,r),lerp(a+1.2,0,r),1.45-.45*r];o.hb=[-48,-58,.7,1];o.tv[2]=lerp(clamp((t-.16)*3,-.25,.28),0,r);o.sf=[34,-12,0,1.1];break}
    case'upper':set('sf',[54,-128,-1.45,1.6]);set('sb',[-24,-6,.2,1]);o.tv[2]-=kk*.5;o.tv[0]-=kk*8;set('hf',[-22,-44,.8,1]);set('hb',[-56,-84,.4,1]);break;
    case'bigUpper':{const s=ease(clamp(t/.14,0,1)),r=clamp((t-.36)/.26,0,1);o.sf=[lerp(lerp(-14,56,s),18,r),lerp(lerp(-14,-156,s),-12,r),lerp(lerp(.5,-1.65,s),0,r),lerp(2.2,1,r)];o.tv=[-8,-66-20*s*(1-r),-.6*(1-r),1];o.hf=[-34,-34,1,1];o.hb=[-62,-96,.6,1];break}
    case'flip':{const a=-ease(clamp((t-.03)/.28,0,1))*TAU;o.body=a;o.sf=[52,-70,-1.1,1.55];o.hf=[34,-24,.6,1];break}
    case'slam':if(t<hit){o.hf=[0,-136,-2,1.8];o.hb=[-14,-132,2,1.8]}else{o.hf=[62,-6,1,2];o.hb=[40,-2,-.4,2];o.tv[2]=.3}break;
    case'dive':if(t<.12){o.sf=[10,-62,-.5,1.2]}else{o.sf=[30,6,.85,1.8];o.sb=[-16,-38,.2,1];o.tv=[-8,-74,-.3,1];o.hf=[-24,-112,-.8,1];o.hb=[-52,-100,.8,1]}break;
    case'pogo':set('sf',[14,10,1.25,1.6]);set('sb',[-8,2,1.1,1.3]);o.hf[1]-=26;o.hb[1]-=26;break;
    case'low':set('sf',[92,-8,.1,1.5]);o.tv=L(o.tv,[-12,-42,-.3,1]);set('hb',[-42,-14,-.3,1]);break;
    case'pound':if(t<hit){const s=ease(t/hit);o.hf=[40,-128*s-20,-1.6,1+s];o.hb=[-30,-128*s-20,1.6,1+s];o.tv[1]-=10*s}else{const s=1-clamp((t-.45)/.2,0,1);o.hf=[58,lerp(-48,-10,s),1.2*s,1+s];o.hb=[-58,lerp(-52,-10,s),-1.2*s,1+s];o.tv[1]=lerp(-66,-44,s)}break;
    case'rocket':{if(t<hit){o.hf=[-30,-60,-.4,1.2]}else{const s=Math.sin(clamp((t-hit+.05)/(m.dur-hit),0,1)*Math.PI);o.hf=[42+s*210,-58,-.3+s*12*(s<.9),1.2+s*1.1];for(let i=1;i<5;i++)if(Math.random()<.4)fx({k:'twinkle',x:P.x+P.face*(30+s*210*i/5),y:P.y-58,vx:0,vy:0,r:7,col:'#9ff6ff',life:.2})}break}
    case'rush':{o.tv[2]=.35;o.sf=[76,-40,-.3,1.5];o.hf=[84,-80,-.8,1.5];o.hb=[-54,-50,.9,1.2];break}
    case'summon':{const s=ease(clamp(t/.15,0,1));o.hf=[lerp(43,80,s),lerp(-48,-90,s),-.9*s,1+.4*s];o.hb=[lerp(-41,56,s),lerp(-52,-40,s),-1.3*s,1+.3*s];break}
    case'moonpose':{const s=ease(clamp(t/.4,0,1));o.hf=[36,-48-86*s,-1.7*s,1+.5*s];o.hb=[-36,-48-86*s,1.7*s,1+.5*s];o.tv[1]-=14*s;o.sf[1]-=18*s;o.sb[1]-=18*s;o.coneAdd=[0,-26*s,Math.sin(t*12)*.2,1];break}
  }
}

const EYES=[{k:'eyeL',x:-6.46,y:.86,w:18.9,cx:-7.1,cy:.9,hw:8.2,hh:6},{k:'eyeR',x:14.4,y:-2.15,w:16.8,cx:14.4,cy:-1.5,hw:7,hh:5.8}];
function drawLids(v){
  if(v<.02)return;
  spr('tvdark',0,0,62);
  for(const e of EYES){
    X.save();X.translate(e.cx,e.cy);X.rotate(-.07);X.translate(-e.cx,-e.cy);
    const L=e.cx-e.hw-1,Rr=e.cx+e.hw+1,ends=lerp(e.cy,e.cy+e.hh*.2,v),up=lerp(e.cy-e.hh*2.7,e.cy+e.hh*1.15,v),dn=lerp(e.cy+e.hh*2.7,e.cy+e.hh*1.15,v);
    if(v<.985){X.save();X.beginPath();X.moveTo(L,ends);X.quadraticCurveTo(e.cx,up,Rr,ends);X.quadraticCurveTo(e.cx,dn,L,ends);X.closePath();X.clip();
      X.rotate(.07);spr(e.k,e.x,e.y+.6*v,e.w);

      X.lineWidth=3.2;X.strokeStyle='rgba(8,10,22,.55)';X.beginPath();X.moveTo(L,ends+.8);X.quadraticCurveTo(e.cx,up+1.8,Rr,ends+.8);X.stroke();X.restore()}
    X.lineCap='round';
    const line=(dy,w,col)=>{X.lineWidth=w;X.strokeStyle=col;X.beginPath();X.moveTo(L+.8,ends+dy);X.quadraticCurveTo(e.cx,up+dy,Rr-.8,ends+dy);X.stroke()};
    const a=clamp(v*1.5,0,1);
    line(0,3,`rgba(110,165,255,${.16*a})`);line(0,1.05,`rgba(196,226,255,${.85*a})`);
    line(-e.hh*lerp(.35,.8,v),.7,`rgba(120,150,215,${.22*a})`);
    const sh=clamp((v-.55)/.45,0,1);
    if(sh>0){X.lineWidth=.75;X.strokeStyle=`rgba(180,215,255,${.75*sh})`;
      for(const t of[.14,.31,.5,.69,.86]){const m=1-t,px=m*m*(L+.8)+2*m*t*e.cx+t*t*(Rr-.8),py=m*m*ends+2*m*t*up+t*t*ends;X.beginPath();X.moveTo(px,py+.3);X.quadraticCurveTo(px+(t-.5)*1.6,py+1.7,px+(t-.5)*4,py+1.2+sh*1.5);X.stroke()}}
    X.restore();
  }
}
function drawPlayer(){
  if(P.state==='dead'&&GIBS){drawGibs();return}
  if(P.inv>0&&P.state!=='attack'&&P.dashT<=0&&Math.floor(P.t*20)%2&&P.hurtT>-.8&&P.state!=='dead')return;
  const o=smoothPose(pose());
  const held=P.state==='attack'&&!bigConeOut()?conePose():null;
  trailTrack(o,held);
  X.save();X.globalAlpha=.3;X.fillStyle='#16061f';const gy=groundBelow(P.x,P.y);X.beginPath();X.ellipse(P.x,gy+3,36*clamp(1-(gy-P.y)/380,.3,1),7,0,0,TAU);X.fill();X.restore();
  trailDraw();
  X.save();X.translate(P.x,P.y);X.scale(P.face*(o.sx||1)*(1+P.sq*.12),1-P.sq*.13);
  if(o.body){X.translate(0,-60);X.rotate(o.body);X.translate(0,60)}
  const fl=P.state==='hurt'&&!P.recover&&P.hurtT>.2?'#fff':P.state==='charge'&&Math.floor(P.t*(8+P.charge*20))%2?'#ffe56b':null;
  const dr=(k,a,w)=>part(k,a[0],a[1],w*a[3],a[2],fl);
  dr('handB',o.hb,37);dr('shoeB',o.sb,46);
  dr('tv',o.tv,62);

  X.save();X.translate(o.tv[0],o.tv[1]);X.rotate(o.tv[2]);X.scale(o.tv[3],o.tv[3]);
  if(P.state==='hurt'&&!P.recover||P.state==='dead'){for(let i=0;i<46;i++){X.fillStyle=['#fff','#889','#223','#7ae8ff'][i%4];X.fillRect(R(-17,19),R(-18,16),R(2,8),2)}}
  else if(!drawSkyFace()&&(P.lid>0||P.blink<0))drawLids(P.lid>0?Math.min(1,P.lid):Math.sin(Math.PI*clamp(-P.blink/.12,0,1)),fl);
  X.restore();

  const c=P.cone,tr=o.tv[2],cx=o.tv[0]+Math.sin(tr)*44-3+o.coneAdd[0]+c.a*13,cy=o.tv[1]-Math.cos(tr)*45*o.tv[3]+c.y+o.coneAdd[1];
  if(!held&&P.move!=='road'&&!bigConeOut()&&(!coneAway()||o.coneAdd[3]>1.35))part('cone',cx,cy,39*o.coneAdd[3],-.05+tr*.7+c.a*P.face+o.coneAdd[2],fl);
  if(!shoeOut())dr('shoeF',o.sf,48);
  if(P.move==='pillow')drawHeldPillow();
  if(P.move==='call'||P.move==='pfight'){const k=ease(clamp(P.mt/.14,0,1)),ring=P.mt<.42?Math.sin(P.mt*90)*.08:0;spr('phone',o.hf[0]+8,o.hf[1]-14,24*k+.1,-.2+ring);if(P.mt>.1&&P.mt<.5){X.strokeStyle='#9ff6ff';X.lineWidth=2;for(let i=1;i<4;i++){X.beginPath();X.arc(o.hf[0]+12,o.hf[1]-30,8+i*8+(P.mt*40)%8,-1.9,-.3);X.stroke()}}}
  if(P.move==='whip'&&P.mt>.1&&P.mt<.34){X.save();X.lineCap='round';for(const [lw,col] of [[11,'#ff3fb455'],[6,'#9ff6ffaa'],[2.5,'#fff']]){X.strokeStyle=col;X.lineWidth=lw;X.beginPath();X.moveTo(o.tv[0]+10,o.tv[1]);X.quadraticCurveTo(o.hf[0]*.45,o.hf[1]-62+(P.mt-.1)*420,o.hf[0]-14,o.hf[1]);X.stroke()}X.restore()}
  if(P.move==='halt'){const al=clamp((.74-P.mt)/.16,0,1),grow=ease(clamp(P.mt/.14,0,1));
    for(let k=2;k>=0;k--){const a=signAngle(Math.max(0,P.mt-k*.022)),d=128*grow,px=10+Math.cos(a)*30,py=-68+Math.sin(a)*30,ex=10+Math.cos(a)*d,ey=-68+Math.sin(a)*d;
      X.save();X.globalAlpha=al*(k?.22/k:1);X.lineCap='round';X.strokeStyle='#2a2630';X.lineWidth=9;X.beginPath();X.moveTo(px,py);X.lineTo(ex,ey);X.stroke();X.strokeStyle='#b9b4be';X.lineWidth=4;X.stroke();X.restore();
      spr('whacksign',ex,ey,98*grow+1,a+Math.PI/2,1,1,al*(k?.22/k:1))}}
  if(P.move==='glass'){const a=glassAngle(P.mt),grow=ease(clamp(P.mt/.16,0,1)),al=clamp((.68-P.mt)/.14,0,1),d=108;
    for(let k=2;k>=0;k--){const aa=glassAngle(Math.max(0,P.mt-k*.025));spr('hourglass',6+Math.cos(aa)*d,-66+Math.sin(aa)*d,92*grow+1,aa+Math.PI/2,1,1,al*(k?.25/k:1))}}
  if(held)drawHeldCone(held,fl);
  if(P.move==='skyface'){X.save();drawSkyClouds();X.restore()}
  drawHeldLamp(o);
  drawBalloon(o);
  dr('handF',o.hf,45);
  X.restore();
}

Object.assign(MOVES,{
 shoe:{name:'Heel Delivery',dur:.46,cancel:.26,anim:'shoekick',hits:[],next:{},act:{t:.08,id:'shoe'},kickoff:1},
 barge:{name:'Coming Through',dur:.74,cancel:.64,anim:'barge',hits:[],next:{},barge:[.13,.5,800],invuln:.5},
 cjab:{name:'Cone Poke',dur:.40,cancel:.19,lunge:240,anim:'conejab',hits:[H_(.09,82,-70,140,90,8,30,0,{stun:.85,stop:.11,snd:'heel'})],next:{heavy:'cboom',special:'craise'}},
 cboom:{name:'Cone Bloom',dur:.84,cancel:.5,anim:'conebloom',hits:[H_(.31,130,-80,260,220,24,740,-480,{big:1,stop:.2,launch:1,snd:'heavy',stun:1.4})],next:{},dir:{'^light':'boom1'}},
 craise:{name:'Hold That Thought',dur:.44,cancel:.23,lunge:60,anim:'coneraise',hits:[H_(.11,66,-105,140,175,8,15,-440,{launch:1,stun:1.2,stop:.1,snd:'heel'})],next:{},dir:{'<light':'call2'}},
 call2:{name:'Call Back',dur:.9,cancel:.48,anim:'phone',hits:[],next:{special:'catslam'},act:{t:.16,id:'cat2'},invuln:.5},
 catslam:{name:'Cat Drop',dur:.74,cancel:.58,anim:'command',hits:[],next:{},act:{t:.02,id:'catslam'},invuln:.4},
});
MOVES.l1.next.special='cjab';MOVES.fl.next.special='cjab';

const liveCat=()=>G.summons.find(s=>s.id==='cat2'&&!s.done&&s.phase!=='slam'&&s.al>.25);
const shoeOut=()=>G.summons.some(s=>s.id==='shoe'&&!s.done);

function specialMotion(chain){
  if(chain==='halt'||chain==='catslam'||chain==='lamp2'||chain==='backkick')return null;
  let id=null;
  if(motion(['F','D','F']))id='pillow';
  else if(!shoeOut()&&motion(['D','F']))id='shoe';

  else if(!P.ground&&IN.dirs.length>1&&IN.dirs[IN.dirs.length-2].d==='down'&&motion(['D','B'])&&saveTarget())id='savekick';
  else if(motion(['U','B']))id='barge';
  else if(motion(['B','F','U']))id='skyface';
  else if(motion(['D','U']))id='bubbles';
  if(id){P.face=motion.face;IN.dirs.length=0;return id}

  if(adReady())return 'ads';
  if(upHeld())return 'skys';
  if(isDown('down')&&P.ground)return 'digs';
  return null;
}

function kickBounce(){
  const n=P.airUsed.shoeKick||0;P.airUsed.shoeKick=n+1;
  P.vy=[-450,-400,-300,-170][Math.min(n,3)];P.ground=false;P.vx=-P.face*50;P.cone.vy+=90;
  if(!P.jumps)P.jumps=n<2?1:0;
  fx({k:'ring',x:P.x,y:P.y,r:48,flat:1,col:'#ff7ad9',life:.3});dust(P.x,P.y,4);
}
function bargeUpdate(m,old){
  const [from,to,speed]=m.barge,f=P.face;
  if(P.mt<from){P.vx*=.6;P.vy=Math.min(P.vy,0)*.3;return}
  if(P.mt>=to){if(old<to)P.vx*=.35;return}
  if(old<from){sfx('rev');sfx('bigswish');dust(P.x,P.y,10)}
  P.vx=f*speed;P.vy=0;
  if(Math.floor(P.mt/.045)!==Math.floor(old/.045))afterimage();
  fx({k:'line',x:P.x-f*30,y:P.y-R(15,110),x2:P.x-f*R(90,150),y2:P.y-R(15,110),w:R(2,6),col:PAL[Math.floor(R(0,5))],life:.14});
  const touching=G.enemies.filter(e=>!e.dead&&e.spawnT<=0&&(e.x-P.x)*f>-24&&Math.abs(e.x-P.x-f*34)<e.w/2+38&&Math.abs((e.y-e.h/2)-(P.y-62))<e.h/2+52);
  const wall=f>0?P.x>=G.area.w-40:P.x<=40;
  if(!touching.length&&!wall)return;
  for(const e of touching)hitEnemy(e,{dmg:18,kx:f*430,ky:-500,stun:1.05,stop:.13,big:1,launch:1,snd:'heavy',id:'barge'});
  const ix=P.x+f*52,iy=P.y-66;spark(ix,iy,true);fx({k:'ring',x:ix,y:iy,r:120,col:'#ffe56b',life:.35});shake=Math.max(shake,13);sfx('heavy');
  word(P.x,P.y-165,wall&&!touching.length?'BONK':'BOING!','#ffe56b',34);

  P.last={id:'barge',at:G.time,mt:P.mt};P.move=null;P.state='free';P.vx=-f*250;P.vy=-600;P.ground=false;P.jumps=1;P.airDash=1;P.airUsed={};P.inv=Math.max(P.inv,.3);P.bounced=.5;
}

function conePose(){
  const t=P.mt,id=P.move,mix=(a,b,k)=>a+(b-a)*k,E=(a,d)=>ease(clamp((t-a)/d,0,1));
  const head={x:-3,y:-93,rot:-.05,s:1};
  const go=(a,b,k)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),rot:mix(a.rot,b.rot,k),s:mix(a.s,b.s,k)});
  const out={x:50,y:-70,rot:Math.PI/2,s:1.2};
  if(id==='cjab'){if(t<.05)return go(head,{x:4,y:-74,rot:Math.PI/2,s:1.1},E(0,.05));const jab={...out,x:out.x+22*(1-E(.12,.1))};return go(go({x:4,y:-74,rot:Math.PI/2,s:1.1},jab,E(.05,.04)),head,E(.29,.1))}
  if(id==='cboom'){
    let s=1.2,j=0;
    if(t>.1&&t<.31){const swell=(t-.1)/.21;s=1.2+.75*swell+Math.abs(Math.sin(t*48))*.35*swell;j=R(-3,3)*swell}
    else if(t>=.31&&t<.37)s=mix(1.9,5,E(.31,.045));
    else if(t>=.37)s=mix(5,4.3,E(.37,.05))+Math.sin(t*40)*.12*clamp((.56-t)/.18,0,1);
    if(t>.56)s=mix(s,1,E(.56,.14));
    return go({x:out.x+j,y:out.y+j,rot:out.rot,s},head,E(.66,.15));
  }
  if(id==='craise'){const up={x:30,y:-112,rot:.06,s:1.5};return go(go(out,up,E(.02,.1)),head,E(.3,.13))}
  const c5=cone5(t,head,go,E)||cone7(t,head,go,E);if(c5)return c5;
  if(id==='call2'&&t<.14)return go({x:30,y:-112,rot:.06,s:1.5},head,E(0,.14));
  return null;
}
function drawHeldCone(c,fl){
  const i=IMG.cone;if(!i||!i.width)return;const w=39*c.s,h=w*i.height/i.width;
  const cx=c.x+Math.sin(c.rot)*h*.46,cy=c.y-Math.cos(c.rot)*h*.46;
  if(c.s>2){X.save();X.globalAlpha=.22;for(const k of[1.1,1.2])spr('cone',c.x+Math.sin(c.rot)*h*.46*k,c.y-Math.cos(c.rot)*h*.46*k,w*k,c.rot);X.restore()}
  part('cone',cx,cy,w,c.rot,fl);
}

function shoeSpawn(s){
  const f=P.face,sx=P.x+f*42,sy=P.y-34;
  let best=null,bd=620;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=(e.x-P.x)*f;if(d>-30&&d<bd&&Math.abs((e.y-e.h/2)-sy)<330){bd=d;best=e}}
  const tx=best?best.x:sx+f*600,ty=best?best.y-best.h/2:sy+(P.ground?-10:90),a=Math.atan2(ty-sy,tx-sx),v=1150;
  Object.assign(s,{x:sx,y:sy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,target:best,back:0,rot:0,trail:[],hit:new Set()});
}
function shoeStep(s,dt){
  const f=s.f;
  if(!s.back){
    if(s.target&&!s.target.dead){const a=Math.atan2(s.target.y-s.target.h/2-s.y,s.target.x-s.x);s.vx=Math.cos(a)*1150;s.vy=Math.sin(a)*1150}
    const ox=s.x,oy=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=dt*26*f;
    let got=null;for(let k=1;k<=3&&!got;k++){const x=lerp(ox,s.x,k/3),y=lerp(oy,s.y,k/3);got=G.enemies.find(e=>!e.dead&&e.spawnT<=0&&Math.abs(e.x-x)<e.w/2+18&&Math.abs((e.y-e.h/2)-y)<e.h/2+18)}
    if(got){hitEnemy(got,{dmg:9,kx:f*45,ky:got.air?-230:0,stun:1.25,stop:.1,snd:'heel',id:'shoe'});word(got.x,got.y-got.h-22,'STUNNED','#ffe56b',22);got.dizzy=1.25;s.back=.001;s.bx=got.x-f*got.w*.4;s.by=got.y-got.h/2}
    for(const q of G.shots)if(!q.friend&&Math.hypot(q.x-s.x,q.y-s.y)<q.r+28){q.friend=1;q.vx=f*620;q.vy*=.15;q.g=0;q.dmg=18;q.life=3;sfx('reflect');spark(q.x,q.y);bonus('RETURN TO SENDER',250,10,.3)}
    if(!got&&(s.t>.55||s.y>FLOOR-8||s.x<0||s.x>G.area.w)){s.back=.001;s.bx=s.x;s.by=Math.min(s.y,FLOOR-14)}
  }else{
    s.back+=dt;const u=clamp(s.back/.27,0,1),hx=P.x+P.face*16,hy=P.y-14;
    s.x=bez(s.bx,(s.bx+hx)/2,hx,u);s.y=bez(s.by,Math.min(s.by,hy)-120,hy,u);s.rot-=dt*20*f;
    if(u>=1){s.done=true;fx({k:'twinkle',x:hx,y:hy,vx:0,vy:0,r:14,col:'#fff',life:.2});sfx('tock')}
  }
  s.trail.push([s.x,s.y,s.rot]);if(s.trail.length>5)s.trail.shift();
}

function cat2Spawn(s){
  const f=P.face;let t=null,bd=520;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=Math.abs(e.x-P.x);if(d<bd){bd=d;t=e}}
  const tx=t?t.x:P.x+f*200,ty=t?t.y-t.h/2:P.y-70;
  Object.assign(s,{phase:'in',pt:0,target:t,tx,ty,x:tx+f*W*.55,y:ty-40,sx:tx+f*W*.55,sy:ty-40,al:1,rot:0,want:false,trail:[]});sfx('meow');
}
function cat2Step(s,dt){
  s.pt+=dt;const f=s.f,t=s.target;
  const track=()=>{if(t&&!t.dead){s.tx=t.x;s.ty=t.y-t.h/2}};
  const phase=p=>{s.phase=p;s.pt=0;s.sx=s.x;s.sy=s.y};
  if(s.phase==='in'){
    track();const u=clamp(s.pt/.26,0,1);s.x=lerp(s.sx,s.tx+f*20,u);s.y=lerp(s.sy,s.ty,u)-Math.sin(u*Math.PI)*34;s.rot=0;
    if(u>=1){areaHit(new Set(),s.tx,s.ty,150,170,{dmg:14,kx:-f*60,ky:-430,stun:1.35,stop:.12,id:'call2'});word(s.tx,s.ty-96,'BOP','#9ff6ff',32);spark(s.tx,s.ty,true);phase('bounce')}
  }else if(s.phase==='bounce'){
    const u=clamp(s.pt/.4,0,1);s.x=lerp(s.sx,s.sx+f*125,ease(u));s.y=s.sy-Math.sin(u*Math.PI*.62)*125;s.rot=f*u*TAU;
    if(u>=1){phase('hang');s.rot=0}
  }else if(s.phase==='hang'){
    s.y=s.sy+Math.sin(s.pt*9)*5;
    if(s.pt>.5)s.al=clamp(1-(s.pt-.5)/.5,0,1);
    if(s.al<=0)s.done=true;
  }else{
    if(s.pt<.2){track();const u=ease(s.pt/.2);s.x=lerp(s.sx,s.tx,u);s.y=lerp(s.sy,Math.min(s.ty-190,FLOOR-260),u);s.rot=-f*u*TAU;s.al=1}
    else if(s.pt<.31){if(!s.ax){s.ax=s.x;s.ay=s.y;sfx('meow');sfx('bigswish')}const u=(s.pt-.2)/.11;s.x=s.ax;s.y=lerp(s.ay,FLOOR-46,u*u);s.rot=0;
      areaHit(s.hit,s.x,s.y,150,150,{dmg:32,kx:f*70,ky:960,spike:1,stun:1.2,stop:.18,id:'catslam'})}
    else{if(!s.landed){s.landed=1;s.y=FLOOR-40;areaHit(s.hit,s.x,FLOOR-60,230,130,{dmg:16,kx:f*190,ky:-460,id:'catslam'});shake=22;flash=.25;flashCol='#fff';sfx('heavy');dust(s.x,FLOOR,22);fx({k:'ring',x:s.x,y:FLOOR,r:190,flat:1,col:'#ffe56b',life:.5});word(s.x,FLOOR-170,'MEOW.','#ffe56b',52)}
      s.al=clamp(1-(s.pt-.55)/.3,0,1);if(s.pt>.85)s.done=true}
  }
  s.trail.push([s.x,s.y]);if(s.trail.length>4)s.trail.shift();
  if(s.phase!=='hang'&&Math.random()<.7)fx({k:'twinkle',x:s.x+R(-40,40),y:s.y+R(-40,40),vx:0,vy:0,r:R(5,10),col:PAL[Math.floor(R(0,5))],life:.28});
}
function catDrop(){const c=G.summons.find(s=>s.id==='cat2'&&!s.done&&s.phase!=='slam');if(c)c.want=true}
function drawNewSummon(s){
  if(s.id==='shoe'){s.trail.forEach(([x,y,r],i)=>{const last=i===s.trail.length-1;spr('shoeF',x,y,50,r,s.f,1,last?1:(i+1)*.09)})}
  if(s.id==='cat2'){

    const sq=s.landed?1+Math.max(0,.2-(s.pt-.31))*1.6:1,tilt=s.phase==='slam'&&s.pt>.2&&!s.landed?-s.f*1.15:s.rot;
    if(s.phase!=='hang')s.trail.forEach(([x,y],i)=>{if(i<s.trail.length-1)spr('cat',x,y,100,tilt,-s.f,1,(i+1)*.08*s.al)});
    spr('cat',s.x,s.y+(s.landed?12:0),100*sq,tilt,-s.f,1/(sq*sq),s.al);
  }
}

const ETYPE={
 smile:{hp:70,w:62,h:105,spd:135,weight:1,col:'#ffe56b'},
 bust:{hp:85,w:70,h:140,spd:80,weight:1.12,col:'#d9d6cf'},
 eye:{hp:50,w:92,h:84,spd:100,weight:.85,fly:1,hover:165,col:'#9ff6ff'},
 ghost:{hp:55,w:60,h:105,spd:75,weight:.75,fly:1,hover:105,col:'#e8e4ff'},
 maw:{hp:45,w:70,h:70,spd:170,weight:.9,col:'#ff7a9c'},
 jelly:{hp:40,w:55,h:100,spd:55,weight:.7,fly:1,hover:200,col:'#8fb4ff'},
 host:{hp:950,w:150,h:215,spd:95,weight:1.5,boss:1,col:'#fff'},
 car:{hp:65,w:105,h:56,spd:95,weight:1.05,col:'#ff5a4d'},
 plush:{hp:48,w:62,h:80,spd:150,weight:.82,col:'#c9a2ff'},
 disco:{hp:60,w:76,h:80,spd:90,weight:.95,fly:1,hover:185,col:'#dfe8ff'},
 dummy:{hp:9999,w:62,h:105,spd:0,weight:1,col:'#ffe56b'}
};
function makeEnemy(type,x,opts={}){
  const d=ETYPE[type];
  return Object.assign({type,x,y:d.fly?FLOOR-d.hover+d.h/2:FLOOR,vx:0,vy:0,face:-1,hp:d.hp,max:d.hp,w:d.w,h:d.h,d,t:R(0,9),ai:'idle',at:0,cd:R(.8,2),stun:0,juggle:0,flashT:0,chaseT:0,spawnT:.7,dead:false,air:false,poise:0,down:0,wall:0,struck:false,squash:0},opts);
}
function hitEnemy(e,h){
  if(e.dead||e.ghost>0)return;
  if(e.d.prop){motelWhack(e,h);return}
  if(e.mounted){e.mounted=false;e.air=true;e.vy=-200}
  const boss=e.d.boss,wasAir=e.air||!!e.d.fly;
  let dmg=h.dmg;
  e.hp-=dmg;e.hitN=(e.hitN||0)+1;e.flashT=.09;e.squash=1;e.chaseT=0;
  let launched=true;
  if(e.d.armor&&e.stun<=0){

    e.poise+=dmg*(h.big?1.35:1)*(e.ai==='fix'?2:1);e.poiseT=2.2;
    if(e.poise<e.d.armor){launched=false;if(!(e.clankT>0)){e.clankT=.4;sfx('clank');word(e.x+R(-20,20),e.y-e.h-22,'ARMOUR','#b9b4be',18)}}
    else{e.poise=0;word(e.x,e.y-e.h-24,isRemake(e)?'WRONG!':e.type==='dancer'?'OFF BEAT!':e.type==='chrome'?'DENTED!':'TIPPED!','#ffe56b',28);sfx('full');if(isRemake(e))rmBreak(e);h={...h,stun:Math.max(h.stun||0,1.35),launch:h.launch,ky:Math.min(h.ky||0,-260)}}
  }
  if(boss){
    e.poise+=dmg;
    if(e.stun<=0&&e.poise<130){launched=false}
    else if(e.stun<=0){e.poise=0;e.stun=2.2;e.vy=-420;e.air=true;e.ai='idle';word(e.x,e.y-e.h-20,'SIGNAL BROKEN!','#ffe56b',34);sfx('full');flash=.3;flashCol='#fff'}
  }
  if(launched){
    if(!boss&&launched){e.stun=Math.max(h.stun||0,.25);e.ai='idle';e.at=0;e.patient=null;e.countering=0}
    const airborne=e.air||h.launch||h.ky<-100;
    const decay=Math.max(0,e.juggle-14)*28;
    e.vx=h.kx/e.d.weight;
    if(h.spike){e.vy=Math.max(500,h.ky)}
    else if(h.ky<0)e.vy=h.ky/(h.launch?e.d.weight:1)+decay;
    else if(airborne)e.vy=-210/e.d.weight+decay;
    if(airborne){e.air=true;e.juggle++}
    if(h.spike){e.spiked=true;e.bounceUp=h.bounce||0}
    if(e.type==='dummy'){e.vx*=.6}
  }
  if(h.id==='pillow')pillowHit(e);
  if(h.chase){e.chaseT=boss&&!launched?0:.62;if(e.chaseT){e.wall=0;word(P.x,P.y-150,'DASH to chase!','#ffe56b',24)}}
  const ix=e.x-(h.kx>=0?1:-1)*e.w*.22,iy=e.y-e.h*.55+R(-16,16);
  impactFx(ix,iy,h);sfx(h.snd||'hit',R(.9,1.15));
  hitstop=Math.max(hitstop,h.stop||0);shake=Math.max(shake,h.big?11:3);
  if(h.big){flash=Math.max(flash,.12);flashCol='#fff'}
  fx({k:'word',x:e.x+R(-24,24),y:e.y-e.h-4,s:''+Math.round(dmg),col:h.big?'#ffe56b':'#fff',size:h.big?30:20,life:.55});
  G.combo++;G.comboT=2.2;G.best=Math.max(G.best,G.combo);
  style(dmg*.65+2,h.id);styleHit(e,h,wasAir);
  P.meter=Math.min(100,P.meter+(ULT_IDS.has(h.id)?0:dmg*.32*(1+G.rank*.07)));
  trialEvent(h.id);
  if(e.hp<=0&&e.type!=='dummy')killEnemy(e);
}
function killEnemy(e){
  if(e.air&&!e.d.fly)bonus('AIR FINISH',300,10,.3);
  e.dead=true;sfx('die');if(isRemake(e))rmDie(e);if(e.type==='teapot'||e.type==='maiden'||e.type==='warden')sfx('porcelain');if(e.type==='splasher'||e.type==='nimbus')sfx('splash');G.kills++;countKill(e);stars(e.x,e.y-e.h/2,22);spark(e.x,e.y-e.h/2,true);
  for(const [k,x,y,w] of enemyParts(e))G.debris.push({k,fl:e.mz&&e.mz.y,x:e.x+x*e.face,y:e.y+y,w,rot:0,vx:R(-260,260)+e.vx*.3,vy:R(-620,-180),vr:R(-11,11),t:0});
  if(Math.random()<.45||e.d.boss)G.pickups.push({x:e.x,fl:e.mz&&e.mz.y,y:e.y-e.h/2,vy:-300,t:0});
  if(e.d.boss){slowmo=2;shake=24;flash=1;flashCol='#fff';glitch=1.4;G.shots=[];G.drops=[];G.hazards=[];for(const o of G.enemies)if(!o.dead&&o!==e){o.dead=true;stars(o.x,o.y-o.h/2,10)}}
}

function enemyParts(e){
  if(e.d.trail)return trailParts(e);
  if(e.d.motel)return motelParts(e);
  if(isRemake(e)){const l=rmParts(e);return e.dead?l.filter(p=>p[0]!==e.rm.look.head&&!/rmEye|rmMouth/.test(p[0])):l}
  const t=e.t,a=e.at,hurt=e.stun>0,s=Math.sin;
  switch(e.type){
    case'dummy':case'smile':{
      const walk=Math.abs(e.vx)>20&&!hurt&&!e.air,w=t*11;
      let hf=[38,-52+s(t*4)*5,-.2],hb=[-36,-54+s(t*4+2)*5,.2],ff=[18,-13,0],fb=[-20,-13,0],hd=[0,-80+s(t*4+1)*4,s(t*2)*.08];
      if(walk){ff=[10+Math.cos(w)*22,-13-Math.max(0,s(w))*15,-s(w)*.3];fb=[-10-Math.cos(w)*22,-13-Math.max(0,-s(w))*15,s(w)*.3]}
      if(e.ai==='wind'){const j=R(-3,3);if(e.atk==='slap'){hf=[-26+j,-104,-1.7];hb=[-44,-70,.6];hd[2]=-.2}else{ff=[-24+j,-30,.7];hd=[-8,-76,-.25]}}
      if(e.ai==='strike'){if(e.atk==='slap'){hf=[78,-52,.5];hb=[56,-72,-.3];hd=[12,-76,.25]}else{ff=[76,-44,-.35];hd=[-10,-74,-.3];hf=[-30,-60,.8]}}
      if(hurt){hf=[44+R(-3,3),-96,-1.3];hb=[-46,-92,1.3];ff=[26,-30,-.6];fb=[-22,-20,.5];hd=[-6,-80,-.45]}
      return[['sHandL',hb[0],hb[1],34,hb[2]],['sShoeL',fb[0],fb[1],50,fb[2],-1],['smile',hd[0],hd[1],62,hd[2]],['sShoeR',ff[0],ff[1],50,ff[2],-1],['sHandR',hf[0],hf[1],e.ai==='strike'&&e.atk==='slap'?58:38,hf[2]]]}
    case'bust':{
      const walk=Math.abs(e.vx)>15&&!hurt,w=t*8;
      let by=-98+s(t*2.4)*4,br=s(t*1.7)*.05,bx=0;
      if(e.ai==='wind'){br=-.25;bx=-8+R(-2,2)}if(e.ai==='strike'){br=.22;bx=12}
      if(hurt){br=-.4;by+=6}
      return bustLook(e,[['legL',-17+(walk?Math.cos(w)*13:0),-26-(walk?Math.max(0,s(w))*10:0),22,hurt?.6:walk?s(w)*.3:0],['legR',17-(walk?Math.cos(w)*13:0),-26-(walk?Math.max(0,-s(w))*10:0),22,hurt?-.5:walk?-s(w)*.3:0],['bust',bx,by,78,br,-1]])}
    case'eye':{
      const open=e.ai==='strike'||(e.ai==='wind'&&a>.42)||hurt;
      const j=e.ai==='wind'?R(-3,3):0;
      return eyeWings(e,[['eye',j,-62+s(t*3)*3,96,hurt?s(t*30)*.2:s(t*1.3)*.06],[open?'mouthO':'mouthC',j,-14+s(t*3-1.4)*5+(open?5:0),open?46:62,open&&e.ai==='wind'?R(-.08,.08):0]])}
    case'ghost':return[['ghost',0,-54,74,s(t*2)*.1+(e.ai==='strike'?.4:0)+(hurt?-.4:0)]];
    case'maw':{const open=e.ai==='wind'?1.22:e.ai==='strike'?1+Math.abs(s(t*24))*.2:1;return[['fang',0,-36,76*open,hurt?s(t*26)*.4:e.air?e.vx*.001:s(t*6)*.12]]}
    case'car':{const rev=e.ai==='wind';return[['redcar',rev?R(-3,3):0,-29+(Math.abs(e.vx)>20?Math.sin(t*30)*1.5:0),118,hurt?s(t*20)*.2:rev?-.1:e.ai==='strike'?.05:0]]}
    case'plush':return[['plush',e.ai==='wind'?R(-4,4):0,-42,70*(e.ai==='strike'?1.15:1),hurt?s(t*22)*.5:e.air?e.vx*.0012:s(t*5)*.14]];
    case'disco':return[['disco',e.ai==='wind'?R(-4,4):0,-40,84*(e.ai==='wind'?1+Math.min(.2,a*.25):1),e.ai==='strike'?a*14:s(t*1.4)*.2]];
    case'jelly':return[['jelly',0,-52,66,s(t*1.5)*.15]];
    case'host':{
      const j=e.ai==='wind'?R(-5,5):R(-1.5,1.5);
      return hostArms(e,[['host',j,-110+s(t*1.8)*7,185,hurt?-.2:s(t)*.03,-1],['handB',-112+s(t*2)*10,-90+s(t*2.6)*16,70,s(t*3)*.3],['handF',108-s(t*2)*10,e.ai==='strike'?-40:-108+s(t*2.2+2)*16,70,e.ai==='wind'?-1.4:s(t*2.4)*.3]])}
  }
  return poolParts(e);
}
function drawEnemy(e){
  X.save();
  if(!e.dead&&!e.mounted){X.globalAlpha=.28;X.fillStyle='#16061f';X.beginPath();X.ellipse(e.x,FLOOR+3,e.w*.55*clamp(1-(FLOOR-e.y)/420,.3,1),7,0,0,TAU);X.fill();X.globalAlpha=1}
  if(e.spawnT>0){const p=1-e.spawnT/.7,cy=e.y-e.h/2;spr('spiral',e.x,cy,e.h*1.15*Math.sin(Math.min(1,p*1.2)*Math.PI*.6),e.t*12,1,1,.85);X.globalAlpha=clamp((p-.45)*2,0,1)}
  X.translate(e.x,e.y);
  if(e.type==='splasher'&&e.spawnT<=0){X.save();X.fillStyle='#0b6fb8';X.globalAlpha=.5;X.beginPath();X.ellipse(0,e.air?-34:-17,38,e.air?30:19,0,0,TAU);X.fill();X.restore()}
  const sq=e.squash*.16;X.scale(e.face*(1+sq),1-sq);
  if(e.air&&e.stun>0&&!e.d.boss){X.translate(0,-e.h/2);X.rotate(clamp(e.vx*e.face*.0007+Math.sin(e.t*9)*.18,-.8,.8));X.translate(0,e.h/2)}
  if(e.type==='ghost')X.globalAlpha*=e.ai==='idle'&&e.stun<=0?.72+Math.sin(e.t*3)*.18:1;
  const fl=e.flashT>0?'#fff':e.ai==='wind'&&Math.floor(e.at*14)%2?'#ff4d8d':null;
  cityUnder(e);
  if(isRemake(e))rmDraw(e,fl);
  else if(e.d.proc){wonderDraw(e,null);if(fl){X.save();X.globalAlpha*=.68;wonderDraw(e,fl);X.restore()}}
  else for(const [k,x,y,w,r,m] of enemyParts(e))part(k,x,y,w,r||0,fl,m||1,1);
  if(e.d.motel)motelFoeOver(e);if(e.d.trail)trailFoeOver(e);
  X.restore();
  if(e.type==='warden')wardGlow(e);
  if(e.dizzy>0&&e.stun>0){X.save();X.fillStyle='#ffe56b';for(let i=0;i<3;i++){const a=e.t*8+i*TAU/3;star(e.x+Math.cos(a)*26,e.y-e.h-2+Math.sin(a)*7,7,3,5,a);X.fill()}X.restore()}
  if(e.ai==='wind'){X.save();X.font='36px "VT323",monospace';X.textAlign='center';X.fillStyle='#000';X.fillText('!',e.x+2,e.y-e.h-14);X.fillStyle='#ff4d8d';X.fillText('!',e.x,e.y-e.h-16);X.restore()}
  if(e.chaseT>0){const cy=e.y-e.h/2;X.save();X.strokeStyle='#ffe56b';X.lineWidth=3;star(e.x,cy,e.h*.5+e.chaseT*55,e.h*.38+e.chaseT*55,6,e.t*5);X.stroke();X.font='24px "VT323",monospace';X.textAlign='center';X.fillStyle='#ffe56b';X.fillText('▶ DASH ◀',e.x,cy-e.h*.62-20);X.restore()}
  if(e.d.armor&&e.spawnT<=0&&e.stun<=0){X.fillStyle='#0008';X.fillRect(e.x-27,e.y-e.h-4,54,4);X.fillStyle='#ffe56b';X.fillRect(e.x-26,e.y-e.h-3,52*Math.min(1,(e.poise||0)/e.d.armor),2)}
  if(!e.d.boss&&!e.d.prop&&e.type!=='dummy'&&e.hp<e.max&&e.spawnT<=0){X.fillStyle='#0008';X.fillRect(e.x-27,e.y-e.h-10,54,5);X.fillStyle=e.d.col;X.fillRect(e.x-26,e.y-e.h-9,52*Math.max(0,e.hp/e.max),3)}
}
function shoot(e,k,ox,oy,speed,w,r,dmg,g=0){
  const sx=e.x+ox*e.face,sy=e.y+oy,tx=P.x,ty=P.y-62;
  const tm=Math.max(.25,Math.abs(tx-sx)/speed);
  let vx,vy;
  if(g){vx=(tx-sx)/tm;vy=(ty-sy)/tm-g*tm/2}else{const a=Math.atan2(ty-sy,tx-sx);vx=Math.cos(a)*speed;vy=Math.sin(a)*speed}
  G.shots.push({k,x:sx,y:sy,vx,vy,g,w,r,dmg,life:4,spin:k==='tooth'?9*e.face:5,rot:0});sfx('shoot');
}
function melee(e,reach,top,dmg){
  const a=e.th||(e.th={});a.last=G.time;
  const dx=(P.x-e.x)*e.face,dy=Math.abs((P.y-55)-(e.y-e.h/2));
  threat(a,dx>-34&&dx<reach&&dy<top,dx>-58&&dx<reach+30&&dy<top+24,dmg,e.x);
}
function think(e,dt){
  const dx=P.x-e.x,ad=Math.abs(dx),d=e.d;
  const busy=G.enemies.filter(o=>!o.dead&&o!==e&&(o.ai==='wind'||o.ai==='strike')).length;
  const may=busy<(G.endless?endlessTune(Math.max(1,G.endless.wave)).attackers:G.areaI>2?3:2)&&e.cd<=0&&P.state!=='dead'&&ad<720;
  const go=a=>{e.ai=a;e.at=0;if(a==='wind'){e.th=null;sfx('warn')}};
  const face=()=>{if(ad>6)e.face=dx>0?1:-1};
  const move=(v)=>{e.vx=lerp(e.vx,v,1-Math.pow(.01,dt))};
  const hover=(h)=>{const ty=FLOOR-h+e.h/2+Math.sin(e.t*2)*14;e.vy=lerp(e.vy,clamp((ty-e.y)*2.4,-190,190),1-Math.pow(.02,dt))};
  e.cd-=dt;e.at+=dt;
  if(MOTEL_AI[e.type]){MOTEL_AI[e.type](e,dt,{dx,ad,d,may,go,face,move,hover});return}
  switch(e.type){
    case'smile':
      if(e.ai==='idle'){face();const want=may?62:150;move(ad>want+10?Math.sign(dx)*d.spd:ad<want-40?-Math.sign(dx)*70:0);if(may&&ad<105&&P.y>e.y-150){e.atk=Math.random()<.55?'slap':'kick';go('wind')}else if(may&&ad>170&&ad<320&&Math.random()<dt*.8){e.atk='jump';go('wind')}}
      else if(e.ai==='wind'){move(0);if(e.at>.48){go('strike');if(e.atk==='jump'){e.vy=-520;e.vx=clamp(dx*1.4,-420,420);e.air=true;e.atk='kick';e.jk=1}else e.vx=e.face*(e.atk==='kick'?310:190);sfx('swish',.7)}}
      else if(e.ai==='strike'){if(!e.jk)e.vx*=Math.pow(.02,dt);if(e.at<(e.jk?.8:.2))melee(e,98,76,e.atk==='kick'?10:8);if(e.at>(e.jk?.85:.36)){e.jk=0;go('idle');e.cd=R(1,2.2)}}
      break;
    case'bust':
      if(e.ai==='idle'){face();move(ad<230?-Math.sign(dx)*d.spd:ad>400?Math.sign(dx)*d.spd:0);if(may&&ad<600)go('wind')}
      else if(e.ai==='wind'){move(0);if(e.at>.65){go('strike');e.n=0}}
      else if(e.ai==='strike'){move(0);const n=G.areaI>0?3:2;if(e.n<n&&e.at>e.n*.2){face();shoot(e,'tooth',36,-96+(e.n%2)*14,390,26,13,9,e.n===1?420:0);e.n++}if(e.at>.75){go('idle');e.cd=R(1.6,2.8)}}
      break;
    case'eye':
      if(e.ai==='idle'){face();hover(d.hover);move(ad<200?-Math.sign(dx)*d.spd:ad>330?Math.sign(dx)*d.spd:Math.sin(e.t)*40);if(may&&ad<520)go('wind')}
      else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);if(e.at>.72){go('strike');face();shoot(e,'pellet',24,-10,350,27,12,8)}}
      else if(e.ai==='strike'){if(e.at>.42){go('idle');e.cd=R(1.4,2.6)}}
      break;
    case'ghost':
      if(e.ai==='idle'){face();hover(d.hover);move(Math.sign(dx)*d.spd);if(may&&ad<250)go('wind')}
      else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);if(e.at>.6){go('strike');const a=Math.atan2(P.y-e.y,dx);e.vx=Math.cos(a)*520;e.vy=Math.sin(a)*330;sfx('dash')}}
      else if(e.ai==='strike'){melee(e,60,70,10);if(e.at>.55){go('idle');e.cd=R(1.8,3)}}
      break;
    case'car':
      if(e.ai==='idle'){face();move(ad<230?-Math.sign(dx)*d.spd:ad>380?Math.sign(dx)*d.spd:0);if(may&&ad<520&&P.y>FLOOR-90)go('wind')}
      else if(e.ai==='wind'){move(0);if(Math.random()<dt*25)dust(e.x-e.face*55,e.y,1);if(e.at>.75){go('strike');e.vx=e.face*640;sfx('rev')}}
      else if(e.ai==='strike'){e.vx=e.face*640*(e.at>.55?Math.max(0,1-(e.at-.55)*4):1);if(Math.random()<dt*30)dust(e.x-e.face*55,e.y,1);if(e.at<.65)melee(e,70,52,12);if(e.at>.85){go('idle');e.cd=R(1.8,3)}}
      break;
    case'disco':
      if(e.ai==='idle'){face();hover(d.hover);move(ad<180?-Math.sign(dx)*d.spd:ad>300?Math.sign(dx)*d.spd:Math.sin(e.t*.8)*60);if(may&&ad<480)go('wind')}
      else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);if(Math.random()<dt*20)stars(e.x,e.y-40,1);if(e.at>.8){go('strike');const base=Math.atan2(P.y-62-(e.y-40),dx);for(const o of[-.38,0,.38])G.shots.push({k:'chrome',x:e.x,y:e.y-40,vx:Math.cos(base+o)*300,vy:Math.sin(base+o)*300,g:0,w:34,r:11,dmg:7,life:3.5,spin:8,rot:0});sfx('reflect')}}
      else if(e.ai==='strike'){if(e.at>.5){go('idle');e.cd=R(1.8,3)}}
      break;
    case'plush':
    case'maw':
      if(e.ai==='idle'){face();if(!e.air)e.vx*=.8;if(may&&ad<200&&!e.air&&e.at>.1)go('wind');else if(!e.air&&e.at>.28){e.air=true;e.vy=-R(300,430);e.vx=e.face*(ad>70?d.spd:-60);e.at=0}}
      else if(e.ai==='wind'){e.vx*=.8;if(e.at>.5){go('strike');e.vy=-390;e.vx=clamp(dx*2,-430,430);e.air=true}}
      else if(e.ai==='strike'){melee(e,55,65,11);if(e.at>.65){go('idle');sfx('chomp');e.cd=R(1.2,2.4)}}
      break;
    case'jelly':
      if(e.ai==='idle'){face();hover(d.hover);move(Math.sign(dx)*d.spd);if(may&&ad<110)go('wind')}
      else if(e.ai==='wind'){move(Math.sign(dx)*40);if(e.at>.7){go('strike');fx({k:'ring',x:e.x,y:e.y-50,r:110,col:'#8fb4ff',life:.4});sfx('reflect');const far=Math.hypot(P.x-e.x,(P.y-55)-(e.y-50)),a={};threat(a,far<108,far<138,9,e.x);threatEnd(a)}}
      else if(e.at>.5){go('idle');e.cd=R(2,3)}
      break;
    case'host':{
      const rage=e.hp<e.max*.5;
      if(rage&&!e.raged){e.raged=true;word(e.x,e.y-e.h-30,'PLEASE STAND BY','#ff4d8d',36);glitch=.9;sfx('error');for(const s of[-1,1])G.enemies.push(makeEnemy('eye',clamp(e.x+s*220,80,G.area.w-80)))}
      if(e.ai==='idle'){face();move(ad>200?Math.sign(dx)*d.spd:ad<110?-Math.sign(dx)*60:0);
        if(e.cd<=0&&P.state!=='dead'){const opts=ad<190?['swipe','swipe','tele','cursor']:['cursor','static','windows','tele'];let a;do{a=opts[Math.floor(Math.random()*opts.length)]}while(a===e.atk&&opts.length>1);e.atk=a;go('wind')}}
      else if(e.ai==='wind'){move(0);if(e.at>(rage?.55:.75)){go('strike');e.n=0;if(e.atk==='tele'){stars(e.x,e.y-100,16);e.x=clamp(P.x+(P.x>G.area.w/2?-1:1)*150,100,G.area.w-100);stars(e.x,e.y-100,16);glitch=.3;sfx('error');face();e.atk='swipe';go('wind');e.at=.25}else if(e.atk==='swipe'){e.vx=e.face*480;sfx('bigswish')}}}
      else if(e.ai==='strike'){
        if(e.atk==='swipe'){e.vx*=Math.pow(.03,dt);if(e.at<.24)melee(e,165,105,15);if(e.at>.55){go('idle');e.cd=rage?.7:1.4}}
        else if(e.atk==='cursor'){move(0);if(e.n<(rage?6:4)&&e.at>e.n*.28){G.drops.push({k:'cursor',fl:FLOOR,x:clamp(P.x+R(-30,30)+(e.n?P.vx*.35:0),50,G.area.w-50),y:70,vy:0,wait:.55,w:52,foe:1,dmg:10,t:0});e.n++;sfx('warn')}if(e.at>2){go('idle');e.cd=rage?.8:1.5}}
        else if(e.atk==='windows'){move(0);if(e.n<(rage?4:3)&&e.at>e.n*.5){G.drops.push({k:'dialog',fl:FLOOR,x:clamp(P.x+(e.n-1)*30,100,G.area.w-100),y:60,vy:0,wait:.6,w:150,foe:1,dmg:13,t:0});e.n++;sfx('error')}if(e.at>2.1){go('idle');e.cd=rage?.9:1.6}}
        else{move(0);if(e.n<(rage?9:6)&&e.at>e.n*.13){shoot(e,e.n%3?'pellet':'tooth',50,-150+e.n%3*50,370,26,12,8);e.n++}if(e.at>1.4){go('idle');e.cd=rage?.8:1.5}}
      }
      break}
    case'waver':case'smiler':case'hugger':rmThink(e,dt,{dx,ad,d,may,go,face,move});break;
    default:poolThink(e,dt,{dx,ad,d,may,go,face,move,hover});
  }
}
function updateEnemy(e,dt){
  if(e.dead)return;
  e.t+=dt;e.flashT-=dt;e.dizzy-=dt;e.ghost-=dt;e.clankT-=dt;if(e.poiseT>0){e.poiseT-=dt;if(e.poiseT<=0)e.poise=0}e.squash=Math.max(0,e.squash-dt*7);
  if(e.spawnT>0){e.spawnT-=dt;return}
  if(e.d.prop){propUpdate(e,dt);return}
  const boss=e.d.boss;
  if(e.chaseT>0)e.chaseT-=dt;
  let grav=e.air;
  if(e.stun>0){
    e.stun-=dt;if(e.air)e.stun=Math.max(e.stun,.12);
    if(!e.air)e.vx*=Math.pow(.01,dt);
    if(e.d.fly&&!e.air)e.vy*=Math.pow(.01,dt);
    if(e.stun<=0){e.ai='idle';e.at=0;e.cd=Math.max(e.cd,.5);e.juggle=0;if(boss)e.cd=.5}
  }else if(e.type!=='dummy')think(e,dt);
  if(e.dead)return;
  if(e.type==='warden')wardAnimate(e,dt);
  if(e.th){if(e.stun>0)e.th=null;else if(e.th.near&&G.time-e.th.last>.05)threatEnd(e.th)}
  if(e.d.fly&&e.stun<=0)e.air=false;
  if(!e.mounted&&(grav||(!e.d.fly&&e.y<FLOOR))){
    let g=1500*(1+Math.max(0,e.juggle-5)*.065)*(e.stun>0&&e.vy>-120&&e.vy<150?.5:1);
    if(e.chaseT>0)g*=.35;
    e.vy+=g*dt;e.air=true;
  }
  const was=e.x;e.x+=e.vx*dt;e.y+=e.vy*dt;
  {const gx=gateAt();if(gx!==null){if(was<gx)e.x=Math.min(e.x,gx-e.w/2-6);else e.x=Math.max(e.x,gx+e.w/2+6)}}
  if(e.x<e.w/2||e.x>G.area.w-e.w/2){
    e.x=clamp(e.x,e.w/2,G.area.w-e.w/2);
    if(e.stun>0&&Math.abs(e.vx)>260&&!e.wall){e.wall=1;e.vx*=-.35;e.vy=Math.min(e.vy,-320);e.air=true;spark(e.x,e.y-e.h/2,true);shake=12;sfx('heavy');word(e.x,e.y-e.h,'WALL BOUNCE','#ff9ee6',24);bonus('WALL BOUNCE',200,8)}else e.vx=0;
  }
  if(e.y>=FLOOR){
    e.y=FLOOR;
    if(e.air){
      if(e.spiked){e.spiked=false;bonus('GROUND SLAM',150,6);e.vy=e.bounceUp||-440;e.bounceUp=0;e.vx*=.5;e.stun=Math.max(e.stun,.7);shake=Math.max(shake,12);dust(e.x,FLOOR,12);fx({k:'ring',x:e.x,y:FLOOR,r:120,flat:1,col:'#ff9ee6',life:.4});sfx('heavy')}
      else{if(e.vy>380){e.vy*=-.26;dust(e.x,FLOOR,7)}else{e.vy=0;e.air=false;if(e.stun>0)e.stun=Math.min(e.stun,.42);e.juggle=0;e.wall=0}}
    }else e.vy=0;
  }
  if(e.type==='dummy'&&e.stun<=0&&!e.air){e.face=P.x>e.x?1:-1;if(Math.abs(e.x-600)>2)e.x=lerp(e.x,600,dt*2.4);e.vx=0}

  if(e.stun<=0&&!boss&&!e.mounted)for(const o of G.enemies)if(o!==e&&!o.dead&&!o.d.boss&&!o.d.prop&&Math.abs(o.x-e.x)<44&&Math.abs(o.y-e.y)<50)e.x+=(e.x>=o.x?1:-1)*55*dt;
}

Object.assign(ETYPE,{
 gamer:{hp:80,w:64,h:150,spd:130,weight:.95,col:'#e9e4f5'},
 steed:{hp:70,w:128,h:112,spd:150,weight:1.4,col:'#ffb3d1'},
 nimbus:{hp:55,w:104,h:76,spd:85,weight:.75,fly:1,hover:215,col:'#cfe4ff'},
 splasher:{hp:48,w:86,h:58,spd:150,weight:.85,col:'#9fd8ff'},
 maiden:{hp:125,w:66,h:158,spd:55,weight:1.35,col:'#d9d6cf'},
 teapot:{hp:62,w:88,h:76,spd:95,weight:.95,col:'#ffc2dd'},
 warden:{hp:1200,w:150,h:300,spd:75,weight:1.6,boss:1,title:'THE LIFEGUARD',col:'#fff'}
});
ETYPE.host.title='THE HOST';

const WARD=(()=>{const s=.445,body={w:291*s,h:653*s,cy:-205};
  return {s,body,hands:[
    {k:'mArmL',w:122*s,ox:-185.5*s,oy:143*s},
    {k:'mArmR',w:113*s,ox:159*s,oy:280*s}]}})();

const wardRest=(e,i)=>{const h=WARD.hands[i],bob=Math.sin(e.t*2.1+i*2)*7;return {x:e.x-h.ox*e.face,y:e.y+WARD.body.cy+h.oy+bob,r:Math.sin(e.t*1.6+i*3)*.06}};
function wardHands(e){if(!e.hands)e.hands=[0,1].map(i=>wardRest(e,i));return e.hands}

const wardLead=e=>{const a=wardRest(e,0),b=wardRest(e,1);return (a.x-b.x)*e.face>0?0:1};

function poolParts(e){
  const t=e.t,hurt=e.stun>0,s=Math.sin,wind=e.ai==='wind',hit=e.ai==='strike';
  switch(e.type){
    case'gamer':{

      const a=wind?5.5:hit?3.5:hurt?4:1.8,j=()=>R(-a,a),mash=wind||hit?s(t*38):s(t*7)*.3;
      const walk=Math.abs(e.vx)>20&&!hurt,w=t*10;
      return[['kFootR',-17+(walk?Math.cos(w)*12:0)+j()*.4,-19-(walk?Math.max(0,s(w))*11:0),31,hurt?.7:0,-1],
        ['kShirt',j(),-70+s(t*3)*3+j(),76,s(t*24)*.035*(wind?2.4:1)+(hurt?-.35:0)],
        ['kHead',4+j(),-130+s(t*3+1)*4+j(),50,s(t*31)*.05*(wind?2.2:1)+(hurt?-.5:0)],
        ['kPad',29+j()+mash*3,-62+j()+Math.abs(mash)*(wind||hit?-7:-2)-(wind?14:0),44,mash*.16+(hurt?.9:0)],
        ['kFootL',17-(walk?Math.cos(w)*12:0)+j()*.4,-19-(walk?Math.max(0,-s(w))*11:0),40,hurt?-.6:0,-1]]}
    case'steed':{
      const run=hit&&e.atk==='charge'||Math.abs(e.vx)>60,w=t*(hit?24:10);
      const rear=wind?-.38*Math.min(1,e.at*4):0;
      return[['kHorse',wind?R(-2.5,2.5):0,-62+(run?-Math.abs(s(w))*(hit?20:7):s(t*2.4)*4),150,hurt?s(t*22)*.35:rear+(run?s(w)*(hit?.17:.06):0),-1]]}
    case'nimbus':{const sq=wind?1+s(t*30)*.05:1;return[
      [wind||hit?'cloudD':'pcloud',wind?R(-3,3):0,-38+s(t*2.3)*4,126*sq,hurt?s(t*20)*.2:s(t*1.1)*.05],
      ['eyeL',2,-34+s(t*2.3)*4,24,wind||hit?.3:0],['eyeR',31,-37+s(t*2.3)*4,21,wind||hit?-.3:0]]}
    case'splasher':{
      if(hit&&e.air)return[['splash',0,-42,86,e.vy*.0011*1+.9,-1]];
      const wob=wind?1+Math.abs(s(t*26))*.25:1+s(t*6)*.07;
      return[['wcrown',0,-27*wob,112/Math.sqrt(wob),hurt?s(t*24)*.3:e.air?e.vx*.001:s(t*3)*.05],['eyeL',-2,-34*wob,22,wind?.3:0],['eyeR',24,-35*wob,19,wind?-.3:0]]}
    case'maiden':{
      const lean=wind?-.2:hit&&!e.air?.16:0,step_=Math.abs(e.vx)>14?Math.abs(s(t*7))*7:0;
      return[['maidenS',wind?R(-3.5,3.5):0,-81-step_,72,hurt?-.4:lean+(step_?s(t*7)*.07:s(t*1.3)*.02),-1]]}
    case'teapot':{const pour=hit?.55:wind?-.28:0;return[
      ['teapot',(wind?R(-2,2):0)+3,-52-(Math.abs(e.vx)>20?Math.abs(s(t*12))*9:0),115,hurt?s(t*21)*.45:pour+s(t*3)*.05,-1]]}
    case'warden':{
      const H_=wardHands(e),j=wind?R(-3,3):0,float=s(t*1.5)*6;
      const out=[['mBody',j,WARD.body.cy+float,WARD.body.w,hurt?-.18:s(t*1.1)*.025,-1]];
      H_.forEach((h,i)=>out.push([WARD.hands[i].k,(h.x-e.x)*e.face,h.y-e.y,WARD.hands[i].w*(h.big||1),(h.r||0)*e.face,-1]));
      return out}
  }
  return cityParts(e);
}

function geyser(x,delay,dmg=12){G.hazards.push({k:'geyser',x:clamp(x,40,G.area.w-40),t:-delay,warn:.75,dur:.5,dmg})}
function tide(x,dir,speed=330,dmg=13,delay=0){G.hazards.push({k:'tide',fl:FLOOR,x,dir,speed,t:-delay,dmg,life:5})}
function hazardUpdate(dt){
  for(const h of G.hazards){
    h.t+=dt;if(h.t<0)continue;
    const th=h.th||(h.th={});
    if(h.k==='eyeball'||h.k==='spore')wonderHazard(h,dt,th);
    else if(h.k==='quake'||h.k==='junk'||h.k==='traffic')cityHazard(h,dt,th);
    else if(h.k==='puddle')motelHazard(h,dt,th);
    else if(h.k==='bloom'||h.k==='root')trailHazard(h,dt,th);
    else if(h.k==='geyser'){
      const live=h.t>h.warn&&h.t<h.warn+h.dur*.7,dx=Math.abs(P.x-h.x);
      if(h.t>h.warn&&!h.burst){h.burst=1;sfx('splash');shake=Math.max(shake,5);for(let i=0;i<10;i++)fx({k:'shard',x:h.x+R(-20,20),y:FLOOR-6,vx:R(-190,190),vy:R(-620,-220),r:R(3,7),rot:R(0,TAU),vr:R(-9,9),col:i%2?'#bfeaff':'#fff',life:R(.35,.7)})}
      if(live){const near=dx<76&&P.y>FLOOR-270;threat(th,dx<42&&P.y>FLOOR-215,near,h.dmg,h.x);if(!near)threatEnd(th)}
      if(h.t>=h.warn+h.dur*.7)threatEnd(th);
      if(h.t>h.warn+h.dur)h.done=1;
    }else{
      h.x+=h.dir*h.speed*dt;const dx=Math.abs(P.x-h.x),near=dx<80;
      if(Math.random()<dt*30)fx({k:'puff',x:h.x-h.dir*30,y:(h.fl||402)-R(0,30),vx:-h.dir*60,vy:-60,r:R(4,9),life:.35});
      threat(th,dx<44&&P.y>(h.fl||402)-56,near&&P.y>(h.fl||402)-150,h.dmg,h.x-h.dir*30);if(!near&&dx>90)threatEnd(th);
      if(h.t>h.life||h.x<-80||h.x>G.area.w+80)h.done=1;
    }
  }
  G.hazards=G.hazards.filter(h=>!h.done);
}
function drawHazards(){
  for(const h of G.hazards){
    if(h.t<0)continue;
    if(h.k==='eyeball'||h.k==='spore')drawWonderHazard(h);
    else if(h.k==='puddle')drawPuddle(h);
    else if(h.k==='bloom'||h.k==='root')drawTrailHazard(h);
    else if(h.k==='quake'||h.k==='junk'||h.k==='traffic')drawCityHazard(h);
    else if(h.k==='geyser'){
      if(h.t<h.warn){const p=h.t/h.warn;X.save();X.strokeStyle=p>.65&&Math.floor(h.t*16)%2?'#fff':'#2fb8ff';X.lineWidth=3;X.setLineDash([9,6]);X.beginPath();X.ellipse(h.x,FLOOR+1,44,10,0,0,TAU);X.stroke();X.setLineDash([]);
        X.fillStyle='#bfeaffcc';for(let i=0;i<5;i++){const q=(h.t*2.4+i*.2)%1;X.beginPath();X.arc(h.x+Math.sin(i*7+h.t*9)*26,FLOOR-q*46*p,3+i%3,0,TAU);X.fill()}X.restore()}
      else{const q=(h.t-h.warn)/h.dur,up=q<.25?ease(q/.25):1-Math.max(0,q-.7)/.3,ht=215*up;X.save();X.globalAlpha=q>.8?(1-q)*5:1;
        const g=X.createLinearGradient(h.x-30,0,h.x+30,0);g.addColorStop(0,'#5ac8ff33');g.addColorStop(.35,'#bfeaffee');g.addColorStop(.55,'#ffffffee');g.addColorStop(1,'#3aa8ff44');X.fillStyle=g;
        X.beginPath();X.moveTo(h.x-30,FLOOR);for(let y=0;y<=ht;y+=18)X.lineTo(h.x-22-Math.sin(y*.11+h.t*30)*6,FLOOR-y);X.quadraticCurveTo(h.x,FLOOR-ht-30,h.x+22,FLOOR-ht);for(let y=ht;y>=0;y-=18)X.lineTo(h.x+22+Math.sin(y*.13+h.t*27)*6,FLOOR-y);X.lineTo(h.x+30,FLOOR);X.fill();
        spr('wcrown',h.x,FLOOR-14,104,0,1,up);spr('wcrown',h.x,FLOOR-ht-6,70,0,1,.8);X.restore()}
    }else{const rise=Math.min(1,h.t*4),bob=Math.sin(h.t*17)*3;spr('splashB',h.x-h.dir*26,(h.fl||402)-30+bob,104,0,-h.dir,rise*.8,.9);spr('wcrown',h.x,(h.fl||402)-26*rise+bob,108,h.dir*.12,1,rise*1.05);
      X.save();X.fillStyle='#bfeaff55';X.beginPath();X.ellipse(h.x,FLOOR+2,58,9,0,0,TAU);X.fill();X.restore()}
  }
}

function poolThink(e,dt,C){
  const{dx,ad,d,may,go,face,move,hover}=C;
  switch(e.type){
    case'gamer':{
      let h=e.steed;
      if(h&&h.dead)h=e.steed=null;
      if(!h){e.call=(e.call??.5)-dt;if(e.call<=0){h=e.steed=makeEnemy('steed',clamp(e.x-(dx>0?1:-1)*110,80,G.area.w-80),{owner:e});h.spawnT=.7;G.enemies.push(h);e.call=3;word(e.x,e.y-e.h-26,'PLAYER 2 JOINED','#ffb3d1',20);sfx('ui')}}
      if(e.ai==='idle'){face();move(ad<260?-Math.sign(dx)*d.spd:ad>440?Math.sign(dx)*d.spd:0);
        if(may&&h&&h.spawnT<=0&&h.stun<=0&&h.ai==='idle'&&!h.cmd&&ad<640)go('wind')}
      else if(e.ai==='wind'){move(0);
        if(Math.random()<dt*9)word(e.x+e.face*R(18,48),e.y-R(70,120),['▲','■','●','✕','▶▶'][Math.floor(R(0,5))],PAL[1+Math.floor(R(0,4))],20);
        if(e.at>.7){go('strike');if(h&&h.stun<=0){h.cmd='charge';sfx('rev')}}}
      else{move(0);if(!h||(!h.cmd&&h.ai==='idle'&&e.at>.2)||e.at>2.4){go('idle');e.cd=R(1.3,2.4)}}
      break}
    case'steed':{
      const o=e.owner;
      if(!o||o.dead){e.dead=true;stars(e.x,e.y-60,16);word(e.x,e.y-120,'CONTROLLER UNPLUGGED','#fff',20);sfx('porcelain');break}

      if(o.stun>0&&(e.cmd||e.ai!=='idle')){e.cmd=null;e.ai='idle';e.at=0;e.vx*=.3;word(e.x,e.y-e.h-18,'DISCONNECTED','#9ff6ff',22)}
      if(e.ai==='idle'){
        const side=P.x>o.x?1:-1,home=clamp(o.x+side*95,70,G.area.w-70),hx=home-e.x;
        face();move(Math.abs(hx)>24?clamp(hx*2,-d.spd*1.6,d.spd*1.6):0);
        if(e.cmd==='charge'){e.cmd=null;e.atk='charge';go('wind')}}
      else if(e.ai==='wind'){move(0);face();if(Math.random()<dt*22)dust(e.x-e.face*50,e.y,1);if(e.at>.55){go('strike');sfx('neigh')}}
      else{
        e.vx=e.face*590;if(Math.random()<dt*34)dust(e.x-e.face*60,e.y,1);if(Math.floor(e.at/.16)!==Math.floor((e.at-dt)/.16))sfx('tock',.8);
        melee(e,86,86,13);
        const past=(P.x-e.x)*e.face<-250,wall=e.x<=e.w/2+3&&e.face<0||e.x>=G.area.w-e.w/2-3&&e.face>0;
        if(past||wall||e.at>1.5){go('idle');e.vx*=.35;e.cd=.8}}
      break}
    case'nimbus':
      if(e.ai==='idle'){face();hover(d.hover);const want=P.x+Math.sin(e.t*.9)*110-e.x;move(clamp(want,-d.spd,d.spd));if(may&&ad<190)go('wind')}
      else if(e.ai==='wind'){hover(d.hover+20);move(clamp(dx*2,-150,150));if(e.at>.75){go('strike');e.n=0}}
      else{hover(d.hover+20);move(0);if(e.n<5&&e.at>e.n*.12){G.shots.push({k:'mOrb',x:e.x+(e.n-2)*24,y:e.y-14,vx:(e.n-2)*14,vy:170,g:620,w:24,r:9,dmg:7,life:2.5,spin:6,rot:0});sfx('drip');e.n++}if(e.at>1){go('idle');e.cd=R(2,3.2)}}
      break;
    case'splasher':
      if(e.ai==='idle'){face();move(ad>150?Math.sign(dx)*d.spd:-Math.sign(dx)*40);if(Math.random()<dt*14)dust(e.x,e.y,1);if(may&&ad<230&&!e.air)go('wind')}
      else if(e.ai==='wind'){move(0);if(e.at>.55){go('strike');e.air=true;e.vy=-470;e.vx=clamp(dx*1.7,-390,390);sfx('splash')}}
      else{melee(e,62,66,10);if(!e.air&&e.at>.2){sfx('splash');for(let i=0;i<7;i++)fx({k:'shard',x:e.x,y:FLOOR-8,vx:R(-240,240),vy:R(-330,-80),r:R(3,6),rot:0,vr:R(-8,8),col:'#bfeaff',life:.45});go('idle');e.cd=R(1.2,2.4)}}
      break;
    case'maiden':
      if(e.ai==='idle'){face();move(ad>150?Math.sign(dx)*d.spd:0);if(may&&ad<360&&!e.air)go('wind')}
      else if(e.ai==='wind'){move(0);if(e.at>.8){go('strike');e.air=true;e.vy=-700;e.vx=clamp(dx*1.18,-430,430);e.slam=1;sfx('swish',.5)}}
      else{
        if(e.slam&&!e.air&&e.at>.25){e.slam=0;e.vx=0;shake=Math.max(shake,12);sfx('heavy');dust(e.x,FLOOR,12);fx({k:'ring',x:e.x,y:FLOOR,r:150,flat:1,col:'#fff',life:.4});for(const s of[-1,1])tide(e.x+s*30,s,300,10);const a={};threat(a,Math.abs(P.x-e.x)<66&&P.y>FLOOR-90,false,13,e.x)}
        if(e.slam&&e.vy>0)melee(e,52,90,13);
        if(!e.slam&&e.at>1.25){go('idle');e.cd=R(2,3.2)}}
      break;
    case'teapot':
      if(e.ai==='idle'){face();move(ad<220?-Math.sign(dx)*d.spd:ad>390?Math.sign(dx)*d.spd:0);if(may&&ad<540)go('wind')}
      else if(e.ai==='wind'){move(0);if(Math.random()<dt*16)fx({k:'puff',x:e.x+e.face*50,y:e.y-66,vx:e.face*30,vy:-70,r:R(4,8),life:.5});if(e.at>.65){go('strike');e.n=0}}
      else{move(0);if(e.n<3&&e.at>e.n*.2){face();shoot(e,'mOrb',58,-84,300+e.n*55,28,11,8,760);e.n++}if(e.at>.8){go('idle');e.cd=R(1.7,2.8)}}
      break;
    case'warden':wardThink(e,dt,C);break;
    default:cityThink(e,dt,C);
  }
}

function wardThink(e,dt,C){
  const{dx,ad,d,go,face,move}=C,rage=e.hp<e.max*.5,H_=wardHands(e);
  if(rage&&!e.raged){e.raged=true;word(e.x,e.y-e.h-24,'NO RUNNING BY THE POOL','#ff4d8d',34);glitch=.8;flash=.35;flashCol='#bfeaff';sfx('porcelain');sfx('splash');for(const s of[-1,1])G.enemies.push(makeEnemy('nimbus',clamp(e.x+s*250,90,G.area.w-90),{cd:2}))}
  if(e.ai==='idle'){
    face();move(ad>290?Math.sign(dx)*d.spd:ad<170?-Math.sign(dx)*55:0);
    if(e.cd<=0&&P.state!=='dead'){
      const opts=ad<240?['slap','slap','slam','geyser','tide']:['orbs','geyser','tide','slam','orbs','slap'];
      let a;do{a=opts[Math.floor(Math.random()*opts.length)]}while(a===e.atk);e.atk=a;e.lead=wardLead(e);go('wind')}
  }else if(e.ai==='wind'){
    move(0);const dur={slap:.62,slam:.8,geyser:.65,tide:.75,orbs:.7}[e.atk]*(rage?.8:1);
    if(e.at>dur){go('strike');e.n=0;
      const h=H_[e.lead];e.from={x:h.x,y:h.y};e.aim={x:clamp(P.x,60,G.area.w-60),y:Math.min(P.y-55,FLOOR-55)};
      if(e.atk==='slap')sfx('bigswish');
      if(e.atk==='slam')e.aim.xs=H_.map((_,i)=>clamp(P.x+(i===e.lead?0:e.face*(rage?105:140)),40,G.area.w-40));
      if(e.atk==='geyser'){const n=rage?6:4,lead_=clamp(P.vx*.4,-150,150);for(let i=0;i<n;i++)geyser(i===0?P.x:i===1?P.x+lead_+e.face*-90:P.x+R(-330,330),i*(rage?.2:.3))}
      if(e.atk==='tide'){const s=dx>0?1:-1;tide(e.x+s*80,s,rage?390:320);if(rage)tide(e.x+s*80,s,390,13,.75);sfx('splash')}
    }
  }else{
    move(0);
    if(e.atk==='slap'){if(e.at>.95){go('idle');e.cd=rage?.55:1.15}}
    else if(e.atk==='slam'){if(e.at>.2&&!e.n){e.n=1;shake=18;sfx('heavy');for(const s of H_){fx({k:'ring',x:s.x,y:FLOOR,r:120,flat:1,col:'#bfeaff',life:.4});dust(s.x,FLOOR,10)}if(rage)for(const s of[-1,1])tide(e.aim.x+s*150,s,300,10)}if(e.at>1.15){go('idle');e.cd=rage?.6:1.3}}
    else if(e.atk==='orbs'){const n=rage?6:4;if(e.n<n&&e.at>e.n*.27){const ox=e.x+e.face*72,oy=e.y-215,a=Math.atan2(P.y-62-oy,P.x-ox),spread=rage&&e.n%3===2?[-.3,0,.3]:[0];for(const o of spread)G.shots.push({k:'mOrb',x:ox,y:oy,vx:Math.cos(a+o)*345,vy:Math.sin(a+o)*345,g:0,w:46,r:16,dmg:9,life:4,spin:11,rot:0});sfx('drip');e.n++}if(e.at>n*.27+.45){go('idle');e.cd=rage?.65:1.35}}
    else if(e.at>(e.atk==='geyser'?1.5:1)){go('idle');e.cd=rage?.8:1.5}
  }
}

function wardAnimate(e,dt){
  const H_=wardHands(e),a=e.at,lead=e.lead??0,rage=e.hp<e.max*.5;
  for(let i=0;i<2;i++){
    const h=H_[i],rest=wardRest(e,i);let tx=rest.x,ty=rest.y,tr=rest.r,k=1-Math.pow(.0006,dt),big=1,live=false;
    if(e.stun>0){ty=Math.min(FLOOR-50,rest.y+60);tr=(i?-.5:.5)}
    else if(e.ai==='wind'){
      const sh=R(-3,3);
      if(e.atk==='slap'&&i===lead){tx=e.x-e.face*30+sh;ty=FLOOR-285;tr=-.9*e.face;big=1.45}
      else if(e.atk==='slam'){tx=P.x+(i===lead?0:e.face*(rage?105:140))+sh;ty=FLOOR-285;tr=0;big=1.4;k=1-Math.pow(.004,dt)}
      else if(e.atk==='geyser'){tx=rest.x+(i===lead?e.face*34:-e.face*34);ty=rest.y-150*Math.min(1,a*1.7)+sh;tr=(i?1:-1)*2.3}
      else if(e.atk==='tide'){tx=e.x+e.face*(i===lead?100:45)+sh;ty=FLOOR-230;tr=.5*e.face}
      else if(e.atk==='orbs'){tx=e.x+e.face*72+(i?34:-34);ty=e.y-215+(i?34:-24)+sh*.5;tr=(i?.8:-.8)}
    }else if(e.ai==='strike'){
      if(e.atk==='slap'&&i===lead){
        big=1.55;
        if(a<.55){const p=a/.55,dir=Math.sign(e.aim.x-e.from.x)||-e.face,near=e.aim.x-dir*125;

          if(p<.34){const q=ease(p/.34);tx=lerp(e.from.x,near,q);ty=lerp(e.from.y,e.aim.y+8,q);tr=lerp(-.9,-.2,q)*dir}
          else{const q=(p-.34)/.66;tx=lerp(near,e.aim.x+dir*175,q);ty=e.aim.y+8-Math.max(0,q-.78)*190;tr=lerp(-.2,.9,q)*dir}
          k=1;live=p>.3&&p<.93}
        else k=1-Math.pow(.003,dt)}
      else if(e.atk==='slam'){big=1.4;if(a<.7){tx=e.aim.xs[i];ty=a<.2?lerp(FLOOR-285,FLOOR-46,ease(a/.2)):FLOOR-46;tr=0;k=a<.2?1:k;live=a>.08&&a<.26}}
      else if(e.atk==='geyser'){tx=rest.x+(i===lead?e.face*40:-e.face*40);ty=rest.y-165+Math.sin(a*14+i*3)*14;tr=(i?1:-1)*2.3}
      else if(e.atk==='tide'){if(a<.45){tx=e.x+e.face*(i===lead?165:95);ty=FLOOR-62;tr=1.1*e.face}}
      else if(e.atk==='orbs'){tx=e.x+e.face*72+(i?40:-40);ty=e.y-215+(i?36:-30)+Math.sin(a*22)*5;tr=(i?.9:-.9)}
    }
    h.x=lerp(h.x,tx,k);h.y=lerp(h.y,ty,k);h.r=lerp(h.r||0,tr,k);h.big=lerp(h.big||1,big,1-Math.pow(.001,dt));
    if(live){h.th=h.th||{};const ax=Math.abs(P.x-h.x),ay=Math.abs(P.y-55-h.y),near=ax<95&&ay<105;
      threat(h.th,ax<52&&ay<68,near,15,h.x-(e.aim.x>e.from.x?20:-20));if(!near)threatEnd(h.th);
      if(Math.random()<dt*30)fx({k:'twinkle',x:h.x+R(-26,26),y:h.y+R(-26,26),vx:0,vy:0,r:8,col:'#bfeaff',life:.25})}
    else if(h.th){threatEnd(h.th);h.th=null}
  }
}

function wardGlow(e){
  if(e.dead||e.spawnT>0||e.type!=='warden'||e.stun>0||e.atk!=='orbs'||e.ai==='idle')return;
  const p=e.ai==='wind'?Math.min(1,e.at/.6):.75+Math.sin(e.at*23)*.12;spr('mOrb',e.x+e.face*72,e.y-215,78*p,e.t*9,1,1,.9);
}

function areaHit(set,x,y,w,h,o){
  let n=0;
  for(const e of G.enemies){if(e.dead||e.spawnT>0||set.has(e))continue;
    if(Math.abs(e.x-x)<w/2+e.w/2&&Math.abs((e.y-e.h/2)-y)<h/2+e.h/2){set.add(e);n++;const kx=o.radial?(e.x>=x?1:-1)*o.kx:o.kx;hitEnemy(e,Object.assign({stun:.7,stop:.09,big:1,launch:1,snd:'heavy'},o,{kx}))}}
  return n;
}
function boom(x,y){
  fx({k:'burst',x,y,r:105,rot:R(0,TAU),life:.34,col:'#ff9a3c'});
  fx({k:'ring',x,y,r:130,life:.4,col:'#ffe56b'});fx({k:'ring',x,y,r:90,life:.3,col:'#ff5a3c'});
  for(let i=0;i<22;i++){const a=R(0,TAU),s=R(90,520);fx({k:'shard',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-120,r:R(4,12),rot:R(0,TAU),vr:R(-15,15),col:['#ffe56b','#ff9a3c','#ff5a3c','#fff'][i%4],life:R(.3,.7)})}
  for(let i=0;i<9;i++)fx({k:'puff',x:x+R(-30,30),y:y+R(-30,30),vx:R(-120,120),vy:R(-120,40),r:R(9,18),life:R(.3,.6)});
  shake=Math.max(shake,13);sfx('boom');
}

const PLANTED=['bighand','shroom','pillar','bite','tcone','bubs','baldog'];
function summon(id){const at=surfaceAt(P.x,P.y);onFloor(at.y,()=>summonAt(id,at))}
function summonAt(id,at){
  const e=nearestEnemy(id==='bite'?520:300,420,PLANTED.includes(id)?q=>q.y<=at.y+20:null),f=P.face;
  const s={id,t:0,f,x:P.x+f*95,y:FLOOR,hit:new Set(),done:false,fl:at.y};
  const onLedge=x=>at.hi-at.lo>48?clamp(x,at.lo+24,at.hi-24):(at.lo+at.hi)/2;
  if(id==='bighand'){s.x=e?e.x:P.x+f*105;sfx('bigswish')}
  if(id==='shroom'){s.x=e&&Math.abs(e.x-P.x)<175&&(e.x-P.x)*f>-20?e.x:P.x+f*95;sfx('grow')}
  if(id==='pillar'){s.x=clamp(e?e.x:P.x+f*170,60,G.area.w-60);s.y=Math.min(at.y,P.y,e?e.y:at.y)-592;s.vy=0;sfx('swish',.5)}
  if(id==='bite'){s.x=e?e.x:P.x+f*170;s.y=Math.min(e?e.y-e.h/2:FLOOR-110,FLOOR-110);s.target=e;sfx('warn')}
  if(id==='shoe'){shoeSpawn(s);sfx('whip')}
  if(id==='cat2')cat2Spawn(s);
  if(id==='catpillow')catPillowSpawn(s);
  if(id==='bigcone'||id==='lamppost'||id==='toothshot')spawn5(s);
  if(SEVEN.includes(id))spawn7(s);
  if(id==='cat'){s.x=P.x-f*(W*.55);s.px=P.x;s.y=e?e.y-e.h/2:P.y-60;sfx('meow')}
  if(id==='bandaid'){G.bandCd=G.training?2:14;Object.assign(s,{x:P.x+f*26,y:P.y-90,vx:f*R(150,230),vy:-640,rot:0});sfx('jump')}
  if(id==='boomleg'){const t=nearestEnemy(360,300);Object.assign(s,{target:t,tx:t?t.x:P.x+f*230,ty:t?t.y-t.h/2:P.y-90,x:P.x+f*40,y:P.y-70,rot:0,back:new Set(),trail:[]});sfx('whip')}
  if(['bighand','shroom','pillar','bite'].includes(id))s.x=onLedge(s.x);
  if(id==='tcone')s.tx=onLedge(s.tx);
  if(id==='shroom'){const t=e&&Math.abs(e.x-s.x)<75+e.w/2?e.y:at.y;s.ex=clamp(at.y-Math.min(P.y,t)-60,0,620)}
  if(id==='bubs')for(const b of s.b)b.tx=onLedge(b.tx);
  if(id==='baldog')s.x=onLedge(s.x);

  if(!PLANTED.includes(id)&&s.target)s.fl=Math.max(at.y,surfaceAt(s.target.x,s.target.y).y);
  G.summons.push(s);
}
const BOOM_T=.6,bez=(a,c,b,u)=>(1-u)*(1-u)*a+2*(1-u)*u*c+u*u*b;

function boomStep(s,dt,old){
  const f=s.f,u=clamp(s.t/BOOM_T,0,1);
  if(s.target&&!s.target.dead&&u<.45){s.tx=s.target.x;s.ty=s.target.y-s.target.h/2}
  const farX=s.tx+f*105,farY=s.ty-85,hx=P.x+f*74,hy=P.y-62;
  if(u<.45){const v=u/.45;s.x=bez(P.x+f*40,(P.x+farX)/2,farX,v);s.y=bez(P.y-70,farY-105,farY,v);
    areaHit(s.hit,s.x,s.y,96,120,{dmg:5,kx:f*20,ky:-250,stun:1.1,stop:.05,id:'boomleg'});}
  else{const v=ease((u-.45)/.55);s.x=bez(farX,farX+f*75,hx,v);s.y=bez(farY,Math.min(FLOOR,s.ty+150),hy,v);
    areaHit(s.back,s.x,s.y,120,170,{dmg:7,kx:0,ky:-90,stun:1.2,stop:.07,id:'boomleg'});
    for(const e of s.back){if(e.dead||e.d.boss)continue;const k=1-Math.pow(1e-9,dt);
      e.x=clamp(lerp(e.x,s.x-f*6,k),30,G.area.w-30);e.y=Math.min(FLOOR,lerp(e.y,s.y+e.h/2,k));e.vx=0;e.vy=0;e.air=true;e.stun=Math.max(e.stun,.8);}}
  s.rot+=dt*24*f;s.trail.push([s.x,s.y,s.rot]);if(s.trail.length>5)s.trail.shift();
  if(Math.floor(s.t/.12)!==Math.floor(old/.12))sfx('swish',1.7);
  if(u>=1){s.done=true;sfx('reflect');spark(s.x,s.y);
    for(const e of s.back){if(e.dead||e.d.boss)continue;e.x=clamp(P.x+f*78,30,G.area.w-30);e.y=Math.min(FLOOR,P.y)-26;e.vx=0;e.vy=-230;e.air=true;e.stun=Math.max(e.stun,.95);word(e.x,e.y-e.h-12,'YOINK','#ffe56b',28)}}
}
function updateSummons(dt){
  G.bandCd=Math.max(0,(G.bandCd||0)-dt);
  for(const s of G.summons){
    const old=s.t;s.t+=dt;const at=v=>old<v&&s.t>=v;

    if(s.id==='baldog'||s.id==='bandaid')s.fl=surfaceAt(s.x,s.y+(s.id==='bandaid'?14:0)).y;
    onFloor(s.fl??402,()=>{switch(s.id){
      case'bigcone':case'lamppost':case'toothshot':step5(s,dt);break;
      case'bubs':case'baldog':case'tcone':case'disc':step7(s,dt);break;
      case'boomleg':boomStep(s,dt,old);break;
      case'shoe':shoeStep(s,dt);break;
      case'catpillow':catPillowStep(s,dt);break;
      case'cat2':if(s.want&&s.phase!=='in'&&s.phase!=='slam'){const q=s.target&&!s.target.dead?s.target:null;FLOOR=s.fl=surfaceAt(q?q.x:s.x,q?Math.min(q.y-q.h/2,P.y):P.y).y;s.phase='slam';s.pt=0;s.sx=s.x;s.sy=s.y;s.al=1}cat2Step(s,dt);break;
      case'bighand':
        if(s.t>.2&&s.t<.42)areaHit(s.hit,s.x,FLOOR-110,180,240,{dmg:24,kx:s.f*90,ky:950,spike:1,stop:.14,id:'k3'});
        if(at(.28)){shake=18;dust(s.x,FLOOR,20);fx({k:'ring',x:s.x,y:FLOOR,r:190,flat:1,col:'#ffe56b',life:.5});sfx('heavy')}
        if(s.t>.75)s.done=true;break;
      case'shroom':
        if(s.t<.2&&areaHit(s.hit,s.x,FLOOR-100-(s.ex||0)/2,150,230+(s.ex||0),{dmg:22,kx:s.f*15,ky:-1000,stun:1.35,stop:.13,id:'shroom'}))P.summonHit=true;
        if(at(.02)){dust(s.x,FLOOR,16);stars(s.x,FLOOR-80-(s.ex||0),12,'#ff6b6b');fx({k:'ring',x:s.x,y:FLOOR,r:120,flat:1,col:'#ff6b6b',life:.4});shake=10}
        if(s.t>.85)s.done=true;break;
      case'pillar':
        if(s.y<FLOOR){s.vy+=5200*dt;s.y=Math.min(FLOOR,s.y+s.vy*dt);areaHit(s.hit,s.x,s.y-60,96,150,{dmg:28,kx:s.f*60,ky:950,spike:1,stop:.12,id:'pillar'});
          if(s.y>=FLOOR){s.t=0;shake=20;dust(s.x,FLOOR,22);sfx('porcelain');for(const side of[-1,1])areaHit(s.hit,s.x+side*75,FLOOR-40,100,80,{dmg:12,kx:side*260,ky:-460,id:'pillar'});fx({k:'ring',x:s.x,y:FLOOR,r:170,flat:1,col:'#fff',life:.45})}}
        else if(s.t>.8){s.done=true;sfx('porcelain');for(let i=0;i<26;i++)fx({k:'shard',x:s.x+R(-28,28),y:FLOOR-R(0,230),vx:R(-220,220),vy:R(-280,60),r:R(5,15),rot:R(0,TAU),vr:R(-12,12),col:['#fff','#e8e2d6','#cfc9bd'][i%3],life:R(.35,.8)})}
        break;
      case'bite':
        if(s.target&&!s.target.dead&&s.t<.34){s.x=s.target.x;s.y=Math.min(s.target.y-s.target.h/2,FLOOR-110)}
        if(at(.42)){sfx('chomp');sfx('heavy');areaHit(s.hit,s.x,s.y,130,150,{dmg:38,kx:0,ky:-380,stun:1.1,stop:.18,id:'bite'});spark(s.x,s.y,true);shake=18;word(s.x,s.y-90,'CHOMP','#ff4d6d',44)}
        if(s.t>.8)s.done=true;break;
      case'cat':{
        const before=s.x;s.x+=s.f*1900*dt*(s.t<.04?.3:1);
        areaHit(s.hit,(before+s.x)/2,s.y,Math.abs(s.x-before)+120,190,{dmg:22,kx:s.f*720,ky:-420,chase:1,stop:.1,id:'call'});
        if(Math.random()<.8)fx({k:'twinkle',x:s.x-s.f*70,y:s.y+R(-45,45),vx:-s.f*80,vy:0,r:R(5,12),col:PAL[Math.floor(R(0,5))],life:.35});
        if(s.t>.85)s.done=true;break}
      case'bandaid':
        s.vy+=900*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=s.vx*.025*dt;s.vx*=Math.pow(.8,dt);
        if(s.x<30||s.x>G.area.w-30){s.x=clamp(s.x,30,G.area.w-30);s.vx*=-.85}
        if(s.y>FLOOR-14){s.y=FLOOR-14;if(s.vy>90){s.vy*=-.62;s.vx*=.82;sfx('ping')}else{s.vy=0;s.vx*=Math.pow(.05,dt)}}
        if(s.t>.55&&P.state!=='dead'&&Math.abs(P.x-s.x)<46&&Math.abs(P.y-55-s.y)<70){s.done=true;P.hp=Math.min(100,P.hp+15);stars(s.x,s.y,14,'#8dffb0');word(s.x,s.y-30,'+15','#8dffb0',30);sfx('full')}
        if(s.t>8)s.done=true;break;
    }});
  }
  G.summons=G.summons.filter(s=>!s.done);
}

function drawShroom(i,w,h,ex){
  if(ex<1){X.drawImage(i,-w/2,-h,w,h);return}
  const H=i.height,a=Math.round(H*.52),b=Math.round(H*.74),k=h/H;
  const base=(H-b)*k,mid=(b-a)*k+ex,top=a*k;
  X.drawImage(i,0,b,i.width,H-b,-w/2,-base,w,base);
  X.drawImage(i,0,a,i.width,b-a,-w/2,-base-mid,w,mid+1);
  X.drawImage(i,0,0,i.width,a,-w/2,-base-mid-top,w,top+1);
}
function drawSummons(back){for(const s of G.summons)onFloor(s.fl??402,()=>drawSummon(s,back))}
function drawSummon(s,back){
    if((s.id==='shroom'||s.id==='pillar'||s.id==='tcone'||s.id==='disc')!==back)return;
    const t=s.t;
    if(SEVEN.includes(s.id)){draw7(s);return}
    if(s.id==='shoe'||s.id==='cat2'){drawNewSummon(s);return}
    if(s.id==='catpillow'){drawCatPillow(s);return}
    if(s.id==='bigcone'||s.id==='lamppost'||s.id==='toothshot'){drawSummon5(s);return}
    if(s.id==='boomleg'){s.trail.forEach(([x,y,r],i)=>{const last=i===s.trail.length-1;spr('boomleg',x,y,56,r,s.f,1,last?1:(i+1)*.09)});return}
    if(s.id==='shroom'){const up=ease(clamp(t/.14,0,1)),fade=clamp((.85-t)/.2,0,1),i=IMG.shroom;if(!i.width)return;const w=165,h=w*i.height/i.width,wob=1+Math.sin(t*30)*.1*Math.max(0,.4-t);X.save();X.globalAlpha=fade;X.translate(s.x,FLOOR+4);X.scale(1/wob,wob*up);drawShroom(i,w,h,s.ex||0);X.restore()}
    if(s.id==='pillar'){const i=IMG.column;if(!i.width)return;const h=250,w=h*i.width/i.height;X.drawImage(i,s.x-w/2,s.y-h+6,w,h)}
    if(s.id==='bighand'){const drop=t<.28?ease(clamp((t-.1)/.18,0,1)):1,fade=clamp((.75-t)/.2,0,1);if(t<.28)spr('spiral',s.x,FLOOR-290,170*clamp(t/.1,0,1),t*14,1,.4,.8);spr('handF',s.x,lerp(FLOOR-330,FLOOR-85,drop),250,.55,s.f,1,fade*clamp(t/.08,0,1))}
    if(s.id==='bite'){const i=IMG.fang;if(!i.width)return;const w=215,h=w*i.height/i.width;
      const open=t<.34?ease(clamp(t/.2,0,1))*62:t<.42?62*(1-(t-.34)/.08):0,al=clamp((.8-t)/.18,0,1)*clamp(t/.1,0,1);
      X.save();X.globalAlpha=al;X.translate(s.x+(t>.42&&t<.62?R(-4,4):0),s.y);
      for(const j of[-1,1]){X.save();X.translate(0,j*open);X.beginPath();
        X.moveTo(-w/2,j*h*.62);X.lineTo(-w/2,-h*.04);X.bezierCurveTo(-w*.22,h*.2,w*.22,h*.2,w/2,-h*.04);X.lineTo(w/2,j*h*.62);X.closePath();X.clip();
        X.drawImage(i,-w/2,-h/2,w,h);X.restore()}
      X.restore()}
    if(s.id==='cat'){const arc=Math.sin(clamp((s.x-s.px)*s.f/420+.5,0,1)*Math.PI)*34;for(let k=2;k>=0;k--)spr('cat',s.x-s.f*k*52,s.y+arc,135,s.f*1.25,s.f,1,k?.22/k:1)}
    if(s.id==='bandaid'){const blink=s.t>6.5&&Math.floor(s.t*10)%2;if(!blink){X.save();X.globalCompositeOperation='lighter';X.fillStyle=s.t>.55?'#8dffb055':'#ffffff22';X.beginPath();X.arc(s.x,s.y,27+Math.sin(s.t*9)*3,0,TAU);X.fill();X.restore();spr('bandaid',s.x,s.y,50,s.rot)}}
}

let GIBS=null;
function startDeath(fromX){
  const o=pose(),f=P.face,away=P.x>=fromX?1:-1;
  const mk=(k,a,w,vx,vy,vr,o2={})=>{const i=IMG[k],h=w*(i.height||1)/(i.width||1);
    return Object.assign({k,x:P.x+a[0]*f,y:P.y+a[1],w,h,rot:a[2]*f,f,vx:vx+away*R(60,150),vy,vr,rest:.42,thud:0},o2)};
  const c=[o.tv[0]-3,o.tv[1]-45+P.cone.y,0];
  GIBS={t:0,burst:false,parts:[
    mk('handB',o.hb,37,-f*R(150,260),-R(300,480),-R(5,11)),
    mk('shoeB',o.sb,46,-f*R(70,190),-R(180,330),R(-9,9)),
    mk('tv',o.tv,62,R(-30,30),-300,away*R(2,4),{rest:.3,tv:1}),
    mk('cone',c,39,R(-90,90),-R(620,760),R(8,14)*away,{rest:.6,cone:1}),
    mk('shoeF',o.sf,48,f*R(90,220),-R(220,380),R(-10,10)),
    mk('handF',o.hf,45,f*R(170,300),-R(300,500),R(5,11))]};
  G.summons=[];AU.ctx&&AU.mus.gain.setTargetAtTime(0,AU.ctx.currentTime,.12);
  hitstop=.55;flash=.7;flashCol='#fff';glitch=.7;shake=18;sfx('glitchdie');
}
function updateGibs(dt){
  if(!GIBS)return;const g=GIBS;g.t+=dt;
  if(!g.burst){g.burst=true;spark(P.x,P.y-60,true);stars(P.x,P.y-60,20);fx({k:'ring',x:P.x,y:P.y-60,r:170,col:'#9ff6ff',life:.55});slowmo=.9;sfx('heavy')}
  const n=4,h=dt/n;
  for(let s=0;s<n;s++)for(const p of g.parts){
    p.vy+=1500*h;p.x+=p.vx*h;p.y+=p.vy*h;p.rot+=p.vr*h;
    const hw=p.w*.42,hh=p.h*.42,I=(p.w*p.w+p.h*p.h)/12,ca=Math.cos(p.rot),sa=Math.sin(p.rot);
    const pts=p.cone?[[0,-hh*1.1],[-hw,hh],[hw,hh]]:[[-hw,-hh*.8],[hw,-hh*.8],[hw,hh],[-hw,hh]];
    let deep=0,touch=false;
    for(const [lx,ly] of pts){
      const rx=lx*p.f*ca-ly*sa,ry=lx*p.f*sa+ly*ca,pen=p.y+ry-FLOOR-4;
      if(pen<0)continue;touch=true;deep=Math.max(deep,pen);
      const vpy=p.vy+p.vr*rx;if(vpy<=0)continue;
      const bounce=vpy>70?p.rest:0,jn=(1+bounce)*vpy/(1+rx*rx/I);
      p.vy-=jn;p.vr-=rx*jn/I;
      const vpx=p.vx-p.vr*ry,jt=clamp(-vpx/(1+ry*ry/I),-.5*jn,.5*jn);
      p.vx+=jt;p.vr-=ry*jt/I;
      if(vpy>170&&g.t-p.thud>.14){p.thud=g.t;sfx(p.cone?'tock':'thud',clamp(vpy/500,.3,1));dust(p.x+rx,FLOOR,3);if(vpy>330)shake=Math.max(shake,5)}
    }
    if(deep>0)p.y-=deep;
    if(touch){p.vx*=1-1.6*h;p.vr*=1-2.4*h}
    const lo=p.w*.4,hi=G.area.w-p.w*.4;if(p.x<lo||p.x>hi){p.x=clamp(p.x,lo,hi);p.vx*=-.6}
  }

  for(let i=0;i<g.parts.length;i++)for(let j=i+1;j<g.parts.length;j++){
    const a=g.parts[i],b=g.parts[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,min=(Math.min(a.w,a.h)+Math.min(b.w,b.h))*.36;
    if(d<min){const push=(min-d)*.5,ux=dx/d;a.x-=ux*push*.5;b.x+=ux*push*.5;a.vx-=ux*push*3;b.vx+=ux*push*3}
  }
  const tv=g.parts.find(p=>p.tv);
  if(g.t<2.4&&Math.random()<dt*14){const a=R(0,TAU);fx({k:'shard',x:tv.x,y:tv.y,vx:Math.cos(a)*R(60,230),vy:-R(60,300),r:R(2,5),rot:a,vr:R(-20,20),col:Math.random()<.5?'#9ff6ff':'#ffe56b',life:R(.2,.45)});if(Math.random()<.3)sfx('zap')}
  if(g.t>1.1&&Math.random()<dt*7)fx({k:'puff',x:tv.x+R(-14,14),y:tv.y-18,vx:R(-12,12),vy:-R(35,70),r:R(4,8),life:R(.6,1.1)});
  if(old(g,dt,1.05))sfx('crtoff');
}
const old=(g,dt,at)=>g.t-dt<at&&g.t>=at;

function tvScreen(t){
  const w=35,h=31,cx=2,cy=-1;
  if(t<1.05){
    for(let i=0;i<60;i++){X.fillStyle=['#fff','#889','#112','#7ae8ff','#ff3fb4'][i%5];X.fillRect(cx-w/2+R(0,w-6),cy-h/2+R(0,h-2),R(2,7),2)}
    if(Math.random()<.25){X.fillStyle='#05060a';X.fillRect(cx-w/2,cy-h/2,w,h)}
    return;
  }
  const k=t-1.05;
  X.fillStyle='#030307';X.fillRect(cx-w/2-1,cy-h/2-1,w+2,h+2);
  X.save();X.shadowColor='#bff4ff';X.shadowBlur=12;X.fillStyle='#fff';
  if(k<.12){const q=1-k/.12;X.fillRect(cx-w/2,cy-Math.max(1,h*q)/2,w,Math.max(1.5,h*q))}
  else if(k<.34){const q=1-(k-.12)/.22;X.fillRect(cx-w*q/2,cy-1,w*q,2)}
  else if(k<.9){X.globalAlpha=1-(k-.34)/.56;X.beginPath();X.arc(cx,cy,2,0,TAU);X.fill()}
  X.restore();
}
function drawGibs(){
  for(const p of GIBS.parts){
    X.save();X.globalAlpha=.25;X.fillStyle='#16061f';X.beginPath();X.ellipse(p.x,FLOOR+5,p.w*.45*clamp(1-(FLOOR-p.y)/420,.25,1),5,0,0,TAU);X.fill();X.restore();
    X.save();X.translate(p.x,p.y);X.rotate(p.rot);X.scale(p.f,1);
    spr(p.k,0,0,p.w);
    if(p.tv)tvScreen(GIBS.t);
    X.restore();
  }
}

const RCOL=['#cfd4ff','#cfd4ff','#9ff6ff','#8dffb0','#ffe56b','#ffb27a','#ff7ad9','#fff'];
const MULT=[1,1,1.5,2,2.5,3,4,5];
const PAUSE_MOVES=['p1','q1','s1','ap1','ax3'];
const MOTION_MOVES=['rewind','hands','sure','moon','shroom','pillar','bite','call','pillow','pfight'];
const ST={score:0,combo:0,used:new Set(),feed:[],cool:{},grace:0,pop:0,top:0,air:0,banked:null,hitT:-9,hitE:null,t0:null,air0:null,held:0,sky:0,marks:{}};
function styleReset(all){Object.assign(ST,{combo:0,used:new Set(),feed:[],cool:{},grace:0,pop:0,top:0,air:0,banked:null,hitE:null,t0:null,air0:null,held:0,sky:0,marks:{}});if(all)ST.score=0;G.style=0;G.rank=0;G.combo=0;G.comboT=0;G.recent=[];G.lastUse={}}

function bonus(name,pts,push=0,cool=1){
  if(G.time<(ST.cool[name]||0))return;ST.cool[name]=G.time+cool;
  ST.combo+=pts;if(push){G.style=Math.min(470,G.style+push);ST.grace=Math.max(ST.grace,.5)}
  ST.feed.unshift({s:name+' +'+pts,t:0});if(ST.feed.length>3)ST.feed.pop();
}
function styleHit(e,h,wasAir){
  const id=h.id,rep=G.recent.filter(r=>r===id).length;
  ST.combo+=Math.round(h.dmg*10);ST.grace=.7;
  if(!ST.used.has(id)){ST.used.add(id);if(ST.used.size>1){bonus('FRESH MOVE',100,2,.25);}}
  else if(rep>=3)bonus('STALE... mix it up',0,0,3);
  if(!wasAir&&e.air)bonus('LAUNCH',150,3,1.2);
  if(PAUSE_MOVES.includes(id))bonus('PAUSE COMBO',200,6,1.5);
  if(MOTION_MOVES.includes(id))bonus('MOVE-ORDER',300,8,1.8);
  if(!P.ground){if(++ST.air%8===0)bonus('AIR TIME',250,4,0)}else ST.air=0;
  if(ST.hitE&&ST.hitE!==e&&G.time-ST.hitT<.05)bonus('CROWD CONTROL',200,3,1.5);
  ST.hitE=e;ST.hitT=G.time;
  comboRecords();
  const n=G.combo;if(n===10||n===20||n===30||n===50||n===75||n===100)bonus(n+' HIT CHAIN',n*30,8,0);
}

const HELD_MARKS=[8,15,25,40,60],SKY_MARKS=[1.5,2.5,3.5,5,7],VARIETY_MARKS=[6,10,14,18];

const comboScale=()=>1+Math.min(.6,ST.held*.02)+Math.min(.48,ST.sky*.12);
function reach(key,value,marks,pay){
  let i=ST.marks[key]||0;while(i<marks.length&&value>=marks[i]){pay(marks[i]);i++}ST.marks[key]=i;
}
function comboRecords(){
  if(ST.t0===null)ST.t0=G.time;ST.held=G.time-ST.t0;
  if(!P.ground){if(ST.air0===null)ST.air0=G.time;ST.sky=Math.max(ST.sky,G.time-ST.air0)}else ST.air0=null;
  reach('held',ST.held,HELD_MARKS,s=>bonus('HELD '+s+'s',s*40,9,0));
  reach('sky',ST.air0===null?0:G.time-ST.air0,SKY_MARKS,s=>bonus('SKY HIGH '+s+'s',s*150,9,0));
  reach('var',ST.used.size,VARIETY_MARKS,n=>bonus(n+' DIFFERENT MOVES',n*50,8,0));
  if(G.training)return;
  MS.held=Math.max(MS.held,ST.held);MS.sky=Math.max(MS.sky,ST.sky);MS.variety=Math.max(MS.variety,ST.used.size);
}
const rankOf=v=>{let r=0;RANKS.forEach((x,i)=>{if(v>=x[0])r=i});return r};

function bankCombo(dropped){
  if(ST.combo>0&&(G.combo>2||ST.combo>400)){
    const k=comboScale(),m=dropped?.5:MULT[ST.top]*k,total=Math.round(ST.combo*m);
    ST.score+=total;ST.banked={t:0,total,hits:G.combo,rank:ST.top,dropped,held:ST.held,sky:ST.sky,k};
    if(!dropped&&ST.top>=3)sfx('rank',ST.top*2);
  }
  ST.combo=0;ST.used.clear();ST.top=0;ST.air=0;G.recent=[];G.lastUse={};Object.assign(ST,{t0:null,air0:null,held:0,sky:0,marks:{}});
}
function styleHurt(){bankCombo(true);G.style*=.35;G.combo=0;G.comboT=0;ST.grace=0}
function styleUpdate(dt){
  if(G.comboT>0){G.comboT-=dt;if(G.comboT<=0){bankCombo(false);G.combo=0}}
  if(P.ground)ST.air0=null;
  ST.grace-=dt;ST.pop=Math.max(0,ST.pop-dt);

  if(ST.grace<=0)G.style=Math.max(0,G.style-dt*(G.combo?12+G.style*.075:26+G.style*.12));
  const rk=rankOf(G.style);
  if(rk>G.rank){ST.pop=.35;if(rk>2)sfx('rank',rk*2);if(rk===7){flash=Math.max(flash,.25);flashCol='#ff7ad9';stars(P.x,P.y-90,18)}}
  G.rank=rk;if(G.combo)ST.top=Math.max(ST.top,rk);G.peak=Math.max(G.peak,rk);
  AU.hype=rk>=5;
  for(const f of ST.feed)f.t+=dt;ST.feed=ST.feed.filter(f=>f.t<2);
  if(ST.banked&&(ST.banked.t+=dt)>2.2)ST.banked=null;
}
const num=n=>n.toLocaleString('en-GB');
function stxt(s,x,y,size,col,align='right'){
  X.font=`${size}px "VT323",monospace`;X.textAlign=align;X.lineJoin='round';X.strokeStyle='#12061f';X.lineWidth=size>40?7:4;X.strokeText(s,x,y);X.fillStyle=col;X.fillText(s,x,y);
}
function drawStyle(){
  const x=W-22;
  stxt('SCORE '+num(ST.score),18,108,22,'#fff','left');
  const rk=G.rank,col=RCOL[rk];
  if(G.style>3){
    const r=RANKS[rk],next=rk<7?RANKS[rk+1][0]:470,frac=clamp((G.style-r[0])/(next-r[0]),0,1);
    X.save();X.translate(x,56);const s=1+ST.pop*2.2;X.scale(s,s);X.rotate(-.06+Math.sin(G.time*3)*.02);stxt(r[1]||'…',0,0,rk>=6?58:54,col);X.restore();
    stxt(r[2]||'wake up a bit',x,74,19,col);

    const bw=168,bx=x-bw,by=80;
    X.fillStyle='#0d0718cc';X.fillRect(bx-3,by-3,bw+6,17);
    X.fillStyle='#ffffff22';X.fillRect(bx,by,bw,11);
    X.fillStyle=rk===7?['#ff7ad9','#ffe56b','#9ff6ff','#8dffb0'][Math.floor(G.time*10)%4]:col;X.fillRect(bx,by,bw*frac,11);
    X.fillStyle='#ffffffaa';X.fillRect(bx,by,bw*frac,3);
    if(ST.grace>0&&frac>0){X.fillStyle='#fff';X.fillRect(bx+bw*frac-3,by-3,3,17)}
    X.fillStyle='#0d0718';for(let i=1;i<10;i++)X.fillRect(bx+bw*i/10,by,2,11);
  }
  if(G.combo>1){const s=1+Math.max(0,G.comboT-2.05)*2;X.save();X.translate(x,128);X.scale(s,s);stxt(G.combo+' HITS',0,0,34,'#fff');X.restore();
    stxt(num(ST.combo)+'  ×'+MULT[ST.top],x,148,22,RCOL[ST.top]);
    X.fillStyle='#fff9';X.fillRect(x-90*clamp(G.comboT/2.2,0,1),153,90*clamp(G.comboT/2.2,0,1),2);
    stxt((ST.sky>=.5?'air '+ST.sky.toFixed(1)+'s  ':'')+'held '+ST.held.toFixed(1)+'s  ×'+comboScale().toFixed(2),x,172,18,'#9ff6ff')}
  ST.feed.forEach((f,i)=>{X.globalAlpha=clamp((2-f.t)*2,0,1);stxt(f.s,x+Math.max(0,.15-f.t)*200,(G.combo>1?192:171)+i*18,18,i?'#e4e7ff':'#ffe56b')});X.globalAlpha=1;
  const b=ST.banked;
  if(b&&!G.trial){X.globalAlpha=clamp((2.2-b.t)*2,0,1);const y=122-ease(clamp(b.t/.25,0,1))*6;
    stxt(b.dropped?'COMBO DROPPED':b.hits+' HIT COMBO  '+(RANKS[b.rank][1]||''),18,y+14,22,b.dropped?'#ff8a8a':RCOL[b.rank],'left');stxt('+'+num(b.total),18,y+40,28,'#fff','left');if(!b.dropped&&b.k>=1.05)stxt('held '+b.held.toFixed(1)+'s'+(b.sky>=.5?' · air '+b.sky.toFixed(1)+'s':'')+'  ×'+b.k.toFixed(2),18,y+60,18,'#9ff6ff','left');X.globalAlpha=1}
}

const TS=(id,key,name,o={})=>Object.assign({id,key,name,n:1},o);
const TRIAL=[
 TS('l1','L','Poke'),TS('l2','L','Backhand'),TS('k1','R','Double Smack'),TS('k2','L','Heel Turn'),TS('k3','R','Helping Hand',{tip:'the big hand slams them into a bounce'}),
 TS('dl','↓ L','Ankle Biter',{wait:[.72,1.15]}),TS('rise2','→ R (keep holding)','Up You Go',{n:3,tip:'hold R and you follow them up'}),
 TS('a1','L','Air Poke',{wait:[.28,.9],tip:'rise with them first'}),TS('ax1','R','Spin Cycle Up',{n:2}),TS('ax2','R','Spin Cycle Down',{n:2}),TS('ax3','PAUSE, L','Get Out Of My Dream',{tip:'wait for the ping'}),
 TS('chase','DASH','Chase',{tip:'while the yellow star is on them'}),TS('a1','L','Air Poke'),TS('a2','L','Air Backhand'),TS('ap1','PAUSE, L','Satellite',{n:3,wait:[.32,.65],tip:'wait for the ping'}),TS('ap2','L','Dial Tone'),
 TS('chase','DASH','Chase'),TS('ah1','R','Swat'),TS('ah2','R','Hang Up',{tip:'slams them down'}),
 TS('static','S','Static Pop',{wait:[.76,1.05],tip:'land, let them bounce up'}),TS('giant','R','Big Talk'),TS('chase','DASH','Chase'),
 TS('a1','L','Air Poke'),TS('a2','L','Air Backhand'),TS('a3','L','Air Heels'),TS('a4','L','Cartwheel'),
 TS('bite','↓ → ← L','Dinner Time'),TS('moon','↓ ↓ R','Blue Moon',{wait:[.36,.5],tip:'one small beat, then finish it'})
];
function startTrial(){G.trial={i:0,since:0,left:0,fail:null,failT:0,done:0,best:0};try{G.trial.best=+localStorage.getItem('lh-trial')||0}catch(_){}}
function trialEvent(id){
  const T=G.trial;if(!T||T.fail||T.done)return;
  const cur=TRIAL[T.i],prev=TRIAL[T.i-1];
  if(cur.id===id){T.i++;T.since=0;T.left=cur.n-1;T.best=Math.max(T.best,T.i);try{localStorage.setItem('lh-trial',T.best)}catch(_){}
    if(T.i===TRIAL.length){T.done=.001;sfx('full');word(P.x,P.y-170,'NICE!!','#ffe56b',44)}else sfx('ui');return}
  if(prev&&prev.id===id){if(T.left>0){T.left--;T.since=0}return}
  if(T.i>0&&id!=='chase')trialFail('wrong move: '+(MOVES[id]?MOVES[id].name:id));
}
function trialFail(why){const T=G.trial;if(!T||T.fail||T.done||!T.i)return;T.fail=why;T.failAt=T.i;T.failT=1.7;sfx('error')}
function trialUpdate(real){
  const T=G.trial;if(!T)return;
  T.since+=real;P.meter=100;
  const d=G.enemies[0];if(!d)return;
  if(T.done){T.done+=real;if(T.done>5)trialRestart();return}
  if(!T.fail&&T.i>0&&d.stun<=0&&!(d.chaseT>0))trialFail('they recovered');
  if(T.fail){T.failT-=real;if(T.failT<=0&&!d.air&&P.ground&&P.state==='free')trialRestart()}
}
function trialRestart(){
  const best=G.trial.best;resetPlayer();P.x=525;G.enemies=[makeEnemy('dummy',600,{spawnT:0})];G.summons=[];G.drops=[];G.shots=[];IN.dirs.length=0;IN.queue.length=0;styleReset(false);startTrial();G.trial.best=Math.max(best,G.trial.best);
}

function trialStep(e){
  if(e.id==='bite'||e.id==='moon')return COMBOS.find(c=>c.id===e.id);
  if(e.id==='chase')return {id:'t',steps:[Ds]};
  const dir=e.key.includes('↓')?'D':e.key.includes('→')?'F':e.key.includes('←')?'B':null;
  const b=/\bS\b/.test(e.key)?'special':/\bR\b/.test(e.key)?'heavy':'light';
  return {id:'t',steps:[Hit(e.id,b,dir,{wait:e.key.includes('PAUSE'),keep:e.key.includes('keep')})]};
}

function trialFace(c){
  if(!c.motion)return P.face;
  let f=P.face,prev=G.time;
  for(let i=IN.dirs.length-1;i>=0;i--){const e=IN.dirs[i];if(prev-e.t>.45)break;prev=e.t;f=e.f}
  return f;
}
function drawTrial(){
  const T=G.trial,w=Math.min(430,W-40),x=W/2-w/2,y=H-70;
  rr(x,y,w,68,8);X.fillStyle='#0d0718d8';X.fill();X.fillStyle='#ff7ad9';X.fillRect(x+6,y,(w-12)*T.i/TRIAL.length,4);
  if(T.done){txt('LUCID NIGHTMARE COMPLETE',W/2,y+32,30,'#ffe56b','center');txt(TRIAL.length+' inputs, never let them breathe',W/2,y+56,20,'#fff','center');return}
  if(T.fail){txt('DROPPED at step '+(T.failAt+1),W/2,y+32,28,'#ff8a8a','center');txt(T.fail+'  ·  best '+T.best+'/'+TRIAL.length,W/2,y+56,20,'#fff','center');return}
  const s=TRIAL[T.i],c=trialStep(s),face=trialFace(c),list=parts(c);
  const nx=TRIAL[T.i+1];let then='';
  if(nx){const nc=trialStep(nx);then='then: '+(nc.motion?nc.steps.map(q=>q.k==='tap'?DWORD[q.dir]:BTN[q.b][0]):parts(nc).map(p=>p.type==='dir'?DWORD[p.dir]:p.type==='plus'?'+':p.type==='wait'?'wait,':BTN[p.b][0])).join(' ')}

  X.save();X.font='16px VT323,monospace';const full=(T.i+1)+'/'+TRIAL.length+'  '+s.name,wide=X.measureText(full).width+X.measureText(then).width+30>w;X.restore();
  txt(wide?(T.i+1)+'/'+TRIAL.length:full,x+10,y+15,16,'#ff9ee6');
  if(then)txt(then,x+w-10,y+15,15,'#9a93b8','right');
  drawChips(list,W/2,y+19,Math.min(w-20,360),face,list[0].i,.78);
  const lead=c.motion?sentence(c):(()=>{const t=stepWords(c.steps[0]);return t[0].toUpperCase()+t.slice(1)})();
  const dir=!c.motion&&c.steps[0].dir,arrow=dir==='F'||dir==='B'?'  ('+arrowFor(dir,face)+' arrow)':'';
  if(s.wait&&T.i){

    const [lo,hi]=s.wait,go=T.since>=lo&&T.since<=hi,bw=w-20;
    txt(lead+arrow,W/2,y+61,15,'#fff','center');
    X.fillStyle='#ffffff22';X.fillRect(x+10,y+63,bw,4);X.fillStyle='#8dffb077';X.fillRect(x+10+bw*lo/(hi+.2),y+63,bw*(hi-lo)/(hi+.2),4);
    X.fillStyle=go?'#8dffb0':'#fff';X.fillRect(x+10+bw*clamp(T.since/(hi+.2),0,1)-3,y+61,6,8);
    if(go)txt('NOW!',W/2,y-8,34,'#8dffb0','center');else if(T.since<lo)txt('wait...',W/2,y-8,24,'#fff','center');
  }else txt(lead+arrow+(c.steps[0].keep?', keep holding':''),W/2,y+63,c.motion?16:17,'#fff','center');
  if(s.tip&&!s.wait)txt(s.tip,W/2,y-8,19,'#9ff6ff','center');
}

const RL={cv:null,x:null,bg:null,t:0,out:null,mask:null,rays:null,glow:null,motes:[],str:[],b:null};

const PANES=[[[720,103],[823,103],[821,190],[715,190]],[[830,103],[961,103],[961,190],[828,190]],
  [[715,196],[821,196],[815,339],[703,339]],[[828,196],[962,196],[958,339],[823,339]]];
const VEIL=[[682,103],[720,103],[715,190],[682,190]],VEIL2=[[682,196],[715,196],[703,339],[682,339]];
const WX=678,WY=100,WW=288,WH=242;

const SHAFTS=[[[716,150],[782,112],[560,640],[420,622]],[[790,192],[828,150],[668,650],[580,668]],[[852,170],[948,112],[842,600],[712,640]]];
const canvasOf=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
function poly(x,p){x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath()}
function roomInit(){
  if(RL.cv)return;
  RL.cv=$('room');RL.k=matchMedia('(pointer:coarse)').matches?.75:1;RL.cv.width=1280*RL.k;RL.cv.height=720*RL.k;RL.x=RL.cv.getContext('2d');
  RL.bg=new Image();RL.bg.onload=()=>roomDraw(0);RL.bg.src=ROOM_IMG;
  let [c,x]=canvasOf(WW,WH);x.translate(-WX,-WY);x.fillStyle='#000';
  for(const p of PANES){poly(x,p);x.fill()}
  x.globalAlpha=.34;for(const p of [VEIL,VEIL2]){poly(x,p);x.fill()}
  RL.mask=c;[RL.out]=canvasOf(WW,WH);

  [c,x]=canvasOf(160,90);x.scale(1/8,1/8);
  for(const [a,b,cc,d] of SHAFTS){const g=x.createLinearGradient((a[0]+b[0])/2,(a[1]+b[1])/2,(cc[0]+d[0])/2,(cc[1]+d[1])/2);
    g.addColorStop(0,'rgba(255,236,190,.9)');g.addColorStop(.55,'rgba(255,226,180,.5)');g.addColorStop(1,'rgba(255,214,170,0)');x.fillStyle=g;poly(x,[a,b,cc,d]);x.fill()}
  const [c2,x2]=canvasOf(80,45);x2.drawImage(c,0,0,80,45);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,160,90);x.drawImage(c2,0,0,160,90);
  RL.rays=c;
  [c,x]=canvasOf(32,32);const g=x.createRadialGradient(16,16,0,16,16,16);
  g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.25,'rgba(255,236,180,.75)');g.addColorStop(1,'rgba(255,220,150,0)');x.fillStyle=g;x.fillRect(0,0,32,32);RL.glow=c;

  for(let i=0;i<150;i++)RL.motes.push({s:i%3,u:Math.random(),v:Math.random(),r:Math.random()<.07?R(2.2,3.1):R(.7,1.9),sp:R(.006,.022),ph:R(0,TAU),tw:R(.7,2.4),wob:R(5,18),glint:Math.random()<.13});
}
function roomReset(){
  roomInit();RL.t=0;
  RL.b={x:787,y:128,vy:0,sq:0,next:1.2};
  RL.str=[];for(let i=0;i<13;i++)RL.str.push({x:787,y:166+i*14,px:787,py:166+i*14});
  roomDraw(0);
}

function roomSoft(){
  if(!RL.bg.complete||!RL.bg.naturalWidth)return;
  let from=RL.cv;
  for(const w of [320,128,56]){const [c,x]=canvasOf(w,Math.round(w*9/16));x.drawImage(from,0,0,c.width,c.height);from=c}
  const out=$('roomsoft'),x=out.getContext('2d');out.width=320;out.height=180;
  const [m,mx]=canvasOf(112,63);mx.drawImage(from,0,0,112,63);x.imageSmoothingQuality='high';x.drawImage(m,0,0,320,180);

  x.globalAlpha=.3;for(const [dx,dy] of [[-4,0],[4,0],[0,-4],[0,4]])x.drawImage(m,dx,dy,320,180);x.globalAlpha=1;
}

function curtain(x,x0,mid,x1,amp,ph){
  const y0=68,y1=440,h=GFX.fast?12:8,t=RL.t,src=roomBase(),gust=.6+.4*Math.sin(t*.43+ph);
  for(let y=y0;y<y1;y+=h){
    const k=(y-y0)/(y1-y0),env=Math.sin(Math.PI*Math.min(1,k*.82));
    const d=(Math.sin(t*1.5-k*3.2+ph)*.75+Math.sin(t*2.9-k*6+ph*2)*.25)*amp*env*gust;
    x.drawImage(src,x0*RL.k,y*RL.k,(mid-x0)*RL.k,h*RL.k,x0,y,mid-x0+d,h);
    x.drawImage(src,mid*RL.k,y*RL.k,(x1-mid)*RL.k,h*RL.k,mid+d,y,x1-mid-d,h);
  }
}

function roomBase(){
  const id=RL.k+(GFX.fast?'f':'p');
  if(RL.base&&RL.base.id===id)return RL.base;
  const [c,x]=canvasOf(1280*RL.k,720*RL.k);x.scale(RL.k,RL.k);x.drawImage(RL.bg,0,0,1280,720);
  if(GFX.fast){x.globalCompositeOperation='screen';x.globalAlpha=.27;x.drawImage(RL.rays,0,0,1280,720)}
  c.id=id;return RL.base=c;
}
function backlit(k,a){
  const key=k+'~lit'+a;if(IMG[key])return IMG[key];
  const i=IMG[k];if(!i||!i.width)return null;
  const [c,x]=canvasOf(i.width,i.height);x.drawImage(i,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(58,66,104,'+a+')';x.fillRect(0,0,c.width,c.height);
  return IMG[key]=c;
}
function flyer(x,k,cx,cy,w,t,rate,face,al,tilt=0,shade=0){
  const i=shade?backlit(k,shade):IMG[k];if(!i||!i.width)return;
  const h=w*i.height/i.width,f=Math.sin(t*rate);
  x.save();x.globalAlpha=al;x.translate(cx,cy-f*w*.07);x.rotate(tilt);
  if(k==='dove')x.scale(face,.74+.3*f);else x.scale(face*(.42+.58*Math.abs(f)),1);
  x.drawImage(i,-w/2,-h*.56,w,h);x.restore();
}
function outside(){
  const x=RL.out.getContext('2d'),t=RL.t;
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;x.clearRect(0,0,WW,WH);x.translate(-WX,-WY);

  x.save();x.beginPath();x.rect(WX,WY,WW,184);x.clip();
  for(const [k,y,w,sp,off,al] of [['pcloud',150,128,7,60,.6],['cloudP',226,160,4.5,290,.5],['cloudA',124,70,10,430,.55]]){
    const i=IMG[k];if(!i||!i.width)continue;const span=WW+w+90,px=WX-w+((off+t*sp)%span);
    x.globalAlpha=al;x.drawImage(i,px,y-w*i.height/i.width/2,w,w*i.height/i.width);
  }
  x.restore();x.globalAlpha=1;

  const P1=7.5,n=Math.floor((t+4.6)/P1),a=(t+4.6)%P1,dir=n%2?1:-1,base=[158,222,140,252][n%4];
  for(let i=0;i<4;i++){
    const d=a*62-i*29-(i%2)*8,px=dir>0?WX-30+d:WX+WW+30-d;
    flyer(x,'dove',px,base+[0,15,-13,9][i]+Math.sin(t*1.7+i*2)*6-a*3,[42,33,36,28][i],t+i*.37,11+i,-dir,1,-dir*.08,.52);
  }

  const P2=11,b=(t+8.4)%P2,m=Math.floor((t+8.4)/P2),d2=m%2?-1:1;
  if(b<2.6){const k=b/2.6,px=d2>0?lerp(WX-70,WX+WW+70,k):lerp(WX+WW+70,WX-70,k);
    flyer(x,'dove',px,150+Math.sin(k*Math.PI)*112,96,t,13,-d2,1,d2*(k-.5)*.7,.24)}

  flyer(x,'vbutterfly',895+Math.sin(t*.55)*58+Math.sin(t*1.9)*10,288+Math.sin(t*.83)*34+Math.sin(t*3.1)*6,30,t,16,1,1,Math.sin(t*1.3)*.35);
  x.globalAlpha=1;x.globalCompositeOperation='destination-in';x.drawImage(RL.mask,WX,WY);
}

function balloonStep(dt){
  const B=RL.b,TOP=120;
  B.next-=dt;if(B.next<=0){B.next=R(3,4.2);B.vy+=R(165,200)}
  B.vy-=190*dt;B.vy*=Math.pow(.86,dt);B.y+=B.vy*dt;
  if(B.y<TOP&&B.vy<0){B.y=TOP;const hit=-B.vy;B.vy=hit>16?hit*.68:0;B.sq=Math.max(B.sq,Math.min(.2,hit/420))}
  B.sq*=Math.pow(.004,dt);
  B.x=787+Math.sin(RL.t*.62)*15+Math.sin(RL.t*1.37)*5;

  const S=RL.str,kx=B.x-Math.sin(balloonTilt())*40,ky=B.y+41;
  S[0].x=kx;S[0].y=ky;
  for(let i=1;i<S.length;i++){const p=S[i],vx=(p.x-p.px)*.94,vy=(p.y-p.py)*.94;p.px=p.x;p.py=p.y;
    p.x+=vx+Math.sin(RL.t*1.8-i*.55)*7*dt;p.y+=vy+260*dt*dt}
  for(let n=0;n<7;n++)for(let i=1;i<S.length;i++){const p=S[i-1],q=S[i],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1,e=(l-14.5)/l;
    if(i===1){q.x-=dx*e;q.y-=dy*e}else{p.x+=dx*e*.5;p.y+=dy*e*.5;q.x-=dx*e*.5;q.y-=dy*e*.5}}
}
const balloonTilt=()=>Math.sin(RL.t*.62+1.3)*.11+Math.sin(RL.t*2.1)*.03;
function balloonDraw(x){
  const B=RL.b,S=RL.str;
  x.strokeStyle='rgba(112,92,96,.8)';x.lineWidth=1.3;x.lineJoin='round';x.beginPath();x.moveTo(S[0].x,S[0].y);
  for(let i=1;i<S.length-1;i++)x.quadraticCurveTo(S[i].x,S[i].y,(S[i].x+S[i+1].x)/2,(S[i].y+S[i+1].y)/2);
  x.stroke();
  const i=IMG.balloon;if(!i||!i.width)return;
  const w=64,h=w*i.height/i.width;
  x.save();x.translate(B.x,B.y);x.rotate(balloonTilt());
  const st=clamp(Math.abs(B.vy)/900,0,.07)*(B.sq>.03?0:1);
  x.translate(0,-h/2*B.sq);x.scale(1+B.sq*.85-st*.6,1-B.sq+st);
  x.drawImage(i,-w/2,-h/2,w,h);x.restore();
}
function roomDust(x){
  const t=RL.t;
  if(!GFX.fast){x.globalCompositeOperation='screen';x.globalAlpha=.25+.055*Math.sin(t*.7)+.025*Math.sin(t*1.9);x.drawImage(RL.rays,50,12,72,70,400,96,576,560)}
  x.globalCompositeOperation='lighter';
  const n=GFX.fast?70:150;
  for(let i=0;i<n;i++){
    const m=RL.motes[i],[a,b,c,d]=SHAFTS[m.s];
    const v=(m.v+t*m.sp)%1,u=m.u;
    const px=lerp(lerp(a[0],b[0],u),lerp(d[0],c[0],u),v)+Math.sin(t*.5+m.ph)*m.wob;
    const py=lerp(lerp(a[1],b[1],u),lerp(d[1],c[1],u),v)+Math.cos(t*.37+m.ph*1.7)*m.wob*.7;
    const tw=Math.pow(.5+.5*Math.sin(t*m.tw+m.ph),3),fade=Math.min(1,v*6,(1-v)*3);
    const al=fade*(.2+.75*tw),r=m.r*(1+tw*.35);
    x.globalAlpha=al;x.drawImage(RL.glow,px-r*1.9,py-r*1.9,r*3.8,r*3.8);
    if(m.glint&&tw>.45){const l=3+r*6*(tw-.45);x.globalAlpha=al;x.fillStyle='#fffbe8';x.fillRect(px-l,py-.6,l*2,1.2);x.fillRect(px-.6,py-l,1.2,l*2)}
  }

  for(let i=0;i<(GFX.fast?14:24);i++){const m=RL.motes[i*5],v=(m.v+t*m.sp*.8)%1,px=205+m.u*95+Math.sin(t*.4+m.ph)*m.wob+v*30,py=150+v*340+Math.cos(t*.5+m.ph)*9;
    const tw=Math.pow(.5+.5*Math.sin(t*m.tw*1.2+m.ph),3),r=m.r;x.globalAlpha=Math.min(1,v*6,(1-v)*4)*(.12+.6*tw);x.drawImage(RL.glow,px-r*2,py-r*2,r*4,r*4)}
  x.globalAlpha=1;x.globalCompositeOperation='source-over';
}

function telly(x){
  const t=RL.t,Q=[[464,282],[536.5,282],[536.5,340],[465,341.5]];
  x.save();x.beginPath();x.moveTo(Q[0][0]+3,Q[0][1]);x.lineTo(Q[1][0]-3,Q[1][1]);x.quadraticCurveTo(Q[1][0],Q[1][1],Q[1][0],Q[1][1]+3);x.lineTo(Q[2][0],Q[2][1]-3);x.quadraticCurveTo(Q[2][0],Q[2][1],Q[2][0]-3,Q[2][1]);x.lineTo(Q[3][0]+3,Q[3][1]);x.quadraticCurveTo(Q[3][0],Q[3][1],Q[3][0],Q[3][1]-3);x.lineTo(Q[0][0],Q[0][1]+3);x.quadraticCurveTo(Q[0][0],Q[0][1],Q[0][0]+3,Q[0][1]);x.closePath();x.clip();
  const g=x.createLinearGradient(0,282,0,342);g.addColorStop(0,'#14131f');g.addColorStop(1,'#1d1a2a');x.fillStyle=g;x.fillRect(462,279,78,66);
  x.fillStyle='#ffffff0a';x.beginPath();x.moveTo(464,282);x.lineTo(497,282);x.lineTo(472,342);x.lineTo(464,342);x.fill();
  const bk=(t+2.2)%4.6,shut=p=>p<0||p>.16?0:Math.sin(Math.PI*p/.16),open=1-Math.max(shut(bk),shut(bk-.26));
  for(const ex of [488.8,514.3]){
    const glow=x.createRadialGradient(ex,309,1,ex,309,13);glow.addColorStop(0,'rgba(150,205,255,'+(.3*open).toFixed(3)+')');glow.addColorStop(1,'rgba(150,205,255,0)');x.fillStyle=glow;x.fillRect(ex-13,296,26,26);
    x.fillStyle='#d4f0ff';x.beginPath();x.ellipse(ex,309.2,6.3,Math.max(.6,3.3*open),0,0,TAU);x.fill();
  }
  x.fillStyle='#00000018';for(let y=283+(t*3)%3;y<342;y+=3)x.fillRect(462,y,78,1);
  x.restore();
}
function roomDraw(dt){
  const x=RL.x;if(!x||!RL.b||!RL.bg.complete||!RL.bg.naturalWidth)return;

  if(dt){RL.acc=(RL.acc||0)+dt;if(RL.acc<1/31)return;dt=Math.min(RL.acc,1/20);RL.acc=0;RL.t+=dt;balloonStep(dt)}
  x.setTransform(RL.k,0,0,RL.k,0,0);
  x.drawImage(roomBase(),0,0,1280,720);
  curtain(x,630,704,746,7,0);curtain(x,946,973,987,5,2.2);
  outside();x.drawImage(RL.out,WX,WY);
  telly(x);
  roomDust(x);
  balloonDraw(x);
}

const MISSIONS=[{id:'m1',name:'Mission 01 · Fall Asleep',par:{style:161000,time:300,slow:690,evades:12,quick:8,held:20,sky:3.5,chain:35,variety:12}},
  {id:'m2',name:'Mission 02 · Nostalgia Pool',par:{style:178000,time:340,slow:720,evades:14,quick:9,held:24,sky:4,chain:40,variety:14}},
  {id:'m3',name:'Mission 03 · c_i_t_y.exe',par:{style:203000,time:390,slow:810,evades:20,quick:12,held:28,sky:4.5,chain:45,variety:16}},
  {id:'m4',name:'Mission 04 · maze_of_wonders',par:{style:210000,time:400,slow:820,evades:20,quick:12,held:28,sky:4.5,chain:45,variety:16}},
  {id:'m5',name:'Mission 05 · maj3sty_motel',motel:1,par:{style:280000,time:760,slow:1500,evades:30,quick:16,held:30,sky:4.5,chain:45,variety:18}}];
const msFresh=id=>({id,hits:0,evades:0,quick:0,held:0,sky:0,variety:0,taken:0,areaMark:0,clean:false,said:{},pop:null});
let MS=msFresh(0);
function missionReset(){MS=msFresh(G.level)}

const QUICK_WINDOW=.09;
function dodged(quick){
  if(quick){MS.quick++;bonus('QUICKTIME',400,12,.6);word(P.x,P.y-165,'QUICKTIME!','#8dffb0',30);slowmo=Math.max(slowmo,.2);sfx('reflect',1.5)}
  else{MS.evades++;bonus('EVASION',200,10,.15)}
}
function threat(a,touching,near,dmg,fromX){
  if(a.spent||P.state==='dead'||G.won)return false;
  if(touching){
    a.touched=true;
    if(hurtPlayer(dmg,fromX)){a.spent=true;MS.hits++;return true}
    if(P.dashT>0){a.spent=true;dodged(P.t-P.dashAt<=QUICK_WINDOW)}
    return false;
  }
  if(near&&!a.touched)a.near=true;
  return false;
}

function threatEnd(a){if(a&&a.near&&!a.touched&&!a.spent&&P.state!=='dead'&&P.state!=='hurt'){a.spent=true;dodged(true)}if(a)a.near=false}

const DEATH_PTS=[100,84,72,62,53,45,38,32,27,24,22,20];
const GRADES=[[0,'D','restless sleeper'],[35,'C','light sleeper'],[50,'B','daydreamer'],[62,'A','deep sleeper'],[74,'S','sweet dreams'],[85,'SS','lost in it'],[93,'SSS','never wanted to wake up']];

const LUCID_RANK=[101,'L','lucid.'];
const allSSS=rows=>rows.every(r=>gradeOf(r.pts)[1]==='SSS');
const gradeOf=v=>{let g=GRADES[0];for(const x of GRADES)if(v>=x[0])g=x;return g};
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function grade(m,s){
  s={held:0,sky:0,variety:0,best:0,deaths:0,quick:0,taken:1,peak:0,clean:false,...s};
  const p=m.par,c=v=>Math.round(clamp(v,0,100));
  const rows=[
    {k:'style',name:'Style',val:num(s.score),pts:c(100*Math.pow(s.score/p.style,.7)),w:.3},
    {k:'time',name:'Time',val:mmss(s.time),pts:c(100-80*(s.time-p.time)/(p.slow-p.time)),w:.17},

    {k:'deaths',name:'Deaths',val:String(s.deaths),pts:DEATH_PTS[Math.min(s.deaths,DEATH_PTS.length-1)],w:.17},
    {k:'quick',name:'Quicktimes',val:String(s.quick),pts:c(100*s.quick/p.quick),w:.06},

    {k:'held',name:'Longest combo',val:s.held.toFixed(1)+'s',pts:c(100*Math.pow(s.held/p.held,.8)),w:.09,rec:1},
    {k:'sky',name:'Longest air combo',val:s.sky.toFixed(1)+'s',pts:c(100*Math.pow(s.sky/p.sky,.8)),w:.09,rec:1},
    {k:'chain',name:'Most hits',val:String(s.best),pts:c(100*Math.pow(s.best/p.chain,.8)),w:.06,rec:1},
    {k:'variety',name:'Moves in one combo',val:String(s.variety),pts:c(100*s.variety/p.variety),w:.06,rec:1}
  ];

  if(!s.taken)rows[3].pts=Math.max(rows[3].pts,62);
  const base=Math.round(rows.reduce((a,r)=>a+r.pts*r.w,0));
  const got=earnedBonuses(m,s),extra=got.reduce((a,b)=>a+b.pts,0),total=Math.min(100,base+extra);
  return {rows,base,got,extra,total,rank:allSSS(rows)?LUCID_RANK:gradeOf(total),m};
}

const WK={on:false,phase:'',t:0,preview:false,res:null,shown:0,sx:0,sy:0};
function startEnding(preview){
  const m=MISSIONS[MS.id];
  bankCombo(false);
  const s=preview?{score:148400,time:372,quick:4,deaths:2,best:31,held:17.6,sky:11.2,variety:13,taken:7,clean:true,peak:5}:{score:ST.score,time:G.run,quick:MS.quick,deaths:G.deaths,best:G.best,held:MS.held,sky:MS.sky,variety:MS.variety,taken:MS.taken,clean:MS.clean,peak:G.peak};
  const res=grade(m,s);res.s=s;res.name=m.name;res.preview=!!preview;

  res.next=!preview&&MS.id<MISSIONS.length-1?MS.id+1:null;
  if(G.baked){res.next=null;res.baked=true}
  if(res.next!==null)setLastLevel(res.next);
  if(!preview&&!G.baked){let b=null;try{b=JSON.parse(localStorage.getItem('lh-'+m.id)||'null')}catch(_){}
    res.fresh=!b||res.total>b.total;res.best=res.fresh?res.total:b.total;

    const isL=res.rank[1]==='L',hadL=!!(b&&b.L);
    try{if(res.fresh||isL&&!hadL)localStorage.setItem('lh-'+m.id,JSON.stringify(isL||hadL?{total:res.best,L:1}:{total:res.best}))}catch(_){}}
  Object.assign(WK,{on:true,phase:'close',t:0,res,preview:!!preview,shown:0,said:{}});
  G.mode='wake';show('');
  Object.assign(P,{state:'free',move:null,vx:0,vy:0,lid:0,inv:0,dashT:0,face:1,hurtT:-9,recover:false,blink:1});
  G.enemies=[];G.shots=[];G.drops=[];G.hazards=[];G.summons=[];G.moonT=0;FX=[];IN.held={};IN.queue=[];flash=0;shake=0;glitch=0;slowmo=0;hitstop=0;
  roomReset();
  if(AU.ctx)AU.mus.gain.setTargetAtTime(0.0001,AU.ctx.currentTime,.7);
}
const once=(k,f)=>{if(!WK.said[k]){WK.said[k]=1;f()}};
function note(f,d,o){if(AU.ctx&&AU.sfxOn)tone(f,d,Object.assign({at:AU.ctx.currentTime+(o.in||0)},o))}
function wakePhase(p){
  WK.phase=p;WK.t=0;WK.said={};const el=$('wake');
  el.dataset.phase=p;el.hidden=false;
  if(p==='static'){G.mode='woke';setSong(null)}
  if(p==='room'){roomDraw(0);roomSoft()}
  if(p==='report')buildReport();
}

function wakeDream(dt){
  WK.t+=dt;G.time+=dt;P.t+=dt;const t=WK.t;
  P.y=Math.min(FLOOR,P.y+620*dt);P.ground=P.y>=FLOOR;P.blink=1;

  const K=[[0,0],[.7,0],[1.25,.55],[1.55,.2],[2.15,.8],[2.4,.55],[3.05,1]];
  let v=1;for(let i=1;i<K.length;i++)if(t<K[i][0]){v=lerp(K[i-1][1],K[i][1],ease((t-K[i-1][0])/(K[i][0]-K[i-1][0])));break}
  P.lid=v;P.cone.a=lerp(P.cone.a,v*.35,dt*3);
  if(t>1)once('a',()=>note(523,1.4,{type:'sine',v:.12,echo:.6}));
  if(t>2)once('b',()=>note(392,1.6,{type:'sine',v:.12,echo:.6}));
  if(t>2.95)once('c',()=>note(262,2,{type:'sine',v:.14,echo:.6}));
  if(t>3.9)wakePhase('static');
}
function wakeScreen(dt){
  WK.t+=dt;const t=WK.t;

  if(WK.phase!=='static')roomDraw(dt);
  if(WK.phase==='static'){
    drawStatic(t);
    once('h',()=>{if(AU.ctx&&AU.sfxOn){hiss(1.9,{f:2400,v:.28,type:'bandpass'});tone(58,1.9,{type:'sawtooth',v:.07})}});
    if(t>1.75)once('o',()=>note(1900,.22,{type:'square',v:.09}));
    if(t>2.35){wakePhase('room');note(90,.12,{type:'square',v:.14})}
  }else if(WK.phase==='room'){

    if(t>.7)once('p',()=>{for(const [f,d] of [[261.6,0],[329.6,.25],[392,.5],[493.9,.75]])note(f,4.5,{type:'sine',v:.05,in:d,echo:.5})});
    for(const [k,at] of [['b1',1.3],['b2',2.2],['b3',3.9],['b4',5.1]])if(t>at)once(k,()=>{for(let i=0;i<3;i++)note(2600+R(-200,500),.07,{type:'sine',v:.035,in:i*.11,to:3600,echo:.3})});
    if(t>5.6)wakePhase('report');
  }else if(WK.phase==='report'){
    const rows=$('report').querySelectorAll('.row'),want=Math.min(rows.length+1,Math.floor((t-.5)/.32)+1);
    while(WK.shown<want){
      if(WK.shown<rows.length){rows[WK.shown].classList.add('in');if(AU.ctx&&AU.sfxOn)for(let i=0;i<4;i++)hiss(.06,{at:AU.ctx.currentTime+i*.09,f:3800+R(-700,900),v:.09,q:2.5});note(660*2**(WK.shown*2/12),.12,{type:'triangle',v:.12})}
      else{$('report').classList.add('stamped');if(AU.ctx&&AU.sfxOn)sfx('full');note(70,.35,{type:'sine',v:.3});
        if(WK.res.rank[1]==='L')[523,659,784,988,1175,1568].forEach((hz,i)=>note(hz,1.3,{type:'sine',v:.14,in:.25+i*.11}))}
      WK.shown++;
    }
  }
}
let noiseCtx=null,noiseData=null;
function drawStatic(t){
  const c=$('static');
  if(!noiseCtx){c.width=220;c.height=140;noiseCtx=c.getContext('2d');noiseData=noiseCtx.createImageData(220,140)}
  const d=noiseData.data,band=(t*190)%190-30;
  for(let y=0,i=0;y<140;y++){const lift=Math.abs(y-band)<14?70:0,row=Math.random()<.04?-80:0;
    for(let x=0;x<220;x++,i+=4){const n=Math.random()*215+lift+row;d[i]=n;d[i+1]=n;d[i+2]=n+8;d[i+3]=255}}
  noiseCtx.putImageData(noiseData,0,0);
  c.classList.toggle('collapse',t>1.8);
}

function scribble(loops,seed,w){
  let k=seed*97+13;const r=()=>(k=(k*48271)%2147483647)/2147483647-.5;
  const pts=[],n=Math.round(14*loops);
  for(let i=0;i<=n;i++){const a=-2.4+i/14*TAU,j=1+r()*.09+(i/n-.5)*.09;pts.push([50+Math.cos(a)*45*j,50+Math.sin(a)*43*j+r()*3])}
  let d='M'+pts[0].map(v=>v.toFixed(1)).join(' ');
  for(let i=1;i<n;i++){const p=pts[i],q=pts[i+1];d+=' Q'+p.map(v=>v.toFixed(1)).join(' ')+' '+((p[0]+q[0])/2).toFixed(1)+' '+((p[1]+q[1])/2).toFixed(1)}
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" stroke-width="${w}" d="${d}"/></svg>`;
}
function tornEdge(){
  const p=[],j=a=>(Math.random()*a).toFixed(1);
  for(let i=0;i<=34;i++)p.push(`${(i/34*100).toFixed(1)}% ${j(6)}px`);
  p.push('100% 100%');
  for(let i=34;i>=0;i--)p.push(`${(i/34*100).toFixed(1)}% calc(100% - ${j(5)}px)`);
  return 'polygon('+p.join(',')+')';
}

const STUCK={};
function outlineSticker(img){
  const src=img.getAttribute('src');
  const paint=()=>{
    if(!STUCK[src]){
      const a=new Image();a.onload=()=>{
        const w=120,h=Math.round(w*a.naturalHeight/a.naturalWidth),p=6,e=3.2;
        const white=document.createElement('canvas');white.width=w;white.height=h;const wx=white.getContext('2d');wx.drawImage(a,0,0,w,h);wx.globalCompositeOperation='source-in';wx.fillStyle='#fff';wx.fillRect(0,0,w,h);
        const c=document.createElement('canvas');c.width=w+p*2;c.height=h+p*2+6;const x=c.getContext('2d');
        x.shadowColor='#0006';x.shadowBlur=7;x.shadowOffsetY=6;x.drawImage(white,p,p);x.shadowColor='transparent';
        for(let i=0;i<12;i++)x.drawImage(white,p+Math.cos(i/12*TAU)*e,p+Math.sin(i/12*TAU)*e);
        x.drawImage(a,p,p,w,h);STUCK[src]=c.toDataURL();img.src=STUCK[src];
      };a.src=src;
    }else img.src=STUCK[src];
  };paint();
}
function paintPolaroid(c){
  const x=c.getContext('2d');c.width=240;c.height=230;
  const put=(k,cx,cy,w,rot=0,flip=1)=>{const i=IMG[k];if(!i||!i.width)return;const h=w*i.height/i.width;x.save();x.translate(cx,cy);x.rotate(rot);x.scale(flip,1);x.drawImage(i,-w/2,-h/2,w,h);x.restore()};
  const sky=IMG.sky&&IMG.sky.width?IMG.sky:null;
  if(sky){const k=Math.max(240/sky.width,230/sky.height);x.drawImage(sky,(240-sky.width*k)/2,(230-sky.height*k)/2,sky.width*k,sky.height*k)}else{x.fillStyle='#9db7e8';x.fillRect(0,0,240,230)}
  put('moon',196,46,60);put('handB',58,150,66,-.2);put('shoeB',88,204,66);put('tv',122,126,112,-.05);put('cone',126,54,68,.12);put('shoeF',156,208,70);put('handF',190,160,80,.25);

  const g=x.createRadialGradient(120,110,20,120,115,170);g.addColorStop(0,'#fff0');g.addColorStop(1,'#2a0a3a99');x.fillStyle=g;x.fillRect(0,0,240,230);
  x.fillStyle='#ff6ad522';x.fillRect(0,0,240,230);
  for(let i=0;i<900;i++){x.fillStyle=i%2?'#ffffff30':'#00000030';x.fillRect(Math.random()*240,Math.random()*230,1.5,1.5)}
}
function buildReport(){
  const r=WK.res,s=r.s,rank=r.rank[1];
  const sticker=(k,cls)=>typeof SRC!=='undefined'&&SRC[k]?`<img class="stick ${cls}" src="${SRC[k]}" alt="">`:'';
  const torn=tornEdge();
  $('report').className='';
  $('report').innerHTML=`
  <figure class="polaroid"><i class="tape"></i><canvas aria-label="A faded photo of a TV-headed figure in a traffic cone hat"></canvas><figcaption>who was that??</figcaption></figure>
  <i class="tape t1"></i><i class="tape t2"></i>${sticker('vbutterfly','s1')}${sticker('pixheart','s2')}
  <div class="sheet"><div class="shade" aria-hidden="true"><i style="clip-path:${torn}"></i></div><div class="paper" style="clip-path:${torn}"><span class="holes"></span>
    <div class="date"><span>dream journal</span><span>7:00 am, still half asleep</span></div>
    <h2><mark>${r.name}</mark></h2>
    <div class="pages"><div class="grid"><div class="rows">${r.rows.map((x,i)=>{const g=gradeOf(x.pts)[1];return (x.rec&&!r.rows[i-1].rec?'<div class="sub">combo records</div>':'')+`<div class="row"><span class="n">${x.name.toLowerCase()}</span><span class="dots"></span><span class="v">${x.val}</span><b class="g${g}">${g}${scribble(1.15,i+2,2.2)}</b></div>`}).join('')}</div>
    <div class="total"><span>so how was it?</span><div class="big">${scribble(2.1,r.total+5,2.6)}<b class="g${rank}${rank.length>1?' long':''}">${rank}</b></div><em>${r.rank[2]}</em><small>${r.total} / 100${r.preview?'':r.fresh?' · new best!!':' · best '+r.best}</small></div></div>
    <div class="bonuses"><div class="sub"><span>optional bonuses</span><i>${r.base}${r.extra?' + '+r.extra+' = '+r.total:''}</i></div><ul>${BONUSES.filter(b=>!b.need||b.need(r.m)).map(b=>{const on=r.got.includes(b);return `<li class="${on?'on':'off'}"><b>${on?'★':'☆'} ${b.name.toLowerCase()}</b><span>${bonusHow(b,r.m)}</span><i>+${b.pts}</i></li>`}).join('')}</ul><p>skipping these never costs you anything</p></div></div>
    ${r.next!==null&&r.next!==undefined?`<p class="ask">ready for the next one? <b>0${r.next+1} · ${levelFile(r.next).name}</b></p>`:r.preview?'':'<p class="ask">that\'s every dream there is, for now.</p>'}
    <div class="foot${r.next!==null&&r.next!==undefined?' three':''}"><button id="bonusFlip">★ bonuses ${r.extra?'+'+r.extra:''}</button>${r.next!==null&&r.next!==undefined?'<button id="wakeDone" class="quiet">not yet</button><button id="wakeNext">next level ➜</button>':'<button id="wakeDone">go back to sleep ➜</button>'}</div>
  </div></div>
  ${r.preview?'<div class="note">just a preview!<br>made-up numbers</div>':''}`;
  paintPolaroid($('report').querySelector('canvas'));
  $('report').querySelectorAll('img.stick').forEach(outlineSticker);
  $('wakeDone').onclick=()=>endWake();
  if($('wakeNext'))$('wakeNext').onclick=()=>{const n=WK.res.next;endWake();startGame(false,n)};
  $('bonusFlip').onclick=()=>{const on=$('report').querySelector('.paper').classList.toggle('flip');$('bonusFlip').textContent=on?'◂ grades':'★ bonuses '+(r.extra?'+'+r.extra:'')};
  WK.shown=0;
}
function endWake(){
  WK.on=false;P.lid=0;const el=$('wake');el.hidden=true;el.dataset.phase='';$('static').classList.remove('collapse');
  if(AU.ctx)AU.mus.gain.setTargetAtTime(.34,AU.ctx.currentTime,.2);
  $('quit').onclick();
}

function wakeSkip(){
  if(!WK.on||WK.t<1.2)return;
  if(WK.phase==='close')wakePhase('static');
  else if(WK.phase==='static'){wakePhase('room')}
  else if(WK.phase==='room')wakePhase('report');
  else if(WK.phase==='report')WK.t=Math.max(WK.t,9);
}

const Hit=(move,b,dir,o={})=>Object.assign({k:'press',move,b,dir},o);
const Tap=dir=>({k:'tap',dir});
const Jp={k:'jump'},Ds={k:'dash'};
const L_=(m,d,o)=>Hit(m,'light',d,o),R2=(m,d,o)=>Hit(m,'heavy',d,o),Sp=(m,o)=>Hit(m,'special',null,o),W8={wait:true};
const CB=(id,name,steps,note,o={})=>Object.assign({id,name,steps,note},o);
const COMBO_LIST=[
 ['Your combos',[
  CB('shot','Heel Delivery',[Tap('D'),Tap('F'),Sp('shoe')],'stiletto shot. stuns from range, bounces you up',{motion:1,fresh:1}),
  CB('pillowtalk','Pillow Talk',[Tap('F'),Tap('D'),Tap('F'),Sp('pillow')],'summon a pillow and bash them away. 12 signal. chaseable',{motion:1,fresh:1}),
  CB('pillowfight','Pillow Fight',[Tap('F'),Tap('D'),Tap('F'),Sp('pillow'),L_('pfight','B')],'The Cat gets behind them with its own pillow and sends them back to you',{motion:1,fresh:1}),
  CB('barge','Coming Through',[Tap('U'),Tap('B'),Sp('barge')],'shoulder charge. you spring off whatever it hits',{motion:1,fresh:1}),
  CB('bloom','Cone Bloom',[L_('l1'),Sp('cjab'),R2('cboom')],'the cone gets VERY big',{fresh:1}),
  CB('bloomstop','Bloom Into Stop Sign',[L_('l1'),Sp('cjab'),R2('cboom'),L_('boom1','U'),Sp('halt')],'blast them away, drag them back, STOP.',{fresh:1}),
  CB('catdrop','Cat Drop',[L_('l1'),Sp('cjab'),Sp('craise'),L_('call2','B'),Sp('catslam')],'skip the last S and the cat just fades away',{fresh:1}),
  CB('stop','Stop Sign Sentence',[R2('h1'),L_('sw1','F'),R2('uk','F'),L_('boom1','U'),Sp('halt')],'under-kick sends them flying, the leg drags them back, STOP.'),
  CB('pop','Pop Rocks',[L_('l1'),R2('x1'),R2('x2')],'twin heels, then boom'),
  CB('rise','Up You Go',[L_('dl','D'),R2('rise2','F',{keep:1})],'keep holding HEAVY to follow them up'),
  CB('hand','Helping Hand',[L_('l1'),L_('l2'),R2('k1'),L_('k2'),R2('k3')],'ends in a giant hand slam'),
  CB('spin','Spin Cycle',[Jp,L_('a1'),R2('ax1'),R2('ax2'),L_('ax3',null,W8)],'chaseable at the end'),
  CB('cat','Missed Call',[R2('h1'),L_('sp1'),L_('call','B')],'the cat will take it from here'),
 ]],
 ['Special motions',[
  CB('grow','Growth Spurt',[Tap('F'),Tap('D'),L_('shroom',null,{keep:1})],'keep holding LIGHT to follow',{motion:1}),
  CB('heal','Kiss It Better',[Tap('F'),Tap('B'),Tap('F'),Tap('B'),R2('bandaid')],'touch the bandaid to heal. 14s cooldown',{motion:1}),
  CB('pillar','Load Bearing',[Tap('U'),Tap('F'),R2('pillar')],'be quick. 20 signal',{motion:1}),
  CB('bite','Dinner Time',[Tap('D'),Tap('F'),Tap('B'),L_('bite')],'30 signal',{motion:1}),
  CB('rew','Rewind Rush',[Tap('B'),Tap('F'),L_('rewind')],'',{motion:1}),
  CB('house','House Call',[Tap('D'),Tap('F'),L_('hands')],'flying hands',{motion:1}),
  CB('sure','Are You Sure?',[Tap('B'),Tap('F'),R2('sure')],'35 signal',{motion:1}),
  CB('moon','Blue Moon',[Tap('D'),Tap('D'),R2('moon')],'needs full signal',{motion:1}),
 ]],
 ['Special button',[
  CB('pop1','Static Pop',[Sp('static')],'12 signal'),
  CB('big','Big Talk',[Sp('static'),R2('giant')],'giant punch. Chaseable'),
  CB('time',"Time's Up",[Sp('static'),Sp('surge'),L_('whip'),L_('glass')],'ends with the hourglass'),
 ]],
 ['One button + direction',[
  CB('keepup','Keep It Up',[L_('ul','U',{hold:1})],'keeps them airborne. works in the air too'),
  CB('heads','Heads Up',[R2('uh','U',{hold:1})],'pops them up. jump after them'),
  CB('upblast','Up And Away',[Hit('skys','special','U',{hold:1})],'12 signal. up and forward. chaseable'),
  CB('digdeep','Dig Deep',[Hit('digs','special','D')],'12 signal. launches everyone close'),
  CB('upper','Stiletto Uppercut',[L_('bl','B',{keep:1})],'keep holding LIGHT to follow'),
  CB('wake','Wake-Up Call',[R2('bh','B',{charge:1})],'hold HEAVY to charge. Chaseable'),
  CB('lunge','Heel Lunge',[L_('fl','F')],'start walking, hit LIGHT straight away'),
  CB('deliv','Hand Delivery',[R2('fh','F')],'start walking, hit HEAVY straight away'),
  CB('ankle','Ankle Biter',[L_('dl','D')],''),
  CB('soft','Floor Is Soft',[R2('dh','D')],''),
 ]],
 ['After a dash',[
  CB('adsw','Stiletto Sweep',[Ds,L_('adl')],'press it as you dash, or just after'),
  CB('adflip','Somersault Slam',[Ds,R2('adh')],'ground dashes only. bounces them back up'),
  CB('adrush','Static Rush',[Ds,Sp('ads')],'12 signal. Static Pop, aimed forward'),
 ]],
 ['Ground strings',[
  CB('five','Five-Piece',[L_('l1'),L_('l2'),L_('l3'),L_('l4'),L_('l5')],''),
  CB('heavy3','Cone Slam',[R2('h1'),R2('h2'),R2('h3')],''),
  CB('flurry','Static Flurry',[L_('l1'),L_('l2'),L_('p1',null,W8),L_('p2')],''),
  CB('sew','Sewing Machine',[L_('l1'),L_('l2'),L_('l3'),L_('q1',null,W8),L_('q2')],'ends in a launcher'),
  CB('drill','Cone Drill',[L_('l1'),L_('l2'),L_('l3'),L_('l4'),R2('drill')],''),
  CB('surf','Channel Surf',[R2('h1'),R2('s1',null,W8),R2('s2')],''),
 ]],
 ['In the air',[
  CB('air4','Air String',[Jp,L_('a1'),L_('a2'),L_('a3'),L_('a4')],''),
  CB('sat','Satellite',[Jp,L_('a1'),L_('a2'),L_('ap1',null,W8),L_('ap2')],'chaseable at the end'),
  CB('hang','Hang Up',[Jp,R2('ah1'),R2('ah2')],'slams them down'),
  CB('met','Heel Meteor',[Jp,R2('dive','D')],'the higher you drop from, the harder it lands'),
  CB('pogo1','Pogo Heel',[Jp,L_('pogo','D')],'bounce off their head. do it while running for extra speed'),
 ]],
];
const COMBOS=COMBO_LIST.flatMap(g=>g[1]);
const BTN={light:['LIGHT','#9ff6ff'],heavy:['HEAVY','#ff8ad4'],special:['S','#8dffb0'],jump:['JUMP','#e9e6f5'],dash:['DASH','#ffe56b']};
const DWORD={F:'forward',B:'back',D:'down',U:'up'};

const arrowFor=(dir,face)=>dir==='U'?'up':dir==='D'?'down':(dir==='F')===(face>0)?'right':'left';

function stepWords(s){
  const b=s.k==='press'?BTN[s.b][0]:'';
  if(s.k==='tap')return 'tap '+DWORD[s.dir];
  if(s.k==='jump')return 'jump';
  if(s.k==='dash')return 'dash';
  let t=b;
  if(s.dir==='U')t=s.hold?'hold up + '+b:'tap up, then '+b;
  else if(s.dir)t=(s.charge?'hold '+DWORD[s.dir]+' and hold ':'hold '+DWORD[s.dir]+' + ')+b;
  if(s.k==='press'&&s.b==='special'&&!s.dir)t='press S';
  if(s.wait)t='wait for the ping, then '+t;
  return t;
}
function sentence(c){
  const w=c.steps.map(stepWords);
  if(c.motion){
    const taps=c.steps.filter(s=>s.k==='tap').map(s=>DWORD[s.dir]),last=w[w.length-1];
    const t=taps.join(', then ').replace('down, then down','down twice');
    return 'Go '+t+', then '+last;
  }
  const s=w.join(', then ');return s[0].toUpperCase()+s.slice(1);
}

function parts(c){
  const out=[];
  c.steps.forEach((s,i)=>{
    if(s.wait)out.push({i,type:'wait'});
    if(s.dir)out.push({i,type:'dir',dir:s.dir});
    if(s.dir&&s.k==='press')out.push({i,type:'plus',join:1});
    if(s.k!=='tap')out.push({i,type:'btn',b:s.k==='press'?s.b:s.k});
  });
  return out;
}
const SVGA={right:'M4 8h8V3l9 9-9 9v-5H4z'};
const ROT={right:0,down:90,left:180,up:270};
function chipHTML(p,face){
  if(p.type==='wait')return '<span class="chip wait">wait…</span>';
  if(p.type==='plus')return '<span class="plus">+</span>';
  if(p.type==='dir'){const a=arrowFor(p.dir,face);return `<span class="chip dir" aria-label="${DWORD[p.dir]}, ${a} arrow"><svg viewBox="0 0 24 24"><path transform="rotate(${ROT[a]} 12 12)" d="${SVGA.right}"/></svg><i>${DWORD[p.dir]}</i></span>`}
  return `<span class="chip btn" style="--c:${BTN[p.b][1]}">${BTN[p.b][0]}</span>`;
}

const TABS=[['combos','Combos'],['special','Special Combos'],['signal','Signal Moves'],['basics','Basics'],['tips','Tips']];

const signalCost=c=>c.steps.reduce((t,s)=>t+(s.move&&MOVES[s.move]&&MOVES[s.move].cost||0),0);
const isBasic=c=>COMBO_LIST.some(g=>(g[0]==='One button + direction'||g[0]==='After a dash')&&g[1].includes(c))||c.steps.length===1;
function tabOf(c){
  if(c.motion)return 'signal';
  if(isBasic(c))return 'basics';
  return c.steps.some(s=>s.b==='special')?'special':'combos';
}
function tabGroups(tab){
  const list=COMBOS.filter(c=>tabOf(c)===tab),groups=(...g)=>g.map(([title,f])=>[title,list.filter(f)]).filter(g=>g[1].length);
  const from=name=>c=>COMBO_LIST.some(g=>g[0]===name&&g[1].includes(c));
  const ground=from('Ground strings'),air=c=>!ground(c)&&c.steps[0].k==='jump';
  if(tab==='combos')return groups(['Mix-ups',c=>!ground(c)&&!air(c)],['Ground strings',ground],['In the air',air]);
  if(tab==='special')return groups(['Start on the ground',c=>c.steps[0].k!=='jump'],['In the air',c=>c.steps[0].k==='jump']);
  const S=c=>c.steps[c.steps.length-1].b==='special';
  if(tab==='signal')return groups(['Finish with LIGHT',c=>c.steps[c.steps.length-1].b==='light'],['Finish with HEAVY',c=>c.steps[c.steps.length-1].b==='heavy'],['Finish with S',S]);
  if(tab==='basics')return groups(['One button + direction',from('One button + direction')],['S button on its own',from('Special button')],['After a dash',from('After a dash')]);
  return [];
}
const HOWTO=[
 ['Your buttons','LIGHT is quick, HEAVY hits harder, S is your signal button. Most combos are just pressing them in order.'],
 ['Moving','Left and right to walk. JUMP, then JUMP again in mid-air to double jump. Up (^) is only the up arrow, joystick or W: jumping never counts as ^. Hold down while falling to drop through a platform.'],
 ['Dash and evade','DASH cancels attacks and makes you briefly invincible. Dash through an attack to evade it for bonus style.'],
 ['Chase','When a hit sends someone flying with a star on them, press DASH to warp after them and keep going.'],
 ['Pause strings','If a combo says wait, hold off until you hear the ping, then press the next button.'],
 ['Hold and charge','Some moves let you keep holding the button to follow the enemy up, and Wake-Up Call charges while you hold HEAVY.'],
];
const SIGNAL_NOTE='Put the directions in, in order and quickly, then press the button. A tag like "20 signal" is what it takes from your SIGNAL bar. Landing hits fills the bar.';
let moveTab=null;
function comboCard(c,face){
  const cost=signalCost(c),note=(c.note||'').replace(/\.?\s*\b\d+ signal\b/,'').replace(/^[.\s]+/,'');
  return `<button class="combo${GD.c===c?' pinned':''}" data-id="${c.id}"><span class="cn">${c.name}${c.fresh?'<em>new</em>':''}${cost?`<em class="cost">${cost} signal</em>`:''}${GD.c===c?'<em>pinned</em>':''}</span>
     <span class="chips">${parts(c).map(p=>chipHTML(p,face)).join('')}</span><span class="say">${sentence(c)}.${note?' <small>'+note+'</small>':''}</span></button>`;
}
function panelHTML(tab,face){
  if(tab==='tips')return `<div class="cols tips">${$('tipsrc').innerHTML}</div>`;
  const cards=tabGroups(tab).map(([title,list])=>`<section><h3>${title}</h3>${list.map(c=>comboCard(c,face)).join('')}</section>`).join('');
  const how=tab==='basics'?`<div class="cols tips howto">${HOWTO.map(([h,t])=>`<section><h3>${h}</h3><p>${t}</p></section>`).join('')}</div>`:'';
  return how+(tab==='signal'?`<p class="tabnote">${SIGNAL_NOTE}</p>`:'')+`<div class="cols">${cards}</div>`;
}

function renderMoves(box,face){
  if(!moveTab)moveTab=GD.c?tabOf(GD.c):'combos';
  box.innerHTML=`<div class="mtabs" role="tablist">${TABS.map(([id,name])=>`<button role="tab" data-tab="${id}" aria-selected="${id===moveTab}">${name}</button>`).join('')}</div>`+
    TABS.map(([id,name])=>`<div class="mpanel" role="tabpanel" aria-label="${name}" data-panel="${id}"${id===moveTab?'':' hidden'}>${panelHTML(id,face)}</div>`).join('');
}
function pickTab(box,id){
  moveTab=id;
  for(const b of box.querySelectorAll('.mtabs button'))b.setAttribute('aria-selected',b.dataset.tab===id);
  for(const p of box.querySelectorAll('.mpanel'))p.hidden=p.dataset.panel!==id;

  const bar=box.querySelector('.mtabs'),sc=box.closest('.pane,.screen'),first=box.querySelector(`[data-panel="${id}"]`);
  if(sc&&bar&&first){const over=bar.getBoundingClientRect().bottom-first.getBoundingClientRect().top;if(over>1)sc.scrollTop-=over}
}
function buildMoveList(){
  const f=P.face;
  $('facing').innerHTML=`You're facing <b>${f>0?'right ▸':'◂ left'}</b>, so forward = <b>${f>0?'right':'left'}</b> arrow.<br>Tap a combo to pin it. Pinned arrows flip as you turn.`;
  renderMoves($('combos'),f);
  $('unpin').hidden=!GD.c;
}

const GD={c:null,i:0,face:0,at:0,done:0,miss:0};
function pinCombo(id){GD.c=COMBOS.find(c=>c.id===id)||null;guideReset()}
function guideReset(){GD.i=0;GD.face=0;GD.done=0}
function guideFail(){if(GD.i>0&&!GD.done){GD.miss=.5}GD.i=0;GD.face=0}
function guideAdvance(){GD.i++;GD.at=G.time;if(GD.i>=GD.c.steps.length){GD.done=1.5;GD.face=0;sfx('full')}}
const guideLive=()=>GD.c&&!GD.done&&!G.trial&&G.mode==='play';

const guideFacing=()=>GD.face||P.face;
function guideDir(d){
  if(!guideLive())return;
  const c=GD.c,s=c.steps[GD.i];if(!s||s.k!=='tap')return;
  const uses=k=>c.steps.some(x=>x.k==='tap'&&x.dir===k);
  if((d==='down'&&!uses('D'))||(d==='up'&&!uses('U')))return;
  const read=f=>d==='down'?'D':d==='up'?'U':((d==='right')===(f>0)?'F':'B');
  if(read(guideFacing())===s.dir){if(!GD.i)GD.face=P.face;guideAdvance();return}
  if(GD.i){guideFail();if(read(P.face)===c.steps[0].dir){GD.face=P.face;guideAdvance()}}
}
function guideMove(id){
  if(!guideLive())return;
  const c=GD.c,s=c.steps[GD.i],last=c.steps[c.steps.length-1];
  if(s&&s.k==='press'&&s.move===id){GD.face=0;guideAdvance();return}
  if(c.motion&&last.move===id){GD.i=c.steps.length-1;guideAdvance();return}
  if(GD.i){guideFail()}
  const first=c.steps[0];if(first.k==='press'&&first.move===id)guideAdvance();
}
function guideDash(){if(guideLive()&&GD.c.steps[GD.i]&&GD.c.steps[GD.i].k==='dash')guideAdvance()}
function guideUpdate(dt){
  GD.miss=Math.max(0,GD.miss-dt);
  if(!GD.c)return;
  if(GD.done){GD.done-=dt;if(GD.done<=0)guideReset();return}
  const c=GD.c,s=c.steps[GD.i];
  if(c.steps[0].k==='jump'){
    if(GD.i===0&&!P.ground){guideAdvance();return}
    if(GD.i>0&&P.ground&&P.state==='free'&&G.time-GD.at>.12){GD.i=0;return}
  }
  if(!GD.i)return;
  if(c.motion){const gap=c.id==='pillar'?.28:c.id==='cyclone'?.26:.45;if(G.time-GD.at>gap+.08)guideFail()}
  else if(s&&s.k==='press'&&P.state==='free'&&P.ground&&G.time-Math.max(P.lastEnd,GD.at)>.6)guideFail();
}

function rr(x,y,w,h,r){X.beginPath();X.moveTo(x+r,y);X.arcTo(x+w,y,x+w,y+h,r);X.arcTo(x+w,y+h,x,y+h,r);X.arcTo(x,y+h,x,y,r);X.arcTo(x,y,x+w,y,r);X.closePath()}
const partW=p=>p.type==='plus'?14:p.type==='dir'?56:p.type==='wait'?44:p.b==='special'?30:56;
function drawChip(p,x,y,face,state){
  const w=partW(p),h=40;
  X.save();X.globalAlpha=state==='done'?.35:state==='later'?.7:1;
  if(p.type==='plus'){txt('+',x+w/2,y+27,24,'#fff','center',0);X.restore();return}
  const col=p.type==='dir'?'#ffffff':p.type==='wait'?'#b99cff':BTN[p.b][1];
  rr(x+1,y,w-2,h,p.type==='btn'?19:7);X.fillStyle=state==='now'?col:'#241838';X.fill();X.lineWidth=2;X.strokeStyle=col;X.stroke();
  const ink=state==='now'?'#150a24':col;
  if(p.type==='dir'){
    const a=arrowFor(p.dir,face);
    X.save();X.translate(x+w/2,y+15);X.rotate(ROT[a]*Math.PI/180);X.fillStyle=ink;X.beginPath();[[-11,-4],[1,-4],[1,-11],[13,0],[1,11],[1,4],[-11,4]].forEach(([px,py],i)=>i?X.lineTo(px,py):X.moveTo(px,py));X.closePath();X.fill();X.restore();
    txt(DWORD[p.dir],x+w/2,y+37,15,ink,'center',0);
  }else txt(p.type==='wait'?'wait':BTN[p.b][0],x+w/2,y+26,p.type==='btn'&&p.b==='special'?24:19,ink,'center',0);
  X.restore();
}

function drawChips(list,cx,y,maxW,face,cur,max=1){
  const gap=p=>p.join||p.type==='btn'&&false?0:5;
  let total=0;list.forEach((p,k)=>{total+=partW(p);if(k<list.length-1)total+=list[k+1].type==='plus'||p.type==='plus'?0:6});
  const k_=Math.min(max,maxW/total);
  X.save();X.translate(cx,y);X.scale(k_,k_);let x=-total/2;
  list.forEach((p,k)=>{
    const state=p.i<cur?'done':p.i===cur?'now':'later';drawChip(p,x,0,face,state);
    x+=partW(p);if(k<list.length-1)x+=list[k+1].type==='plus'||p.type==='plus'?0:6;
  });
  X.restore();
}
function drawGuide(){
  const c=GD.c,w=Math.min(450,W-30),x=W/2-w/2,y=H-70,face=guideFacing();
  const shakeX=GD.miss>0?Math.sin(GD.miss*60)*5:0;
  X.save();X.translate(shakeX,0);
  rr(x,y,w,68,8);X.fillStyle='#0d0718d8';X.fill();X.lineWidth=2;X.strokeStyle=GD.done?'#8dffb0':GD.miss>0?'#ff6b6b':'#ff7ad955';X.stroke();
  txt(c.name,x+10,y+14,17,'#ff9ee6');txt('facing '+(face>0?'right ▸':'◂ left'),x+w-10,y+14,15,'#9a93b8','right');
  drawChips(parts(c),W/2,y+18,w-16,face,GD.done?99:GD.i,.8);
  const s=c.steps[Math.min(GD.i,c.steps.length-1)];
  let say=stepWords(s);say=say[0].toUpperCase()+say.slice(1);
  if(s.dir){const a=arrowFor(s.dir,face);if(s.dir==='F'||s.dir==='B')say+='  ('+a+' arrow)'}
  txt(GD.done?'NAILED IT':say+(s.keep?', keep holding':''),W/2,y+63,17,GD.done?'#8dffb0':'#fff','center');
  X.restore();
}

const CYC={from:.08,to:.94,gap:.072,end:1.0};
Object.assign(MOVES,{
 cyclone:{name:'Spin Me Right Up',dur:1.2,cancel:1.04,anim:'cyclone',hits:[],next:{light:'a1',heavy:'ah1'},invuln:1.05},
 conebomb:{name:'Cone Bomb',dur:1.14,cancel:.94,anim:'conebomb',hits:[],next:{},act:{t:.67,id:'bigcone'},invuln:.4},
 lamp1:{name:'Streetlight Swing',dur:.64,cancel:.32,lunge:80,anim:'lampup',strict:1,hits:[H_(.18,92,-100,215,215,11,25,-640,{big:1,launch:1,stun:1.4,stop:.12,snd:'heavy'})],next:{special:'lamp2'}},
 lamp2:{name:'Lights Out',dur:.68,cancel:.42,lunge:40,anim:'lampslam',strict:1,hits:[H_(.22,108,-96,235,280,16,30,1000,{big:1,spike:1,launch:1,stun:1.5,stop:.18,snd:'heavy',bounce:-690})],next:{heavy:'lamp3'}},
 lamp3:{name:'Post It',dur:.5,cancel:.27,anim:'lampthrow',strict:1,hits:[],next:{heavy:'lamp4'},act:{t:.15,id:'lamppost'}},
 lamp4:{name:'Drop-In',dur:1.5,cancel:1.5,anim:'dropin',strict:1,hits:[],next:{},invuln:.55},
 tooth1:{name:'Open Wide',dur:.46,cancel:.22,anim:'toothflick',hits:[],next:{special:'backkick'},act:{t:.08,id:'toothshot'}},
 backkick:{name:'See You Later',dur:.66,cancel:.46,lunge:150,anim:'backkick',hits:[H_(.2,68,-62,160,180,16,55,-880,{big:1,launch:1,chase:1,stun:1.5,stop:.17,snd:'heel'})],next:{}},
});
MOVES.l2.next.special='tooth1';
MOVES.static.dir={'<heavy':'lamp1'};

const bigConeOut=()=>G.summons.some(s=>s.id==='bigcone'&&!s.done);

function cycloneUpdate(m,old){
  if(old===0||!P.caught||P.caughtAt!==P.moveAt){P.caught=new Set();P.caughtAt=P.moveAt;P.ground=false;P.y=Math.min(P.y,FLOOR-8);sfx('chase');word(P.x,P.y-165,'SPIN!','#9ff6ff',34)}
  const t=P.mt,dx=(isDown('right')?1:0)-(isDown('left')?1:0);
  if(t<CYC.end){
    P.ground=false;P.vx=lerp(P.vx,dx*150,.12);P.vy=t<CYC.from?-90:P.y>FLOOR-170?-250:-12;
    const tick=Math.floor((t-CYC.from)/CYC.gap),was=Math.floor((old-CYC.from)/CYC.gap);
    if(t>=CYC.from&&t<CYC.to&&tick!==was){
      sfx('swish',1.2+tick*.05);
      for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;
        if(P.caught.has(e)||Math.abs(e.x-P.x)<105+e.w/2&&Math.abs((e.y-e.h/2)-(P.y-55))<105+e.h/2){P.caught.add(e);hitEnemy(e,{dmg:3,kx:0,ky:-140,launch:1,stun:1.2,stop:.012,snd:'heel',id:'cyclone'});e.juggle=Math.min(e.juggle,4)}}
      fx({k:'ring',x:P.x,y:P.y-8-(tick%4)*30,r:78+(tick%3)*20,flat:1,col:PAL[tick%5],life:.24});afterimage();
    }
    let i=0;const k=1-Math.pow(1e-7,1/60);
    for(const e of P.caught){if(e.dead||e.d.boss)continue;const a=t*15+i++*2.2;
      e.x=clamp(lerp(e.x,P.x+Math.cos(a)*62,k),30,G.area.w-30);e.y=Math.min(FLOOR-4,lerp(e.y,P.y-62+e.h/2+Math.sin(a)*18,k));e.vx=0;e.vy=0;e.air=true;e.stun=Math.max(e.stun,.9)}
    if(Math.random()<.8){const y=P.y-R(0,125),w=R(40,105);fx({k:'line',x:P.x-w,y,x2:P.x+w,y2:y-R(8,26),w:R(2,5),col:PAL[Math.floor(R(0,5))],life:.13})}
  }
  if(old<CYC.end&&t>=CYC.end){
    for(const e of P.caught){if(e.dead)continue;hitEnemy(e,{dmg:9,kx:P.face*45,ky:-330,launch:1,big:1,stun:1.35,stop:.1,snd:'heavy',id:'cyclone'});e.juggle=Math.min(e.juggle,3)}
    fx({k:'ring',x:P.x,y:P.y-55,r:170,col:'#fff',life:.35});P.vy=-300;P.airUsed={};P.airDash=1;P.jumps=1;
  }
}

function dropinUpdate(m,old){
  const t=P.mt;
  if(old===0){P.ground=false;P.y=Math.min(P.y,FLOOR-8);P.vy=-540;P.vx=0;let best=null,bd=600;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=Math.abs(e.x-P.x);if(d<bd){bd=d;best=e}}P.dropT=best;if(best&&Math.abs(best.x-P.x)>10)P.face=best.x>P.x?1:-1;sfx('jump')}
  if(t<.17){P.vx*=.8;return}
  if(old<.17){sfx('bigswish');word(P.x,P.y-150,'DROP-IN!','#ff9ee6',30)}
  const e=P.dropT&&!P.dropT.dead?P.dropT:null,f=P.face;
  let a=f>0?.75:Math.PI-.75;
  if(e&&t<.7)a=Math.atan2((e.y-e.h/2+22)-(P.y-28),(e.x-f*26)-P.x);
  P.vx=Math.cos(a)*1050;P.vy=Math.sin(a)*1050;
  if(Math.floor(t/.04)!==Math.floor(old/.04))afterimage();
  const got=G.enemies.find(q=>!q.dead&&q.spawnT<=0&&Math.abs(q.x-(P.x+P.face*24))<q.w/2+40&&Math.abs((q.y-q.h/2)-(P.y-28))<q.h/2+46);
  const done=()=>{P.last={id:'lamp4',at:G.time,mt:t};P.move=null;P.state='free'};
  if(got){
    areaHit(new Set(),P.x+P.face*30,P.y-30,130,130,{dmg:23,kx:P.face*430,ky:760,spike:1,stop:.2,stun:1.3,id:'lamp4'});
    spark(P.x+P.face*34,P.y-28,true);fx({k:'ring',x:P.x+P.face*30,y:P.y-30,r:150,col:'#ff9ee6',life:.4});shake=Math.max(shake,18);word(got.x,got.y-got.h-30,'WHAM','#ffe56b',40);
    done();P.vx=-P.face*210;P.vy=-480;P.jumps=1;P.airDash=1;P.airUsed={};P.inv=Math.max(P.inv,.3);P.bounced=.35;
  }else if(t>.22&&(P.ground||P.y>=FLOOR-3)){
    fx({k:'ring',x:P.x,y:FLOOR,r:140,flat:1,col:'#ff7ad9',life:.4});dust(P.x,FLOOR,16);shake=Math.max(shake,13);sfx('heavy');
    areaHit(new Set(),P.x,FLOOR-40,220,110,{dmg:12,kx:160,radial:1,ky:-470,id:'lamp4'});done();P.vx=0;P.vy=0;
  }
}

const nearestAhead=(f,range)=>{let best=null,bd=range;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=(e.x-P.x)*f;if(d>-30&&d<bd){bd=d;best=e}}return best};
const sweep=(s,ox,oy,rx,ry)=>{for(let k=1;k<=4;k++){const x=lerp(ox,s.x,k/4),y=lerp(oy,s.y,k/4);const e=G.enemies.find(e=>!e.dead&&e.spawnT<=0&&!(s.hit&&s.hit.has(e))&&Math.abs(e.x-x)<e.w/2+rx&&Math.abs((e.y-e.h/2)-y)<e.h/2+ry);if(e)return e}return null};
function spawn5(s){
  const f=s.f;
  if(s.id==='bigcone'){Object.assign(s,{x:P.x+f*128,y:P.y-74,v:640,target:nearestAhead(f,700),trail:[]});sfx('launch');sfx('bigswish');shake=Math.max(shake,14);fx({k:'ring',x:P.x+f*80,y:s.y,r:120,col:'#ff9a3c',life:.3})}
  if(s.id==='lamppost'){const t=nearestAhead(f,700),x=P.x+f*50,y=P.y-96,a=t?Math.atan2(t.y-t.h/2-y,t.x-x):Math.atan2(P.ground?0:.25,f);Object.assign(s,{x,y,a,target:t,v:1350,trail:[],stuck:0});sfx('whip')}
  if(s.id==='toothshot'){const t=nearestAhead(f,520),x=P.x+f*48,y=P.y-70;Object.assign(s,{x,y,target:t,end:t?t.x+f*175:x+f*330,ty:t?t.y-t.h/2:y,phase:'out',pt:0,rot:0,hit:new Set(),trail:[]});sfx('whip')}
}
function coneBoom(s){
  s.done=true;const x=s.x,y=s.y;boom(x,y);boom(x+R(-45,45),y+R(-35,20));
  for(const [r,col] of[[290,'#ff9a3c'],[210,'#fff'],[130,'#ffe56b']])fx({k:'ring',x,y,r,col,life:.45});
  areaHit(new Set(),x,y,300,260,{dmg:34,kx:560,radial:1,ky:-640,stun:1.4,stop:.2,id:'conebomb'});
  word(x,y-110,'KABOOM','#ff9a3c',58);shake=26;flash=.4;flashCol='#ffd9a0';
  P.cone.vy-=330;P.cone.va+=R(-8,8);
}
function step5(s,dt){
  const f=s.f;
  if(s.id==='bigcone'){
    s.v=Math.min(1000,s.v+900*dt);const ox=s.x,oy=s.y;s.x+=f*s.v*dt;
    if(s.target&&!s.target.dead)s.y=lerp(s.y,clamp(s.target.y-s.target.h/2,60,FLOOR-45),1-Math.pow(.002,dt));
    s.trail.push(s.x);if(s.trail.length>4)s.trail.shift();
    if(Math.random()<.9)fx({k:'puff',x:s.x-f*100,y:s.y+R(-30,30),vx:-f*R(60,200),vy:R(-60,40),r:R(8,17),life:R(.2,.45)});
    if(sweep(s,ox+f*70,oy,40,38)||s.t>.85||s.x<20||s.x>G.area.w-20){s.x=clamp(s.x+f*40,20,G.area.w-20);coneBoom(s)}
  }else if(s.id==='lamppost'){
    if(!s.stuck){
      if(s.target&&!s.target.dead)s.a=Math.atan2(s.target.y-s.target.h/2-s.y,s.target.x-s.x);
      const ox=s.x,oy=s.y;s.x+=Math.cos(s.a)*s.v*dt;s.y+=Math.sin(s.a)*s.v*dt;
      const e=sweep(s,ox,oy,26,28);
      if(e){hitEnemy(e,{dmg:12,kx:f*60,ky:-430,launch:1,big:1,stun:1.4,stop:.12,snd:'heavy',id:'lamp3'});spark(s.x,s.y,true);sfx('porcelain')}
      if(e||s.t>.5||s.y>FLOOR||s.x<0||s.x>G.area.w){s.stuck=.001;s.rot=s.a;s.vx=-f*140;s.vy=-330}
      s.trail.push([s.x,s.y,s.a]);if(s.trail.length>4)s.trail.shift();
    }else{s.stuck+=dt;s.vy+=1300*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot-=f*dt*13;s.trail.length=0;if(s.stuck>.42)s.done=true}
  }else if(s.id==='toothshot'){
    s.pt+=dt;const t=s.target&&!s.target.dead?s.target:null,ox=s.x,oy=s.y;
    const pierce=(o)=>{const e=sweep(s,ox,oy,20,24);if(e){s.hit.add(e);hitEnemy(e,o);spark(s.x,s.y,true);sfx('chomp')}return e};
    if(s.phase==='out'){
      if(t&&!s.hit.has(t))s.ty=t.y-t.h/2;
      s.x+=f*1150*dt;s.y=lerp(s.y,s.ty,1-Math.pow(1e-6,dt));s.rot+=dt*22*f;
      const e=pierce({dmg:9,kx:f*15,ky:t&&t.air?-220:0,stun:1.3,stop:.11,snd:'heel',id:'tooth1'});if(e){word(e.x,e.y-e.h-24,'PIERCE','#fff',24);s.target=s.target||e}
      if((s.x-s.end)*f>=0||s.x<24||s.x>G.area.w-24||s.pt>.5){s.phase='wait';s.pt=0}
    }else if(s.phase==='wait'){
      const k=1-Math.pow(.0005,dt),wx=clamp(t?t.x+f*175:s.end,24,G.area.w-24),wy=t?t.y-t.h/2:s.ty;
      s.x=lerp(s.x,wx,k);s.y=lerp(s.y,wy+Math.sin(s.pt*14)*6,k);s.rot+=dt*11*f;
      const kicking=P.move==='backkick';

      if(kicking&&P.mt>=.34||!kicking&&s.pt>.75){s.phase='back';s.pt=0;s.hit=new Set();s.kicked=kicking;sfx('bigswish');fx({k:'burst',x:s.x,y:s.y,r:38,rot:R(0,TAU),life:.25,col:'#fff'})}
    }else if(s.phase==='back'){
      s.rot-=dt*28*f;
      const prey=t&&!s.hit.has(t)&&s.pt<.6?t:null,tx=prey?prey.x:P.x+P.face*20,ty=prey?prey.y-prey.h/2:P.y-70;
      const dx=tx-s.x,dy=ty-s.y,d=Math.hypot(dx,dy),v=1450*dt;
      if(d<=v){s.x=tx;s.y=ty}else{s.x+=dx/d*v;s.y+=dy/d*v}
      const e=pierce({dmg:s.kicked?14:8,kx:-f*80,ky:-360,launch:1,big:1,stun:1.3,stop:.13,snd:'heavy',id:'toothback'});
      if(e&&s.kicked)word(e.x,e.y-e.h-26,'FROM BEHIND','#ffe56b',28);
      if(!prey&&d<=Math.max(v,30)||s.pt>1.2){s.done=true;fx({k:'twinkle',x:s.x,y:s.y,vx:0,vy:0,r:16,col:'#fff',life:.2});sfx('tock')}
    }
    s.trail.push([s.x,s.y,s.rot]);if(s.trail.length>5)s.trail.shift();
  }
}

function drawLamp(x,y,a,len,al,grip){
  const i=IMG.lamp;if(!i||!i.width||al<=0)return;const w=len*i.width/i.height;
  X.save();X.globalAlpha*=al;X.translate(x,y);X.rotate(a+Math.PI/2);X.scale(-1,1);X.drawImage(i,-w*.91,-len*(1-grip),w,len);X.restore();
}
function drawSummon5(s){
  if(s.id==='bigcone'){
    const i=IMG.cone;if(!i.width)return;const w=132,h=w*i.height/i.width;
    s.trail.forEach((x,n)=>spr('cone',x,s.y+Math.sin(s.t*40)*3,w,s.f*Math.PI/2,1,1,n===s.trail.length-1?1:(n+1)*.13));
  }
  if(s.id==='lamppost'){
    if(!s.stuck){s.trail.forEach(([x,y,a],n)=>drawLamp(x,y,a,205,n===s.trail.length-1?1:(n+1)*.12,.5))}
    else drawLamp(s.x,s.y,s.rot,205,clamp((.42-s.stuck)/.2,0,1),.5);
  }
  if(s.id==='toothshot')s.trail.forEach(([x,y,r],n)=>spr('tooth',x,y,54,r,1,1,n===s.trail.length-1?1:(n+1)*.11));
}

const lampAngle=(id,t)=>{
  if(id==='lamp1')return t<.11?lerp(.55,1.15,ease(t/.11)):lerp(1.15,-1.8,ease(clamp((t-.11)/.1,0,1)))-clamp((t-.21)/.4,0,1)*.2;
  return t<.15?lerp(-1.95,-2.55,ease(t/.15)):lerp(-2.55,.42,ease(clamp((t-.15)/.09,0,1)));
};
const lampHand=a=>[34+Math.cos(a)*44,-68+Math.sin(a)*34];
function drawHeldLamp(o){
  let id=P.move,t=P.mt,al=1;

  if(!id&&P.state==='free'&&P.last&&(P.last.id==='lamp1'||P.last.id==='lamp2')&&G.time-P.last.at<.42){id=P.last.id;t=MOVES[id].dur;al=1-clamp((G.time-P.last.at-.22)/.2,0,1)}
  if(id==='lamp1'||id==='lamp2'){
    const grow=id==='lamp1'?ease(clamp(t/.09,0,1)):1;
    for(let k=2;k>=1;k--){const tt=t-k*.022;if(tt>.11&&t<.34)drawLamp(...lampHand(lampAngle(id,tt)),lampAngle(id,tt),232,.2/k,.12)}
    drawLamp(o.hf[0],o.hf[1],lampAngle(id,t),232*grow+1,al,.12);
  }
  if(id==='lamp3'&&t<.15)drawLamp(o.hf[0],o.hf[1]-8,-.08,205,1,.5);
}
function pose5(o,m,t){
  switch(m.anim){
    case'cyclone':{
      if(t<CYC.end){const a=t*30;o.sx=Math.cos(a*.55)>0?1:-1;o.sf=[Math.cos(a)*74,-36+Math.sin(a)*18,-.2,1.4];o.sb=[Math.cos(a+Math.PI)*66,-24+Math.sin(a+Math.PI)*18,.1,1.25];o.hf=[Math.cos(a+1.6)*86,-88+Math.sin(a)*12,a,1.35];o.hb=[Math.cos(a+4.7)*86,-76-Math.sin(a)*12,-a,1.35];o.tv[2]=Math.sin(a*.5)*.14}
      else{o.hf=[62,-112,-1.2,1.3];o.hb=[-58,-108,1.2,1.3];o.sf=[28,-22,-.3,1];o.sb=[-26,-14,.3,1]}
      return true}
    case'conebomb':{
      if(t<.6){const s=ease(t/.6),j=R(-3,3)*s;o.hf=[lerp(43,-92,Math.min(1,s*1.7))+j,lerp(-48,-62,s)+j,-.35*s,1+2.2*s];o.tv=[-10*s+j*.4,-66+12*s,-.22*s,1];o.sf=[30,-12,0,1];o.sb=[-34,-12,0,1]}
      else{const s=ease(clamp((t-.6)/.07,0,1)),r=clamp((t-.86)/.26,0,1);o.hf=[lerp(lerp(-92,112,s),43,r),lerp(lerp(-62,-72,s),-48,r),lerp(lerp(-.35,-.5,s),0,r),lerp(3.2,1,r)];o.tv=[lerp(lerp(-10,18,s),0,r),-66+12*(1-s),lerp(lerp(-.22,.3,s),0,r),1];o.sf=[34,-12,0,1]}
      o.hb=[-48,-60,.7,1];return true}
    case'lampup':case'lampslam':{
      const a=lampAngle(m.anim==='lampup'?'lamp1':'lamp2',t),h=lampHand(a);o.hf=[h[0],h[1],clamp(a+.5,-1.6,1),1.3];o.hb=[h[0]-24,h[1]+10,.5,1.05];
      o.tv[2]=clamp(a*.17,-.3,.24);o.sf=[34,-12,0,1.05];o.sb=[-28,-13,0,1];return true}
    case'lampthrow':{const s=ease(clamp((t-.12)/.07,0,1)),r=clamp((t-.3)/.2,0,1);
      o.hf=[lerp(lerp(-40,92,s),43,r),lerp(lerp(-102,-76,s),-48,r),lerp(lerp(-.6,.2,s),0,r),1.35-.35*r];o.tv[2]=lerp(lerp(-.26,.26,s),0,r);o.hb=[52-76*s,-66,-.5,1];return true}
    case'dropin':{if(t<.17){o.sf=[10,-58,-.5,1.2];o.hf=[24,-104,-1,1];o.hb=[-44,-100,1,1]}else{o.sf=[48,2,.6,1.9];o.sb=[-14,-40,.2,1];o.tv=[-12,-72,-.34,1];o.hf=[-30,-108,-.8,1];o.hb=[-56,-94,.8,1]}return true}
    case'toothflick':{const s=ease(clamp((t-.03)/.06,0,1)),r=clamp((t-.24)/.18,0,1);o.hf=[lerp(lerp(10,106,s),43,r),lerp(lerp(-84,-68,s),-48,r),lerp(lerp(-.9,.1,s),0,r),1.45-.45*r];o.tv[2]=.16*s*(1-r);return true}
    case'backkick':{

      const w=ease(clamp((t-.04)/.1,0,1)),k=ease(clamp((t-.15)/.07,0,1)),r=clamp((t-.46)/.18,0,1);
      if(t>.07&&t<.54)o.sx=-1;
      o.sb=[lerp(lerp(lerp(-20,-34,w),-98,k),-20,r),lerp(lerp(lerp(-13,-34,w),-100,k),-13,r),lerp(lerp(.2*w,1.05,k),0,r),1+.75*k*(1-r)];
      o.sf=[14,-12,0,1];o.tv=[lerp(24*k,0,r),-66+14*k*(1-r),lerp(lerp(.1*w,.52,k),0,r),1];o.hf=[lerp(lerp(43,64,k),43,r),-46+14*k*(1-r),.7*k*(1-r),1];o.hb=[lerp(lerp(-41,26,k),-41,r),-34-18*r,.4,1];return true}
  }
  return false;
}
function cone5(t,head,go,E){
  if(P.move!=='conebomb')return null;

  if(P.fired)return {...head};
  const grow=clamp(t/.52,0,1),j=R(-3.5,3.5)*grow;
  const up={x:head.x+8+j,y:head.y-14*grow+j,rot:-.05+Math.sin(t*46)*.07*grow,s:1+2.7*ease(grow)};
  if(t<.52)return up;
  return go(up,{x:66,y:-74,rot:Math.PI/2,s:3.5},E(.52,.13));
}

for(const c of COMBO_LIST[0][1])c.fresh=0;
COMBO_LIST[0][1].unshift(
  CB('cyclone','Spin Me Right Up',[Tap('U'),Tap('D'),R2('cyclone')],'drags everyone up with you. do it fast. tap UP, not jump',{motion:1,fresh:1}),
  CB('conebomb','Cone Bomb',[Tap('D'),Tap('D'),Tap('F'),L_('conebomb')],'the cone grows, you punch it, it explodes',{motion:1,fresh:1}),
  CB('lamp','Streetlight Special',[Sp('static'),R2('lamp1','B'),Sp('lamp2'),R2('lamp3'),R2('lamp4')],'swing, slam, bounce, throw the post, drop-in kick. 12 signal',{fresh:1}),
  CB('toothkick','Open Wide',[L_('l1'),L_('l2'),Sp('tooth1'),Sp('backkick')],'back kick them into the sky, the tooth gets their back. chaseable',{fresh:1}));
COMBOS.length=0;COMBOS.push(...COMBO_LIST.flatMap(g=>g[1]));

const AD_WINDOW=.45;
Object.assign(MOVES,{

 ul:{name:'Keep It Up',dur:.34,cancel:.2,lunge:70,anim:'upsmack',hang:1,hits:[H_(.08,48,-100,125,185,7,18,-430,{launch:1,stun:1.15,stop:.075,snd:'hit'})],next:{light:'a1',heavy:'ah1'}},
 uh:{name:'Heads Up',dur:.55,cancel:.32,lunge:90,anim:'upheavy',hang:1,hits:[H_(.18,56,-90,140,180,13,45,-540,{big:1,launch:1,stun:1.3,stop:.13,snd:'heavy'})],next:{light:'a1',heavy:'ah1'}},
 digs:{name:'Dig Deep',dur:.96,cancel:.7,anim:'dig',cost:12,invuln:.45,hits:[H_(.46,30,-95,390,240,22,80,-790,{big:1,launch:1,radial:1,stun:1.55,stop:.18,snd:'heavy',shock:1})],next:{}},
 skys:{name:'Up And Away',dur:.66,cancel:.44,anim:'skyblast',cost:12,invuln:.3,glitch:1,hits:[H_(.22,100,-130,235,245,16,430,-650,{big:1,launch:1,chase:1,stun:1.45,stop:.15,snd:'heavy'})],next:{}},
 adl:{name:'Stiletto Sweep',dur:.5,cancel:.3,lunge:440,anim:'adsweep',hits:[H_(.1,66,-24,190,76,11,150,-350,{launch:1,stun:1.05,stop:.09,snd:'heel'})],next:{light:'l2',heavy:'h2'}},
 adh:{name:'Somersault Slam',dur:.86,cancel:.68,lunge:330,hopUp:-420,anim:'adflip',invuln:.25,hits:[H_(.52,84,-45,185,170,23,200,950,{big:1,spike:1,launch:1,bounce:-650,stun:1.5,stop:.2,snd:'heavy',shock:1})],next:{}},
 ads:{name:'Static Rush',dur:.52,cancel:.3,lunge:230,anim:'adburst',cost:12,invuln:.3,glitch:1,hits:[H_(.17,95,-62,215,150,14,270,-290,{launch:1,stun:1,stop:.09,snd:'heavy'})],next:{heavy:'giant',special:'surge'}},
});
const UP_MOVES=['ul','uh'];

const upHeld=()=>isDown('up');
const adReady=()=>P.t<(P.adUntil||0);
function moveFx6(m,old){
  const t=P.mt,f=P.face,at=m.hits[0].t,crossed=old<at&&t>=at;

  if(m.anim==='adflip'){
    if(old===0)P.flipT=nearestEnemy(320,200);
    const e=P.flipT&&!P.flipT.dead?P.flipT:null;
    if(e&&t<at){if(old<.3&&Math.abs(e.x-P.x)>20)P.face=e.x>P.x?1:-1;P.vx=clamp((e.x-P.face*82-P.x)*9,-460,460)}
  }
  if(m.anim==='dig'){
    if(t>.12&&t<at){if(Math.random()<.6)dust(P.x+f*R(0,75),FLOOR,2);shake=Math.max(shake,2+t*6);
      const x=P.x+R(-160,200);fx({k:'line',x,y:FLOOR,x2:x+R(-12,12),y2:FLOOR-R(10,45),w:R(2,4),col:PAL[Math.floor(R(0,5))],life:.14})}
    if(crossed){shake=22;flash=.3;flashCol='#9ff6ff';glitch=.35;sfx('rumble');
      for(let j=0;j<22;j++){const x=P.x+f*30+R(-190,190);fx({k:'line',x,y:FLOOR,x2:x+R(-18,18),y2:FLOOR-R(80,270),w:R(4,15),col:PAL[j%5],life:R(.18,.42)})}
      for(const r of[210,140])fx({k:'ring',x:P.x+f*30,y:FLOOR,r,flat:1,col:'#fff',life:.4});stars(P.x+f*30,FLOOR-40,16)}
  }
  if(crossed&&m.anim==='skyblast'){const x=P.x+f*40,y=P.y-75;shake=Math.max(shake,13);sfx('bigswish');
    for(let j=0;j<18;j++){const a=-R(.35,1.2),r0=R(10,60),r1=r0+R(80,230);fx({k:'line',x:x+f*Math.cos(a)*r0,y:y+Math.sin(a)*r0,x2:x+f*Math.cos(a)*r1,y2:y+Math.sin(a)*r1,w:R(4,13),col:PAL[j%5],life:R(.16,.38)})}
    fx({k:'ring',x:P.x+f*105,y:P.y-135,r:140,col:'#7ae8ff',life:.38})}
}
function pose6(o,m,t){
  switch(m.anim){
    case'upsmack':{const s=ease(clamp((t-.03)/.08,0,1)),r=clamp((t-.2)/.13,0,1);
      o.hf=[lerp(lerp(48,60,s),43,r),lerp(lerp(-18,-132,s),-48,r),lerp(lerp(.8,-1.35,s),0,r),1.45-.45*r];o.tv[2]=-.14*s*(1-r);return true}
    case'upheavy':{const w=ease(clamp(t/.13,0,1)),s=ease(clamp((t-.13)/.08,0,1)),r=clamp((t-.34)/.2,0,1);
      o.hf=[lerp(lerp(lerp(43,6,w),70,s),43,r),lerp(lerp(lerp(-48,-12,w),-128,s),-48,r),lerp(lerp(.9*w,-1.45,s),0,r),lerp(1+.7*w+.6*s,1,r)];
      o.tv=[lerp(8*s,0,r),-66+12*w*(1-s),lerp(lerp(.2*w,-.24,s),0,r),1];o.hb=[-46,-52,.6,1];o.sf=[32,-12,0,1];return true}
    case'dig':{
      if(t<.46){const s=ease(clamp(t/.15,0,1)),j=t>.15?R(-3,3):0;o.hf=[lerp(43,54,s)+j,lerp(-48,-4,s),1.45*s,1+.5*s];o.hb=[lerp(-41,18,s)-j,lerp(-52,-4,s),1.45*s,1+.4*s];o.tv=[14*s+j*.5,-66+26*s,.36*s,1]}
      else{const s=ease(clamp((t-.46)/.07,0,1)),r=clamp((t-.72)/.22,0,1);o.hf=[lerp(lerp(54,72,s),43,r),lerp(lerp(-4,-142,s),-48,r),lerp(lerp(1.45,-1.4,s),0,r),lerp(1.7,1,r)];o.hb=[lerp(lerp(18,-62,s),-41,r),lerp(lerp(-4,-136,s),-52,r),lerp(lerp(1.45,1.4,s),0,r),lerp(1.6,1,r)];o.tv=[lerp(lerp(14,-6,s),0,r),lerp(-40-34*s,-66,r),lerp(lerp(.36,-.18,s),0,r),1]}
      o.sf=[34,-12,0,1.05];o.sb=[-32,-12,0,1.05];return true}
    case'skyblast':{const w=ease(clamp(t/.17,0,1)),s=ease(clamp((t-.17)/.07,0,1)),r=clamp((t-.42)/.24,0,1);
      o.hf=[lerp(lerp(lerp(43,-24,w),86,s),43,r),lerp(lerp(lerp(-48,-30,w),-122,s),-48,r),lerp(lerp(.6*w,-.85,s),0,r),lerp(1+.4*w+.4*s,1,r)];
      o.hb=[lerp(lerp(lerp(-41,-56,w),54,s),-41,r),lerp(lerp(lerp(-52,-26,w),-100,s),-52,r),lerp(lerp(.5*w,-.75,s),0,r),lerp(1+.35*s,1,r)];
      o.tv=[lerp(lerp(-8*w,10,s),0,r),-66+10*w*(1-s),lerp(lerp(.18*w,-.2,s),0,r),1];o.sf=[34,-12,0,1];o.sb=[-32,-12,0,1];return true}
    case'adsweep':{const s=ease(clamp((t-.03)/.14,0,1)),r=clamp((t-.3)/.18,0,1);
      o.sf=[lerp(lerp(-34,106,s),18,r),-11,lerp(lerp(.45,-.16,s),0,r),lerp(1.75,1,r)];o.sb=[-30,-14,.35*(1-r),1];
      o.tv=[lerp(-20,0,r),lerp(-44,-66,r),lerp(-.4,0,r),1];o.hf=[lerp(-18,43,r),lerp(-22,-48,r),lerp(1.1,0,r),1];o.hb=[lerp(-64,-41,r),lerp(-34,-52,r),lerp(.8,0,r),1];return true}
    case'adflip':{
      if(t<.44){const k=ease(clamp((t-.03)/.4,0,1));o.body=k*TAU;o.hf=[lerp(43,-18,k),lerp(-48,-122,k),-1.6*k,1+1.5*k];o.sf=[24,-30,-.5,1.1];o.sb=[-24,-28,.5,1.1]}
      else{const s=ease(clamp((t-.46)/.07,0,1)),r=clamp((t-.66)/.2,0,1);o.hf=[lerp(lerp(-18,90,s),43,r),lerp(lerp(-122,-24,s),-48,r),lerp(lerp(-1.6,.6,s),0,r),lerp(2.5+.6*s,1,r)];o.tv=[12*s*(1-r),-66+12*s*(1-r),.3*s*(1-r),1]}
      o.hb=[-48,-62,.7,1];return true}
    case'adburst':{const s=ease(clamp((t-.12)/.07,0,1)),r=clamp((t-.32)/.2,0,1),j=t<.12?R(-3,3):0;
      o.hf=[lerp(lerp(20+j,106,s),43,r),lerp(lerp(-62,-94,s),-48,r),lerp(lerp(.3,-.55,s),0,r),lerp(1+.8*s,1,r)];o.hb=[lerp(lerp(2-j,98,s),-41,r),lerp(lerp(-60,-30,s),-52,r),lerp(lerp(-.3,.55,s),0,r),lerp(1+.7*s,1,r)];
      o.tv[2]=lerp(lerp(-.1,.2,s),0,r);return true}
  }
  return false;
}

Object.assign(MOVES,{
 savekick:{name:'Save Point',dur:1.04,cancel:.88,anim:'savekick',cost:15,invuln:1.02,hits:[],next:{light:'a1',heavy:'ah1'}},
 bubbles:{name:'Bubble Trap',dur:.6,cancel:.4,anim:'bubblecast',hang:1,cost:12,invuln:.25,hits:[],next:{},act:{t:.2,id:'bubs'}},
 baldog:{name:'Balloon Animal',dur:.96,cancel:.82,anim:'balloon',hang:1,cost:15,invuln:.5,hits:[],next:{},act:{t:.74,id:'baldog'}},
 skyface:{name:'Blue Skies',dur:.95,cancel:.45,anim:'skypose',hang:1,hits:[],next:{}},
 plantcone:{name:'Road Works',dur:.52,cancel:.34,anim:'plant',hang:1,cost:20,invuln:.3,hits:[],next:{},act:{t:.2,id:'tcone'}},
});
const NEW_MOTIONS=['baldog','plantcone'],SEVEN=['bubs','baldog','tcone','disc'],SKY_TIME=7;
const CONE_IN_HAND=['cjab','cboom','conebomb','craise','call2'];

const saveTarget=()=>{let best=null,bd=900;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=Math.hypot(e.x-P.x,(e.y-e.h/2)-(P.y-55));if(d<bd){bd=d;best=e}}return best};
const hold=e=>{e.vx=0;e.vy=0;e.air=true;e.stun=Math.max(e.stun,.95);e.juggle=Math.min(e.juggle,4)};
const zipLine=(x0,y0,x1,y1)=>{for(let j=0;j<8;j++){const o=R(-34,34);fx({k:'line',x:x0,y:y0+o,x2:x1,y2:y1+o*.5,w:R(2,8),col:PAL[j%5],life:R(.14,.3)})}};

function saveUpdate(m,old){
  const t=P.mt,at=v=>old<v&&t>=v;
  if(old===0){
    P.ground=false;P.y=Math.min(P.y,FLOOR-60);P.vx=0;
    const S=P.save={x:P.x,y:P.y,f:P.face,e:saveTarget()};
    G.summons=G.summons.filter(s=>s.id!=='disc');G.summons.push({id:'disc',t:0,f:P.face,x:S.x,y:S.y,hit:new Set(),done:false});
    sfx('ui');word(S.x,S.y-170,'SAVING...','#9ff6ff',28);
  }
  const S=P.save,e=S.e&&!S.e.dead?S.e:null;P.vx=0;P.vy=0;P.ground=false;
  if(at(.2)){sfx('full');fx({k:'ring',x:S.x,y:S.y-60,r:90,col:'#9ff6ff',life:.35})}
  if(at(.26)){
    if(e){
      S.dir=Math.abs(e.x-S.x)>12?(e.x>S.x?1:-1):S.f;afterimage();const ox=P.x,oy=P.y-55;
      P.x=clamp(e.x+S.dir*(e.w/2+44),34,G.area.w-34);P.y=clamp(e.y-e.h/2+40,90,FLOOR-4);P.face=-S.dir;zipLine(ox,oy,P.x,P.y-45);sfx('chase');glitch=.2;
    }
  }
  if(e&&t>=.26&&t<.4&&!e.d.boss)hold(e);
  if(at(.4)&&e){
    hitEnemy(e,{dmg:12,kx:0,ky:-60,launch:1,big:1,stun:1.6,stop:.11,snd:'heel',id:'savekick'});
    S.from={x:e.x,y:e.y};S.to={x:clamp(S.x+S.dir*(e.w/2+58),e.w/2,G.area.w-e.w/2),y:Math.min(FLOOR-4,S.y-52+e.h/2)};
  }
  if(e&&S.from&&t>=.4&&old<.76&&t<.76&&!e.d.boss){
    const u=ease(clamp((t-.4)/.22,0,1));hold(e);e.x=lerp(S.from.x,S.to.x,u);e.y=lerp(S.from.y,S.to.y,u);
    if(u<1){fx({k:'line',x:e.x+S.dir*40,y:e.y-e.h/2+R(-25,25),x2:e.x+S.dir*R(90,160),y2:e.y-e.h/2+R(-25,25),w:R(3,7),col:PAL[Math.floor(R(0,5))],life:.14})}
  }
  if(at(.62)){
    afterimage();const ox=P.x,oy=P.y-55;

    if(e&&e.d.boss){P.x=clamp(e.x-S.dir*(e.w/2+44),34,G.area.w-34);P.y=clamp(e.y-e.h/2+40,90,FLOOR-4)}else{P.x=S.x;P.y=S.y}
    P.face=S.dir||S.f;zipLine(ox,oy,P.x,P.y-45);word(P.x,P.y-170,'LOADED','#8dffb0',34);sfx('exec');glitch=.35;flash=.18;flashCol='#9ff6ff';
    for(const s of G.summons)if(s.id==='disc')s.loaded=s.t;
  }
  if(at(.76)){
    sfx('bigswish');fx({k:'slash',x:P.x+P.face*20,y:P.y-60,a0:1.5,a1:-1.7,r:125,col:'#9ff6ff',sy:.95,face:P.face,life:.26});
    if(e&&Math.abs(e.x-P.x)<e.w/2+170){hitEnemy(e,{dmg:22,kx:P.face*55,ky:-860,launch:1,big:1,chase:1,stun:1.9,stop:.2,snd:'heavy',id:'savekick'});e.juggle=Math.min(e.juggle,3);spark(e.x,e.y-e.h/2,true);shake=Math.max(shake,17)}
    P.vy=-220;
  }
  if(t>=.76)P.vy=-70;
  if(old<m.cancel&&t>=m.cancel){P.airUsed={};P.airDash=1;P.jumps=1}
}

const coneAway=()=>G.summons.some(s=>s.id==='tcone'&&!s.done);
function recallCone(){for(const s of G.summons)if(s.id==='tcone')s.done=true;G.summons=G.summons.filter(s=>!(s.id==='tcone'));P.cone.vy+=160}
function spawn7(s){
  const f=s.f;
  if(s.id==='bubs'){
    G.summons=G.summons.filter(q=>q.id!=='bubs');const x=P.x+f*40,y=P.y-60;
    s.b=[-150,75,200,330,465].map((d,i)=>({x0:x,y0:y,tx:clamp(P.x+f*d,40,G.area.w-40),x,y,fly:.3+i*.035,r:R(40,52),ph:R(0,TAU),gone:false,claim:null}));
    s.rides=[];sfx('drip');sfx('splash');
  }
  if(s.id==='baldog'){G.summons=G.summons.filter(q=>q.id!=='baldog');Object.assign(s,{x:clamp(P.x+f*74,30,G.area.w-30),y:Math.min(P.y-34,FLOOR),vx:f*120,vy:-200,dir:f,leap:false,ran:0});sfx('jump')}
  if(s.id==='tcone'){recallCone();Object.assign(s,{x0:P.x+f*40,y0:P.y-110,tx:clamp(P.x+f*140,46,G.area.w-46),x:P.x+f*40,y:P.y-110,landed:false,cd:0,wob:0,age:0});sfx('whip')}
}
function popBubble(s,b,e){
  b.gone=true;b.claim=null;sfx('ping');sfx('splash');
  fx({k:'ring',x:b.x,y:b.y,r:70,col:'#e6dcff',life:.3});fx({k:'burst',x:b.x,y:b.y,r:48,rot:R(0,TAU),life:.22,col:'#cfe4ff'});stars(b.x,b.y,7,'#e6dcff');
  const boss=e.d.boss,next=s.b.filter(q=>!q.gone&&!q.claim&&q.fly<=0).sort((p,q)=>Math.abs(p.x-b.x)-Math.abs(q.x-b.x))[0];
  hitEnemy(e,{dmg:4,kx:0,ky:next?-260:-540,launch:1,stun:1.5,stop:.05,snd:'ping',id:'bubbles'});
  if(e.dead||boss||e.stun<=0)return;
  e.juggle=Math.min(e.juggle,4);
  if(next){next.claim=e;s.rides.push({e,b:next,x0:e.x,y0:e.y,t:0,dur:clamp(Math.abs(next.x-e.x)/480,.4,.66),n:e.hitN||0})}
}
function coneWave(s){onFloor(s.fl??402,()=>coneShock(s))}
function coneShock(s){
  if(s.cd>0||!s.landed)return;s.cd=.17;s.wob=1;
  sfx('thud');sfx('porcelain');shake=Math.max(shake,10);hitstop=Math.max(hitstop,.05);spark(s.x,FLOOR-70,true);
  for(const [r,col,l] of[[320,'#ff9a3c',.45],[215,'#fff',.36],[120,'#ffe56b',.28]])fx({k:'ring',x:s.x,y:FLOOR,r,flat:1,col,life:l});
  dust(s.x,FLOOR,12);
  for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=e.x-s.x;
    if(Math.abs(d)<300+e.w/2&&e.y>FLOOR-175&&e.y<FLOOR+30){hitEnemy(e,{dmg:5,kx:(d>=0?1:-1)*95,ky:-440,launch:1,stun:1.15,stop:.035,snd:'thud',id:'plantcone'});e.juggle=Math.min(e.juggle,6)}}
}

function coneTouch(x,y,w,h){for(const s of G.summons)if(s.id==='tcone'&&s.landed&&Math.abs(s.x-x)<w/2+34&&Math.abs(((s.fl??402)-64)-y)<h/2+64){coneWave(s);return true}return false}

function step7(s,dt){
  if(s.id==='disc'){if(P.move!=='savekick'&&!s.out)s.out=s.t;if(s.t>1.5||s.out&&s.t-s.out>.25)s.done=true}
  if(s.id==='bubs'){
    for(const b of s.b){
      if(b.gone)continue;
      if(b.fly>0){b.fly-=dt;const u=clamp(1-b.fly/.38,0,1);b.x=lerp(b.x0,b.tx,u);b.y=lerp(b.y0,FLOOR-22,u)-Math.sin(u*Math.PI)*70;if(b.fly<=0){b.y=FLOOR-22;dust(b.x,FLOOR,3)}continue}
      b.y=FLOOR-22+Math.sin(s.t*4+b.ph)*3;
      if(s.t<.5||b.claim)continue;
      const e=G.enemies.find(e=>!e.dead&&e.spawnT<=0&&!s.rides.some(r=>r.e===e)&&Math.abs(e.x-b.x)<e.w/2+b.r*.4&&e.y>FLOOR-52);
      if(e)popBubble(s,b,e);
    }
    for(const r of [...s.rides]){
      const drop=()=>{s.rides.splice(s.rides.indexOf(r),1);r.b.claim=null};

      if(r.e.dead||(r.e.hitN||0)!==r.n){drop();continue}
      r.t+=dt;const u=clamp(r.t/r.dur,0,1),e=r.e;hold(e);
      e.x=lerp(r.x0,r.b.x,u);e.y=Math.min(FLOOR-2,lerp(r.y0,FLOOR-6,u)-Math.sin(u*Math.PI)*165);
      if(u>=1){drop();popBubble(s,r.b,e)}
    }
    if(s.t>10||s.b.every(b=>b.gone)&&!s.rides.length)s.done=true;
  }
  if(s.id==='baldog'){
    const prey=nearestTo(s.x,1400),c=prey?prey.y-prey.h/2:0;
    if(s.leap){s.vy+=1500*dt}
    else{
      s.vy+=1700*dt;
      if(s.y>=FLOOR){
        if(prey&&Math.abs(prey.x-s.x)>6)s.dir=prey.x>s.x?1:-1;
        s.vx=lerp(s.vx,s.dir*470,1-Math.pow(.001,dt));s.ran+=dt;
        if(prey&&c<FLOOR-110&&Math.abs(prey.x-s.x)<150){s.leap=true;const air=.3;s.vx=(prey.x-s.x)/air;s.vy=(c+40-s.y)/air-750*air;sfx('jump')}
      }
    }
    s.x=clamp(s.x+s.vx*dt,26,G.area.w-26);s.y+=s.vy*dt;if(s.y>=FLOOR){if(s.leap&&s.vy>0)s.leap=false;s.y=FLOOR;s.vy=0}
    const got=s.t>.14&&G.enemies.some(e=>!e.dead&&e.spawnT<=0&&Math.abs(e.x-s.x)<e.w/2+30&&Math.abs((e.y-e.h/2)-(s.y-38))<e.h/2+40);
    if(got||s.t>3.2){
      s.done=true;const x=s.x,y=s.y-40;sfx('boom');sfx('porcelain');shake=Math.max(shake,15);flash=.2;flashCol='#e6dcff';
      areaHit(new Set(),x,y,230,230,{dmg:20,kx:85,radial:1,ky:-870,stun:1.65,stop:.16,id:'baldog'});
      fx({k:'burst',x,y,r:110,rot:R(0,TAU),life:.3,col:'#d8c2ff'});for(const r of[170,110])fx({k:'ring',x,y,r,col:'#e6dcff',life:.36});
      for(let i=0;i<24;i++)fx({k:'shard',x:x+R(-24,24),y:y+R(-24,24),vx:R(-380,380),vy:R(-460,130),r:R(4,11),rot:R(0,TAU),vr:R(-14,14),col:['#c9a8ff','#e6dcff','#a8c8ff'][i%3],life:R(.3,.75)});
      word(x,y-80,'POP!','#e6dcff',48);
    }
  }
  if(s.id==='tcone'){
    s.cd-=dt;s.wob=Math.max(0,s.wob-dt*3.2);
    if(!s.landed){
      const u=clamp(s.t/.17,0,1);s.x=lerp(s.x0,s.tx,u);s.y=lerp(s.y0,FLOOR,u*u)-Math.sin(u*Math.PI)*30;
      if(u>=1){s.landed=true;s.y=FLOOR;s.wob=1;sfx('thud');dust(s.x,FLOOR,14);shake=Math.max(shake,11);fx({k:'ring',x:s.x,y:FLOOR,r:105,flat:1,col:'#ff9a3c',life:.36});areaHit(new Set(),s.x,FLOOR-55,110,120,{dmg:8,kx:60,radial:1,ky:-430,id:'plantcone'})}
    }else{
      s.age+=dt;
      for(const q of G.shots)if(q.friend&&!q.coned&&Math.abs(q.x-s.x)<34+q.r&&q.y>FLOOR-135){q.coned=1;coneWave(s)}
      if(s.age>10){s.done=true;zipLine(s.x,FLOOR-55,P.x,P.y-110);P.cone.vy+=220;sfx('whip')}
    }
  }
}
const nearestTo=(x,range)=>{let best=null,bd=range;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=Math.abs(e.x-x);if(d<bd){bd=d;best=e}}return best};

function draw7(s){
  if(s.id==='disc'){
    const grow=ease(clamp(s.t/.16,0,1)),gone=s.loaded?clamp((s.t-s.loaded)/.3,0,1):0,bob=Math.sin(s.t*9)*3,al=s.out?1-clamp((s.t-s.out)/.25,0,1):1;

    if(!s.loaded&&s.t>.22){X.save();X.globalAlpha=.36+Math.sin(s.t*26)*.08;X.translate(s.x,s.y);X.scale(s.f,1);
      for(const [k,x,y,w] of[['tv',0,-66,58],['cone',-3,-112,38],['handF',40,-48,44],['handB',-38,-50,36],['shoeF',16,-12,46],['shoeB',-20,-12,46]]){const i=IMG[k];if(i&&i.width){const h=w*i.height/i.width;X.drawImage(tinted(k,'#7ae8ff'),x-w/2,y-h/2,w,h)}}X.restore()}
    spr('floppy',s.x,Math.max(112,s.y-146)+bob-gone*30,52*grow+.1+gone*34,Math.sin(s.t*5)*.12,1,1,(1-gone)*al);
  }
  if(s.id==='bubs'){
    for(const b of s.b){if(b.gone)continue;const w=b.r*(b.fly>0?.6:1+Math.sin(s.t*6+b.ph)*.05),fade=clamp((10-s.t)/.6,0,1);
      spr('bubble',b.x,b.y,w,0,1,1+Math.sin(s.t*7+b.ph)*.05,.9*fade);}
  }
  if(s.id==='baldog'){
    const run=s.y>=FLOOR&&!s.leap?Math.abs(Math.sin(s.t*22)):0,i=IMG.balloonDog;if(!i||!i.width)return;const w=78,h=w*i.height/i.width;
    spr('balloonDog',s.x,s.y-h/2+3-run*11,w,s.leap?-.28*s.dir:Math.sin(s.t*22)*.09,s.dir>0?-1:1,1-run*.07+.04);
  }
  if(s.id==='tcone'){
    const i=IMG.cone;if(!i||!i.width)return;const w=86,h=w*i.height/i.width,wb=Math.sin(s.wob*17)*s.wob;
    if(s.landed){
      X.save();X.globalAlpha=.28;X.fillStyle='#16061f';X.beginPath();X.ellipse(s.x,FLOOR+3,46,8,0,0,TAU);X.fill();X.restore();
      const blink=s.age>8.4&&Math.floor(s.age*9)%2;
      X.save();X.translate(s.x,FLOOR+4);X.rotate(wb*.1);X.scale(1+wb*.16,1-wb*.14);X.globalAlpha=blink?.45:1;X.drawImage(i,-w/2,-h,w,h);X.restore();
    }else spr('cone',s.x,s.y-h/2,w,s.t*18*s.f);
  }
}

function drawBalloon(o){
  if(P.move!=='baldog'||P.mt>=.74)return;
  const t=P.mt,x=o.tv[0]+42,y=o.tv[1]+4;
  if(t<.46){const g=ease(clamp(t/.44,0,1)),puff=Math.abs(Math.sin(t*21))*.09;spr('orbSoft',x+g*18,y,(9+53*g)*(1+puff),Math.sin(t*30)*.05*g)}
  else if(t<.64){const k=Math.floor((t-.46)/.045),a=[[1.55,.55],[.6,1.45],[1.35,.7],[.75,1.2]][k%4];spr('orbSoft',x+18+R(-3,3),y+R(-3,3),48,(k%2?1:-1)*.45,a[0],a[1])}
  else{const g=ease(clamp((t-.64)/.08,0,1));spr('balloonDog',x+20,y,34+44*g,0,-1,1)}
}

function drawSkyFace(){
  if(!(P.skyT>0))return false;
  const i=IMG.skyFace;if(!i||!i.width)return false;
  const al=Math.min(1,(SKY_TIME-P.skyT)/.22,P.skyT/.45),pan=Math.sin(P.t*.7)*3.5;
  X.save();X.globalAlpha*=clamp(al,0,1);X.beginPath();
  X.moveTo(-17.2,-18.8);X.quadraticCurveTo(4,-21.4,26.3,-21.2);X.quadraticCurveTo(25.8,-2,23.8,16.2);X.quadraticCurveTo(3,17.8,-16.4,20.4);X.quadraticCurveTo(-17.8,1,-17.2,-18.8);X.closePath();X.clip();
  X.drawImage(i,-23+pan,-24,56,48);
  X.globalCompositeOperation='lighter';X.fillStyle='rgba(255,255,255,.09)';X.beginPath();X.moveTo(-17,-19);X.lineTo(2,-20);X.lineTo(-17,6);X.closePath();X.fill();
  X.restore();return al>=.98;
}
function drawSkyClouds(){
  if(P.move!=='skyface')return;
  const t=P.mt,al=Math.min(clamp((t-.12)/.2,0,1),clamp((.95-t)/.22,0,1));
  [[-96,-118,70,1],[92,-140,84,-1],[-70,-24,52,-1],[104,-46,56,1]].forEach(([x,y,w,d],n)=>spr('cloud',x+d*t*22,y-t*14+Math.sin(t*5+n)*4,w,0,1,1,al*.85));
}
function moveFx7(m,old){
  const t=P.mt,at=v=>old<v&&t>=v;
  if(m.anim==='skypose'){
    if(at(.26)){P.skyT=SKY_TIME;sfx('heal');sfx('moon');glitch=.3;for(const r of[170,100])fx({k:'ring',x:P.x,y:P.y-66,r,col:'#9fd4ff',life:.6});word(P.x,P.y-172,'blue skies','#cfe9ff',30)}
    if(t>.26&&Math.random()<.35)fx({k:'twinkle',x:P.x+R(-90,90),y:P.y-R(10,150),vx:0,vy:-R(15,50),r:R(4,9),col:'#fff',life:.5});
  }
  if(m.anim==='balloon'){if(at(.04)||at(.2)||at(.34))sfx('grow');if(at(.47)||at(.52)||at(.57))sfx('scratch');if(at(.64)){sfx('full');stars(P.x+P.face*60,P.y-66,9,'#e6dcff')}}
}
function cone7(t,head,go,E){
  if(P.move!=='plantcone'||P.fired)return null;
  return go(head,{x:56,y:-92,rot:1.5,s:1.9},E(.04,.13));
}
function pose7(o,m,t){
  switch(m.anim){
    case'savekick':{
      if(t<.26){const s=ease(clamp(t/.12,0,1));o.hf=[lerp(43,20,s),lerp(-48,-142,s),-1.3*s,1.15];o.hb=[-44,-60,.7,1];o.tv[2]=-.1*s}
      else if(t<.62){const w=ease(clamp((t-.27)/.1,0,1)),k=ease(clamp((t-.37)/.05,0,1)),r=clamp((t-.5)/.1,0,1);
        o.sf=[lerp(lerp(-40*w,104,k),24,r),lerp(lerp(-26,-46,k),-16,r),lerp(lerp(.7*w,-.15,k),0,r),1+.75*k*(1-r)];o.tv=[-8*k*(1-r),-66,-.26*k*(1-r),1];o.hf=[-14,-86,-.7,1];o.hb=[-56,-52,.6,1];o.sb=[-26,-20,.3,1]}
      else{const w=ease(clamp((t-.64)/.1,0,1)),k=ease(clamp((t-.74)/.07,0,1)),r=clamp((t-.9)/.14,0,1);
        o.sf=[lerp(lerp(lerp(18,-10,w),66,k),18,r),lerp(lerp(lerp(-12,6,w),-128,k),-14,r),lerp(lerp(.6*w,-1.35,k),0,r),1+.85*k*(1-r)];o.tv=[lerp(-12*k,0,r),-66,lerp(lerp(.14*w,-.4,k),0,r),1];o.hf=[-34,-58,.8,1];o.hb=[-62,-78,1,1];o.sb=[-24,-14,.2,1]}
      return true}
    case'bubblecast':{const s=ease(clamp((t-.04)/.13,0,1)),k=ease(clamp((t-.18)/.08,0,1)),r=clamp((t-.38)/.2,0,1),j=t<.18?R(-2,2):0;
      o.hf=[lerp(lerp(lerp(43,24,s),76,k),43,r)+j,lerp(lerp(lerp(-48,-104,s),-20,k),-48,r),lerp(lerp(-.6*s,1.1,k),0,r),1+.5*s*(1-r)];o.hb=[lerp(lerp(lerp(-41,6,s),48,k),-41,r)-j,lerp(lerp(lerp(-52,-100,s),-14,k),-52,r),lerp(lerp(-.4*s,1,k),0,r),1+.4*s*(1-r)];
      o.tv[2]=lerp(lerp(-.12*s,.24,k),0,r);return true}
    case'balloon':{
      if(t<.46){const b=Math.sin(t*21);o.hf=[64,-54,-.5,1.1];o.hb=[34,-40,.7,1.05];o.tv=[b*2.5,-66,-.07-.05*b,1+.05*Math.max(0,-b)]}
      else if(t<.72){const a=t*38;o.hf=[66+Math.cos(a)*20,-58+Math.sin(a)*18,Math.sin(a),1.3];o.hb=[52-Math.cos(a)*20,-56-Math.sin(a)*18,-Math.sin(a),1.2];o.tv[2]=.1}
      else{const r=clamp((t-.78)/.16,0,1);o.hf=[lerp(92,43,r),lerp(-40,-48,r),.3*(1-r),1.2];o.hb=[-48,-58,.6,1];o.tv[2]=.16*(1-r)}
      return true}
    case'skypose':{const s=ease(clamp(t/.24,0,1)),r=clamp((t-.7)/.25,0,1),k=s*(1-r);
      o.hf=[lerp(43,82,k),lerp(-48,-96,k),-.9*k,1+.15*k];o.hb=[lerp(-41,-80,k),lerp(-52,-92,k),.9*k,1+.15*k];o.tv=[0,-66-14*k,0,1+.18*k];o.coneAdd=[0,-14*k,Math.sin(t*9)*.08*k,1];o.sf=[16,-12-6*k,.25*k,1];o.sb=[-18,-13-6*k,-.25*k,1];return true}
    case'plant':{const w=ease(clamp(t/.1,0,1)),k=ease(clamp((t-.11)/.09,0,1)),r=clamp((t-.3)/.2,0,1);
      o.hf=[lerp(lerp(lerp(43,6,w),88,k),43,r),lerp(lerp(lerp(-48,-124,w),-46,k),-48,r),lerp(lerp(-1.2*w,.8,k),0,r),1+.4*w*(1-r)];o.hb=[-46,-56,.7,1];o.tv=[12*k*(1-r),-66+6*k*(1-r),lerp(lerp(-.16*w,.3,k),0,r),1];o.sf=[34,-12,0,1];return true}
  }
  return false;
}

const SPEC=COMBO_LIST.find(g=>g[0]==='Special motions')[1];
SPEC.unshift(
  CB('savepoint','Save Point',[Jp,Tap('D'),Tap('B'),Sp('savekick')],'in the air only. boots the closest enemy back to your save, then up. 15 signal. chaseable',{motion:1,fresh:1}),
  CB('bubbletrap','Bubble Trap',[Tap('D'),Tap('U'),Sp('bubbles')],'floor bubbles that bounce enemies from one to the next. 12 signal',{motion:1,fresh:1}),
  CB('balloon','Balloon Animal',[Tap('F'),Tap('D'),Tap('B'),L_('baldog')],'the dog finds them and pops. 15 signal',{motion:1,fresh:1}),
  CB('bluesky','Blue Skies',[Tap('B'),Tap('F'),Tap('U'),Sp('skyface')],'just for the look. free',{motion:1,fresh:1}),
  CB('roadworks','Road Works',[Tap('D'),Tap('D'),Tap('B'),R2('plantcone')],'plant the cone, then hit it to send shockwaves. 20 signal',{motion:1,fresh:1}));
for(const g of COMBO_LIST)for(const c of g[1])if(!['savepoint','bubbletrap','balloon','bluesky','roadworks'].includes(c.id))c.fresh=0;
COMBOS.length=0;COMBOS.push(...COMBO_LIST.flatMap(g=>g[1]));

Object.assign(MOVES,{
 pillow:{name:'Pillow Talk',dur:.58,cancel:.34,lunge:170,hang:1,anim:'pillow',cost:12,invuln:.2,
  hits:[H_(.2,78,-62,170,145,16,760,-310,{big:1,launch:1,chase:1,stun:1.35,stop:.15,snd:'pillow'})],next:{},dir:{'<light':'pfight'}},
 pfight:{name:'Pillow Fight',dur:.74,cancel:.56,hang:1,anim:'phone',hits:[],next:{},act:{t:.08,id:'catpillow'},invuln:.6},
});
const PW_HIT=.2;
function pose8(o,m,t){
  if(m.anim!=='pillow')return false;

  const up=ease(clamp(t/.14,0,1)),sw=ease(clamp((t-.15)/.08,0,1)),back=ease(clamp((t-.38)/.18,0,1));
  const way=(rest,wind,hit)=>rest.map((v,i)=>lerp(lerp(lerp(v,wind[i],up),hit[i],sw),v,back));
  o.hf=way([43,-48,0,1],[-26,-112,-1.7,1.15],[84,-52,.6,1.25]);
  o.hb=way([-48,-46,0,1],[-62,-92,-1.1,1],[48,-34,.9,1.05]);
  o.tv[2]+=(-.22*up+.5*sw)*(1-back);o.tv[0]+=(-8*up+22*sw)*(1-back);
  return true;
}

function pillowAt(t){
  const up=ease(clamp(t/.14,0,1)),sw=ease(clamp((t-.15)/.08,0,1));
  return lerp(lerp(-1.2,-2.55,up),.28,sw);
}
function pillowArc(x,y,t,r,al){
  const grow=ease(clamp(t/.07,0,1)),swinging=t>.15&&t<.27;
  for(let k=swinging?2:0;k>=0;k--){const a=pillowAt(Math.max(0,t-k*.022));
    spr('pillow',x+Math.cos(a)*r,y+Math.sin(a)*r,96*grow+1,a*.8+.25,1,1,al*(k?.26/k:1))}
}
function drawHeldPillow(){const al=clamp((P.move==='pillow'?.5-P.mt:0)/.1,0,1);if(al>0)pillowArc(6,-66,P.mt,70,al)}
function feathers(x,y,dir,n){
  for(let i=0;i<(GFX.fast?Math.ceil(n/2):n);i++)fx({k:'feather',x:x+R(-18,18),y:y+R(-22,22),vx:dir*R(20,300)+R(-90,90),vy:R(-260,40),r:R(6,13),rot:R(0,TAU),vr:R(-4,4),life:R(.6,1.15)});
  for(let i=0;i<4;i++)fx({k:'puff',x:x+R(-20,20),y:y+R(-20,20),vx:R(-90,90),vy:R(-90,30),r:R(9,17),life:R(.25,.45)});
}

function pillowHit(e){P.pillowFoe=e;P.pillowAt=G.time;feathers(e.x,e.y-e.h*.55,P.face,12);word(e.x,e.y-e.h-22,'FWUMP','#fff',34)}
function catPillowSpawn(s){
  const q=P.pillowFoe&&!P.pillowFoe.dead&&G.time-P.pillowAt<2&&G.enemies.includes(P.pillowFoe)?P.pillowFoe:nearestEnemy(520,360);
  s.target=q;s.side=q?(Math.sign(q.x-P.x)||P.face):P.face;
  P.face=s.side;
  catPillowSpot(s,true);sfx('meow');stars(s.x,s.y,10,'#fff');
}
function catPillowSpot(s,snap){
  const q=s.target,x=q?q.x+s.side*(q.w/2+52):P.x+s.side*190,y=Math.min(q?q.y-q.h/2:P.y-70,FLOOR-62);
  const k=snap?1:.55;s.x=lerp(s.x,clamp(x,24,G.area.w-24),k);s.y=lerp(s.y,y,k);
}
function catPillowStep(s,dt){
  const q=s.target&&!s.target.dead?s.target:null;
  if(s.t<.2){if(q){catPillowSpot(s);q.vx*=Math.pow(.0005,dt)}return}
  if(!s.swung){s.swung=1;sfx('bigswish');
    const o={dmg:15,kx:-s.side*170,ky:-300,launch:1,big:1,stun:1.35,stop:.15,snd:'pillow',id:'pfight'};

    const got=new Set();
    if(q&&Math.abs(q.x-s.x)<q.w/2+170&&Math.abs(q.y-q.h/2-s.y)<190){got.add(q);hitEnemy(q,o);s.pull={e:q,x:q.x,y:q.y,t:0}}
    areaHit(got,s.x-s.side*62,s.y,130,150,o);
    if(got.size){const hx=s.x-s.side*55;feathers(hx,s.y,-s.side,14);word(s.x,s.y-96,'FWUMP','#ffe56b',40);shake=Math.max(shake,15)}
    if(s.pull&&(s.pull.e.dead||s.pull.e.d.boss))s.pull=null;
  }

  const p=s.pull;
  if(p){const e=p.e;if(e.dead){s.pull=null}else{p.t+=dt;const u=clamp(p.t/.34,0,1),dx=clamp(P.x+s.side*80,30,G.area.w-30),dy=Math.min(FLOOR,P.y)-24;
    e.x=lerp(p.x,dx,ease(u));e.y=Math.min(FLOOR,lerp(p.y,dy,u)-Math.sin(u*Math.PI)*80);e.vx=0;e.vy=0;e.air=true;e.stun=Math.max(e.stun,.95);
    if(u>=1){e.vy=-240;word(e.x,e.y-e.h-14,'RETURNED','#9ff6ff',28);s.pull=null}
    else if(Math.random()<.5)fx({k:'twinkle',x:e.x,y:e.y-e.h/2,vx:0,vy:0,r:R(5,10),col:PAL[Math.floor(R(0,5))],life:.28})}}
  if(s.t>.9&&!s.pull)s.done=true;
}
function drawCatPillow(s){
  const al=clamp(s.t/.07,0,1)*clamp((.9-s.t)/.2,0,1),face=-s.side;
  if(al<=0)return;
  const tw=ease(clamp(s.t/.18,0,1)),sw=ease(clamp((s.t-.19)/.08,0,1)),lean=(-.34*tw+.8*sw)*face;
  spr('cat',s.x,s.y,64,lean,face,1,al);

  X.save();X.translate(s.x+face*8,s.y-4);X.scale(face,1);pillowArc(0,0,clamp(s.t*.78,0,.5),64,al);X.restore();
}

const SM_KEYS=['tv','hf','hb','sf','sb','coneAdd'];
const SM={prev:null,off:{},tau:{},body:0,bodyTau:.035,key:'',mt:0,face:1,time:0,x:0};
const smWrap=a=>a-TAU*Math.round(a/TAU);
function smReset(){SM.prev=null;SM.off={};SM.tau={};SM.body=0;SM.trail={}}
function smoothPose(o){

  let dt=G.time-SM.time;SM.time=G.time;
  if(dt<0||dt>.2||Math.abs(P.x-SM.x)>400){smReset();dt=0}
  SM.x=P.x;
  if(dt===0&&hitstop>0&&SM.stopped!==hitstop){dt=1/75}SM.stopped=hitstop;
  const key=P.state+'|'+(P.move||''),fresh=key!==SM.key||P.mt<SM.mt-.001;SM.key=key;SM.mt=P.mt;

  if(P.face!==SM.face){SM.face=P.face;SM.prev=null;SM.off={};SM.body=0}
  const now={body:o.body||0};
  for(const k of SM_KEYS){const a=o[k];now[k]=[a[0],a[1],a[2],a[3]??1]}
  const hurt=P.state==='hurt';
  for(const k of SM_KEYS){
    const f=SM.off[k]||(SM.off[k]=[0,0,0,0]),k1=Math.exp(-dt/(SM.tau[k]||.035));
    for(let i=0;i<4;i++)f[i]*=k1;
    const a=SM.prev&&SM.prev[k],b=now[k];
    if(a){const d=[a[0]-b[0],a[1]-b[1],smWrap(a[2]-b[2]),a[3]-b[3]];
      if(fresh||Math.abs(d[0])+Math.abs(d[1])>26||Math.abs(d[2])>.8||Math.abs(d[3])>.4){
        for(let i=0;i<4;i++)f[i]+=d[i];
        SM.tau[k]=hurt?.022:fresh?.045:.03;
        const L=Math.hypot(f[0],f[1]);if(L>230){f[0]*=230/L;f[1]*=230/L}
        f[2]=smWrap(f[2]);f[3]=clamp(f[3],-2.6,2.6);
      }}
    o[k]=[b[0]+f[0],b[1]+f[1],b[2]+f[2],Math.max(.2,b[3]+f[3])];
  }
  SM.body*=Math.exp(-dt/SM.bodyTau);
  if(SM.prev){const d=smWrap(SM.prev.body-now.body);if(fresh||Math.abs(d)>.8){SM.body=smWrap(SM.body+d);SM.bodyTau=.04}}
  o.body=now.body+SM.body;
  SM.prev=now;
  return o;
}

const TRAIL_LIFE=.115;
const TRAIL_PARTS=[['hf',23],['hb',18],['sf',24],['sb',19],['cone',20]];
SM.trail={};
function trailCols(m){
  if(m.special)return['#6b3fd4','#d86bff'];
  if(m.hits&&m.hits.some(h=>h.big))return['#e0289a','#ffb02e'];
  return['#6f5fe0','#27c8f0'];
}
function trailTrack(o,held){
  const live=P.state==='attack'&&MOVES[P.move]||P.dashT>0;
  const sx=P.face*(o.sx||1),b=o.body||0,c=Math.cos(b),s=Math.sin(b);
  const world=(x,y)=>{if(b){const yy=y+60;const rx=x*c-yy*s,ry=x*s+yy*c;x=rx;y=ry-60}return[P.x+sx*x,P.y+y,x,y]};
  for(const[k,w] of TRAIL_PARTS){
    const L=SM.trail[k]||(SM.trail[k]=[]);
    while(L.length&&(G.time-L[0].t>TRAIL_LIFE||L[0].t>G.time))L.shift();
    if(!live)continue;
    let a=null,size=1;
    if(k==='cone'){if(held&&!bigConeOut()){const h=58*Math.min(held.s,3);a=world(held.x+Math.sin(held.rot)*h*.7,held.y-Math.cos(held.rot)*h*.7);size=Math.min(held.s,2.4)}
      else if(!held&&o.coneAdd[3]>1.3){a=world(o.tv[0]+o.coneAdd[0],o.tv[1]-45+o.coneAdd[1]);size=Math.min(o.coneAdd[3],2.4)}}
    else if(!(k==='sf'&&shoeOut())){a=world(o[k][0],o[k][1]);size=Math.min(o[k][3],2.4)}
    const last=L[L.length-1];
    if(last&&last.t===G.time)continue;
    if(!a){L.length=0;continue}

    const v=last?Math.hypot(a[2]-last.lx,a[3]-last.ly)/Math.max(.008,G.time-last.t):0;
    if(last&&Math.hypot(a[0]-last.x,a[1]-last.y)>260)L.length=0;
    L.push({x:a[0],y:a[1],lx:a[2],ly:a[3],t:G.time,w:w*(.45+.55*size),v:clamp((v-380)/700,0,1)});
  }
}
function trailDraw(){
  const m=MOVES[P.move]||MOVES[P.last&&P.last.id]||{},cols=trailCols(m);
  for(const[k] of TRAIL_PARTS){
    const L=SM.trail[k];if(!L||L.length<2||!L.some(p=>p.v>0))continue;

    const pts=[],N=GFX.fast?3:5;
    for(let i=0;i<L.length-1;i++){const p0=L[i-1]||L[i],p1=L[i],p2=L[i+1],p3=L[i+2]||p2;
      for(let j=0;j<N;j++){const u=j/N,u2=u*u,u3=u2*u,cr=(a,b,c,d)=>.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u2+(3*b-a-3*c+d)*u3);
        pts.push({x:cr(p0.x,p1.x,p2.x,p3.x),y:cr(p0.y,p1.y,p2.y,p3.y),w:lerp(p1.w,p2.w,u),v:lerp(p1.v,p2.v,u),age:G.time-lerp(p1.t,p2.t,u)})}}
    const e=L[L.length-1];pts.push({x:e.x,y:e.y,w:e.w,v:e.v,age:G.time-e.t});
    const edge=[[],[]];
    for(let i=0;i<pts.length;i++){const p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
      let dx=b.x-a.x,dy=b.y-a.y;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
      const half=p.w*p.v*clamp(1-p.age/TRAIL_LIFE,0,1)*(i/(pts.length-1));
      edge[0].push([p.x-dy*half,p.y+dx*half,p.x,p.y]);edge[1].push([p.x+dy*half,p.y-dx*half,p.x,p.y])}
    const ribbon=(k2,col,al)=>{X.globalAlpha=al;X.fillStyle=col;X.beginPath();
      edge[0].forEach(([x,y,cx,cy],i)=>X[i?'lineTo':'moveTo'](cx+(x-cx)*k2,cy+(y-cy)*k2));
      for(let i=edge[1].length-1;i>=0;i--){const[x,y,cx,cy]=edge[1][i];X.lineTo(cx+(x-cx)*k2,cy+(y-cy)*k2)}
      X.closePath();X.fill()};
    X.save();
    ribbon(1,cols[0],.5);ribbon(.6,cols[1],.68);ribbon(.2,'#fff',.85);
    X.restore();
  }
}

const EN_POOL=[
 ['smile',1],['beetle',1],['bust',2],['wasp',2],['eye',3],['car',3],
 ['maw',4],['plush',4],['ghost',5],['jelly',6],['disco',6],
 ['splasher',7],['ladybird',7],['nimbus',8],['dragonfly',9],
 ['spider',11],['bluebottle',11],['teapot',12],['commuter',13],['helper',14],
 ['capling',15],['moth',16],['peeper',16],['wallarm',17],['scorpion',18],
 ['maiden',19],['cartman',21],['gamer',22],['chrome',24],['dancer',26],
];

const EN_CAP={maiden:2,cartman:2,gamer:1,chrome:1,dancer:1,helper:2};
const EN_BOSSES=['host','warden','lacewing'];
const EN_SHIFT=5,EN_BOSS=10;

function endlessTune(n){
  const k=Math.max(0,n-5);
  return {
    total:Math.min(20,2+Math.floor(n*.55)),
    alive:Math.min(7,3+Math.floor(n/7)),
    hp:1+k*.035,
    dmg:Math.min(2.2,1+k*.03),
    rate:Math.min(1.9,1+k*.025),
    attackers:n<9?2:n<20?3:4,
  };
}
const endlessHomes=()=>{const all=LEVELS.flatMap(l=>l.areas).filter(a=>!a.noEndless);return {rooms:all.filter(a=>!a.waves.some(w=>w.some(t=>ETYPE[t].boss))),boss:Object.fromEntries(EN_BOSSES.map(b=>[b,all.find(a=>a.waves.some(w=>w.includes(b)))]))}};
const enBest=()=>{try{return JSON.parse(localStorage.getItem('lh-endless')||'null')}catch(_){return null}};
function enSave(){
  const E=G.endless;if(!E||!E.wave)return;const old=enBest(),score=Math.round(ST.score);
  const now={wave:Math.max(old&&old.wave||0,E.wave),score:Math.max(old&&old.score||0,score)};
  try{localStorage.setItem('lh-endless',JSON.stringify(now))}catch(_){}
}

function endlessRoom(base,first){
  const hp=P.hp,meter=P.meter,face=P.face;
  loadArea(0,false,{...base,waves:[],long:0});
  if(!first){P.hp=hp;P.meter=meter;P.face=face;glitch=.7;sfx('chase')}
  G.waveT=first?1.8:2.2;
}
function startEndless(){
  startGame(false,0);
  const h=endlessHomes();
  G.endless={wave:0,queue:[],feedT:0,between:true,boss:null,room:h.rooms[0],bossN:0,was:enBest(),homes:h,k0:G.kills};
  endlessRoom(h.rooms[0],true);P.meter=0;
}
function enPick(n){
  const open=EN_POOL.filter(p=>p[1]<=n),out=[],count={};
  const add=t=>{if((count[t]||0)>=(EN_CAP[t]||99))return false;count[t]=(count[t]||0)+1;out.push(t);return true};

  for(const [t,from] of open)if(from===n)add(t);
  const total=Math.max(out.length,endlessTune(n).total);

  const weight=open.map((p,i)=>1+i/open.length*2.2),sum=weight.reduce((a,b)=>a+b,0);
  for(let tries=0;out.length<total&&tries<300;tries++){
    let r=R(0,sum),i=0;while(r>weight[i]&&i<open.length-1)r-=weight[i++];
    add(open[i][0]);
  }
  return out;
}
function endlessSpawn(type,i){
  const side=Math.random()<.5?-1:1;
  let x=ETYPE[type].boss?G.area.w*.72:P.x+side*R(230,430);
  if(x<70||x>G.area.w-70)x=P.x-side*R(250,400);
  const e=makeEnemy(type,clamp(x,70,G.area.w-70));if(e.d.proc)wonderSetup(e);else e.skin=Math.floor(R(0,24));
  e.spawnT=.7+i*.18;e.cd=R(.8,1.8)+i*.2;G.enemies.push(e);
}
function endlessNext(){
  const E=G.endless,n=E.wave+1,isBoss=n%EN_BOSS===0;

  let want=null;
  if(isBoss){E.boss=EN_BOSSES[E.bossN%EN_BOSSES.length];want=E.homes.boss[E.boss]}
  else if((n-1)%EN_SHIFT===0&&n>1&&E.shifted!==n){E.shifted=n;const others=E.homes.rooms.filter(a=>a!==E.room);want=others[Math.floor(R(0,others.length))]}
  if(want&&want!==E.room){E.room=want;endlessRoom(want);return}
  E.wave=n;E.between=false;
  if(isBoss){
    E.queue=[];endlessSpawn(E.boss,0);E.bossN++;

    if(E.bossN>EN_BOSSES.length){const extra=Math.min(4,E.bossN-EN_BOSSES.length+1);E.queue=enPick(Math.min(n,18)).slice(0,extra)}
    word(P.x,P.y-190,'WAVE '+n+' · '+ETYPE[E.boss].title,'#ff4d8d',34);
  }else{
    E.queue=enPick(n);
    const first=Math.min(E.queue.length,Math.max(2,endlessTune(n).alive-1));
    E.queue.splice(0,first).forEach(endlessSpawn);
    word(P.x,P.y-190,'WAVE '+n,'#fff',38);
  }
  E.feedT=1.4;sfx('wave');enSave();
}
function endlessUpdate(dt){
  const E=G.endless,T=endlessTune(Math.max(1,E.wave));

  for(const e of G.enemies)if(!e.scaled){
    e.scaled=1;const k=e.d.boss?.75+(T.hp-1)*.7:T.hp;e.hp=e.max=Math.round(e.max*k);
  }

  for(const e of G.enemies)if(e.cd>0&&e.stun<=0&&e.spawnT<=0&&!e.d.boss)e.cd-=dt*(T.rate-1);
  if(E.between){if((G.waveT-=dt)<=0)endlessNext();return}
  if(E.queue.length){
    E.feedT-=dt;
    const here=G.enemies.filter(e=>!e.dead&&!e.d.boss).length;
    if(E.feedT<=0&&here<(E.boss&&E.wave%EN_BOSS===0?2:T.alive)){endlessSpawn(E.queue.shift(),0);E.feedT=.9}
    else if(!G.enemies.length)E.feedT=Math.min(E.feedT,.4);
    return;
  }
  if(!G.enemies.length){

    const wasBoss=E.wave%EN_BOSS===0,got=wasBoss?45:12,before=P.hp;
    P.hp=Math.min(100,P.hp+got);E.between=true;G.waveT=wasBoss?3:1.9;sfx('wave');
    word(P.x,P.y-160,wasBoss?'BOSS DOWN':'WAVE CLEAR','#8dffb0',30);
    if(P.hp>before)word(P.x,P.y-128,'+'+Math.round(P.hp-before)+' SELF','#ff9ee6',22);
    G.shots=[];
  }
}
const endlessDmg=d=>G.endless?d*endlessTune(Math.max(1,G.endless.wave)).dmg:d;
function endlessHUD(){
  const E=G.endless;if(!E.wave)return;
  const left=E.queue.length+G.enemies.filter(e=>!e.dead).length;
  const x=Math.max(W/2,320);txt(`wave ${E.wave}`,x,24,20,'#fff','center');
  if(!E.between)txt(`${left} left`,x,42,16,'#ffd3ea','center');
}

function showDead(){
  const E=G.endless,box=$('dead');
  $('deadtext').hidden=!!E;$('endstats').hidden=!E;$('deadquit').hidden=!E;
  $('retry').innerHTML=balloonIcon('mini')+(E?'Go again':'No, go back');
  box.classList.toggle('endless',!!E);
  if(E){
    bankCombo(true);enSave();
    const was=E.was,deeper=!was||E.wave>was.wave,best=enBest()||{wave:E.wave,score:Math.round(ST.score)};
    const rows=[['wave reached',E.wave],['score',num(Math.round(ST.score))],['defeated',G.kills-E.k0],['biggest combo',G.best+' hits'],['longest combo',MS.held.toFixed(1)+'s'],['time',mmss(G.run)]];
    $('endstats').innerHTML=rows.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')+`<p>${deeper?'new furthest wave!':'furthest ever: wave '+best.wave}</p>`;
  }
  show('dead');
}

const AREAS=[
 {name:'THE FIELD THAT REMEMBERS YOU',sub:'you have been here before',song:'field',w:1600,
  sky:['#5f86b8','#a9bfd6','#e9d5d8'],ground:['#6f8a55','#2f4130'],
  plats:[{k:'cloudA',x:520,y:285,w:190},{k:'dialog',x:850,y:212,w:150},{k:'cloudB',x:1180,y:290,w:180}],
  waves:[['smile','smile'],['smile','waver','smile'],['bust','waver','wasp','eye']],

  props:[['field',120,330,360,.25,.9],['sky',640,150,150,.18,.85,'float'],['rainbow',470,190,430,.15,.75],['moon',760,80,90,.08,.8],['cloudC',200,110,210,.3,.9,'drift'],['cloudA',900,90,170,.2,.8,'drift'],['field',1010,350,300,.25,.85],
   ['floatdoor',260,250,100,.5,1,'float'],['window',980,200,120,.45,1,'float'],['pc',420,345,130,.75,1],['shroom',90,342,104,.8,1],['butterfly',560,150,55,.9,1,'flap'],['vbutterfly',930,130,50,.7,1,'flap'],['sunflower',640,345,76,.88,1],['duck',870,382,38,.95,1],['bball',1160,384,34,.95,1],['chair',200,358,70,.9,1],['bunny',1110,358,70,.82,1],['column',1330,270,92,.8,1],['door',1480,306,120,.85,1],['bigeye',380,80,100,.3,.9,'blink'],['key',1230,170,46,.7,1,'float'],['shroom',1560,360,70,.9,1]]},
 {name:'THE ROAD TO NOWHERE',sub:'all signs point to you',song:'road',w:1800,
  sky:['#1d1740','#6a4a86','#f0a58f'],ground:['#4a4654','#17151d'],road:1,
  plats:[{k:'sedan',x:470,y:310,w:250,top:.1},{k:'barrier',x:880,y:258,w:170,top:.12},{k:'sedan',x:1350,y:310,w:250,top:.1}],
  waves:[['car','beetle','smile'],['car','smiler','bust'],['car','wasp','smiler','disco']],
  props:[['saturn',640,100,120,.07,.95],['moon',130,90,70,.1,.8],['highway',300,150,70,.3,.9,'float'],['skydoor',760,260,150,.3,.9,'float'],['oneway',200,300,130,.55,1],['roadmirror',610,280,170,.6,1],['speed',860,300,66,.7,1],['curve',1090,250,110,.5,1,'float'],
   ['vending',140,320,100,.82,1],['tlight',400,230,48,.65,1],['stop',720,325,74,.82,1],['yield',1000,170,84,.45,.9,'float'],['noentry',1190,320,46,.85,1],['railx',1430,280,110,.75,1],['warning',560,130,60,.4,.9,'float'],['rcone',1010,366,52,.92,1],['taxi',1620,374,100,.9,1],['lost',330,372,70,.9,1],['chair',1260,356,76,.88,1],['nothere',1530,190,120,.55,1,'float']],
  front:[['rcone',150,452,64],['soccer',900,455,50],['rcone',1700,458,70]]},
 {name:'HALLWAY B (THERE IS NO A)',sub:'the lights are humming your name',song:'hall',w:1600,inside:1,
  sky:['#17101f','#3a2b3f','#6b5560'],ground:['#d8d2c8','#8b8590'],checker:1,
  plats:[{k:'bed',x:430,y:318,w:230},{k:'dialog',x:760,y:232,w:140},{k:'bed',x:1170,y:310,w:210}],
  waves:[['bust','hugger','maw'],['ghost','ghost','waver'],['hugger','beetle','eye','smiler'],['ghost','waver','bust','wasp','maw']],
  props:[['portrait',90,150,100,.55,1],['mirror',610,135,80,.55,1,'float'],['bathdoor',160,300,120,.7,1],['halldoor',1010,292,130,.7,1],['stairs',1450,260,210,.65,1],
   ['column',560,265,84,.82,1],['statue',720,338,100,.8,1],['oldtv',920,368,80,.85,1],['hourglass',350,130,44,.75,.9,'float'],['spiral',1120,110,100,.5,.55,'spin'],['bunny',1300,365,64,.9,1],['king',60,350,52,.9,1],['teddy',470,368,66,.92,1],['dreams',480,100,120,.6,.95,'float'],['wordtv',1100,340,110,.8,1],['pinkdoor',1600,270,140,.85,1],['portrait',1200,140,90,.55,1],['bigeye',790,70,90,.4,.9,'blink']]},
 {name:'GRANDMA\'S GREENHOUSE (SHE NEVER HAD ONE)',sub:'something has been watering these',song:'garden',w:1700,
  sky:['#142a2c','#4d7468','#cfd8c0'],ground:['#d9d6c4','#6f7a66'],checker:1,
  plats:[{k:'lcloud',x:420,y:292,w:190,top:.34},{k:'player',x:760,y:214,w:160,top:.05},{k:'lcloud',x:1120,y:286,w:200,top:.34},{k:'player',x:1430,y:230,w:150,top:.05}],
  waves:[['plush','plush','smiler'],['hugger','beetle','jelly','waver'],['disco','ghost','wasp','plush'],['hugger','maw','disco','smiler','beetle']],
  props:[['gothic',170,190,170,.25,.9],['stained',520,200,140,.25,.95],['gothic',900,180,180,.25,.9],['stained',1220,210,140,.25,.95],['wstairs',700,250,260,.4,.85],['skydoor',330,270,160,.5,1],['maiden',1000,260,150,.65,1],['seraph',140,270,130,.7,1],
   ['potA',420,340,100,.85,1],['potB',590,345,80,.85,1],['shroom2',780,345,100,.8,1],['sunflower',1190,310,100,.8,1],['potC',1360,345,100,.85,1],['rose',1520,320,70,.8,1],['potD',1640,348,100,.9,1],['davidhead',880,355,90,.9,1],['pbutterfly',360,130,70,.6,1,'flap'],['vbutterfly',820,110,80,.8,1,'flap'],['lilac',620,90,60,.5,.9,'float'],['duck',270,380,44,.95,1]],
  front:[['vineA',120,50,230],['vineB',520,40,90],['ivy',960,60,130],['vineC',1330,50,90],['vineA',1780,40,230]]},
 {name:'THE AQUARIUM ABOVE BEDTIME',sub:'hold your breath out of politeness',song:'sky',w:1700,
  sky:['#060722','#232a66','#7b5a9c'],ground:['#5b5f93','#161737'],stars:1,
  plats:[{k:'cloudB',x:380,y:296,w:180},{k:'cloudA',x:660,y:210,w:180},{k:'cloudC',x:960,y:292,w:200},{k:'cloudB',x:1330,y:244,w:170}],
  waves:[['jelly','wasp','eye','waver'],['maw','ghost','jelly','smiler'],['hugger','beetle','eye','waver','wasp'],['ghost','maw','smiler','hugger','beetle','jelly']],
  props:[['moon',640,150,230,.08,1],['earth',150,110,110,.12,.95],['crescent',950,80,64,.2,1,'float'],['beacon',380,300,220,.18,.65],['skyframe',250,230,120,.4,1,'float'],['window',1060,180,140,.4,1,'float'],['fish',420,110,120,.55,.95,'swim'],['fish',1180,240,80,.35,.7,'swim'],['jelly',820,170,80,.45,.6,'float'],
   ['angel',120,340,130,.75,1],['floatdoor',1250,240,110,.65,1,'float'],['chrome',560,90,56,.6,1,'spin'],['star',900,130,40,.7,1,'spin'],['figure',1500,330,90,.8,1],['wing',760,120,110,.5,.8,'flap'],['column',1620,285,80,.85,.9],['heart',330,150,48,.8,1,'float'],['disco',820,60,90,.45,1,'float'],['saturn',1100,150,100,.14,1],['cd',220,330,50,.55,.9,'spin'],['pixheart',1450,140,60,.65,.95,'float'],['vbutterfly',620,300,54,.8,.9,'flap']]},
 {name:'CHANNEL ZERO',sub:'THE HOST would like you to stay',song:'boss',w:1100,
  sky:['#050208','#1c0a24','#3c0f2e'],ground:['#241a2c','#05030a'],grid:1,
  plats:[{k:'dialog',x:250,y:278,w:140},{k:'dialog',x:850,y:278,w:140}],
  waves:[['host']],
  props:[['static',130,120,130,.3,.8,'float'],['spiral',560,200,360,.15,.3,'spin'],['static',820,90,110,.4,.8,'float'],['oldtv',90,365,90,.8,1],['pc',1010,345,130,.8,1],['oldtv',330,372,70,.85,1],['static',620,355,100,.65,.85],['bigeye',300,90,110,.35,.8,'blink'],['bigeye',860,200,80,.45,.7,'blink'],['cursor',700,130,40,.7,.9,'float'],['nothere',430,150,130,.55,.9,'float'],['errorbox',740,300,90,.65,.9,'float'],['wordtv',860,368,90,.85,1],['bighead',1000,200,150,.35,.45]]}
];
const TRAINING={name:'PRACTICE ROOM',sub:'the smile does not mind',song:'field',w:1200,sky:['#bcb2d6','#e4cfdc','#f6ead6'],ground:['#e8e2d6','#9c93a6'],checker:1,
  plats:[{k:'cloudA',x:300,y:270,w:170}],waves:[],
  props:[['window',250,180,150,.3,1,'float'],['cloudC',800,110,220,.25,.9,'drift'],['floatdoor',950,260,120,.55,1,'float'],['statue',100,340,100,.8,1],['bunny',1070,362,66,.85,1],['pc',780,345,120,.7,1],['teddyW',230,362,70,.88,1],['dreams',620,90,120,.4,1,'float'],['potA',930,345,90,.85,1]]};

const LAYERS={};
const SKYWARD=new Set(['moon','rainbow','bighead','bigeye','spiral','saturn','earth','planet','crescent','nstar']);
function drawPost(x,from,floor){
  X.fillStyle='#5d5866';X.fillRect(x-3.5,from,7,floor-from);X.fillStyle='#ffffff40';X.fillRect(x-3.5,from,2,floor-from);
  X.fillStyle='#2e2a36';X.beginPath();X.ellipse(x,floor,11,3.5,0,0,TAU);X.fill();
}
function layer(id,paint,w,h){let c=LAYERS[id];if(!c){c=LAYERS[id]=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'))}return c}

function soft(k,side){
  const i=IMG[k],id=k+'~soft';if(IMG[id])return IMG[id];if(!i||!i.width)return null;
  const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='destination-in';
  const m=g.createLinearGradient(0,0,i.width,0);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(side,'#000');m.addColorStop(1-side,'#000');m.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=m;g.fillRect(0,0,i.width,i.height);return IMG[id]=c;
}

function mazeTint(k,wash){
  const id=k+'~mz'+wash;if(IMG[id])return id;const i=IMG[k];if(!i||!i.width)return k;
  const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=wash;g.fillRect(0,0,c.width,c.height);IMG[id]=c;return id;
}
function drawHallBack(A,cam,t){
  const a=soft('hall',.2),b=soft('corridor',.24);if(!a||!b)return;
  const lift=(G.camY||0)*.5,H_=372,base=FLOOR-8+(G.camY||0),wa=H_*a.width/a.height,wb=H_*b.width/b.height,over=96,unit=wa+wb-over*2;
  const off=((cam*.3)%unit+unit)%unit,n0=Math.floor(cam*.3/unit);
  for(let i=-1;i<W/unit+2;i++){
    const x=i*unit-off,n=n0+i;
    X.drawImage(a,x,base-H_,wa,H_);X.drawImage(b,x+wa-over,base-H_,wb,H_);

    const wx=x+wa-over/2,wy=150+lift,im=IMG.window;
    if(im&&im.width){const ww=112,wh=ww*im.height/im.width;spr('window',wx,wy,ww,0,1,1,.96);blGlass('h'+n,wx-ww*.34,wy-wh*.4,ww*.68,wh*.8)}
  }
}
function drawBackground(cam,t){
  const A=G.area;
  if(A.motel){drawMotelBack(cam,t);return}
  const mz=A.maze&&!A.motel?A.maze.back:null,thru=mz?1-+mz.split(',')[3].replace(')',''):1;
  X.drawImage(layer('sky'+A.name+(mz||''),c=>{const g=c.createLinearGradient(0,0,0,FLOOR);A.sky.forEach((s,i)=>g.addColorStop(i/2,s));c.fillStyle=g;c.fillRect(0,0,1,H);
    if(mz){c.fillStyle=mz;c.fillRect(0,0,1,H)}if(A.wonder==='mushroom')for(const w of MUSH_AIR){c.fillStyle=w;c.fillRect(0,0,1,H)}},1,H),0,0,W,H);
  if(A.sun){X.globalAlpha=thru;drawSun(A,t);X.globalAlpha=1}
  if(A.stars){for(let i=0;i<(GFX.fast?45:90);i++){const x=((i*137.5-cam*.05)%(W+20)+W+20)%(W+20),y=(i*71)%330;X.globalAlpha=.35+.65*Math.abs(Math.sin(t*1.4+i));X.fillStyle='#fff';const s=i%11?2:4;X.fillRect(x,y,s,s)}X.globalAlpha=1}
  if(A.grid){X.strokeStyle='#ff3f9e33';X.lineWidth=1;for(let i=0;i<24;i++){const x=((i*70-cam*.3+t*12)%1680)-200;X.beginPath();X.moveTo(x,0);X.lineTo(x,FLOOR+(G.camY||0));X.stroke()}for(let y=(t*22)%36;y<FLOOR;y+=36){X.beginPath();X.moveTo(0,y);X.lineTo(W,y);X.stroke()}}
  if(A.city)drawCityBack(A,cam,t);
  if(A.wonder)drawWonderBack(A,cam,t);
  if(A.indoor)drawOffice(A,cam,t);
  if(A.name.startsWith('HALLWAY B'))drawHallBack(A,cam,t);
  let wet=!A.pool;
  for(const [k,px,py,w,par,al=1,m,tilt] of A.props){
    if(!wet&&par>=.5){drawPoolBack(A,cam,t);wet=true}
    const lz=IMG[k],lh=lz&&lz.width?w*lz.height/lz.width:w;
    const rests=m==='g'||m==='post'||m==='gpost'||m==='tied'||m==='hang'||k==='fire'||(!m&&!SKYWARD.has(k)&&py+lh/2>=330);
    let x=px-cam*par,y=py+(G.camY||0)*(rests?1:Math.min(1,par*1.4)),r=0,sx=1,sy=1;
    if(m==='g'||m==='gpost')y-=lh/2;
    if(m==='tied'){y+=Math.sin(t*1.1+px)*6;r=Math.sin(t*.7+py)*.05}
    if(m==='float'){y+=Math.sin(t*1.1+px)*9;r=Math.sin(t*.7+py)*.07}
    if(m==='drift'){x=((x+t*9+w)%(W+w*2+300)+W+w*2+300)%(W+w*2+300)-w}
    if(m==='swim'){const span=W+400;x=((x+t*34)%span+span)%span-200;y+=Math.sin(t*2+px)*12}
    if(m==='spin')r=t*.5;
    if(m==='flap'){sx=.7+.3*Math.abs(Math.sin(t*4));y+=Math.sin(t*1.8)*16}
    if(m==='blink'){sy=((t+px*.01)%4.2)<.16?.1:1}
    if(x<-w*1.6||x>W+w*1.6)continue;
    if(k==='fire'){drawFire(x,y,w,t,px);continue}
    if(tilt){const i=IMG[k],h=i&&i.width?w*i.height/i.width:w,base=y+h/2;r=tilt;x+=Math.sin(tilt)*h/2;y=base-Math.cos(tilt)*h/2+Math.abs(Math.sin(tilt))*w*.24}
    if(m==='post'||m==='gpost'){const floor=FLOOR-6+(G.camY||0),from=y+lh/2-6;if(floor>from)for(const o of w>110?[-.3,.3]:[0])drawPost(x+o*w,from,floor)}
    if(m==='tied'){X.strokeStyle='#e8e0f0aa';X.lineWidth=1.5;X.beginPath();X.moveTo(x,y+lh/2-4);X.quadraticCurveTo(x+14,(y+lh/2+FLOOR+(G.camY||0))/2,x+3,FLOOR-6+(G.camY||0));X.stroke()}
    if(m==='hang'){const top=y-lh/2+5;X.strokeStyle='#17121f';X.lineWidth=2.5;X.beginPath();for(const o of[-.34,.34]){X.moveTo(x+o*w,-30);X.lineTo(x+o*w,top)}X.stroke()}
    spr(mz?mazeTint(k,mz):k,x,y,w,r,sx,sy,al);
  }
  if(!wet)drawPoolBack(A,cam,t);

  if(A.city||A.indoor){X.fillStyle='rgba(18,8,28,.24)';X.fillRect(0,0,W,FLOOR+(G.camY||0))}
  if(A.dark)return;

  X.globalAlpha=thru;X.drawImage(layer('haze'+A.name,c=>{const f=c.createLinearGradient(0,0,0,FLOOR-230);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,A.sky[2]+'77');c.fillStyle=f;c.fillRect(0,0,1,FLOOR-230)},1,FLOOR-230),0,230+(G.camY||0),W,FLOOR-230);;X.globalAlpha=1
}
function drawGround(cam){
  const A=G.area;
  if(A.motel){drawMotelGround(cam);return}
  const gh=H-FLOOR+12;X.drawImage(layer('gnd'+A.name,c=>{const g=c.createLinearGradient(0,0,0,gh);g.addColorStop(0,A.ground[0]);g.addColorStop(1,A.ground[1]);c.fillStyle=g;c.fillRect(0,0,1,gh)},1,gh),-40,FLOOR-12,W+80,gh+14);
  const TS=texGround(A,cam);
  if(A.tiles)drawTiles(A,cam);
  else if(A.road){
    X.fillStyle='#e9d58a';for(let x=-(cam%130)-130;x<W+130;x+=130){X.beginPath();X.moveTo(x+12,FLOOR+30);X.lineTo(x+82,FLOOR+30);X.lineTo(x+72,FLOOR+40);X.lineTo(x,FLOOR+40);X.fill()}
    X.fillStyle='#ffffff30';X.fillRect(0,FLOOR+4,W,3);X.fillRect(0,H-12,W,4);
  }else if(TS&&TS.d){
    if(A.grid){X.strokeStyle='#ff3f9e55';X.lineWidth=1.5;for(const r of[.1,.23,.4,.62]){const y=FLOOR-12+(H-FLOOR+12)*r;X.beginPath();X.moveTo(-40,y);X.lineTo(W+40,y);X.stroke()}}
  }else if(!TS&&(A.checker||A.grid)){
    const vx=W/2,top=FLOOR-12,rows=[0,.1,.23,.4,.62,1],cw=70;
    X.fillStyle=A.grid?'#ff3f9e2e':'#171320cc';
    for(let r=0;r<5;r++){const y0=top+(H-top)*rows[r],y1=top+(H-top)*rows[r+1],s0=1+rows[r]*.9,s1=1+rows[r+1]*.9,off=cam%(cw*2);
      for(let i=-14;i<16;i++){if((i+r)&1)continue;const a=i*cw-off+cw,b=a+cw;X.beginPath();X.moveTo(vx+(a-vx*.2)*s0*.9,y0);X.lineTo(vx+(b-vx*.2)*s0*.9,y0);X.lineTo(vx+(b-vx*.2)*s1*.9,y1);X.lineTo(vx+(a-vx*.2)*s1*.9,y1);X.fill()}}
  }else if(!TS){
    for(let i=0;i<70;i++){const x=((i*97-cam)%(W+60)+W+60)%(W+60)-30,y=FLOOR+4+(i*37)%70;X.fillStyle=i%3?'#ffffff22':'#00000030';X.beginPath();X.moveTo(x,y);X.lineTo(x+4,y-8-(i%5));X.lineTo(x+8,y);X.fill()}
  }
  if(A.cracks)drawCracks(A,cam);
  if(A.wonder)drawWonderGround(A,cam);
  X.fillStyle='#ffffff55';X.fillRect(0,FLOOR-12,W,2);
}

function drawFront(cam,t){
  if(G.area.city||G.area.indoor)drawAsh(t,cam);
  if(G.area.wonder)drawWonderAir(G.area,cam,t);
  for(const [k,x,y,w] of G.area.front||[]){const sx=x-cam*1.18;if(sx<-w||sx>W+w)continue;if(k==='chunk'){drawJunk(k,sx,y,w,x*.01);continue}const top=y<200,i=IMG[k];if(!i.width)continue;const h=w*i.height/i.width;
    if(top)spr(k,sx,h/2-24,w,Math.sin(t*.8+x)*.025,1,1,.82);else spr(k,sx,y,w,0,1,1,.9)}
}
const LEGS={overpass:{at:[.25,.69],from:.8,w:.085},gantry:{at:[.11,.56],from:.82,w:.05}};
function drawSupports(p,iy,h){
  const floor=FLOOR+4,left=p.x-p.w/2,L=LEGS[p.k];
  if(L){for(const f of L.at){const x=left+p.w*f,bw=p.w*L.w,from=iy+h*L.from;if(floor-from<5)continue;
      X.fillStyle='#6d6a6c';X.fillRect(x-bw/2,from,bw,floor-from);texRect('concrete',x-bw/2,from,bw,floor-from,.4,.85);X.fillStyle='#ffffff30';X.fillRect(x-bw/2,from,bw*.3,floor-from);X.fillStyle='#00000040';X.fillRect(x+bw*.2,from,bw*.3,floor-from);
      X.fillStyle='#4c494f';X.fillRect(x-bw*.8,floor-6,bw*1.6,7)}}
  else if(p.k==='crtv'){const top=iy+h-5;if(floor-top<8)return;

    X.fillStyle='#332b38';for(const f of[.04,.9])X.fillRect(left+p.w*f,top+6,p.w*.07,floor-top-6);
    X.fillStyle='#4a3f4e';X.fillRect(left+p.w*.08,top+10,p.w*.84,22);
    X.fillStyle='#7a6674';X.fillRect(left-5,top,p.w+10,9);X.fillStyle='#ffffff40';X.fillRect(left-5,top,p.w+10,2)}
}
function drawPlats(){
  for(const p of G.area.plats){
    if(p.proc){drawProcPlat(p);continue}
    const i=IMG[p.k];if(!i||!i.width)continue;const h=p.w*i.height/i.width,bob=p.k==='sedan'||p.still?0:Math.sin(G.time*1.6+p.x)*2;
    const top=p.top!==undefined?h*p.top:p.k==='dialog'?2:p.k==='bed'?h*.34:h*.3;
    if(G.area.city||G.area.indoor)drawSupports(p,p.y-top+bob,h);
    X.drawImage(i,p.x-p.w/2-(p.k.startsWith('cloud')?10:0),p.y-top+bob,p.w+(p.k.startsWith('cloud')?20:0),h);
    X.fillStyle='#ffffff55';X.fillRect(p.x-p.w*.32,p.y+1,p.w*.64,2);
  }
}

const g_=(k,x,w,par,base=396,al=1)=>[k,x,base,w,par,al,'g'];
const POOL_AREAS=[
 {name:'NOSTALGIA POOL',sub:'you next find yourself lucid dreaming in a massive waterpark',song:'pool',w:1800,long:1,
  sky:['#4fb4f0','#a9e4fb','#fff1d9'],ground:['#d9f6fa','#58b9cf'],tiles:'#2f97b855',pool:'#38c6dc',sun:[.8,70],
  plats:[{k:'pring',x:470,y:296,w:134,top:.2},{k:'pcloud',x:850,y:222,w:180,top:.35},{k:'pring',x:1280,y:290,w:144,top:.2}],
  waves:[['splasher','splasher'],['nimbus','ladybird','teapot'],['splasher','dragonfly','nimbus','splasher']],
  props:[['cloudP',160,100,190,.12,.95,'drift'],['pcloud',640,70,140,.2,.9,'drift'],['rainbow2',520,150,520,.08,.75],g_('wslide',240,430,.28,366),g_('wslide2',860,330,.34,370),g_('lhouse',640,58,.18,330,.9),
   g_('parasol',140,150,.8),g_('lifeg',560,150,.62),['flamingo',760,372,110,.9,1,'float'],g_('ladder',1010,110,.72,394),g_('signs',360,110,.85),['beachball',690,150,54,.6,.95,'float'],g_('parasol',1210,140,.75),g_('wslide',1330,330,.5,372,.95),['pring',1530,380,100,.92,1],['duck',930,382,44,.95,1],['bubble',420,130,60,.5,.8,'float'],g_('lhouse',1640,90,.85)],
  front:[['beachball',200,452,62],['pring',1100,462,120],['flamingo',1750,448,120]]},
 {name:'THE LAZY RIVER (IT GOES BACKWARDS)',sub:'the water remembers your swimming lessons',song:'pool',w:1800,
  sky:['#3f9fe6','#9fd9f5','#f7f6e4'],ground:['#bdeef2','#2f93ad'],tiles:'#ffffff55',pool:'#2fb4d4',sun:[.25,60],
  plats:[{k:'lily',x:430,y:300,w:180,top:.35},{k:'pring',x:780,y:226,w:124,top:.2},{k:'lily',x:1130,y:292,w:200,top:.35},{k:'pcloud',x:1450,y:214,w:170,top:.35}],
  waves:[['splasher','dragonfly','nimbus'],['maiden','ladybird','teapot'],['gamer','splasher','splasher'],['maiden','nimbus','teapot','dragonfly']],
  props:[['pcloud',200,90,170,.15,.95,'drift'],['hotair',760,130,110,.16,.95,'float'],g_('cypress',90,74,.35,368),g_('wslide',460,390,.3,368),g_('cypress',780,66,.35,368),g_('sbridge',1000,290,.55,384),g_('gazebo',300,200,.62),['koi',560,376,84,.9,1,'swim'],g_('cherry',1290,230,.65),g_('hydra',690,92,.86),['flamingo',1180,370,120,.88,1,'float'],g_('davidB',1500,130,.8),['bubble',980,140,54,.55,.85,'float'],g_('signs',1650,110,.85),['lily',860,392,110,.95,1]],
  front:[['lily',260,456,150],['hydra',1180,446,100],['lily',1720,462,160]]},
 {name:'THE PORCELAIN PICNIC',sub:'please do not chip the afternoon',song:'porcelain',w:1700,
  sky:['#8fc7ee','#d9e9fb','#ffe6ee'],ground:['#fdf7f2','#c9d7e8'],tiles:'#7fa6d866',sun:[.62,55],
  plats:[{k:'plate',x:420,y:296,w:180,top:.36},{k:'teacup',x:760,y:228,w:160,top:.1},{k:'plate',x:1120,y:290,w:200,top:.36},{k:'teacup',x:1420,y:224,w:150,top:.1}],
  waves:[['teapot','ladybird'],['teapot','maiden','dragonfly'],['gamer','teapot','teapot'],['maiden','ladybird','teapot','nimbus']],
  props:[['pcloud',300,80,180,.14,.95,'drift'],['rainbow2',860,170,430,.1,.6],g_('arch2',200,190,.4,384),g_('gazebo',780,210,.45,372),['teacup',520,140,96,.35,.95,'float'],['teapot',1080,110,121,.3,.95,'float'],['plate',330,170,90,.5,.9,'float'],g_('potB',120,80,.85),g_('lmirror',620,96,.72),g_('maidenS',1000,92,.78),g_('teacup',1230,150,.88),g_('jar',420,52,.9),g_('pcat',900,100,.92),g_('angelS',1450,150,.68),g_('potA',1600,90,.85),['butterfly',700,150,50,.8,1,'flap'],g_('potC',1360,80,.9),['bubble',1260,130,50,.5,.8,'float']],
  front:[['teacup',160,452,120],['plate',980,462,150],['hydra',1660,448,96]]},
 {name:'THE SUMMER YOU CAN\'T FIND',sub:'someone left a game running',song:'porcelain',w:1800,
  sky:['#6fb0ec','#ffd9b8','#fff0c9'],ground:['#b9d987','#4d7a45'],sun:[.75,90],
  plats:[{k:'pcloud',x:440,y:290,w:180,top:.35},{k:'parasol',x:800,y:226,w:170,top:.07},{k:'pcloud',x:1180,y:286,w:190,top:.35},{k:'parasol',x:1500,y:224,w:160,top:.07}],
  waves:[['gamer','teapot'],['gamer','ladybird','splasher'],['maiden','gamer','dragonfly','nimbus'],['gamer','gamer','maiden','teapot']],
  props:[['sunface',620,92,96,.05,.95,'spin'],['pcloud',200,110,190,.18,.9,'drift'],g_('cherry',130,250,.4,382),g_('cypress',420,80,.3,360),g_('gazebo',640,230,.42,372),g_('ghorse',900,170,.62,372),g_('cherry',1150,220,.5,384),['hotair',1050,130,90,.2,.9,'float'],g_('fountain',380,200,.7),g_('gclock',760,66,.8),g_('hydra',560,86,.9),g_('ghorse',1380,130,.8),g_('signs',1060,100,.86),g_('sunflower',220,74,.9),g_('teddy',1250,66,.92),['wisteria',1560,90,230,.6,1],g_('angelS',1640,140,.72),['pbutterfly',500,170,56,.75,1,'flap']],
  front:[['wisteria',120,40,250],['sunflower',900,454,70],['hydra',1700,452,100],['wisteria',1500,30,220]]},
 {name:'THE DIVING BOARD AT GOLDEN HOUR',sub:'it\'s nearly time to go home',song:'pool',w:1700,
  sky:['#5b6fc4','#f3a6b8','#ffd89a'],ground:['#ffe3c4','#4a8fae'],tiles:'#ffffff66',pool:'#4aa9c9',sun:[.5,250],
  plats:[{k:'pring',x:380,y:300,w:124,top:.2},{k:'pcloud',x:660,y:214,w:170,top:.35},{k:'cubeI',x:960,y:296,w:124,top:.14},{k:'pring',x:1330,y:240,w:134,top:.2}],
  waves:[['nimbus','dragonfly','splasher','ladybird'],['gamer','maiden','teapot'],['maiden','gamer','gamer','dragonfly'],['splasher','maiden','teapot','ladybird','nimbus']],
  props:[['cloudP',260,90,230,.12,.9,'drift'],['cloudD',900,150,190,.16,.7,'drift'],g_('wslide',330,500,.22,368,.9),g_('wslide2',920,380,.3,372,.95),g_('lhouse',720,90,.16,340,.9),['hotair',1100,100,90,.2,.9,'float'],g_('lifeg',200,170,.7),g_('ladder',640,130,.75,394),['flamingo',1010,374,120,.9,1,'float'],g_('davidB',1240,140,.65),g_('parasol',1430,160,.85),['beachball',480,140,60,.55,.95,'float'],['bubble',800,120,70,.5,.8,'float'],['bubble',1360,150,44,.7,.8,'float'],g_('lmirror',1600,100,.8)],
  front:[['pring',300,460,130],['beachball',1240,452,60],['flamingo',1660,450,110]]},
 {name:'THE DEEP END',sub:'she has been on duty since you were six',song:'deep',w:1100,
  sky:['#123a7a','#3f8fc4','#d8f2f4'],ground:['#8fdbe6','#0f4a6e'],tiles:'#ffffff38',pool:'#1f7fae',sun:[.5,50],
  plats:[{k:'pring',x:240,y:282,w:114,top:.2},{k:'pring',x:860,y:282,w:114,top:.2}],
  waves:[['warden']],
  props:[['cloudD',220,100,260,.2,.85,'drift'],['cloudP',800,70,250,.15,.9,'drift'],g_('wslide',180,380,.3,366,.8),g_('wslide2',930,320,.35,370,.8),g_('fountain',550,330,.4,372,.9),g_('angelS',60,150,.75),g_('maidenS',1040,100,.75),g_('ladder',330,100,.82,394),g_('lifeg',780,150,.7),['splash',100,250,150,.5,.55,'float'],['splashB',990,200,160,.45,.5,'float'],['bubble',420,110,60,.6,.8,'float'],['bubble',700,170,40,.7,.8,'float'],['teacup',880,130,70,.5,.9,'float']]}
];
const LEVELS=[{areas:AREAS},{areas:POOL_AREAS}];

function drawPoolBack(A,cam,t){
  const top=318+(G.camY||0),bot=FLOOR-10+(G.camY||0);
  const gr=X.createLinearGradient(0,top,0,bot);gr.addColorStop(0,A.pool+'99');gr.addColorStop(1,A.pool);
  X.fillStyle=gr;X.fillRect(0,top,W,bot-top+2);
  X.fillStyle='#ffffffaa';X.fillRect(0,top,W,2);
  X.fillStyle='#e9fdff';
  for(let i=0;i<(GFX.fast?22:46);i++){
    const d=(i*.618)%1,y=top+5+d*(bot-top-8),x=((i*173-cam*(.3+d*.45)+Math.sin(t*1.3+i)*14)%(W+80)+W+80)%(W+80)-40;
    X.globalAlpha=.2+.45*Math.abs(Math.sin(t*1.7+i*2.1));X.fillRect(x,y,12+d*34,d>.6?3:2);
  }
  X.globalAlpha=1;
}

function drawSun(A,t){
  const [fx_,y]=A.sun,x=W*fx_,yy=y+(G.camY||0)*.2;
  X.drawImage(layer('sunglow',c=>{const g=c.createRadialGradient(128,128,4,128,128,128);g.addColorStop(0,'rgba(255,255,244,.95)');g.addColorStop(.12,'rgba(255,247,200,.75)');g.addColorStop(.45,'rgba(255,230,170,.22)');g.addColorStop(1,'rgba(255,230,170,0)');c.fillStyle=g;c.fillRect(0,0,256,256)},256,256),x-190,yy-190,380,380);
  if(!GFX.fast){X.save();X.translate(x,yy);X.rotate(t*.04);X.globalAlpha=.09;X.fillStyle='#fffbe0';for(let i=0;i<9;i++){X.rotate(TAU/9);X.beginPath();X.moveTo(0,0);X.lineTo(420,-24);X.lineTo(420,24);X.fill()}X.restore()}
}
function drawTiles(A,cam){
  const top=FLOOR-12,rows=[0,.12,.27,.47,.72,1],cw=66,vx=W/2,span=H-top;
  X.strokeStyle=A.tiles;X.lineWidth=2;
  for(const r of rows){X.beginPath();X.moveTo(-40,top+span*r);X.lineTo(W+40,top+span*r);X.stroke()}
  const off=cam%cw;X.beginPath();
  for(let i=-8;i<=W/cw+9;i++){const a=i*cw-off;X.moveTo(a,top);X.lineTo(a+(a-vx)*.8,H+12)}
  X.stroke();
}

Object.assign(ETYPE,{
 commuter:{hp:92,w:74,h:150,spd:120,weight:.95,col:'#cfd4ff'},
 helper:{hp:84,w:70,h:168,spd:100,weight:.95,col:'#7dffa8'},
 dancer:{hp:360,w:84,h:182,spd:120,weight:1.5,armor:52,col:'#ff7ad9'},
 chrome:{hp:300,w:98,h:170,spd:62,weight:1.65,armor:62,col:'#dfe8ff'},
 cartman:{hp:175,w:138,h:150,spd:115,weight:1.35,armor:30,col:'#ff5a4d'}
});

function hung(k,jx,jy,w,ang,ux=.5,uy=.06,m=1){
  const i=IMG[k],h=i&&i.width?w*i.height/i.width:w,ox=(.5-ux)*w*m,oy=(.5-uy)*h,c=Math.cos(ang),s=Math.sin(ang);
  return [k,jx+ox*c-oy*s,jy+ox*s+oy*c,w,ang,m];
}

function turned(list,px,py,a,sq=1){
  const c=Math.cos(a),s=Math.sin(a);
  return list.map(([k,x,y,w,r,m=1])=>{const dx=x-px,dy=y-py;return [k,px+(dx*c-dy*s)*sq,py+dx*s+dy*c,w,(r||0)+a,m]});
}

function dancerParts(e){
  const t=e.t,a=e.at,hurt=e.stun>0,s=Math.sin,beat=t*TAU*1.9;

  const body=(hx,hy,lean,aL,aR,arm,tie,lw=36)=>{
    const up=(d,off=0)=>[hx+Math.sin(lean)*d+Math.cos(lean)*off,hy-Math.cos(lean)*d+Math.sin(lean)*off];
    const [jx,jy]=up(42),[bx,by]=up(104),[sx,sy]=up(74,-24),[tx,ty]=up(78,3);
    return [hung('dLegL',hx-9,hy-4,lw,aL,.76,.06),hung('dLegR',hx+9,hy-4,lw,aR,.28,.06),
      ['dJacket',jx,jy,80,lean,1],hung('dTie',tx,ty,15,lean+tie,.5,.04),
      ['dBox',bx,by,86*(1+Math.max(0,s(beat))*.05),lean*1.3,1],hung('dSleeve',sx,sy,31,arm,.82,.08)];
  };
  if(hurt)return body(-6,-80,-.38,.5,-.55,1.5,.6);
  if(e.ai==='idle'){

    const moving=Math.abs(e.vx)>25,b=Math.abs(s(beat/2));
    return body(s(beat/2)*9,-84+b*9,s(beat/2)*.13,.08+(moving?s(t*10)*.45:Math.max(0,s(beat/2))*.7),-.08-(moving?s(t*10)*.45:Math.max(0,-s(beat/2))*.7),s(beat)*.9,s(beat+1)*.45);
  }
  if(e.ai==='wind'){const k=Math.min(1,a/.45),j=R(-2,2);return body(j,-84+34*k,-.5*k,.9*k,-1.1*k,2.1*k+s(t*30)*.12,s(t*20)*.3)}
  const flat=()=>body(0,-84,0,.1,-.1,.4,0);
  switch(e.atk){
    case'windmill':{

      const sp=a*15,list=body(0,0,0,2.2+s(sp)*.45,-2.2-s(sp+1.7)*.45,sp%TAU,s(sp)*.6,40);
      return turned(list,0,-40,Math.PI*.5+s(sp*.5)*.55).map(p=>{p[2]-=16-Math.abs(s(sp))*10;p[1]*=.55+.45*Math.abs(Math.cos(sp*.5));return p})}
    case'headspin':{

      const sp=a*21,sq=Math.cos(sp),spread=1.35+s(a*9)*.2,list=body(0,0,0,spread,-spread,sp%1.2,.5,38);
      return turned(list,0,0,Math.PI,1).map(([k,x,y,w,r,m])=>{const f=Math.abs(sq)*.68+.32;return [k,x*f,y-128,w,r,m*(sq<0?-1:1)]})}
    case'flare':{

      const sp=a*12.5,reach=s(sp);
      return body(-reach*18,-58+Math.abs(Math.cos(sp))*-10,-reach*.62,1.45*Math.max(0,-reach)+.25+Math.max(0,Math.cos(sp))*.7,-1.45*Math.max(0,reach)-.25-Math.max(0,-Math.cos(sp))*.7,2.6*Math.cos(sp),reach*.8,40)}
    case'kick':{
      const out=e.air||a<.45;return out?body(-8,-78,-.62,-1.55,.35,2.4,.9,40):flat()}
    default:{

      return body(-10,-52,-.95,-2.5+s(t*3)*.04,-.9,2.8,.2)}
  }
}

function maulPose(e){
  const t=e.t,a=e.at,s=Math.sin;
  let gx=34,gy=-66,ang=.55+s(t*2)*.04;
  if(e.stun>0){gx=44;gy=-40;ang=2.1}
  else if(e.ai==='wind'){
    const k=ease(Math.min(1,a/.5)),j=R(-2,2)*k;
    if(e.atk==='swing'){gx=lerp(34,-30,k)+j;gy=-78;ang=lerp(.55,-1.75,k)}
    else{gx=lerp(34,-8,k)+j;gy=lerp(-66,-128,k);ang=lerp(.55,-.75,k)}
  }else if(e.ai==='strike'){
    if(e.atk==='swing'){const k=ease(clamp(a/.2,0,1)),r=clamp((a-.5)/.3,0,1);gx=lerp(lerp(-30,52,k),34,r);gy=lerp(-78,-66,r);ang=lerp(lerp(-1.75,1.95,k),.55,r)}
    else if(e.atk==='leap'&&e.air){gx=-8;gy=-132;ang=-.85}
    else{const k=ease(clamp((e.atk==='leap'?(e.landT||0):a)/.12,0,1)),r=clamp((a-(e.atk==='leap'?1.1:.62))/.3,0,1);gx=lerp(lerp(-8,56,k),34,r);gy=lerp(lerp(-128,-58,k),-66,r);ang=lerp(lerp(-.75,2.15,k),.55,r)}
  }
  return {gx,gy,ang};
}
function chromeParts(e){
  const t=e.t,hurt=e.stun>0,s=Math.sin,{gx,gy,ang}=maulPose(e),walk=Math.abs(e.vx)>14&&!hurt,w=t*5;
  const lean=hurt?-.3:e.ai==='wind'?-.14:e.ai==='strike'?.16:s(t*1.6)*.025,bob=walk?Math.abs(s(w))*-7:s(t*1.8)*3;
  return [['legL',-24+(walk?Math.cos(w)*12:0),-25-(walk?Math.max(0,s(w))*10:0),27,walk?s(w)*.25:0],['legR',22-(walk?Math.cos(w)*12:0),-25-(walk?Math.max(0,-s(w))*10:0),27,walk?-s(w)*.25:0],
    ['cTorso',lean*34,-106+bob,102,lean,1],hung('cMaul',gx,gy+bob*.5,102,ang-.4,.36,.86),
    ['handF',gx+2,gy+bob*.5+3,48,ang*.5],['handB',e.ai==='idle'&&!hurt?-48+s(t*2.2)*5:gx-14,e.ai==='idle'&&!hurt?-72+bob:gy+16,44,e.ai==='idle'?.2:ang*.5]];
}

function signPose(e){
  const t=e.t,a=e.at,s=Math.sin;
  let gx=-36,gy=-100,ang=-.35+s(t*3)*.07;
  if(e.stun>0){gx=-50;gy=-72;ang=-1.3}
  else if(e.ai==='wind'){const k=ease(Math.min(1,a/.4)),j=R(-2,2)*k;
    if(e.atk==='ram'){gx=lerp(-36,-28,k)+j;gy=-92;ang=lerp(-.35,1.2,k)}else{gx=lerp(-36,-12,k)+j;gy=lerp(-100,-132,k);ang=lerp(-.35,-1.15,k)}}
  else if(e.ai==='strike'){
    if(e.atk==='ram'){gx=18;gy=-84;ang=1.45}
    else{const k=ease(clamp(a/.13,0,1)),r=clamp((a-.45)/.3,0,1);gx=lerp(lerp(-12,52,k),-36,r);gy=lerp(lerp(-132,-78,k),-100,r);ang=lerp(lerp(-1.15,2.05,k),-.35,r)}}
  const len=82;return {gx,gy,ang,len,x:gx+Math.sin(ang)*len,y:gy-Math.cos(ang)*len};
}
function cartParts(e){
  const t=e.t,hurt=e.stun>0,s=Math.sin,p=signPose(e),roll=Math.abs(e.vx)>30;
  const rattle=e.ai==='wind'?R(-3,3):roll?s(t*43)*1.6:0,tip=hurt?-.22:e.ai==='wind'&&e.atk==='ram'?-.17:e.ai==='strike'&&e.atk==='ram'?.07:s(t*2.2)*.025;
  return [['bsign',p.x,p.y,66,p.ang*.8,e.face],
    ['blindH',-2+rattle*1.6,-104+s(t*4.3)*4+(hurt?-12:0)+(roll?Math.abs(s(t*21))*-5:0),62,hurt?s(t*18)*.4:tip*1.8+s(t*2.7)*.07,1],
    ['cart',rattle,-54+(roll?Math.abs(s(t*31))*-2:0),146,tip,-1],
    ['handF',p.gx,p.gy+2,42,p.ang*.4]];
}
function cityUnder(e){
  if(e.type!=='cartman')return;
  const p=signPose(e),x0=p.gx-Math.sin(p.ang)*20,y0=p.gy+Math.cos(p.ang)*20;
  X.save();X.lineCap='round';X.strokeStyle='#2a2630';X.lineWidth=8;X.beginPath();X.moveTo(x0,y0);X.lineTo(p.x,p.y);X.stroke();X.strokeStyle=e.flashT>0?'#fff':'#b9b4be';X.lineWidth=3.5;X.stroke();X.restore();
}

function cityParts(e){
  const t=e.t,hurt=e.stun>0,s=Math.sin,wind=e.ai==='wind',hit=e.ai==='strike';
  switch(e.type){
    case'commuter':{

      const bob=s(t*2.6)*5,lean=hurt?-.4:wind?-.17:hit?.3:s(t*1.3)*.03,twitch=Math.floor(t*1.7)%5===0?s(t*60)*.16:0;
      const reach=hit?58:wind?-14:0;
      return [['sShoeL',-17,-15,40,hit?.25:0,-1],['sShoeR',17+(hit?14:0),-15,40,hit?-.2:0,-1],['sHandL',-50+(wind?-6:0),-64+bob*1.4+(hurt?-26:0),33,hurt?1.2:.15],
        ['suitJ',lean*30,-76+bob,76,lean,1],['mhead',3+lean*70+(hit?8:0),-130+bob*1.2,46,lean*.5+twitch+(hurt?-.35:0),1],
        ['sHandR',48+reach,-64+s(t*2.6+2)*7+(wind?-30:hit?8:0),hit?52:35,wind?-1.1:hit?.35:-.15]]}
    case'helper':{
      const bob=s(t*2.1)*5,heal=e.ai==='heal',lift=heal?-38:0;
      return [['legL',-14,-24,19,hurt?.5:s(t*2)*.06],['legR',14,-24,19,hurt?-.5:-s(t*2)*.06],['sHandL',-48,-66+bob+lift+(heal?s(t*13)*4:0),32,heal?-.9:.15],
        ['shirtT',0,-76+bob,72,hurt?-.35:heal?-.06:s(t*1.4)*.04,1],['walkman',2,-132+bob*1.3,34,(hurt?-.5:s(t*1.9)*.1)+(heal?s(t*9)*.05:0),1],
        ['sHandR',48,-66-bob+lift+(heal?-s(t*13)*4:0)+(wind?-24:0),32,heal?.9:wind?-1:-.15]]}
    case'dancer':return dancerParts(e);
    case'chrome':return chromeParts(e);
    case'cartman':return cartParts(e);
  }
  return wonderParts(e);
}

function dodgeCheck(e,dt,face){
  e.dodgeCd=(e.dodgeCd??1)-dt;
  if(e.dodgeCd>0||e.stun>0||e.ai!=='idle'||e.air||P.state!=='attack'||P.mt>.07)return false;
  if(Math.abs(P.x-e.x)>215||Math.abs((P.y-60)-(e.y-e.h/2))>140)return false;
  const m=MOVES[P.move];if(!m||m.special)return false;

  const side=e.x>P.x?-1:1;let nx=P.x+side*150;if(nx<60||nx>G.area.w-60)nx=P.x-side*215;
  for(let i=0;i<4;i++)G.echoes.push({e:{...e},x:lerp(e.x,nx,i/4),t:i*.03});
  e.x=clamp(nx,60,G.area.w-60);face();e.face=P.x>e.x?1:-1;e.ghost=.34;e.dodgeCd=2.6;e.cd=.25;e.countering=1;
  word(e.x,e.y-e.h-20,['EXCUSE ME','NOT TODAY','RUNNING LATE','MIND THE GAP'][Math.floor(R(0,4))],'#cfd4ff',22);sfx('flicker');glitch=Math.max(glitch,.14);return true;
}
const hurtAllies=e=>{let best=null,worst=.96;for(const o of G.enemies){if(o===e||o.dead||o.spawnT>0||o.d.boss)continue;const f=o.hp/o.max;if(f<worst&&Math.abs(o.x-e.x)<560){worst=f;best=o}}return best};
function quake(x,dir,speed=360,dmg=13,delay=0){G.hazards.push({k:'quake',x,dir,speed,t:-delay,dmg,life:1.5})}
function slamFx(x,big){shake=Math.max(shake,big?20:13);sfx('slam');dust(x,FLOOR,big?20:12);fx({k:'ring',x,y:FLOOR,r:big?190:130,flat:1,col:'#ffd29a',life:.45});for(let i=0;i<(big?14:8);i++)fx({k:'shard',x:x+R(-40,40),y:FLOOR-4,vx:R(-260,260),vy:R(-520,-140),r:R(4,10),rot:R(0,TAU),vr:R(-12,12),col:i%2?'#6d6672':'#b8aea4',life:R(.35,.75)})}

function cityThink(e,dt,C){
  const{dx,ad,d,may,go,face,move}=C;
  switch(e.type){
    case'commuter':
      if(dodgeCheck(e,dt,face))break;
      if(e.ai==='idle'){face();const want=may?70:210;move(ad>want+12?Math.sign(dx)*d.spd:ad<want-45?-Math.sign(dx)*80:Math.sin(e.t*1.3)*35);
        if(may&&ad<(e.countering?260:135)&&P.y>e.y-170){go('wind')}}
      else if(e.ai==='wind'){move(0);face();if(e.at>(e.countering?.34:.5)){go('strike');e.vx=e.face*(e.countering?520:380);e.countering=0;sfx('swish',.6)}}
      else{e.vx*=Math.pow(.04,dt);if(e.at<.24)melee(e,100,80,11);if(e.at>.5){go('idle');e.cd=R(1.1,2.2)}}
      break;
    case'helper':{
      if(e.ai==='heal'){
        face();move(0);const o=e.patient;
        if(!o||o.dead||o.hp>=o.max||e.at>1.7){e.ai='idle';e.at=0;e.patient=null;e.healCd=R(2.6,3.6);break}
        if(e.at>.45){const before=o.hp;o.hp=Math.min(o.max,o.hp+Math.min(o.max*.2,48)*dt);e.gave=(e.gave||0)+o.hp-before;
          if(e.gave>=9){word(o.x+R(-16,16),o.y-o.h-6,'+'+Math.round(e.gave),'#7dffa8',20);e.gave=0;sfx('heal')}}
        break}
      e.healCd=(e.healCd??1.4)-dt;
      if(e.ai==='idle'){
        face();const o=e.healCd<=0?hurtAllies(e):null;
        if(o){e.ai='heal';e.at=0;e.patient=o;e.gave=0;word(e.x,e.y-e.h-18,o.type==='helper'?'NO, AFTER YOU':'PLEASE HOLD','#7dffa8',21);sfx('hold')}
        else{move(ad<250?-Math.sign(dx)*d.spd:ad>430?Math.sign(dx)*d.spd:0);if(may&&ad<500)go('wind')}}
      else if(e.ai==='wind'){move(0);if(e.at>.7){go('strike');face();shoot(e,'nstar',34,-96,300,34,13,8)}}
      else{move(0);if(e.at>.45){go('idle');e.cd=R(2.2,3.4)}}
      break}
    case'dancer':{
      if(e.ai==='idle'){face();const want=may?170:240;move(ad>want?Math.sign(dx)*d.spd:ad<90?-Math.sign(dx)*70:0);
        if(may&&ad<430){const pool=ad<150?['flare','flare','headspin','windmill']:['windmill','headspin','kick','kick'];let a;do{a=pool[Math.floor(Math.random()*pool.length)]}while(a===e.atk);e.atk=a;e.combo=e.combo??0;go('wind');
          word(e.x,e.y-e.h-24,['5, 6, 7, 8!','HIT IT!','WATCH THIS!'][Math.floor(R(0,3))],'#ff7ad9',22);sfx('scratch')}}
      else if(e.ai==='wind'){move(0);face();if(e.at>.55){go('strike');e.hitN=-1;e.th=null;
          if(e.atk==='kick'){e.air=true;e.vy=-540;e.vx=clamp(dx*1.7,-520,520);sfx('bigswish')}else sfx('beatdrop')}}
      else{

        const multi=(period,from,to,reach,top,dmg)=>{if(e.at<from||e.at>to){if(e.th){threatEnd(e.th);e.th=null}return}const n=Math.floor((e.at-from)/period);if(n!==e.hitN){if(e.th)threatEnd(e.th);e.hitN=n;e.th=null;sfx('swish',.8+n*.06)}
          const a=e.th||(e.th={});a.last=G.time;const ax=Math.abs(P.x-e.x),ay=Math.abs((P.y-55)-(e.y-65));threat(a,ax<reach&&ay<top,ax<reach+34&&ay<top+24,dmg,e.x)};
        if(e.atk==='windmill'){e.vx=e.at<1.25?e.face*215:e.vx*Math.pow(.02,dt);multi(.42,.14,1.25,80,52,9);if(Math.random()<dt*26)dust(e.x+R(-50,50),e.y,1);if(e.at>1.4){e.atk='freeze';go('strike')}}
        else if(e.atk==='headspin'){e.vx=e.at<1.5?lerp(e.vx,Math.sign(dx)*165,dt*3):e.vx*Math.pow(.02,dt);multi(.45,.2,1.5,78,88,9);if(Math.random()<dt*20)fx({k:'twinkle',x:e.x+R(-60,60),y:e.y-R(20,150),vx:0,vy:0,r:R(5,10),col:PAL[Math.floor(R(0,5))],life:.3});if(e.at>1.65){e.atk='freeze';go('strike')}}
        else if(e.atk==='flare'){move(0);multi(.5,.1,1.3,114,70,11);if(e.at>1.45){e.atk='freeze';go('strike')}}
        else if(e.atk==='kick'){if(e.air){melee(e,104,84,15)}else{e.vx*=Math.pow(.02,dt);if(!e.landed){e.landed=1;slamFx(e.x,false);e.at=Math.max(e.at,.45)}if(e.at>.85){e.landed=0;e.atk='freeze';go('strike')}}}
        else{move(0);if(e.at<.02)word(e.x,e.y-e.h,'FREEZE.','#fff',28);if(e.at>.85){e.atk=null;go('idle');e.cd=R(.8,1.7)}}
      }
      break}
    case'chrome':{
      if(e.ai==='idle'){face();move(ad>135?Math.sign(dx)*d.spd:0);
        if(may){if(ad<175&&P.y>e.y-190){e.atk=Math.random()<.5?'slam':'swing';go('wind')}else if(ad<520&&(e.leapCd??2)<=0){e.atk='leap';e.leapCd=5;go('wind')}}
        e.leapCd=(e.leapCd??2)-dt}
      else if(e.ai==='wind'){move(0);if(e.at<.55)face();if(e.at>(e.atk==='swing'?.72:.86)){go('strike');e.n=0;e.landT=0;
          if(e.atk==='leap'){e.air=true;e.vy=-690;e.vx=clamp(dx*1.28,-480,480);sfx('bigswish')}else sfx('bigswish')}}
      else if(e.atk==='swing'){move(e.at<.2?e.face*190:0);if(e.at>.06&&e.at<.24)melee(e,170,100,20);if(e.at>.9){go('idle');e.cd=R(1.3,2.4)}}
      else if(e.atk==='slam'){move(0);if(e.at>.1&&!e.n){e.n=1;const ix=e.x+e.face*112;slamFx(ix,true);const a={};threat(a,Math.abs(P.x-ix)<84&&P.y>FLOOR-110,Math.abs(P.x-ix)<130,26,e.x);threatEnd(a);quake(ix+40,1,340,13);quake(ix-40,-1,340,13)}
        if(e.at>1.25){go('idle');e.cd=R(1.5,2.6)}}
      else{
        if(!e.air&&e.at>.2){e.landT=(e.landT||0)+dt;e.vx*=Math.pow(.001,dt);if(!e.n){e.n=1;e.at=.6;const ix=e.x+e.face*90;slamFx(ix,true);const a={};threat(a,Math.abs(P.x-ix)<100&&P.y>FLOOR-110,Math.abs(P.x-ix)<150,26,e.x);threatEnd(a);quake(ix+40,1,380,13);quake(ix-40,-1,380,13)}}
        if(e.n&&e.at>1.5){go('idle');e.cd=R(1.6,2.6)}}
      break}
    case'cartman':{
      if(e.ai==='idle'){face();move(ad>230?Math.sign(dx)*d.spd:ad<95?-Math.sign(dx)*90:0);
        if(may&&P.y>FLOOR-170){if(ad<160){e.atk='sign';go('wind')}else if(ad<560){e.atk=Math.random()<.78?'ram':'sign';if(e.atk==='ram'||ad<200)go('wind')}}}
      else if(e.ai==='wind'){move(e.atk==='ram'?-e.face*48:0);if(e.atk!=='ram'||e.at<.4)face();if(e.atk==='ram'&&Math.random()<dt*24)dust(e.x-e.face*50,e.y,1);
        if(e.at>(e.atk==='ram'?.78:.6)){go('strike');if(e.atk==='ram'){e.vx=e.face*560;sfx('rattle')}else{e.n=0;sfx('bigswish')}}}
      else if(e.atk==='ram'){
        e.vx=e.face*560;if(Math.random()<dt*34)dust(e.x-e.face*55,e.y,1);if(Math.floor(e.at/.22)!==Math.floor((e.at-dt)/.22))sfx('rattle');
        melee(e,90,76,14);const past=(P.x-e.x)*e.face<-230,wall=e.x<=e.w/2+3&&e.face<0||e.x>=G.area.w-e.w/2-3&&e.face>0;
        if(wall){e.ai='idle';e.at=0;e.stun=1.3;e.vx=-e.face*220;e.vy=-300;e.air=true;slamFx(e.x+e.face*50,false);word(e.x,e.y-e.h-20,'CLEAN UP ON AISLE 9','#ffe56b',22)}
        else if(past||e.at>1.4){go('idle');e.vx*=.35;e.cd=R(1.1,2)}}
      else{move(0);if(e.at>.05&&e.at<.2)melee(e,148,125,17);if(e.at>.12&&!e.n){e.n=1;slamFx(e.x+e.face*105,false);word(e.x+e.face*100,e.y-120,'STOP.','#ff5a4d',34)}if(e.at>.85){go('idle');e.cd=R(1.2,2.3)}}
      break}
    default:wonderThink(e,dt,C);
  }
}

function drawHealLinks(){
  for(const e of G.enemies){
    if(e.dead||e.type!=='helper'||e.ai!=='heal'||!e.patient||e.patient.dead||e.stun>0)continue;
    const o=e.patient,x0=e.x+e.face*20,y0=e.y-112,x1=o.x,y1=o.y-o.h*.55,mx=(x0+x1)/2,my=Math.min(y0,y1)-70,on=e.at>.45;
    X.save();X.globalCompositeOperation='lighter';X.lineCap='round';X.setLineDash([12,9]);X.lineDashOffset=-G.time*90;
    X.strokeStyle='#2bff7a55';X.lineWidth=on?11:5;X.beginPath();X.moveTo(x0,y0);X.quadraticCurveTo(mx,my,x1,y1);X.stroke();X.strokeStyle=on?'#eafff0':'#7dffa8';X.lineWidth=2.5;X.stroke();X.setLineDash([]);
    if(on)for(let i=0;i<4;i++){const q=(G.time*.9+i/4)%1,px=bez(x0,mx,x1,q),py=bez(y0,my,y1,q);X.fillStyle='#7dffa8';X.fillRect(px-2,py-8,4,16);X.fillRect(px-8,py-2,16,4)}
    X.restore();
  }
}

function drawEchoes(dt){
  for(const g of G.echoes){const a=clamp(.45-(G.time-g.born)*1.6,0,.45);if(a<=0)continue;X.save();X.translate(g.x,g.e.y);X.scale(g.e.face,1);X.globalAlpha=a;for(const [k,x,y,w,r,m] of cityParts(g.e))part(k,x,y,w,r||0,'#9fb4ff',m||1,1);X.restore()}
}

const DEBRIS={chunk:{w:[58,84],dmg:12},acunits:{w:[70,92],dmg:13},ctlight:{w:[34,40],dmg:11},crtv:{w:[60,78],dmg:11},pctower:{w:[44,52],dmg:11},mailbox:{w:[48,56],dmg:12},carR:{w:[150,170],dmg:17},carK:{w:[140,160],dmg:17},coneway:{w:[110,130],dmg:10},cctv:{w:[30,36],dmg:10},gantry:{w:[170,190],dmg:16},phonebox:{w:[64,72],dmg:14},vending:{w:[70,80],dmg:14},cvending:{w:[64,72],dmg:14}};
function dropJunk(x,k,delay=0){const d=DEBRIS[k]||DEBRIS.chunk;G.hazards.push({k:'junk',s:k,x:clamp(x,50,G.area.w-50),y:-130,vy:0,w:R(d.w[0],d.w[1]),dmg:d.dmg,t:-delay,warn:.95,rot:R(-.4,.4),vr:R(-2.2,2.2)})}
function sendCar(dir){
  const k=['carR','carW','carK','van','police'][Math.floor(R(0,5))];
  G.hazards.push({k:'traffic',s:k,dir,t:0,warn:1.25,x:dir>0?G.cam-160:G.cam+W+160,w:k==='van'?170:188,speed:R(690,780),dmg:15,hit:new Set()});sfx(k==='police'?'siren':'horn');
}
function chaos(dt){
  const C=G.area.chaos;if(!C||G.training||G.cleared||!G.enemies.length||P.state==='dead')return;
  if(C.junk){G.junkT=(G.junkT??2.5)-dt;if(G.junkT<=0){G.junkT=R(C.junk[0],C.junk[1]);const pick=()=>C.drops[Math.floor(R(0,C.drops.length))];
    dropJunk(P.x+R(-70,70)+P.vx*.4,pick());if(Math.random()<.55)dropJunk(P.x+(Math.random()<.5?-1:1)*R(180,360),pick(),R(.15,.5))}}
  if(C.cars){G.carT=(G.carT??4)-dt;if(G.carT<=0){G.carT=R(C.cars[0],C.cars[1]);if(!G.hazards.some(h=>h.k==='traffic'))sendCar(Math.random()<.5?1:-1)}}
  if(G.area.quakes)shake=Math.max(shake,1.6);
  G.rumbleT=(G.rumbleT??3)-dt;if(G.rumbleT<=0){G.rumbleT=R(3.5,8);shake=Math.max(shake,R(4,9));sfx('rumble');G.boomAt=G.time;G.boomX=R(.1,.9)}
}

function wreck(h,x,y,rx,ry,dmg,kx){
  for(const e of G.enemies){if(e.dead||e.spawnT>0||(h.hit||(h.hit=new Set())).has(e))continue;
    if(Math.abs(e.x-x)<rx+e.w*.3&&Math.abs(e.y-e.h/2-y)<ry+e.h/2){h.hit.add(e);const hp=e.hp;
      e.hp-=dmg*1.6;e.flashT=.12;e.squash=1;e.stun=Math.max(e.stun,.8);e.ai='idle';e.patient=null;e.air=true;e.vy=-430;e.vx=kx/e.d.weight;spark(e.x,e.y-e.h/2,true);word(e.x,e.y-e.h-8,''+Math.round(dmg*1.6),'#ffb27a',26);
      bonus(h.k==='traffic'?'ROAD SAFETY':'HEADS UP',250,12,.4);if(e.hp<=0)killEnemy(e)}}
}
function cityHazard(h,dt,th){
  if(h.k==='quake'){
    h.x+=h.dir*h.speed*dt;const dx=Math.abs(P.x-h.x),near=dx<70;
    if(Math.random()<dt*34)fx({k:'shard',x:h.x+R(-16,16),y:FLOOR-4,vx:R(-80,80),vy:R(-330,-120),r:R(4,8),rot:R(0,TAU),vr:R(-10,10),col:'#8a8078',life:.4});
    threat(th,dx<34&&P.y>FLOOR-42,near&&P.y>FLOOR-130,h.dmg,h.x-h.dir*30);if(!near&&dx>80)threatEnd(th);
    if(h.t>h.life||h.x<-60||h.x>G.area.w+60)h.done=1;
  }else if(h.k==='junk'){
    if(h.t<h.warn)return;
    h.vy+=2500*dt;h.y+=h.vy*dt;h.rot+=h.vr*dt;
    const ax=Math.abs(P.x-h.x),ay=Math.abs(P.y-55-h.y),near=ax<h.w*.34+48&&ay<92;
    threat(th,ax<h.w*.34+14&&ay<56,near,h.dmg,h.x);if(!near&&h.y>P.y)threatEnd(th);
    wreck(h,h.x,h.y,h.w*.4,24,h.dmg,(Math.random()<.5?-1:1)*180);
    if(h.y>FLOOR-26){threatEnd(th);h.done=1;slamFx(h.x,h.w>110);for(let i=0;i<6;i++)fx({k:'puff',x:h.x+R(-30,30),y:FLOOR-R(0,24),vx:R(-90,90),vy:R(-90,-20),r:R(9,17),life:R(.4,.8)})}
  }else if(h.k==='traffic'){
    if(h.t<h.warn)return;
    if(!h.going){h.going=1;h.x=h.dir>0?G.cam-150:G.cam+W+150;sfx('vroom')}
    h.x+=h.dir*h.speed*dt;
    const dx=Math.abs(P.x-h.x),near=dx<h.w*.5+36;
    threat(th,dx<h.w*.4&&P.y>FLOOR-58,near&&P.y>FLOOR-170,h.dmg,h.x-h.dir*60);if(!near&&(P.x-h.x)*h.dir<0)threatEnd(th);
    wreck(h,h.x,FLOOR-36,h.w*.42,30,h.dmg,h.dir*640);
    if(Math.random()<dt*28)dust(h.x-h.dir*h.w*.45,FLOOR,1);
    if(h.dir>0?h.x>G.cam+W+240:h.x<G.cam-240){threatEnd(th);h.done=1}
  }
}
function drawJunk(s,x,y,w,rot){
  if(s!=='chunk'){spr(s,x,y,w,rot);return}
  X.save();X.translate(x,y);X.rotate(rot);const r=w/2;X.fillStyle='#7c7480';X.beginPath();[[-1,-.2],[-.55,-.72],[.2,-.6],[.9,-.28],[.72,.5],[.1,.72],[-.7,.55]].forEach(([a,b],i)=>X[i?'lineTo':'moveTo'](a*r,b*r));X.closePath();X.fill();
  X.fillStyle='#a79fa8';X.beginPath();[[-1,-.2],[-.55,-.72],[.2,-.6],[.9,-.28],[.1,-.1]].forEach(([a,b],i)=>X[i?'lineTo':'moveTo'](a*r,b*r));X.fill();
  X.strokeStyle='#3b343f';X.lineWidth=3;X.beginPath();X.moveTo(-r*.2,-r*.6);X.lineTo(r*.05,0);X.lineTo(-r*.15,r*.6);X.stroke();X.strokeStyle='#b45a32';X.beginPath();X.moveTo(r*.7,-r*.3);X.lineTo(r*1.2,-r*.55);X.moveTo(r*.6,r*.35);X.lineTo(r*1.15,r*.5);X.stroke();X.restore();
}
function drawCityHazard(h){
  if(h.k==='quake'){
    const q=Math.sin(h.t*40)*3;X.save();X.globalAlpha=h.t>h.life-.3?Math.max(0,(h.life-h.t)/.3):1;
    for(let i=0;i<3;i++){const x=h.x-h.dir*i*24,ht=(38-i*9)+q;X.fillStyle=i?'#57505c':'#8a8078';X.beginPath();X.moveTo(x-18,FLOOR+2);X.lineTo(x-4+h.dir*9,FLOOR-ht);X.lineTo(x+18,FLOOR+2);X.fill()}
    X.strokeStyle='#ffd29a';X.lineWidth=3;X.beginPath();X.moveTo(h.x+h.dir*14,FLOOR+2);for(let i=1;i<5;i++)X.lineTo(h.x-h.dir*i*17,FLOOR+(i%2?-3:5));X.stroke();X.restore();
  }else if(h.k==='junk'){
    if(h.t<h.warn||h.y<FLOOR-30){const p=clamp(h.t/h.warn,0,1);X.save();X.fillStyle=`rgba(20,6,20,${.18+.3*p})`;X.beginPath();X.ellipse(h.x,FLOOR+2,h.w*.2+h.w*.26*p,6+4*p,0,0,TAU);X.fill();
      X.strokeStyle=Math.floor(h.t*(6+p*14))%2?'#fff':'#ff4d3d';X.lineWidth=3;X.setLineDash([9,6]);X.beginPath();X.ellipse(h.x,FLOOR+2,h.w*.5,12,0,0,TAU);X.stroke();X.restore()}
    if(h.t<h.warn){if(h.t>.35&&Math.random()<.4)fx({k:'puff',x:h.x+R(-20,20),y:R(40,90)-(G.camY||0),vx:0,vy:150,r:R(2,5),life:.4})}
    else drawJunk(h.s,h.x,h.y,h.w,h.rot);
  }else if(h.k==='traffic'){
    if(h.t<h.warn){

      const edge=h.dir>0?G.cam+8:G.cam+W-8,on=Math.floor(h.t*9)%2;
      X.save();const g=X.createLinearGradient(edge,0,edge+h.dir*330,0);g.addColorStop(0,'rgba(255,238,170,.55)');g.addColorStop(1,'rgba(255,238,170,0)');X.fillStyle=g;X.beginPath();X.moveTo(edge,FLOOR-46);X.lineTo(edge+h.dir*330,FLOOR-74);X.lineTo(edge+h.dir*330,FLOOR+4);X.lineTo(edge,FLOOR-24);X.fill();
      X.fillStyle=on?'#ff3d2e':'#ffe56b';const cx=edge+h.dir*40;X.beginPath();X.moveTo(cx,FLOOR-116);X.lineTo(cx+26,FLOOR-72);X.lineTo(cx-26,FLOOR-72);X.fill();X.fillStyle='#1a0626';X.font='34px "VT323",monospace';X.textAlign='center';X.fillText('!',cx,FLOOR-80);
      X.font='20px "VT323",monospace';X.fillStyle='#fff';X.fillText('JUMP',cx,FLOOR-52);X.restore();
    }else{const art=-1;
      for(let i=3;i>=0;i--)spr(h.s,h.x-h.dir*i*34,FLOOR-h.w*IMG[h.s].height/IMG[h.s].width/2+10+Math.sin(h.t*44)*1.5,h.w,0,h.dir*art,1,i?.16/i:1)}
  }
}

const car_=(k,x,y=316,w=220)=>({k,x,y,w,top:.17,still:1});
const CITY_AREAS=[
 {name:'c_i_t_y.exe',sub:'the program is not responding. neither is anyone else.',song:'city',w:1800,long:1,
  city:{far:'#3a1d33',near:'#241022',fires:5},sky:['#2a1230','#b8434a','#ffb06a'],ground:['#55505a','#17141a'],road:1,cracks:1,
  chaos:{junk:[6,9],drops:['chunk','acunits','ctlight']},
  plats:[car_('carW',500),{k:'overpass',x:960,y:246,w:230,top:.2,still:1},car_('carK',1400)],
  waves:[['commuter','spider'],['commuter','helper','commuter'],['cartman','bluebottle','helper']],
  props:[g_('towerGlass',200,210,.2,372,.95),['towerGlass',640,372,150,.24,.9,'g',.22],g_('flats',930,190,.28,376,.95),['radio',1180,376,100,.18,.8,'g',-.12],['fire',330,368,90,.3],['fire',1010,372,120,.34],g_('billboard',540,230,.42,380),['carR',760,392,170,.55,1,'g',-.32],g_('ctlight',150,54,.7),['lamp',390,396,120,.72,1,'g',.2],g_('cbarrier',660,130,.8),g_('hydrant',920,40,.88),g_('police',1210,200,.78),['fire',1230,380,60,.78],g_('mailbox',1420,54,.9),['citysign',860,150,190,.5,1,'post'],g_('phonebox',1600,76,.86),g_('cone2',300,42,.92),['coneway',1100,396,110,.9,1,'g',.35]],
  front:[['cbarrier',180,452,150],['cone2',900,450,60],['hazbar',1720,452,140]]},
 {name:'RUSH HOUR',sub:'every car is on its way. nobody is driving.',song:'city',w:1900,
  city:{far:'#4a2236',near:'#2c1222',fires:6},sky:['#3b1a33','#d0604a','#ffc47a'],ground:['#4d4952','#121015'],road:1,cracks:1,
  chaos:{cars:[5,7.5],junk:[8,12],drops:['chunk','coneway','mailbox']},
  plats:[{k:'gantry',x:480,y:240,w:240,top:.12,still:1},car_('van',900,308,220),{k:'overpass',x:1340,y:244,w:250,top:.2,still:1},car_('police',1680)],
  waves:[['cartman','commuter'],['helper','spider','commuter'],['cartman','bluebottle','commuter','helper']],
  props:[g_('office',150,140,.2,370,.9),g_('cgothic',520,170,.18,372,.85),['flats',880,376,170,.25,.9,'g',-.18],g_('watertank',1160,90,.3,372),['fire',700,366,100,.28],g_('hotel',300,96,.5,300),g_('diner',700,130,.55,384),['fire',1350,374,110,.4],g_('billboard',1100,220,.45,380),g_('tlight',210,44,.8),g_('stopsmall',520,66,.75,372),g_('coneway',830,150,.6,300),g_('arrowsign',1000,60,.7,330),['carK',1250,394,180,.62,1,'g',.5],g_('cmirror',1450,100,.78),g_('walkman',1620,40,.82),g_('boomgate',380,110,.86),g_('oneway2',1750,110,.7,350)],
  front:[['cone2',130,450,64],['cyield',1050,458,70],['cbarrier',1850,452,150]]},
 {name:'THE LOBBY (FLOOR G, FOR GONE)',sub:'please take a number. the numbers are screaming.',song:'office',w:1700,
  indoor:{wall:'#4b4552',trim:'#8d8796',light:'#e8f6ff'},sky:['#2a1230','#a8404c','#ff9e66'],ground:['#d6d1cc','#76707c'],checker:1,
  chaos:{junk:[7,10],drops:['chunk','chunk','cctv','crtv']},
  plats:[{k:'kiosk',x:470,y:308,w:104,top:.1,still:1},{k:'overpass',x:850,y:232,w:210,top:.2,still:1},{k:'cvending',x:1230,y:276,w:92,top:.06,still:1}],
  waves:[['commuter','spider','helper'],['dancer'],['dancer','helper','bluebottle']],
  props:[g_('elevator',240,130,.45,384),g_('elevator',410,130,.45,384),g_('escalator',860,270,.5,388),g_('turnstile',140,160,.8),g_('turnstile',640,160,.8),g_('column2',60,84,.65,396),g_('column2',760,84,.65,396),g_('lion',560,150,.72,390),g_('ctree',1030,130,.7),g_('gumball',1330,58,.85),['vines',950,150,110,.55,1,'hang'],g_('fence',1250,130,.88),g_('bust2',1470,86,.8),g_('column2',1600,84,.65,396),['citysign',480,120,170,.55,1,'hang'],['fire',1420,384,56,.7]],
  front:[['fence',200,456,150],['chunk',1000,462,90],['ctree',1760,420,170]]},
 {name:'FLOOR 404',sub:'this floor could not be found. you found it.',song:'office',w:1700,
  indoor:{wall:'#39374a',trim:'#6f6c86',light:'#cfe0ff',view:'cwindow'},sky:['#12102e','#4a2a6a','#d0607a'],ground:['#8f8b9c','#33303f'],checker:1,
  chaos:{junk:[6,9],drops:['crtv','pctower','chunk','acunits']},
  plats:[{k:'acunits',x:430,y:300,w:140,top:.04,still:1},{k:'crtv',x:780,y:232,w:130,top:.06,still:1},{k:'kiosk',x:1130,y:304,w:108,top:.1,still:1},{k:'pcube',x:1420,y:230,w:104,top:.12}],
  waves:[['commuter','bluebottle','spider'],['chrome','helper'],['chrome','spider','helper','commuter']],
  props:[g_('crtv',560,96,.45,395),g_('crtv',566,70,.45,310),g_('pctower',900,54,.5,395),g_('crtv',900,62,.5,280),g_('crtv',1180,84,.35,395),g_('pctower',140,56,.82),g_('crtv',330,96,.84),g_('acunits',620,110,.76),g_('cctv',860,46,.7,310),g_('walkman',990,38,.8),g_('mhead',1090,46,.86),g_('shirtW',1250,66,.7,330),g_('suitJ',1330,72,.7,326),g_('genny',1480,100,.9),g_('cvending',1620,70,.78),['fire',1000,386,52,.75]],
  front:[['pctower',240,448,66],['crtv',980,456,120],['chunk',1730,460,100]]},
 {name:'THE OVERPASS IS GIVING UP',sub:'mind the gap. mind all of the gaps.',song:'city',w:1900,
  city:{far:'#2b1b3e',near:'#190f26',fires:8},sky:['#140c26','#7a2c52','#ff8a4a'],ground:['#47434e','#0e0c12'],road:1,cracks:2,quakes:1,
  chaos:{junk:[3.6,5.6],cars:[7,11],drops:['chunk','chunk','gantry','carR','phonebox','cvending','ctlight']},
  plats:[{k:'overpass',x:460,y:300,w:260,top:.2,still:1},{k:'overpass',x:880,y:226,w:210,top:.2,still:1},{k:'overpass',x:1320,y:298,w:260,top:.2,still:1},car_('carR',1700)],
  waves:[['cartman','cartman'],['dancer','bluebottle','helper'],['chrome','cartman','helper','spider']],
  props:[['spire',120,376,100,.16,.85,'g',.3],g_('towerGlass',430,190,.18,372,.9),['office',760,378,120,.22,.9,'g',-.35],g_('flats',1060,170,.2,372,.85),['fire',250,362,130,.24],['fire',880,368,150,.3],['overpass',430,397,360,.4,.95,'g',.16],['overpass',1100,397,320,.46,.95,'g',-.24],['carW',640,398,150,.5,1,'g',-.2],['police',980,396,140,.38,1,'g',.26],['carK',330,394,110,.3,.9,'g',-.32],['gantry',1480,396,230,.62,1,'g',.2],['fire',1500,384,80,.65],g_('hazbar',250,120,.84),['lamp',760,398,126,.8,1,'g',-.45],g_('genny',1180,90,.88),['cbarrier',1660,398,150,.82,1,'g',-.2]],
  front:[['hazbar',150,454,140],['chunk',960,462,120],['carK',1880,470,210]]},
 {name:'CITY CENTER · THE LAST BROADCAST',sub:'tonight\'s top story: you',song:'broadcast',w:1500,long:1,
  city:{far:'#26103a',near:'#140822',fires:9,beams:1},sky:['#0a0418','#5a1a58','#ff6a5a'],ground:['#b9b2bd','#2a2432'],checker:1,cracks:1,
  chaos:{junk:[7,10],drops:['chunk','crtv','chunk','coneway']},
  plats:[{k:'billboard',x:360,y:256,w:200,top:.03,still:1},{k:'pcube',x:750,y:214,w:110,top:.12},{k:'billboard',x:1140,y:256,w:200,top:.03,still:1}],
  waves:[['dancer','dancer'],['chrome','helper','bluebottle'],['dancer','chrome','cartman','helper']],
  props:[['planet',480,100,240,.07,.9,'float'],g_('cgothic',120,190,.2,374),g_('radio',620,130,.22,374),['towerGlass',950,376,170,.24,.95,'g',.14],g_('billboard',480,300,.36,382),g_('hotel',260,100,.5,320),g_('diner',820,150,.52,388),['fire',360,368,120,.3],['fire',1020,372,130,.34],g_('angel2',640,150,.6,388),g_('lion',210,170,.74),g_('lion',1080,170,.74),g_('column2',60,76,.82),g_('cherub',420,66,.8),g_('davidH',880,92,.76),g_('column2',1340,76,.82),g_('crtv',560,86,.55,395),g_('crtv',752,66,.45,395),['nstar',950,130,46,.7,1,'spin'],],
  front:[['chunk',120,462,110],['crtv',760,466,100],['cone2',1520,450,62]]}
];
LEVELS.push({areas:CITY_AREAS});

const POSTED=new Set(['hotel','arrowsign','oneway2','coneway','stopsmall','shirtW','suitJ']);
for(const a of CITY_AREAS)for(const p of a.props){
  if(p[0]==='fire')p[2]=394;
  else if(p[6]==='g'){if(POSTED.has(p[0])&&p[2]<=372&&!p[7])p[6]='gpost';else if(p[2]>=355&&p[2]<396)p[2]=395;else if(p[0]==='cctv')p[2]=395}
}

const retype=(a,k,m,base)=>{for(const p of a.props)if(p[0]===k){if(base!==undefined)p[2]=base;p[6]=m}};
for(const k of['oneway','tlight','speed','stop','noentry','railx'])retype(AREAS[1],k,'post');
retype(AREAS[1],'skydoor','g',398);
retype(AREAS[2],'portrait','hang');
for(const k of['wordtv','pinkdoor','column'])retype(AREAS[2],k,'g',398);
for(const k of['gothic','stained','skydoor'])retype(AREAS[3],k,'g',398);

for(const a of POOL_AREAS)for(const p of a.props){
  if(p[0]==='flamingo'&&p[6]==='float'){p[2]-=18;p[6]=undefined}
  if(p[0]==='koi'){p[2]=356;p[4]=.45}
}

function flames(c,x,y,w,t,seed){
  const flick=(i,s)=>Math.sin(t*s+i*2.3+seed)*.5+Math.sin(t*s*1.7+i+seed)*.5;
  for(const [col,k] of[['#ff3d1ecc',1],['#ff9a2ecc',.72],['#ffe27acc',.42]]){c.fillStyle=col;c.beginPath();c.moveTo(x-w*.46*k,y);
    for(let i=0;i<5;i++){const bx=x+(i-2)*w*.2*k,h=w*(.55+.25*flick(i,9))*k*(1-Math.abs(i-2)*.17);c.quadraticCurveTo(bx-w*.08,y-h*.5,bx+flick(i,6)*w*.1,y-h);c.quadraticCurveTo(bx+w*.04,y-h*.4,bx+w*.1*k,y-h*.22)}
    c.lineTo(x+w*.46*k,y);c.fill()}
}
function drawFire(x,y,w,t,seed){
  if(x<-w*2||x>W+w*2)return;

  const puffs=GFX.fast?3:7;X.fillStyle='#1b1020';for(let i=0;i<puffs;i++){const q=(t*.22+i/puffs+seed*.13)%1;X.globalAlpha=.34*(1-q);X.beginPath();X.arc(x+Math.sin(q*6+i)*w*.18+q*w*.5,y-w*.5-q*w*2.1,w*(.16+q*.34),0,TAU);X.fill()}X.globalAlpha=1;
  X.save();X.globalCompositeOperation='lighter';
  X.drawImage(layer('fireglow',c=>{const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'rgba(255,170,70,.75)');g.addColorStop(1,'rgba(255,80,20,0)');c.fillStyle=g;c.fillRect(0,0,128,128)},128,128),x-w,y-w*1.25,w*2,w*1.8);
  if(GFX.fast){

    const n=Math.floor(Math.abs(t*13+seed))%8;
    X.drawImage(layer('flame'+n,c=>{c.globalCompositeOperation='lighter';flames(c,64,126,104,n*.19,n*1.7)},128,128),x-w*.615,y-w*1.211,w*1.23,w*1.23);
  }else flames(X,x,y,w,t,seed);
  X.restore();
}

function skyline(id,col,seed,minH,maxH){
  return layer(id,c=>{let n=seed;const r=()=>(n=(n*9301+49297)%233280)/233280;
    for(let x=0;x<1200;){const w=38+r()*66,h=minH+r()*(maxH-minH),top=300-h;c.fillStyle=col;c.beginPath();c.moveTo(x,300);c.lineTo(x,top+(r()<.5?r()*30:0));
      for(let k=1;k<4;k++)c.lineTo(x+w*k/4,top+(r()<.55?r()*34:0));c.lineTo(x+w,top+r()*18);c.lineTo(x+w,300);c.fill();
      for(let wy=top+36;wy<292;wy+=13)for(let wx=x+6;wx<x+w-8;wx+=11){const q=r();if(q<.17){c.fillStyle=q<.02?'#ff7ad9':q<.13?'#ffd27a':'#9fd8ff';c.globalAlpha=.5;c.fillRect(wx,wy,5,7);c.globalAlpha=1}}
      x+=w+r()*8}},1200,300);
}
function scroll(img,cam,par,y){const x=-((cam*par)%1200+1200)%1200;for(let i=x;i<W;i+=1200)X.drawImage(img,i,y)}
function drawCityBack(A,cam,t){
  const C=A.city,lift=G.camY||0;

  const b=G.time-(G.boomAt??-9);
  if(b>=0&&b<.7){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=(1-b/.7)*.8;const x=W*(G.boomX||.5);X.drawImage(IMG_GLOW(),x-190,60,380,380);X.restore()}
  if(C.beams&&!GFX.fast){X.save();X.globalCompositeOperation='lighter';X.fillStyle='#ffd9f518';for(const [bx,s] of[[.2,.6],[.55,.45],[.85,.7]]){const a=Math.sin(t*s+bx*9)*.55;X.beginPath();X.moveTo(W*bx-12,FLOOR);X.lineTo(W*bx+Math.sin(a)*480-60,-40);X.lineTo(W*bx+Math.sin(a)*480+60,-40);X.lineTo(W*bx+12,FLOOR);X.fill()}X.restore()}
  scroll(skyline('sk1'+A.name,C.far,77,90,230),cam,.06,78+lift);
  for(let i=0;i<C.fires;i++){const x=((i*311+90-cam*.11)%(W+240)+W+240)%(W+240)-120;drawFire(x,352+lift+(i%3)*8,34+(i*13)%34,t,i)}
  scroll(skyline('sk2'+A.name,C.near,i_(A.name),50,160),cam,.14,92+lift);
}
const i_=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%9973,7);
const IMG_GLOW=()=>layer('boomglow',c=>{const g=c.createRadialGradient(128,128,4,128,128,128);g.addColorStop(0,'rgba(255,236,180,.95)');g.addColorStop(.3,'rgba(255,140,70,.55)');g.addColorStop(1,'rgba(255,60,40,0)');c.fillStyle=g;c.fillRect(0,0,256,256)},256,256);

function drawOffice(A,cam,t){
  const O=A.indoor,span=330,off=((cam*.22)%span+span)%span,cy_=G.camY||0,top=96+cy_,hgt=214,floor=FLOOR-12+cy_;
  X.fillStyle=O.wall;
  X.fillRect(0,top+hgt,W,floor-top-hgt+14);

  for(let ry=top,row=0;ry+hgt>-10;ry-=hgt+46,row++){
    X.fillStyle=O.wall;X.fillRect(0,ry-46,W,46);
    for(let i=-1;i<W/span+2;i++){
      const x=i*span-off,n=Math.floor((cam*.22+x+10)/span)+row*5;
      X.fillStyle=O.wall;X.fillRect(x,ry,64,hgt);
      const view=O.view&&IMG[O.view];
      if(view&&view.width&&((n%2)+2)%2===0)X.drawImage(view,x+66,ry,span-70,hgt);
      else drawFire(x+120+(n%3+3)%3*52,ry+hgt-2,40+((n%4)+4)%4*9,t,n);
      blGlass('o'+n,x+74,ry+16,112,hgt-26);
      X.fillStyle=O.trim;X.fillRect(x+60,ry-8,6,hgt+16);X.fillRect(x+span-4,ry-8,6,hgt+16);X.fillRect(x+60,ry-8,span-58,7);X.fillRect(x+60,ry+hgt,span-58,9);X.fillRect(x+194,ry,4,hgt);

      X.strokeStyle='#ffffff66';X.lineWidth=1.5;const cx=x+130+((n*47)%130+130)%130,cy=ry+60+((n*29)%80+80)%80;X.beginPath();for(let k=0;k<7;k++){const a=k*.9+n;X.moveTo(cx,cy);X.lineTo(cx+Math.cos(a)*(26+k*7%23),cy+Math.sin(a)*(26+k*11%19))}X.stroke();
    }
  }

  X.fillStyle=O.trim;X.fillRect(0,floor-15,W,15);X.fillStyle='#00000055';X.fillRect(0,floor-17,W,2);X.fillRect(0,floor-4,W,4);

  for(let i=-1;i<W/span+2;i++){
    const x=i*span-off,n=Math.floor((cam*.22+x+10)/span),sway=Math.sin(t*1.7+n*2)*.09,on=Math.sin(t*23+n*7)+Math.sin(t*3.1+n)>-1.05,drop=52+cy_*.3;
    X.save();X.translate(x+120,0);X.rotate(sway);X.strokeStyle='#17121f';X.lineWidth=2;X.beginPath();X.moveTo(0,0);X.lineTo(0,drop);X.stroke();X.translate(0,drop);
    X.fillStyle=on?O.light:'#4a4656';X.fillRect(-48,0,96,8);if(on){X.globalAlpha=.13;X.fillStyle=O.light;X.beginPath();X.moveTo(-48,8);X.lineTo(48,8);X.lineTo(104,190);X.lineTo(-104,190);X.fill()}X.restore();
  }
}

function drawCracks(A,cam){
  const n=A.cracks*7,span=A.w+200;
  for(let i=0;i<n;i++){const x=((i*263+80)%span)-cam;if(x<-90||x>W+90)continue;const y=FLOOR+2+(i*29)%50;
    X.strokeStyle='#07050a';X.lineWidth=3.5;X.beginPath();X.moveTo(x-44,y+7);X.lineTo(x-18,y-1);X.lineTo(x-6,y+10);X.lineTo(x+15,y+3);X.lineTo(x+48,y+13);X.moveTo(x-6,y+10);X.lineTo(x-14,y+24);X.stroke();
    X.strokeStyle=A.cracks>1&&i%3===0?'#ff8a3a':'#ffffff30';X.lineWidth=1.5;X.stroke()}
}

function drawAsh(t,cam){
  const n=GFX.fast?18:40;
  for(let i=0;i<n;i++){const ember=i%4===0,sp=ember?-26-(i%7)*6:22+(i%5)*9,
    x=((i*191.7-cam*.9+Math.sin(t*1.3+i)*24+t*14)%(W+40)+W+40)%(W+40)-20,y=((i*97.3+t*sp)%H+H)%H;
    X.fillStyle=ember?'#ffb24a':'#cfc6cf';X.globalAlpha=ember?.9:.45;const s=ember?3:2+(i%3);X.fillRect(x,y,s,s*(ember?1:.7))}
  X.globalAlpha=1;
}

Object.assign(ETYPE,{
 peeper:{hp:50,w:100,h:82,spd:130,weight:.8,fly:1,hover:170,proc:1,col:'#c9b4ff'},
 capling:{hp:96,w:82,h:100,spd:78,weight:1.12,proc:1,col:'#ff8a8a'},
 wallarm:{hp:82,w:84,h:104,spd:150,weight:.95,proc:1,col:'#ff5a4d'},
 lacewing:{hp:1350,w:196,h:190,spd:110,weight:1.7,fly:1,hover:150,boss:1,proc:1,title:'THE LACEWING',col:'#fff'}
});

const LOOKERS=['eyeBlue','eyeBrown','eyeStar','eye','eyeLash','bigeye'];
const SMALLEYES=['eyeHazel','eyeSoft','eyeMakeup','eyeBlue','eyeBrown'];
const BALLS=['ballBlue','ballBrown','ballGrey'];

const ARMSKIN={sFire:92,exting:50,alarm:62,sEntry:54,sWet:56,pull:54};

function eyeArt(k,x,y,w,tint,open=1,rot=0,flip=1){sprT(k,x,y,w,rot,tint,flip,Math.max(.12,open))}

const ARM={wx:20,wy:236,bx:34,by:278,from:228,aim:Math.atan2(40-236,86-20)};

function armCurve(x0,y0,ex,ey,x1,y1,k,tint){
  const cx=ex*2-(x0+x1)/2,cy=ey*2-(y0+y1)/2,cx2=lerp((x0+x1)/2,cx,.72),cy2=lerp((y0+y1)/2,cy,.72),N=9;
  for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N;armBone(bez(x0,cx2,x1,a),bez(y0,cy2,y1,a),bez(x0,cx2,x1,b),bez(y0,cy2,y1,b),k*lerp(1.3,.96,(a+b)/2),tint)}
  return Math.atan2(y1-cy2,x1-cx2);
}

function forearm(){
  const i=IMG.armReach;if(!i||!i.width)return null;
  if(!IMG.armBit){const u=i.width/116,c=document.createElement('canvas');c.width=60;c.height=44;const g=c.getContext('2d'),a=Math.atan2(ARM.by-ARM.wy,ARM.bx-ARM.wx);
    g.translate(0,22);g.rotate(-a);g.translate(-ARM.wx,-ARM.wy);g.drawImage(i,0,0,116,280);

    const t=document.createElement('canvas');t.width=60;t.height=44;const q=t.getContext('2d');q.drawImage(c,15,0,24,44,0,0,60,44);

    q.globalCompositeOperation='source-atop';const sh=q.createLinearGradient(0,5,0,39);sh.addColorStop(0,'rgba(60,38,40,.5)');sh.addColorStop(.3,'rgba(100,76,70,.14)');sh.addColorStop(.62,'rgba(100,76,70,.2)');sh.addColorStop(1,'rgba(50,30,36,.55)');q.fillStyle=sh;q.fillRect(0,0,60,44);IMG.armBit=t}
  return IMG.armBit;
}
function armBone(x0,y0,x1,y1,k,tint){
  if(!forearm())return;const img=tint?tinted('armBit',tint):IMG.armBit,len=Math.hypot(x0-x1,y0-y1),th=44*k*1.04,over=th*.14;
  X.save();X.translate(x1,y1);X.rotate(Math.atan2(y0-y1,x0-x1));X.drawImage(img,-over,-th/2,len+over*2,th);X.restore();
}
function armHand(x,y,ang,k,tint,flip=1){
  const i=IMG.armReach;if(!i||!i.width)return;const u=i.width/116,img=tint?tinted('armReach',tint):i;
  X.save();X.translate(x,y);X.rotate(ang);X.scale(k,k*flip);X.rotate(-ARM.aim);X.translate(-ARM.wx,-ARM.wy);
  X.drawImage(img,0,0,i.width,(ARM.from+10)*u,0,0,116,ARM.from+10);X.restore();
}

function wing(k,x,y,w,side,flap,rot,tint){
  const i=IMG[k];if(!i||!i.width)return;const feather=k==='wingF',frac=feather||k.startsWith('wing')?1:.47,sw=i.width*frac,h=w*i.height/sw;
  X.save();X.translate(x,y);X.rotate(rot*side);X.scale((feather?side:-side)*flap,1);
  X.drawImage(tint?tinted(k,tint):i,0,0,sw,i.height,feather?0:-w,-h*(WROOT[k]??.52),w,h);X.restore();
}
const sprT=(k,x,y,w,rot,tint,sx=1,sy=1)=>{if(!tint){spr(k,x,y,w,rot,sx,sy);return}const i=IMG[k];if(!i||!i.width)return;X.save();X.translate(x,y);X.rotate(rot);X.scale(sx,sy);X.drawImage(tinted(k,tint),-w/2,-w*i.height/i.width/2,w,w*i.height/i.width);X.restore()};
const lookAt=(e,ox,oy)=>[(P.x-(e.x+ox*e.face))*e.face/150,(P.y-60-(e.y+oy))/150];

const PWINGS=['bfIri','bfAzure','bfMon','wingAngel','bfBlue','mothBW','wingIri','pbutterfly','bfCobalt','wingBlue','butterfly','mothCream','wingF'];

const WROOT={wingF:.4,wingAngel:.13,wingIri:.86,wingBlue:.22};
function drawPeeper(e,tint){
  const t=e.t,hurt=e.stun>0,wind=e.ai==='wind',hit=e.ai==='strike';
  const flap=.32+.68*Math.abs(Math.cos(t*(hit?19:wind?25:9))),k=PWINGS[e.skin%PWINGS.length];
  const j=wind?R(-2.5,2.5):0,y=-44+Math.sin(t*3.2)*4;
  const one=!!WROOT[k],ww=one?86:62,wx=one?24:14;wing(k,j-wx,y-2,ww,-1,flap,hurt?.5:.08,tint);wing(k,j+wx,y-2,ww,1,flap*.82,hurt?-.4:.08,tint);
  const [lx,ly]=lookAt(e,0,y),eye=LOOKERS[(e.skin*5+1)%LOOKERS.length];
  eyeArt(eye,j+2+clamp(lx,-1,1)*4,y+clamp(ly,-1,1)*4,wind?74+Math.sin(t*30)*4:68,tint,1,hurt?Math.sin(t*21)*.5:clamp(ly,-1,1)*.18);
}

const DYES=[null,[268,.8,1.05],[40,.35,1.75],[188,.85,1.05],[338,.9,1.2]];
function shroomKey(base,c){
  if(!c)return base;const id=base+'_'+c;if(IMG[id])return id;
  const i=IMG[base];if(!i||!i.width)return base;
  const cv_=document.createElement('canvas');cv_.width=i.width;cv_.height=i.height;const g=cv_.getContext('2d');g.drawImage(i,0,0);
  const d=g.getImageData(0,0,cv_.width,cv_.height),p=d.data,[hue,sat,lum]=DYES[c];
  for(let n=0;n<p.length;n+=4){const r=p[n],gr=p[n+1],b=p[n+2];if(!(r>gr*1.32&&r>b*1.25&&r>45))continue;
    const mx=r,mn=Math.min(gr,b),l=Math.min(.9,(mx+mn)/510*lum),s=Math.min(1,(mx-mn)/(255-Math.abs(mx+mn-255)||1)*sat),a=s*Math.min(l,1-l),
      f=q=>{const m=(q+hue/30)%12;return 255*(l-a*Math.max(-1,Math.min(m-3,9-m,1)))};
    p[n]=f(0);p[n+1]=f(8);p[n+2]=f(4)}
  g.putImageData(d,0,0);IMG[id]=cv_;return id;
}
const CAPDYE=[0,1,4];
function drawCapling(e,tint){
  const t=e.t,hurt=e.stun>0,wind=e.ai==='wind',hit=e.ai==='strike',walk=Math.abs(e.vx)>14&&!hurt&&!e.air,w=t*9;
  const squash=wind?1-Math.min(.22,e.at*.5):hit&&e.air?1.1:1+Math.sin(t*3)*.025,tip=hurt?-.4:wind?(e.atk==='butt'?-.2:0):hit&&e.atk==='butt'?.42:walk?Math.sin(w)*.14:Math.sin(t*1.6)*.05;
  const k=shroomKey('shroom',CAPDYE[e.skin%3]),i=IMG[k];if(!i||!i.width)return;
  X.save();X.translate(0,walk?-Math.abs(Math.sin(w))*7:0);X.rotate(tip*.5+(wind&&e.atk==='spore'?Math.sin(t*34)*.07:0));X.scale(2-squash,squash);
  const bw=96,bh=bw*i.height/i.width;
  sprT(k,0,-bh/2+3,bw,0,tint);
  const [lx,ly]=lookAt(e,0,-70),blink=((t+e.skin*1.7)%3.6)<.13?.12:1,set=n=>SMALLEYES[(e.skin+n)%SMALLEYES.length];
  eyeArt(set(0),17+lx*3,-bh*.74+ly*2,34,tint,blink,.12);
  eyeArt(set(1),-17+lx*2,-bh*.8,25,tint,((t*1.3+1)%4)<.13?.12:1,-.2,-1);

  eyeArt(set(2),4+lx*2,-bh*.3,26,tint,((t+2.2)%5)<.15?.12:1);
  X.restore();
}

function armPose(e){
  const t=e.t,a=e.at,hurt=e.stun>0,s=Math.sin;
  if(e.mounted){const k=e.ai==='wind'?ease(Math.min(1,a/.6)):0,j=k?R(-4,4)*k:0;
    return {sx:j,sy:-62+j*.5,hx:lerp(27,56,k),hy:lerp(-40,-66,k),ex:lerp(18,4,k),ey:lerp(-12,-4,k),rot:j*.03,curl:lerp(1.5,.1,k)+s(t*7)*.12,mount:1}}
  if(hurt)return {sx:-34,sy:-86+s(t*17)*6,hx:30,hy:-52+s(t*21)*8,ex:-6,ey:-20,rot:s(t*15)*.5,curl:.2};
  if(e.air&&e.atk==='spring')return {sx:-52,sy:-58,hx:56,hy:-60,ex:0,ey:-62+s(t*20)*6,rot:-.5,curl:.15};
  if(e.ai==='wind'){const k=ease(Math.min(1,a/.45)),j=R(-2.5,2.5);return {sx:lerp(-34,-52,k)+j,sy:lerp(-78,-124,k),hx:32,hy:-16,ex:lerp(-6,6,k),ey:lerp(-128,-58,k),rot:-.7*k,curl:.35}}
  if(e.ai==='strike'&&e.atk==='slam'){const k=ease(clamp(a/.14,0,1)),r=clamp((a-.48)/.25,0,1);return {sx:lerp(lerp(-52,76,k),-34,r),sy:lerp(lerp(-124,-34,k),-78,r),hx:lerp(32,6,k*(1-r)),hy:-16,ex:lerp(6,26,k*(1-r)),ey:lerp(-130,-128,k),rot:lerp(lerp(-.7,1.1,k),0,r),curl:.35}}
  if(e.ai==='strike')return {sx:30,sy:-82+s(t*50)*3,hx:-30,hy:-16,ex:-34,ey:-104,rot:.25+s(t*45)*.07,curl:.4};
  const walk=Math.abs(e.vx)>20,w=t*12,hop=walk?Math.abs(s(w)):0;
  return {sx:-34+(walk?s(w)*7:0),sy:-76+s(t*3)*4-hop*8,hx:30+(walk?Math.cos(w)*17:0),hy:-16-(walk?Math.max(0,s(w))*18:0),ex:-2,ey:-132-hop*6,rot:s(t*2)*.09,curl:walk?.3+hop*.5:.3+s(t*5)*.14};
}
function drawWallArm(e,tint){
  const p=armPose(e),k=e.skin,w=ARMSKIN[k]||60,arm=LIMBSKINS[(e.armN||0)%LIMBSKINS.length];
  const dx=p.hx-p.sx,dy=p.hy-p.sy,len=clamp(Math.hypot(dx,dy)*1.25+(e.ai==='wind'?20:0),p.mount?118:104,182),sway=Math.sin(e.t*2.7+(e.armN||0))*.07*(e.ai==='idle'?1:0);
  const a=Math.atan2(dy,dx)+sway,hx=p.sx+Math.cos(a)*len,hy=p.sy+Math.sin(a)*len;
  if(p.mount){sprT(k,p.sx,p.sy,w,p.rot,tint,e.face);limb(arm,p.sx+4,p.sy+6,hx,hy,len,tint,e.ai==='wind'?1.12:1);return}

  limb(arm,p.sx+8,p.sy+4,hx,Math.min(hy,-6),len,tint);
  sprT(k,p.sx,p.sy,w,p.rot,tint,e.face);
}

const LIMBS={
  armMoss:[.07,.07,.9,.9],armCloud:[.07,.2,.93,.86],armTwig:[.1,.96,.62,.04],armVine:[.14,.04,.36,.96],
  armSkel:[.1,.05,.44,.95],armSapphire:[.2,.04,.4,.96],tailCheck:[.07,.93,.95,.03]
};
const LIMBSKINS=['armMoss','armCloud','armTwig','armVine','armSkel','armSapphire'];
function limb(k,sx,sy,hx,hy,len,tint,thick=1,flip=1){
  const i=IMG[k];if(!i||!i.width)return 0;const [ax,ay,bx,by]=LIMBS[k],w=i.width,h=i.height;
  const vx=(bx-ax)*w,vy=(by-ay)*h,src=Math.hypot(vx,vy),a0=Math.atan2(vy,vx),a=Math.atan2(hy-sy,hx-sx),along=len/src,across=clamp(along,.3,.62)*thick;
  X.save();X.translate(sx,sy);X.rotate(a);X.scale(along,across*flip);X.rotate(-a0);X.drawImage(tint?tinted(k,tint):i,-ax*w,-ay*h);X.restore();return a;
}

function lacePose(e){
  const t=e.t,hurt=e.stun>0,dive=e.atk==='sting'&&e.ai==='strike',aim=e.atk==='sting'&&e.ai==='wind';
  const stuck=dive&&e.phase==='stuck';
  return {y:-108+(dive?0:Math.sin(t*2.4)*7),tilt:hurt?-.28+Math.sin(t*13)*.05:stuck?.5:dive?.62:aim?.22:Math.sin(t*1.3)*.05,curl:dive?1:aim?Math.min(1,e.at/.5):0,flap:hurt?.45+.2*Math.abs(Math.cos(t*7)):stuck?.55+.45*Math.abs(Math.cos(t*5)):.25+.75*Math.abs(Math.cos(t*(aim?31:17)))};
}
const stingerTip=e=>({x:e.x+e.face*58,y:e.y-8});

function skyWings(x,y,w,flap,rot,tint){
  const i=IMG.bfSky;if(!i||!i.width)return;const h=w*i.height/i.width;
  X.save();X.translate(x,y);X.rotate(rot);X.scale(flap,1);X.drawImage(tint?tinted('bfSky',tint):i,-w*.6,-h*.66,w,h);X.restore();
}
function drawLacewing(e,tint){
  const t=e.t,p=lacePose(e),s=Math.sin,rage=e.hp<e.max*.5,hurt=e.stun>0,dive=e.atk==='sting'&&e.ai==='strike';
  X.save();X.translate(0,p.y);X.rotate(p.tilt);
  skyWings(-6,-20,292,.35+.65*p.flap,-.1,tint);
  wing('wingIri',-18,6,112,-1,p.flap*.9,-.62,tint);

  const leg=(k,x,y,dx,ph,len,th)=>limb(k,x,y,x+dx+s(t*3+ph)*10,y+80+s(t*4.2+ph)*6-(dive?34:0),len,tint,th,dx<0?-1:1);
  for(let i=0;i<3;i++)leg('armSapphire',-14+i*20,8,-44+i*38,i*2,82,.9);

  const seg=[];let x=-26,y=8,a=Math.PI*(.86-p.curl*.2);
  for(let i=0;i<6;i++){const r=[27,31,29,24,18,12][i];a-=.1+p.curl*.27+s(t*2.2+i*.6)*.025;x+=Math.cos(a)*r*.82;y+=Math.sin(a)*r*.82;seg.push([x,y,r,a])}

  const tail=seg[5],ta=tail[3]-p.curl*.35;limb('tailCheck',tail[0],tail[1],tail[0]+Math.cos(ta)*70,tail[1]+Math.sin(ta)*70,70+p.curl*14,tint,1.15);
  for(let i=5;i>=0;i--){const [sx,sy,r,sa]=seg[i];sprT(i%2?'skyball':'iball',sx,sy,r*1.9,sa*.5+i,tint);
    if(!tint){X.fillStyle=i%2?'#5a3aa855':'#c88ae833';X.beginPath();X.arc(sx,sy,r*.9,0,TAU);X.fill();X.strokeStyle='#2c1c4e';X.lineWidth=2.5;X.stroke()}}

  [[1,44],[2,38],[3,29]].forEach(([i,r],n)=>eyeArt(['eyeBlue','eyeBrown','eyeLash'][n],seg[i][0],seg[i][1]+3,r,tint,((t+n*1.4)%3.2)<.14?.12:1,(n-1)*.2));
  sprT('iball',0,0,74,t*.12,tint);if(!tint){X.fillStyle='#3a2468aa';X.beginPath();X.arc(0,0,35,0,TAU);X.fill();X.strokeStyle='#2c1c4e';X.lineWidth=2.5;X.stroke()}
  for(let i=0;i<3;i++)leg('armSkel',-4+i*18,18,-30+i*40,i*2+1,92,1);

  X.save();X.translate(52,-16);X.rotate((hurt?-.35:s(t*2.1)*.06)+(e.ai==='wind'?-.14:0));
  sprT('bluebottle',0,0,124,0,tint,-1,1);
  if(rage&&!tint){X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(36,8,0,36,8,24);g.addColorStop(0,'#ff2d6acc');g.addColorStop(1,'#ff2d6a00');X.fillStyle=g;X.fillRect(12,-16,48,48);X.restore()}
  X.restore();
  wing('wingIri',4,-34,104,1,p.flap*.7,-.35,tint);
  X.restore();
}
function wonderDraw(e,tint){
  if(e.type==='peeper')drawPeeper(e,tint);else if(e.type==='capling')drawCapling(e,tint);else if(e.type==='wallarm')drawWallArm(e,tint);else drawLacewing(e,tint);
}

function wonderParts(e){
  switch(e.type){
    case'peeper':{const k=PWINGS[e.skin%PWINGS.length];return[[k,-34,-46,k==='wingF'?56:66,0],[LOOKERS[(e.skin*5+1)%LOOKERS.length],0,-42,58,0],['eyeOrb',24,-56,22,0]]}
    case'capling':return[[shroomKey('shroom',CAPDYE[e.skin%3]),0,-66,84,0],['eyeHazel',14,-50,28,0],['eyeSoft',-12,-34,26,0],['eyeOrb',2,-62,18,0]];
    case'wallarm':return[[LIMBSKINS[(e.armN||0)%LIMBSKINS.length],34,-50,52,.6],[e.skin,0,-64,ARMSKIN[e.skin]||60,0],['wstar',20,-30,22,0]];
    case'lacewing':return[['bfSky',-80,-150,200,-.4],['wingIri',70,-150,130,.9],['bluebottle',60,-120,110,0],['tailCheck',-90,-60,54,1.8],['armSkel',20,-60,40,.7],['armSapphire',-30,-50,24,-.9],['eyeBlue',-50,-90,44,0],['eyeBrown',-84,-60,38,0],['eyeOrb',-20,-96,30,0]];
  }
  return bugParts(e);
}
function wonderSetup(e){
  e.skin=Math.floor(R(0,30));
  if(e.type!=='wallarm')return e;
  const keys=Object.keys(ARMSKIN);e.skin=keys[Math.floor(R(0,keys.length))];e.armN=Math.floor(R(0,6));e.hops=0;
  const m=freeMount(e.x);
  if(m!==null){e.mounted=true;e.mx=m;e.x=m;e.y=MOUNT_Y;e.vx=e.vy=0}
  return e;
}
const MOUNT_Y=300;

function freeMount(x,skip){
  let best=null;for(const m of G.area.mounts||[]){if(m===skip||Math.abs(m-P.x)<150||G.enemies.some(o=>!o.dead&&o.mounted&&o.mx===m))continue;if(best===null||Math.abs(m-x)<Math.abs(best-x))best=m}
  return best;
}

function tossEye(x,y,tx,time,delay=0){G.hazards.push({k:'eyeball',x,y,vx:(tx-x)/time,vy:(FLOOR-22-y)/time-750*time,t:-delay,r:20,bounces:3,rot:0,dmg:10,look:Math.floor(R(0,BALLS.length))})}
function sporeCloud(x,y,vx,col,dmg){G.hazards.push({k:'spore',x,y,vx,t:0,life:1.7,r:20,col,dmg})}
function wonderHazard(h,dt,th){
  if(h.k==='eyeball'){
    h.vy+=1500*dt;h.x+=h.vx*dt;h.y+=h.vy*dt;h.rot+=h.vx*dt*.04;
    const ax=Math.abs(P.x-h.x),ay=Math.abs(P.y-55-h.y),near=ax<66&&ay<92;
    threat(th,ax<24+h.r*.7&&ay<46+h.r*.7,near,h.dmg,h.x-h.vx*.2);if(!near){threatEnd(th);if(th.spent&&ax>90)h.th={}}
    if(h.y>FLOOR-h.r&&h.vy>0){h.y=FLOOR-h.r;h.bounces--;h.vy=-Math.max(330,h.vy*.68);h.vx=clamp(h.vx*.72+Math.sign(P.x-h.x)*80,-300,300);sfx('thud',.7);dust(h.x,FLOOR,3)}
    if(h.bounces<=0||h.x<-40||h.x>G.area.w+40){h.done=1;threatEnd(th);spark(h.x,h.y,false);sfx('drip')}
  }else{
    h.x+=h.vx*dt;h.vx*=Math.pow(.45,dt);h.r=20+46*ease(Math.min(1,h.t/.55));
    const live=h.t>.18&&h.t<h.life-.35,d=Math.hypot(P.x-h.x,(P.y-55-h.y)*1.1);
    if(live){const near=d<h.r+50;threat(th,d<h.r*.72+12,near,h.dmg,h.x-Math.sign(h.vx||1)*20);if(!near)threatEnd(th)}else if(h.t>=h.life-.35)threatEnd(th);
    if(h.t>h.life)h.done=1;
  }
}
function drawWonderHazard(h){
  if(h.k==='eyeball'){
    X.save();X.globalAlpha=.25;X.fillStyle='#16061f';X.beginPath();X.ellipse(h.x,FLOOR+3,h.r*.9,5,0,0,TAU);X.fill();X.restore();
    X.save();X.globalCompositeOperation='lighter';X.fillStyle='#ff3f7f55';X.beginPath();X.arc(h.x,h.y,h.r+7,0,TAU);X.fill();X.restore();
    const sq=h.y>FLOOR-h.r-14?.82:1;X.save();X.translate(h.x,h.y);X.scale(2-sq,sq);X.rotate(h.rot);spr(BALLS[h.look%BALLS.length],0,0,h.r*2.2);X.restore();
  }else{
    const fade=clamp((h.life-h.t)/.5,0,1);X.save();
    for(let i=0;i<9;i++){const a=i*TAU/9+h.t*(i%2?1.3:-.9),d=h.r*.52;X.globalAlpha=.34*fade;X.fillStyle=h.col;X.beginPath();X.arc(h.x+Math.cos(a)*d,h.y+Math.sin(a)*d*.75,h.r*.48,0,TAU);X.fill()}
    X.globalAlpha=.9*fade;X.fillStyle='#fff';for(let i=0;i<12;i++){const a=i*2.4+h.t*2,d=((i*.31+h.t*.6)%1)*h.r;X.fillRect(h.x+Math.cos(a)*d-2,h.y+Math.sin(a)*d*.8-2,4,4)}
    X.globalAlpha=fade*(Math.floor(h.t*10)%2?.9:.35);X.strokeStyle='#ff4d8d';X.lineWidth=2;X.setLineDash([7,8]);X.beginPath();X.arc(h.x,h.y,h.r*.8,0,TAU);X.stroke();X.restore();
  }
}

function wonderThink(e,dt,C){
  const{dx,ad,d,may,go,face,move,hover}=C;
  if(d.bug){bugThink(e,dt,C);return}
  switch(e.type){
    case'peeper':
      if(e.ai==='idle'){face();hover(d.hover+Math.sin(e.t*.9+e.skin)*28);move(ad<170?-Math.sign(dx)*d.spd:ad>300?Math.sign(dx)*d.spd:Math.sin(e.t*1.7+e.skin)*95);if(may&&ad<420){go('wind');e.atk=ad>250&&Math.random()<.35?'gaze':'swoop'}}
      else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);face();if(e.at>.62){go('strike');
          if(e.atk==='gaze'){for(const o of[-.13,.13]){const a=Math.atan2(P.y-62-(e.y-44),dx)+o;G.shots.push({k:'wstar',x:e.x+e.face*24,y:e.y-44,vx:Math.cos(a)*330,vy:Math.sin(a)*330,g:0,w:30,r:10,dmg:7,life:3,spin:9,rot:0})}sfx('shoot')}
          else{const a=Math.atan2(P.y-62-(e.y-44),dx);e.vx=Math.cos(a)*500;e.vy=Math.sin(a)*500;sfx('swish',1.2)}}}
      else if(e.atk==='swoop'){melee(e,56,62,9);if(e.at>.34){e.vy=lerp(e.vy,-260,1-Math.pow(.01,dt));e.vx*=Math.pow(.3,dt)}if(e.at>.75){go('idle');e.cd=R(1.5,2.8)}}
      else{move(0);hover(d.hover);if(e.at>.45){go('idle');e.cd=R(1.9,3)}}
      break;
    case'capling':
      if(e.ai==='idle'){face();move(ad>95?Math.sign(dx)*d.spd:0);
        if(may&&!e.air&&P.y>FLOOR-170){if(ad<170){e.atk=Math.random()<.65?'butt':'spore';go('wind')}else if(ad<360&&Math.random()<dt*1.6){e.atk='spore';go('wind')}}}
      else if(e.ai==='wind'){move(0);if(e.at<.35)face();if(e.at>(e.atk==='butt'?.55:.75)){go('strike');
          if(e.atk==='butt'){e.air=true;e.vy=-340;e.vx=clamp(dx*2,-430,430);sfx('swish',.7)}
          else{sporeCloud(e.x+e.face*52,FLOOR-70,e.face*clamp(ad*1.3,120,330),['#ff6a62','#b99cff','#ff9ec4'][e.skin%3],8);sfx('sand')}}}
      else if(e.atk==='butt'){if(e.air)melee(e,76,86,12);else e.vx*=Math.pow(.01,dt);if(e.at>.85&&!e.air){go('idle');e.cd=R(1.3,2.4)}}
      else{move(0);if(e.at>.6){go('idle');e.cd=R(2,3.3)}}
      break;
    case'wallarm':
      if(e.mounted){
        e.vx=e.vy=0;e.x=e.mx;e.y=MOUNT_Y;e.face=dx>0?1:-1;
        if(e.ai==='idle'){if(may&&ad<430){e.atk='spring';go('wind')}}
        else if(e.ai==='wind'){if(e.at>.68){go('strike');e.mounted=false;e.air=true;e.vy=-250;e.vx=clamp(dx*1.55,-540,540);sfx('bigswish');sfx('rattle');word(e.x,e.y-e.h-14,['IN CASE OF EMERGENCY','BREAK GLASS','THIS WAY OUT','MIND YOUR HEAD'][Math.floor(R(0,4))],'#ff6a5a',21);for(let i=0;i<7;i++)fx({k:'shard',x:e.x+R(-30,30),y:e.y-R(20,100),vx:R(-190,190),vy:R(-260,-40),r:R(4,8),rot:R(0,TAU),vr:R(-10,10),col:'#f6f3ee',life:.55})}}
        break}
      if(e.ai==='idle'){face();move(ad>112?Math.sign(dx)*d.spd:ad<70?-Math.sign(dx)*60:0);
        if(e.hops>=2&&!e.air){const m=freeMount(e.x,e.mx);if(m!==null&&Math.abs(m-e.x)<520){e.atk='home';e.home=m;go('wind')}else e.hops=0}
        else if(may&&!e.air&&P.y>FLOOR-170){const own=e.skin==='exting'?'foam':e.skin==='alarm'||e.skin==='pull'?'ring':'slam';
          if(ad<150){e.atk=own!=='slam'&&Math.random()<.55?own:'slam';go('wind')}else if(own==='foam'&&ad<330){e.atk='foam';go('wind')}}}
      else if(e.ai==='wind'){move(0);if(e.at<.3&&e.atk!=='home')face();if(e.at>(e.atk==='home'?.4:.6)){go('strike');e.n=0;
          if(e.atk==='home'){e.air=true;e.vy=-560;e.vx=(e.home-e.x)/.55;e.face=Math.sign(e.vx)||1;sfx('jump',.6)}
          else if(e.atk==='foam'){sporeCloud(e.x+e.face*60,FLOOR-66,e.face*300,'#e9fbff',9);sfx('sand')}
          else if(e.atk==='ring'){fx({k:'ring',x:e.x,y:e.y-66,r:150,col:'#ff6a5a',life:.4});fx({k:'ring',x:e.x,y:e.y-66,r:110,col:'#fff',life:.35});sfx('siren');const far=Math.hypot(P.x-e.x,(P.y-55)-(e.y-60)),a={};threat(a,far<128,far<165,10,e.x);threatEnd(a)}
          else sfx('bigswish')}}
      else if(e.atk==='home'){
        if(e.at>.34){e.mounted=true;e.mx=e.home;e.x=e.home;e.y=MOUNT_Y;e.air=false;e.vx=e.vy=0;e.hops=0;go('idle');e.cd=R(1.2,2.2);dust(e.x,e.y,5);sfx('clank')}}
      else if(e.atk==='spring'){melee(e,86,92,11);if(!e.air&&e.at>.15){e.vx*=.3;dust(e.x,FLOOR,8);sfx('thud');go('idle');e.cd=R(.9,1.7)}}
      else{move(0);if(e.atk==='slam'){if(e.at>.05&&e.at<.2)melee(e,132,118,13);if(e.at>.13&&!e.n){e.n=1;shake=Math.max(shake,8);dust(e.x+e.face*80,FLOOR,9);sfx('slam')}}
        if(e.at>.82){go('idle');e.hops++;e.cd=R(1.1,2.1)}}
      break;
    case'lacewing':laceThink(e,dt,C);break;
  }
}
function laceThink(e,dt,C){
  const{dx,ad,d,go,face,move,hover}=C,rage=e.hp<e.max*.5;
  e.stingCd=(e.stingCd??4)-dt;
  if(rage&&!e.raged){e.raged=true;word(e.x,e.y-e.h-24,'IT WANTS YOURS TOO','#ff4d8d',34);glitch=.9;flash=.3;flashCol='#e9d6ff';sfx('error');sfx('rumble');for(const s of[-1,1])G.enemies.push(wonderSetup(makeEnemy('peeper',clamp(e.x+s*240,90,G.area.w-90),{cd:2})))}
  if(e.ai==='idle'){
    face();hover(d.hover+Math.sin(e.t*.8)*18);move(ad>270?Math.sign(dx)*d.spd:ad<170?-Math.sign(dx)*70:Math.sin(e.t*1.1)*55);
    if(e.cd<=0&&P.state!=='dead'){
      let a;if(e.stingCd<=0&&ad<640){a='sting';e.stingCd=rage?R(5,7):R(7.5,10)}else{const opts=rage?['toss','glare','rain','toss','glare']:['toss','toss','glare'];do{a=opts[Math.floor(Math.random()*opts.length)]}while(a===e.atk&&opts.some(o=>o!==a))}
      e.atk=a;e.phase='';go('wind');if(a==='sting'){sfx('rev');word(e.x,e.y-e.h-30,'BZZZZZZ','#c8ff6a',30)}}
  }else if(e.ai==='wind'){
    if(e.atk==='sting'){

      face();hover(270);move(clamp((P.x-e.face*210-e.x)*2.4,-300,300));if(e.at<.7||!e.aim)e.aim={x:clamp(P.x,60,G.area.w-60),y:Math.min(P.y-20,FLOOR-8)};
      if(e.at>(rage?.9:1.05)){go('strike');e.phase='dive';const s=stingerTip(e),a=Math.atan2(e.aim.y-s.y,e.aim.x-s.x),sp=rage?920:800;e.vx=Math.cos(a)*sp;e.vy=Math.max(240,Math.sin(a)*sp);sfx('bigswish')}
    }else{move(0);e.vy*=Math.pow(.02,dt);face();if(e.at>(rage?.52:.72)){go('strike');e.n=0}}
  }else if(e.atk==='sting'){
    if(e.phase==='dive'){
      const s=stingerTip(e),a=e.th||(e.th={});a.last=G.time;const ax=Math.abs(P.x-s.x),ay=Math.abs(P.y-55-(s.y-34));threat(a,ax<58&&ay<72,ax<100&&ay<110,17,e.x);
      if(e.y>=FLOOR-2||e.at>.9){e.phase='stuck';e.at=0;e.y=FLOOR;e.vx=0;e.vy=0;threatEnd(e.th);shake=Math.max(shake,15);sfx('slam');dust(s.x,FLOOR,14);fx({k:'ring',x:s.x,y:FLOOR,r:140,flat:1,col:'#c8ff6a',life:.4});word(e.x,e.y-e.h-26,'IT\'S STUCK!','#ffe56b',30)}
    }else{e.vx=0;e.vy=0;if(e.at>(rage?1.35:1.8)){go('idle');e.vy=-220;e.cd=rage?.6:1.1}}
  }else{
    move(0);hover(d.hover);
    if(e.atk==='toss'){const n=rage?5:3;if(e.n<n&&e.at>e.n*.3){tossEye(e.x+e.face*70,e.y-130,clamp(P.x+(e.n-1)*R(40,110)*(e.n%2?1:-1),60,G.area.w-60),R(.66,.86));e.n++;sfx('shoot')}if(e.at>n*.3+.7){go('idle');e.cd=rage?.8:1.55}}
    else if(e.atk==='glare'){const n=rage?7:4;if(e.n<n&&e.at>e.n*.24){const ox=e.x+e.face*78,oy=e.y-118,a=Math.atan2(P.y-62-oy,P.x-ox)+(rage&&e.n%2?(e.n%4>1?.22:-.22):0);G.shots.push({k:'eyeOrb',x:ox,y:oy,vx:Math.cos(a)*350,vy:Math.sin(a)*350,g:0,w:34,r:13,dmg:9,life:4,spin:9*e.face,rot:0});sfx('drip');e.n++}if(e.at>n*.24+.55){go('idle');e.cd=rage?.7:1.35}}
    else{if(e.n<7&&e.at>e.n*.2){G.drops.push({k:'eyeOrb',fl:FLOOR,x:clamp(e.n%3===0?P.x:P.x+R(-340,340),60,G.area.w-60),y:40,vy:0,wait:.65,w:46,foe:1,dmg:9,t:0});e.n++;sfx('warn')}if(e.at>2.3){go('idle');e.cd=.9}}
  }
}

function drawStingAim(){
  for(const e of G.enemies){if(e.dead||e.type!=='lacewing'||e.atk!=='sting'||e.ai!=='wind'||e.stun>0||!e.aim)continue;
    const s=stingerTip(e),locked=e.at>=.7;X.save();X.strokeStyle=locked&&Math.floor(e.at*16)%2?'#fff':'#ff4d8d';X.lineWidth=locked?4:2.5;X.setLineDash([11,9]);X.lineDashOffset=-G.time*70;X.beginPath();X.moveTo(s.x,s.y-20);X.lineTo(e.aim.x,e.aim.y);X.stroke();
    X.beginPath();X.ellipse(e.aim.x,FLOOR+1,42,10,0,0,TAU);X.stroke();X.restore()}
}

const blk=(x,y,w)=>({k:'block',proc:1,x,y,w,still:1});
const pln=(x,y,w)=>({k:'plinth',proc:1,x,y,w,still:1});
const cap_=(x,y,w,c=0)=>({k:'cap',proc:1,x,y,w,c,still:1});
const stump=(x,y,w)=>({k:'planter',proc:1,x,y,w,still:1});

const wallItem=(k,w,y,o={})=>Object.assign({k,w,y},o);
const MAZE_DECO=[
 [wallItem('winA',86,236),wallItem('exting',44,0,{floor:1}),wallItem('sFire',104,214)],
 [wallItem('sExit',104,190,{r:Math.PI}),wallItem('winBlind',90,300,{r:1.5708,night:1})],
 [wallItem('alarm',50,262),wallItem('bell',40,196),wallItem('winArch',70,0,{floor:1,sink:34,night:1})],
 [wallItem('winSmall',50,172,{r:-.24}),wallItem('pull',42,292),wallItem('winA',120,270,{r:3.1416})],
 [wallItem('wdoorS',96,214,{night:1}),wallItem('sArrow',54,272,{r:-1.5708}),wallItem('exting',40,0,{floor:1})],
 [wallItem('glassbox',46,280),wallItem('winBlind',58,182,{r:.12}),wallItem('sFire',96,300,{r:-.06}),wallItem('wcam',66,196)],
 [wallItem('winA',60,204),wallItem('winA',60,204+84,{night:1}),wallItem('sExit',90,330,{r:1.5708})]
];
const HEART_DECO=[
 [wallItem('winStain',82,240),wallItem('bell',38,176)],[wallItem('winArch',104,228,{night:1,eye:1})],[wallItem('winA',92,300,{r:.5,night:1,eye:1}),wallItem('sExit',90,178,{r:3.1416})],
 [wallItem('winStain',70,210,{r:3.1416}),wallItem('exting',42,0,{floor:1})],[wallItem('winBlind',104,246,{night:1,eye:1}),wallItem('alarm',44,318)]
];
const WONDER_AREAS=[
 {name:'maze_of_wonders.wad',sub:'every wall is very white. none of them will say where you are.',song:'maze',w:1900,long:1,wonder:'maze',deco:MAZE_DECO,
  sky:['#4f9fe6','#a6d6f7','#eef8ff'],ground:['#8fbf5a','#2f5a2c'],lawn:1,sun:[.76,64],mounts:[300,760,1240,1660],
  plats:[blk(520,296,128),blk(1000,236,112),blk(1450,298,132)],
  waves:[['peeper','peeper'],['wallarm','moth','capling'],['wallarm','wallarm','peeper','scorpion']],
  props:[g_('grassA',150,150,.82,396),g_('flWhite',470,86,.82,396),g_('exting',700,36,.82,396),g_('grassB',930,170,.82,396),g_('flBlue',1180,80,.82,396),g_('grassA',1450,140,.82,396),['dove',430,110,52,.35,.95,'flap'],['bfIri',900,150,38,.7,1,'flap']],
  front:[['grassB',200,468,240],['flCream',900,462,130],['grassA',1760,466,200]]},
 {name:'THE HALL OF COLUMNS',sub:'the statues are being very polite about staring',song:'columns',w:1800,wonder:'columns',mirror:1,
  sky:['#b9c4e8','#e9e4f4','#fff6ee'],ground:['#f4f1f7','#9c97b4'],checker:1,mounts:[420,900,1380],
  statues:[['wangel',130,130],['iskull',420,58],['davidB',640,92],['chessking',880,56],['angel2',1120,100],['wurn',1330,74],['balloondog',1540,96],['bust2',1760,84]],
  plats:[pln(640,298,124),pln(1140,232,108),pln(1600,296,122)],
  waves:[['capling','moth','peeper'],['wallarm','scorpion','peeper'],['wallarm','capling','capling','moth','peeper']],
  props:[['dove',560,96,46,.5,.9,'flap'],['bfIri',1180,170,34,.75,.95,'flap']],
  front:[['urnTall',130,470,96],['rosevase',1750,466,80]]},
 {name:'THE FIREFLY ROOM',sub:'someone left the night indoors',song:'firefly',w:1700,wonder:'firefly',dark:1,
  sky:['#070b14','#0f1c26','#1d3234'],ground:['#6d6a5c','#14140f'],checker:1,mud:1,mounts:[330,840,1390],
  gardens:[[150,0],[520,1],[900,2],[1270,0],[1640,1]],
  plats:[stump(580,298,130),stump(1060,234,112),stump(1480,296,124)],
  waves:[['capling','moth'],['peeper','capling','moth','wallarm'],['wallarm','capling','scorpion','peeper','moth']],
  props:[],
  front:[['grassB',240,468,230],['bushB',940,468,150],['grassA',1700,466,190]]},
 {name:'THE MUSHROOM FIELD',sub:'they only want to touch your hair',song:'mushroom',w:1900,wonder:'mushroom',
  sky:['#7b78c8','#e6a9cc','#ffe3c2'],ground:['#7fa066','#243a2c'],lawn:1,sun:[.3,170],mounts:[560,1420],
  strokers:[[190,0],[390,1],[640,0],[820,0],[1010,1],[1200,0],[1360,0],[1560,1],[1740,0]],
  plats:[cap_(470,296,150,0),cap_(920,230,134,1),cap_(1310,292,156,2),cap_(1700,244,128,0)],
  waves:[['capling','capling','scorpion'],['capling','moth','capling','wallarm'],['peeper','peeper','scorpion','wallarm','capling']],
  props:[g_('wtoad',290,50,.9,396),g_('flPink',770,80,.85,396),g_('wfrog',1090,46,.92,396),g_('wfence',1500,190,.82,396),['bfBlue',600,150,30,.7,1,'flap'],['bfMon',1250,130,38,.6,1,'flap']],
  front:[['grassB',150,470,220],['wtoad',860,462,100],['grassA',1500,468,200],['wtoad',1960,458,128]]},
 {name:'THE ASSEMBLY POINT',sub:'in case of waking, please gather here',song:'mushroom',w:1800,wonder:'assembly',
  sky:['#58a8ea','#bfe2f8','#fff3d6'],ground:['#97c262','#335c30'],lawn:1,sun:[.56,56],mounts:[470,1050,1560],
  plats:[blk(740,298,126),blk(1310,234,110)],
  waves:[['wallarm','wallarm','moth'],['peeper','scorpion','capling','wallarm'],['wallarm','wallarm','capling','scorpion','moth']],
  props:[g_('blossom',130,230,.42,372),g_('wgazebo',640,200,.46,374),g_('wtree',1130,220,.4,370),g_('pine',1500,100,.38,370),g_('wfount',330,150,.7,390),g_('wdoorW',560,72,.62,384),g_('wgate',960,120,.6,382),g_('rosearch',860,150,.72,392),g_('bench',1180,150,.82,396),g_('wlamp',200,48,.84,396),g_('wlamp',1400,48,.84,396),['sExit',720,230,86,.8,1,'post'],['sArrow',1040,214,54,.8,1,'post',0],['sFire',1290,242,86,.8,1,'post'],g_('wphone',1660,66,.84,396),g_('wangel',1560,130,.66,390),g_('flYellow',470,90,.88,396),g_('bushY',1330,110,.9,396),['dove',1000,90,50,.3,.95,'flap']],
  front:[['bushA',140,466,130],['flPink',960,462,120],['grassA',1780,468,190]]},
 {name:'THE HEART OF THE MAZE',sub:'something here has been collecting looks',song:'lacewing',w:1100,long:1,wonder:'heart',deco:HEART_DECO,
  sky:['#2c2258','#a4588c','#ffbe86'],ground:['#6f8f52','#1c3022'],lawn:1,sun:[.5,230],
  plats:[blk(250,282,112),blk(860,282,112)],
  waves:[['lacewing']],
  props:[g_('flWhite',90,90,.85,396),g_('exting',420,34,.82,396),g_('rosevase',720,56,.85,396),g_('flBlue',1010,90,.85,396),g_('grassA',560,170,.9,398)],
  front:[['grassB',160,470,230],['grassA',1080,468,210]]}
];
LEVELS.push({areas:WONDER_AREAS});

const seeded=s=>{let n=(s*9301+49297)%233280;return()=>(n=(n*9301+49297)%233280)/233280};

const WALLS={};
function wallRun(seed,minW,maxW,gap,topA,topB){
  const id=[seed,minW,maxW,gap,topA,topB].join();
  if(!WALLS[id]){const r=seeded(seed),out=[];for(let x=-60-r()*80;x<4600;){const w=minW+r()*(maxW-minW),top=topA+r()*(topB-topA);out.push({x,w,top,i:out.length});x+=w+gap*(.7+r()*.7)}WALLS[id]=out}
  return WALLS[id];
}
function wallSeg(x,w,top,base,face,side,cope){
  X.fillStyle=face;X.fillRect(x,top,w,base-top);

  X.fillStyle=side;X.beginPath();X.moveTo(x+w,top);X.lineTo(x+w+18,top+11);X.lineTo(x+w+18,base-5);X.lineTo(x+w,base);X.closePath();X.fill();
  X.fillStyle=cope;X.fillRect(x-4,top-8,w+8,9);X.fillStyle='#00000018';X.fillRect(x,top+1,w,6);
  X.fillStyle='#ffffff66';X.fillRect(x-4,top-8,w+8,2);
  X.fillStyle='#0b1a3012';X.fillRect(x,base-26,w,26);X.fillRect(x,base-10,w,10);
}

function nightPane(w,h,seed,eye,arch){
  const iw=w*.74,ih=h*(arch?.78:.82),y0=-ih/2+(arch?h*.05:0);
  X.save();X.beginPath();
  if(arch){X.moveTo(-iw/2,y0+ih);X.lineTo(-iw/2,y0+iw/2);X.arc(0,y0+iw/2,iw/2,Math.PI,0);X.lineTo(iw/2,y0+ih);X.closePath()}else X.rect(-iw/2,y0,iw,ih);
  X.clip();X.fillStyle='#120f3a';X.fillRect(-iw/2,y0,iw,ih);X.fillStyle='#4a3f8a88';X.fillRect(-iw/2,y0+ih*.58,iw,ih*.42);
  const r=seeded(seed+7);X.fillStyle='#fff';for(let i=0;i<14;i++){const tw=.4+.6*Math.abs(Math.sin(G.time*1.3+i*2+seed));X.globalAlpha=tw;X.fillRect(-iw/2+r()*iw,y0+r()*ih,2,2)}X.globalAlpha=1;
  if(eye&&((G.time+seed*1.3)%5.5)>.2){spr(LOOKERS[seed%3],clamp((P.x-G.cam-W/2)/300,-1,1)*iw*.08,y0+ih*.5,iw*1.02)}
  else if(!eye){X.fillStyle='#fdf6d8';X.beginPath();X.arc(iw*.18,y0+ih*.25,Math.min(iw,ih)*.12,0,TAU);X.fill();X.fillStyle='#120f3a';X.beginPath();X.arc(iw*.24,y0+ih*.22,Math.min(iw,ih)*.11,0,TAU);X.fill()}
  X.strokeStyle='#e9e4dc';X.lineWidth=3;X.beginPath();X.moveTo(0,y0);X.lineTo(0,y0+ih);X.moveTo(-iw/2,y0+ih*.5);X.lineTo(iw/2,y0+ih*.5);X.stroke();X.restore();
}
function wallDeco(d,x,base,lift,seed){
  const i=IMG[d.k];if(!i||!i.width)return;const h=d.w*i.height/i.width,y=d.floor?base-h/2+(d.sink||0):d.y+lift;
  X.save();
  if(d.sink){X.beginPath();X.rect(x-d.w,y-h,d.w*2,base-(y-h));X.clip()}

  X.translate(x,y);if(d.r)X.rotate(d.r);
  X.globalAlpha=.16;X.drawImage(tinted(d.k,'#1a2a4a'),-d.w/2+5,-h/2+(Math.abs(d.r||0)>2?-6:6),d.w,h);X.globalAlpha=1;
  X.drawImage(sized(d.k,d.w),-d.w/2,-h/2,d.w,h);
  if(d.night)nightPane(d.w,h,seed,d.eye,d.k==='winArch'||d.k==='winStain');
  X.restore();
}
function clouds(cam,t,lift,list){for(const [k,x,y,w,al] of list){const span=W+w*2+200,sx=((x+t*7-cam*.05)%span+span)%span-w-100;spr(k,sx,y+lift*.4,w,0,1,1,al)}}
const DAY_CLOUDS=[['pcloud',120,100,230,.95],['cloudA',470,60,170,.9],['icloud',760,150,150,.75],['cloudB',1020,90,190,.95],['pcloud',330,180,150,.7],['cloudP',900,206,210,.65]];

function mazeBack(A,cam,t,lift){
  const heart=A.wonder==='heart',low=A.wonder==='assembly';
  clouds(cam,t,lift,DAY_CLOUDS);
  const base=FLOOR-12+lift;

  X.fillStyle=heart?'#4d6a45':'#7fae55';X.fillRect(0,FLOOR-46+lift,W,36);
  const layers=heart?[[.14,3,'#b79ac4','#9a7ea8','#cbb0d4',150,214,40],[.3,11,'#d9c3d6','#bda3bc','#ecd9e8',160,235,24]]
    :[[.14,3,'#c3d8ee','#a6bedc','#d9e8f7',low?262:178,low?296:242,40],[.3,11,'#dfe8f4','#bfcce2','#eef4fb',low?290:150,low?318:232,24]];
  for(const [par,seed,face,side,cope,a,b,drop] of layers){
    const bs=base-(drop-12)*.9;
    for(const s of wallRun(seed,140,330,46,a,b)){const x=s.x-cam*par;if(x>W+30||x+s.w<-30)continue;wallSeg(x,s.w,s.top+lift,bs,face,side,cope);
      if(!low&&s.i%2===0){const wx=x+s.w*.5;X.fillStyle=par<.2?'#7fa8d4':'#5c82b4';X.fillRect(wx-11,s.top+lift+30+(s.i%3)*22,22,34);X.fillStyle=cope;X.fillRect(wx-1,s.top+lift+30+(s.i%3)*22,2,34)}
      if(!low&&par>.2&&s.i%3===1){const k=s.i%6===1?'sExit':'sFire';spr(k,x+s.w*.36,s.top+lift+58,46,s.i%4===1?Math.PI:0,1,1,.75)}}
  }
  if(low)return;
  const par=.55;
  for(const s of wallRun(heart?29:19,300,470,86,heart?96:122,heart?138:176)){
    const x=s.x-cam*par;if(x>W+90||x+s.w<-90)continue;
    wallSeg(x,s.w,s.top+lift,base,heart?'#f1e4e8':'#fbfaf6',heart?'#c9aebf':'#cdd6e4',heart?'#fff3ee':'#ffffff');

    X.save();X.beginPath();X.rect(x,s.top+lift,s.w,base-s.top-lift);X.clip();X.fillStyle=heart?'#5a2a6a22':'#5a7ab014';X.beginPath();X.moveTo(x+s.w*.55,s.top+lift);X.lineTo(x+s.w+90,s.top+lift);X.lineTo(x+s.w+40,base);X.lineTo(x+s.w*.2,base);X.fill();X.restore();
    const set=A.deco[s.i%A.deco.length],slots=set.length===1?[.5]:set.length===2?[.3,.72]:set.length===3?[.2,.52,.82]:[.15,.39,.63,.86];
    set.forEach((d,n)=>wallDeco(d,x+s.w*slots[n],base,lift,s.i*3+n));
    if(s.i%3===2||heart&&s.i%2===0){spr('ivyH',x+s.w-18,s.top+lift+62,46,Math.sin(t*.7+s.i)*.02)}
    if(s.i%4===0)spr('ivyT',x+24,s.top+lift+34,54,-.2);
  }
}

const PILLARS={column:[0,.26,.84,1],column2:[0,.22,.74,1],wcolumn:[0,.19,.84,1],iplinth:[0,.28,.7,1],
  pedestal:[.475,.61,.84,1,'urnTall']};

const WASH={porcelain:[['screen','rgba(150,160,196,.62)']],moon:[['multiply','rgba(150,188,172,1)'],['source-over','rgba(2,8,16,.08)']],dusk:[['multiply','rgba(84,122,126,1)'],['source-over','rgba(2,8,16,.41)']],
  porcelainFar:[['screen','rgba(150,160,196,.62)'],['source-over','rgba(233,230,246,.33)']]};
const MUSH_AIR=['rgba(255,217,228,.2)','rgba(255,227,214,.12)'];
function washed(k,look){
  const i=IMG[k];if(!look||!i||!i.width)return i;const id=k+'~'+look;if(IMG[id])return IMG[id];
  const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);
  for(const [mode,col] of WASH[look]){g.globalCompositeOperation=mode;g.fillStyle=col;g.fillRect(0,0,c.width,c.height)}
  g.globalCompositeOperation='destination-in';g.drawImage(i,0,0);return IMG[id]=c;
}
function pillar(k,x,top,base,w,look){
  const [a,b,c,d,from]=PILLARS[k],src=from||k,i=washed(src,look);if(!i||!i.width)return;
  const sc=w/i.width,full=i.height*sc,H_=base-top;let th=(b-a)*full,bh=(d-c)*full;
  const squeeze=Math.min(1,H_*.8/(th+bh));th*=squeeze;bh*=squeeze;
  const piece=(f0,f1,y,h)=>X.drawImage(i,0,f0*i.height,i.width,(f1-f0)*i.height,x-w/2,y,w,h);
  piece(b,c,top+th-1,H_-th-bh+2);piece(a,b,top,th);piece(c,d,base-bh,bh);
}

function painting(x,y,w,h,kind,t){
  X.fillStyle='#8a6a2e';X.fillRect(x-w/2-9,y-h/2-9,w+18,h+18);X.fillStyle='#d9b45e';X.fillRect(x-w/2-6,y-h/2-6,w+12,h+12);X.fillStyle='#fbe7a8';X.fillRect(x-w/2-6,y-h/2-6,w+12,3);X.fillStyle='#8a6a2e';X.fillRect(x-w/2-1,y-h/2-1,w+2,h+2);
  const g=X.createLinearGradient(0,y-h/2,0,y+h/2),c=[['#5f9ade','#d9eefa'],['#23305c','#8a5a94'],['#e9b9a0','#fbeede'],['#2f5a48','#a9c89a']][kind%4];g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);X.fillStyle=g;X.fillRect(x-w/2,y-h/2,w,h);
  X.save();X.beginPath();X.rect(x-w/2,y-h/2,w,h);X.clip();
  if(kind%4===0){spr('cloudA',x-4,y+8,w*.9);spr('wdoorW',x+w*.16,y+h*.18,w*.26)}
  else if(kind%4===1){spr('eyeStar',x+clamp((P.x-G.cam-x)/260,-1,1)*5,y,w*.92,0,1,((t+x*.01)%6)<.16?.12:1)}
  else if(kind%4===2){spr('sheet',x,y+h*.14,w*.66)}
  else{X.fillStyle='#4a7a3c';X.fillRect(x-w/2,y+h*.18,w,h);spr('wtoad',x-w*.18,y+h*.2,w*.42);spr('wtoad',x+w*.22,y+h*.28,w*.3)}
  X.restore();
}
function columnsBack(A,cam,t,lift,reflect){
  const base=FLOOR-12+lift,span=430;
  if(!reflect){

    const off=((cam*.2)%span+span)%span,n0=Math.floor(cam*.2/span),hd=base-34;
    X.fillStyle='#e0ddee';X.fillRect(0,-20,W,hd+54);
    for(let i=-1;i<W/span+2;i++){
      const x=i*span-off,n=n0+i,ax=x+112,aw=140,at=108+lift;
      X.save();X.beginPath();X.moveTo(ax-aw/2,hd);X.lineTo(ax-aw/2,at+aw/2);X.arc(ax,at+aw/2,aw/2,Math.PI,0);X.lineTo(ax+aw/2,hd);X.closePath();X.clip();
      const g=X.createLinearGradient(0,at,0,hd);g.addColorStop(0,'#93bded');g.addColorStop(1,'#e9f1fc');X.fillStyle=g;X.fillRect(ax-aw/2,at,aw,hd-at);
      spr('cloudA',ax+Math.sin(t*.1+n)*40,at+108+((n%3)+3)%3*30,150,0,1,1,.95);
      X.restore();
      blGlass('c'+n,ax-aw/2+6,at+10,aw-12,hd-at-14);
      X.strokeStyle='#fbfaff';X.lineWidth=9;X.beginPath();X.moveTo(ax-aw/2,hd);X.lineTo(ax-aw/2,at+aw/2);X.arc(ax,at+aw/2,aw/2,Math.PI,0);X.lineTo(ax+aw/2,hd);X.stroke();
      X.lineWidth=3;X.beginPath();X.moveTo(ax,at);X.lineTo(ax,hd);X.moveTo(ax-aw/2,at+aw/2);X.lineTo(ax+aw/2,at+aw/2);X.stroke();
      const q=((n%4)+4)%4;
      painting(x+262,188+lift+(q%2)*34,q%2?64:80,q%2?92:62,q,t);
      if(q===2)wallDeco(wallItem('winSmall',46,112,{r:.3,night:1}),x+318,hd,lift,n);else painting(x+338,288+lift-(q%3)*70,44,52,q+1,t);
    }
    X.fillStyle='#f2f0fa';X.fillRect(0,hd,W,10);X.fillStyle='#d0cce1';X.fillRect(0,hd+10,W,base-hd-10+2);
    for(let i=-1;i<W/150+2;i++){const x=i*150-((cam*.42)%150);pillar('wcolumn',x+40,74+lift,base-12,44,'porcelainFar')}
  }
  const big=330;for(let i=-1;i<W/big+2;i++){const x=i*big-((cam*.66)%big+big)%big+210,n=Math.floor(cam*.66/big)+i;pillar(n%2?'column':'column2',x,34+lift,base+2,96,'porcelain')}

  for(const [k,wx,w] of A.statues){
    const x=wx-cam*.82;if(x<-120||x>W+120)continue;const i=IMG[k];if(!i||!i.width)continue;const h=w*i.height/i.width,ph=k==='wangel'?34:70,pw=Math.max(66,w*.72),pt=base+8-ph;
    if(!reflect){X.fillStyle='#2a24503a';X.beginPath();X.ellipse(x+10,base+8,pw*.82,8,0,0,TAU);X.fill()}
    const glassy=['iskull','balloondog','chessking'].includes(k);
    pillar(glassy||k==='wangel'?'iplinth':'pedestal',x,pt-2,base+9,glassy||k==='wangel'?pw*1.02:pw*1.2,'porcelain');
    spr(k,x,pt-h/2+3,w);
  }
}

function fireflyBack(A,cam,t,lift){
  const base=FLOOR-12+lift,span=260,off=((cam*.18)%span+span)%span;
  X.fillStyle='#070f17';X.fillRect(0,-20,W,base+22);
  for(let i=-1;i<W/span+2;i++){const x=i*span-off;
    X.fillStyle='#0c1923';X.beginPath();X.moveTo(x+34,base-20);X.lineTo(x+34,170+lift);X.arc(x+104,170+lift,70,Math.PI,0);X.lineTo(x+174,base-20);X.fill();
    blGlass('ff'+(i+Math.floor(cam*.18/span)),x+40,106+lift,128,190);
  }
  for(let i=-1;i<W/190+2;i++){const x=i*190-((cam*.4)%190+190)%190+60;pillar('wcolumn',x+17,92+lift,base-8,48,'dusk')}

  for(const [wx,v] of A.gardens){
    const x=wx-cam*.78;if(x<-190||x>W+190)continue;
    X.globalCompositeOperation='lighter';X.drawImage(layer('mossglow',c=>{const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'rgba(190,255,150,.34)');g.addColorStop(1,'rgba(120,220,140,0)');c.fillStyle=g;c.fillRect(0,0,128,128)},128,128),x-170,base-190,340,300);X.globalCompositeOperation='source-over';
    pillar(v%2?'column2':'column',x,44+lift,base-2,104,'moon');
    spr('ivyH',x-18+v*14,60+lift+v*46,40,Math.sin(t*.6+wx)*.03);spr('ivyV',x+16,150+lift-v*24,42,-.12);
    const bed=[['bushA','flWhite','grassA'],['bushR','flBlue','lavender'],['bushY','flCream','grassA']][v];
    const put=(k,dx,w,sink=6)=>{const i=IMG[k];if(!i||!i.width)return;const h=w*i.height/i.width;spr(k,x+dx,base+sink-h/2,w)};
    put(bed[2],-6,150,0);put(bed[0],-52,96);put(bed[1],46,88,10);put('wtoad',-12,26,10);put('wrock',74,52,10);put(v===1?'tulipR':'tulipY',-80,40,8);
  }
}

function fireflies(cam,t,n,front){
  const img=layer('ffglow',c=>{const g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(255,255,220,1)');g.addColorStop(.14,'rgba(224,255,120,.85)');g.addColorStop(.5,'rgba(170,240,90,.18)');g.addColorStop(1,'rgba(150,230,80,0)');c.fillStyle=g;c.fillRect(0,0,64,64)},64,64);
  X.save();X.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){
    const s=i+(front?200:0),par=front?1.15:.35+(s%7)*.1,x=(((s*173.3-cam*par+Math.sin(t*.43+s)*46+Math.sin(t*.9+s*2.2)*18)%(W+80))+W+80)%(W+80)-40,
      y=(front?(s%2?60:430):70)+((s*97.7)%(front?50:310))+Math.sin(t*.7+s*1.3)*24+(G.camY||0)*(front?0:.8),
      glow=Math.max(.08,Math.sin(t*(1.1+(s%5)*.17)+s*4)*.7+.45),r=(front?22:13)+(s%3)*4;
    X.globalAlpha=Math.min(1,glow);X.drawImage(img,x-r,y-r,r*2,r*2);
  }
  X.restore();
}

function mushroom(x,base,h,w,c,lean,glow,g2=X,v=0){
  const k=shroomKey(v?'shroom2':'shroom',c),i=IMG[k];if(!i||!i.width)return false;
  const tall=clamp((h+w*.45)/(w*i.height/i.width),.8,1.35),dh=w*i.height/i.width*tall;
  g2.save();g2.translate(x,base);g2.rotate(lean*.7);
  if(glow){g2.globalCompositeOperation='lighter';g2.drawImage(layer('capglow',g_c=>{const g=g_c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(255,236,215,.34)');g.addColorStop(1,'rgba(255,220,230,0)');g_c.fillStyle=g;g_c.fillRect(0,0,128,128)},128,128),-w,-dh-w*.3,w*2,w*1.6);g2.globalCompositeOperation='source-over'}
  g2.drawImage(i,-w/2,-dh,w,dh);g2.restore();return true;
}
function hill(cam,par,base,amp,col,seed){
  const foot=FLOOR+10+(G.camY||0);X.fillStyle=col;X.beginPath();X.moveTo(-10,foot);
  for(let x=-10;x<=W+20;x+=20){const u=x+cam*par;X.lineTo(x,base-Math.sin(u*.006+seed)*amp-Math.sin(u*.017+seed*3)*amp*.35)}
  X.lineTo(W+20,foot);X.fill();
}

function trimmed(id,src,air){
  if(LAYERS[id])return LAYERS[id];
  const g=src.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';for(const w of air){g.fillStyle=w;g.fillRect(0,0,src.width,src.height)}g.restore();
  const d=g.getImageData(0,0,src.width,src.height).data;let y=0;
  scan:for(;y<src.height-1;y++)for(let x=0;x<src.width;x+=2)if(d[(y*src.width+x)*4+3]>8)break scan;
  const c=document.createElement('canvas');c.width=src.width;c.height=src.height-y;c.getContext('2d').drawImage(src,0,-y);c.cut=y;return LAYERS[id]=c;
}
function mushroomBack(A,cam,t,lift){
  clouds(cam,t,lift,[['cloudP',200,96,220,.8],['pcloud',650,70,190,.85],['cloudB',980,150,170,.7]]);
  const base=FLOOR-12+lift;

  const field=(par,seed,step,hA,hB,wA,wB,y,n,glowEvery,air=[])=>{
    const sw=Math.ceil(1900*par)+1360,top=FLOOR-340;

    if(!['shroom','shroom2'].every(k=>IMG[k]&&IMG[k].width))return;
    const strip=layer('shrooms'+seed,g=>{g.translate(0,-top);const r=seeded(seed);for(let i=0;i<n+4;i++){const x=i*step+r()*step*.7+80,h=hA+r()*(hB-hA),w=wA+r()*(wB-wA),c=Math.floor(r()*DYES.length),lean=(r()-.5)*.2;mushroom(x,FLOOR-12+y+4,h,w,c,lean,glowEvery&&i%glowEvery===1,g,r()<.3?1:0)}},sw,360);
    const cut=trimmed('shroomsT'+seed,strip,air);X.drawImage(cut,-140-cam*par,top+lift+cut.cut)};
  hill(cam,.08,base-92,26,'#c2a6c9',1.3);
  field(.12,41,150,70,170,60,150,-74,12,0,MUSH_AIR);
  hill(cam,.2,base-52,18,'#95af91',4);
  field(.3,57,132,46,150,52,128,-34,17,4,[MUSH_AIR[1]]);
  hill(cam,.45,base-20,9,'#759862',2);
  field(.6,83,118,24,120,36,104,-6,22,3);
}
function drawWonderBack(A,cam,t){
  const lift=G.camY||0,k=A.wonder;
  if(k==='columns')columnsBack(A,cam,t,lift);else if(k==='firefly')fireflyBack(A,cam,t,lift);else if(k==='mushroom')mushroomBack(A,cam,t,lift);else mazeBack(A,cam,t,lift);
}

function drawWonderGround(A,cam){
  if(A.mirror){

    X.save();X.beginPath();X.rect(-40,FLOOR-11,W+80,H-FLOOR+30);X.clip();X.translate(0,(FLOOR-12)*2);X.scale(1,-1);X.globalAlpha=.24;columnsBack(A,cam,G.time,0,true);X.restore();
    const g=X.createLinearGradient(0,FLOOR-12,0,H);g.addColorStop(0,'#ffffff30');g.addColorStop(1,'#ffffff00');X.fillStyle=g;X.fillRect(0,FLOOR-12,W,H-FLOOR+12);
    X.fillStyle='#ffffff2a';for(let i=0;i<9;i++){const x=((i*251-cam*1.04)%(W+200)+W+200)%(W+200)-100;X.beginPath();X.moveTo(x,FLOOR-10);X.lineTo(x+26,FLOOR-10);X.lineTo(x-24,H);X.lineTo(x-62,H);X.fill()}
  }
  if(A.mud){
    const span=A.w+260;
    for(let i=0;i<26;i++){const x=((i*337+60)%span)-cam,y=FLOOR+2+(i*43)%66;if(x<-110||x>W+110)continue;const w=24+(i*29)%52;
      X.fillStyle=i%3?'#2b1f12d8':'#3d2c18c8';X.beginPath();X.ellipse(x,y,w,w*.2,((i%5)-2)*.05,0,TAU);X.ellipse(x+w*.7,y+3,w*.4,w*.12,0,0,TAU);X.fill();X.fillStyle='#9fc8a833';X.fillRect(x-w*.4,y-w*.08,w*.5,2)}
    for(let i=0;i<30;i++){const x=((i*227+150)%span)-cam,y=FLOOR+(i*31)%62;if(x<-60||x>W+60)continue;tuft(x,y,6+(i%4)*3,'#4f7a3a','#7da850',i)}
    X.fillStyle='rgba(4,12,18,.2)';X.fillRect(-40,FLOOR-12,W+80,H);
  }
  if(A.lawn){
    const dim=A.wonder==='heart'||A.wonder==='mushroom';
    for(let i=0;i<(GFX.fast?54:96);i++){const row=(i*.618)%1,par=1+row*.25,x=((i*113.7-cam*par)%(W+60)+W+60)%(W+60)-30,y=FLOOR-9+row*86;tuft(x,y,4+row*9,dim?'#4f7a44':'#5c9a3c',dim?'#8fb066':'#b2dc72',i)}
    X.fillStyle='#fffbe8';for(let i=0;i<34;i++){const x=((i*191-cam*1.05)%(W+40)+W+40)%(W+40)-20,y=FLOOR+(i*47)%72;X.fillRect(x,y,3,3);X.fillStyle=i%5===0?'#ffd9ec':'#fffbe8'}
  }
}
function tuft(x,y,h,c1,c2,i){
  X.lineWidth=2;X.lineCap='round';const sway=Math.sin(G.time*1.4+i)*h*.14;
  X.strokeStyle=c1;X.beginPath();X.moveTo(x-3,y);X.quadraticCurveTo(x-5,y-h*.6,x-8+sway,y-h);X.moveTo(x+3,y);X.quadraticCurveTo(x+5,y-h*.5,x+9+sway,y-h*.8);X.stroke();
  X.strokeStyle=c2;X.beginPath();X.moveTo(x,y);X.quadraticCurveTo(x,y-h*.7,x+2+sway,y-h*1.25);X.stroke();
}

function drawProcPlat(p){
  if(p.k.startsWith('mt')){drawMotelPlat(p);return}
  const base=FLOOR+4,l=p.x-p.w/2;
  X.fillStyle='#14061f30';X.beginPath();X.ellipse(p.x+8,base,p.w*.62,7,0,0,TAU);X.fill();
  if(p.k==='block'){
    wallSeg(l+6,p.w-18,p.y+8,base,'#f4f2ec','#bfc8da','#ffffff');
    X.fillStyle='#ffffff';X.fillRect(l-2,p.y,p.w+4,10);X.fillStyle='#c4ccdc';X.fillRect(l-2,p.y+8,p.w+4,3);
    const k=['sExit','sFire','pull'][Math.floor(p.x/100)%3];if(base-p.y>80)spr(k,p.x-4,p.y+44,k==='pull'?30:62);
  }else if(p.k==='plinth'){
    pillar('column2',p.x,p.y-5,base+2,p.w*1.04,'porcelain');
  }else if(p.k==='cap'){
    const key=shroomKey('shroom',[0,1,4][p.c]),i=IMG[key];if(i&&i.width)X.drawImage(i,p.x-p.w*.58,p.y-7,p.w*1.16,base-p.y+9);
  }else{
    pillar('column2',p.x,p.y-5,base+2,p.w*1.04,'moon');
    const h=(k,w)=>{const i=IMG[k];return i&&i.width?w*i.height/i.width:w};
    spr('ivyT',l+16,p.y+34,40,-.3);spr('bushB',p.x-p.w*.22,base-h('bushB',74)/2+4,74);spr('flWhite',p.x+p.w*.25,base-h('flWhite',62)/2+6,62);
  }
}

function drawMount(x){
  const A=G.area,base=FLOOR+2,top=168;
  X.fillStyle='#14061f2a';X.beginPath();X.ellipse(x+10,base,66,7,0,0,TAU);X.fill();
  if(A.wonder==='columns'){pillar('column',x,40,base,98,'porcelain');return}

  const night=A.wonder==='firefly';
  X.fillStyle='#6d6a78';X.fillRect(x-4,262,8,base-262);X.fillStyle='#ffffff66';X.fillRect(x-4,262,2,base-262);X.fillStyle='#3a3744';X.fillRect(x-13,base-6,26,6);
  X.fillStyle=night?'#6e1f2a':'#c9303a';X.fillRect(x-27,212,54,56);X.fillStyle=night?'#b9b2a8':'#fff7ee';X.fillRect(x-22,217,44,46);
  X.strokeStyle=night?'#2e0c14':'#7c1522';X.lineWidth=2;X.strokeRect(x-27,212,54,56);
  X.fillStyle=night?'#4a141c':'#8c8a96';for(const[ox,oy]of[[-17,222],[17,222],[-17,258],[17,258]]){X.beginPath();X.arc(x+ox,oy,2.5,0,TAU);X.fill()}
  X.fillStyle=night?'#4a141caa':'#b3202ccc';X.font='17px "VT323",monospace';X.textAlign='center';X.fillText('TAKE',x,237);X.fillText('ONE',x,252);
  if(night)spr('ivyT',x-18,280,30,.1);
}

function wonderUpdate(dt){
  const A=G.area;if(!A.strokers)return;
  if(!A.hands||A.hands.owner!==G){A.hands=A.strokers.map(([x,front],i)=>({x,front,i,k:0,tx:x,ty:FLOOR-96}));A.hands.owner=G}
  for(const h of A.hands){
    const dx=P.x-h.x,close=Math.abs(dx)<215&&P.state!=='dead';
    h.k=lerp(h.k,close?1:0,1-Math.pow(close?.16:.3,dt));

    const q=(G.time*.52+h.i*.37)%1,down=q<.72?q/.72:1-(q-.72)/.28,lifted=q<.72?0:Math.sin((q-.72)/.28*Math.PI)*22,side=dx>0?-1:1;
    let gx=h.x+Math.sin(G.time*.8+h.i*2)*16,gy=FLOOR-94-(h.i%3)*17+Math.sin(G.time*1.1+h.i)*9;
    if(close){let wx=P.x+side*(58+(h.i%2)*10+lifted),wy=P.y-96+down*66-lifted*.3;
      const bx=h.x,by=FLOOR,len=Math.hypot(wx-bx,wy-by),max=212;if(len>max){wx=bx+(wx-bx)*max/len;wy=by+(wy-by)*max/len}
      gx=lerp(gx,wx,h.k);gy=lerp(gy,wy,h.k)}
    const s=1-Math.pow(.004,dt);h.tx=lerp(h.tx,gx,s);h.ty=lerp(h.ty,gy,s);
  }
}
function drawStrokers(front){
  const A=G.area;if(!A.hands)return;
  for(const h of A.hands){
    if(!!h.front!==front)continue;if(h.x<G.cam-260||h.x>G.cam+W+260)continue;
    const base=front?FLOOR+20:FLOOR-2,lean=h.tx-h.x,ex=h.x-lean*.1+Math.sin(G.time*.9+h.i)*12,ey=lerp(base,h.ty,.62)-18*h.k;
    X.save();if(front)X.globalAlpha=.92;
    const k=['armMoss','armVine','armCloud','armTwig','armSapphire'][h.i%5],near=P.x>=h.tx?1:-1;

    const wave=Math.sin(G.time*2.3+h.i*1.9)*(8+h.k*6),tx=h.tx+Math.cos(G.time*1.7+h.i)*6+near*h.k*12,ty=h.ty+wave;
    limb(k,h.x,base+6,tx,ty,clamp(Math.hypot(tx-h.x,ty-base-6)*1.08,118,240),null,1,h.i%2?1:-1);
    X.restore();
    mushroom(h.x-13,base+8,16,40,(h.i+1)%5,-.12,0);mushroom(h.x+14,base+10,10,30,(h.i+3)%5,.18,0,X,1);
  }
}

function drawWonderMid(){
  const A=G.area;if(!A.wonder)return;
  for(const m of A.mounts||[])if(m>G.cam-130&&m<G.cam+W+130)drawMount(m);
}
function drawWonderMirror(){
  if(!G.area.mirror||GFX.fast||G.mode==='wake')return;
  X.save();X.beginPath();X.rect(G.cam-300,FLOOR+5,W+600,H);X.clip();X.translate(0,(FLOOR+5)*2);X.scale(1,-.8);X.translate(0,(FLOOR+5)*.25);X.globalAlpha=.2;
  for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;X.save();X.translate(e.x,e.y);X.scale(e.face,1);if(e.d.proc)wonderDraw(e,null);X.restore()}
  drawPlayer();X.restore();
}

function drawWonderAir(A,cam,t){
  if(A.wonder==='firefly'){fireflies(cam,t,GFX.fast?24:52,false);fireflies(cam,t,GFX.fast?4:9,true);return}
  if(!GFX.fast){
    X.save();X.globalCompositeOperation='lighter';X.fillStyle=A.wonder==='heart'?'#ffb87a':'#fff6d8';
    for(let i=0;i<4;i++){const x=((i*340+60-cam*.2)%(W+300)+W+300)%(W+300)-150;X.globalAlpha=.045+.03*Math.sin(t*.5+i*2);X.beginPath();X.moveTo(x,-20);X.lineTo(x+70+i*9,-20);X.lineTo(x-120,H);X.lineTo(x-230-i*12,H);X.fill()}
    X.restore();
  }

  const n=GFX.fast?14:34;
  for(let i=0;i<n;i++){const petal=i%5===0,x=((i*211.3-cam*.8+t*(9+i%4*4)+Math.sin(t*.8+i)*26)%(W+40)+W+40)%(W+40)-20,y=((i*83.9+t*(petal?20:6)+Math.sin(t*.6+i*3)*18)%H+H)%H;
    X.globalAlpha=petal?.85:.4+.4*Math.abs(Math.sin(t+i));
    if(petal){X.save();X.translate(x,y);X.rotate(t*1.2+i);X.fillStyle=A.wonder==='columns'?'#ffffff':'#ffd3e4';X.beginPath();X.ellipse(0,0,6,3*Math.abs(Math.cos(t*2+i))+.8,0,0,TAU);X.fill();X.restore()}
    else{X.fillStyle='#fffde0';X.fillRect(x,y,3,3)}}
  X.globalAlpha=1;
}

Object.assign(ETYPE,{
 beetle:{hp:78,w:96,h:68,spd:105,weight:1.2,bug:'ram',col:'#6dffb0'},
 wasp:{hp:46,w:80,h:62,spd:140,weight:.72,fly:1,hover:150,bug:'sting',col:'#ffd23f'},
 ladybird:{hp:66,w:72,h:68,spd:100,weight:1,bug:'ram',col:'#ff6a4d'},
 dragonfly:{hp:52,w:128,h:60,spd:165,weight:.7,fly:1,hover:162,bug:'sting',col:'#bfe6ff'},
 bluebottle:{hp:56,w:90,h:70,spd:150,weight:.78,fly:1,hover:158,bug:'sting',col:'#8fffd6'},
 spider:{hp:78,w:108,h:66,spd:145,weight:1,bug:'pounce',col:'#c9a2ff'},
 moth:{hp:50,w:112,h:66,spd:95,weight:.68,fly:1,hover:188,bug:'dust',col:'#f0e2c8'},
 scorpion:{hp:118,w:108,h:104,spd:92,weight:1.35,bug:'tail',col:'#ff7ad9'}
});

const BUGLOOK={
 beetle:[['beetleGreen',108,-1],['beetleDark',102,-1],['weevil',108,-1]],
 wasp:[['wasp',84,-1],['bee',96,-1]],
 ladybird:[['ladybird',76,1]],
 dragonfly:[['dragonfly',150,1]],
 bluebottle:[['bluebottle',106,-1]],
 spider:[['spiderBig',128,-1],['spiderSmall',104,-1]],
 moth:[['mothBW',122,1],['mothCream',116,1]],
 scorpion:[['scorpion',128,-1]]
};
const bugLook=e=>{const L=BUGLOOK[e.type];return L[(e.skin||0)%L.length]};
function bugParts(e){
  if(!BUGLOOK[e.type])return[];
  const [k,w,m]=bugLook(e),t=e.t,s=Math.sin,d=e.d,hurt=e.stun>0,wind=e.ai==='wind',hit=e.ai==='strike',i=IMG[k];
  const h=i&&i.width?w*i.height/i.width:w*.7,jx=wind?R(-3,3):0;
  if(e.type==='dragonfly'){const dart=hit?.1:s(t*2.1)*.05;
    return[[k,jx,-34+s(t*23)*2.5,w*(1+.025*s(t*47)),hurt?s(t*22)*.4:wind?-.18:dart,1]]}
  if(e.type==='moth'){const beat=.5+.5*Math.abs(Math.cos(t*(wind?19:7)));
    return[[k,jx,-36-s(t*7)*7,w*(.7+.3*beat),hurt?s(t*20)*.4:wind?-.2:s(t*1.6)*.13,m]]}
  if(d.fly){

    const buzz=s(t*(hit?70:52))*.55,y=-36+s(t*5.5)*3;
    return[['wingIri',jx-w*.3,y-h*.34,w*.62,buzz*.7+.12,1],
      [k,jx,y,w,hurt?s(t*24)*.5:wind?-.34:hit?.28:s(t*3)*.07,m],
      ['wingIri',jx-w*.22,y-h*.3,w*.5,-buzz*.6-.2,1]]}
  const run=Math.abs(e.vx)>18&&!hurt&&!e.air,scut=run?s(t*(hit?60:34)):0;
  let rot=run?scut*.055:s(t*2.2)*.025,y=-h/2+6-Math.abs(scut)*3,x=jx;
  if(e.type==='ladybird'&&hit){rot=e.at*19;y=-h/2}
  else if(e.type==='beetle'){if(wind){rot=-.2+R(-.03,.03)}else if(hit){rot=.12+scut*.05}}
  else if(e.type==='spider'){if(wind){y+=11;rot=-.08+R(-.04,.04)}else if(e.air)rot=-.3+clamp(e.vy*.0006,-.2,.4)}
  else if(e.type==='scorpion'){if(wind){const q=ease(Math.min(1,e.at/.45));rot=-.34*q;y-=6*q}else if(hit){const q=ease(clamp(e.at/.12,0,1)),r=clamp((e.at-.34)/.25,0,1);rot=lerp(lerp(-.34,.62,q),0,r);x+=26*q*(1-r)}}
  if(hurt){rot=s(t*21)*.35+(e.air?.5:0)}
  return[[k,x,y,w,rot,m]];
}
function bugThink(e,dt,C){
  const{dx,ad,d,may,go,face,move,hover}=C;
  const rest=(a,b)=>{go('idle');e.cd=R(a,b)};
  switch(d.bug){
    case'sting':{

      const fast=e.type==='dragonfly';
      if(e.ai==='idle'){face();hover(d.hover+Math.sin(e.t*1.4+e.skin)*26);move(ad<165?-Math.sign(dx)*d.spd:ad>290?Math.sign(dx)*d.spd:Math.sin(e.t*(fast?2.6:3.4)+e.skin)*90);if(may&&ad<430)go('wind')}
      else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);if(e.at<.4){face();e.aim=Math.atan2((P.y-55)-(e.y-e.h/2),dx)}
        if(e.at>(fast?.62:.7)){go('strike');const v=fast?610:500;e.vx=Math.cos(e.aim)*v;e.vy=Math.sin(e.aim)*v;sfx('swish',fast?1.4:1.1)}}
      else{if(e.at<.36)melee(e,54,58,fast?10:9);else{e.vy=lerp(e.vy,-280,1-Math.pow(.01,dt));e.vx*=Math.pow(.18,dt)}if(e.at>.82)rest(1.6,2.9)}
      break}
    case'ram':{
      const roll=e.type==='ladybird';
      if(e.ai==='idle'){face();

        const stop=Math.sin(e.t*3.1+e.skin)<-.55;move(stop?0:ad<190?-Math.sign(dx)*d.spd:ad>340?Math.sign(dx)*d.spd:Math.sin(e.t*1.8)*50);if(may&&ad<500&&P.y>FLOOR-95)go('wind')}
      else if(e.ai==='wind'){move(0);if(Math.random()<dt*20)dust(e.x-e.face*44,e.y,1);if(e.at>(roll?.62:.72)){go('strike');e.vx=e.face*(roll?500:570);sfx('swish',.65)}}
      else{e.vx=e.face*(roll?500:570)*(e.at>.55?Math.max(0,1-(e.at-.55)*4):1);if(Math.random()<dt*24)dust(e.x-e.face*44,e.y,1);if(e.at<.64)melee(e,62,56,roll?10:11);if(e.at>.9)rest(1.7,2.9)}
      break}
    case'pounce':{
      if(e.ai==='idle'){face();if(!e.air){const go_=Math.sin(e.t*4.3+e.skin*2)>-.2;move(go_?(ad<130?-Math.sign(dx):ad>230?Math.sign(dx):Math.sign(Math.sin(e.t*1.9)))*d.spd:0)}if(may&&ad<330&&!e.air)go('wind')}
      else if(e.ai==='wind'){move(0);face();if(e.at>.55){go('strike');e.air=true;e.vy=-470;e.vx=clamp(dx*1.75,-500,500);sfx('swish',1.25)}}
      else{if(e.at<.7)melee(e,52,60,10);if(!e.air)e.vx*=Math.pow(.01,dt);if(e.at>.9&&!e.air)rest(1.4,2.5)}
      break}
    case'tail':{
      if(e.ai==='idle'){face();if(!e.air)move(ad>115?Math.sign(dx)*d.spd:ad<60?-Math.sign(dx)*60:0);if(may&&ad<175&&P.y>e.y-190)go('wind')}
      else if(e.ai==='wind'){move(0);face();if(e.at>.68){go('strike');e.vx=e.face*270;sfx('swish',.55)}}
      else{e.vx*=Math.pow(.03,dt);if(e.at>.05&&e.at<.3)melee(e,128,118,13);if(e.at>.7)rest(1.2,2.2)}
      break}
    case'dust':{

      if(e.ai==='idle'){face();hover(d.hover+Math.sin(e.t*.8+e.skin)*22);move(ad<130?-Math.sign(dx)*d.spd:ad>260?Math.sign(dx)*d.spd:Math.sin(e.t*1.2+e.skin)*80);if(may&&ad<430)go('wind')}
      else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);face();if(Math.random()<dt*18)fx({k:'twinkle',x:e.x+R(-50,50),y:e.y-R(10,60),vx:0,vy:R(20,70),r:R(4,8),col:'#efe6ff',life:.4});
        if(e.at>.75){go('strike');for(const o of[-.34,0,.34]){const a=Math.atan2((P.y-55)-(e.y-30),dx)+o;G.shots.push({k:'orbPearl',x:e.x,y:e.y-30,vx:Math.cos(a)*245,vy:Math.sin(a)*245,g:0,w:26,r:10,dmg:7,life:4,spin:4,rot:0})}sfx('shoot')}}
      else{move(0);if(e.at>.5)rest(2,3.2)}
      break}
  }
}

const BUSTS=[null,{top:'bustSky',tw:66,leg:'legSky',lw:19},{top:'bustMoss',tw:62,leg:'legMoss',lw:26},{top:'bustStone',tw:68,leg:'legSea',lw:23}];
function bustLook(e,parts){
  const v=BUSTS[(e.skin||0)%BUSTS.length];if(!v)return parts;
  return parts.map(([k,x,y,w,r,m])=>k==='legL'||k==='legR'?[v.leg,x*.9,y-6,v.lw,r,k==='legL'?-1:1]:[v.top,x,y-5,v.tw,r,1]);
}

const EYEWINGS=[['wingAngel',88,-44,-76],['wingIri',84,-48,-82],['wingBlue',74,-44,-78]];
function eyeWings(e,parts){
  const [k,w,ox,oy]=EYEWINGS[(e.skin||0)%EYEWINGS.length],f=Math.sin(e.t*(e.ai==='wind'?19:9))*.34+(e.stun>0?.5:0),y=oy+Math.sin(e.t*3)*3;
  return [[k,ox,y,w,f,1],[k,-ox,y,w,-f,-1],...parts];
}

function hostArms(e,parts){
  if(!e.raged)return parts;
  const s=Math.sin(e.t*3.1),reach=e.ai==='strike'?-.55:e.ai==='wind'?.5:0;
  return [['armCheck',-100,-100+s*9,82,.5+s*.16+reach,1],['armCheck',100,-100-s*9,82,-.5-s*.16-reach,-1],...parts];
}

const RM_ARMS={rmArmA:[.24,.84],rmArmB:[.22,.74],rmArmC:[.61,.49],rmArmD:[.65,.58],rmArmE:[.67,.37],rmArmF:[.29,.8]};
const RM_LEGS={rmLegA:[.5,.71],rmLegB:[.63,.36],rmLegC:[.54,.42],rmLegD:[.47,.47],rmLegE:[.57,.44],rmLegF:[.41,.29]};
const RM_HEADS=['rmHeadA','rmHeadB','rmHeadC','rmHeadE'],RM_TORSOS=['rmTorsoA','rmTorsoB','rmTorsoC','rmTorsoD','rmTorsoE'],
  RM_EYES=['rmEyeA','rmEyeB','rmEyeC','rmEyeD'],RM_MOUTHS=['rmMouthA','rmMouthB','rmMouthC'];
const RM_TILTS=[-1.15,-.75,-.4,.45,.8,1.2,Math.PI];
const isRemake=e=>!!e.d.remake;
Object.assign(ETYPE,{
  waver:{remake:'wave',hp:78,w:60,h:176,spd:150,weight:1.08,armor:30,col:'#dcd8ee'},
  smiler:{remake:'smile',hp:72,w:60,h:176,spd:165,weight:1.02,armor:28,col:'#dcd8ee'},
  hugger:{remake:'hug',hp:92,w:64,h:176,spd:125,weight:1.18,armor:36,col:'#dcd8ee'}
});
const pickOf=a=>a[Math.floor(Math.random()*a.length)];
const otherThan=(a,x)=>pickOf(a.filter(v=>v!==x));
function rmLook(){
  const armF=pickOf(Object.keys(RM_ARMS)),legF=pickOf(Object.keys(RM_LEGS));

  const roll=Math.random();
  return {head:pickOf(RM_HEADS),torso:pickOf(RM_TORSOS),armF,armB:otherThan(Object.keys(RM_ARMS),armF),legF,legB:otherThan(Object.keys(RM_LEGS),legF),
    bit:roll<.45?null:{k:roll<.75?pickOf(RM_EYES):pickOf(RM_MOUTHS),on:Math.random()<.65?'head':'torso',x:R(-11,11),y:R(-18,18),r:R(-1.4,1.4)},
    long:R(1.12,1.32)};
}
function rmSetup(e){
  if(e.rm)return e.rm;
  return e.rm={look:rmLook(),arms:2,tilt:pickOf(RM_TILTS),tiltT:R(.8,2),beat:R(.3,.8),still:false,fixCd:R(3.5,6),snap:0,swapped:0,pose:e.t};
}

function rmParts(e){
  const m=rmSetup(e),L=m.look,s=Math.sin,hurt=e.stun>0,a=e.at,ai=e.ai,kind=e.d.remake;

  if(hurt||ai==='strike')m.pose=e.t;else if(!(ai==='idle'&&m.still))m.pose=Math.floor(e.t*8)/8;
  const t=m.pose,walk=ai==='idle'&&Math.abs(e.vx)>25&&!hurt&&!e.air,w=t*13;
  const twitch=ai==='fix'?()=>R(-4,4):()=>0;

  const limb=(table,k,px,py,len,ang,wide=1)=>{
    const [top,bot]=table[k],i=IMG[k],ratio=i&&i.width?i.width/i.height:.3,h=len,wd=h*ratio*wide;
    const lean=Math.atan2((bot-top)*wd,h*.9),r=ang+lean,ox=(top-.5)*wd,oy=-h*.46;
    return [k,px-(ox*Math.cos(r)-oy*Math.sin(r)),py-(ox*Math.sin(r)+oy*Math.cos(r)),wd,r,1,1];
  };
  let fa=-.06+s(t*2.1)*.07,ba=.1+s(t*1.7+2)*.07,faL=66*L.long,baL=66,legF=0,legB=0,lean=0,drop=0,neck=7+s(t*3.1)*2,tilt=m.tilt,shift=0;
  if(walk){legF=s(w)*.5;legB=-s(w)*.5;fa=-.25-s(w)*.35;ba=.2+s(w)*.5;lean=.12;drop=Math.abs(s(w))*4}
  if(ai==='wind'){
    const k=clamp(a/.6,0,1);
    if(kind==='wave'){
      fa=-2.45+s(a*17)*.34*(a<.45?1:0)-(a>=.45?(a-.45)*7.5:0);faL*=1+.15*k;tilt=.35;lean=-.06}
    else if(kind==='smile'){tilt=lerp(m.tilt,-1.35,k);lean=-.18*k;fa=.55*k;ba=.75*k;neck=7+14*k}
    else{fa=lerp(0,-2.25,k);ba=lerp(0,2.25,k);faL*=1+.25*k;baL*=1+.45*k;tilt=0;lean=-.1*k}
  }
  if(ai==='strike'){
    const k=clamp(a/.12,0,1);
    if(m.arms<1){lean=.65;neck=28;shift=16;tilt=.2}
    else if(kind==='wave'){fa=lerp(-3.8,-1.35,k);faL*=lerp(1.15,1.95,k);lean=.2;shift=8}
    else if(kind==='smile'){lean=.55;shift=14;fa=.9;ba=1.1;tilt=-1.35;neck=18}
    else{fa=lerp(-2.25,-1.15,k);ba=lerp(2.25,-1.85,k);faL*=1.5;baL*=1.65;lean=.3;shift=10;tilt=0}
  }
  if(ai==='fix'){neck=18+twitch()*2;tilt=m.tilt+twitch()*.09;fa=-2.5+twitch()*.05;ba=-2.75+twitch()*.05;lean=-.05}
  if(hurt){fa=-1.7+s(e.t*31)*.4;ba=1.8+s(e.t*27)*.4;legF=-.45;legB=.4;lean=-.35;tilt=m.tilt+s(e.t*23)*.5;neck=14}
  const hipY=-76+drop,sh=lean*46,topY=hipY-56;
  const at=(x,y)=>[x+shift+(hipY-y)*lean*.55,y];
  const out=[];
  const [bsx,bsy]=at(-17,topY+13);
  if(m.arms>=2)out.push(limb(RM_ARMS,L.armB,bsx+twitch(),bsy,baL,ba,1));
  out.push(limb(RM_LEGS,L.legB,-9+shift*.3,hipY-3,81-drop,legB));
  out.push(limb(RM_LEGS,L.legF,9+shift*.3,hipY-3,81-drop,legF));
  const [tx,ty]=at(0,hipY-27);out.push([L.torso,tx+twitch(),ty,37,lean*.55,1,1]);
  const [hx,hy]=at(1,topY-neck-17);const hX=hx+twitch(),hY=hy+twitch()*.5;
  out.push([L.head,hX,hY,34,tilt,1,1]);
  const rot=(x,y,r)=>[x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)];
  const b=L.bit;
  if(b){if(b.on==='head'){const [ox,oy]=rot(b.x*.8,b.y*.8,tilt);out.push([b.k,hX+ox,hY+oy,17,tilt+b.r,1,1])}
        else out.push([b.k,tx+b.x*.8,ty+b.y*.9,17,b.r,1,1])}
  if(kind==='smile'&&(ai==='wind'||ai==='strike')){
    const g=ai==='wind'?ease(clamp(a/.65,0,1)):1,[mx,my]=at(13,topY+13);
    out.push(['rmMouthB',mx+(ai==='wind'?R(-1.5,1.5):0),my,10+30*g*(ai==='strike'?1.25:1),-.35,1,1+(ai==='strike'?Math.abs(s(a*30))*.8:0)])}
  const [fsx,fsy]=at(17,topY+13);
  if(m.arms>=1)out.push(limb(RM_ARMS,L.armF,fsx+twitch(),fsy,faL,fa,1));
  return out;
}
function rmDraw(e,fl){
  const fix=e.ai==='fix';
  for(const [k,x,y,w,r,sx,sy] of rmParts(e)){
    if(fix&&Math.random()<.16){X.save();X.globalAlpha*=.45;spr(k,x+R(-9,9),y+R(-3,3),w,r,sx,sy);X.restore()}
    part(k,x,y,w,r,fl,sx,sy);
  }
}

function rmSwap(e){
  const m=e.rm,L=m.look,what=pickOf(['head','torso','armF','armB','legF','legB','bit','tilt']);
  if(what==='head')L.head=otherThan(RM_HEADS,L.head);
  else if(what==='torso')L.torso=otherThan(RM_TORSOS,L.torso);
  else if(what==='armF'||what==='armB')L[what]=otherThan(Object.keys(RM_ARMS),L[what]);
  else if(what==='legF'||what==='legB')L[what]=otherThan(Object.keys(RM_LEGS),L[what]);
  else if(what==='bit')L.bit={k:pickOf([...RM_EYES,...RM_MOUTHS]),on:Math.random()<.6?'head':'torso',x:R(-11,11),y:R(-18,18),r:R(-1.4,1.4)};
  else m.tilt=otherThan(RM_TILTS,m.tilt);
  sfx('mdown',R(.5,.8));stars(e.x+R(-14,14),e.y-R(50,165),2);
}
function rmThink(e,dt,C){
  const{dx,ad,d,may,go,face,move}=C,m=rmSetup(e),kind=d.remake;
  m.snap-=dt;
  if(e.ai==='idle'){

    m.beat-=dt;
    if(m.beat<=0){m.still=!m.still;m.beat=m.still?R(.45,1.05):R(.35,.75);
      if(!m.still){face();m.tilt=Math.random()<.35?0:pickOf(RM_TILTS);if(ad<420){sfx('mdown',R(.35,.55));m.snap=.2}}}
    const reach=m.arms<1?120:kind==='wave'?135:kind==='smile'?175:118;
    if(m.still){e.vx=0}else move(ad>reach*.75?Math.sign(dx)*d.spd:ad<48?-Math.sign(dx)*60:0);
    m.fixCd-=dt;
    if(m.fixCd<=0&&!e.air&&(ad>85||m.fixCd<-1.2)){go('fix');m.swapped=0;e.vx=0;word(e.x,e.y-e.h-26,"that's not right",'#cfc6ff',22)}
    else if(may&&ad<reach&&P.y>e.y-170){face();go('wind');e.vx=0}
  }else if(e.ai==='fix'){
    e.vx=0;const n=Math.floor(e.at/.34);
    if(n>m.swapped&&m.swapped<3){m.swapped++;rmSwap(e)}
    if(e.at>1.45){go('idle');m.fixCd=R(5,8);m.still=true;m.beat=.6;if(e.poise>0){e.poise=0;e.poiseT=0}}
  }else if(e.ai==='wind'){
    move(0);
    if(e.at>(m.arms<1?.6:kind==='hug'?.82:.72)){go('strike');
      if(m.arms<1){e.vx=e.face*390;sfx('swish',.6)}
      else if(kind==='smile'){e.vx=e.face*520;sfx('chomp',.7)}
      else if(kind==='hug'){e.vx=e.face*400;sfx('bigswish',.7)}
      else{e.vx=e.face*130;sfx('swish',.55)}}
  }else if(e.ai==='strike'){
    e.vx*=Math.pow(kind==='wave'&&m.arms>0?.02:.08,dt);
    if(e.at<.26){
      if(m.arms<1)melee(e,70,95,8);
      else if(kind==='wave')melee(e,138,96,10);
      else if(kind==='smile')melee(e,78,92,10);
      else melee(e,m.arms<2?88:108,96,m.arms<2?9:13);
    }
    if(e.at>.62){go('idle');e.cd=R(1.3,2.5);m.still=true;m.beat=R(.5,.9)}
  }
}

function rmBreak(e){
  const m=rmSetup(e);m.fixCd=R(3,5);
  if(m.arms<1)return;
  const k=m.arms>=2?m.look.armB:m.look.armF;m.arms--;
  G.debris.push({k,x:e.x,y:e.y-110,w:IMG[k]&&IMG[k].width?66*IMG[k].width/IMG[k].height:22,rot:0,vx:R(-200,200),vy:R(-520,-340),vr:R(-9,9),t:0});
}

const RMH=[];
function rmDie(e){
  const m=rmSetup(e),L=m.look;
  RMH.push({area:G.area,x:e.x,y:e.y-150,vy:0,t:0,head:L.head,rot:m.tilt,face:e.face,
    bits:[[pickOf(RM_EYES),-7,-6],[pickOf(RM_EYES),9,-4],[pickOf(RM_MOUTHS),1,15]]});
}
function rmDrawHeads(){
  const dt=clamp(G.time-(rmDrawHeads.last??G.time),0,.05);rmDrawHeads.last=G.time;
  for(let i=RMH.length-1;i>=0;i--){
    const h=RMH[i];h.t+=dt;
    if(h.area!==G.area||h.t>2.4){RMH.splice(i,1);continue}
    if(h.t>1.35){h.vy+=1300*dt;h.y=Math.min(FLOOR-18,h.y+h.vy*dt)}
    const al=clamp((2.4-h.t)*2.2,0,1),k=ease(clamp(h.t/.25,0,1)),r=lerp(h.rot>2?Math.PI:h.rot,0,k);
    spr(h.head,h.x,h.y,36,r,h.face,1,al);

    h.bits.forEach(([b,x,y],j)=>{const f=clamp((h.t-.12)*8,0,1)*clamp((.62+j*.24-h.t)*4,0,1);if(f>0)spr(b,h.x+x*h.face,h.y+y,13,0,h.face,1,al*f)});
  }
}

const MT=4;
const isMt=()=>G.level===MT&&!G.endless&&!G.training;

const mtRun=()=>MS.motel||(MS.motel={keys:new Set(),rooms:new Set(),janitor:false});
const mtHas=k=>mtRun().keys.has(k);
const ROOM_IDS=['103','203','303','403'];

const mtShelf=(x,y,w)=>({k:'mtShelf',proc:1,x,y,w,still:1});
const mtDeskP=(x,w=200)=>({k:'mtDeskP',proc:1,x,y:FLOOR-mtDeskTop(w),w:w-14,dw:w,still:1});
const mtTableP=(x,h=84)=>({k:'mtTableP',proc:1,x,y:FLOOR-h,w:Math.round(h*1.5),th:h,still:1});
const mtDeskTop=w=>Math.round(w*0.2928)-4;

const mtBase=o=>Object.assign({motel:1,song:'motel',sky:['#1a060b','#4a1119','#7a2a2c'],ground:['#7d2830','#1d070b'],plats:[],props:[]},o);
const MOTEL_AREAS=[
 mtBase({name:'maj3sty_motel.dmp',sub:'there is always vacancy.',style:'lobby',w:3500,
   waves:[['bellhop','bellhop'],['maid','bellhop','maid'],['concierge','maid','bellhop','concierge']],spots:[800,1750,2720],
   plats:[mtTableP(560),mtDeskP(1240,300),mtShelf(1520,238,130),mtTableP(2140),mtDeskP(2440,280),mtShelf(2690,244,130),mtShelf(2880,164,140)],
   keys:[{id:'back',x:2880,y:164,spr:'mtKey',say:'THE BACKROOM KEY'}],needKey:'back',lockMsg:'STAFF ONLY. FIND THE KEY ←',exitKind:'staff',exit:{x:3390,y:402}}),
 mtBase({name:'THE BACKROOM',sub:'one key you need. four you might want.',style:'back',song:'backroom',w:5200,waves:[[]],
   keys:[{id:'main',x:560,y:-198,spr:'mtKey',say:'THE MAIN KEY'},
     {id:'103',x:2250,y:402,tag:1},{id:'203',x:240,y:102,tag:1},{id:'303',x:3650,y:-198,tag:1},{id:'403',x:3500,y:402,tag:1}],
   needKey:'main',lockMsg:'YOU NEED THE MAIN KEY FIRST',exitKind:'staff'}),
 mtBase({name:'THE LOBBY, AGAIN',sub:'you were only gone a minute',style:'ambush',song:'ambush',w:1700,ambush:1,startX:1520,startFace:-1,
   waves:[['bellhop','maid','bellhop'],['concierge','bellhop','maid','maid'],['lugg','bellhop','concierge','maid','concierge']],
   plats:[mtDeskP(560,300),mtShelf(860,226,150),mtTableP(1180)],exitKind:'lift',exit:{x:150,y:402}}),
 mtBase({name:'FLOOR 1',sub:'the doors open a little as you pass',style:'f1',w:3700,
   waves:[['bellhop','maid'],['maid','bellhop','bellhop','maid'],['concierge','bellhop','maid','lugg']],spots:[780,1800,2850],
   plats:[mtTableP(520),mtShelf(1120,262,130),mtShelf(1350,196,130),mtDeskP(2250,270),mtShelf(3060,262,130),mtShelf(3250,170,150)],
   keys:[{id:'pass3',x:3250,y:170,pass:1,say:'LIFT PASS'}],needKey:'pass3',lockMsg:'THE LIFT WANTS A PASS ←',exitKind:'lift',exit:{x:3590,y:402},
   room:{id:'103',x:2020}}),
 mtBase({name:'FLOOR 2',sub:'the numbers are counting down at you',style:'f2',song:'motel2',w:3900,
   waves:[['maid','maid','concierge'],['concierge','bellhop','bellhop','maid'],['lugg','maid','concierge','bellhop','concierge']],spots:[780,1900,3000],
   plats:[mtShelf(520,288,130),mtDeskP(1300,270),mtShelf(1520,232,130),mtShelf(1720,160,130),mtTableP(2420),mtShelf(3120,276,130),mtShelf(2950,190,130),mtShelf(3150,106,150)],
   keys:[{id:'pass4',x:3150,y:106,pass:1,say:'LIFT PASS'}],needKey:'pass4',lockMsg:'THE LIFT WANTS A PASS ←',exitKind:'lift',exit:{x:3790,y:402},
   room:{id:'203',x:2200}}),
 mtBase({name:'FLOOR 3',sub:'too many of you on this floor',style:'f3',song:'motel3',w:4100,
   waves:[['maid','concierge','bellhop'],['lugg','bellhop','bellhop','maid'],['concierge','maid','concierge','bellhop','lugg']],spots:[800,1950,3150],
   plats:[mtTableP(560),mtShelf(1180,270,130),mtShelf(1390,194,130),mtShelf(1180,116,140),mtDeskP(2300,270),mtShelf(3300,262,130),mtShelf(3500,184,130),mtShelf(3320,104,150)],
   keys:[{id:'pass5',x:3320,y:104,pass:1,say:'LIFT PASS'}],needKey:'pass5',lockMsg:'THE LIFT WANTS A PASS ←',exitKind:'lift',exit:{x:3990,y:402},
   room:{id:'303',x:2620},closet:{x:1640}}),
 mtBase({name:'FLOOR 4',sub:'mind the floor. it minds you.',style:'void',song:'voidfloor',w:4900,voidf:1,noEndless:1,sky:['#000000','#05020a','#12040c'],
   waves:[['bellhop','maid','maid'],['concierge','lugg','concierge','maid']],spots:[700,1120],

   floor:[[0,1480],[1650,1830],[2040,2210],[2410,2760],[3040,3140],[3360,3470],[3950,4150],[4370,4900]],
   crumbs:[[2860,2950],[3570,3660],[3760,3850]],
   plats:[mtTableP(520),mtShelf(900,260,130)],
   needKey:'main',lockMsg:'THE MASTER BEDROOM IS LOCKED',exitKind:'master',exit:{x:4720,y:402},room:{id:'403',x:2590}}),
 mtBase({name:'THE MASTER BEDROOM',sub:'he never even slowed down',style:'master',song:'rich',w:1150,
   waves:[['rich']],plats:[mtShelf(230,270,130),mtShelf(920,270,130)]})
];
LEVELS.push({areas:MOTEL_AREAS});

for(const A of MOTEL_AREAS)if(A.floor){A.pits=[];for(let i=1;i<A.floor.length;i++)A.pits.push([A.floor[i-1][1],A.floor[i][0]])}

function motelArea(A){
  const B={...A,base:A,plats:A.plats.map(p=>({...p}))};
  if(B.crumbs)B.tiles_=B.crumbs.map(([a,b])=>({a,b,t:-1,gone:0}));
  B.total=A.waves.flat().length;B.need=Math.ceil(B.total*.6);
  return B;
}
function motelEnter(){
  G.ride=null;MTM.safe=null;MTM.dinged={};MTM.ajar={};MTM.said={};
  const A=G.area;if(!A.motel)return;
  if(A.startX){P.x=A.startX;P.face=A.startFace||1;G.cam=clamp(A.startX-W/2,0,Math.max(0,A.w-W))}
  if(A.ambush){G.waveT=1.5}
}

const MTM={safe:null,dinged:{},ajar:{},said:{},fade:0};

function overPit(x){
  const A=G.area;if(!A.pits)return false;
  if(!A.pits.some(([a,b])=>x>a+6&&x<b-6))return false;
  return !(A.tiles_||[]).some(c=>c.gone<=0&&x>c.a-14&&x<c.b+14);
}
function pitUpdate(dt){
  const A=G.area;
  for(const c of A.tiles_||[]){
    if(c.gone>0){c.gone-=dt;if(c.gone<=0)c.t=-1;continue}
    if(c.t<0&&P.ground&&Math.abs(P.y-FLOOR)<2&&P.x>c.a-14&&P.x<c.b+14){c.t=0;sfx('clank')}
    if(c.t>=0){c.t+=dt;if(c.t>.65){c.gone=2.6;for(let i=0;i<12;i++)fx({k:'shard',x:R(c.a,c.b),y:FLOOR+R(0,20),vx:R(-60,60),vy:R(0,160),r:R(5,12),rot:R(0,TAU),vr:R(-7,7),col:i%2?'#6d1c24':'#c99a52',life:.8});sfx('thud')}}
  }

  if(P.ground&&Math.abs(P.y-FLOOR)<2&&P.state!=='dead'){
    const s=A.floor.find(([a,b])=>P.x>a+30&&P.x<b-30);
    if(s){const first=!MTM.safe||MTM.safe.s!==s;MTM.safe={s,x:clamp(P.x,s[0]+44,s[1]-44)};
      if(first&&A.room&&s[0]<A.room.x&&s[1]>A.room.x&&G.wave>=A.waves.length&&!MTM.said.island){MTM.said.island=1;G.cp={l:G.level,i:G.areaI,n:G.wave,x:A.room.x-110,have:false,open:false};word(P.x,P.y-175,'CHECKPOINT','#8dffb0',22)}}
  }
  if(P.y>FLOOR+150&&P.state!=='dead'){
    const back=MTM.safe?MTM.safe.x:200;
    P.hp-=12;MS.taken++;styleHurt();sfx('hurt');flash=.5;flashCol='#000';glitch=.6;shake=12;
    if(P.hp<=0){P.hp=0;P.y=FLOOR;P.x=back;startDeath(P.x-20);P.state='dead';P.move=null;G.deadT=0;return}
    resetPlayer0(back,1);P.inv=1.3;G.cam=clamp(back-W/2,0,A.w-W);word(P.x,P.y-165,'it let you climb back','#ff9ee6',24);
  }

  for(const e of G.enemies)if(!e.d.fly&&e.x>A.floor[0][1]-30){e.x=A.floor[0][1]-30;if(e.vx>0)e.vx=0}
}

const mtAt=(x,y=402)=>Math.abs(P.x-x)<46&&Math.abs(P.y-y)<10;
function motelDoorUnder(){
  const A=G.area;if(!A.motel)return false;
  if(A.room&&mtAt(A.room.x))return true;if(A.closet&&mtAt(A.closet.x))return true;
  if(A.sideroom&&mtAt(A.doorX))return true;if(A.elevator&&mtAt(A.panelX))return true;
  return false;
}
const SIDES={
 '103':{name:'ROOM 103',sub:'the furniture picked the other floor',w:1000,foes:['bellhop','maid','bellhop']},
 '203':{name:'ROOM 203',sub:'one chair would have been plenty',w:1100,foes:['concierge','bellhop','bellhop','maid']},
 '303':{name:'ROOM 303',sub:'everywhere you look, there you are',w:1100,foes:['maid','maid','maid','concierge']},
 '403':{name:'ROOM 403',sub:'a bedroom for somebody very small. it grew.',w:1200,foes:['lugg','concierge','maid','bellhop','concierge']},
 closet:{name:"THE JANITOR'S CLOSET",sub:'it is much bigger on the inside',w:1180,foes:['janitor'],boss:1,song:'janitor'}
};
function enterSide(id){
  const A=G.area,d=SIDES[id],done=id==='closet'?mtRun().janitor:mtRun().rooms.has(id);
  const R_=mtBase({name:d.name,sub:d.sub,style:'r'+id,song:d.song||A.song,w:d.w,waves:[],sideroom:id,doorX:110,foeT:done?-1:1.1,cleared_:done,
    plats:id==='closet'?[mtShelf(300,262,130),mtShelf(900,262,130)]:id==='403'?[mtTableP(540,120),mtShelf(740,206,150)]:[mtTableP(480),mtShelf(760,236,140)]});
  G.sub={area:A,x:P.x,y:P.y,face:P.face,pickups:G.pickups,enemies:G.enemies,cam:G.cam,wave:G.wave,shots:[]};
  Object.assign(G,{area:R_,pickups:[],enemies:[],shots:[],drops:[],hazards:[],debris:[],summons:[],echoes:[],banner:3.2,cam:0,camY:0});
  FX=[];resetPlayer0(150,1);sfx('openDir');glitch=.6;flash=.35;flashCol='#200308';
}
function leaveSide(){
  const s=G.sub;if(!s)return;G.sub=null;
  Object.assign(G,{area:s.area,pickups:s.pickups,wave:s.wave,enemies:s.enemies,shots:[],drops:[],hazards:[],debris:[],summons:[],banner:0,camY:0});
  FX=[];resetPlayer0(s.x,s.face);G.cam=clamp(s.x-W/2,0,Math.max(0,G.area.w-W));sfx('chase');glitch=.4;
}
function sideUpdate(dt){
  const A=G.area,id=A.sideroom,d=SIDES[id];
  if(A.foeT>0){A.foeT-=dt;if(A.foeT<=0){A.spawned=true;d.foes.forEach((type,i)=>{const e=makeEnemy(type,d.boss?A.w*.72:clamp(A.w*.5+i*120,300,A.w-80));e.spawnT=.7+i*.22;e.cd=R(1,2)+i*.25;G.enemies.push(e)});sfx('wave')}}
  if(A.spawned&&!A.cleared_&&!G.enemies.some(e=>!e.dead&&e.type!=='bucket'&&e.type!=='tyre')&&P.state!=='dead'){
    A.cleared_=true;G.enemies=[];G.hazards=[];
    if(id==='closet'){mtRun().janitor=true;fgPay('THE JANITOR CLOCKS OUT',3000,40);P.hp=100;announceBonus('janitor');word(P.x,P.y-200,'FLOOR IS DRY','#ffe56b',40)}
    else{mtRun().rooms.add(id);fgPay('ROOM '+id+' CHECKED',1200,18);P.hp=Math.min(100,P.hp+40);word(P.x,P.y-200,'ROOM '+id+' CHECKED','#ffe56b',36);if(ROOM_IDS.every(r=>mtRun().rooms.has(r)))announceBonus('rooms')}
    sfx('full');
  }
  if(wantsDoor(A.doorX,402)){
    if(d.boss&&!A.cleared_){sfx('error');word(P.x,P.y-165,"THE DOOR WON'T OPEN",'#ff9ee6',28)}
    else leaveSide();
  }
}
function startRide(){
  const next=G.areaI+1,floorNo=next-2;
  const R_=mtBase({name:'THE LIFT',sub:'nothing in here wants anything from you',style:'lift',song:'lift',w:760,waves:[],elevator:1,panelX:520,floorNo});
  Object.assign(G,{area:R_,pickups:[],enemies:[],shots:[],drops:[],hazards:[],debris:[],summons:[],echoes:[],banner:3.2,cam:0,camY:0,ride:{t:-1}});
  FX=[];resetPlayer0(200,1);G.cleared=false;sfx('openDir');flash=.25;flashCol='#fff';
}
function rideUpdate(dt){
  const A=G.area,r=G.ride;
  if(r.t<0){if(wantsDoor(A.panelX,402)){r.t=0;sfx('ping')}return}
  const was=r.t;r.t+=dt;const cross=v=>was<v&&r.t>=v;
  if(cross(.2))sfx('thud');if(cross(1))sfx('rumble');if(cross(2.6))sfx('ping');
  if(r.t>1&&r.t<2.6)shake=Math.max(shake,1.6);
  G.run-=dt;
  if(r.t>=4){nextArea();MTM.fade=1.2}
}
function motelExit(){
  const A=G.area;
  const locked=A.needKey&&!mtHas(A.needKey);
  if(!G.cleared){sfx('error');word(P.x,P.y-165,'BEAT '+(A.need-(G.kc||0))+' MORE FIRST','#ff9ee6',28)}
  else if(locked){sfx('error');word(P.x,P.y-165,A.lockMsg,'#fff',24)}
  else{endSplit();if(A.exitKind==='lift')startRide();else nextArea()}
}

function motelUpdate(dt){
  const A=G.area;if(!A.motel||G.endless||G.training)return;
  MTM.fade=Math.max(0,MTM.fade-dt);
  if(A.elevator){rideUpdate(dt);return}
  if(A.sideroom){sideUpdate(dt);return}
  if(A.ambush&&!G.enemies.length&&G.wave<A.waves.length&&P.state!=='dead'){
    G.waveT-=dt;if(G.waveT<=0){if(!G.wave){word(P.x,P.y-200,'THEY WERE WAITING','#ff4d6a',38);shake=14;flash=.35;flashCol='#7a0010';sfx('horn')}spawnWave();G.waveT=1.1}
  }
  if(A.pits)pitUpdate(dt);
  for(const k of A.keys||[]){
    if(mtHas(k.id)||!(Math.abs(P.x-k.x)<42&&Math.abs(P.y-k.y)<70))continue;
    mtRun().keys.add(k.id);sfx('full');stars(k.x,k.y-46,16,'#ffe56b');word(P.x,P.y-150,k.tag?'ROOM '+k.id+' KEY':'GOT '+k.say+'!','#ffe56b',34);
    if(A.maze)mazeCheckpoint();else saveCheckpoint();
  }
  if(A.room&&wantsDoor(A.room.x,402)){
    if(mtHas(A.room.id))enterSide(A.room.id);
    else{sfx('error');word(P.x,P.y-165,'LOCKED. ROOM '+A.room.id+"'S KEY IS IN THE BACKROOM",'#fff',22)}
    return;
  }
  if(A.closet&&wantsDoor(A.closet.x,402)){enterSide('closet');return}

  if(A.style==='lobby')for(const p of A.plats)if(p.k==='mtDeskP'&&Math.abs(P.x-p.x)<90&&!MTM.dinged[p.x]){MTM.dinged[p.x]=1;note(1760,1.1,{type:'sine',v:.16,echo:.5});word(p.x-30*p.dw/100,p.y-34,'ding.','#ffd9a0',24)}
}

const mtWide=()=>Math.max(0,(W-G.area.w)/2);
const mtHash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};

const MT_LOOK={
  lobby:{wall:'mtDamask',dado:'mtQuilt',floor:'mtChecker',dim:.30},
  back:{wall:'mtDamaskBrown',dado:'mtMarbleDk',floor:'mtMarbleDk',dim:.48},
  ambush:{wall:'mtDamaskDeep',dado:'mtQuilt',floor:'mtChecker',dim:.52},
  f1:{wall:'mtDamask',dado:'mtMarbleDk',floor:'mtStarRed',dim:.38},
  f2:{wall:'mtDamaskGold',dado:'mtQuilt',floor:'mtStarRed',dim:.52},
  f3:{wall:'mtDamaskDeep',dado:'mtMarbleLt',floor:'mtStarRed',dim:.50},
  void:{floor:'mtStarRed'},
  master:{wall:'mtMarbleDk',dado:'mtStarPanel',floor:'mtMarbleDk',dim:.28},
  lift:{wall:'mtGoldBrush',dado:'mtQuilt',floor:'mtMarbleLt',dim:.22},
  r103:{wall:'mtDamask',dado:'mtStarRed',floor:'mtMarbleLt',dim:.42},
  r203:{wall:'mtDamaskBrown',dado:'mtCurtain',floor:'mtStarRed',dim:.46},
  r303:{wall:'mtCurtainRed',dado:'mtMarbleDk',floor:'mtChecker',dim:.55},
  r403:{wall:'mtDamaskGold',dado:'mtQuilt',floor:'mtChecker',dim:.40},
  rcloset:{wall:'mtMarbleDk',dado:'mtMarbleDk',floor:'mtChecker',dim:.62}
};

const mtStand=(k,x,y,h,al=1,sx=1)=>sprBase(k,x,y,h,al,sx);
function mtEyes(x,y,s,al,look){

  if(al<=0)return;X.save();X.globalAlpha*=al;
  for(const o of[-1,1]){X.fillStyle='#f6f0e8';X.beginPath();X.ellipse(x+o*s*1.5,y,s,s*.55,0,0,TAU);X.fill();X.fillStyle='#7a0d18';X.beginPath();X.arc(x+o*s*1.5+clamp(look[0],-1,1)*s*.42,y+clamp(look[1],-1,1)*s*.2,s*.34,0,TAU);X.fill()}
  X.restore();
}
const mtLook=(x,y)=>[(P.x-x)/220,(P.y-60-y)/160];
function mtNeon(x,base,h,broken){
  const w=mtStand('mtSign',x,base,h),t=G.time;

  const n=Math.floor(t*7),off=mtHash(n)>.78;
  if(off){const i=Math.floor(mtHash(n+3)*5),top=base-h;X.fillStyle='rgba(24,4,8,.72)';X.save();X.translate(x-w/2+w*(.2+i*.13),top+h*(.34-i*.027));X.rotate(-.17);X.fillRect(0,0,w*.12,h*.2);X.restore()}
  if(broken){X.save();X.font='26px "VT323",monospace';X.textAlign='center';X.fillStyle=Math.floor(t*3)%3?'#ff3048':'#5a1018';X.fillText('NO',x-w*.34,base-h*.29);X.restore()}
}
function mtRecess(x,base,w,h){
  if(mtFlat())return;
  X.fillStyle='rgba(12,1,6,.42)';X.fillRect(x-w/2-6,base-h-3,w+17,h+3);
  X.fillStyle='rgba(12,1,6,.22)';X.fillRect(x-w/2-10,base-h-7,w+25,h+7);
}
function mtDoorNum(x,base,h,k,num){
  const i=IMG[k];if(i&&i.width&&x)mtRecess(x,base,h*i.width/i.height,h);
  const w=mtStand(k,x,base,h);if(num===null)return;
  const py=base-h*.718;X.fillStyle=k==='mtDoor102'?'#c9a561':'#4b1016';X.fillRect(x-w*.17,py-h*.032,w*.34,h*.064);
  X.strokeStyle='#e0bd78';X.lineWidth=1;X.strokeRect(x-w*.17,py-h*.032,w*.34,h*.064);
  X.font=Math.round(h*.085)+'px "VT323",monospace';X.textAlign='center';X.fillStyle=k==='mtDoor102'?'#2c1608':'#ffe3a8';X.fillText(num,x,py+h*.028);
}

const MT_SHEET={};
function mtSheet(name,dim,wash,ox,oy,h){
  const i=IMG['tx_'+name];if(!i||!i.width)return false;
  const q=GFX.q,id=name+'|'+dim+'|'+wash+'|'+q+'|'+W;let S=MT_SHEET[id];
  if(!S){
    const hw=Math.max(4,Math.round(i.width*.8)),hh=Math.max(4,Math.round(i.height*.8)),pw=hw*2,ph=hh*2;
    const c=document.createElement('canvas');c.width=Math.ceil((W+pw)*q)+2;c.height=Math.ceil((H+ph)*q)+2;const g=c.getContext('2d',{alpha:false});
    g.scale(q,q);g.fillStyle='#22080d';g.fillRect(0,0,W+pw+4,H+ph+4);
    for(let x=0;x<W+pw+4;x+=hw)for(let y=0;y<H+ph+4;y+=hh){const fx=(x/hw)&1,fy=(y/hh)&1;g.save();g.translate(x+(fx?hw:0),y+(fy?hh:0));g.scale(fx?-1:1,fy?-1:1);g.drawImage(i,0,0,hw+.6,hh+.6);g.restore()}
    g.fillStyle=`rgba(16,3,9,${dim})`;g.fillRect(0,0,W+pw+4,H+ph+4);
    if(wash){g.fillStyle=wash;g.fillRect(0,0,W+pw+4,H+ph+4)}
    S=MT_SHEET[id]={c,pw,ph};
    const keys=Object.keys(MT_SHEET);if(keys.length>3)delete MT_SHEET[keys[0]];
  }
  const hh=Math.min(H,Math.ceil(h));if(hh<=0)return true;
  const sx=((-Math.round(ox)%S.pw)+S.pw)%S.pw,sy=((-Math.round(oy)%S.ph)+S.ph)%S.ph;
  X.drawImage(S.c,sx*q,sy*q,W*q,hh*q,0,0,W,hh);return true;
}
function drawMotelBack(cam,t){
  const A=G.area,cy=G.camY||0,base=(mtFlat()?FLOOR-6:mtDoorY()+4)+cy,ox=-cam+mtWide(),L=MT_LOOK[A.style]||MT_LOOK.lobby;
  if(A.voidf){mtVoidBack(cam,t,base);return}

  const breath=A.style==='f2';
  if(!mtSheet(L.wall,L.dim-.07-(breath?.07:0),A.maze?A.maze.back:null,ox,cy,base+8)){X.fillStyle='#22080d';X.fillRect(0,0,W,base+8)}
  if(breath){X.fillStyle=`rgba(16,3,9,${.07+Math.sin(t*1.3)*.07})`;X.fillRect(0,0,W,base+8)}
  if(!A.maze){
    texRect(L.dado,0,base-78,W,86,.55,1,ox,base-78);X.fillStyle='rgba(14,2,8,.34)';X.fillRect(0,base-78,W,86);
    texRect('mtGoldBrush',0,base-84,W,7,.4,1,ox,0);texRect('mtGoldBrush',0,base-4,W,6,.4,.8,ox,0);

    if(!GFX.fast)X.drawImage(layer('mtLamp',c=>{const g=c.createRadialGradient(150,150,10,150,150,150);g.addColorStop(0,'rgba(255,196,120,.26)');g.addColorStop(1,'rgba(255,170,100,0)');c.fillStyle=g;c.fillRect(0,0,300,300)},300,300),((ox+260)%620+620)%620-150,base-330);
    if(!mtFlat()&&!A.elevator){mtCeiling(L,ox,cy);mtPillars(ox,base,cy)}
    if(MT_DECO[A.style])MT_DECO[A.style](ox,base,t,A);else mtWall(ox,base,t,A);
  }

  X.drawImage(layer('mtCeil',c=>{const g=c.createLinearGradient(0,0,0,200);g.addColorStop(0,'rgba(5,0,4,.82)');g.addColorStop(1,'rgba(5,0,4,0)');c.fillStyle=g;c.fillRect(0,0,1,200)},1,200),0,0,W,200);
}

function mtRow(ox,every,from,fn){
  const A=G.area,n0=Math.max(0,Math.floor((-ox-260-from)/every));
  for(let n=n0;;n++){const wx=from+n*every,x=wx+ox;if(x>W+260||wx>A.w+40)break;if(x>-260)fn(x,wx,n)}
}

function mtCctv(x,wx,y){const flip=P.x<wx?1:-1,tilt=clamp((Math.abs(P.x-wx))/500,0,.5);spr('mtCam',x,y,62,flip*(.42-tilt)*-1,flip);if(Math.floor(G.time*1.4+wx)%2){X.fillStyle='#ff2030';X.fillRect(x-flip*14,y-14,4,4)}}

const MT_PIC={};
function mtPainting(x,wx,y,n){
  const s=MT_PIC[wx]||(MT_PIC[wx]={on:false,turn:0}),on=x>-60&&x<W+60;
  if(!on&&s.on)s.turn++;s.on=on;
  const v=(s.turn+n)%4;
  spr('mtPainting',x,y,104,v===1?.14:v===3?-.1:0,1,v===2?-1:1);
  if(s.turn>1&&v===0)mtEyes(x,y-6,5,.85,mtLook(wx,y));
}

const mtFlat=()=>!!(G.area.maze||G.area.voidf);
const mtDoorY=()=>mtFlat()?392:366;
const mtBackY=()=>mtDoorY()+8;
const MT_FLOOR_Y=405;
const MT_SEQ={
  lobby:['neon','pic','plant','winRed','mirror','rope','winArch','pic','cart','winSheer','mirror','plant','pic','winArch','rope','winRed','pic','cartB','mirror','winSheer','plant'],
  ambush:['door','neon','eyes','door','door','eyes','door','mirror','door','eyes','door'],
  f1:['door','pic','door','ext','winRed','door','exit','door','mirror','plant','door','pic','door','winSheer','door','exit','door','rope'],
  f2:['door','updoor','door','pic','door','winArch','updoor','door','plant','door','updoor','mirror','door','winArch'],
  f3:['tall','sky','tall','lag','tall','rollcart','tall','sky','lag','tall','winRed','tall','rollcart'],
  master:['winRed','pic','tyres','winArch','pic','bed','winRed','tyres','pic','winArch']
};
const MT_ART={winRed:'mtWinRed',winArch:'mtWinArch',winSheer:'mtWinSheer',mirror:'mtMirror',lag:'mtMirror',plant:'mtPlant',rope:'mtRope',cart:'mtCart',cartB:'mtCartB',rollcart:'mtCart',ext:'mtExting',exit:'mtExit',sky:'mtWinSheer',neon:'mtSign',door:'mtDoor101',tall:'mtDoor101',updoor:'mtDoor101',bed:'bed'};
const MT_H={winRed:196,winArch:196,winSheer:196,sky:210,mirror:140,lag:182,plant:136,rope:92,cart:148,cartB:148,rollcart:138,ext:72,exit:62,neon:236,door:178,updoor:150,bed:112};

const MT_NUM={ambush:n=>'00'+(n+1),void:n=>String(404+n)};

function mtNumber(A,out){
  const doors=out.filter(i=>i.t==='door'||i.t==='tall');
  const left=A.room?doors.filter(i=>i.x<A.room.x).length:0;
  doors.forEach((it,i)=>{it.num=MT_NUM[A.style]?MT_NUM[A.style](i):A.room?String(+A.room.id-left+i+(i>=left?1:0)).padStart(3,'0'):String(101+i)});
}
function mtWidth(t,h){
  if(t==='pic')return 126;if(t==='eyes')return 60;if(t==='tyres')return 80;
  const i=IMG[MT_ART[t]],w=i&&i.width?h*i.width/i.height:h*.6;
  return t==='rollcart'?w+70:w;
}

function mtTaken(A){
  const out=[];
  for(const p of A.plats){const w=p.k==='mtDeskP'?p.dw:p.w;out.push([p.x-w/2-14,p.x+w/2+14])}
  if(A.room)out.push([A.room.x-78,A.room.x+78]);
  if(A.closet)out.push([A.closet.x-62,A.closet.x+112]);
  const d=A.exit&&A.exitKind?A.exit:null;
  if(d)out.push([d.x-112,d.x+112]);
  return out.sort((a,b)=>a[0]-b[0]);
}
function mtLayout(A){
  if(A.decor)return A.decor;
  const seq=MT_SEQ[A.style];if(!seq)return [];
  if(!Object.values(MT_ART).every(k=>IMG[k]&&IMG[k].width))return [];
  const taken=mtTaken(A),out=[];let x=50,n=0,doors=0,neon=0,seed=A.style.length*7;
  for(let guard=0;x<A.w-60&&guard<400;guard++){
    let t=seq[n%seq.length];
    if(t==='neon'&&neon){n++;continue}
    let h=MT_H[t]||100;
    if(t==='tall'){h=188+Math.round(52*mtHash(doors+2))}
    const w=t==='tall'?h*mtWidth('door',178)/178:mtWidth(t,h);
    const hit=taken.find(([a,b])=>x+w>a&&x<b);
    if(hit){x=hit[1]+8;continue}
    if(x+w>A.w-24)break;
    const it={t,x:x+w/2,w,h,n:out.length};
    if(t==='door'||t==='tall'){it.k=(A.style==='f2'||A.style==='f3')&&doors%3===2?'mtDoor102':'mtDoor101';doors++}
    if(t==='neon')neon=1;
    out.push(it);
    x+=w+34+Math.round(mtHash(seed+out.length*3)*96);n++;
  }
  mtNumber(A,out);return A.decor=out;
}

function mtWindow(id,k,x,base,h,al=1){
  const w=mtStand(k,x,base,h,al),curt=k==='mtWinRed';
  blGlass(id,x-w*(curt?.2:.36),base-h*(curt?.8:.86),w*(curt?.4:.72),h*(curt?.68:.76),k==='mtWinSheer'?.72:1);
  return w;
}

function mtWall(ox,base,t,A){
  for(const it of mtLayout(A)){
    const x=it.x+ox,wx=it.x;if(x<-240||x>W+240)continue;
    const foot=mtDoorY()+(G.camY||0);
    switch(it.t){
      case'winRed':case'winArch':case'winSheer':mtWindow('w'+it.n,MT_ART[it.t],x,base-92,it.h);break;
      case'pic':mtPainting(x,wx,base-188,it.n);break;
      case'mirror':mtMirrorAt(x,wx,base-104+26*!mtFlat(),it.h,.95);break;
      case'lag':mtMirrorAt(x,wx,base-66,it.h);break;
      case'exit':mtStand('mtExit',x,base-196,it.h,.7+.3*(mtHash(Math.floor(G.time*5)+it.n)>.2));break;
      case'eyes':{const near=Math.abs(P.x-wx)<300;mtEyes(x,base-120-(it.n%3)*22,4.5,near?0:.7,mtLook(wx,base-120));break}
      case'updoor':{X.save();X.translate(x,0);X.scale(1,-1);mtStand('mtDoor101',0,-(base-330),150,.5);X.restore();mtEyes(x,base-262,4,.5+.5*Math.sin(t*.9+it.n),mtLook(wx,base-262));break}
      case'door':{
        mtDoorNum(x,foot,it.h,it.k,it.num);
        if(A.style==='f1'&&it.n%3===0){
          const open=clamp(1-(Math.abs(P.x-wx-20)-40)/150,0,1),gap=open*16;
          if(open>.02){X.fillStyle='#050003';X.fillRect(x+it.w*.38-gap,foot-it.h*.9,gap,it.h*.9);if(gap>9)mtEyes(x+it.w*.38-gap/2,foot-92,3,open,mtLook(wx,foot-92))}}
        break}
      case'tall':{const h=it.h+Math.sin(t*.7+it.n)*6;mtDoorNum(x,foot,h,it.k,it.num);break}
      case'sky':{
        const top=base-300,odd=it.n%2;X.save();X.beginPath();X.rect(x-46,top+34,92,168);X.clip();
        const g=X.createLinearGradient(0,top,0,top+200);g.addColorStop(0,odd?'#123a2c':'#08101f');g.addColorStop(1,odd?'#9cc86a':'#31507a');X.fillStyle=g;X.fillRect(x-50,top,100,210);
        X.fillStyle='#fff';for(let i=0;i<14;i++){const q=(mtHash(i+it.n*9)*180+t*(odd?-11:14))%180;X.fillRect(x-44+mtHash(i*3+it.n)*88,top+34+q,2,2)}
        X.restore();blGlass('s'+it.n,x-44,top+36,88,162,1);mtStand('mtWinSheer',x,base-92,210,.5);break}
    }
  }
  if(A.closet){const x=A.closet.x+ox,foot=mtDoorY()+(G.camY||0);mtDoorNum(x,foot,176,'mtDoor102',null);X.fillStyle='rgba(30,26,34,.5)';X.fillRect(x-32,foot-166,64,166);
    X.fillStyle='#2a2430';X.fillRect(x-32,foot-140,64,20);X.font='15px "VT323",monospace';X.textAlign='center';X.fillStyle='#e0d3bc';X.fillText('JANITOR',x,foot-125)}
}

function mtFloorDecor(){
  const A=G.area,BY=mtBackY(),lo=G.cam-mtWide()-260,hi=G.cam+W+260;
  if(A.closet)mtStand('jcSign',A.closet.x+72,BY+4,64);
  if(A.floor)return;
  for(const it of mtLayout(A)){
    if(it.x<lo||it.x>hi)continue;
    const t=it.t;
    if(t==='plant'||t==='rope'||t==='cart'||t==='cartB'||t==='ext'||t==='bed'||t==='rollcart'){
      const x=it.x+(t==='rollcart'?Math.sin(G.time*.7+it.n)*32:0);
      X.fillStyle='#12040a55';X.beginPath();X.ellipse(x,BY,(t==='rollcart'?it.w-70:it.w)*.46,5,0,0,TAU);X.fill();
      mtStand(MT_ART[t],x,BY+(t==='bed'?6:0),it.h*.96);
    }
    if(t==='neon')mtNeon(it.x,BY,194,A.style==='ambush');
    if(t==='tyres')for(let i=0;i<3;i++)spr('mtTyre',it.x+i*4-4,BY-9-i*19,62,0,1,.36);
  }
}
const MT_DECO={
  lift(){},
  r103(ox,base,t){

    const up=(k,x,h)=>{X.save();X.translate(x,base-318);X.scale(1,-1);mtStand(k,0,0,h);X.restore()};
    const set=[['mtChair',104],['mtPlant',118],['mtTable',78],['mtDesk',96]];
    mtRow(ox,250,190,(x,wx,n)=>{const [k,h]=set[n%4];if(Math.abs(wx-mtWinX(G.area))>118)up(k,x,h)});
    mtRow(ox,520,330,(x,wx,n)=>{if(mtClear(wx,62))spr('mtPainting',x,base-150,104,Math.PI+Math.sin(t+n)*.05)});
    mtSideWindow(ox,base);mtSideDoor(ox,'mtDoor101');
  },
  r203(ox,base,t){

    mtRow(ox,420,420,(x,wx,n)=>{if(mtClear(wx,66))mtPainting(x,wx,base-216,n)});
    mtSideWindow(ox,base);mtSideDoor(ox,'mtDoor102');
  },
  r303(ox,base,t){
    mtRow(ox,250,300,(x,wx)=>{if(mtClear(wx,54))mtMirrorAt(x,wx,base-62,214)});
    mtSideWindow(ox,base);mtSideDoor(ox,'mtDoor101');
  },
  r403(ox,base,t){
    mtRow(ox,420,240,(x,wx,n)=>{if(mtClear(wx,66))mtPainting(x,wx,base-268,n)});
    mtSideWindow(ox,base);mtSideDoor(ox,'mtDoor101');
  },
  rcloset(ox,base,t){

    for(const R_ of MT_RACKS){const x=R_.x+ox;if(x<-90||x>W+90)continue;
      for(const end of[-58,55]){X.fillStyle='#1c0b0c';X.fillRect(x+end,base-224,3,90)}
      R_.rows.forEach((row,n)=>{const y=base-(n?146:214);
        X.fillStyle='#10040655';X.fillRect(x-62,y+7,124,6);
        for(const[k,dx,h]of row)sprBase(k,x+dx,y+1,h,.94);
        texRect('mtGold',x-64,y,128,7,.4);X.fillStyle='rgba(30,10,6,.38)';X.fillRect(x-64,y,128,7)});
      for(const[k,dx,h]of R_.hang||[]){const y=base-139;X.fillStyle='#c9a45a';X.fillRect(x+dx-1,y,3,6);sprBase(k,x+dx,y+3+h,h,.94)}
    }

    X.fillStyle='#c9a45a';X.beginPath();X.arc(196+ox,base-137,2.5,0,TAU);X.fill();sprBase('jcTag',196+ox,base-90,50);
    mtSideDoor(ox,'mtDoor102');
  }
};

const MT_RACKS=[
  {x:432,rows:[[['jcBleach',-42,52],['jcGlass',-15,52],['jcDisinf',9,54],['jcSprayR',37,52]],[['jcTowels',-28,34],['jcRoll',30,46]]]},
  {x:762,rows:[[['jcDrain',-36,54],['jcPolish',-4,54],['jcSprayB',32,54]],[['jcAid',-30,42],['jcSponge',24,26]]],hang:[['jcGloves',30,50]]},
  {x:1064,rows:[[['jcCloths',-28,30],['jcRoll',22,46],['jcRoll',48,46]],[['jcTray',-30,28],['jcWand',30,24]]],hang:[['jcSqueegee',-24,40]]}
];

const MT_CLOSET_FLOOR=[['jcSign',214,66,22,5],['jcCart',322,108,48,6],['jcPail',448,44,22,6],['jcMop',596,92,62,5],
  ['jcBinBag',704,116,46,5],['jcDustpan',816,80,24,5],['jcLadder',944,104,46,6],['jcSign',1108,66,22,5]];

const mtWinX=A=>A.style==='r403'?420:Math.round(A.w*.5);

const mtClear=(wx,d)=>Math.abs(wx-G.area.doorX)>d+40&&Math.abs(wx-mtWinX(G.area))>d+60&&G.area.plats.every(p=>Math.abs(wx-p.x)>d+(p.w||p.dw)/2);
function mtSideWindow(ox,base){mtWindow('side','mtWinArch',mtWinX(G.area)+ox,base-92,196)}
function mtSideDoor(ox,k){mtDoorNum(G.area.doorX+ox,mtDoorY()+(G.camY||0),176,k,G.area.sideroom||null)}

function mtSideFloor(){
  const A=G.area,st=A.style,BY=mtBackY();
  const sh=(x,w)=>{X.fillStyle='#12040a55';X.beginPath();X.ellipse(x,BY+1,w,5,0,0,TAU);X.fill()};
  const each=(every,from,d,fn)=>{for(let n=0,x=from;x<A.w-30;x+=every,n++)if(Math.abs(x-A.doorX)>d&&x>G.cam-300&&x<G.cam+W+300)fn(x,n)};
  if(st==='r203')each(132,262,100,(x,n)=>{const f=P.x<x?-1:1,s=Math.abs(P.x-x)<70?0:1;sh(x,34);mtStand('mtChair',x,BY+6-(n%2)*8,92-(n%2)*14,n%2?.8:1,f*(s||1))});
  if(st==='r303')each(500,420,100,x=>{sh(x,24);mtStand('mtRoses',x,BY+4,92)});
  if(st==='r403'){sh(262,70);sh(1010,120);mtStand('mtChair',262,BY+14,214,.95);mtStand('bed',1010,BY+24,236)}
  if(st==='rcloset')for(const[k,x,h,w,dy]of MT_CLOSET_FLOOR){if(x<G.cam-200||x>G.cam+W+200)continue;sh(x,w);mtStand(k,x,BY+dy,h)}
}

function mtDoorLight(x,w,open){
  const pulse=.75+.25*Math.sin(G.time*2.6),y=mtDoorY();
  X.save();X.globalCompositeOperation='lighter';
  const col=open?'255,206,120':'210,40,56';
  X.fillStyle=`rgba(${col},${(open?.95:.6)*pulse})`;X.fillRect(x-w/2+5,y-3,w-10,3);
  const g=X.createLinearGradient(0,y-2,0,y+44);g.addColorStop(0,`rgba(${col},${(open?.5:.26)*pulse})`);g.addColorStop(1,`rgba(${col},0)`);
  X.fillStyle=g;X.beginPath();X.moveTo(x-w/2+6,y);X.lineTo(x+w/2-6,y);X.lineTo(x+w/2+24,y+44);X.lineTo(x-w/2-24,y+44);X.fill();
  if(open){X.fillStyle=`rgba(${col},${.5*pulse})`;X.fillRect(x+w*.36,y-166,3,163)}
  X.restore();
}

function mtMirrorAt(x,wx,base,h,al=1,floorY=402){
  const w=mtStand('mtMirror',x,base,h,al);if(!w||G.mode==='title')return w;
  const near=o=>Math.abs(o.x-wx)<190&&Math.abs(o.y-floorY)<230;
  const who=G.enemies.filter(e=>!e.dead&&!(e.spawnT>0)&&near(e)),me=near(P)&&P.state!=='dead';
  if(!who.length&&!me)return w;
  const gx=x-w*.35,gy=base-h*.9,gw=w*.7,gh=h*.8,k=clamp(h/200,.64,.9);
  const glass=()=>{const r=gw*.24;X.beginPath();X.moveTo(gx,gy+gh);X.lineTo(gx,gy+r);X.quadraticCurveTo(gx,gy,gx+gw/2,gy);X.quadraticCurveTo(gx+gw,gy,gx+gw,gy+r);X.lineTo(gx+gw,gy+gh);X.closePath()};
  X.save();glass();X.clip();X.globalAlpha*=Math.min(1,al+.25);
  const copy=(o,draw)=>{X.save();X.translate(x+(o.x-wx)*.42,base-h*.13-(floorY-o.y)*.7);X.scale(k,k);X.translate(-o.x,-o.y);draw();X.restore()};
  for(const e of who)copy(e,()=>drawEnemy(e));
  if(me)copy(P,drawPlayer);

  X.fillStyle='rgba(208,168,205,.13)';X.fillRect(gx,gy,gw,gh);
  X.fillStyle='rgba(255,240,250,.10)';X.beginPath();X.moveTo(gx,gy+gh*.52);X.lineTo(gx+gw,gy+gh*.2);X.lineTo(gx+gw,gy+gh*.34);X.lineTo(gx,gy+gh*.66);X.fill();
  X.restore();return w;
}

function mtVoidBack(cam,t,base){
  X.fillStyle='#020104';X.fillRect(0,0,W,H);
  const A=G.area,deep=clamp((P.x-1100)/3200,0,1),ox=-cam+mtWide();

  if(!A.decor){const taken=A.room?[[A.room.x-170,A.room.x+170]]:[],out=[];let x=230,n=0,d=0;
    while(x<A.w-80){const hit=taken.find(([a,b])=>x+60>a&&x-60<b);if(hit){x=hit[1]+70;continue}
      out.push(n%3===2?{x,n,win:1}:{x,n,d:d++});x+=290+Math.round(mtHash(n+11)*130);n++}
    A.decor=out}
  for(const it of A.decor){const wx=it.x,x=wx+ox,n=it.n;if(x<-170||x>W+170)continue;
    if(it.win)mtWindow('v'+n,'mtWinArch',x,base-130+Math.sin(t*.6+n*2)*8,180,.9);
    else if(wx<1500)mtDoorNum(x,mtDoorY()+(G.camY||0),176,'mtDoor101',MT_NUM.void(it.d));
    else if(wx<3000){X.save();X.translate(x,base-120-Math.sin(t*.8+n)*14-(wx-1500)*.05);X.rotate(Math.sin(n*5)*.5+Math.sin(t*.4+n)*.08);X.globalAlpha=clamp(1.1-(wx-1500)/1600,.15,.8);mtDoorNum(0,86,170,n%2?'mtDoor102':'mtDoor101',MT_NUM.void(it.d));X.restore()}
  }
  const N=GFX.fast?26:44;
  for(let i=0;i<N;i++){
    const wake=mtHash(i*5+1);if(wake>.16+deep*.95)continue;
    const depth=.25+mtHash(i*7)*.35,span=W+300,x=((mtHash(i*13)*4000-cam*depth)%span+span)%span-150,y=26+mtHash(i*17)*(Math.max(150,base-150));
    const blink=Math.abs(Math.sin(t*(.5+mtHash(i)*.7)+i*9))<.08?0:1,s=3+depth*(7+deep*13);
    const wx=x-ox;
    if(i%11===3&&deep>.35)spr('eye',x,y,40+deep*70,0,1,blink?1:.08,.34+deep*.4);
    else mtEyes(x,y,s,blink*clamp((.16+deep*.95-wake)*5,0,1)*(.35+depth),mtLook(wx,y));
  }

  if(deep>.72){const a=(deep-.72)/.28,y=base-250;spr('eye',W/2,y,260+a*170,0,1,Math.abs(Math.sin(t*.6))<.07?.1:1,a*.72);
    const lx=clamp((P.x-cam+mtWide()-W/2)/300,-1,1)*(22+a*18);X.fillStyle=`rgba(0,0,0,${a*.8})`;X.beginPath();X.arc(W/2+lx,y+4,17+a*15,0,TAU);X.fill()}
}

const MT_PERSP={};
function mtPlane(id,y0,y1,sOf,vOf,paint){
  const q=GFX.q,key=id+'|'+q+'|'+W;let S=MT_PERSP[key];
  if(!S){
    const T=paint();if(!T)return null;
    const tw=T.c.width,th=T.c.height/2,step=3,n=Math.ceil((y1-y0)/step),rows=[];let maxP=0;
    for(let i=0;i<n;i++){const s=sOf(y0+i*step+step/2);rows.push({y:y0+i*step,s,P:tw*s});maxP=Math.max(maxP,tw*s)}
    const rh=Math.ceil(step*q)+1,c=document.createElement('canvas');c.width=Math.ceil((W+maxP)*q)+4;c.height=n*rh;const g=c.getContext('2d');
    rows.forEach((r,i)=>{const a=vOf(r.y),b=vOf(r.y+step),v0=((Math.min(a,b)%th)+th)%th,dv=clamp(Math.abs(b-a),1,th);
      for(let x=0;x<W+r.P+4;x+=r.P)g.drawImage(T.c,0,v0,tw,dv,x*q,i*rh,r.P*q+1,rh)});
    S=MT_PERSP[key]={c,rows,rh,step,q};
    const keys=Object.keys(MT_PERSP);if(keys.length>6)delete MT_PERSP[keys[0]];
  }
  return S;
}
function mtPlaneDraw(S,ox){
  const q=S.q,mid=W/2-ox;
  S.rows.forEach((r,i)=>{const sx=(((mid*r.s-W/2)%r.P)+r.P)%r.P;X.drawImage(S.c,sx*q,i*S.rh,W*q,S.rh-1,0,r.y,W,S.step+.6)});
}

function mtTile(name,scale,extra){
  const i=IMG['tx_'+name];if(!i||!i.width)return null;
  const w=Math.round(i.width*scale),h=Math.round(i.height*scale),c=document.createElement('canvas');c.width=w*2;c.height=h*4;const g=c.getContext('2d');
  for(let a=0;a<2;a++)for(let b=0;b<4;b++){g.save();g.translate(a*w+(a&1?w:0),b*h+(b&1?h:0));g.scale(a&1?-1:1,b&1?-1:1);g.drawImage(i,0,0,w+.6,h+.6);g.restore()}
  if(extra)extra(g,w*2,h*2);return {c};
}
const mtFloorS=y=>(y-42)/360;
function mtHallFloor(L,ox){
  const top=mtDoorY()-1;
  const S=mtPlane('floor|'+L.floor,top,501,mtFloorS,y=>-760/mtFloorS(y),()=>mtTile(L.floor,.5));
  if(!S){X.fillStyle='#45121a';X.fillRect(0,top,W,H);return}
  mtPlaneDraw(S,ox);

  X.drawImage(layer('mtFloorShade',c=>{const g=c.createLinearGradient(0,0,0,140),at=(y,a)=>g.addColorStop(y/140,`rgba(14,1,7,${a})`);at(0,.72);at(9,.34);at(26,.05);at(48,0);at(80,.2);at(140,.62);c.fillStyle=g;c.fillRect(0,0,1,140)},1,140),0,top,W,140);

  if(!GFX.fast){X.save();X.globalCompositeOperation='lighter';
    const pool=layer('mtPool',c=>{const g=c.createRadialGradient(150,150,4,150,150,150);g.addColorStop(0,'rgba(255,184,112,.2)');g.addColorStop(1,'rgba(255,160,90,0)');c.fillStyle=g;c.fillRect(0,0,300,300)},300,300);
    for(let x=((ox+260)%620+620)%620-620;x<W+200;x+=620)X.drawImage(pool,x-165,top-14,330,78);
    X.restore()}
}
const mtCeilS=y=>.9+(74-y)*.0042;
function mtCeiling(L,ox,cy){
  const al=clamp(1-cy/150,0,1);if(al<=0)return;
  const S=mtPlane('ceil|'+L.wall,-12,66,mtCeilS,y=>620/mtCeilS(y),()=>mtTile(L.wall,.5,(g,w,h)=>{
    g.fillStyle='rgba(8,0,5,.58)';g.fillRect(0,0,w,h*2);
    const gold=IMG.tx_mtGoldBrush;if(gold&&gold.width){g.globalAlpha=.55;g.drawImage(gold,0,0,gold.width,gold.height,0,0,7,h*2);for(let y=0;y<h*2;y+=h/2)g.drawImage(gold,0,0,gold.width,gold.height,0,y,w,6);g.globalAlpha=1}}));
  if(!S)return;
  X.save();X.translate(0,cy);X.globalAlpha=al;mtPlaneDraw(S,ox);
  X.drawImage(layer('mtCeilShade',c=>{const g=c.createLinearGradient(0,0,0,80);g.addColorStop(0,'rgba(4,0,3,.62)');g.addColorStop(1,'rgba(4,0,3,.12)');c.fillStyle=g;c.fillRect(0,0,1,80)},1,80),0,-12,W,78);

  const i=IMG.mtCornice;
  if(i&&i.width){const w=Math.round(20*i.width/i.height),strip=layer('mtCorniceRun'+W,c=>{for(let n=0,x=0;x<W+w*3;x+=w,n++){c.save();c.translate(x+(n&1?w:0),0);c.scale(n&1?-1:1,1);c.drawImage(i,0,0,w+.6,20);c.restore()}},W+w*3,20);
    X.drawImage(strip,(((ox%(w*2))+w*2)%(w*2))-w*2,62);
    X.fillStyle='rgba(10,0,5,.42)';X.fillRect(0,82,W,7);X.fillStyle='rgba(10,0,5,.2)';X.fillRect(0,89,W,7)}
  X.restore();
}

function mtPillarSpots(){
  const A=G.area;if(A.pillars)return A.pillars;
  const out=[];
  if(A.sideroom||A.style[0]==='r'){

    const hung={r103:[330,520,70],r203:[420,420,70],r303:[300,250,62],r403:[240,420,70]}[A.style],busy=[];
    if(hung)for(let x=hung[0];x<A.w+40;x+=hung[1])if(mtClear(x,hung[2]-8))busy.push([x,hung[2]]);
    if(A.style==='rcloset')for(const r of MT_RACKS)busy.push([r.x,66]);
    let last=-999;for(let x=190;x<A.w-50;x+=5)if(x-last>=300&&mtClear(x,24)&&busy.every(([c,d])=>Math.abs(x-c)>d+22)){out.push(x);last=x}
  }
  else{
    const L_=mtLayout(A);if(!L_.length)return out;
    const used=[...L_.map(i=>[i.x-i.w/2,i.x+i.w/2])];
    if(A.room)used.push([A.room.x-60,A.room.x+60]);if(A.closet)used.push([A.closet.x-56,A.closet.x+56]);if(A.exit&&A.exitKind)used.push([A.exit.x-96,A.exit.x+96]);
    used.sort((a,b)=>a[0]-b[0]);
    let end=0,last=-999;
    for(const [a,b] of used){const mid=(end+a)/2;if(a-end>=38&&mid-last>=330&&mid>30){out.push(Math.round(mid));last=mid}end=Math.max(end,b)}
    if(A.w-end>=60&&A.w-40-last>=330)out.push(A.w-40);
  }
  return A.pillars=out;
}
function mtPillars(ox,base,cy){
  const p=IMG.mtPilaster,cap=IMG.mtCapital;if(!p||!p.width||!cap||!cap.width)return;
  const art=layer('mtPillar',c=>{
    let g=c.createLinearGradient(30,0,62,0);g.addColorStop(0,'rgba(10,0,5,.55)');g.addColorStop(1,'rgba(10,0,5,0)');c.fillStyle=g;c.fillRect(30,6,32,300);
    c.drawImage(p,13,0,28,306);
    g=c.createLinearGradient(13,0,41,0);g.addColorStop(0,'rgba(20,2,8,.5)');g.addColorStop(.38,'rgba(20,2,8,.05)');g.addColorStop(1,'rgba(20,2,8,.56)');c.fillStyle=g;c.fillRect(13,0,28,306);
    c.drawImage(cap,3,286,48,20);c.fillStyle='rgba(18,1,7,.3)';c.fillRect(3,286,48,20)},62,306);

  const top=cy>0?-12:64,under=clamp(1-cy/150,0,1);
  for(const wx of mtPillarSpots()){const x=wx+ox;if(x<-70||x>W+70)continue;X.drawImage(art,x-27,top,62,base-top);
    if(under>0){X.globalAlpha=under;X.drawImage(cap,x-24,64+cy+16,48,13);X.globalAlpha=1}}
}

function mtLight(){
  if(!isMt()||mtFlat())return;
  X.drawImage(layer('mtVig'+W,c=>{const g=c.createRadialGradient(W/2,H*.56,H*.34,W/2,H*.56,W*.62);g.addColorStop(0,'rgba(20,0,8,0)');g.addColorStop(1,'rgba(20,0,8,.46)');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='rgba(150,40,34,.075)';c.fillRect(0,0,W,H)},W,H),0,0);
}

function drawMotelGround(cam){
  const A=G.area,L=MT_LOOK[A.style]||MT_LOOK.lobby,top=FLOOR-12,h=H-top+14,ox=-cam+mtWide();
  if(!mtFlat()&&!A.floor){mtHallFloor(L,ox);return}
  const slab=(a,b,shake_)=>{
    const x=a+ox+(shake_?R(-2.5,2.5):0),w=b-a,y=top+(shake_?R(-1.5,2.5):0);if(x>W+60||x+w<-60)return;
    X.fillStyle='#45121a';X.fillRect(x,y,w,A.floor?46:h);
    const p=texPat(L.floor,.5,.3,ox,y);if(p){X.fillStyle=p;X.fillRect(x,y,w,A.floor?30:h)}
    X.drawImage(layer('mtShade',c=>{const g=c.createLinearGradient(0,0,0,100);g.addColorStop(0,'rgba(12,2,8,.05)');g.addColorStop(1,'rgba(12,2,8,.66)');c.fillStyle=g;c.fillRect(0,0,1,100)},1,100),x,y,w,A.floor?46:h);
    texRect('mtGoldBrush',x,y,w,4,.4,1,ox,0);
    if(A.floor){
      X.fillStyle='#14040a';X.beginPath();X.moveTo(x,y+44);for(let i=0;i<=w;i+=26)X.lineTo(x+i,y+50+mtHash(a+i)*30),X.lineTo(Math.min(x+w,x+i+13),y+44);X.lineTo(x+w,y+44);X.fill();
      texRect('mtGoldBrush',x,y,4,40,.4,.8);texRect('mtGoldBrush',x+w-4,y,4,40,.4,.8)}
  };
  if(!A.floor){slab(mtWide()?0-300:cam-60,cam+W+60,false);return}
  for(const [a,b] of A.floor)slab(a,b,false);
  for(const c of A.tiles_||[]){
    if(c.gone>0){if(c.gone<.5)X.globalAlpha=.35;else continue;slab(c.a,c.b,false);X.globalAlpha=1;continue}
    slab(c.a,c.b,c.t>=0);
    X.strokeStyle='#0a0206';X.lineWidth=2;X.beginPath();for(let x=c.a+18;x<c.b-6;x+=24){X.moveTo(x+ox,top);X.lineTo(x+ox-7,top+16);X.lineTo(x+ox+4,top+30)}X.stroke();
  }
}

function drawMotelPlat(p){
  const l=p.x-p.w/2;
  if(p.k==='mtDeskP'){
    X.fillStyle='#14061f40';X.beginPath();X.ellipse(p.x,406,p.dw*.55,7,0,0,TAU);X.fill();
    const i=IMG.mtDesk;if(i&&i.width){const h=p.dw*i.height/i.width;X.drawImage(i,p.x-p.dw/2,406-h,p.dw,h)}
    return;
  }
  if(p.k==='mtTableP'){
    X.fillStyle='#14061f40';X.beginPath();X.ellipse(p.x,406,p.w*.4,6,0,0,TAU);X.fill();
    const i=IMG.mtTable;if(i&&i.width){const h=p.th+10,w=p.w+14;X.drawImage(i,p.x-w/2,406-h,w,h)}
    if(G.area.style==='lobby'||G.area.style==='f1')mtStand('mtRoses',p.x+p.w*.24,p.y+6,44);
    return;
  }

  if(G.area.maze){X.strokeStyle='#8b6a30';X.lineWidth=3;X.beginPath();for(const o of[-.38,.38]){X.moveTo(p.x+o*p.w,p.y);X.lineTo(p.x+o*p.w,p.y-150+30)}X.stroke()}
  else if(G.area.voidf){X.strokeStyle='#8b6a30';X.lineWidth=3;X.beginPath();for(const o of[-.38,.38]){X.moveTo(p.x+o*p.w,p.y);X.lineTo(p.x+o*p.w*1.1,-400)}X.stroke()}
  else{X.fillStyle='#14041033';X.fillRect(l+6,p.y+10,p.w,22);X.strokeStyle='#a07c38';X.lineWidth=5;X.lineCap='round';X.beginPath();
    for(const o of[-.34,.34]){const x=p.x+o*p.w;X.moveTo(x,p.y+12);X.lineTo(x,p.y+38);X.moveTo(x,p.y+36);X.quadraticCurveTo(x+o*8,p.y+14,x+o*p.w*.28,p.y+12)}X.stroke();X.lineCap='butt'}
  if(!texRect('mtStarPanel',l,p.y,p.w,15,.35,1,l,p.y)){X.fillStyle='#7a1c24';X.fillRect(l,p.y,p.w,15)}
  texRect('mtGoldBrush',l-3,p.y-1,p.w+6,5,.4);texRect('mtGoldBrush',l,p.y+13,p.w,3,.4,.75);
}

function mtKeyDraw(k){
  const bob=Math.sin(G.time*3.4+k.x)*6,y=k.y-46+bob;
  X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(k.x,y,3,k.x,y,50);g.addColorStop(0,'rgba(255,226,140,.7)');g.addColorStop(1,'rgba(255,200,90,0)');X.fillStyle=g;X.fillRect(k.x-50,y-50,100,100);X.restore();
  if(k.tag){spr('mtKeyTag',k.x,y,28,Math.sin(G.time*2+k.x)*.18);X.fillStyle='#5a0f18';X.fillRect(k.x-11,y+2,22,16);X.font='18px "VT323",monospace';X.textAlign='center';X.fillStyle='#ffe3a8';X.fillText(k.id,k.x,y+16)}
  else if(k.pass){
    X.save();X.translate(k.x,y);X.rotate(Math.sin(G.time*2)*.14);X.fillStyle='#7c141f';X.fillRect(-23,-15,46,30);X.strokeStyle='#f0cd83';X.lineWidth=2;X.strokeRect(-23,-15,46,30);spr('mtStar',-11,0,13);X.font='15px "VT323",monospace';X.textAlign='center';X.fillStyle='#ffe3a8';X.fillText('LIFT',8,5);X.restore()}
  else spr(k.spr,k.x,y,24,.3+Math.sin(G.time*2)*.12);
}
function mtLiftDoors(x,base,openK,floorNo){
  const w=132,h=190;X.save();
  texRect('mtGoldBrush',x-w/2-10,base-h-30,w+20,h+30,.5);X.fillStyle='#120308';X.fillRect(x-w/2,base-h,w,h);
  if(openK>0){X.fillStyle=`rgba(255,214,150,${openK*.55})`;X.fillRect(x-w/2,base-h,w,h)}
  X.beginPath();X.rect(x-w/2,base-h,w,h);X.clip();
  for(const s of[-1,1]){const dx=x+s*(w/4+openK*w*.48);texRect('mtQuilt',dx-w/4,base-h,w/2,h,.5,1,dx,0);X.strokeStyle='#e0bd78';X.lineWidth=3;X.strokeRect(dx-w/4+4,base-h+5,w/2-8,h-10)}
  X.restore();
  if(openK<.2)spr('mtStar',x,base-h*.56,34);
  X.fillStyle='#16040a';X.fillRect(x-30,base-h-26,60,20);X.font='19px "VT323",monospace';X.textAlign='center';X.fillStyle='#ffb347';X.fillText(floorNo,x,base-h-11);
}
function mtDrawExit(){
  const A=G.area,d=exitAt();if(!d||G.won)return;
  const locked=A.needKey&&!mtHas(A.needKey),open=G.cleared&&!locked;
  if(open){X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(d.x,d.y-90,10,d.x,d.y-90,140);g.addColorStop(0,'rgba(255,220,170,.5)');g.addColorStop(1,'rgba(255,200,150,0)');X.fillStyle=g;X.fillRect(d.x-140,d.y-230,280,280);X.restore()}
  if(A.exitKind==='lift')mtLiftDoors(d.x,mtDoorY(),0,A.style==='ambush'?'L':String(G.areaI-2));
  else if(A.exitKind==='master'){mtStand('mtDoorStar',d.x-36,mtDoorY(),206);mtStand('mtDoorStar',d.x+36,mtDoorY(),206)}
  else{mtStand('mtDoorStar',d.x,mtDoorY()+(d.y-402),178);spr('mtStaff',d.x,d.y-112+(mtDoorY()-392),66)}
  if(locked&&A.exitKind!=='lift')spr('mtKey',d.x+(A.exitKind==='master'?0:20),d.y-56+(mtDoorY()-392),15,.2,1,1,.8);
  if(Math.abs(P.x-d.x)<180&&Math.abs(P.y-d.y)<140)doorLabel(d.x,d.y-(mtFlat()?150:176),!G.cleared?'beat '+Math.max(0,A.need-(G.kc||0))+' more':locked?'locked':A.exitKind==='lift'?'^ to call the lift':'^ to enter',open?'#fff':'#ffb3e6',open);
  else if(A.maze)doorLabel(d.x,d.y-210,'STAFF ONLY',open?'#8dffb0':'#cfd4ff');
}

function drawMotelMid(){
  const A=G.area;if(!A.motel)return;
  if(!A.maze){mtFloorDecor();if(A.sideroom||A.style[0]==='r')mtSideFloor()}
  if(G.endless||G.training)return;
  if(A.sideroom)mtDoorLight(A.doorX,86,!(SIDES[A.sideroom].boss&&!A.cleared_));
  if(A.closet)mtDoorLight(A.closet.x,84,true);
  if(A.room){const x=A.room.x,done=mtRun().rooms.has(A.room.id);
    if(A.voidf){texRect('mtDamask',x-62,mtDoorY()-204,124,206,.6);X.fillStyle='rgba(10,0,6,.35)';X.fillRect(x-62,mtDoorY()-204,124,206)}
    mtDoorNum(x,mtDoorY(),178,'mtDoor101',A.room.id);mtDoorLight(x,88,mtHas(A.room.id));
    if(done)spr('mtStar',x,mtDoorY()-192,26);
    if(Math.abs(P.x-x)<150&&Math.abs(P.y-402)<120)doorLabel(x,mtDoorY()-190,mtHas(A.room.id)?(done?'checked ★  ^ to go back in':'^ to enter'):'locked · needs the '+A.room.id+' key',mtHas(A.room.id)?'#fff':'#ffb3e6',mtHas(A.room.id));
  }
  if(A.closet&&Math.abs(P.x-A.closet.x)<80&&P.y>330)doorLabel(A.closet.x,mtDoorY()-186,mtRun().janitor?'he went home ★':'^ ???','#cbbfa8',true);
  if(A.sideroom&&Math.abs(P.x-A.doorX)<110)doorLabel(A.doorX,mtDoorY()-184,SIDES[A.sideroom].boss&&!A.cleared_?"won't open":'^ to leave','#fff');
  if(A.elevator){
    const r=G.ride,t=r?r.t:-1,closed=t<0?1:1-ease(clamp(t/.7,0,1)),openK=t>3.1?ease(clamp((t-3.1)/.6,0,1)):closed;
    const shown=t<1?A.floorNo-1:t<2.6?A.floorNo-1+Math.min(1,Math.floor((t-1)/.8)):A.floorNo;
    const dx=Math.round(A.w*.33);
    texRect('mtGoldBrush',0,376-96,A.w,9,.4);
    for(const x of[A.w*.12,A.w*.9])mtMirrorAt(x,x,376-104,170,1,402);
    mtLiftDoors(dx,mtDoorY(),openK,shown<=0?'L':String(shown));
    const px=A.panelX;texRect('mtGoldBrush',px-24,382-168,48,88,.4);X.strokeStyle='#4a2c10';X.lineWidth=2;X.strokeRect(px-24,382-168,48,88);
    for(let i=0;i<6;i++){const n=['4','3','2','1','L','◇'][i],bx=px-11+(i%2)*22,by=382-152+Math.floor(i/2)*26,lit=t>=0&&n===String(A.floorNo);X.fillStyle=lit?'#ffcf6a':'#3a1206';X.beginPath();X.arc(bx,by,9,0,TAU);X.fill();X.font='15px "VT323",monospace';X.textAlign='center';X.fillStyle=lit?'#3a1206':'#ffdf9c';X.fillText(n,bx,by+5)}
    if(t<0&&Math.abs(P.x-px)<200)doorLabel(px,372-190,'^ to go up','#fff',Math.abs(P.x-px)<46);
  }
  for(const k of A.keys||[])if(!mtHas(k.id))mtKeyDraw(k);
}

const MZ_SEQ=['rack','mtPainting','rack','sign','mtMirror','rack','mtPainting','mtMirror'],MZ_W={rack:132,mtPainting:150,sign:80,mtMirror:76};
function mtMazeLayout(){
  const A=G.area,T=A.maze;if(A.decor)return A.decor;
  const out=[];
  for(let k=0;k<3;k++){
    const taken=[...(T.walls[k]||[]).map(x=>[x-40,x+40]),...(A.walls||[]).filter(w=>w.k===k).map(w=>[w.x-w.w/2-24,w.x+w.w/2+24]),
      ...A.plats.filter(p=>p.y<MZ_Y[k]&&p.y>MZ_Y[k]-270).map(p=>[p.x-p.w/2-20,p.x+p.w/2+20]),
      ...(T.holes[k]||[]).map(x=>[x-90,x+90]),...(k<2&&T.holes[k+1]?T.holes[k+1].map(x=>[x-90,x+90]):[])];
    let x=220+k*70,n=k*3,m=0;
    for(let guard=0;x<A.w-90&&guard<200;guard++){
      const t=MZ_SEQ[n%MZ_SEQ.length],w=MZ_W[t],hit=taken.find(([a,b])=>x+w>a&&x<b);
      if(hit){x=hit[1]+10;continue}
      if(x+w>A.w-90)break;
      out.push({t,k,x:x+w/2,n:m++});x+=w+60+Math.round(mtHash(k*31+m*7)*150);n++;
    }
  }
  return A.decor=out;
}
function mtMazeDecor(){
  const x0=G.cam-120,x1=G.cam+W+120;
  for(const it of mtMazeLayout()){
    const {t,k,x,n}=it;if(x<x0||x>x1)continue;
    if(t==='rack'){
      const y=MZ_Y[k]-196,seen=(x-P.x)*P.face>0,sway=Math.sin(G.time*1.4+n+k*2)*.07;
      texRect('mtGold',x-62,y-4,124,5,.4);
      for(let i=0;i<3;i++){const kk=['mtCoat','mtVest','mtMaid'][(n+i+k)%3],hx=x-40+i*40;
        spr('mtHanger',hx,y+10,40,sway);const im=IMG[kk],w=44,h=im&&im.width?w*im.height/im.width:60;spr(kk,hx+Math.sin(sway)*h*.4,y+12+h/2,w,sway,seen?1:-1,1,.88);
        if(!seen&&i===1&&n%2)mtEyes(hx,y+2,3.5,.8,mtLook(hx,y))}
    }else if(t==='sign')mtStand('mtStaff',x,MZ_Y[k]-150,34,.8);
    else if(t==='mtMirror')mtMirrorAt(x,x,MZ_Y[k]-104,128,k?.62:.42,MZ_Y[k]);
    else mtStand(t,x,MZ_Y[k]-104,112,k?.62:.42);
  }
}
const mtCctvWorld=(x,y)=>mtCctv(x,x,y);

function motelOverlay(){
  const A=G.area;if(!isMt())return;
  if(A.elevator&&G.ride&&G.ride.t>3.2){X.fillStyle=`rgba(0,0,0,${clamp((G.ride.t-3.2)/.7,0,1)})`;X.fillRect(0,0,W,H)}
  if(MTM.fade>0){X.fillStyle=`rgba(0,0,0,${clamp(MTM.fade,0,1)})`;X.fillRect(0,0,W,H)}
}
function motelHUD(){
  const A=G.area;if(!isMt()||G.won)return;
  const y=G.enemies.some(e=>e.d.boss)?154:172;
  const have=ROOM_IDS.filter(r=>mtHas(r));
  if(G.areaI>0){
    let s=(mtHas('main')?'main key ✓':'')+(have.length?'  rooms: '+have.join(' '):'');
    if(A.needKey&&A.needKey.startsWith('pass'))s=(mtHas(A.needKey)?'lift pass ✓':'lift pass: find it')+(s?'  ·  '+s:'');
    if(s)txt(s.trim(),W-12,y,17,'#ffe3a8','right');
  }else if(A.needKey)txt(mtHas('back')?'backroom key ✓':'find the backroom key',W-12,y,17,'#ffe3a8','right');
}

Object.assign(ETYPE,{
 bellhop:{hp:78,w:70,h:152,spd:125,weight:1,col:'#ff6a5a',motel:1},
 maid:{hp:62,w:70,h:140,spd:150,weight:.82,col:'#ffd9d0',motel:1},
 concierge:{hp:95,w:66,h:162,spd:70,weight:1.08,col:'#ffc46a',motel:1},
 lugg:{hp:120,w:104,h:142,spd:70,weight:1.4,armor:46,col:'#e8b45a',motel:1},
 watcher:{hp:42,w:64,h:54,spd:95,weight:.7,fly:1,hover:195,col:'#ff3048',motel:1},
 janitor:{hp:1250,w:100,h:204,spd:135,weight:1.5,boss:1,title:'THE JANITOR',col:'#b8d0c0',motel:1},
 bucket:{hp:999999,w:66,h:60,spd:210,weight:.8,prop:1,col:'#ffd23a',motel:1},
 rich:{hp:1700,w:104,h:214,spd:120,weight:1.6,boss:1,title:'RICH MURDERER',col:'#fff2b0',motel:1},
 tyre:{hp:999999,w:70,h:70,spd:0,weight:.7,prop:1,col:'#bbb',motel:1}
});

function mtDye(name,from,col){
  if(IMG[name])return name;const i=IMG[from];if(!i||!i.width)return from;
  const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');
  x.drawImage(i,0,0);x.globalCompositeOperation='multiply';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='destination-in';x.drawImage(i,0,0);
  IMG[name]=c;return name;
}
const aspect=k=>{const i=IMG[k];return i&&i.width?i.height/i.width:1};

function motelParts(e){
  const t=e.t,a=e.at,hurt=e.stun>0,s=Math.sin,walk=Math.abs(e.vx)>20&&!hurt&&!e.air,w=t*10;
  const wind=e.ai==='wind',hit=e.ai==='strike';
  const legs=(kl,kr,lw,y,dx=14)=>[[kl,-dx+(walk?Math.cos(w)*12:0)+(hurt?-6:0),y-(walk?Math.max(0,s(w))*10:0),lw,hurt?.5:walk?s(w)*.3:0],[kr,dx-(walk?Math.cos(w)*12:0)+(hurt?8:0),y-(walk?Math.max(0,-s(w))*10:0),lw,hurt?-.5:walk?-s(w)*.3:0]];
  const gl=mtDye('mtGlove','handB','#7d6d68'),gr=mtDye('mtGloveF','handF','#7d6d68');

  const up=(k,x,bottom,wd,r=0,m=1)=>[k,x,bottom-wd*aspect(k)/2,wd,r,m];
  switch(e.type){
    case'bellhop':{
      let lean=s(t*2.6)*.04,hf=[40,-84,.5],hb=[-40,-86,-.3];
      if(wind){lean=-.2;hf=[-34+R(-2,2),-142,-1.6]}if(hit){lean=.18;hf=[58,-96,.4]}if(hurt){lean=-.34;hf=[44,-126,-1.2];hb=[-48,-120,1.2]}
      const bob=s(t*3)*3;
      return[[gl,hb[0],hb[1],28,hb[2]],...legs('dLegL','dLegR',27,-32),up('mtCoat',lean*40,-48+bob*.4,74,lean),
        ['mtCap',lean*110+s(t*1.9)*3,-152+bob+(wind?-8:0),44,lean+s(t*1.3)*.12],[gr,hf[0],hf[1],32,hf[2]]];
    }
    case'maid':{
      const spin=hit&&e.atk==='spin',flap=spin?Math.cos(a*38):1,bob=s(t*3.4)*4;
      let hf=[38,-82,.7],hb=[-38,-84,-.5];
      if(wind){hf=[26+R(-2,2),-126,-1];hb=[-30,-126,1]}if(spin){hf=[Math.cos(a*38)*58,-92,Math.cos(a*38)];hb=[-hf[0],-92,-hf[2]]}if(hurt){hf=[46,-128,-1.3];hb=[-46,-124,1.3]}
      return[[gl,hb[0],hb[1]+bob,24,hb[2]],...legs('dLegL','dLegR',22,-22,10),up('mtMaid',0,-17+bob*.6,76+(spin?18:0),hurt?-.3:walk?s(w)*.06:0,flap<0?-1:1),[gr,hf[0],hf[1]+bob,27,hf[2]]];
    }
    case'concierge':{
      let lean=s(t*1.6)*.03,hf=[34,-92,.2],hb=[-38,-86,-.3],bell=[0,-148,0];
      if(wind){hf=[6+R(-2,2),-176,-1.2];bell=[R(-3,3),-150,R(-.2,.2)]}if(hit){hf=e.atk==='ring'?[2,-158,.9]:[62,-110,.2];bell=[0,-146,s(a*50)*.3]}if(hurt){lean=-.3;bell=[-16,-142,-.7];hf=[44,-128,-1.2]}
      return[[gl,hb[0],hb[1],27,hb[2]],...legs('dLegL','dLegR',26,-34),up('mtVest',lean*40,-52,68,lean),['mtBell',bell[0]+lean*100,bell[1]+s(t*2.2)*4,46,bell[2]],[gr,hf[0],hf[1],30,hf[2]]];
    }
    case'lugg':{
      const j=wind?R(-3,3):0,tip=hit?.12:hurt?-.25:walk?s(w)*.025:0;
      return[up('mtCoat',j,-30,64,tip*1.6),up('mtCart',j,0,e.h*(IMG.mtCart?IMG.mtCart.width/IMG.mtCart.height:.57),tip),[gr,34+j,-64+s(t*3)*3,24,.9],[gl,-34+j,-66+s(t*3+2)*3,22,-.9]];
    }
    case'watcher':{
      const aim=Math.atan2((P.y-60)-(e.y-27),Math.abs(P.x-e.x)+1);
      return[[gl,-6,6+s(t*3)*4,20,.2+s(t*2)*.2],['mtCam',wind?R(-3,3):0,-28+s(t*3)*3,72,hurt?s(t*30)*.3:aim*.7-.2,-1]];
    }
    case'janitor':{
      const shirt=mtDye('janShirt','shirtW','#7f93a4'),head=mtDye('janHead','mhead','#a9b3a2');
      let lean=s(t*1.8)*.03+(e.rage?.06:0),hf=[48,-92,.3],hb=[-46,-96,-.4],sg=[78,-68,.18],hd=0;
      if(wind){
        if(e.atk==='sweep'){hf=[-52+R(-3,3),-150,-1.5];sg=[-92,-172,-1.25];lean=-.18}
        else if(e.atk==='throw'){hf=[-44+R(-2,2),-170,-1.8];sg=[-62,-200,-1.9];lean=-.16}
        else if(e.atk==='slam'){hf=[18,-228,-1.6];hb=[-18,-224,1.6];sg=[8,-258,0];lean=-.08}
        else if(e.atk==='spill'){hf=[56,-60,.8];sg=[74,-34,1.3];lean=.22}
        else{hd=R(-.12,.12);sg=[82,-60,.1]}
      }else if(hit){
        if(e.atk==='sweep'){const k=clamp(a/.14,0,1);hf=[lerp(-30,92,k),-92,lerp(-1.2,1,k)];sg=[lerp(-70,142,k),lerp(-170,-52,k),lerp(-1.2,1.35,k)];lean=.22}
        else if(e.atk==='throw'){hf=[84,-124,.3];sg=null;lean=.24}
        else if(e.atk==='slam'){hf=[56,-54,1.2];hb=[40,-56,-1.2];sg=[86,-38,1.5];lean=.3}
      }
      if(hurt){lean=-.34;hf=[52,-156,-1.2];hb=[-56,-150,1.3];sg=[88,-120,.9];hd=-.35}
      if(e.sign)sg=null;
      return[[gl,hb[0],hb[1],38,hb[2]],...legs('dLegL','dLegR',36,-43,20),up(shirt,lean*50,-70,84,lean),['mtKey',lean*40+20,-76+s(t*6)*2,11,.3+s(t*5)*.18],['mtKey',lean*40+28,-74-s(t*6)*2,9,-.2+s(t*4)*.2],
        up(head,lean*128+4,-157+s(t*2.4)*3,46,lean*.7+hd),...(sg?[['jcSign',sg[0],sg[1],54,sg[2],e.face<0?-1:1]]:[]),[gr,hf[0],hf[1],44,hf[2]]];
    }
    case'rich':{
      const gk=mtDye('richGlove','handB','#4a3c40'),gf=mtDye('richGloveF','handF','#4a3c40');
      let lean=s(t*1.5)*.025,hf=[50,-100,.35],hb=[-46,-98,-.35],hd=s(t*.9)*.05,held=null;
      if(wind){
        if(e.atk==='roll'){hf=[-50+R(-2,2),-64,.9];held=['mtTyre',-66,-54,66];lean=-.14}
        else if(e.atk==='lob'){hf=[8,-228,-1.5];hb=[-30,-218,1.5];held=['mtTyre',-4,-250,70]}
        else if(e.atk==='flame'||e.atk==='sweep'){hf=[34+R(-2,2),-100,.1];hb=[0,-106,-.2];lean=-.08}
        else if(e.atk==='slam'){hf=[40,-60,.8];hb=[-40,-60,-.8];lean=.16}
        else{lean=.3;hd=.3;hf=[-30,-80,1.2];hb=[-60,-90,1]}
      }else if(hit){
        if(e.atk==='roll'||e.atk==='lob'){hf=[86,e.atk==='roll'?-58:-132,.2];lean=.22}
        else if(e.atk==='flame'||e.atk==='sweep'){hf=[44,-100,.1];hb=[4,-106,-.2]}
        else if(e.atk==='charge'){lean=.34;hd=.3;hf=[-34,-82,1.2];hb=[-62,-94,1]}
      }
      if(hurt){lean=-.32;hf=[52,-160,-1.2];hb=[-54,-156,1.2];hd=-.34}
      return[[gk,hb[0],hb[1],38,hb[2]],...legs('dLegL','dLegR',37,-44,20),up('suitJ',lean*50,-70,90,lean),up('davidH',lean*132+4,-165+s(t*2)*3,52,lean*.6+hd),...(held?[[held[0],held[1],held[2],held[3],t*3]]:[]),[gf,hf[0],hf[1],44,hf[2]]];
    }
    case'tyre':return[['mtTyre',0,-35,70,e.spin||0]];
    case'bucket':return[];
  }
  return[];
}

function drawMopBucket(e){
  const dz=e.dazed>0,moving=Math.abs(e.vx)>30,tilt=e.air?e.spin:dz?0:Math.sin(e.t*11)*(moving?.07:.015);
  const H=124,W_=H*.7;
  X.save();
  if(dz&&!e.air){X.translate(60,-38);X.rotate(-1.5+Math.sin(e.t*7)*.03)}
  else{X.translate(0,-38);X.rotate(tilt);X.translate(0,38)}
  X.save();if(e.face<0)X.scale(-1,1);
  sprBase('jcMopBucket',0,2,H);

  const px=(u,v)=>[(u-.5)*W_,2-H+v*H];
  const look=clamp((P.x-e.x)/260,-1,1)*(e.face<0?-1:1)*2,blink=(e.t%3.4)<.13?.12:1,wide=e.ai==='wind'||e.ai==='strike'?1.14:1;
  [['eyeBlue',.2,.455,27,-.1],['eyeBrown',.53,.475,24,.12]].forEach(([k,u,v,w,r])=>{const[x,y]=px(u,v);
    spr(k,x+(dz?0:look),y,w*wide,dz?-r*3:r,1,dz?.24:blink*wide)});
  X.restore();X.restore();
}
function drawPipe(x,y,ang,hot){
  X.save();X.translate(x,y);X.rotate(ang);
  const g=X.createLinearGradient(0,-11,0,11);g.addColorStop(0,'#e8e4dc');g.addColorStop(.35,'#9a948c');g.addColorStop(1,'#3a342e');
  X.fillStyle=g;X.fillRect(-36,-5,92,10);X.fillRect(-20,-12,40,24);X.strokeStyle='#241e18';X.lineWidth=1.5;X.strokeRect(-20,-12,40,24);
  X.fillStyle=g;X.fillRect(54,-8,18,16);X.fillStyle=hot>0?`rgb(255,${90+hot*130|0},40)`:'#100a08';X.beginPath();X.ellipse(72,0,4,8,0,0,TAU);X.fill();
  X.fillStyle='rgba(150,70,30,.5)';X.fillRect(-8,2,14,7);X.fillRect(34,-5,9,10);
  X.restore();
}
const FLAME_Y=-100;
const flameAngle=e=>e.atk==='sweep'?lerp(.34,-.52,clamp((e.at-.05)/.85,0,1)):.27;
function drawFlame(e){
  const ang=e.ai==='strike'?flameAngle(e):e.atk==='sweep'?.34:.27,px=38,py=FLAME_Y,mx=px+Math.cos(ang)*72,my=py+Math.sin(ang)*72;
  drawPipe(px,py,ang,e.ai==='wind'?clamp(e.at/.7,0,1):1);
  if(e.ai==='wind'){
    X.save();X.strokeStyle=Math.floor(e.at*16)%2?'#fff':'#ff8a30';X.setLineDash([8,7]);X.lineWidth=2;X.beginPath();X.moveTo(mx,my);X.lineTo(mx+Math.cos(ang)*220,my+Math.sin(ang)*220);X.stroke();X.restore();return}
  const len=250*clamp(e.at/.18,0,1);X.save();X.globalCompositeOperation='lighter';X.translate(mx,my);X.rotate(ang);
  for(let i=0;i<(GFX.fast?16:30);i++){const q=(e.t*2.6+i*.137)%1,d=q*len,r=(5+q*30)*(1-q*.35);X.globalAlpha=(1-q)*.85;X.fillStyle=q<.22?'#fff4c8':q<.55?'#ffa424':'#e0340c';X.beginPath();X.arc(d,Math.sin(i*5+e.t*22)*q*16,r,0,TAU);X.fill()}
  X.restore();
}
function motelFoeOver(e){
  if(e.type==='bucket'){drawMopBucket(e);return}
  if(e.type==='lugg'){mtEyes(0,-104+Math.sin(e.t*2)*3,6,e.stun>0?.4:1,[(P.x-e.x)*e.face/200,.2])}
  if(e.type==='watcher'){X.fillStyle=e.ai==='wind'?(Math.floor(e.at*20)%2?'#fff':'#ff2030'):'#ff2030';X.beginPath();X.arc(26,-24,e.ai==='wind'?6+e.at*5:3.5,0,TAU);X.fill()}
  if(e.type==='rich'&&e.spawnT<=0){

    const lean=e.stun>0?-.32:e.ai==='strike'&&e.atk==='charge'?.34:0,hx=lean*132+9,hy=-213+Math.sin(e.t*2)*3,on=e.atk==='charge'&&e.ai!=='idle'?1:e.rage?.75:.5;
    X.save();X.globalCompositeOperation='lighter';
    if(e.stun<=0){const g=X.createLinearGradient(hx,0,hx+230,0);g.addColorStop(0,`rgba(255,242,170,${.34*on})`);g.addColorStop(1,'rgba(255,230,150,0)');X.fillStyle=g;X.beginPath();X.moveTo(hx,hy-3);X.lineTo(hx+230,hy-26);X.lineTo(hx+230,hy+70);X.lineTo(hx,hy+4);X.fill()}
    for(const o of[0,13]){X.fillStyle='#fffbe0';X.beginPath();X.arc(hx+o-4,hy,4,0,TAU);X.fill();X.fillStyle='rgba(255,220,120,.35)';X.beginPath();X.arc(hx+o-4,hy,9,0,TAU);X.fill()}
    X.restore();
    if((e.atk==='flame'||e.atk==='sweep')&&e.stun<=0&&e.ai!=='idle')drawFlame(e);
  }
}

function motelHazard(h,dt,th){
  if(h.k!=='puddle')return;
  const on=Math.abs(P.x-h.x)<h.r*.8&&P.ground&&P.dashT<=0&&h.t>.45;
  if(on&&!(h.cool>0)){h.on=(h.on||0)+dt;if(h.on>.22){if(hurtPlayer(h.dmg,P.x-P.face*30)){word(P.x,P.y-150,'SLIPPED!','#9fe8ff',28);P.vx=P.face*330;h.cool=1.4}h.on=0}}else h.on=0;
  h.cool=(h.cool||0)-dt;if(h.t>h.life)h.done=1;
}
function drawPuddle(h){
  const a=clamp(h.t/.45,0,1)*clamp((h.life-h.t)*1.4,0,1);X.save();X.globalAlpha=a;
  X.fillStyle='rgba(120,205,215,.55)';X.beginPath();X.ellipse(h.x,FLOOR+3,h.r*a,10,0,0,TAU);X.fill();X.fillStyle='rgba(235,255,255,.75)';X.beginPath();X.ellipse(h.x-h.r*.3,FLOOR+1,h.r*.28,2.5,0,0,TAU);X.fill();
  for(let i=0;i<4;i++){const q=(h.t*1.6+i*.25)%1;X.globalAlpha=a*(1-q);X.beginPath();X.arc(h.x+Math.sin(i*9+h.x)*h.r*.7,FLOOR-q*16,2.5,0,TAU);X.fill()}
  X.restore();
}
const addPuddle=(x,r=62)=>{if(G.hazards.filter(h=>h.k==='puddle').length<4)G.hazards.push({k:'puddle',x:clamp(x,60,G.area.w-60),r,t:0,life:7,dmg:6})};
const quakes=(x,speed=360,dmg=10)=>{for(const dir of[-1,1])G.hazards.push({k:'quake',x:x+dir*30,dir,speed,life:1.15,dmg,t:0,fl:FLOOR})};

function motelWhack(e,h){
  const dir=h.kx>0?1:h.kx<0?-1:Math.sign(e.x-P.x)||1;
  e.flashT=.09;e.squash=1;e.friend=1.6;e.loose=true;e.air=true;e.struck=false;
  e.vx=dir*(e.type==='bucket'?620:560);e.vy=h.spike?420:Math.min(-230,(h.ky||0)*.5);
  if(e.type==='bucket'){if(!(e.dazed>0))word(e.x,e.y-90,'CLONK!','#ffe56b',28);e.dazed=3.2}
  spark(e.x,e.y-e.h/2,h.big);sfx(e.type==='bucket'?'clank':h.snd||'hit',R(.9,1.15));hitstop=Math.max(hitstop,Math.min(.08,h.stop||.04));shake=Math.max(shake,h.big?9:4);
  G.combo++;G.comboT=2.2;G.best=Math.max(G.best,G.combo);style(4,h.id);P.meter=Math.min(100,P.meter+2);trialEvent(h.id);
}
function propUpdate(e,dt){
  e.th=e.th||null;e.friend-=dt;
  const boss=G.enemies.find(o=>o.d.boss&&!o.dead),bk=e.type==='bucket';
  if(bk&&e.dazed>0){e.dazed-=dt;if(e.dazed<=0){e.loose=false;e.cd=.7;word(e.x,e.y-80,'!','#ffe56b',30)}}

  if(e.friend>0&&e.loose&&!e.struck&&boss&&Math.abs(boss.x-e.x)<boss.w/2+e.w/2&&e.y-e.h<boss.y&&e.y>boss.y-boss.h&&Math.abs(e.vx)+Math.abs(e.vy)>150){
    e.struck=true;e.vx*=-.35;e.vy=-340;e.friend=0;
    const dmg=bk?75:95;boss.hp-=dmg;boss.poise=0;boss.stun=bk?2.6:2.3;boss.ai='idle';boss.at=0;boss.air=true;boss.vy=-330;boss.vx=Math.sign(e.vx||1)*-170;boss.flashT=.14;boss.sign=null;
    word(boss.x,boss.y-boss.h-26,bk?'BUCKETED!':'RETURNED!','#ffe56b',38);fx({k:'word',x:boss.x,y:boss.y-boss.h+8,s:''+dmg,col:'#ffe56b',size:30,life:.55});
    bonus(bk?'BUCKET LIST':'PUNCTURE',500,22,.4);sfx('full');spark(boss.x,boss.y-boss.h/2,true);shake=14;flash=.25;flashCol='#fff';hitstop=.12;
    if(boss.hp<=0){boss.hp=0;killEnemy(boss);return}
  }

  if(e.y<FLOOR||e.vy<0){e.vy+=(bk?1700:1250)*dt;e.air=true}
  e.x+=e.vx*dt;e.y+=e.vy*dt;
  if(e.y>=FLOOR){
    e.y=FLOOR;
    if(bk){if(e.vy>420){e.vy*=-.3;dust(e.x,FLOOR,5)}else{e.vy=0;e.air=false}}
    else if(e.bouncy&&e.bounces<7){e.bounces++;e.vy=-Math.max(330,Math.abs(e.vy)*(e.bounces<4?.9:.76));dust(e.x,FLOOR,5);sfx('thud')}
    else{e.vy=0;e.air=false}
  }
  if(e.x<40||e.x>G.area.w-40){e.x=clamp(e.x,40,G.area.w-40);e.vx*=bk?-.5:-.92;spark(e.x,e.y-e.h/2,false);if(!bk){e.walls=(e.walls||0)+1;sfx('thud')}}
  if(bk){
    e.spin=e.air?(e.spin||0)+dt*(e.vx>0?13:-13):0;
    if(e.dazed>0){if(!e.air)e.vx*=Math.pow(.04,dt);e.ai='idle';e.th=null;return}
    const dx=P.x-e.x;e.at+=dt;e.cd-=dt;
    if(e.ai==='idle'){
      if(Math.abs(dx)>6)e.face=dx>0?1:-1;
      if(!e.air)e.vx=lerp(e.vx,Math.abs(dx)>110?Math.sign(dx)*e.d.spd:0,1-Math.pow(.04,dt));
      if(e.cd<=0&&!e.air&&Math.abs(dx)<430&&P.state!=='dead'){e.ai='wind';e.at=0;sfx('warn')}
    }else if(e.ai==='wind'){e.vx*=Math.pow(.01,dt);if(e.at>.5){e.ai='strike';e.at=0;e.th=null;e.vy=-430;e.vx=clamp(dx*1.7,-520,520);e.air=true;sfx('splash')}}
    else{
      melee(e,48,60,9);
      if(Math.random()<dt*26)fx({k:'shard',x:e.x,y:e.y-40,vx:R(-90,90),vy:R(-220,-60),r:R(3,6),rot:0,vr:5,col:'#9fe8ff',life:.4});
      if(!e.air&&e.at>.2){addPuddle(e.x,52);e.ai='idle';e.cd=boss&&boss.rage?R(1.1,1.9):R(1.7,2.9);threatEnd(e.th);e.th=null}
    }
    return;
  }

  e.spin=(e.spin||0)+e.vx*dt/34;e.life-=dt;
  if(!(e.friend>0)&&P.state!=='dead'){
    const ax=Math.abs(P.x-e.x),ay=Math.abs((P.y-52)-(e.y-35)),th=e.hit||(e.hit={});
    if(threat(th,ax<52&&ay<64,ax<82&&ay<92,11,e.x-e.vx*.1))e.vx*=-.55;
    if(th.spent&&ax>100)e.hit=null;
  }
  if(!e.air&&!e.bouncy&&Math.abs(e.vx)<90)e.life=Math.min(e.life,.1);
  if(e.life<=0||(!e.bouncy&&(e.walls||0)>=2)){e.dead=true;for(let i=0;i<8;i++)fx({k:'puff',x:e.x+R(-26,26),y:e.y-R(0,50),vx:R(-80,80),vy:R(-90,-10),r:R(8,14),life:.45});sfx('die')}
}
function throwTyre(boss,kind){
  if(G.enemies.filter(o=>o.type==='tyre'&&!o.dead).length>=(boss.rage?4:3))return;
  const e=makeEnemy('tyre',clamp(boss.x+boss.face*60,50,G.area.w-50));e.spawnT=0;e.friend=0;e.owner=boss;
  if(kind==='roll'){e.y=FLOOR;e.vx=boss.face*(boss.rage?560:470);e.vy=0;e.life=4.5}
  else{e.y=boss.y-225;const tm=.75,dx=P.x-e.x;e.vx=clamp(dx/tm,-520,520)||boss.face*300;e.vy=-260;e.bouncy=true;e.bounces=0;e.life=6.5}
  G.enemies.push(e);sfx('bigswish',.8);
}

const MOTEL_AI={
  bellhop(e,dt,{dx,ad,d,may,go,face,move}){
    if(e.ai==='idle'){face();move(ad>270?Math.sign(dx)*d.spd:ad<110&&!may?-Math.sign(dx)*70:may&&ad>100?Math.sign(dx)*d.spd:0);
      if(may){if(ad<120){e.atk='tackle';go('wind')}else if(ad>230&&ad<620){e.atk='hanger';go('wind')}}}
    else if(e.ai==='wind'){move(0);if(e.at>.5){go('strike');face();if(e.atk==='hanger')shoot(e,'mtHanger',40,-112,430,52,14,9,240);else{e.vx=e.face*430;sfx('swish',.7)}}}
    else{if(e.atk==='tackle'){e.vx*=Math.pow(.05,dt);if(e.at<.26)melee(e,84,86,10)}else move(0);if(e.at>.5){go('idle');e.cd=R(1.2,2.3)}}
  },
  maid(e,dt,{dx,ad,d,may,go,face,move}){
    if(e.ai==='idle'){face();move(ad>96?Math.sign(dx)*d.spd:Math.sin(e.t*3)*60);if(may&&ad<250&&Math.abs(P.y-e.y)<170){e.atk='spin';go('wind')}}
    else if(e.ai==='wind'){move(0);if(e.at>.52){go('strike');e.vx=e.face*360;sfx('spin');if(P.y<FLOOR-80){e.vy=-420;e.air=true}}}
    else{melee(e,66,84,9);if(Math.random()<dt*16)dust(e.x,FLOOR,1);if(e.at>.62){go('idle');e.cd=R(1.4,2.5);e.vx*=.2}}
  },
  concierge(e,dt,{dx,ad,d,may,go,face,move}){
    if(e.ai==='idle'){face();move(ad<250?-Math.sign(dx)*d.spd:ad>420?Math.sign(dx)*d.spd:0);if(may&&ad<560){e.atk=ad<250||Math.random()<.35?'ring':'tags';go('wind');e.n=0}}
    else if(e.ai==='wind'){move(0);if(e.at>.62){go('strike');e.n=0;face();if(e.atk==='ring'){quakes(e.x,300,9);note(1560,1,{type:'sine',v:.2,echo:.5});fx({k:'ring',x:e.x,y:e.y-146,r:150,col:'#ffd98a',life:.5});word(e.x,e.y-190,'DING!','#ffd98a',34)}}}
    else{move(0);if(e.atk==='tags'&&e.n<3&&e.at>e.n*.2){face();shoot(e,'mtKeyTag',34,-118+e.n*10,400,22,11,7,e.n===1?380:0);e.n++}if(e.at>.8){go('idle');e.cd=R(1.8,3)}}
  },
  lugg(e,dt,{dx,ad,d,may,go,face,move}){
    if(e.ai==='idle'){face();move(ad>200?Math.sign(dx)*d.spd:0);if(may&&ad<520&&Math.abs(P.y-e.y)<60)go('wind')}
    else if(e.ai==='wind'){move(0);if(Math.random()<dt*22)fx({k:'puff',x:e.x-e.face*46,y:FLOOR-6,vx:-e.face*90,vy:-30,r:7,life:.3});if(e.at>.8){go('strike');sfx('rumble')}}
    else{e.vx=e.face*540;melee(e,66,100,13);const edge=e.x<e.w/2+8||e.x>G.area.w-e.w/2-8;if(e.at>.9||edge&&e.at>.15){if(edge){e.stun=1.2;e.vx=0;shake=10;sfx('clank');word(e.x,e.y-e.h-10,'CRUNCH','#ffe56b',26)}go('idle');e.cd=R(2,3.2)}}
  },
  watcher(e,dt,{dx,ad,d,may,go,face,move,hover}){
    if(e.ai==='idle'){face();hover(d.hover);move(ad<180?-Math.sign(dx)*d.spd:ad>340?Math.sign(dx)*d.spd:Math.sin(e.t*1.4)*50);if(may&&ad<540)go('wind')}
    else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);face();if(e.at>.8){go('strike');shoot(e,'pellet',34,-26,460,24,11,8)}}
    else{hover(d.hover);move(0);if(e.at>.45){go('idle');e.cd=R(1.7,2.8)}}
  },
  janitor(e,dt,{dx,ad,d,go,face,move}){
    e.rage=e.hp<e.max*.5;
    if(e.rage&&!e.said){e.said=1;word(e.x,e.y-e.h-40,'"WHO WALKED ON MY FLOOR."','#b8ffe0',30);shake=14;flash=.3;flashCol='#9fe8d0';sfx('horn');addPuddle(e.x-180);addPuddle(e.x+180)}
    if(!e.pail){e.pail=true;const b=makeEnemy('bucket',clamp(e.x-150,60,G.area.w-60));b.spawnT=.9;b.cd=2.4;b.owner=e;G.enemies.push(b)}
    if(e.sign)janitorSign(e,dt);
    const fast=e.rage?1.3:1;
    if(e.ai==='idle'){
      face();move(ad>140?Math.sign(dx)*d.spd*fast:0);
      if(e.cd<=0&&P.state!=='dead'){
        const pail=G.enemies.find(o=>o.type==='bucket'&&!o.dead);
        let a=ad<170?(Math.random()<.68?'sweep':'slam'):['throw','slam','spill','throw'][Math.floor(R(0,4))];
        if(pail&&!pail.air&&!(pail.dazed>0)&&Math.abs(pail.x-e.x)<95&&Math.random()<.55)a='kick';
        if(a==='throw'&&e.sign)a='slam';
        if(a===e.lastAtk&&Math.random()<.7)a=ad<200?'slam':'sweep';
        e.atk=e.lastAtk=a;e.n=0;go('wind');
      }
    }else if(e.ai==='wind'){
      move(0);const need={sweep:.5,throw:.55,slam:.62,spill:.6,kick:.45}[e.atk]/fast;
      if(e.at<need*.6)face();
      if(e.at>need){
        go('strike');
        if(e.atk==='sweep'){e.vx=e.face*330;sfx('bigswish',.7)}
        else if(e.atk==='throw'){e.sign={x:e.x+e.face*80,y:e.y-124,vx:e.face*(e.rage?700:600),t:0,rot:0,dir:e.face};sfx('bigswish')}
        else if(e.atk==='slam'){e.vy=-690;e.air=true;e.vx=clamp(dx/.9,-620,620);e.leapt=true;sfx('jump')}
        else if(e.atk==='spill'){addPuddle(P.x,70);if(e.rage){addPuddle(P.x-190);addPuddle(P.x+190)}sfx('splash')}
        else{const b=G.enemies.find(o=>o.type==='bucket'&&!o.dead);if(b){b.vx=e.face*610;b.vy=-250;b.air=true;b.ai='strike';b.at=0;b.th=null;b.dazed=0;sfx('clank');word(b.x,b.y-90,'KICK!','#b8ffe0',24)}}
      }
    }else{
      if(e.atk==='sweep'){e.vx*=Math.pow(.03,dt);if(e.at<.24)melee(e,172,112,14);
        if(e.rage&&!e.n&&e.at>.34){e.n=1;face();go('wind');e.at=.24}else if(e.at>.62){go('idle');e.cd=R(.6,1.3)/fast}}
      else if(e.atk==='slam'){
        if(e.leapt&&e.air){melee(e,70,100,9)}
        if(e.leapt&&!e.air&&e.at>.2){e.leapt=false;e.vx=0;e.at=1;e.th=null;quakes(e.x,e.rage?440:370,11);shake=18;sfx('heavy');dust(e.x,FLOOR,18);if(e.rage)addPuddle(e.x,90)}
        if(!e.leapt&&e.at>1.55){go('idle');e.cd=R(.7,1.4)/fast}
      }else{move(0);if(e.at>(e.atk==='throw'?.7:.55)){go('idle');e.cd=R(.7,1.5)/fast}}
    }
  },
  rich(e,dt,{dx,ad,d,go,face,move}){
    e.rage=e.hp<e.max*.5;
    if(e.rage&&!e.said){e.said=1;word(e.x,e.y-e.h-44,'"SHE CAME OUT OF NOWHERE."','#fff2b0',32);shake=18;flash=.45;flashCol='#fff6c8';glitch=.8;sfx('horn');e.cd=1.1;e.ai='idle'}
    const fast=e.rage?1.28:1;
    if(e.ai==='idle'){
      face();move(ad>330?Math.sign(dx)*d.spd*fast:ad<130?-Math.sign(dx)*90:0);
      if(e.cd<=0&&P.state!=='dead'){
        const pool=ad<260?['flame','sweep','slam','roll','charge']:['roll','lob','charge','lob','slam','flame'];
        let a=pool[Math.floor(R(0,pool.length))];if(a===e.lastAtk)a=pool[Math.floor(R(0,pool.length))];
        e.atk=e.lastAtk=a;e.n=0;go('wind');if(a==='charge'){sfx('horn');word(e.x,e.y-e.h-30,'HONK','#fff2b0',40)}
      }
    }else if(e.ai==='wind'){
      move(0);const need={roll:.55,lob:.62,flame:.72,sweep:.72,slam:.55,charge:.8}[e.atk]/(e.rage?1.15:1);
      if(e.at<need*.65)face();
      if(e.at>need){
        go('strike');e.th=null;
        if(e.atk==='roll'||e.atk==='lob'){throwTyre(e,e.atk);e.n=1}
        else if(e.atk==='slam'){e.vy=-760;e.air=true;e.vx=clamp(dx/.98,-640,640);e.leapt=true;sfx('jump')}
        else if(e.atk==='charge'){sfx('rumble')}
        else sfx('rumble');
      }
    }else{
      if(e.atk==='roll'||e.atk==='lob'){move(0);const more=e.rage?3:2;if(e.n<more&&e.at>e.n*.42){face();throwTyre(e,e.atk);e.n++}if(e.at>.42*more+.35){go('idle');e.cd=R(1,1.8)/fast}}
      else if(e.atk==='flame'||e.atk==='sweep'){
        move(0);
        if(e.at>.1&&e.at<.95){

          const ang=flameAngle(e),ox=e.x+e.face*(38+Math.cos(ang)*72),oy=e.y+FLAME_Y+Math.sin(ang)*72;
          let touch=false,near=false;
          for(const py of[P.y-12,P.y-46,P.y-76]){const ax=(P.x-ox)*e.face,ay=py-oy,along=ax*Math.cos(ang)+ay*Math.sin(ang),off=Math.abs(-ax*Math.sin(ang)+ay*Math.cos(ang));
            if(along>-30&&along<250){if(off<14+along*.1)touch=true;if(off<55+along*.1)near=true}}
          threat(e.th||(e.th={}),touch,near,13,e.x);
        }
        if(e.at>1.2){threatEnd(e.th);e.th=null;go('idle');e.cd=R(.9,1.6)/fast}
      }else if(e.atk==='slam'){
        if(e.leapt&&e.air)melee(e,72,110,10);
        if(e.leapt&&!e.air&&e.at>.2){e.leapt=false;e.vx=0;e.at=1;e.th=null;quakes(e.x,e.rage?470:400,11);shake=20;sfx('heavy');dust(e.x,FLOOR,18);if(e.rage){face();throwTyre(e,'lob')}}
        if(!e.leapt&&e.at>1.6){go('idle');e.cd=R(.8,1.5)/fast}
      }else{
        e.vx=e.face*(e.rage?780:660);melee(e,70,150,15);if(Math.random()<dt*40)fx({k:'puff',x:e.x-e.face*50,y:FLOOR-8,vx:-e.face*130,vy:-40,r:9,life:.35});
        const edge=e.x<e.w/2+10||e.x>G.area.w-e.w/2-10;
        if(e.at>.9||edge&&e.at>.12){if(edge){e.vx=0;e.stun=1.5;shake=18;sfx('heavy');word(e.x,e.y-e.h-24,'CRASH!','#ffe56b',38)}go('idle');e.cd=edge?.6:R(.8,1.4)/fast}
      }
    }
  }
};

function janitorSign(e,dt){
  const s=e.sign;s.t+=dt;s.rot+=dt*17*s.dir;
  s.vx-=s.dir*dt*(e.rage?1250:1000);s.x+=s.vx*dt;
  s.y=lerp(s.y,s.t<.45?e.y-124:FLOOR-52,dt*3);
  const ax=Math.abs(P.x-s.x),ay=Math.abs(P.y-52-s.y),th=s.th||(s.th={});
  if(threat(th,ax<40&&ay<56,ax<68&&ay<84,11,s.x-s.vx*.1))s.hit=1;
  if(s.hit&&ax>110){s.th=null;s.hit=0}
  if(s.t>.5&&(s.x-e.x)*s.dir<30||s.t>2.2)e.sign=null;
}
function motelFoeFx(){
  for(const e of G.enemies){
    if(e.sign&&!e.dead){spr('jcSign',e.sign.x,e.sign.y,54,e.sign.rot);}
    if(e.type==='bucket'&&e.dazed>0){X.save();X.fillStyle='#ffe56b';for(let i=0;i<3;i++){const a=G.time*8+i*TAU/3;star(e.x+Math.cos(a)*30,e.y-132+Math.sin(a)*7,7,3,5,a);X.fill()}X.restore()}
  }
}

Object.assign(ETYPE,{
 logger:{hp:190,w:128,h:218,spd:70,weight:1.6,armor:52,col:'#9fd06a',trail:1},
 pixie:{hp:82,w:62,h:158,spd:105,weight:.75,fly:1,hover:100,col:'#d9c2ff',trail:1},
 lantern:{hp:165,w:104,h:190,spd:86,weight:1.35,armor:40,col:'#ffb25a',trail:1},
 lurker:{hp:68,w:92,h:76,spd:170,weight:.85,col:'#c4e08a',trail:1},
 tumbler:{hp:96,w:86,h:82,spd:90,weight:1.5,col:'#b8c0b0',trail:1}
});

function trCrop(name,from,x0,y0,x1,y1,dye){
  if(IMG[name])return name;const i=IMG[from];if(!i||!i.width)return from;
  const w=Math.max(1,Math.round(i.width*(x1-x0))),h=Math.max(1,Math.round(i.height*(y1-y0))),c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d');x.drawImage(i,i.width*x0,i.height*y0,w,h,0,0,w,h);
  if(dye){const copy=document.createElement('canvas');copy.width=w;copy.height=h;copy.getContext('2d').drawImage(c,0,0);x.globalCompositeOperation='multiply';x.fillStyle=dye;x.fillRect(0,0,w,h);x.globalCompositeOperation='destination-in';x.drawImage(copy,0,0)}
  IMG[name]=c;return name;
}

function pin(k,px,py,w,ax,ay,rot=0,m=1){
  const h=w*aspect(k),dx=(.5-ax)*w*m,dy=(.5-ay)*h,c=Math.cos(rot),s=Math.sin(rot);
  return[k,px+dx*c-dy*s,py+dx*s+dy*c,w,rot,m];
}

function span(k,x1,y1,x2,y2,thick){
  const L=Math.max(4,Math.hypot(x2-x1,y2-y1)),w=L/aspect(k);
  return[k,(x1+x2)/2,(y1+y2)/2,w,Math.atan2(y2-y1,x2-x1)-Math.PI/2,thick/w];
}

const lnLegU=()=>trCrop('lnLegU','lgLegC',0,0,1,.52,'#a89a8c'),lnLegL=()=>trCrop('lnLegL','lgLegD',0,.48,1,1,'#8f857c');
const trThorn=()=>trCrop('trThorn','trBare',0,.13,.3,.27);

function trailParts(e){
  const t=e.t,a=e.at,s=Math.sin,hurt=e.stun>0,wind=e.ai==='wind',hit=e.ai==='strike',walk=Math.abs(e.vx)>18&&!hurt&&!e.air,j=wind?R(-2.5,2.5):0;
  switch(e.type){
    case'wisdom':return wisdomParts(e);
    case'sapsac':return[];
    case'logger':{
      const w=t*5.2,bob=walk?Math.abs(s(w))*5:s(t*1.8)*3;
      let lean=walk?s(w)*.035:s(t*1.1)*.02,lift=0,armF=s(t*1.5)*.1,armB=s(t*1.5+2)*.12,reach=1,gape=1;
      if(wind&&e.atk==='whip'){const q=ease(Math.min(1,a/.5));armF=-1.75*q;armB=.35*q;lean=-.12*q;gape=1.2}
      if(hit&&e.atk==='whip'){const q=ease(clamp(a/.11,0,1)),r=clamp((a-.3)/.3,0,1);armF=lerp(lerp(-1.75,.34,q),.05,r);reach=1+.78*q*(1-r);lean=.13*(1-r);gape=1.35}
      if(wind&&e.atk==='thorn'){lean=-.18*ease(Math.min(1,a/.5));gape=1+Math.min(.9,a*1.4);armF=-.5;armB=.5}
      if(hit&&e.atk==='thorn'){lean=.12;gape=1.7;armF=-.3;armB=.3}
      if(wind&&e.atk==='stomp'){lift=ease(Math.min(1,a/.55))*26;armF=-1.3;armB=1.3;gape=1.3}
      if(hit&&e.atk==='stomp'){lift=Math.max(0,26-a*340);armF=.5;armB=-.5}
      if(hurt){lean=-.24+s(t*24)*.04;armF=-.9;armB=1;gape=1.4}
      const y=-bob-lift,lx=lean*150,legs=[];
      [['lgLegA',-46,-150,.74,0],['lgLegB',-18,-146,.8,Math.PI*.9],['lgLegC',20,-146,.26,Math.PI*.45],['lgLegD',48,-150,.25,Math.PI*1.4]].forEach(([k,hx,hy,ax,ph],n)=>{
        let r=walk?s(w+ph)*.2:hurt?(n<2?.12:-.12):0,up=walk?Math.max(0,Math.cos(w+ph))*13:0;
        if(lift&&n===3){r=-.5*lift/26;up=lift*1.3}
        legs.push(pin(k,hx,hy-up,aspect(k)?154/aspect(k):34,ax,.04,r+(hurt?s(t*20+n)*.05:0)))});
      const by=-164+y,at=(dx,dy)=>{const c=Math.cos(lean),n=Math.sin(lean);return[lx+j+dx*c-dy*n,by+dx*n+dy*c]};
      const[bx,bY]=at(0,0),E1=at(-10,-12),E2=at(32,-12),M=at(14,11),SB=at(-30,-6),SF=at(40,-4);
      return[pin('lgArmL',SB[0],SB[1],118,.95,.18,armB),legs[0],legs[1],['lgStump',bx,bY,196,lean,1],legs[2],legs[3],
        ['lgEyeL',E1[0],E1[1]+s(t*.9)*1,34,lean-.05,1],['lgEyeR',E2[0],E2[1],34,lean+.05,1],['lgMouth',M[0],M[1]+(gape-1)*6,34*(1+(gape-1)*.35),lean,1],
        pin('lgArmR',SF[0],SF[1],128*reach,.05,.18,armF)];}
    case'pixie':{

      const q=n=>s(t*(2.1+n*.37)+n*2.3)*3.4+((t*1.7+n*.31)%1<.05?R(-7,7):0),b=s(t*2.4)*3;
      let aL=.12+s(t*1.9)*.18,aR=-.12-s(t*1.7+1)*.18,hr=s(t*.8)*.16,hx=0,hy=0,lL=.1+s(t*1.3)*.12,lR=-.05+s(t*1.6+2)*.12,long=1,lean=hurt?-.35:s(t*1.2)*.05;
      if(wind&&e.atk==='grow'){const k=ease(Math.min(1,a/.5));aL=lerp(aL,2.5,k);aR=lerp(aR,-2.5,k);hr=k*Math.PI*2*Math.min(1,a/.8)}
      if(hit&&e.atk==='grow'){aL=.9;aR=-.9;hy=8}
      if(wind&&e.atk==='touch'){aL=1.4+R(-.1,.1);aR=-.5;hr=.5;lean=-.2;long=1.15}
      if(hit&&e.atk==='touch'){const k=ease(clamp(a/.1,0,1));aL=lerp(1.4,-1.35,k);aR=lerp(-.5,-1.55,k);long=1+.55*k*(1-clamp((a-.34)/.2,0,1));lean=.22;hr=-.35;hx=10}
      if(hurt){aL=2+s(t*20)*.2;aR=-2;hr=.7;lL=.7;lR=-.7}
      const up=-4+b;
      return[pin('pxLegL',-9+q(1)*.4,-70+up+q(1),27,.74,.07,lL),pin('pxLegR',11+q(2)*.4,-70+up+q(2),30,.26,.07,lR),
        pin('pxArmL',-17+q(3)*.5,-122+up+q(3),30*long,.86,.04,aL),
        ['pxTorso',j+lean*30,-96+up+q(4)*.4,45,lean,1],
        pin('pxArmR',19+q(5)*.5,-122+up+q(5),31*long,.14,.04,aR),
        pin('pxHead',j+lean*60+hx+q(6)*.4,-121+up+q(7)*.6+hy,80,.5,.78,hr+lean)];}
    case'lantern':{
      const w=t*9,fall=e.atk==='fall',drop=fall&&hit&&e.phase!=='rise',flat=e.phase==='splat';
      let crouch=0,tip=walk?s(w*.5)*.07:s(t*1.3)*.04,swing=s(t*2.6)*.34+(walk?s(w*.5+1)*.25:0),by=-46-(walk?Math.abs(s(w))*4:s(t*2)*2),spread=1;
      if(wind&&e.atk==='swing'){const k=ease(Math.min(1,a/.45));swing=1.5*k;tip=-.22*k}
      if(hit&&e.atk==='swing'){const k=ease(clamp(a/.13,0,1)),r=clamp((a-.3)/.35,0,1);swing=lerp(lerp(1.5,-1.85,k),0,r);tip=.3*k*(1-r)}
      if(wind&&fall){crouch=ease(Math.min(1,a/.45))*22;spread=1+crouch*.012;swing=R(-.12,.12)}
      if(hit&&fall){if(e.phase==='rise'){spread=.55;swing=.5}else if(e.phase==='hang'){tip=ease(Math.min(1,a/.3))*2.5;spread=.7+s(t*40)*.06;swing=R(-.5,.5)}else if(drop&&!flat){tip=2.6;spread=1.35;swing=s(t*30)*.2}}
      if(flat){tip=1.38+s(t*18)*Math.max(0,.2-a*.1);crouch=30;spread=1.45;swing=-1.1}
      if(hurt&&!flat){tip=-.3+s(t*22)*.08;swing=s(t*17)*.9}
      by+=crouch;
      const out=[],U=lnLegU(),L=lnLegL();
      for(let n=0;n<6;n++){
        const side=n%2?1:-1,row=Math.floor(n/2),ph=w+n*2.1,step=walk?s(ph):0,lift=walk?Math.max(0,Math.cos(ph))*14:0;
        const hx=side*8,hy=by-4,spreadX=(46+row*24)*spread,fx_=side*spreadX+step*12,air=e.air;
        const fy=air?by+30+s(t*13+n)*9+(drop&&!flat?-84:0):-lift,kx=side*(30+row*17)*spread+step*5,ky=by-34+row*9+(air?s(t*11+n*2)*7:0)+crouch*.25;
        out.push({row,l:[span(U,hx,hy,kx,ky,13-row),span(L,kx,ky,fx_,fy,12-row)]});
      }
      const back=out.filter(o=>o.row===2).flatMap(o=>o.l),front=out.filter(o=>o.row<2).sort((p,q)=>q.row-p.row).flatMap(o=>o.l);

      const px=j,py=by+6,c=Math.cos(tip),n_=Math.sin(tip),at=(dx,dy)=>[px+dx*c-dy*n_,py+dx*n_+dy*c];
      const PW=66,PH=PW*aspect('lnPost'),beam=at((.07-.78)*PW*-1,(.08-.95)*PH);
      const lamp=pin('lnLamp',beam[0],beam[1],42,.43,.04,swing),LH=42*aspect('lnLamp'),gx=(.5-.43)*42,gy=(.6-.04)*LH,cs=Math.cos(swing),sn=Math.sin(swing);
      e.glow=[beam[0]+gx*cs-gy*sn,beam[1]+gx*sn+gy*cs];
      return[...back,pin('lnPost',px,py,PW,.78,.95,tip,-1),...front,lamp,['lnEye',e.glow[0],e.glow[1],25,swing+(hit?-.12:0),1]];}
    case'lurker':{
      const asleep=!e.awake,sq=wind?1.14:hit?.9:1+(e.air?.04:s(t*5)*(asleep?0:.03)),y=asleep?-36:-44-(e.air?6:0);
      const out=[];
      if(!asleep){const U=lnLegU();for(const side of[-1,1]){const k=walk||e.air?s(t*16+side)*8:0;out.push(span(U,side*17,-24,side*28+k,e.air?-2+Math.abs(k):0,14))}}
      out.push(['trBloomBush',j,y,106*sq,hurt?s(t*24)*.25:e.air?clamp(e.vx*.0007,-.3,.3):0,1/sq]);
      if(!asleep){out.push(['lnEye',-4+j,y-9,26,.14,1],['lnEye',27+j,y-11,26,-.14,-1],['lgMouth',13+j,y+15,wind||hit?56:36,hit?.1:0,1])}
      return out}
    case'tumbler':{
      const roll=e.rollA||0,y=-42-(wind?Math.abs(s(t*30))*3:0),open=e.ai!=='idle'||hurt;
      const out=[['trMossBlock',j,y,92,hurt?s(t*20)*.2:roll,1]];

      out.push(['lnEye',14+j+(e.dizzy>0&&!hurt?s(t*14)*9:0),y-6+(e.dizzy>0?Math.cos(t*14)*6:0),open?40:30,e.dizzy>0?t*9:0,1]);
      return out}
  }
  return[];
}

function trailFoeOver(e){
  if(e.type==='wisdom')wisdomOver(e);
  if(e.type==='lantern'&&e.glow){const hot=e.ai!=='idle';X.save();X.globalCompositeOperation='lighter';X.globalAlpha=(hot?.5:.28)+Math.sin(e.t*9)*.05;
    X.drawImage(glowDot(hot?'#ff5a3c':'#ffb25a'),e.glow[0]-62,e.glow[1]-62,124,124);X.restore()}
}
const GLOWS={};
function glowDot(col){let c=GLOWS[col];if(!c){c=GLOWS[col]=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),g=x.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,col);g.addColorStop(.35,col+'77');g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,0,96,96)}return c}

const INF={list:[],area:null,dashAt:null,tick:0,told:false};
const INF_MAX=6,INF_LIFE=9,INF_SAP=.62;
const INF_SPOTS=[[-23,-93,-.5],[21,-97,.4],[-33,-60,-.9],[30,-58,.85],[-5,-108,-.1],[10,-37,.3],[-18,-33,-.4]];
const INF_ART=['trShroomA','trShroomC','trShroomB'];
function infest(n=2){
  if(G.training)return;if(INF.area!==G.area){INF.list=[];INF.area=G.area}
  for(let i=0;i<n;i++){
    if(INF.list.length>=INF_MAX){const o=INF.list.reduce((a,b)=>a.life<b.life?a:b);o.life=INF_LIFE;continue}
    const free=INF_SPOTS.map((_,k)=>k).filter(k=>!INF.list.some(m=>m.spot===k));
    INF.list.push({spot:free[Math.floor(Math.random()*free.length)],k:INF_ART[Math.floor(Math.random()*3)],t:0,life:INF_LIFE});
  }
  word(P.x,P.y-170,'IT\'S GROWING ON YOU','#d9a2ff',24);if(!INF.told){INF.told=true;word(P.x,P.y-140,'DASH to shake them off','#fff',24)}sfx('drip');
}
function infestUpdate(dt){
  if(INF.area!==G.area||P.state==='dead'||G.mode!=='play'){if(P.state==='dead'||INF.area!==G.area){INF.list=[];INF.area=G.area}return}
  if(P.dashAt!==INF.dashAt){INF.dashAt=P.dashAt;if(P.dashT>0&&INF.list.length){const m=INF.list.shift(),s=INF_SPOTS[m.spot];G.debris.push({k:m.k,x:P.x+s[0]*P.face,y:P.y+s[1],w:24,rot:s[2],vx:-P.face*R(120,260),vy:-R(220,420),vr:R(-12,12),t:.4,fl:FLOOR});sfx('drip',1.5);if(!INF.list.length)word(P.x,P.y-150,'CLEAN','#8dffb0',24)}}
  if(!INF.list.length)return;
  let sap=0;for(const m of INF.list){m.t+=dt;m.life-=dt;sap+=INF_SAP*Math.min(1,m.t/.8)}
  INF.list=INF.list.filter(m=>m.life>0);
  if(!G.won&&!G.training){P.hp=Math.max(Math.min(P.hp,1),P.hp-sap*dt);INF.tick-=dt;if(INF.tick<=0){INF.tick=1;if(sap>.2)word(P.x+R(-26,26),P.y-128,'-'+Math.max(1,Math.round(sap))+' SELF','#d9a2ff',20);
    fx({k:'twinkle',x:P.x+R(-24,24),y:P.y-R(40,110),vx:R(-20,20),vy:-50,r:6,col:'#d9a2ff',life:.6})}}
}
function drawInfest(){
  if(!INF.list.length||INF.area!==G.area||P.state==='dead')return;
  X.save();X.translate(P.x,P.y);X.scale(P.face,1);
  for(const m of INF.list){const s=INF_SPOTS[m.spot],g=ease(Math.min(1,m.t/.6))*(1+Math.sin(G.time*5+m.spot)*.07)*Math.min(1,.35+m.life*.5),w=24*g,h=w*aspect(m.k);
    X.save();X.translate(s[0],s[1]);X.rotate(s[2]);spr(m.k,0,-h*.34,w);X.restore()}
  X.restore();
}
const _trUP=updatePlayer;updatePlayer=function(dt){_trUP(dt);infestUpdate(dt)};
const _trDP=drawPlayer;drawPlayer=function(){_trDP();drawInfest()};

function bloom(x,delay=0,dmg=10){G.hazards.push({k:'bloom',x:clamp(x,40,G.area.w-40),t:-delay,warn:.85,dmg,spore:0,art:INF_ART[Math.floor(Math.random()*3)]})}

function rootSpike(x,delay=0,dmg=15){G.hazards.push({k:'root',x:clamp(x,40,G.area.w-40),t:-delay,warn:.8,dmg,tilt:R(-.2,.2)})}
function trailHazard(h,dt,th){
  const live=h.t>h.warn&&h.t<h.warn+(h.k==='root'?.3:.22),dx=Math.abs(P.x-h.x),tall=h.k==='root'?170:96;
  if(h.t>h.warn&&!h.burst){h.burst=1;sfx(h.k==='root'?'thud':'sand');dust(h.x,FLOOR,h.k==='root'?12:6);if(h.k==='root')shake=Math.max(shake,8);else for(let i=0;i<10;i++)fx({k:'puff',x:h.x+R(-34,34),y:FLOOR-R(10,80),vx:R(-90,90),vy:R(-120,-20),r:R(5,12),life:R(.3,.6)})}
  if(live){const near=dx<76&&P.y>FLOOR-tall-60;threat(th,dx<(h.k==='root'?34:46)&&P.y>FLOOR-tall,near,h.dmg,h.x);if(!near)threatEnd(th)}else if(h.t>h.warn+.3)threatEnd(th);
  if(h.t>h.warn+(h.k==='root'?.95:1.1))h.done=1;
}
function drawTrailHazard(h){
  const p=Math.min(1,h.t/h.warn),up=h.t>h.warn;
  if(!up){X.save();X.strokeStyle=p>.62&&Math.floor(h.t*15)%2?'#fff':h.k==='root'?'#ff7a3c':'#d97aff';X.lineWidth=3;X.setLineDash([9,6]);X.beginPath();X.ellipse(h.x,FLOOR+2,44,10,0,0,TAU);X.stroke();X.restore()}
  if(h.k==='bloom'){
    const q=h.t-h.warn,w=up?lerp(34,92,ease(Math.min(1,q/.1)))*(1-clamp((q-.7)/.4,0,1)*.7):12+p*22,al=up?1-clamp((q-.75)/.35,0,1):1,H_=w*aspect(h.art);
    spr(h.art,h.x+(up?0:Math.sin(h.t*40)*p*2),FLOOR+3-H_/2,w,0,1,1,al);
    if(up&&q<.5){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.5*(1-q*2);X.drawImage(glowDot('#d97aff'),h.x-80,FLOOR-130,160,160);X.restore()}
  }else{
    if(!up){X.save();X.fillStyle='#4a3524';for(let i=0;i<5;i++){const q=(h.t*3+i*.2)%1;X.fillRect(h.x-30+i*14,FLOOR-q*14*p,5,5)}X.restore();return}
    const q=h.t-h.warn,r=q<.09?ease(q/.09):1-clamp((q-.5)/.45,0,1),ht=190*r,k=trCrop('trSpike','trGnarl',.2,.1,.8,1,'#c9a888'),H_=ht,wd=Math.max(6,190/aspect(k));
    X.save();X.beginPath();X.rect(h.x-wd,FLOOR-260,wd*2,264);X.clip();X.translate(h.x,FLOOR+4);X.rotate(h.tilt);if(H_>2)X.drawImage(IMG[k],-wd/2,-H_,wd,190);X.restore();
  }
}

Object.assign(MOTEL_AI,{
  logger(e,dt,{dx,ad,d,may,go,face,move}){
    e.thornCd=(e.thornCd??R(0,1.5))-dt;
    if(e.ai==='idle'){face();move(ad>165?Math.sign(dx)*d.spd:ad<80?-Math.sign(dx)*50:0);
      if(may){if(ad<125&&P.y>FLOOR-70&&Math.random()<.45){e.atk='stomp';go('wind')}else if(ad<215){e.atk='whip';go('wind')}else if(ad<640&&e.thornCd<=0){e.atk='thorn';go('wind')}}}
    else if(e.ai==='wind'){move(0);if(e.at<.3)face();if(e.at>(e.atk==='whip'?.62:.72)){go('strike');e.n=0;if(e.atk==='whip')sfx('bigswish',.8)}}
    else if(e.atk==='whip'){move(0);if(e.at>.06&&e.at<.28)melee(e,236,150,14);if(e.at>.09&&!e.n){e.n=1;sfx('hit',.6);dust(e.x+e.face*190,FLOOR,6)}if(e.at>.7){go('idle');e.cd=R(1,2)}}
    else if(e.atk==='thorn'){move(0);const n=G.areaI>3?4:3;
      if(e.n<n&&e.at>e.n*.22){const mx=e.x+e.face*24,my=e.y-150,base=Math.atan2(P.y-60-my,P.x-mx);
        for(const o of e.n%2?[-.09,.09]:[0,-.2,.2])G.shots.push({k:trThorn(),x:mx,y:my,vx:Math.cos(base+o)*370,vy:Math.sin(base+o)*370,g:0,w:34,r:9,dmg:7,life:3,spin:14*e.face,rot:base});sfx('shoot',.8);e.n++}
      if(e.at>n*.22+.4){go('idle');e.thornCd=R(3.2,5);e.cd=R(1.1,2.1)}}
    else{move(0);if(!e.n&&e.at>.07){e.n=1;shake=Math.max(shake,13);sfx('slam');dust(e.x+e.face*40,FLOOR,16);quakes(e.x+e.face*30,330,10);melee(e,110,100,12)}if(e.at>.75){go('idle');e.cd=R(1.3,2.4)}}
  },
  pixie(e,dt,{dx,ad,d,may,go,face,move,hover}){
    e.blinkCd=(e.blinkCd??R(2,4))-dt;
    if(e.ai==='idle'){face();hover(d.hover+Math.sin(e.t*1.3+e.skin)*22);

      const hold=Math.sin(e.t*2.7+e.skin)>.35;move(hold?0:ad<150?-Math.sign(dx)*d.spd*1.5:ad>330?Math.sign(dx)*d.spd:Math.sin(e.t*3.9+e.skin)*140);
      if(e.blinkCd<=0&&ad<640){e.blinkCd=R(2.6,4.6);fx({k:'ring',x:e.x,y:e.y-90,r:56,col:'#d9a2ff',life:.3});stars(e.x,e.y-90,6,'#d9c2ff');e.x=clamp(P.x+(Math.random()<.5?-1:1)*R(130,270),60,G.area.w-60);stars(e.x,e.y-90,6,'#d9c2ff');sfx('reflect')}
      if(may&&ad<520){e.atk=ad<200&&Math.random()<.68?'touch':'grow';go('wind')}}
    else if(e.ai==='wind'){move(0);e.vy*=Math.pow(.02,dt);if(e.at<.4)face();
      if(e.atk==='touch')hover(62);
      if(e.at>(e.atk==='touch'?.55:.82)){go('strike');e.n=0;e.th=null;
        if(e.atk==='touch'){const a=Math.atan2(P.y-(e.y-e.h/2)-55,dx);e.vx=Math.cos(a)*430;e.vy=Math.sin(a)*300;sfx('swish',1.3)}
        else{const lead=clamp(P.vx*.35,-120,120);[0,lead+110*e.face,-130*e.face].forEach((o,i)=>bloom(P.x+o,i*.18,10));if(G.areaI>4)bloom(P.x+240*e.face,.5,10);note(880,.5,{type:'sine',v:.14,echo:.5});note(1318,.6,{type:'sine',v:.1,in:.12,echo:.5})}}}
    else if(e.atk==='touch'){e.vx*=Math.pow(.22,dt);if(e.at<.34){const hp=P.hp;melee(e,92,96,6);if(P.hp<hp)infest(2+(G.areaI>4?1:0))}else e.vy=lerp(e.vy,-170,1-Math.pow(.03,dt));if(e.at>.75){go('idle');e.cd=R(1.7,3)}}
    else{move(0);hover(d.hover);if(e.at>.5){go('idle');e.cd=R(2.2,3.6)}}
  },
  lantern(e,dt,{dx,ad,d,may,go,face,move}){
    e.fallCd=(e.fallCd??R(0,2))-dt;
    if(e.ai==='idle'){e.phase='';face();if(!e.air){const scuttle=Math.sin(e.t*2.3+e.skin)>-.45;move(!scuttle?0:ad>135?Math.sign(dx)*d.spd*1.5:ad<70?-Math.sign(dx)*70:0)}
      if(may&&!e.air){if(ad<190&&Math.random()<.6){e.atk='swing';go('wind')}else if(ad<520&&e.fallCd<=0){e.atk='fall';go('wind')}}}
    else if(e.ai==='wind'){move(0);if(e.at<.35)face();if(e.at>(e.atk==='fall'?.65:.56)){go('strike');e.n=0;
        if(e.atk==='fall'){e.phase='rise';e.air=true;e.y=FLOOR-2;e.vy=-900;sfx('jump',.5);dust(e.x,FLOOR,10);word(e.x,e.y-e.h-24,'LOOK UP','#ff9a5a',28)}else sfx('bigswish',.7)}}
    else if(e.atk==='swing'){move(0);if(e.at>.06&&e.at<.3)melee(e,178,128,13);if(e.at>.66){go('idle');e.cd=R(.9,1.8)}}
    else if(e.phase==='rise'){e.vx=clamp((P.x-e.x)*3,-430,430);e.aimX=e.x;if(e.vy>-90||e.at>.7){e.phase='hang';e.at=0}}
    else if(e.phase==='hang'){

      e.vy=-1500*dt;if(e.at<.34)e.vx=clamp((P.x-e.x)*4,-380,380);else e.vx=0;if(e.at>.56){e.phase='drop';e.at=0;e.vy=620;e.th=null;sfx('bigswish',.55)}}
    else if(e.phase==='drop'){
      e.vx=0;e.vy+=1600*dt;if(e.y<FLOOR-14)melee(e,80,128,30);
      if(e.y>=FLOOR-14){e.phase='splat';e.at=0;e.y=FLOOR;e.vy=0;e.air=false;melee(e,96,90,30);threatEnd(e.th);shake=Math.max(shake,17);sfx('slam');sfx('porcelain');dust(e.x,FLOOR,18);fx({k:'ring',x:e.x,y:FLOOR,r:150,flat:1,col:'#ffb25a',life:.4});

        const cost=Math.round(e.max*.19);e.hp-=cost;e.flashT=.12;fx({k:'word',x:e.x,y:e.y-96,s:''+cost,col:'#ff9a5a',size:30,life:.8});word(e.x,e.y-130,'CRUNCH','#ffd98a',30);
        if(e.hp<=0){bonus('GRAVITY HELPED',300,10);killEnemy(e)}}}
    else if(e.phase==='splat'){e.vx*=Math.pow(.01,dt);if(e.at>1.9){go('idle');e.phase='';e.fallCd=R(4,6.5);e.cd=R(.7,1.4)}}
    else{go('idle');e.phase=''}
  },
  lurker(e,dt,{dx,ad,d,may,go,face,move}){
    if(!e.awake){e.vx=0;if(ad<200||e.hp<e.max||e.at>9){e.awake=true;go('idle');e.cd=.35;word(e.x,e.y-100,'!!','#c4e08a',34);sfx('warn');for(let i=0;i<8;i++)fx({k:'puff',x:e.x+R(-44,44),y:e.y-R(10,60),vx:R(-80,80),vy:R(-120,-30),r:R(4,9),life:.4})}return}
    if(e.ai==='idle'){face();if(!e.air){e.vx*=Math.pow(.02,dt);if(e.at>.34){e.at=0;e.air=true;e.vy=-R(250,380);e.vx=(ad>110?Math.sign(dx):Math.random()<.5?-1:1)*d.spd}}
      if(may&&ad<250&&!e.air)go('wind')}
    else if(e.ai==='wind'){move(0);face();if(e.at>.46){go('strike');e.air=true;e.vy=-430;e.vx=clamp(dx*1.9,-470,470);sfx('chomp')}}
    else{if(e.at<.62)melee(e,58,62,11);if(!e.air)e.vx*=Math.pow(.01,dt);if(e.at>.85&&!e.air){go('idle');e.cd=R(1.1,2.1)}}
  },
  tumbler(e,dt,{dx,ad,d,may,go,face,move}){
    e.rollA=(e.rollA||0)+e.vx*e.face*dt/40;
    if(e.ai==='idle'){face();move(ad>260?Math.sign(dx)*d.spd:ad<150?-Math.sign(dx)*d.spd:0);if(may&&ad<600&&!e.air){go('wind');e.dir=dx>0?1:-1}}
    else if(e.ai==='wind'){move(0);e.face=e.dir=dx>0?1:-1;e.rollA-=dt*9*Math.min(1,e.at/.5);if(Math.random()<dt*26)dust(e.x-e.face*34,e.y,1);if(e.at>.75){go('strike');e.vx=e.dir*520;sfx('rev',.6)}}
    else if(e.atk!=='rest'){
      e.vx=e.dir*520;if(!e.air&&Math.random()<dt*22)dust(e.x-e.dir*34,e.y,1);melee(e,52,56,13);
      const wall=e.x<=e.w/2+2||e.x>=G.area.w-e.w/2-2;
      if(wall||e.at>1.35){if(wall){shake=Math.max(shake,10);sfx('thud');spark(e.x+e.dir*40,e.y-40,true)}e.atk='rest';e.at=0;e.dizzy=1.3;e.vx=-e.dir*120;e.air=true;e.vy=-260;threatEnd(e.th)}}
    else{if(!e.air)e.vx*=Math.pow(.02,dt);if(e.at>1.35){e.atk='';go('idle');e.cd=R(.9,1.8)}}
  }
});

Object.assign(ETYPE,{
 wisdom:{hp:2300,w:196,h:330,spd:34,weight:3,boss:1,title:'THE WISDOM TREE',col:'#ffd98a',trail:1},
 sapsac:{hp:62,w:58,h:62,spd:0,weight:1,prop:1,col:'#ffb52e',trail:1}
});
const WT={mult:[.14,.3,.5,.74,1.2],regrow:30,swell:4,shade:84,burn:23,callT:2.5,beamT:3.3};

const WT_FACE=-1;

const WT_LEGS=[
 {h:[-34,-84],k:[-168,-92],f:-212,ph:0},{h:[-16,-66],k:[-96,-54],f:-104,ph:Math.PI},
 {h:[20,-66],k:[100,-54],f:108,ph:Math.PI*.5},{h:[38,-84],k:[170,-92],f:214,ph:Math.PI*1.5}
];
function wtKnee(e,n){
  const L=WT_LEGS[n],walk=Math.abs(e.vx)>8&&e.stun<=0,s=walk?Math.sin(e.t*2.6+L.ph):0,up=walk?Math.max(0,Math.cos(e.t*2.6+L.ph))*16:0,sag=e.stun>0?18:0;
  return{k:[L.k[0]+s*10,L.k[1]-up*.8+sag],f:[L.f+s*20+(sag?Math.sign(L.f)*16:0),-up],h:[L.h[0],L.h[1]+sag*1.4]};
}
function wtArt(){
  trCrop('wtCrown','trOakB',0,0,1,.68,'#9aa682');
  trCrop('wtTrunk','trGnarl',0,.34,1,1,'#d9bfa6');
  trCrop('wtRoot','trBare',.4,.62,.66,.93,'#d9bda0');
  trCrop('wtBranch','trBare',0,0,1,1,'#bda38c');
  trCrop('wtBrow','trBare',0,.13,.3,.27,'#8a6a52');
  mtDye('wtEye','eye','#ffd79a');mtDye('wtMouth','mouthO','#9c6a48');mtDye('wtSac','orbPearl','#ffa51e');mtDye('wtHusk','orbPearl','#6b3f12');
  if(!IMG.wtHollow){const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),g=x.createRadialGradient(48,48,8,48,48,47);g.addColorStop(0,'#0c0503');g.addColorStop(.66,'#1a0c06ee');g.addColorStop(1,'#1a0c0600');x.fillStyle=g;x.fillRect(0,0,96,96);IMG.wtHollow=c}
}
function wisdomParts(e){
  wtArt();
  const t=e.t,a=e.at,s=Math.sin,wind=e.ai==='wind',hit=e.ai==='strike',hurt=e.stun>0,walk=Math.abs(e.vx)>8&&!hurt;
  let lean=s(t*.9)*.018+(walk?s(t*2.6)*.022:0),by=(walk?-Math.abs(s(t*2.6))*6:s(t*1.3)*3),armF=1.02+s(t*1.1)*.07,armB=-1.0-s(t*1.1+1.7)*.07,reach=1,gape=1+s(t*2)*.04,squint=1;
  if(wind&&e.atk==='sweep'){const k=ease(Math.min(1,a/.65));armF=lerp(1,-.35,k);lean=-.09*k;gape=1.2}
  if(hit&&e.atk==='sweep'){const k=ease(clamp(a/.15,0,1)),r=clamp((a-.45)/.4,0,1);armF=lerp(lerp(-.35,2.12,k),1,r);reach=1+.42*k*(1-r);lean=.12*(1-r);gape=1.4}

  let reachB=1;
  if((wind||hit)&&e.atk==='sweep'&&e.side!==WT_FACE){const swing=armF;armF=1.02+s(t*1.1)*.07;armB=-swing;reachB=reach;reach=1;lean=-lean}
  if((wind||hit)&&e.atk==='roots'){const k=ease(Math.min(1,a/.4));armF=lerp(1,1.9,k);armB=lerp(-1,-1.9,k);by+=wind?10*k:8;gape=1.15}
  if((wind||hit)&&e.atk==='swarm'){gape=1.35+s(t*34)*.12;armF=.7;armB=-.7;lean=-.07}
  if((wind||hit)&&e.atk==='sun'){const k=ease(Math.min(1,a/.8));armF=lerp(1,.18,wind?k:1);armB=lerp(-1,-.18,wind?k:1);lean=wind?-.05:0;gape=hit?1.55:1+k*.3;squint=hit?.72:1}
  if((wind||hit)&&e.atk==='knots'){lean=s(t*30)*.04;gape=1.2}
  if(hurt){lean=-.15+s(t*17)*.025;by+=22;armF=1.75;armB=-1.75;gape=1.5;squint=.5}
  const rot=(dx,dy)=>{const c=Math.cos(lean),n=Math.sin(lean),y=dy+80;return[dx*c-y*n,-80+by+dx*n+y*c]};
  const at=(k,dx,dy,w,r=0,m=1)=>{const[x,y]=rot(dx,dy);return[k,x,y,w,r+lean,m]};
  const legs=[],joint=[];
  WT_LEGS.forEach((L,n)=>{const q=wtKnee(e,n),h=[q.h[0],q.h[1]+by];
    legs.push(span('wtRoot',h[0],h[1],q.k[0],q.k[1],n===1||n===2?50:44),span('wtRoot',q.k[0],q.k[1]-6,q.f[0],q.f[1]+4,n===1||n===2?40:34));
    joint.push(['lgStump',q.f[0],q.f[1]-10,88,0,n<2?-1:1])});
  const shF=rot(52,-196),shB=rot(-52,-196);
  const trunkW=250,trunkH=244;
  const trunk=(dx,sx)=>{const w=trunkH/aspect('wtTrunk');return at('wtTrunk',dx,-44-trunkH/2,w,0,sx*trunkW/w)};
  const eyeY=squint,mw=96*gape;
  return[
    at('wtCrown',-8,-272,296,s(t*.7)*.02),
    pin('wtBranch',shB[0],shB[1],104*reachB,.55,.93,armB+lean,-1),
    legs[0],legs[1],legs[6],legs[7],
    trunk(-30,.82),trunk(30,-.82),trunk(0,1),
    legs[2],legs[3],legs[4],legs[5],...joint,
    at('wtHollow',-41,-190,96,-.14),at('wtHollow',45,-193,96,.14),at('wtHollow',5,-112+(gape-1)*18,128*(.8+gape*.22)),
    at('wtEye',-41,-188,66,-.16,1),at('wtEye',45,-191,66,.16,-1),
    at('wtBrow',-48,-218,84,.5+(squint<1?.12:0),1),at('wtBrow',52,-221,84,-.5-(squint<1?.12:0),-1),
    at('wtMouth',5,-108+(gape-1)*20,mw*.88,s(t*1.7)*.05,1),
    pin('wtBranch',shF[0],shF[1],112*reach,.55,.93,armF+lean,1),
    at('wtCrown',-96,-322,138,-.3),at('wtCrown',100,-330,146,.28,-1),at('wtCrown',4,-352,170,s(t*.9+1)*.03)
  ];
}
function wisdomOver(e){
  const hot=e.ai!=='idle'&&e.stun<=0,sun=e.atk==='sun'&&e.ai!=='idle'&&e.stun<=0;
  X.save();X.globalCompositeOperation='lighter';
  for(const[x,y]of[[-41,-188],[45,-191]]){X.globalAlpha=(hot?.62:.34)+Math.sin(e.t*5+x)*.08;const r=sun?70:30;X.drawImage(glowDot(sun?'#ffe27a':'#ff5233'),x-r,y-r+(e.stun>0?22:0),r*2,r*2)}
  if(sun){X.globalAlpha=.4;X.drawImage(glowDot('#ffd24a'),-190,-470,380,380)}
  X.restore();
}

const wtSacs=e=>G.enemies.filter(o=>o.type==='sapsac'&&o.boss===e&&!o.dead);
const wtPopped=e=>e.sacs?e.sacs.filter(o=>o.gone>0||o.grow<1).length:0;
function wtSetup(e){
  e.sacs=[0,1,2,3].map(n=>{const o=makeEnemy('sapsac',e.x,{spawnT:0,skin:n});o.boss=e;o.n=n;o.gone=0;o.grow=1;o.counts=false;return o});
  G.enemies.push(...e.sacs);e.sunCd=6.5;e.cd=2.4;e.hint=0;e.face=WT_FACE;e.side=P.x<e.x?-1:1;
  word(e.x,e.y-e.h-6,'I KEEP WHAT YOU FORGET','#ffd98a',34);sfx('rumble');shake=14;
}
function wtSacUpdate(o,dt){
  const e=o.boss;o.t+=dt;o.flashT-=dt;o.squash=Math.max(0,o.squash-dt*7);
  if(!e||e.dead){o.dead=true;return}
  const q=wtKnee(e,o.n);o.x=clamp(e.x+q.k[0]*e.face,20,G.area.w-20);o.y=e.y+q.k[1]+36;o.face=e.face;o.vx=o.vy=0;o.air=false;o.stun=0;o.juggle=0;o.chaseT=0;o.ai='idle';
  if(o.gone>0){o.gone-=dt;if(o.gone<=0){o.grow=0;sfx('drip',.6)}}
  else if(o.grow<1){o.grow=Math.min(1,o.grow+dt/WT.swell);if(o.grow>=1){o.hp=o.max;stars(o.x,o.y-30,8,'#ffc24a');word(o.x,o.y-80,'IT GREW BACK','#ffc24a',22)}}

  o.ghost=o.gone>0||o.grow<1?.1:0;
}
function wtPop(o){
  const e=o.boss;o.gone=WT.regrow+R(-1.5,1.5);o.grow=0;o.hp=0;
  sfx('splash');sfx('die',1.4);shake=Math.max(shake,12);hitstop=Math.max(hitstop,.1);spark(o.x,o.y-30,true);
  for(let i=0;i<(GFX.fast?8:16);i++)fx({k:'shard',x:o.x+R(-14,14),y:o.y-30,vx:R(-330,330),vy:R(-460,-60),r:R(4,10),rot:R(0,TAU),vr:R(-10,10),col:i%2?'#ffb52e':'#ffe08a',life:R(.4,.8)});
  bonus('SAP SPILT',350,14);
  const n=wtPopped(e);word(o.x,o.y-96,n>=4?'ALL FOUR!':n+' / 4 POPPED','#ffd24a',n>=4?38:28);
  e.hp-=70;e.flashT=.2;
  if(n>=4){e.stun=4;e.ai='idle';e.atk='';e.at=0;e.poise=0;word(e.x,e.y-e.h-20,'ITS SAP IS GONE. HIT IT!','#ffe56b',36);flash=.35;flashCol='#ffd24a';slowmo=.6;sfx('full')}
  if(e.hp<=0&&!e.dead)killEnemy(e);
}
const _wtHit=hitEnemy;hitEnemy=function(e,h){
  if(e.type==='sapsac'){
    if(e.dead||e.gone>0||e.grow<1)return;
    e.hp-=h.dmg;e.flashT=.09;e.squash=1;impactFx(e.x,e.y-30,h);sfx('drip',R(.8,1.2));hitstop=Math.max(hitstop,h.stop||0);
    fx({k:'word',x:e.x+R(-18,18),y:e.y-66,s:''+Math.round(h.dmg),col:'#ffc24a',size:22,life:.5});
    G.combo++;G.comboT=2.2;G.best=Math.max(G.best,G.combo);style(h.dmg*.65+2,h.id);styleHit(e,h,false);P.meter=Math.min(100,P.meter+(ULT_IDS.has(h.id)?0:h.dmg*.3));
    if(e.hp<=0)wtPop(e);return;
  }
  if(e.type!=='wisdom')return _wtHit(e,h);
  if(e.dead)return;
  const n=wtPopped(e),mult=WT.mult[n],dmg=Math.max(1,h.dmg*mult),down=e.stun>0;
  e.poise=-1e9;
  _wtHit(e,{...h,dmg,kx:0,ky:0,launch:false,spike:false,chase:false});
  e.face=WT_FACE;
  if(e.dead)return;e.poise=0;e.vx=0;
  if(!n){e.hint-=1;if(e.hint<=0){e.hint=14;word(e.x+R(-30,30),e.y-250,'BARELY FEELS IT. POP THE SAP SACS','#ffc24a',24)}}

  if(n&&!down){e.reel=(e.reel||0)+dmg;if(e.reel>=210){e.reel=0;e.stun=1.8;e.ai='idle';e.atk='';word(e.x,e.y-e.h-20,'IT REELS','#ffe56b',34);sfx('full')}}
};
const _wtUpd=updateEnemy;updateEnemy=function(e,dt){
  if(e.type==='sapsac'){wtSacUpdate(e,dt);return}
  if(e.type!=='wisdom')return _wtUpd(e,dt);
  e.face=WT_FACE;
  if(e.spawnT<=0&&!e.sacs)wtSetup(e);
  e.air=false;e.vy=0;e.y=FLOOR;e.chaseT=0;e.juggle=0;e.spiked=false;
  _wtUpd(e,dt);
  e.face=WT_FACE;
  if(!e.dead){e.y=FLOOR;e.vy=0;e.air=false;e.x=clamp(e.x,190,G.area.w-190)}
};

const wtSunOn=()=>G.enemies.find(e=>e.type==='wisdom'&&!e.dead&&e.atk==='sun'&&e.stun<=0&&(e.ai==='wind'||e.ai==='strike'));
const wtShaded=()=>(G.area.covers||[]).some(x=>Math.abs(P.x-x)<WT.shade)&&P.y>FLOOR-96;
function wtBurn(e,dt){
  if(wtShaded()||P.state==='dead'||G.won){e.burnT=0;return}
  P.hp-=endlessDmg(WT.burn)*dt;e.burnT=(e.burnT||0)-dt;
  if(e.burnT<=0){e.burnT=.42;flash=Math.max(flash,.2);flashCol='#ffd24a';sfx('hurt',1.5);word(P.x,P.y-160,'BURNING','#ff9a3c',28);shake=Math.max(shake,5);MS.taken++;styleHurt()}
  for(let i=0;i<2;i++)if(Math.random()<dt*22)fx({k:'puff',x:P.x+R(-24,24),y:P.y-R(20,100),vx:R(-20,20),vy:-R(60,140),r:R(3,7),life:.4});
  if(P.hp<=0){P.hp=1;P.inv=0;hurtPlayer(99,e.x)}
}
Object.assign(MOTEL_AI,{
  wisdom(e,dt,{dx,ad,go,move}){
    const rage=e.hp<e.max*.5;e.sunCd-=dt;
    if(rage&&!e.raged){e.raged=true;e.sunCd=Math.min(e.sunCd,5);word(e.x,e.y-e.h-24,'YOU WERE NOT MEANT TO REMEMBER','#ff6a4a',34);glitch=1;flash=.35;flashCol='#ffb45a';shake=22;sfx('rumble');sfx('error');
      wtSummon(e,['lurker','pixie'])}
    if(e.ai==='idle'){move(ad>300?Math.sign(dx)*e.d.spd*(rage?1.35:1):0);
      if(Math.abs(e.vx)>14){const step=Math.floor((e.t*2.6)/Math.PI);if(step!==e.step){e.step=step;shake=Math.max(shake,4);sfx('thud',.5);dust(e.x+(step%2?110:-110),FLOOR,5)}}
      if(e.cd<=0&&P.state!=='dead'){
        let atk;if(e.sunCd<=0)atk='sun';
        else{const o=['roots','swarm','roots'];if(ad<320)o.push('sweep','sweep','sweep');if(rage)o.push('knots','swarm');do{atk=o[Math.floor(Math.random()*o.length)]}while(atk===e.last&&Math.random()<.8);
          if(atk==='swarm'&&wtMinions()>=(rage?5:4))atk=ad<320?'sweep':'roots'}
        e.atk=e.last=atk;go('wind');e.side=Math.sign(dx)||WT_FACE;
        if(atk==='sun'){word(P.x,P.y-185,'GET UNDER THE LEAVES','#ffe27a',36);sfx('siren',.7);note(196,2.4,{type:'sawtooth',v:.1,slide:392})}
        if(atk==='swarm')sfx('rev',1.5)}}
    else if(e.ai==='wind'){move(0);const T={sweep:.78,roots:.72,swarm:1,sun:WT.callT,knots:.8}[e.atk]*(rage&&e.atk!=='sun'?.85:1);if(e.at<.35&&e.atk==='sweep'&&Math.abs(dx)>6)e.side=Math.sign(dx);
      if(e.at>T){go('strike');e.n=0;e.burnT=0;
        if(e.atk==='sweep'){sfx('bigswish',.6);shake=8}
        if(e.atk==='sun'){sfx('launch',.5);shake=10;flash=.3;flashCol='#fff2b0'}
        if(e.atk==='swarm')wtSummon(e,wtPick(rage?3:2))}}
    else if(e.atk==='sweep'){move(0);if(e.at>.08&&e.at<.34){e.face=e.side||WT_FACE;melee(e,318,130,19);e.face=WT_FACE}if(e.at>.14&&!e.n){e.n=1;shake=Math.max(shake,14);sfx('slam');dust(e.x+(e.side||WT_FACE)*230,FLOOR,16);if(rage)quakes(e.x+(e.side||WT_FACE)*240,360,11)}if(e.at>1){go('idle');e.cd=rage?R(.7,1.4):R(1.2,2.1)}}
    else if(e.atk==='roots'){move(0);const n=rage?7:5,gap=rage?.34:.42;if(e.n<n&&e.at>e.n*gap){rootSpike(P.x+(e.n%3===2?P.vx*.4:0),0,15);if(rage&&e.n%3===1)bloom(P.x+(Math.random()<.5?-150:150),.1,10);e.n++}if(e.at>n*gap+1){go('idle');e.cd=rage?R(.7,1.3):R(1.2,2)}}
    else if(e.atk==='swarm'){move(0);if(e.at>.6){go('idle');e.cd=rage?R(1.2,2):R(1.8,2.8)}}
    else if(e.atk==='knots'){move(0);if(e.n<9&&e.at>e.n*.22){G.drops.push({k:'trPebble',fl:FLOOR,x:clamp(e.n%3===0?P.x:P.x+R(-300,300),60,G.area.w-60),y:30,vy:0,wait:.7,w:56,foe:1,dmg:10,t:0});e.n++;sfx('warn')}if(e.at>2.9){go('idle');e.cd=R(.9,1.6)}}
    else if(e.atk==='sun'){move(0);wtBurn(e,dt);if(e.at>WT.beamT*(rage?1.15:1)){go('idle');e.atk='';e.sunCd=rage?R(10,12.5):R(13,16);e.cd=1.3}}
    else{go('idle');e.cd=1}
  }
});
const wtMinions=()=>G.enemies.filter(o=>!o.dead&&o.type!=='wisdom'&&o.type!=='sapsac').length;
const wtPick=n=>{const o=['wasp','moth','beetle','spider','dragonfly','wasp','spider'];return Array.from({length:n},()=>o[Math.floor(Math.random()*o.length)])};
function wtSummon(e,list){
  list.forEach((type,i)=>{if(wtMinions()>=6)return;
    const x=clamp(e.x+(i%2?1:-1)*R(130,300),70,G.area.w-70),o=makeEnemy(type,x,{spawnT:.5+i*.2});o.skin=Math.floor(R(0,24));o.cd=R(1,2);o.counts=false;if(type==='lurker')o.awake=false;G.enemies.push(o);
    for(let k=0;k<8;k++)fx({k:'line',x:e.x+R(-60,60),y:e.y-R(260,340),x2:x+R(-20,20),y2:o.y-o.h/2+R(-20,20),w:R(1,3),col:'#c8ff8a',life:.35})});
  word(e.x,e.y-e.h+16,'COME, SMALL THINGS','#c8ff8a',28);
}

function drawSacs(){
  for(const o of G.enemies){if(o.type!=='sapsac'||o.dead||!o.boss||o.boss.spawnT>0)continue;
    const cy=o.y-34,g=o.gone>0?0:ease(o.grow),pulse=1+Math.sin(G.time*4+o.n*1.9)*.06+o.squash*.18;
    if(g<.12){spr('wtHusk',o.x,cy+8,22,0,1,.7,.9);continue}
    const w=52*g*pulse*(o.hp<o.max*.5&&o.grow>=1?.9:1);
    X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.45*g+Math.sin(G.time*4+o.n)*.1;X.drawImage(glowDot('#ffb52e'),o.x-w,cy-w,w*2,w*2);X.restore();
    X.strokeStyle='#5a3410';X.lineWidth=5;X.beginPath();X.moveTo(o.x,cy-w*.62);X.lineTo(o.x,cy-w*.34);X.stroke();
    spr('wtSac',o.x,cy,w,Math.sin(G.time*2+o.n)*.1,2-pulse,pulse*1.1);
    if(o.flashT>0)spr(tintKey('wtSac'),o.x,cy,w,0,1,1.1,.8);
    if(o.grow>=1&&o.hp<o.max){X.fillStyle='#0008';X.fillRect(o.x-22,cy-w*.7-8,44,4);X.fillStyle='#ffb52e';X.fillRect(o.x-21,cy-w*.7-7,42*Math.max(0,o.hp/o.max),2)}
  }
}
function tintKey(k){const id=k+'~w';if(!IMG[id])IMG[id]=tinted(k,'#fff');return id}
function drawCovers(){
  const A=G.area;if(!A.covers)return;const sun=wtSunOn();
  for(const x of A.covers){
    X.save();X.fillStyle=sun?'rgba(8,24,10,.62)':'rgba(8,16,8,.3)';X.beginPath();X.ellipse(x,FLOOR+3,WT.shade+8,11,0,0,TAU);X.fill();X.restore();
    const sw=Math.sin(G.time*.9+x)*.012,w=224,h=w*aspect('trOak');
    spr('trOak',x,FLOOR+5-h/2,w,sw);
    spr(trCrop('coverLeaf','trOak',0,0,1,.62),x+4,FLOOR-h*.64,w*.92,-sw*1.5,-1,1,.92);
    if(sun&&sun.ai==='wind'&&Math.floor(G.time*7)%2){X.save();X.strokeStyle='#8dffb0';X.lineWidth=3;X.setLineDash([10,7]);X.beginPath();X.ellipse(x,FLOOR+3,WT.shade,11,0,0,TAU);X.stroke();X.restore()}
  }
}
function drawSunbeams(){
  const e=wtSunOn();if(!e||!G.area.covers)return;
  const A=G.area,cy=Math.round(G.camY||0),top=-cy-40,bot=FLOOR+12,live=e.ai==='strike',k=live?1:clamp(e.at/WT.callT,0,1);

  const cuts=[...A.covers].sort((p,q)=>p-q),gaps=[];let from=0;for(const x of cuts){gaps.push([from,x-WT.shade]);from=x+WT.shade}gaps.push([from,A.w]);
  const lo=G.cam-300,hi=G.cam+W+300;
  X.save();X.globalCompositeOperation='lighter';
  for(const[a,b]of gaps){if(b<lo||a>hi||b-a<4)continue;
    if(!live){X.globalAlpha=.14*k+.05*Math.sin(G.time*14);X.fillStyle='#ffd24a';X.fillRect(a,bot-14,b-a,14);continue}
    X.globalAlpha=.2+Math.sin(G.time*22+a)*.03;X.fillStyle='#ffb020';X.fillRect(a,top,b-a,bot-top);
    for(let x=a+14;x<b-8;x+=46){const w=12+Math.sin(G.time*9+x)*6;X.globalAlpha=.2+.1*Math.sin(G.time*13+x*.3);X.fillStyle='#fff0b0';X.beginPath();X.moveTo(x-w*.3,top);X.lineTo(x+w*.3,top);X.lineTo(Math.min(b,x+w),bot);X.lineTo(Math.max(a,x-w),bot);X.fill()}
    X.globalAlpha=.55;X.fillStyle='#fff6c8';X.fillRect(a,bot-6,b-a,6);
    if(Math.random()<.3)fx({k:'twinkle',x:R(Math.max(a,lo),Math.min(b,hi)),y:FLOOR-R(0,50),vx:0,vy:-60,r:R(3,7),col:'#ffe27a',life:.35});
  }
  X.restore();

  if(wtShaded()){txtW('SHADE',P.x,P.y-176,26,'#8dffb0')}
  else{const near=cuts.reduce((p,q)=>Math.abs(q-P.x)<Math.abs(p-P.x)?q:p),d=Math.sign(near-P.x)||1,x=P.x+d*(66+Math.sin(G.time*12)*7);goArrow(x,P.y-150,d>0?0:Math.PI);txtW('LEAVES',x,P.y-172,24,'#8dffb0')}
}
function txtW(s,x,y,size,col){X.save();X.font=`${size}px "VT323",monospace`;X.textAlign='center';X.fillStyle='#000';X.fillText(s,x+2,y+2);X.fillStyle=col;X.fillText(s,x,y);X.restore()}
const _wtPlats=drawPlats;drawPlats=function(){drawCovers();_wtPlats()};
const _wtAim=drawStingAim;drawStingAim=function(){drawSacs();_wtAim()};
const _wtFx=fxDraw;fxDraw=function(){drawSunbeams();_wtFx()};

const TR=5;

const TRL=(sky,haze,far,mid,decor,land,o={})=>({sky,haze,far,mid,decor,land,...o});
const GREEN_FAR=['trPine','trPineB','trPineC','trOakB','trBirchB','trPine','trBirchThin','trOak'];
const DECOR=['trShrubA','trShrubB','trShrubC','trBushA','trBushB','trTuft','trGrassB','trGrassC','trRockLow','trRockC','trPebble','trLupin','trDaisyB','trWeedA'];
const logP=(x,y,w=180,k='trLogMoss')=>({k,x,y,w,top:k==='trTable'?.16:k==='trHedgeBlock'?.16:.24,still:1,stilts:1});
const TRAIL_AREAS=[
 {name:'trail.dll',sub:'the sign says it is a short walk. the sign is lying.',song:'field',w:1700,long:1,
  sky:['#33406e','#7c88b4','#d8c4b8'],ground:['#6b6350','#221d14'],
  trunks:['oak','gnarl','oak','birch'],trail:TRL('trSkyDay','#8c98bc',GREEN_FAR,['trPine','trOak','trBirch','trPineB','trBushBig','trBirchB'],DECOR,
   [['trSignA',.05,92,.9],['trMailbox',.09,62,.92],['trFence3',.15,230,.9],['trCabin',.28,360,.6],['trBench',.35,150,.88],['trBarrels',.41,78,.84],['trWell',.5,130,.74],['trCart',.6,220,.82],['trFence2',.68,200,.9],['trStump',.74,170,.88],['trSignB',.8,70,.92],['trLampB',.87,58,.9],['trFenceBroke',.93,90,.9]]),
  plats:[logP(520,296),logP(980,236,160,'trTable'),logP(1420,298)],
  waves:[['logger','lurker'],['wasp','wasp','pixie','capling'],['tumbler','lurker','spider','pixie'],['logger','logger','moth','lurker']],
  props:[],front:[['trGrassWide',160,468,200],['trWildflowers',880,466,180],['trTallGrass',1500,466,150]]},
 {name:'THE BIRCH WALK',sub:'every trunk has been counting your steps',song:'garden',w:1700,
  sky:['#2f4a6a','#8aa6bc','#e8d8c4'],ground:['#7a7250','#262014'],
  trunks:['birch','birch','birch','oak'],trail:TRL('trSkyNoon','#a2aec8',['trBirchB','trBirch','trBirchThin','trBirchB','trBirch','trPineC'],['trBirch','trBirchThin','trBirchB','trBirch','trShrubD'],
   [...DECOR,'trLavC','trLavD','trDaisies','trDaisyA','trDaisyC','trLupinT','trLavBush','trBloomBush'],
   [['trSignB',.04,70,.92],['trBench',.17,160,.88],['trLogRest',.3,170,.9],['trPostA',.42,50,.9],['trBloomBush',.53,150,.86],['trFence4',.63,110,.9],['trTub',.72,90,.88],['trShedB',.82,150,.64],['trLogBroke',.92,160,.92]],{motes:'#fff6c8'}),
  plats:[logP(560,294,170,'trLogRest'),logP(1040,232,150),logP(1470,296,170,'trLogRest')],
  waves:[['pixie','capling','lurker','capling'],['lantern','spider','wasp'],['logger','pixie','tumbler','moth','lurker'],['lantern','pixie','pixie','beetle']],
  props:[],front:[['trLavC',200,462,120],['trDryGrass',940,464,140],['trDaisies',1620,464,130]]},
 {name:'MOSSBACK CROSSING',sub:'the water is going somewhere you used to know',song:'sky',w:1700,
  sky:['#1f3f4e','#5f8f96','#cfd8c0'],ground:['#506a4e','#14201a'],
  trunks:['oak','oak','gnarl'],trail:TRL('trSkyDay','#7ca0a6',['trPine','trPineB','trOak','trPineC','trBushRound','trPine'],['trOakB','trPineB','trBoulder','trPine','trMossMound'],
   [...DECOR,'trReeds','trReeds','trTallGrass','trRockMoss','trTwinRocks','trMossRock'],
   [['trSignA',.04,90,.9],['trBridge',.14,300,.92],['trWheel',.24,120,.82],['trHut',.31,230,.62],['trPump',.4,66,.9],['trBridge',.52,260,.9],['trBoulder',.63,220,.8],['trWell',.76,130,.76],['trRamp',.86,200,.86],['trMossMound',.95,220,.9]],{stream:1}),
  plats:[logP(600,296,170),logP(1080,234,140,'trHedgeBlock'),logP(1500,296,170)],
  waves:[['tumbler','tumbler','dragonfly','lurker'],['logger','dragonfly','pixie','capling'],['lantern','logger','wasp','wasp'],['tumbler','pixie','logger','lurker','dragonfly']],
  props:[],front:[['trReeds',150,466,190],['trTwinRocks',860,468,170],['trGrassWide',1580,468,200]]},
 {name:'THE SPORE HOLLOW',sub:'breathe through your sleeve',song:'mushroom',w:1700,
  sky:['#231c46','#6a4a7c','#c89aa8'],ground:['#4a3c3e','#150e14'],
  trunks:['gnarl','gnarl','bare','oak'],trail:TRL('trSkyDusk','#6c5a8c',['trGnarl','trBareB','trOakB','trBare','trPine','trBareB'],['trBareB','trGnarl','trOak','trMossRock','trBare'],
   ['trShroomPatch','trShroomWeed','trShroomPatch','trShroomA','trShroomC','trShroomB','trRockMoss','trTuft','trBushPair','trWeedA','trLavS','trStump'],
   [['trShroomPatch',.05,150,.9],['trStump',.15,220,.86],['trLogMoss',.27,230,.9],['trShroomC',.34,110,.8],['trVineArch',.46,250,.72],['trShroomA',.56,96,.86],['trVineFrame',.66,170,.66],['trShroomWeed',.76,170,.9],['trTub',.84,100,.86],['trShroomC',.93,130,.82]],{motes:'#e6b4ff',big:1}),
  plats:[logP(540,296,160,'trHedgeBlock'),logP(1000,236,170),logP(1440,294,160,'trHedgeBlock')],
  waves:[['capling','capling','pixie','lurker'],['pixie','pixie','capling','moth','moth'],['logger','pixie','capling','spider'],['pixie','pixie','lantern','capling','lurker']],
  props:[],front:[['trShroomPatch',210,462,150],['trShroomWeed',980,462,160],['trShroomPatch',1640,466,170]]},
 {name:'THE RANGER\'S POST',sub:'nobody has been on watch for a very long time',song:'road',w:1700,
  sky:['#4a3560','#b87668','#f2c088'],ground:['#7a5a40','#241810'],
  trunks:['oak','bare','birch','gnarl'],trail:TRL('trSkyGold','#b4887c',['trPine','trPineC','trPineB','trBare','trPine','trBirchThin'],['trPineB','trPine','trBare','trPineC','trBushBig'],
   [...DECOR,'trDryGrass','trDryGrass','trGrassBed','trBarrel','trCrate'],
   [['trFence3',.05,230,.9],['trTower',.15,200,.66],['trCrate',.23,76,.88],['trBarrelB',.26,54,.9],['trShed',.35,210,.66],['trTable',.43,150,.9],['trCart',.52,230,.84],['trOuthouse',.62,150,.7],['trLadder',.66,56,.88],['trHut',.76,250,.62],['trStarBoard',.84,160,.9],['trBarrels',.9,84,.86],['trTower',.97,180,.6]]),
  plats:[logP(560,296,150,'trTable'),logP(1020,232,170,'trLogRest'),logP(1460,296,150,'trTable')],
  waves:[['lantern','spider','beetle','wasp'],['logger','logger','tumbler','lurker'],['lantern','lantern','pixie','wasp'],['logger','lantern','tumbler','pixie','scorpion']],
  props:[],front:[['trDryGrass',170,464,160],['trCrate',900,470,110],['trGrassBed',1600,468,200]]},
 {name:'THE RUINED ARCHES',sub:'you built a den here once. it was bigger then.',song:'columns',w:1700,
  sky:['#262a52','#5c6290','#b8a8b8'],ground:['#56565c','#17161c'],
  trunks:['gnarl','oak','bare'],trail:TRL('trSkyDusk','#6a6c94',['trPine','trOakB','trBareB','trPineB','trOak','trGnarl'],['trRuinArch','trOak','trVineArch','trRuinWall','trBirch','trPineC'],
   [...DECOR,'trRockA','trRockMound','trFlatRock','trWallLow','trMossRock','trLavD'],
   [['trPillar',.05,92,.84],['trRuinWall',.12,240,.9],['trVineArch',.23,270,.76],['trPillar',.31,80,.74],['trRuinArch',.43,380,.66],['trWallLow',.52,180,.9],['trFallArch',.62,230,.68],['trChimney',.73,120,.72],['trVineFrame',.83,180,.74],['trPillar',.9,96,.86],['trWallLow',.97,190,.9]],{motes:'#cfd8ff'}),
  plats:[logP(580,296,150,'trHedgeBlock'),logP(1040,232,150,'trHedgeBlock'),logP(1480,296,150,'trHedgeBlock')],
  waves:[['tumbler','scorpion','lurker','lurker','pixie'],['logger','lantern','dragonfly','capling'],['tumbler','tumbler','pixie','logger'],['lantern','logger','pixie','scorpion','spider']],
  props:[],front:[['trRockA',190,470,170],['trHedgeBlock',960,472,150],['trRockB',1620,470,170]]},
 {name:'THE LAMPLIT WOODS',sub:'some of these lamps have knees',song:'firefly',w:1700,stars:1,
  sky:['#070b1c','#16233e','#37405e'],ground:['#2c3430','#080c0b'],
  trunks:['bare','oak','gnarl'],trail:TRL('trSkyNight','#26324e',['trPine','trPineB','trPineC','trPine','trBare','trPineB'],['trPineB','trBare','trPine','trGnarl','trPineC','trBushBig'],
   [...DECOR,'trShroomPatch','trMossRock','trBlade'],
   [['trLampA',.04,80,.9],['trLampB',.13,60,.8],['trFence2',.2,190,.88],['trLampA',.28,76,.72],['trBench',.36,160,.9],['trLampB',.45,60,.92],['trShed',.53,180,.62],['trLampA',.61,80,.86],['trSignA',.69,86,.9],['trLampB',.76,58,.74],['trLampA',.85,78,.9],['trWell',.91,130,.76],['trLampB',.98,60,.86]],{motes:'#ffe08a',dim:1,lamps:1}),
  plats:[logP(560,296,170),logP(1000,234,160,'trLogRest'),logP(1440,296,170)],
  waves:[['lantern','lantern','moth','moth'],['lantern','pixie','lurker','spider','moth'],['logger','lantern','pixie','pixie'],['lantern','lantern','logger','tumbler','pixie','lurker']],
  props:[],front:[['trBushWide',150,478,180],['trTallGrass',940,468,150],['trBushWide',1620,478,180]]},
 {name:'THE CAMPSITE',sub:'the fire is still warm. something very old is awake.',song:'lacewing',w:1500,long:1,stars:1,covers:[175,560,945,1325],
  sky:['#0a0618','#2a1438','#6a3448'],ground:['#4a3828','#100a08'],
  trunks:['gnarl','oak','bare'],trail:TRL('trSkyNight','#3a2448',['trPine','trPineC','trPineB','trPine','trPine'],['trPineB','trPine','trPineC','trBare'],
   ['trTuft','trGrassC','trPebble','trRockLow','trShrubS','trWeedA','trBushC'],
   [['trCabin',.1,330,.62],['trChimney',.34,104,.8],['trBench',.27,140,.86],['trBench',.43,140,.86,1],['trTable',.56,140,.84],['trBarrels',.64,76,.82],['trCrate',.69,70,.86],['trHut',.86,220,.6],['trLampB',.05,56,.9],['trLampB',.77,56,.9],['trCart',.97,200,.8]],{motes:'#ffb05a',dim:1,camp:.34}),
  plats:[],
  waves:[['wisdom']],
  props:[],front:[['trGrassB',130,470,150],['trLog',760,474,200],['trGrassC',1420,470,140]]}
];
LEVELS.push({areas:TRAIL_AREAS});
MISSIONS.push({id:'m6',name:'Mission 06 · trail.dll',par:{style:364000,time:880,slow:1750,evades:34,quick:18,held:30,sky:4.5,chain:45,variety:18}});

function rng(seed){let s=seed%2147483647||7;return()=>(s=s*16807%2147483647)/2147483647}
const seedOf=str=>[...str].reduce((a,c)=>(a*31+c.charCodeAt(0))%99991,11);

const STRIPS={name:'',far:null,mid:null,near:null,roof:null,fringe:null,hole:null};

const TRUNKS={gnarl:['trGnarl',.6,.76],birch:['trBirchThin',.68,.86],oak:['trOak',.76,.885],bare:['trBare',.77,.88]};
const TRUNK_BAKED={};
function tallTrunk(kind){
  if(TRUNK_BAKED[kind]&&TRUNK_BAKED[kind].width)return TRUNK_BAKED[kind];
  const[k,y0,y1]=TRUNKS[kind],i=IMG[k];if(!i||!i.width)return null;
  const w=i.width,sy=Math.round(i.height*y0),seg=Math.round(i.height*y1)-sy,root=i.height-sy-seg;
  const src=document.createElement('canvas');src.width=w;src.height=i.height;const sx=src.getContext('2d');sx.drawImage(i,0,0);const d=sx.getImageData(0,0,w,i.height).data;

  const run=y=>{let best=[0,0],from=-1;for(let px=0;px<=w;px++){const on=px<w&&d[(y*w+px)*4+3]>140;if(on&&from<0)from=px;if(!on&&from>=0){if(px-from>best[1]-best[0])best=[from,px];from=-1}}return best};
  const rows=[];for(let y=0;y<seg;y++)rows.push(run(sy+y));
  const widths=rows.map(q=>q[1]-q[0]).sort((a,b)=>a-b),tw=Math.max(6,widths[widths.length>>1]);

  const bark=document.createElement('canvas');bark.width=tw;bark.height=seg;const bx=bark.getContext('2d');
  rows.forEach(([l,r],y)=>{if(r-l>2)bx.drawImage(src,l+1,sy+y,r-l-2,1,0,y,tw,1.6)});

  const soft=document.createElement('canvas');soft.width=tw;soft.height=seg;const so=soft.getContext('2d');so.drawImage(bark,0,0);so.globalCompositeOperation='destination-in';const g=so.createLinearGradient(0,0,0,seg);g.addColorStop(.6,'#000');g.addColorStop(1,'rgba(0,0,0,0)');so.fillStyle=g;so.fillRect(0,0,tw,seg);
  const foot=run(sy+seg),fk=tw/Math.max(6,foot[1]-foot[0]),mid=(foot[0]+foot[1])/2,cw=Math.ceil(2*Math.max(mid,w-mid)*fk),rh=Math.round(root*fk),H2=Math.round(tw*17);
  const c=document.createElement('canvas');c.width=cw;c.height=H2;const x=c.getContext('2d'),r=rng(seedOf(kind)),left=cw/2-tw/2;
  x.drawImage(bark,left,H2-rh-seg+2,tw,seg);
  for(let n=1,y=H2-rh-seg*1.6;y>-seg;n++,y-=seg*.58){x.save();x.translate(cw/2+wob(r,tw*.035),y);x.scale((r()<.5?-1:1)*(1+wob(r,.05)),1);x.drawImage(soft,-tw/2,0);x.restore()}
  x.drawImage(i,0,sy+seg-2,w,root+2,cw/2-mid*fk,H2-rh-2,w*fk,rh+2);

  x.globalCompositeOperation='source-atop';const sh=x.createLinearGradient(left,0,left+tw,0);sh.addColorStop(0,'rgba(5,4,6,.6)');sh.addColorStop(.32,'rgba(5,4,6,0)');sh.addColorStop(.68,'rgba(5,4,6,.05)');sh.addColorStop(1,'rgba(5,4,6,.65)');x.fillStyle=sh;x.fillRect(left,0,tw,H2-rh);
  c.tw=tw;return TRUNK_BAKED[kind]=c;
}
const CLUMPS=['trBushBig','trBushRound','trBushWide','trShrubD','trBushBig','trBushWide','trBushC'];
const WALL_H=600;

function wallStrip(w,h,sc,paint){
  const c=document.createElement('canvas');c.width=Math.round(w*sc);c.height=Math.round(h*sc);const x=c.getContext('2d');x.scale(sc,sc);
  const around=(px,half,f)=>{for(const dx of[-w,0,w]){if(px+dx+half<0||px+dx-half>w)continue;f(px+dx)}};
  const put=(k,px,py,wd,rot=0,fl=1,fv=1,al=1)=>{const i=IMG[k];if(!i||!i.width)return;const ht=wd*i.height/i.width;around(px,Math.max(wd,ht)*.75,at=>{x.save();x.globalAlpha=al;x.translate(at,py);x.rotate(rot);x.scale(fl,fv);x.drawImage(i,-wd/2,-ht/2,wd,ht);x.restore()})};

  const trunk=(kind,px,foot,thick,lean=0,fl=1)=>{const i=tallTrunk(kind);if(!i)return;if(kind==='birch')thick*=.8;const k=thick/i.tw,wd=i.width*k,ht=i.height*k;around(px,wd+Math.abs(lean)*ht,at=>{x.save();x.translate(at,foot+3);x.rotate(lean);x.scale(fl,1);x.drawImage(i,-wd/2,-ht,wd,ht);x.restore()})};
  const tint=(col,al,y0=0,y1=h)=>{x.save();x.globalCompositeOperation='source-atop';x.globalAlpha=al;

    if(y1<h){const g=x.createLinearGradient(0,y0,0,y1*1.3);g.addColorStop(0,col);g.addColorStop(.4,col);g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,y0,w,y1*1.3-y0)}else{x.fillStyle=col;x.fillRect(0,y0,w,y1-y0)}x.restore()};
  return{c,x,put,trunk,tint};
}
const pick=(r,list)=>list[Math.floor(r()*list.length)];
function bakeWood(A){
  const T=A.trail,s=seedOf(A.name),fast=GFX.fast,D=T.dim?1:0,kinds=A.trunks||['oak','gnarl','oak','bare'];

  {const w=1300,r=rng(s+1),L=wallStrip(w,WALL_H,.5,0),x=L.x;
    const g=x.createLinearGradient(0,0,0,WALL_H);g.addColorStop(0,'#05070a');g.addColorStop(.6,'#0f1614');g.addColorStop(1,'#1a2019');x.fillStyle=g;x.fillRect(0,0,w,WALL_H);
    for(let i=0;i<(fast?190:260);i++){const y=r()*WALL_H;L.put(pick(r,CLUMPS),r()*w,y,lerp(70,150,r()),wob(r,.5),r()<.5?1:-1,1,.9)}
    for(let i=0;i<16;i++)L.put(pick(r,['trPine','trPineB','trPineC']),(i+r()*.7)*w/16,WALL_H-lerp(110,190,r()),lerp(120,175,r()),0,r()<.5?1:-1);
    L.tint(T.haze,.5);

    x.save();x.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const px=(i+r()*.6)*w/7,py=WALL_H-lerp(90,260,r());x.globalAlpha=D?.12:.2;x.drawImage(glowDot(T.haze),px-70,py-130,140,260)}x.restore();
    for(let i=0;i<24;i++)L.trunk(pick(r,kinds),(i+r()*.8)*w/24,WALL_H-lerp(8,34,r()),lerp(11,24,r()),wob(r,.035),r()<.5?1:-1);
    x.save();x.globalAlpha=.34;x.fillStyle=T.haze;x.fillRect(0,0,w,WALL_H);x.restore();
    x.save();const v=x.createLinearGradient(0,0,0,WALL_H);v.addColorStop(0,'rgba(2,4,6,.88)');v.addColorStop(.55,'rgba(2,4,8,.34)');v.addColorStop(1,'rgba(2,4,6,.16)');x.fillStyle=v;x.fillRect(0,0,w,WALL_H);x.restore();
    STRIPS.far=L.c}

  {const w=1500,r=rng(s+2),L=wallStrip(w,WALL_H,fast?.55:.7,0),n=fast?14:17;
    for(let i=0;i<n;i++)L.trunk(pick(r,kinds),(i+.15+r()*.7)*w/n,WALL_H-6,lerp(20,44,r()),wob(r,.045),r()<.5?1:-1);
    for(let i=0;i<5;i++)L.put(pick(r,T.mid),(i+r())*w/5,WALL_H-120,lerp(120,180,r()),0,r()<.5?1:-1);
    for(let i=0;i<(fast?44:60);i++){const low=i%3>0;L.put(pick(r,CLUMPS),r()*w,low?WALL_H-lerp(6,62,r()):lerp(150,330,r()),low?lerp(64,128,r()):lerp(70,140,r()),wob(r,.3),r()<.5?1:-1)}
    L.tint(T.haze,D?.34:.2);L.tint('#03060a',D?.44:.3);L.tint('#03060a',.3,0,230);
    STRIPS.mid=L.c}

  {const w=1180,r=rng(s+3),L=wallStrip(w,WALL_H,fast?.55:.75,0),n=4;
    for(let i=0;i<n;i++){const px=(i+.2+r()*.6)*w/n,th=lerp(44,70,r());L.trunk(pick(r,kinds),px,WALL_H-2,th,wob(r,.04),r()<.5?1:-1);
      for(let k=0;k<3;k++)L.put(pick(r,CLUMPS),px+wob(r,th*1.4),WALL_H-lerp(4,22,r()),lerp(48,92,r()),0,r()<.5?1:-1)}
    L.tint('#04070a',D?.4:.2);L.tint('#04070a',.25,0,200);STRIPS.near=L.c}

  STRIPS.roof=[0,1].map(n=>{const w=n?1100:1260,h=290,r=rng(s+11+n),L=wallStrip(w,h,fast?.55:.7,0),x=L.x;
    if(!n){const g=x.createLinearGradient(0,0,0,150);g.addColorStop(0,'#030507');g.addColorStop(.6,'#050809');g.addColorStop(1,'rgba(5,8,9,0)');x.fillStyle=g;x.fillRect(0,0,w,150)}

    for(let i=0;i<(n?3:5);i++)L.put(pick(r,['trBare','trBareB']),(i+r())*w/(n?3:5),lerp(40,90,r()),lerp(110,170,r()),Math.PI+wob(r,1.1),r()<.5?1:-1);
    const m=n?34:62;for(let i=0;i<m;i++){const q=r(),y=lerp(n?30:60,n?118:176,q*q);L.put(pick(r,CLUMPS),(i+r()*.9)*w/m,y,lerp(86,168,r()),wob(r,.5),r()<.5?1:-1,r()<.6?-1:1)}

    for(let i=0;i<(n?3:4);i++){const px=(i+r()*.8)*w/(n?3:4),low=lerp(150,n?190:215,r());for(let k=0;k<4;k++)L.put(pick(r,CLUMPS),px+wob(r,34),lerp(110,low,k/3),lerp(96,58,k/3),wob(r,.6),r()<.5?1:-1,-1)}
    L.tint('#030608',n?(D?.5:.34):(D?.66:.54));L.tint(T.haze,n?.06:.12);L.tint('#020405',.55,0,70);return L.c});
}

function oneRoof(){const[a,b]=STRIPS.roof,x=a.getContext('2d');x.setTransform(1,0,0,1,0,0);x.drawImage(b,0,-a.height*14/290,a.width,a.height)}
function wob(r,a){return(r()-.5)*2*a}
function bakeTrail(A){
  const T=A.trail,s=seedOf(A.name),fast=GFX.fast;
  STRIPS.name=A.name;STRIPS.hole=null;
  bakeWood(A);
  STRIPS.fast=fast;if(fast)oneRoof();

  const c=document.createElement('canvas');c.width=1200;c.height=52;const x=c.getContext('2d'),r=rng(s+5),pool=['trTuft','trGrassC','trTuft','trGrassB',...T.decor.slice(-5)];
  for(let i=0;i<56;i++){const k=pool[Math.floor(r()*pool.length)],im=IMG[k];if(!im||!im.width)continue;let ht=lerp(13,30,r()),wd=ht*im.width/im.height;const px=(i+r()*.7)*1200/56;
    for(const dx of[-1200,0,1200])x.drawImage(im,px+dx-wd/2,50-ht,wd,ht)}
  x.globalCompositeOperation='source-atop';x.fillStyle=T.dim?'rgba(10,14,36,.5)':'rgba(24,12,30,.16)';x.fillRect(0,0,1200,52);STRIPS.fringe=c;
}

function trailNear(A){
  if(A.near)return A.near;
  const T=A.trail,r=rng(seedOf(A.name)+99),out=[],W2=A.w;
  const add=(k,wx,w,par,base,flip,al=1)=>out.push({k,x:wx*par+(1-par)*427,w,par,base,flip,al});
  const falls=(A.walls||[]).filter(f=>f.falls);
  const clear=wx=>!falls.some(f=>Math.abs(f.x-wx)<330);

  for(let wx=120;wx<W2+200;wx+=GFX.fast?330:230){const k=T.mid[Math.floor(r()*T.mid.length)],i=IMG[k],ht=lerp(190,300,r()),wd=Math.min(300,i&&i.width?ht*i.width/i.height:150),at=wx+r()*120;if(clear(at))add(k,at,wd,.6,384,r()<.5,.97)}

  for(const[k,f,w,par,flip]of T.land){const copies=W2>2600?2:1;for(let c=0;c<copies;c++){const wx=(f+c)/copies*W2;if(clear(wx))add(k,wx,w,par,par>.85?398:par>.7?392:386,!!flip)}}

  for(let wx=30;wx<W2+100;wx+=GFX.fast?150:96){const k=T.decor[Math.floor(r()*T.decor.length)],i=IMG[k];if(!i||!i.width)continue;
    const at=wx+r()*70,ht=lerp(24,T.big?96:62,r()*r()+.1),wd=Math.min(150,ht*i.width/i.height);if(clear(at))add(k,at,wd,.86+r()*.1,397,r()<.5)}
  out.sort((a,b)=>a.par-b.par);return A.near=out;
}
function slide(c,off,y,w,h){const o=((off%w)+w)%w;for(let x=-o;x<W;x+=w)X.drawImage(c,Math.floor(x),y,Math.ceil(w)+1,h)}

function skyHole(A){
  if(STRIPS.hole)return STRIPS.hole;const w=560,h=250,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),i=IMG[A.trail.sky],r=rng(seedOf(A.name)+41);
  if(i&&i.width)x.drawImage(i,0,0,w,h);
  x.globalCompositeOperation='destination-in';x.save();x.translate(w/2,h*.34);x.scale(1,.56);const g=x.createRadialGradient(0,0,40,0,0,190);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.7,'rgba(0,0,0,.92)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-w,-h*2,w*2,h*4);x.restore();x.globalCompositeOperation='source-over';
  const L=document.createElement('canvas');L.width=w;L.height=h;const y=L.getContext('2d');
  for(let n=0;n<24;n++){const a=n/24*TAU,k=IMG[pick(r,CLUMPS)];if(!k||!k.width)continue;const wd=lerp(62,100,r()),ht=wd*k.height/k.width;y.save();y.translate(w/2+Math.cos(a)*lerp(184,208,r()),h*.34+Math.sin(a)*lerp(98,116,r()));y.rotate(wob(r,.8));y.drawImage(k,-wd/2,-ht/2,wd,ht);y.restore()}
  y.globalCompositeOperation='source-atop';y.fillStyle='rgba(3,5,10,.74)';y.fillRect(0,0,w,h);x.drawImage(L,0,0);return STRIPS.hole=c;
}
function drawTrailBack(A,cam,t){
  const T=A.trail,cy=G.camY||0;
  if(STRIPS.name!==A.name||STRIPS.fast!==GFX.fast)bakeTrail(A);
  X.fillStyle='#05080a';X.fillRect(0,0,W,H);
  const base=FLOOR-6+cy,wall=(c,off,y,w,h=WALL_H)=>slide(c,off,y,w,h);
  wall(STRIPS.far,cam*.16,base-WALL_H+8,1300);
  wall(STRIPS.mid,cam*.38+700,base-WALL_H+10,1500);
  if(T.stream)drawStream(cam,t,base);
  const near=trailNear(A),thing=p=>{
    const sx=p.x-cam*p.par;if(sx<-p.w||sx>W+p.w)return;const i=IMG[p.k];if(!i||!i.width)return;const h=p.w*i.height/i.width;
    spr(p.k,sx,p.base+cy-h/2,p.w,0,p.flip?-1:1,1,p.al);
    if(T.lamps&&p.k.startsWith('trLamp')){const gx=sx+(p.flip?1:-1)*p.w*.27,gy=p.base+cy-h*.74;X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.6+Math.sin(t*5+p.x)*.06;X.drawImage(glowDot('#ffc45a'),gx-62,gy-62,124,124);X.restore()}
  };
  let n=0;for(;n<near.length&&near[n].par<.74;n++)thing(near[n]);

  wall(STRIPS.near,cam*.72+260,base-WALL_H+8,1180);
  for(;n<near.length;n++)thing(near[n]);
  if(T.camp)drawCampfire(A,cam,t,cy);
  if(!GFX.fast)drawShafts(T,cam,t,cy);

  X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.17;const mist=glowDot(T.dim?'#6f86c0':'#a8b49a');
  for(const e of G.enemies){if(e.dead||e.d.boss||e.d.prop)continue;const sx=e.x-cam,ht=(e.d.h||100)*1.15,wd=Math.max(120,(e.d.w||70)*2);if(sx<-wd||sx>W+wd)continue;X.drawImage(mist,sx-wd/2,e.y+cy-ht*.95,wd,ht);if(e.type==='lantern'){X.globalAlpha=.3;X.drawImage(glowDot('#d89a4a'),sx-85,e.y+cy-150,170,170);X.globalAlpha=.17}}
  X.restore();

  X.fillStyle=T.dim?'rgba(6,8,26,.26)':'rgba(14,10,24,.1)';X.fillRect(0,0,W,FLOOR+cy);
  wall(STRIPS.roof[0],cam*.3,-24+cy*.55,1260,290);
  if(!GFX.fast)wall(STRIPS.roof[1],cam*.6+430,-38+cy*.8,1100,290);
  if(cy>40){X.fillStyle='#030507';X.fillRect(0,0,W,cy*.55-23);wall(STRIPS.roof[1],cam*.45+90,cy*.55-112,1100,290)}
  if(T.camp){X.drawImage(skyHole(A),W*.5-280,cy*.4-8);const e=wtSunOn();
    if(e){const k=e.ai==='strike'?1:clamp(e.at/WT.callT,0,1),y=52+cy*.4;X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.75*k;X.drawImage(glowDot('#ffd24a'),W*.5-330,y-330,660,660);X.globalAlpha=k;X.fillStyle='#fff6c0';X.beginPath();X.arc(W*.5,y,22+k*18,0,TAU);X.fill();X.restore()}}
  slide(STRIPS.fringe,cam,FLOOR-48+cy,1200,52);
}

function drawShafts(T,cam,t,cy){
  X.save();X.globalCompositeOperation='lighter';
  const col=T.shaft||(T.dim?'#5a6ea8':'#c8c89a'),g=X.createLinearGradient(0,40,0,FLOOR+cy);g.addColorStop(0,col);g.addColorStop(1,'#000');X.fillStyle=g;
  for(let i=0;i<3;i++){const span=W+500,x=((i*span/3+i*97-cam*.45)%span+span)%span-250,wd=18+i*13;X.globalAlpha=(T.dim?.07:.095)*(.8+.2*Math.sin(t*.7+i*2));X.beginPath();X.moveTo(x+90,40);X.lineTo(x+90+wd,40);X.lineTo(x-50+wd*2.4,FLOOR+cy);X.lineTo(x-50,FLOOR+cy);X.fill()}
  X.restore();
}

function drawTrailFront(A,cam,t){
  const cy=G.camY||0,gap=GFX.fast?820:640,par=1.22,r0=seedOf(A.name)%300;
  for(let i=Math.floor((cam*par-200)/gap)-1;;i++){
    const sx=i*gap+r0+(i*173%190)-cam*par;if(sx>W+180)break;if(sx<-180)continue;
    const kinds=A.trunks||['gnarl','oak'],k=tallTrunk(kinds[((i%kinds.length)+kinds.length)%kinds.length]);if(!k)continue;
    const th=40+(((i*37)%24)+24)%24;
    let near=Math.abs(sx-(P.x-cam));for(const e of G.enemies)near=Math.min(near,Math.abs(sx-(e.x-cam)));
    const al=lerp(.16,.92,clamp((near-95)/115,0,1));
    const sil=silTrunk(k),sc=th/k.tw,wd=sil.width*sc,ht=sil.height*sc;X.save();X.globalAlpha=al;X.drawImage(sil,sx-wd/2,H+30-ht,wd,ht);X.restore();
  }

  X.save();X.translate(0,-cy*1.1);
  const sides=layer('trSides',c=>{for(const[a,b]of[[0,150],[W,W-150]]){const g=c.createLinearGradient(a,0,b,0);g.addColorStop(0,'rgba(2,4,5,.8)');g.addColorStop(1,'rgba(2,4,5,0)');c.fillStyle=g;c.fillRect(Math.min(a,b),0,150,H)}},W,H),k=sides.width/W;

  for(const x of[0,W-150])X.drawImage(sides,x*k,0,150*k,sides.height,x,0,150,H);X.restore();
}
const SILS=new Map();
function silTrunk(i){let c=SILS.get(i);if(c)return c;c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(3,5,7,.8)';x.fillRect(0,0,c.width,c.height);SILS.set(i,c);return c}
function drawStream(cam,t,base){
  const p=texPat('trPool',.7,.22,-cam*.5+t*34,base-30);if(!p)return;
  X.save();X.globalAlpha=.9;X.fillStyle=p;X.fillRect(0,base-30,W,30);X.globalAlpha=.5;X.fillStyle='#d8f4ff';for(let i=0;i<14;i++){const x=((i*131-cam*.5+t*40)%(W+80)+W+80)%(W+80)-40;X.fillRect(x,base-27+(i*7)%22,18+i%3*10,1.5)}X.restore();
}

function drawCampfire(A,cam,t,cy){
  const par=.8,wx=A.trail.camp*A.w,sx=wx*par+(1-par)*427-cam*par;if(sx<-200||sx>W+200)return;
  const y=386+cy-26;X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.55+Math.sin(t*11)*.07+Math.sin(t*23)*.04;X.drawImage(glowDot('#ff8a2a'),sx-130,y-120,260,230);X.restore();
}

function drawMotes(A,cam,t){
  const col=A.trail.motes;if(!col)return;X.save();X.fillStyle=col;
  for(let i=0;i<(GFX.fast?10:26);i++){const x=((i*149-cam*.7+Math.sin(t*.6+i)*30+t*9)%(W+40)+W+40)%(W+40)-20,y=((i*83-t*(10+i%5*4))%330+330)%330+50+(G.camY||0)*.6;X.globalAlpha=.35+.4*Math.abs(Math.sin(t*1.7+i*2));const s=i%7?2.5:4;X.fillRect(x,y,s,s)}
  X.restore();
}
const _trBack=drawBackground;drawBackground=function(cam,t){
  const A=G.area;
  if(A.forgot&&G.sub){drawEchoBack(cam,t);return}
  if(A.trail){drawTrailBack(A,cam,t);return}
  _trBack(cam,t);
};
const _trFront=drawFront;drawFront=function(cam,t){if(G.area.trail){drawTrailFront(G.area,cam,t);drawMotes(G.area,cam,t)}_trFront(cam,t)};

function drawStilts(){
  if(!G.area.plats||G.area.forgot||G.area.attic)return;
  for(const p of G.area.plats){
    if(!p.stilts||p.x<G.cam-W||p.x>G.cam+W*2)continue;
    const k=trCrop('trStilt','trLampB',.5,.34,.84,.8),i=IMG[k];if(!i||!i.width)continue;const from=p.y+7,to=FLOOR+4;if(to-from<6)continue;
    for(const f of[-.3,.3]){const x=p.x+p.w*f;X.drawImage(i,x-9,from,18,to-from)}
    if(to-from>130){X.strokeStyle='#3b2a22';X.lineWidth=5;X.beginPath();X.moveTo(p.x-p.w*.3,from+30);X.lineTo(p.x+p.w*.3,Math.min(to-10,from+120));X.stroke()}
  }
}
const _trPlats=drawPlats;drawPlats=function(){drawStilts();_trPlats()};

const FALL_W=470,FALL_AT=.362;
function drawFallsDoor(w){
  const i=IMG.trFalls;if(!i||!i.width)return;const fw=FALL_W,fh=fw*i.height/i.width,left=w.x-fw*FALL_AT,top=w.y+16-fh;
  X.drawImage(i,left,top,fw,fh);

  const k=IMG.trWater;
  if(k&&k.width){const ww=fw*.15,wt=top+fh*.13,wh=fh*.47,off=(G.time*150)%wh;X.save();X.beginPath();X.rect(w.x-ww/2,wt,ww,wh);X.clip();X.globalAlpha=.55;for(const y of[wt-wh+off,wt+off])X.drawImage(k,w.x-ww/2,y,ww,wh+1);X.restore()}
  const done=w.done,near=Math.abs(P.x-w.dx)<150&&Math.abs(P.y-w.y)<120;
  X.save();X.globalCompositeOperation='lighter';X.globalAlpha=done?.16:.34+.16*Math.sin(G.time*2.6);X.drawImage(glowDot('#b49aff'),w.x-76,w.y-152,152,170);X.restore();
  for(let n=0;n<2;n++)if(Math.random()<.3)fx({k:'puff',x:w.x+R(-34,34),y:top+fh*.6+R(-6,8),vx:R(-30,30),vy:R(-46,-10),r:R(3,8),life:R(.3,.7)});
  if(done)doorLabel(w.dx,w.y-166,'remembered','#cfd4ff');
  else if(near)doorLabel(w.dx,w.y-168,'^ to step behind the water','#fff',1);
}

const ECHO={buf:null,decoFor:null,deco:[]};

function asSource(fn){const here=G.area,src=G.sub.area,cy=G.camY;G.area=src;G.camY=0;try{fn(src)}finally{G.area=here;G.camY=cy}}
function drawEchoBack(cam,t){
  const fast=GFX.fast,cy=Math.round(G.camY||0);

  asSource(()=>_echoSrc(1400-cam*.55,40-t*.35));
  if(!ECHO.buf)ECHO.buf=document.createElement('canvas');
  const b=ECHO.buf,k=fast?.4:.55,bw=Math.round(W*k),bh=Math.round(H*k);if(b.width!==bw||b.height!==bh){b.width=bw;b.height=bh}
  const g=b.getContext('2d');g.drawImage(cv,0,0,cv.width,cv.height,0,0,bw,bh);
  X.fillStyle='#0a0414';X.fillRect(0,0,W,H);

  const n=fast?16:30,sh=H/n,drop=cy*.35;
  for(let i=0;i<n;i++){
    const y=i*sh,tear=Math.sin(Math.floor(t*3)*13.7+i*5.1)>.93?R(-26,26):0,off=Math.sin(y*.026+t*1.25)*17+Math.sin(y*.071-t*.7)*6+tear,wide=1.1+Math.sin(t*.5+i*.22)*.04;
    X.drawImage(b,0,i*bh/n,bw,bh/n,-W*(wide-1)/2+off,y+drop,W*wide,sh+1);
  }

  X.save();X.globalAlpha=.42;X.translate(0,150+cy*.6);X.scale(1,-.82);X.drawImage(b,Math.sin(t*.4)*30-30,-250,W+60,H);X.restore();
  if(!fast){X.save();X.globalAlpha=.2;X.globalCompositeOperation='lighter';X.drawImage(b,12+Math.sin(t*2)*8,drop-6,W,H);X.restore()}

  X.save();X.globalCompositeOperation='multiply';X.fillStyle='#c0a2f0';X.fillRect(0,0,W,H);
  X.globalCompositeOperation='difference';X.globalAlpha=.16+Math.sin(t*.7)*.05;X.fillStyle=['#2a8a7a','#7a2a8a','#8a6a1a'][Math.floor(t/7)%3];X.fillRect(0,0,W,H);X.restore();
  X.fillStyle='rgba(10,2,24,.08)';X.fillRect(0,0,W,H);
  if(G.sub.area.trail){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.22;X.drawImage(b,0,drop,W,H);X.restore();backwardsFalls(cam,t,cy)}
}

function backwardsFalls(cam,t,cy){
  const k=IMG.trWater;if(!k||!k.width)return;const wd=88,ht=wd*k.height/k.width,span=620;
  for(let n=0;n<3;n++){const x=((n*span+240-cam*.5)%(span*3)+span*3)%(span*3)-120;if(x>W+wd)continue;
    const off=(t*120+n*47)%ht;X.save();X.beginPath();X.rect(x,-10,wd,FLOOR+cy+10);X.clip();X.globalAlpha=.32;for(let y=-off-ht;y<FLOOR+cy+ht;y+=ht){X.save();X.translate(x,y+ht);X.scale(1,-1);X.drawImage(k,Math.sin(t*2+y*.02)*7,0,wd,ht+1);X.restore()}X.restore()}
}
let _echoSrc=null;

_echoSrc=(cam,t)=>{const A=G.area;if(A.trail)drawTrailBack(A,cam,t);else _trBack(cam,t)};

const _ecGround=drawGround;drawGround=function(cam){
  if(!G.area.forgot||!G.sub){_ecGround(cam);return}
  asSource(()=>_ecGround(-cam*.6));
  X.save();X.globalCompositeOperation='multiply';X.fillStyle='#6a4a9c';X.fillRect(-40,FLOOR-12,W+80,H-FLOOR+14);X.restore();
};

function echoThings(){
  const S=G.sub.area,seen=new Set(),out=[];
  const add=k=>{const i=IMG[k];if(k&&i&&i.width&&!seen.has(k)&&k!=='fire'&&!k.startsWith('tx_')){seen.add(k);out.push(k)}};
  if(S.trail){for(const l of S.trail.land)add(l[0]);for(const k of S.trail.mid)add(k)}
  for(const p of S.props||[])add(p[0]);for(const p of S.front||[])add(p[0]);for(const p of S.plats||[])if(!p.proc)add(p.k);for(const s of S.statues||[])add(s[0]);
  return out.length?out:['window','dWinTall','halldoor'];
}
function drawEchoDeco(){
  const A=G.area,M=A.attic;
  if(ECHO.decoFor!==A){ECHO.decoFor=A;const list=echoThings(),r=rng(seedOf(A.name));ECHO.deco=[];
    for(let k=0;k<M.floors;k++)for(let x=240+k*110,n=0;x<M.w;x+=GFX.fast?420:300,n++){
      const key=list[Math.floor(r()*list.length)],i=IMG[key],ht=lerp(70,170,r()),wd=Math.min(210,ht*i.width/i.height),how=Math.floor(r()*4);
      ECHO.deco.push({k:key,x:x+r()*100,y:MZ_Y[k]-lerp(80,170,r()),w:wd,how,p:r()*9,ghost:r()<.55})}}
  const t=G.time,lo=G.cam-260,hi=G.cam+W+260;
  for(const d of ECHO.deco){if(d.x<lo||d.x>hi)continue;
    const turn=d.how===0?Math.PI+Math.sin(t*.4+d.p)*.12:d.how===1?Math.sin(t*.25+d.p)*.5:Math.sin(t*.6+d.p)*.1,sy=d.how===2?1.7+Math.sin(t+d.p)*.25:1,sx=d.how===3?-1:1,y=d.y+Math.sin(t*.8+d.p)*8;
    if(d.ghost)spr(d.k,d.x+16+Math.sin(t*1.7+d.p)*9,y-8,d.w,turn,sx,sy,.18);
    spr(d.k,d.x,y,d.w,turn,sx,sy,.66);
  }
}

const ECHO_SOLIDS=[
  {slab:'mossstone',lip:'grass',pillar:'cracked',back:null},
  {slab:'tileblue',lip:'tilewhite',pillar:'tileblue',back:null},
  {slab:'concretedark',lip:'concrete',pillar:'crackle',back:null},
  {slab:'marble',lip:'clover',pillar:'concretedark',back:null},
  {slab:'mtMarbleDk',lip:'mtGoldBrush',pillar:'mtCurtain',back:null},
  {slab:'trCobble',lip:'trMoss',pillar:'trSoil',back:null}
];

const PUZZLES={'0-1':'gate','0-3':'room','1-1':'room','1-3':'gate','2-2':'room','2-4':'gate','3-1':'gate','3-3':'room','5-3':'gate','5-4':'gate'};

const DOORSET=[{gate:'gateGold',side:'doorWhite',key:'keyBrass'},{gate:'gateGold',side:'doorArch',key:'keyGold'},{gate:'doorMetal',side:'doorMetal',key:'keyBrass'},{gate:'gateGold',side:'doorArch',key:'keyGold'},{gate:'gateGold',side:'mtDoorStar',key:'mtKey'},{gate:'gateGold',side:'trVineFrame',key:'keyBrass'}];
const ENC_SIGHT=430;

const CLIMB=[{k:'cloudB'},{k:'pcloud',top:.35},{k:'pcube',top:.12,w:.78},{k:'dialog'},{k:'mtShelf',proc:1},{k:'trLogMoss',top:.24,stilts:1}];
const climbStep=(l,x,y,w)=>{const {w:thin=1,...c}=CLIMB[l];return {...c,x,y,w:Math.round(w*thin),still:1}};
const isBossArea=A=>A.waves.length<2;
const longWidth=(A,pz)=>Math.max(A.w,760+A.waves.length*1000)+(pz==='gate'?300:0);

function longArea(l,i){
  const A=LEVELS[l].areas[i],key=l+'-'+i,maze=MAZE_LV[key],waves=A.waves;
  if(isBossArea(A)&&!maze)return A;
  if(A.motel&&!maze)return motelArea(A);
  const pz=maze?null:PUZZLES[key]||null,W2=maze?maze.w:longWidth(A,pz),n=waves.length,seg=A.w-360,B={...A,w:W2,base:A,waves};
  const along=(list,par,get,set,keepOne)=>{
    const out=[...list],T=Math.max(820,(A.w-854)*(typeof par==='function'?1:par)+760);
    for(const it of list){if(keepOne&&keepOne(it))continue;const p=typeof par==='function'?par(it):par,step=typeof par==='function'?Math.max(820,(A.w-854)*p+760):T;
      for(let k=1;k<12;k++){const x=get(it)+k*step;if(x>(W2-720)*p+1150)break;out.push(set(it,x))}}
    return out};
  const moveX=(it,x)=>{const c=[...it];c[1]=x;return c};
  B.props=along(A.props,it=>it[4],it=>it[1],moveX,it=>it[6]==='drift'||it[6]==='swim'||SKYWARD.has(it[0])&&it[3]>=70);
  if(A.front)B.front=along(A.front,1.18,it=>it[1],moveX);
  if(A.statues)B.statues=along(A.statues,.82,it=>it[1],moveX);
  if(A.gardens)B.gardens=along(A.gardens,.78,it=>it[0],(it,x)=>[x,it[1]]);
  const world=(list,get,set,max)=>{const out=[...list];for(let k=1;k<12;k++)for(const it of list){const x=get(it)+k*seg;if(x<max)out.push(set(it,x,k))}return out};
  if(A.mounts)B.mounts=world(A.mounts,m=>m,(m,x)=>x,W2-200);
  if(A.strokers)B.strokers=world(A.strokers,s=>s[0],(s,x)=>[x,s[1]],W2-100);
  B.plats=world(A.plats,p=>p.x,(p,x)=>({...p,x}),W2-520);
  if(A.cracks)B.cracks=Math.round(A.cracks*W2/A.w);
  const gx=pz==='gate'?W2-1180:null,last=W2-(pz==='gate'?720:880);
  B.spots=waves.map((_,k)=>Math.round(lerp(720,last,k/(n-1))));
  if(pz==='gate'){

    const kx=Math.round((B.spots[0]+B.spots[1])/2)+40;
    for(let k=0;k<n-1;k++)B.spots[k]=Math.min(B.spots[k],gx-420);
    B.plats=B.plats.filter(p=>Math.abs(p.x-kx)>430&&Math.abs(p.x-gx)>150);
    const step=(x,y,w)=>climbStep(l,x,y,w);
    B.plats.push(step(kx-260,300,140),step(kx-80,212,130),step(kx-250,124,130),step(kx-60,36,130),step(kx+160,-24,160));
    B.pz={type:'gate',gx,kx:kx+175,ky:-24,have:false,open:false,openT:0};
  }else if(pz==='room'){
    const sx=W2-440;B.plats=B.plats.filter(p=>Math.abs(p.x-sx)>170);
    B.pz={type:'room',sx,have:false,open:false,openT:0,hold:0,v:['0-3','2-2'].includes(key)?0:1,flip:['2-2','3-3'].includes(key)};
  }
  if(maze)return mazeArea(B,key);

  if(i<LEVELS[l].areas.length-1){B.total=waves.flat().length;B.need=Math.ceil(B.total*.6)}
  return B;
}

const DECKS=[FLOOR,192,-18];
function atticLayout(v,flip){
  const W_=1600,solids=[],steps=[],S=(x,y,w,h=20)=>solids.push({x,y,w,h}),st=(x,y,w=110)=>steps.push({x,y,w});
  const deck=(y,holes)=>{let at=0;for(const [a,b] of [...holes].sort((p,q)=>p[0]-q[0])){if(a>at)S(at,y,a-at);at=b}if(at<W_)S(at,y,W_-at)};
  let start=90,key,heart;
  if(v===0){
    deck(192,[[880,1010]]);st(945,300);S(1070,212,34,190);S(500,356,28,46);
    deck(-18,[[300,430],[760,905],[1420,1560]]);st(1490,92);S(1180,148,28,44);
    S(560,-90,30,72);key={x:110,y:-96};st(135,-96,130);heart={x:170,y:170};
  }else{
    deck(192,[[1180,1320],[560,690]]);st(1250,300);S(760,356,28,46);S(1420,212,34,190);
    deck(-18,[[130,270],[860,1020]]);st(200,92);S(840,148,28,44);
    st(625,300);S(430,-90,30,72);st(940,-108,90);key={x:1480,y:-96};st(1465,-96,130);heart={x:1370,y:170};
  }
  const fx_=x=>flip?W_-x:x;
  if(flip){for(const s of solids)s.x=W_-s.x-s.w;for(const s of steps)s.x=W_-s.x;start=fx_(start);key.x=fx_(key.x);heart.x=fx_(heart.x)}
  return {w:W_,solids,steps,start,key,heart};
}
function enterAttic(){
  const A=G.area,pz=A.pz,M=atticLayout(pz.v,pz.flip);
  const R_={name:'THE ROOM BEHIND THE DOOR',sub:'find the key. mind your head.',song:A.song,w:M.w,sky:A.sky,ground:A.ground,checker:1,props:[],waves:[],attic:M,solids:M.solids,
    plats:M.steps.map(s=>climbStep(G.level,s.x,s.y,s.w))};
  G.sub={area:A,x:P.x,face:P.face,pickups:G.pickups,enemies:G.enemies,cam:G.cam,wave:G.wave};
  Object.assign(G,{area:R_,pickups:[{x:M.heart.x,y:M.heart.y,vy:0,t:0}],enemies:[],shots:[],drops:[],hazards:[],debris:[],summons:[],echoes:[],banner:3.2,cam:0,camY:0});
  FX=[];resetPlayer0(M.start,M.start>M.w/2?-1:1);sfx('openDir');glitch=.6;flash=.35;flashCol='#fff';
}

function resetPlayer0(x,face){const hp=P.hp;resetPlayer();P.hp=hp;P.x=x;P.face=face;IN.dirs.length=0}
function leaveAttic(got){
  const s=G.sub;if(!s)return;G.sub=null;
  Object.assign(G,{area:s.area,pickups:s.pickups,wave:s.wave,enemies:s.enemies,shots:[],drops:[],hazards:[],debris:[],summons:[],banner:0,camY:0});
  FX=[];resetPlayer0(s.x,s.face);G.cam=clamp(s.x-W/2,0,Math.max(0,G.area.w-W));
  if(got){G.area.pz.have=true;saveCheckpoint();word(P.x,P.y-170,'GOT THE KEY →','#ffe56b',36)}
  G.area.pz.cool=1;glitch=.6;flash=.3;flashCol='#fff';sfx('chase');
}

const BODY={hw:22,h:84};
const inBox=(s,x,y)=>x+BODY.hw>s.x&&x-BODY.hw<s.x+s.w&&y>s.y+.5&&y-BODY.h<s.y+s.h-.5;
const gateAt=()=>G.area.pz&&G.area.pz.type==='gate'&&!G.area.pz.open?G.area.pz.gx:null;

function solidMove(prevX,prevY){
  const gx=gateAt();if(gx!==null&&P.x>gx-34){P.x=gx-34;P.vx=Math.min(0,P.vx);P.hop=0;if(P.dashT>0)P.dashT=0}
  const list=G.area.solids;if(!list)return null;
  let land=null;
  for(const s of list){
    if(inBox(s,P.x,prevY)&&!inBox(s,prevX,prevY)){P.x=prevX<s.x+s.w/2?s.x-BODY.hw:s.x+s.w+BODY.hw;P.vx=0;P.hop=0;P.dashT=0}
  }
  for(const s of list){
    if(P.x+BODY.hw<=s.x||P.x-BODY.hw>=s.x+s.w)continue;
    if(prevY<=s.y+1&&P.y>=s.y&&P.vy>=0){if(land===null||s.y<land)land=s.y}
    else if(prevY-BODY.h>=s.y+s.h-1&&P.y-BODY.h<s.y+s.h){P.y=s.y+s.h+BODY.h;if(P.vy<0)P.vy=0}
  }
  return land;
}
const standingOnSolid=()=>!!G.area.solids&&G.area.solids.some(s=>P.x+BODY.hw>s.x&&P.x-BODY.hw<s.x+s.w&&Math.abs(P.y-s.y)<3);

function spotTrigger(k){const A=G.area,gx=A.pz&&A.pz.type==='gate'?A.pz.gx:null;return gx!==null&&A.spots[k]>gx?gx+50:A.spots[k]-ENC_SIGHT}

function spotX(i){
  const A=G.area;if(!A.spots)return null;
  const gx=A.pz&&A.pz.type==='gate'?A.pz.gx:null,anc=Math.max(A.spots[G.wave],P.x+290),side=i%2?1:-1;
  let x=anc+side*(40+Math.floor(i/2)*90+R(-18,18));
  if(gx!==null){if(A.spots[G.wave]>gx)x=Math.max(x,gx+80);else x=Math.min(x,gx-70)}
  return clamp(x,70,A.w-70);
}
function longUpdate(){
  const A=G.area,n=A.waves.length;

  if(G.wave<n&&P.x>=spotTrigger(G.wave)&&A.spots[G.wave]<(gateAt()??1e9))spawnWave();
  if(!G.enemies.length){
    if(G.wave>0&&G.wave>(G.cpWave||0)){G.cpWave=G.wave;saveCheckpoint();if(G.wave<n)word(P.x,P.y-175,'CHECKPOINT','#8dffb0',22)}
    if(G.wave>=n&&!G.cleared&&G.areaI===LEVELS[G.level].areas.length-1){G.cleared=true;sfx('wave');G.won=true;G.winT=0}
  }
}
const doorOpen=()=>{const pz=G.area.pz;return !pz||pz.type==='gate'||pz.have};

function puzzleUpdate(dt){
  const A=G.area;
  if(A.forgot){forgottenInside(dt);return}
  if(A.attic){
    const k=A.attic.key;if(Math.abs(P.x-k.x)<40&&Math.abs((P.y-48)-(k.y-44))<62){sfx('full');leaveAttic(true)}
    return;
  }
  forgottenUpdate(dt);if(G.area!==A)return;
  const pz=A.pz;if(!pz)return;
  pz.cool=Math.max(0,(pz.cool||0)-dt);
  if(pz.type==='gate'){
    if(!pz.have&&Math.abs(P.x-pz.kx)<42&&Math.abs((P.y-48)-(pz.ky-44))<64){pz.have=true;saveCheckpoint();sfx('full');stars(pz.kx,pz.ky-46,16,'#ffe56b');word(P.x,P.y-150,'GOT THE KEY!','#ffe56b',34)}
    if(!pz.open&&P.x>pz.gx-90){
      if(pz.have){pz.open=true;pz.openT=0;saveCheckpoint();sfx('openDir');sfx('thud');shake=Math.max(shake,9);stars(pz.gx,FLOOR-110,20,'#ffe56b');word(pz.gx,FLOOR-230,'UNLOCKED','#ffe56b',36)}
      else if(P.x>pz.gx-50&&!pz.cool){pz.cool=2.2;sfx('error');word(P.x-20,P.y-150,'LOCKED. KEY\'S UP HIGH ←','#fff',24)}
    }
    if(pz.open)pz.openT+=dt;
  }else{
    if(!pz.have&&!pz.cool&&wantsDoor(pz.sx,402)){enterAttic();return}
  }
}

function saveCheckpoint(){
  const A=G.sub?G.sub.area:G.area;if(A.maze){mazeCheckpoint();return}
  if(!A.spots||G.endless||G.training)return;
  const n=G.cpWave||0,pz=A.pz;
  G.cp={l:G.level,i:G.areaI,n,x:n?Math.max(220,A.spots[n-1]-120):220,have:!!(pz&&pz.have),open:!!(pz&&pz.open)};
}
function loadCheckpoint(c){
  if(!c||c.l!==G.level||c.i!==G.areaI)return;
  if(c.maze&&G.area.maze){mazeLoadCheckpoint(c);return}
  if(!G.area.spots)return;
  const A=G.area,pz=A.pz;G.cp=c;G.wave=c.n;G.cpWave=c.n;G.kc=A.waves.slice(0,c.n).flat().length;
  let x=c.x;if(pz){pz.have=c.have;pz.open=c.open;pz.openT=9;if(pz.type==='gate'&&c.open)x=Math.max(x,c.n>=A.waves.length-1?c.x:x)}
  if(pz&&pz.type==='gate'&&!pz.open)x=Math.min(x,pz.gx-200);
  P.x=x;G.cam=clamp(x-W/2,0,Math.max(0,A.w-W));if(c.n||c.have)word(x,FLOOR-170,'from your checkpoint','#8dffb0',24);
}

const splitKey=(l,i)=>'lh-split-'+l+'-'+i+fgSplitTag(l,i);
const bestSplit=(l,i)=>{try{return +localStorage.getItem(splitKey(l,i))||0}catch(_){return 0}};
const clock=t=>Math.floor(t/60)+':'+(t%60<10?'0':'')+(t%60).toFixed(1);
function endSplit(){
  if(G.endless||G.training||G.splitDone===G.areaI)return;G.splitDone=G.areaI;
  areaBonusCheck();
  const t=G.run-(G.areaStart||0),old=bestSplit(G.level,G.areaI),fresh=!G.tainted&&(!old||t<old);
  if(fresh)try{localStorage.setItem(splitKey(G.level,G.areaI),t.toFixed(2))}catch(_){}
  G.split={t,old,fresh,at:G.time,died:G.tainted};
}
function startSplit(){MS.areaMark=MS.taken;G.areaStart=G.run;G.tainted=false;G.splitDone=-1;G.cp=null}

MISSIONS.forEach((m,l)=>{if(l===MT){m.extra=0;return}let extra=0;LEVELS[l].areas.forEach((A,i)=>{if(isBossArea(A))return;const pz=PUZZLES[l+'-'+i];extra+=(longWidth(A,pz)-A.w)/320+(pz?18:0)});extra=Math.round(extra/5)*5;m.par.time+=extra;m.par.slow+=extra;m.extra=extra});

function sprBase(k,x,base,h,al=1,sx=1){const i=IMG[k];if(!i||!i.width)return 0;const w=h*i.width/i.height;spr(k,x,base-h/2,w,0,sx,1,al);return w}
function drawKey(x,y,size=62){
  const k=DOORSET[G.level].key,bob=Math.sin(G.time*3.4)*6;
  X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(x,y+bob,3,x,y+bob,size*.9);g.addColorStop(0,'rgba(255,226,120,.75)');g.addColorStop(1,'rgba(255,200,80,0)');X.fillStyle=g;X.fillRect(x-size,y+bob-size,size*2,size*2);X.restore();
  sprBase(k,x,y+bob+size/2,size);
  const s=4+Math.sin(G.time*7)*3;X.fillStyle='#fff';X.fillRect(x+16-s,y+bob-24,s*2,2);X.fillRect(x+15,y+bob-23-s,2,s*2);
}
function drawPuzzleBack(){
  const A=G.area;
  if(A.maze){drawMazeBack();if(A.motel)mtMazeDecor()}
  drawWalls();
  if(A.forgot){drawForgottenBack();return}
  if(A.attic){
    const M=A.attic;X.fillStyle='rgba(22,10,40,.3)';X.fillRect(G.cam-300,-600,W+600,FLOOR+600);
    for(let x=230,n=0;x<M.w;x+=330,n++)for(let d=0;d<3;d++)sprBase((n+d)%3?'dWinTall':'dWinArch',x+(d%2)*140,DECKS[d]-46,112,.62);
    return;
  }
  const pz=A.pz;if(!pz)return;
  const set=DOORSET[G.level];
  if(pz.type==='gate'){
    if(!pz.have){
      X.save();X.globalCompositeOperation='lighter';X.drawImage(layer('keybeam',c=>{for(let i=0;i<48;i++){const k=Math.pow(Math.sin(Math.PI*(i+.5)/48),2),g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(255,230,140,0)');g.addColorStop(.62,'rgba(255,230,140,'+(.22*k).toFixed(3)+')');g.addColorStop(1,'rgba(255,230,140,0)');c.fillStyle=g;c.fillRect(i,0,1,256)}},48,256),pz.kx-40,-320,80,FLOOR+320);X.restore();
      drawKey(pz.kx,pz.ky-46);
    }
    const o=pz.open?ease(clamp(pz.openT/.7,0,1)):0;
    if(o<1){

      X.save();X.globalAlpha=(1-o)*(.8+Math.sin(G.time*5)*.2);X.globalCompositeOperation='lighter';
      const g=X.createLinearGradient(pz.gx-52,0,pz.gx+52,0);g.addColorStop(0,'rgba(120,200,255,0)');g.addColorStop(.5,'rgba(190,225,255,.34)');g.addColorStop(1,'rgba(255,140,220,0)');X.fillStyle=g;X.fillRect(pz.gx-52,-600,104,FLOOR+600-120);
      X.globalCompositeOperation='source-over';X.fillStyle='#ffffffaa';for(let i=0;i<22;i++){const y=FLOOR-190-((G.time*46+i*39)%780),x=pz.gx+Math.sin(i*7+G.time*2)*30;X.fillRect(x,y,3,3)}X.restore();
    }
    if(set.gate==='doorMetal'){sprBase(set.gate,pz.gx,FLOOR+4,196,1,Math.max(.12,1-o))}
    else{
      const i=IMG[set.gate];if(i&&i.width){const h=200,w=h*i.width/i.height,half=i.width/2,dw=w/2*Math.max(.14,1-o);
        X.drawImage(i,0,0,half,i.height,pz.gx-w/2,FLOOR+4-h,dw,h);X.drawImage(i,half,0,half,i.height,pz.gx+w/2-dw,FLOOR+4-h,dw,h)}}
    if(!pz.open)sprBase(set.key,pz.gx,FLOOR-78,30,pz.have?1:.35);
  }else{
    sprBase(set.side,pz.sx,FLOOR+3,156,pz.have?.6:1);
    if(!pz.have){
      sprBase('exitSign',pz.sx,FLOOR-170+Math.sin(G.time*2)*3,34);
      if(Math.abs(P.x-pz.sx)<130)doorLabel(pz.sx,FLOOR-214,'^ to enter','#fff',1);
    }
  }
}
function drawAtticKey(){if(G.area.attic&&!G.area.forgot)drawKey(G.area.attic.key.x,G.area.attic.key.y-46)}
function longHUD(boss){
  const A=G.area;if(G.endless||G.training)return;

  const x=W-12,y=boss?78:96,best=bestSplit(G.level,G.areaI);
  if(!G.won){txt(clock(G.run-(G.areaStart||0)),x,y,24,'#fff','right');if(best)txt('best '+clock(best),x,y+19,17,'#cfd4ff','right')}
  if(G.split&&G.time-G.split.at<3.4){const s=G.split,al=clamp((3.4-(G.time-s.at))*2,0,1);X.save();X.globalAlpha=al;
    txt('split '+clock(s.t),W/2,226,30,'#fff','center');txt(s.fresh?(s.old?'new best! −'+(s.old-s.t).toFixed(1)+'s':'first clear!'):s.died?'(died, so not saved as a best)':'best '+clock(s.old),W/2,250,22,s.fresh?'#8dffb0':'#cfd4ff','center');X.restore()}
  const pz=A.pz;
  if(A.keyAt&&A.keyAt.have){sprBase(DOORSET[G.level].key,262,58,42);txt('KEY',262,75,16,'#ffe56b','center')}
  if(pz&&pz.have&&!(pz.type==='gate'&&pz.open)&&!G.cleared){sprBase(DOORSET[G.level].key,262,58,42);txt('KEY',262,75,16,'#ffe56b','center')}
  else if(pz&&pz.have&&pz.type==='room'){sprBase(DOORSET[G.level].key,262,58,42);txt('KEY',262,75,16,'#ffe56b','center')}

  if(pz&&pz.type==='gate'&&!pz.have&&Math.abs(P.x-pz.kx)<430&&(G.camY||0)<150)txt('✦ something shiny up there ✦',W/2,118,22,'#ffe56b','center');
  if(A.spots&&G.enemies.length){
    let left=0,right=0;for(const e of G.enemies){const sx=e.x-G.cam;if(sx<-30)left++;else if(sx>W+30)right++}
    if(left)txt('◂ '+left,14,250,30,'#ff9ee6','left');if(right)txt(right+' ▸',W-14,250,30,'#ff9ee6','right');
  }
}

const BONUSES=[
  {id:'untouched',name:'Untouchable',how:'no hits, whole level',pts:8},
  {id:'clean',name:'Clean Room',how:'one area with no hits',pts:3},
  {id:'air10',name:'Sky High',how:'10s air combo',pts:4,live:s=>s.sky>=10},
  {id:'air30',name:'Never Came Down',how:'30s air combo',pts:8,live:s=>s.sky>=30},
  {id:'held60',name:'Marathon',how:'one combo for 60s',pts:5,live:s=>s.held>=60},
  {id:'hits100',name:'Century',how:'100 hit combo',pts:5,live:s=>s.best>=100},
  {id:'moves20',name:'Show-off',how:'20 moves in one combo',pts:5,live:s=>s.variety>=20},
  {id:'toprank',name:'Peak Lucid',how:'reach the top style rank',pts:3,live:s=>s.peak>=RANKS.length-1},
  {id:'speed',name:'Speed Dreamer',how:'finish in under',pts:5},
  {id:'rooms',name:'Checked Every Room',how:'all 4 side rooms',pts:7,need:m=>m.motel},
  {id:'janitor',name:'Mop Up',how:'find and beat the Janitor',pts:9,need:m=>m.motel}
];
const speedTarget=m=>Math.round(m.par.time*.75/5)*5;
const bonusHow=(b,m)=>b.id==='speed'?b.how+' '+mmss(speedTarget(m)):b.how;

function earnedBonuses(m,s){
  const got=new Set();
  for(const b of BONUSES)if(b.live&&b.live(s))got.add(b.id);
  if(!s.taken){got.add('untouched');got.add('clean')}
  if(s.clean)got.add('clean');
  if(s.time<=speedTarget(m))got.add('speed');
  if((s.full??(MS.fg&&MS.fg.full?MS.fg.full.size:0))>=3)got.add('sweep');
  if(m.motel){const mo=MS.motel;if((s.rooms??(mo?mo.rooms.size:0))>=4)got.add('rooms');if(s.janitor??(mo&&mo.janitor))got.add('janitor')}
  const fg=s.forg??(MS.fg?MS.fg.done.size:0);
  if(m.forg&&fg>0)got.add('forgot1');if(m.forg&&fg>=m.forg)got.add('forgotAll');
  return BONUSES.filter(b=>got.has(b.id));
}
function announceBonus(id){
  if(MS.said[id])return;MS.said[id]=1;const b=BONUSES.find(b=>b.id===id);
  MS.pop={name:b.name,pts:b.pts,at:G.time};sfx('full');
}

function areaBonusCheck(){if(MS.taken===MS.areaMark){MS.clean=true;announceBonus('clean')}}
function bonusWatch(){
  if(G.training||G.endless)return;
  const s={sky:MS.sky,held:MS.held,best:G.best,variety:MS.variety,peak:G.peak};
  for(const b of BONUSES)if(b.live&&!MS.said[b.id]&&b.live(s))announceBonus(b.id);
}
function drawBonusPop(){
  const p=MS.pop;if(!p||G.training||G.endless)return;const age=G.time-p.at;if(age>3||age<0)return;
  X.save();X.globalAlpha=clamp((3-age)*2,0,1);const y=H*.62-ease(clamp(age/.25,0,1))*10;
  txt('★ BONUS: '+p.name.toUpperCase()+' +'+p.pts,W/2,y,26,'#ffe56b','center');X.restore();
}

const MZ_Y=[402,102,-198,-498],MZ_GAP=300;
const tg=(k,at,w,base=402-8,al=1,par=.92)=>[k,Math.round(at*par+(1-par)*427),base,w,par,al,'g'];

const MAZE_LV={

  '4-1':{w:5200,
    holes:[[1500,3900],[700,2900,4800]],
    walls:[[2700],[],[1900]],
    blocks:[{id:'mb1',x:450,k:1,kind:'plain'},{id:'mb2',x:2050,k:0,kind:'speed'},{id:'mb3',x:3700,k:0,kind:'plain'},{id:'mb4',x:3400,k:2,kind:'speed'}],
    foes:[[0,1050,['bellhop','maid']],[1,2200,['maid','bellhop','bellhop']],[1,3300,['concierge','bellhop','maid']],[0,3150,['lugg','maid']],
      [2,2350,['maid','concierge','concierge']],[2,1150,['lugg','bellhop','bellhop']],[0,4550,['concierge','bellhop','maid']]],
    need:11,exit:[0,5080],key:null,
    names:['LINEN AND LOST PROPERTY','THE UNIFORM ROOM','THE KEY CUPBOARD'],tints:[null,'#c2404c','#c99a3a'],
    back:'rgba(22,4,10,.36)',glass:['mtMirror','mtPainting'],marks:[]},
  '0-3':{w:6600,
    holes:[[800,2800,5200],[500,1900,3900,5800]],
    walls:[[4500],[],[1200]],
    blocks:[{id:'gb1',x:2100,k:0,kind:'plain'},{id:'gb2',x:3300,k:1,kind:'speed'},{id:'gb3',x:4900,k:2,kind:'plain'}],
    foes:[[0,1350,['plush','plush','smiler']],[1,1380,['hugger','beetle','waver']],[0,3900,['disco','ghost','plush']],[1,2350,['smiler','jelly']],
      [2,2500,['wasp','plush','waver','eye']],[2,860,['beetle','plush']],[1,4600,['hugger','waver','ghost']],[0,5750,['jelly','wasp','smiler']],[2,6120,['hugger','maw','disco']]],
    need:12,exit:[2,6460],key:[0,4300],
    names:['THE POTTING SHED','THE HANGING GARDEN','THE GLASS ROOF'],tints:[null,'#7affc8','#8a5cff'],
    back:'rgba(8,28,24,.34)',glass:['dWinArch','dWinTall'],
    marks:[tg('potA',1000,130),tg('potC',1130,110),tg('wbench',1900,190),tg('wfence',2500,240),tg('wurn',3150,90),tg('rosearch',3700,250),tg('wtree',4650,300),tg('bushR',5050,150),tg('wgazebo',5600,300),tg('wfount',6200,200)]},
  '1-2':{w:6600,
    holes:[[1500,3400,6000],[700,2500,4700]],
    walls:[[5200],[],[5600]],
    blocks:[{id:'pb1',x:2600,k:0,kind:'speed'},{id:'pb2',x:4100,k:1,kind:'plain'},{id:'pb3',x:1600,k:2,kind:'plain'}],
    foes:[[0,1050,['teapot','ladybird']],[1,980,['teapot','maiden','dragonfly']],[1,2050,['ladybird','dragonfly','nimbus']],[2,3200,['gamer','teapot']],
      [0,3950,['ladybird','nimbus','teapot']],[1,3050,['teapot','teapot','dragonfly']],[2,4150,['gamer','maiden','teapot']],[1,5350,['maiden','ladybird','teapot']],[0,5700,['maiden','teapot','nimbus']],[2,1150,['ladybird','dragonfly']]],
    need:12,exit:[0,6450],key:null,
    names:['UNDER THE TABLE','TEATIME, FOREVER','THE CUP TOWER'],tints:[null,'#ffd36b','#7fd4ff'],
    back:'rgba(120,70,130,.2)',glass:['winArch','winBlind'],
    marks:[tg('teapot',750,188),tg('plate',1850,200),tg('teacup',2300,150),tg('jar',2850,80),tg('fountain',3750,230),tg('teacup',4450,230),tg('gazebo',5000,280),tg('ghorse',5850,170),tg('gclock',6200,90)]}
};

const FG_WALLS={
  '4-1':[],
  '0-3':[
    {id:'g1',x:270,end:0,dx:135,k:2,kind:'plain',door:'halldoor',maze:0,name:'THE SMELL OF WET SOIL'},
    {id:'g2',x:4770,end:4517,dx:4640,k:0,kind:'speed',door:'bathdoor',maze:1,name:'RACING SOMEBODY HOME'},
    {id:'g3',x:6330,end:6600,dx:6468,k:0,kind:'plain',door:'floatdoor',maze:2,name:'WHAT SHE SAID UP THERE'}],
  '1-2':[
    {id:'p1',x:270,end:0,dx:135,k:1,kind:'plain',door:'pinkdoor',maze:3,name:'A PICNIC WITH TWO PLATES'},
    {id:'p2',x:270,end:0,dx:135,k:2,kind:'plain',door:'skyarch',maze:4,name:'THE COLOUR OF HER CUP'},
    {id:'p3',x:4930,end:5183,dx:5060,k:0,kind:'speed',door:'halldoor',maze:5,name:'LATE FOR SOMETHING'}],
  '5-2':[{id:'t1',falls:1,k:0,maze:6,name:'SKIMMING STONES'}],
  '5-5':[{id:'t2',falls:1,k:0,maze:7,name:'THE DEN YOU BOTH BUILT'}],
  '5-6':[{id:'t3',falls:1,k:0,maze:8,name:'WALKING HER HOME'}]
};
const FG_IDS=Object.values(FG_WALLS).flat().map(w=>w.id);
const fgLevelIds=l=>Object.entries(FG_WALLS).filter(([k])=>+k.split('-')[0]===l).flatMap(([,v])=>v.map(w=>w.id));
const FG_SAVE=new Set((()=>{try{return JSON.parse(localStorage.getItem('lh-forgot')||'[]')}catch(_){return[]}})());
function fgKeep(id){FG_SAVE.add(id);try{localStorage.setItem('lh-forgot',JSON.stringify([...FG_SAVE]))}catch(_){}}
const fgCount=ids=>ids.filter(i=>FG_SAVE.has(i)).length;

const fgRun=()=>MS.fg||(MS.fg={broke:new Set(),done:new Set(),shards:new Set()});

function mazeSolids(w,holes,walls,floors){
  const solids=[],steps=[],S=(x,y,wd,h=20)=>solids.push({x,y,w:wd,h});
  for(let k=1;k<floors;k++){
    let at=0;for(const h of [...holes[k-1]].sort((a,b)=>a-b)){const a=h-70,b=h+70;if(a>at)S(at,MZ_Y[k],a-at);at=b}
    if(at<w)S(at,MZ_Y[k],w-at);
    for(const h of holes[k-1])steps.push({x:h,y:MZ_Y[k]+150,w:124});
  }

  S(0,MZ_Y[floors-1]-MZ_GAP,w,20);
  walls.forEach((list,k)=>{for(const x of list)S(x-17,MZ_Y[k]-MZ_GAP+20,34,MZ_GAP-20)});
  return {solids,steps};
}

function mazeArea(B,key){
  const T=MAZE_LV[key],lvl=+key[0],M=mazeSolids(T.w,T.holes,T.walls,3);
  const total=T.foes.reduce((a,f)=>a+f[2].length,0);
  const walls=FG_WALLS[key].map(s=>{const o={...s,y:MZ_Y[s.k],w:34,h:MZ_GAP-20,hp:3,flash:0,broken:false};o.solid={x:s.x-17,y:o.y-o.h,w:34,h:o.h};return o});
  const blocks=T.blocks.map(b=>{const o={...b,y:MZ_Y[b.k],w:54,h:MZ_GAP-20,hp:3,flash:0,broken:false,block:1};o.solid={x:b.x-27,y:o.y-o.h,w:54,h:o.h,block:1};return o});
  return {...B,maze:T,spots:null,pz:null,w:T.w,waves:[[]],total,need:T.need,camMax:760,
    solids:[...M.solids,...walls.map(w=>w.solid),...blocks.map(b=>b.solid)],plats:M.steps.map(s=>climbStep(lvl,s.x,s.y,s.w)),
    walls:[...walls,...blocks],exit:{x:T.exit[1],y:MZ_Y[T.exit[0]]},keyAt:T.key?{x:T.key[1],y:MZ_Y[T.key[0]],have:false}:null,
    groups:T.foes.map(([k,x,list],i)=>({i,k,x,list,out:false,done:false})),props:[...B.props.filter(p=>p[1]<T.w+400),...T.marks],strokers:B.strokers,deck:0,seen:new Set([0])};
}

function fgRestore(){
  G.kc=0;const A=G.area;if(!A.walls)return;const r=fgRun();
  for(const w of A.walls){if(r.broke.has(w.id)){w.broken=true;w.hp=0;w.at=-99;A.solids=A.solids.filter(s=>s!==w.solid)}w.done=r.done.has(w.id);w.cool=0}
}

function onFloor(y,fn){const f=FLOOR;FLOOR=y;try{fn()}finally{FLOOR=f}}

function surfaceAt(x,y){
  let g={y:402,lo:-1e9,hi:1e9};const A=G.area;if(!A)return g;
  if(A.solids)for(const s of A.solids)if(s.w>s.h&&x+BODY.hw>s.x&&x-BODY.hw<s.x+s.w&&s.y>=y-3&&s.y<g.y)g={y:s.y,lo:s.x,hi:s.x+s.w};
  for(const p of A.plats||[])if(Math.abs(x-p.x)<p.w/2&&p.y>=y-3&&p.y<g.y)g={y:p.y,lo:p.x-p.w/2,hi:p.x+p.w/2};
  return g;
}
const onMyFloor=fn=>onFloor(surfaceAt(P.x,P.y).y,fn);

function groundBelow(x,y){
  let g=402;const L=G.area&&G.area.solids;if(!L)return g;
  for(const s of L)if(s.w>s.h&&x+BODY.hw>s.x&&x-BODY.hw<s.x+s.w&&s.y>=y-2&&s.y<g)g=s.y;
  return g;
}

function mzRange(m,x){
  const A=G.area;let lo=24,hi=A.w-24;
  const cut=(a,b)=>{if((a+b)/2<x)lo=Math.max(lo,b);else hi=Math.min(hi,a)};
  for(const wx of m.walls)cut(wx-17,wx+17);
  for(const h of m.holes)cut(h-70,h+70);
  for(const w of A.walls||[])if(!w.broken&&w.k===m.k)cut(w.x-w.w/2,w.x+w.w/2);
  return [lo,hi];
}
function mzTag(e,k,walls,holes){e.mz={k,y:MZ_Y[k],walls,holes,x:e.x};e.y=e.d.fly?MZ_Y[k]-Math.min(e.d.hover||150,170):MZ_Y[k]}

function mzPlace(type,g,i,walls,holes){
  const e=makeEnemy(type,g.x);if(e.d.proc)wonderSetup(e);else e.skin=Math.floor(R(0,24));
  mzTag(e,g.k,walls,holes);
  const [lo,hi]=mzRange(e.mz,g.x),r=Math.min(e.w/2+4,(hi-lo)/2);
  e.x=e.mz.x=clamp(g.x+(i%2?1:-1)*(30+Math.ceil(i/2)*74),lo+r,hi-r);
  e.spawnT=.55+i*.14;e.cd=R(1,2)+i*.25;G.enemies.push(e);return e;
}
function stepEnemy(e,dt){
  if(!e.mz){
    const inMaze=G.area.groups||G.area.forgot,o=inMaze&&(e.owner||G.enemies.find(v=>v.mz&&v!==e));
    if(o&&o.mz)e.mz={...o.mz,x:e.x};else{updateEnemy(e,dt);return}
  }
  const m=e.mz;
  onFloor(m.y,()=>{

    const away=P.y<m.y-250||P.y>m.y+40;
    if(away&&e.stun<=0&&!e.air&&e.spawnT<=0){e.t+=dt;e.vx=0;e.ai='idle';e.at=0;e.cd=Math.max(e.cd,.6);if(e.d.fly)e.y=lerp(e.y,m.y-Math.min(e.d.hover||150,170),dt*3)}
    else updateEnemy(e,dt);
    const [lo,hi]=mzRange(m,m.x),r=Math.max(0,Math.min(e.w/2,(hi-lo)/2-2));
    if(e.x<lo+r||e.x>hi-r){e.x=clamp(e.x,lo+r,hi-r);if(e.stun>0&&Math.abs(e.vx)>240){e.vx*=-.35;e.vy=Math.min(e.vy,-260);e.air=true;spark(e.x,e.y-e.h/2,true);shake=Math.max(shake,8)}else e.vx=0}
    m.x=e.x;

    const top=m.y-MZ_GAP+22+Math.min(e.h,240);if(e.y<top){e.y=top;if(e.vy<0)e.vy=0}
  });
}
const drawFoe=e=>e.mz?onFloor(e.mz.y,()=>drawEnemy(e)):drawEnemy(e);

function countKill(e){if(!e.counts)return;if(G.area.forgot)G.area.kc++;else G.kc=(G.kc||0)+1}
function quotaCheck(){
  const A=G.area;if(!A.total||G.endless||G.training||A.forgot||A.attic)return;
  if(!G.cleared&&G.kc>=A.need){G.cleared=true;sfx('wave');word(P.x,P.y-180,'EXIT OPEN','#fff',30)}
  if(!A.full&&G.kc>=A.total){
    A.full=true;const r=fgRun(),id=G.level+'-'+G.areaI;r.full=r.full||new Set();
    if(!r.full.has(id)){r.full.add(id);fgPay('FULL CLEAR',1000,20);sfx('full');word(P.x,P.y-215,'FULL CLEAR!','#ffe56b',40);if(r.full.size>=3)announceBonus('sweep')}
  }
}

const upTapped=()=>G.time-(IN.upTap??-9)<.14;
function wantsDoor(x,y){
  if(!(Math.abs(P.x-x)<46&&Math.abs(P.y-y)<10&&P.ground)||!upTapped()||P.state!=='free')return false;
  IN.upTap=-9;return true;
}
let exitAt=()=>{const A=G.area;if(A.forgot||A.attic||!A.total||G.areaI>=LEVELS[G.level].areas.length-1)return null;return A.exit||{x:A.w-90,y:402}};

function doorUnder(){
  if(!P.ground||G.endless||G.training||G.mode!=='play')return false;const A=G.area,at=(x,y)=>Math.abs(P.x-x)<46&&Math.abs(P.y-y)<10;
  if(motelDoorUnder())return true;
  if(A.forgot)return !!A.forgot.left&&at(A.attic.start,402);
  if(A.attic)return false;
  if(A.pz&&A.pz.type==='room'&&!A.pz.have&&at(A.pz.sx,402))return true;
  if((A.walls||[]).some(w=>!w.block&&w.broken&&!w.done&&at(w.dx,w.y)))return true;
  const d=exitAt();return !!d&&at(d.x,d.y);
}
function exitUpdate(){
  const A=G.area,d=exitAt();if(!d||G.won)return;
  if(!wantsDoor(d.x,d.y))return;
  if(A.motel&&!G.endless&&!G.training){motelExit();return}
  const locked=(A.pz&&A.pz.type==='room'&&!A.pz.have)||(A.keyAt&&!A.keyAt.have);
  if(!G.cleared){sfx('error');word(P.x,P.y-165,'BEAT '+(A.need-G.kc)+' MORE FIRST','#ff9ee6',28)}
  else if(locked){sfx('error');word(P.x,P.y-165,A.keyAt?"LOCKED. THE KEY'S IN THE MAZE":'LOCKED. FIND THE KEY ←','#fff',24)}
  else{endSplit();nextArea()}
}

function spawnGroup(g){
  const A=G.area,T=A.maze;g.out=true;
  g.foes=g.list.map((type,i)=>{const e=mzPlace(type,g,i,T.walls[g.k]||[],g.k?T.holes[g.k-1]:[]);e.counts=true;return e});
  sfx('wave');
}
function mazeUpdate(){
  const A=G.area;
  for(const g of A.groups){
    if(!g.out&&Math.abs(P.x-g.x)<520&&P.y>MZ_Y[g.k]-250&&P.y<MZ_Y[g.k]+24)spawnGroup(g);
    if(g.out&&!g.done&&g.foes.every(e=>e.dead)){g.done=true;mazeCheckpoint();word(P.x,P.y-175,'CHECKPOINT','#8dffb0',22)}
  }
  let k=A.deck;MZ_Y.slice(0,3).forEach((y,i)=>{if(Math.abs(P.y-y)<3&&P.ground)k=i});
  if(k!==A.deck){A.deck=k;if(!A.seen.has(k)){A.seen.add(k);A.card={name:A.maze.names[k],at:G.time};sfx('openDir',1.3)}}
  const key=A.keyAt;
  if(key&&!key.have&&Math.abs(P.x-key.x)<42&&Math.abs(P.y-key.y)<70){key.have=true;mazeCheckpoint();sfx('full');stars(key.x,key.y-46,16,'#ffe56b');word(P.x,P.y-150,'GOT THE KEY!','#ffe56b',34)}
}
function mazeCheckpoint(){
  const A=G.sub?G.sub.area:G.area;if(!A.maze||G.endless||G.training)return;
  const done=A.groups.filter(g=>g.done).map(g=>g.i);
  const here=G.sub?{x:G.sub.x,y:G.sub.y}:{x:P.x,y:groundBelow(P.x,P.y)};
  G.cp={l:G.level,i:G.areaI,maze:1,...here,done,have:!!(A.keyAt&&A.keyAt.have),n:done.length,kc:A.groups.filter(g=>g.done).reduce((a,g)=>a+g.list.length,0)};
}
function mazeLoadCheckpoint(c){
  const A=G.area;G.cp=c;
  for(const g of A.groups)if(c.done.includes(g.i)){g.out=g.done=true;g.foes=[]}
  G.kc=c.kc;if(A.keyAt)A.keyAt.have=c.have;
  P.x=c.x;P.y=c.y;A.deck=Math.max(0,MZ_Y.indexOf(c.y));A.seen.add(A.deck);G.cam=clamp(c.x-W/2,0,A.w-W);G.camY=Math.min(0,c.y-330);
  quotaCheck();word(P.x,P.y-170,'from your checkpoint','#8dffb0',24);
}

const wallLive=()=>G.endless||G.training?[]:(G.area.walls||[]).filter(w=>!w.broken);
function wallHit(cx,cy,hw,hh){
  let any=false;
  for(const w of wallLive()){
    if(Math.abs(cx-w.x)>hw/2+w.w/2||Math.abs(cy-(w.y-w.h/2))>hh/2+w.h/2)continue;
    any=true;
    if(w.kind==='speed'){w.flash=.25;sfx('clank');if(!w.cool){w.cool=1.4;word(w.x,w.y-190,'it needs a running start','#cfd4ff',22)}continue}
    w.hp--;w.flash=.18;sfx('hit');shake=Math.max(shake,5);crumbs(w,7);
    if(w.hp<=0)breakWall(w);
  }
  return any;
}
const wallCols=()=>G.level===MT?['#7a1c26','#c99a52','#3a0a10']:G.level===1?['#fdf7f2','#7fa6d8','#cfe0f2']:['#c9c2ac','#8d8570','#5f7a4a'];
function crumbs(w,n,power=1){const c=w.block||G.level===MT?wallCols():G.level===1?['#d9c8ee','#a48fc4','#7c689c']:['#8a8790','#5d5a66','#3b3944'];for(let j=0;j<n;j++)fx({k:'shard',x:w.x+R(-w.w/2,w.w/2),y:w.y-R(10,w.h-10),vx:R(-240,240)*power+P.vx*.35,vy:R(-380,40)*power,r:R(3,9)*power,rot:R(0,TAU),vr:R(-9,9),col:c[j%3],life:R(.4,.9)})}
function breakWall(w,fast){
  w.broken=true;w.at=G.time;fgRun().broke.add(w.id);
  G.area.solids=G.area.solids.filter(s=>s!==w.solid);
  if(!w.block)sfx('rumble');
  crumbs(w,46,1.4);dust(w.x,w.y,18);shake=Math.max(shake,16);hitstop=Math.max(hitstop,.07);glitch=Math.max(glitch,.35);sfx('heavy');sfx('openDir');
  word(w.x,w.y-202,fast?'CRASH!':w.block?'SHORTCUT!':'SOMETHING IN THE DARK...',fast?'#ffe56b':'#fff',fast?44:28);
  if(!w.block&&!FG_SAVE.has(w.id))stars(w.dx,w.y-90,14,'#b99cff');
}

function fgPay(name,pts,push){ST.score+=pts;G.style=Math.min(470,G.style+push);ST.grace=Math.max(ST.grace,.5);ST.feed.unshift({s:name+' +'+pts,t:0});if(ST.feed.length>3)ST.feed.pop()}

const MAZES=[
  {w:2000,start:90,holes:[[640,1620],[1430,230]],walls:[[1100],[400,1840],[]],stubs:[[360,0],[1050,1],[900,2]],goal:[100,2],shards:[[1880,0],[90,1],[1860,2]],
    foes:[[0,860,['smiler','beetle']],[1,1040,['waver','plush']],[2,640,['ghost','hugger']]]},
  {w:2300,start:2210,holes:[[1620,420],[700,2060]],walls:[[1180],[300,1840],[]],stubs:[[1900,0],[1100,1],[1380,2]],goal:[2220,2],shards:[[100,0],[1960,1],[130,2]],
    foes:[[0,700,['wasp','plush']],[1,1300,['hugger','smiler']],[2,1700,['waver','jelly','eye']]]},
  {w:1900,start:90,holes:[[1560],[300,1130],[1700,640]],walls:[[1760],[720],[920],[]],stubs:[[800,0],[1300,1],[1500,2],[1100,3]],goal:[180,3],shards:[[860,1],[120,2],[1820,3]],
    foes:[[0,1100,['plush','waver']],[1,560,['beetle','smiler']],[2,1320,['maw','ghost']],[3,980,['hugger','wasp']]]},
  {w:2100,start:90,holes:[[900,1880],[330,1500]],walls:[[1300],[130],[820]],stubs:[[480,0],[620,1],[1760,2]],goal:[2000,2],shards:[[2010,0],[1850,1],[100,2]],
    foes:[[0,620,['teapot','ladybird']],[1,1150,['maiden','dragonfly']],[2,1180,['teapot','nimbus']]]},
  {w:2000,start:1000,holes:[[1750,220],[1220],[420,1640]],walls:[[1900,600],[],[1000],[]],stubs:[[1300,0],[1550,1],[700,2],[1100,3]],goal:[1880,3],shards:[[100,0],[140,2],[120,3]],
    foes:[[0,1450,['ladybird','teapot']],[1,700,['dragonfly','dragonfly']],[2,1320,['maiden','teapot']],[3,860,['nimbus','ladybird']]]},
  {w:2400,start:90,holes:[[520,2150],[1750,160],[900,2200]],walls:[[1400],[360],[1500],[]],stubs:[[1000,1],[2000,2],[1700,3]],goal:[200,3],shards:[[2300,0],[2290,1],[2290,3]],
    foes:[[0,930,['teapot','teapot']],[1,1180,['gamer','ladybird']],[2,1950,['maiden','dragonfly']],[3,1320,['nimbus','teapot','ladybird']]]},
  {w:2100,start:90,holes:[[760,1840],[1420,280]],walls:[[1250],[560,1720],[]],stubs:[[430,0],[1100,1],[820,2]],goal:[1960,2],shards:[[2000,0],[110,1],[120,2]],
    foes:[[0,980,['lurker','tumbler']],[1,880,['pixie','lurker']],[2,1500,['logger','moth']]]},
  {w:2300,start:2210,holes:[[1500,360],[760,2000],[1300,200]],walls:[[1100],[330,1700],[820],[]],stubs:[[1850,0],[1200,1],[1650,2],[600,3]],goal:[2150,3],shards:[[110,0],[1900,1],[2190,2]],
    foes:[[0,760,['tumbler','spider']],[1,1250,['pixie','capling']],[2,1500,['lantern','lurker']],[3,900,['pixie','moth']]]},
  {w:2200,start:90,holes:[[1900,980],[240,1360],[1700,520]],walls:[[1500],[700],[1150,200],[]],stubs:[[560,0],[1620,1],[1900,2],[900,3]],goal:[2060,3],shards:[[2120,0],[2100,1],[90,2]],
    foes:[[0,1000,['lantern','moth']],[1,1100,['logger','pixie']],[2,700,['lantern','spider']],[3,1450,['pixie','lurker','tumbler']]]}
];
function mazeLayout(n){
  const D=MAZES[n],floors=D.walls.length,M=mazeSolids(D.w,D.holes,D.walls,floors);
  for(const [x,k] of D.stubs)M.solids.push({x:x-14,y:MZ_Y[k]-44,w:28,h:44});
  return {w:D.w,solids:M.solids,steps:M.steps,start:D.start,floors,def:D,goal:{x:D.goal[0],y:MZ_Y[D.goal[1]]},shards:D.shards.map(([x,k],i)=>({x,y:MZ_Y[k],i})),
    groups:D.foes.map(([k,x,list],i)=>({i,k,x,list,out:false}))};
}
function enterForgotten(w){
  const A=G.area,M=mazeLayout(w.maze),lvl=G.level;
  const total=M.groups.reduce((a,g)=>a+g.list.length,0);
  const R_={name:'FORGOTTEN: '+w.name,sub:"beat what's guarding it, then take it back",song:'firefly',w:M.w,sky:['#07040f','#1d1233','#3b2552'],ground:['#6d6284','#1c1530'],checker:1,props:[],waves:[],attic:M,solids:M.solids,
    total,need:Math.ceil(total/2),kc:0,camMax:760,forgot:{id:w.id,wall:w,t:0},plats:M.steps.map(s=>climbStep(lvl,s.x,s.y,s.w))};
  mazeCheckpoint();
  G.sub={area:A,x:w.dx,y:w.y,face:P.face,pickups:G.pickups,enemies:G.enemies,cam:G.cam,wave:G.wave,camY:G.camY};
  Object.assign(G,{area:R_,pickups:[],enemies:[],shots:[],drops:[],hazards:[],debris:[],summons:[],echoes:[],banner:3.4,cam:clamp(M.start-W/2,0,Math.max(0,M.w-W)),camY:0});
  FX=[];resetPlayer0(M.start,M.start>M.w/2?-1:1);sfx('openDir');glitch=.8;flash=.45;flashCol='#1a0830';
}
function leaveForgotten(got){
  const s=G.sub;if(!s||!G.area.forgot)return;const F=G.area.forgot,w=F.wall,full=G.area.kc>=G.area.total;G.sub=null;
  Object.assign(G,{area:s.area,pickups:s.pickups,wave:s.wave,enemies:s.enemies,shots:[],drops:[],hazards:[],debris:[],summons:[],banner:0,camY:s.camY});
  FX=[];resetPlayer0(s.x,s.face);P.y=s.y;P.inv=1.2;G.cam=clamp(s.x-W/2,0,Math.max(0,G.area.w-W));
  w.cool=1;glitch=.6;flash=.3;flashCol='#fff';sfx('chase');
  if(got){
    w.done=true;fgRun().done.add(w.id);const fresh=!FG_SAVE.has(w.id);fgKeep(w.id);
    fgPay('FORGOTTEN FOUND',1500,22);if(full)fgPay('NOTHING LEFT IN THERE',750,10);
    word(P.x,P.y-190,fresh?'REMEMBERED':'REMEMBERED, AGAIN','#d9c8ff',34);
    announceBonus('forgot1');
    if(fgLevelIds(G.level).every(i=>fgRun().done.has(i)))announceBonus('forgotAll');
    mazeCheckpoint();
  }
}
function forgottenInside(dt){
  const A=G.area,M=A.attic,F=A.forgot;F.t+=dt;F.cool=Math.max(0,(F.cool||0)-dt);
  for(const g of M.groups)if(!g.out&&F.t>1.2&&Math.abs(P.x-g.x)<460&&P.y>MZ_Y[g.k]-250&&P.y<MZ_Y[g.k]+24){
    g.out=true;g.list.forEach((type,i)=>{mzPlace(type,g,i,M.def.walls[g.k]||[],g.k?M.def.holes[g.k-1]:[]).counts=true});sfx('wave');
  }
  for(const s of M.shards){
    const id=F.id+':'+s.i;if(fgRun().shards.has(id))continue;
    if(Math.abs(P.x-s.x)<40&&Math.abs((P.y-48)-(s.y-44))<62){fgRun().shards.add(id);fgPay('SHARD',250,9);stars(s.x,s.y-46,10,'#b99cff');word(s.x,s.y-90,'SHARD','#d9c8ff',22);sfx('ping')}
  }
  if(Math.abs(P.x-M.goal.x)<40&&Math.abs((P.y-48)-(M.goal.y-52))<62){
    if(A.kc>=A.need){sfx('full');leaveForgotten(true);return}
    if(!F.cool){F.cool=2;sfx('error');word(P.x,P.y-160,'SEALED. BEAT '+(A.need-A.kc)+' MORE','#ff9ee6',28)}
  }

  if(Math.abs(P.x-M.start)>150)F.left=true;
  if(F.left&&wantsDoor(M.start,402))leaveForgotten(false);
}
function forgottenUpdate(dt){
  const A=G.area;if(G.endless||G.training||G.won)return;
  quotaCheck();
  if(A.maze)mazeUpdate();
  for(const w of A.walls||[]){
    w.flash=Math.max(0,w.flash-dt);w.cool=Math.max(0,(w.cool||0)-dt);
    if(!w.broken){

      if(Math.abs(P.vx)>=600&&Math.abs(P.x-w.x)<w.w/2+32+Math.abs(P.vx)*.03&&(P.x-w.x)*P.vx<=0&&P.y>w.y-w.h&&P.y-84<w.y)breakWall(w,true);
    }else if(!w.block&&!w.done&&!w.cool&&G.time-(w.at??-99)>1.1&&wantsDoor(w.dx,w.y)){enterForgotten(w);return}
  }
  exitUpdate();
}

function drawWall(w){
  const ww=w.w,h=w.h,c=wallCols(),x=w.x-ww/2,y=w.y-h,j=w.flash>0?R(-3,3):0;
  X.save();X.translate(j,0);

  const edge=[[0,16],[14,5],[27,13],[43,0],[58,9],[66,3],[84,18],[96,8],[112,14]].map(([ex,ey])=>[ex*ww/112,w.block?0:ey]);
  const shape=()=>{X.beginPath();X.moveTo(x,y+h);for(const [ex,ey] of edge)X.lineTo(x+ex,y+ey);X.lineTo(x+ww,y+h);X.closePath()};
  X.save();shape();X.clip();
  if(G.level===MT){
    if(!texRect('mtDamaskDeep',x,y,ww,h,.6,1,x,y)){X.fillStyle='#5a141c';X.fillRect(x,y,ww,h)}
    texRect('mtGoldBrush',x,y,6,h,.4);texRect('mtGoldBrush',x+ww-6,y,6,h,.4);texRect('mtGoldBrush',x,y+h-96,ww,8,.4);spr('mtStar',w.x,y+h-150,30);
    X.strokeStyle='#12040a';X.lineWidth=2.5;X.beginPath();X.moveTo(w.x+4,y+18);X.lineTo(w.x-9,y+60);X.lineTo(w.x+6,y+92);X.lineTo(w.x-6,y+140);X.lineTo(w.x+8,y+h-62);X.stroke();
  }else if(G.level===1){
    if(!texRect('tileblue',x,y,ww,h,.6,1,x,y)){X.fillStyle=c[0];X.fillRect(x,y,ww,h)}
    spr('plate',w.x+(w.block?0:8),y+(w.block?h-120:52),w.block?44:58,-.2);
  }else{
    if(!texRect('cracked',x,y,ww,h,.6,1,x,y)){X.fillStyle=c[0];X.fillRect(x,y,ww,h)}
    texRect('moss',x,y+h-26,ww,26,.35,.8,x,0);
    if(w.block){sprBase('ivyH',w.x-4,y+130,112);sprBase('ivyH',w.x+8,y+215,76)}else{sprBase('ivyH',w.x-30,y+104,112);sprBase('ivyH',w.x+34,y+78,82)}
  }
  X.fillStyle='#00000033';X.fillRect(x+ww-12,y,12,h);X.restore();
  shape();X.strokeStyle='#2a2036';X.lineWidth=2.5;X.stroke();

  const hurt=3-w.hp;X.save();
  if(w.block){X.translate(w.x,w.y-176);X.scale(ww/112,1);X.translate(-w.x,-y)}X.strokeStyle='#2a1c34';X.lineWidth=1.5+hurt;X.globalAlpha=.7+hurt*.15;
  X.beginPath();X.moveTo(w.x+6,y+4);X.lineTo(w.x-7,y+40);X.lineTo(w.x+4,y+66);X.lineTo(w.x-10,y+104);X.moveTo(w.x+4,y+66);X.lineTo(w.x+24,y+84);
  if(hurt>0){X.moveTo(w.x-10,y+104);X.lineTo(w.x+8,y+138);X.lineTo(w.x-4,y+h-4);X.moveTo(w.x-7,y+40);X.lineTo(w.x-40,y+58)}
  if(hurt>1){X.moveTo(w.x+24,y+84);X.lineTo(w.x+52,y+76);X.moveTo(w.x+8,y+138);X.lineTo(w.x+44,y+160);X.moveTo(w.x-10,y+104);X.lineTo(w.x-48,y+126)}
  X.stroke();X.globalAlpha=1;X.restore();
  if(w.kind==='speed'){
    X.strokeStyle='#ffd23fcc';X.lineWidth=7;const o=(G.time*26)%24;
    for(let i=0;i<3;i++){const ax=w.x-(w.block?24:34)+i*(w.block?14:24)+o*.35;X.beginPath();X.moveTo(ax,w.y-62);X.lineTo(ax+14,w.y-46);X.lineTo(ax,w.y-30);X.stroke()}
  }

  if(Math.sin(G.time*2.3+w.x)>.985)fx({k:'shard',x:w.x+R(-12,12),y:y+R(30,90),vx:R(-12,12),vy:R(20,60),r:R(2,3),rot:0,vr:3,col:c[1],life:.7});
  X.restore();
}
function doorLabel(x,y,s,col,bob){const yy=y+(bob?Math.sin(G.time*5)*4:0);X.font='22px "VT323",monospace';X.textAlign='center';X.fillStyle='#1a0626';X.fillText(s,x+2,yy+2);X.fillStyle=col;X.fillText(s,x,yy)}

function drawSecretCracks(w){
  const hurt=3-w.hp;if(!hurt&&w.flash<=0)return;
  const x=w.x+(w.flash>0?R(-2,2):0),y=w.y-150;
  X.save();X.strokeStyle='#120a1c';X.lineWidth=1.5+hurt;X.beginPath();
  X.moveTo(x+3,y);X.lineTo(x-8,y+30);X.lineTo(x+5,y+52);X.lineTo(x-7,y+84);
  if(hurt>1){X.moveTo(x+5,y+52);X.lineTo(x+15,y+66);X.moveTo(x+3,y);X.lineTo(x-14,y-34);X.lineTo(x+2,y-66);X.moveTo(x-7,y+84);X.lineTo(x+10,y+118)}
  X.stroke();
  if(w.flash>0){X.globalAlpha=clamp(w.flash*3,0,.4);X.fillStyle='#fff';X.fillRect(w.x-17,w.y-w.h,34,w.h)}
  X.restore();
}

const CLEAR_AT=.45,CLEAR_FOR=.9;
function drawDark(w,gone){
  if(gone>=1)return;
  const dir=Math.sign(w.end-w.x),near=w.x+(gone>0?-17*dir:17*dir),far=w.end===0?-60:w.end>=G.area.w?w.end+60:w.end;
  const edge=lerp(near,far,ease(gone)),top=w.y-w.h,al=1-gone*gone;
  X.save();X.globalAlpha=al;X.fillStyle='#000';X.fillRect(Math.min(edge,far),top,Math.abs(far-edge),w.h);
  if(gone>0){
    const g=X.createLinearGradient(edge,0,edge-dir*60,0);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');X.fillStyle=g;X.fillRect(Math.min(edge,edge-dir*60),top,60,w.h);
    X.fillStyle='rgba(2,0,6,.8)';for(let i=0;i<7;i++){const yy=top+20+i*40,r=14+Math.sin(i*2.7+G.time*5)*7;X.beginPath();X.arc(edge-dir*(18+Math.sin(i*1.9+G.time*3)*16),yy-gone*46,r*(1-gone*.5),0,TAU);X.fill()}
  }
  X.restore();
}
function drawSecret(w){
  if(!w.broken){drawDark(w,0);return}
  const age=G.time-(w.at??-99),gone=clamp((age-CLEAR_AT)/CLEAR_FOR,0,1);
  const i=IMG[w.door],h=162,dw=i&&i.width?h*i.width/i.height:90;
  if(gone>0){X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(w.dx,w.y-80,6,w.dx,w.y-80,84);g.addColorStop(0,w.done?'rgba(255,255,255,.1)':`rgba(150,110,255,${(.34+.14*Math.sin(G.time*3))*gone})`);g.addColorStop(1,'rgba(150,110,255,0)');X.fillStyle=g;X.fillRect(w.dx-84,w.y-164,168,168);X.restore()}
  spr(w.door,w.dx,w.y-h/2+3,dw,0,1,1,w.done?.5:1);
  drawDark(w,gone);

  const open=clamp((age-.05)*8,0,1)*clamp((.75-age)*6,0,1);
  if(open>0){X.fillStyle=`rgba(232,226,255,${.9*open})`;for(const o of[-13,13]){X.beginPath();X.ellipse(w.dx+o,w.y-118,5.5,3*open,0,0,TAU);X.fill()}}
  if(w.done)doorLabel(w.dx,w.y-176,'remembered','#cfd4ff');
  else if(gone>=1&&Math.abs(P.x-w.dx)<140&&Math.abs(P.y-w.y)<120)doorLabel(w.dx,w.y-182,'^ to enter','#fff',1);
}
function drawWalls(){
  if(!G.area.walls||G.endless||G.training)return;
  for(const w of G.area.walls){if(!w.block)drawSecret(w);else if(!w.broken)drawWall(w)}
}

function drawMazeBack(){
  const A=G.area,T=A.maze,top=MZ_Y[2]-MZ_GAP,x0=Math.max(0,G.cam-80),x1=Math.min(A.w,G.cam+W+80);
  const SS=solidStyle();if(SS.back&&!GFX.fast)texRect(SS.back,x0,top,x1-x0,402-top,.9,SS.ba);
  for(let k=0;k<3&&!A.motel;k++)for(let n=Math.max(0,Math.floor((x0-500)/460));n*460+300<x1+100;n++){
    const x=300+n*460+k*150;if(x<A.w-40){const gk=T.glass[(n+k)%2],gw=sprBase(gk,x,MZ_Y[k]-122,128,k?.55:.3)||70;blGlass('mz'+k+'-'+n,x-gw*.34,MZ_Y[k]-122-108,gw*.68,96,.85)}
  }
  const key=A.keyAt;if(key&&!key.have)drawKey(key.x,key.y-46);

  X.fillStyle='rgba(255,255,255,.5)';for(let k=0;k<2;k++)for(const h of T.holes[k])if(h>x0&&h<x1)for(let i=0;i<2;i++){const y=MZ_Y[k]-212-i*18-(G.time*18)%18;X.beginPath();X.moveTo(h-12,y+9);X.lineTo(h,y);X.lineTo(h+12,y+9);X.lineTo(h+12,y+14);X.lineTo(h,y+5);X.lineTo(h-12,y+14);X.fill()}
}

function drawExit(){
  const A=G.area,d=exitAt();if(!d||G.won||G.endless||G.training)return;
  if(A.motel){mtDrawExit();return}
  const room=A.pz&&A.pz.type==='room',locked=(room&&!A.pz.have)||(A.keyAt&&!A.keyAt.have),open=G.cleared&&!locked;
  const set=DOORSET[G.level];
  if(open){X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(d.x,d.y-87,10,d.x,d.y-87,130);g.addColorStop(0,'#fff9');g.addColorStop(1,'#fff0');X.fillStyle=g;X.fillRect(d.x-130,d.y-217,260,260);X.restore()}
  sprBase(set.side,d.x,d.y+3,172,open?1:.8);
  if(locked)sprBase(set.key,d.x,d.y-62,40,.55);
  if(Math.abs(P.x-d.x)<170&&Math.abs(P.y-d.y)<140)doorLabel(d.x,d.y-190,!G.cleared?'beat '+Math.max(0,A.need-G.kc)+' more':locked?'locked':'^ to enter',open?'#fff':'#ffb3e6',open);
  else if(A.maze)doorLabel(d.x,d.y-190,'EXIT',open?'#8dffb0':'#cfd4ff');
}

function drawForgottenBack(){
  const A=G.area,M=A.attic,F=A.forgot;
  drawEchoDeco();

  spr('halldoor',M.start,402-74,96,0,1,1,.8);
  if(F.left&&Math.abs(P.x-M.start)<130&&Math.abs(P.y-402)<60)doorLabel(M.start,402-172,'^ to leave for now','#fff');
  for(const s of M.shards)if(!fgRun().shards.has(F.id+':'+s.i)){
    const y=s.y-44+Math.sin(G.time*3+s.i)*5;
    X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(s.x,y,2,s.x,y,34);g.addColorStop(0,'rgba(200,170,255,.7)');g.addColorStop(1,'rgba(160,120,255,0)');X.fillStyle=g;X.fillRect(s.x-34,y-34,68,68);X.restore();
    spr('gem',s.x,y,30,Math.sin(G.time*2+s.i)*.2);
  }

  const gx=M.goal.x,gy=M.goal.y-52+Math.sin(G.time*2.4)*6,sealed=A.kc<A.need;
  X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(gx,gy,4,gx,gy,92);g.addColorStop(0,'rgba(255,240,190,.8)');g.addColorStop(1,'rgba(255,190,220,0)');X.fillStyle=g;X.fillRect(gx-92,gy-92,184,184);X.restore();
  spr('jar',gx,gy,40,Math.sin(G.time*1.7)*.08);
  if(sealed){X.strokeStyle='#ff6ab8';X.lineWidth=3;X.globalAlpha=.65+.3*Math.sin(G.time*6);X.beginPath();X.ellipse(gx,gy,34,38,0,0,TAU);X.moveTo(gx-24,gy-26);X.lineTo(gx+24,gy+26);X.moveTo(gx+24,gy-26);X.lineTo(gx-24,gy+26);X.stroke();X.globalAlpha=1}
  X.fillStyle='#fff';for(let i=0;i<7;i++){const a=G.time*.9+i*.9,r=34+Math.sin(G.time*2+i)*12;X.fillRect(gx+Math.cos(a)*r,gy+Math.sin(a*1.3)*r*.8,3,3)}
}

const FGT={r:0,g:0,b:0,a:0,t:0};
function towerWash(){
  const A=G.area,T=A.maze;let want=null;
  if(T&&!G.endless&&!G.training)want=T.tints[A.deck||0];
  const k=clamp(G.time-FGT.t,0,.1)*2.5;FGT.t=G.time;
  if(want){const n=parseInt(want.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;if(FGT.a<.01){FGT.r=r;FGT.g=g;FGT.b=b}FGT.r=lerp(FGT.r,r,k);FGT.g=lerp(FGT.g,g,k);FGT.b=lerp(FGT.b,b,k)}
  FGT.a=lerp(FGT.a,want?.24:0,k);
  if(!T||FGT.a<.01)return;
  X.fillStyle=`rgba(${FGT.r|0},${FGT.g|0},${FGT.b|0},${FGT.a})`;X.fillRect(0,0,W,H);
}
function forgottenHUD(){
  const A=G.area;if(G.endless||G.training||G.won)return;
  if(A.card){const age=G.time-A.card.at;if(age<2.6){X.save();X.globalAlpha=clamp(Math.min(age*4,(2.6-age)*2),0,1);X.fillStyle='#0b0612aa';X.fillRect(0,138,W,50);txt('— '+A.card.name+' —',W/2,172,Math.min(34,W/19),'#fff','center');X.restore()}}
  const y=G.enemies.some(e=>e.d.boss)?116:134;
  if(A.forgot){const M=A.attic,n=M.shards.filter(s=>fgRun().shards.has(A.forgot.id+':'+s.i)).length;
    txt(A.kc>=A.need?'jar open · beaten '+A.kc+'/'+A.total:'beat '+A.kc+'/'+A.need+' to open the jar',W-12,y,19,A.kc>=A.need?'#8dffb0':'#ffb3e6','right');
    txt('shards '+n+'/'+M.shards.length,W-12,y+20,19,'#d9c8ff','right');return}
  if(A.attic)return;
  if(A.total)txt(A.full?'FULL CLEAR ★':G.cleared?'exit open · beaten '+G.kc+'/'+A.total:'beat '+G.kc+'/'+A.need+' to open the exit',W-12,y,19,A.full?'#ffe56b':G.cleared?'#8dffb0':'#ffb3e6','right');
  if(A.walls&&A.walls.some(w=>!w.block)){const sec=A.walls.filter(w=>!w.block),n=sec.filter(w=>fgRun().done.has(w.id)).length;txt('forgottens '+n+'/'+sec.length,W-12,y+20,19,n===sec.length?'#ffe56b':'#d9c8ff','right')}
}

const fgSplitTag=(l,i)=>MAZE_LV[l+'-'+i]?'-maze':'';
MISSIONS.forEach((m,l)=>{
  m.forg=fgLevelIds(l).length;

  LEVELS[l].areas.forEach((A,i)=>{if(!MAZE_LV[l+'-'+i])return;m.par.time+=130;m.par.slow+=170;m.extra=(m.extra||0)+130});
});
BONUSES.push({id:'forgot1',name:'It Comes Back',how:'find a Forgotten',pts:4,need:m=>m.forg>0},
             {id:'forgotAll',name:'Total Recall',how:'every Forgotten here',pts:8,need:m=>m.forg>0},
             {id:'sweep',name:'No Loose Ends',how:'fully clear 3 areas',pts:6});

function fgBadge(l){
  const ids=fgLevelIds(l);if(!ids.length)return '';
  const n=fgCount(ids),notes=NOTES.filter(p=>p.level===l),full=n===ids.length&&notes.every(p=>NOTE_SAVE.has(p.id));
  return full?' · 100% ★':' · forgottens '+n+'/'+ids.length;
}

const TXP={};

function texPat(name,sx,sy=sx,ox=0,oy=0){
  const key=name+'|'+sx+'|'+sy;let p=TXP[key];
  if(!p){const i=IMG['tx_'+name];if(!i||!i.width)return null;
    const w=Math.max(4,Math.round(i.width*sx)),h=Math.max(4,Math.round(i.height*sy)),c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');
    for(let a=0;a<2;a++)for(let b=0;b<2;b++){x.save();x.translate(a?w*2:0,b?h*2:0);x.scale(a?-1:1,b?-1:1);x.drawImage(i,0,0,w,h);x.restore()}
    p=TXP[key]={pat:X.createPattern(c,'repeat'),w:w*2,h:h*2}}
  p.pat.setTransform(new DOMMatrix([1,0,0,1,Math.round(ox)%p.w,Math.round(oy)%p.h]));return p.pat;
}
function texRect(name,x,y,w,h,s,al=1,ox=0,oy=0){const p=texPat(name,s,s,ox,oy);if(!p)return false;const a=X.globalAlpha;X.globalAlpha=a*al;X.fillStyle=p;X.fillRect(x,y,w,h);X.globalAlpha=a;return true}

const GROUNDS={
  'THE FIELD THAT REMEMBERS YOU':{t:'grass'},'THE ROAD TO NOWHERE':{t:'concretedark'},
  'HALLWAY B (THERE IS NO A)':{t:'marble',d:'marbleblack'},'THE AQUARIUM ABOVE BEDTIME':{t:'marble',d:'tiledark'},
  'THE SMILE DOES NOT MIND':{t:'seanight'},'CHANNEL ZERO':{t:'marbleblack',d:'voidpurple'},'PRACTICE ROOM':{t:'marble',d:'chkholo'},
  "GRANDMA'S GREENHOUSE (SHE NEVER HAD ONE)":{t:'marble',d:'moss'},
  'NOSTALGIA POOL':{t:'waterpool'},'THE LAZY RIVER (IT GOES BACKWARDS)':{t:'water'},'THE PORCELAIN PICNIC':{t:'tilewhite'},
  'THE DIVING BOARD AT GOLDEN HOUR':{t:'daisies'},'THE DEEP END':{t:'seanight'},
  'maze_of_wonders.wad':{t:'clover'},'THE HALL OF COLUMNS':{t:'marble',d:'tilelilac'},'THE FIREFLY ROOM':{t:'moss'},
  'trail.dll':{t:'trDirt'},'THE BIRCH WALK':{t:'trMeadow'},'MOSSBACK CROSSING':{t:'trCobble'},'THE SPORE HOLLOW':{t:'trSoil'},
  "THE RANGER'S POST":{t:'trGravel'},'THE RUINED ARCHES':{t:'trCobble'},'THE LAMPLIT WOODS':{t:'trMoss'},'THE CAMPSITE':{t:'trLitter'},
  'THE MUSHROOM FIELD':{t:'forgetme'},'THE ASSEMBLY POINT':{t:'grass'},'THE HEART OF THE MAZE':{t:'roses'}
};
function groundStyle(A){
  if(GROUNDS[A.name])return GROUNDS[A.name];
  if(A.forgot)return {t:'marbleblack',d:'voidpurple'};
  if(A.attic)return {t:'marble',d:'marbleblack'};
  if(A.road)return {t:A.cracks?'crackle':'concretedark'};
  if(A.checker)return {t:'marble',d:'concretedark'};
  if(A.grid)return {t:'marbleblack',d:'voidpurple'};
  if(A.lawn)return {t:'clover'};
  if(A.tiles)return {t:'tileblue'};
  if(A.stars)return {t:'seanight'};
  return {t:'concrete'};
}

function texGround(A,cam){
  const S=groundStyle(A),top=FLOOR-12,h=H-top+14,p=texPat(S.t,.5,.3,-cam,top);if(!p)return null;
  X.save();X.globalAlpha=S.d?.9:.86;X.fillStyle=p;X.fillRect(-40,top,W+80,h);X.globalAlpha=1;
  if(S.d){
    const q=texPat(S.d,.5,.32,-cam,top);
    if(q){X.fillStyle=q;X.beginPath();const vx=W/2,rows=[0,.1,.23,.4,.62,1],cw=70;
      for(let r=0;r<5;r++){const y0=top+(H-top)*rows[r],y1=top+(H-top)*rows[r+1],s0=1+rows[r]*.9,s1=1+rows[r+1]*.9,off=cam%(cw*2);
        for(let i=-14;i<16;i++){if((i+r)&1)continue;const a=i*cw-off+cw,b=a+cw;X.moveTo(vx+(a-vx*.2)*s0*.9,y0);X.lineTo(vx+(b-vx*.2)*s0*.9,y0);X.lineTo(vx+(b-vx*.2)*s1*.9,y1);X.lineTo(vx+(a-vx*.2)*s1*.9,y1);X.closePath()}}
      X.fill()}
  }

  X.drawImage(layer('gshade',c=>{const g=c.createLinearGradient(0,0,0,100);g.addColorStop(0,'rgba(12,4,22,.04)');g.addColorStop(1,'rgba(12,4,22,.52)');c.fillStyle=g;c.fillRect(0,0,1,100)},1,100),-40,top,W+80,h);
  X.restore();return S;
}

const SOLIDS={
  '4-1':{slab:'mtMarbleDk',lip:'mtGoldBrush',pillar:'mtCurtain',back:'mtDamaskBrown',ba:.34},
  '0-3':{slab:'mossstone',lip:'clover',pillar:'concretedark',back:'moss',ba:.2},
  '1-2':{slab:'chkholo',lip:'petals',pillar:'tilelilac',back:'blush',ba:.16},
  forgot:{slab:'marbleblack',lip:'tilelilac',pillar:'tiledark',back:'galaxy',ba:.34},
  attic:{slab:'chkbw',lip:null,pillar:'marble'},
  hall:{slab:'marbleblack',lip:'stars',pillar:'marble',back:'galaxy',ba:.2}
};
const solidStyle=()=>{const A=G.area;return A.piece==='hall'?SOLIDS.hall:A.forgot?ECHO_SOLIDS[G.level]||SOLIDS.forgot:A.attic?SOLIDS.attic:A.maze?SOLIDS[G.level+'-'+G.areaI]||SOLIDS.attic:SOLIDS.attic};
function drawSolids(){
  const A=G.area;if(!A.solids)return;const S=solidStyle(),lo=G.cam-W,hi=G.cam+W*2;
  for(const s of A.solids){
    if(s.block||s.x+s.w<lo||s.x>hi)continue;
    const flat=s.w>=s.h,name=flat?S.slab:S.pillar;
    if(!texRect(name,s.x,s.y,s.w,s.h,name.startsWith('chk')?.25:.55,1,0,flat?s.y:0)){X.fillStyle='#cfc4da';X.fillRect(s.x,s.y,s.w,s.h)}
    if(flat){
      if(S.lip)texRect(S.lip,s.x,s.y,s.w,6,.3,1,0,s.y);
      X.fillStyle='rgba(14,4,26,.42)';X.fillRect(s.x,s.y+s.h-5,s.w,5);
    }else{X.fillStyle='rgba(14,4,26,.3)';X.fillRect(s.x+s.w*.62,s.y,s.w*.38,s.h)}
    X.fillStyle='#ffffffcc';X.fillRect(s.x,s.y,s.w,2);X.strokeStyle='#1c1028';X.lineWidth=2.5;X.strokeRect(s.x,s.y,s.w,s.h);
  }
  if(!G.endless&&!G.training)for(const w of A.walls||[])if(!w.block&&!w.broken)drawSecretCracks(w);
}

const BL={area:null,x:0,y:96,vx:0,vy:0,side:1,last:0,w:46,str:[]};
const blBounds=()=>W<640?[112,W-96]:[190,W-150];
const blWide=()=>Math.max(0,(W-G.area.w)/2);
const blPlayer=()=>({x:P.x-G.cam+blWide(),top:P.y+(G.camY||0)-96});
function blStrReset(){BL.str=Array.from({length:7},(_,i)=>({x:BL.x,y:BL.y+30+i*8,px:BL.x,py:BL.y+30+i*8}))}
function blReset(){
  const [lo,hi]=blBounds(),p=blPlayer();BL.area=G.area;BL.side=1;
  BL.x=clamp(p.x+300,lo,hi);BL.y=110;BL.vx=BL.vy=0;BL.last=G.time;blStrReset();
}
function blStep(dt){
  const [lo,hi]=blBounds(),p=blPlayer(),dx=BL.x-p.x,near=clamp(1-(Math.abs(dx)-70)/170,0,1);

  if(near>.35&&(BL.side>0?BL.x>hi-40:BL.x<lo+40))BL.side*=-1;

  if(BL.side>0&&p.x+170>hi&&p.x-250>lo)BL.side=-1;
  if(BL.side<0&&p.x-170<lo&&p.x+250<hi)BL.side=1;
  const tx=clamp(p.x+BL.side*(W<640?190:290),lo,hi)+Math.sin(G.time*.53)*26;
  const ty=lerp(104+Math.sin(G.time*1.27)*13,50,near);
  BL.vx+=((tx-BL.x)*2.6+BL.side*near*620)*dt;BL.vy+=(ty-BL.y)*9*dt;
  BL.vx*=Math.pow(.09,dt);BL.vy*=Math.pow(.04,dt);
  BL.x=clamp(BL.x+BL.vx*dt,lo-10,hi+10);BL.y=clamp(BL.y+BL.vy*dt,44,150);

  const S=BL.str;S[0].x=BL.x;S[0].y=BL.y+30;
  for(let i=1;i<S.length;i++){const q=S[i],vx=(q.x-q.px)*.9,vy=(q.y-q.py)*.9;q.px=q.x;q.py=q.y;q.x+=vx+Math.sin(G.time*2-i*.6)*5*dt;q.y+=vy+300*dt*dt}
  for(let n=0;n<5;n++)for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],ex=b.x-a.x,ey=b.y-a.y,l=Math.hypot(ex,ey)||1,e=(l-8)/l;
    if(i===1){b.x-=ex*e;b.y-=ey*e}else{a.x+=ex*e*.5;a.y+=ey*e*.5;b.x-=ex*e*.5;b.y-=ey*e*.5}}
}

const blIndoors=A=>!!(A.motel||A.indoor||A.maze||A.attic||A.forgot||A.inside||A.wonder==='columns'||A.wonder==='firefly');
const WN={id:null,at:0,seen:[],area:null};

function blGlass(id,x,y,w,h,al=1){
  const A=G.area;if(!A||!blIndoors(A)||G.mode==='title')return;
  if(WN.area!==A){WN.area=A;WN.id=null;WN.seen=[]}
  const m=X.getTransform(),px=m.a*(x+w/2)+m.c*(y+h/2)+m.e,py=m.b*(x+w/2)+m.d*(y+h/2)+m.f;
  WN.seen.push({id,fx:px/X.canvas.width,fy:py/X.canvas.height});
  if(id!==WN.id)return;
  const t=G.time,bw=Math.min(44,w*.5,h*.3),bx=x+w/2+Math.sin(t*.47)*(w-bw)*.36,by=y+h*.36+Math.sin(t*1.21)*h*.06,fade=clamp((t-WN.at)*1.6,0,1);
  X.save();X.beginPath();const r=Math.min(w/2,h*.3);X.moveTo(x,y+h);X.lineTo(x,y+r);X.quadraticCurveTo(x,y,x+w/2,y);X.quadraticCurveTo(x+w,y,x+w,y+r);X.lineTo(x+w,y+h);X.closePath();X.clip();
  X.globalAlpha*=fade*al;
  X.strokeStyle='#e8d6dc99';X.lineWidth=1.2;X.beginPath();X.moveTo(bx,by+bw*.62);X.quadraticCurveTo(bx+Math.sin(t*1.7)*9,by+bw*1.3,bx-Math.sin(t*1.1)*5,by+bw*2.1);X.stroke();
  spr('balloon',bx,by,bw,Math.sin(t*1.7)*.07);

  X.fillStyle='#ffffff14';X.beginPath();X.moveTo(x+w*.1,y+h);X.lineTo(x+w*.48,y);X.lineTo(x+w*.66,y);X.lineTo(x+w*.28,y+h);X.fill();
  X.restore();
}

function blPickWindow(){
  const ok=c=>c.fx>.05&&c.fx<.95&&c.fy>0&&c.fy<.85,cur=WN.seen.find(c=>c.id===WN.id);
  if(!cur||!ok(cur)){
    const want=clamp((P.x-G.cam+blWide())/W+P.face*.24,.12,.88),best=WN.seen.filter(ok).sort((a,b)=>Math.abs(a.fx-want)+a.fy*.5-Math.abs(b.fx-want)-b.fy*.5)[0];
    const next=best?best.id:null;if(next!==WN.id){WN.id=next;WN.at=G.time}
  }
  WN.seen=[];
}

function drawRedBalloon(ox,oy){
  if(G.mode==='title'||!G.area)return;
  if(blIndoors(G.area)){if(WN.area===G.area)blPickWindow();return}
  if(BL.area!==G.area)blReset();
  const dt=clamp(G.time-BL.last,0,.05);BL.last=G.time;if(dt)blStep(dt);
  X.save();X.translate(ox,oy);
  const S=BL.str;X.strokeStyle='#4a2630cc';X.lineWidth=1.4;X.beginPath();X.moveTo(S[0].x,S[0].y);
  for(let i=1;i<S.length-1;i++)X.quadraticCurveTo(S[i].x,S[i].y,(S[i].x+S[i+1].x)/2,(S[i].y+S[i+1].y)/2);
  X.stroke();
  spr('balloon',BL.x,BL.y,BL.w,clamp(BL.vx*.0011,-.3,.3)+Math.sin(G.time*1.7)*.05);
  X.restore();
}

const SC={x:-9999,y:-9999,mouse:false,down:false,held:0,amp:new WeakMap(),tick:0};
function scareSetup(){
  const at=e=>{SC.x=e.clientX;SC.y=e.clientY;SC.mouse=e.pointerType==='mouse'};
  addEventListener('pointermove',at,{passive:true,capture:true});
  addEventListener('pointerdown',e=>{at(e);SC.down=true},{passive:true,capture:true});
  for(const k of ['pointerup','pointercancel'])addEventListener(k,()=>{SC.down=false;SC.held=performance.now()},{capture:true});
  document.documentElement.addEventListener('mouseleave',()=>{if(SC.mouse)SC.x=SC.y=-9999});
  for(const b of document.querySelectorAll('[data-playb]'))b.insertAdjacentHTML('afterbegin',balloonIcon('mini'));
  const loop=()=>{scareStep();setTimeout(loop,33)};loop();
}
const balloonIcon=cls=>`<span class="playb ${cls||''}" aria-hidden="true"><span class="shiver"><img alt="" draggable="false" src="${typeof SRC.balloon==='string'?SRC.balloon:''}"><svg viewBox="0 0 12 30"><path d="M6 0C1 8 11 15 5 22c-2 3 0 6 1 8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></span></span>`;

function fearAt(d){
  const near=clamp(1-(d-24)/250,0,1);if(SC.mouse||SC.down)return near;
  return near*clamp(1-(performance.now()-SC.held)/1600,0,1);
}
function scareStep(){
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches?.25:1;
  for(const el of document.querySelectorAll('.playb')){
    if(!el.offsetParent)continue;
    const r=el.getBoundingClientRect(),f=fearAt(Math.hypot(SC.x-r.left-r.width/2,SC.y-r.top-r.height/2));
    const was=SC.amp.get(el)||0,a=was+(f-was)*(f>was?.45:.14);SC.amp.set(el,a);
    const s=el.firstElementChild,k=a*a*calm,px=r.width/40;
    s.style.transform=a<.02?'':`translate(${(R(-1,1)*k*4.5*px).toFixed(1)}px,${(R(-1,1)*k*2.6*px).toFixed(1)}px) rotate(${(R(-1,1)*k*13).toFixed(1)}deg)`;
    el.dataset.fear=a.toFixed(2);
  }
}

const NOTES=[
 {id:'n1',title:'Note 1',level:0,area:2,plat:760,x:778,y:232,where:'fall_asleep.exe',text:[
  'Dear Alice,',
  'Mom yelled again, she told me that I had to start trying harder in school otherwise I\'d amount to nothing.',
  'I don\'t know why she feels like I\'m not trying when every second of the day all I do is work and study.',
  'I hate it when she thinks that I\'m a good for nothing because she only decides to come and see me for the first time in a full day when I finally sit down to rest.',
  'I wish you were here, I miss when we\'d go to the park together and play underneath the sand pit in our own hidden, dug-out den. I\'ll visit it some time. I just don\'t want to see your photo again.',
  'It\'s not that I don\'t want to see your face.',
  'It\'s just that it\'s hard to grasp the fact you\'re gone.'
 ]},
 {id:'n2',title:'Note 2',level:1,area:1,plat:780,x:798,y:226,where:'nostalgia_pool.exe',text:[
  'Dear Alice,',
  'I enjoyed today!',
  'I know it\'s been a while since I\'ve been to the waterpark but it really reminded me of the time we spent there when you were still around.',
  'It\'s really fun there still, they installed a remote control bucket that pours water on you, you\'d love it.',
  'I\'m sad you can\'t see it. I think you would\'ve really loved it.',
  'It would\'ve been nice to see you do the fish dance underwater again. It was really funny before.',
  'I\'m sorry that I didn\'t make enough money. If only your mom would\'ve actually cared...',
  'I\'m sorry.',
  'I\'m sorry.',
  'I\'m sorry.'
 ]},
 {id:'n5',title:'Note 5',level:4,area:5,plat:3300,x:3318,y:230,where:'maj3sty_motel.dmp',text:[
  "Dear Alice,",
  "I'm so sorry, I wish I hid with you a little longer.",
  "Your mom wasn't even mad, she was laughing and trying to find us, if we'd just played the silly game a little longer, that stupid sports car would've driven right past you. I miss you so much.",
  "I want you back, please come back to me.",
  "I told you that I'd buy you the biggest, reddest balloon in the world, didn't I?",
  "Come back to me. I'll give it to you, I'll give you as many as you want.",
  "Please, Alice.",
  "I love you."
 ]}
];
const NOTE_SAVE=new Set((()=>{try{return JSON.parse(localStorage.getItem('lh-notes')||'[]')}catch(_){return[]}})());
function keepNote(id){NOTE_SAVE.add(id);try{localStorage.setItem('lh-notes',JSON.stringify([...NOTE_SAVE]))}catch(_){}}
const paperHTML=n=>n.text.map(p=>`<p>${p}</p>`).join('');

let noteHere=()=>G.training||G.endless||G.area.attic?null:NOTES.find(n=>n.level===G.level&&n.area===G.areaI&&!NOTE_SAVE.has(n.id));
const NR={at:0};
function noteUpdate(){
  const n=noteHere();if(!n||P.state==='dead'||G.won||G.mode!=='play')return;
  if(Math.abs(P.x-n.x)<38&&Math.abs((P.y-50)-(n.y-24))<62){
    keepNote(n.id);G.mode='note';NR.at=performance.now();IN.held={};IN.queue.length=0;sfx('openDir');
    $('notename').textContent=n.title+' — Notes.ntp';$('notepaper').innerHTML=paperHTML(n);$('note').querySelector('.paper').scrollTop=0;show('note');
  }
}
function closeNote(){
  if(G.mode!=='note'||performance.now()-NR.at<700)return;
  sfx('back');G.mode='play';IN.held={};IN.queue.length=0;IN.dirs.length=0;show('');
}
function drawNote(){
  const n=noteHere();if(!n)return;
  const y=n.y+Math.sin(G.time*1.6+n.plat)*2,pulse=.5+.5*Math.sin(G.time*3);
  X.save();X.translate(n.x,y);
  X.globalCompositeOperation='lighter';const g=X.createRadialGradient(0,-14,2,0,-14,42);g.addColorStop(0,`rgba(255,244,180,${.45+.25*pulse})`);g.addColorStop(1,'rgba(255,244,180,0)');X.fillStyle=g;X.fillRect(-44,-58,88,88);X.globalCompositeOperation='source-over';

  X.rotate(-.12);X.fillStyle='#fdf6df';X.beginPath();X.moveTo(-12,0);X.lineTo(-12,-30);X.lineTo(5,-30);X.lineTo(13,-22);X.lineTo(13,0);X.fill();
  X.strokeStyle='#4a3a22';X.lineWidth=1.5;X.stroke();X.fillStyle='#d8caa0';X.beginPath();X.moveTo(5,-30);X.lineTo(5,-22);X.lineTo(13,-22);X.fill();
  X.fillStyle='#7a6aa8';for(let i=0;i<4;i++)X.fillRect(-8,-19+i*5,i===3?10:17,1.6);
  X.restore();
  const s=3+pulse*4,sx=n.x+17,sy=y-36;X.fillStyle='#fff';X.fillRect(sx-s,sy-1,s*2,2);X.fillRect(sx-1,sy-s,2,s*2);
}
addEventListener('keydown',e=>{if(G.mode==='note'&&!e.repeat&&(e.key==='Enter'||e.key==='Escape')){e.preventDefault();closeNote()}});

const bestOf=id=>{try{const b=JSON.parse(localStorage.getItem('lh-'+id)||'null');return b?b.L?'L':gradeOf(b.total)[1]:null}catch(_){return null}};
const lvl=(n,name,icon,tint,blurb)=>({name,icon,tint,base:blurb,type:'Dream level',get blurb(){return blurb+fgBadge(n)},best:'m'+(n+1),run:()=>startGame(false,n)});

const LAST_LEVEL=5;
function lastLevel(){
  try{
    const v=localStorage.getItem('lh-level');
    if(v!==null&&+v>=0&&+v<=LAST_LEVEL)return Math.floor(+v);

    for(let i=LAST_LEVEL;i>=0;i--)if(localStorage.getItem('lh-m'+(i+1)))return Math.min(i+1,LAST_LEVEL);
  }catch(_){}
  return DT_PROG.n;
}

const DT_PROG={n:0};
function setLastLevel(n){DT_PROG.n=n;try{localStorage.setItem('lh-level',String(n))}catch(_){}}
const levelFile=n=>FOLDERS.levels.items[n];

const SECRET={name:'??????.wad',icon:'jar',tint:'#4a3a72',type:'Locked file',
  get blurb(){const n=fgCount(FG_IDS);return n<FG_IDS.length?'locked. forgottens remembered: '+n+'/'+FG_IDS.length:'all '+n+' remembered. something in here is nearly ready to open'},
  run:()=>{sfx('error');$('dstat').textContent=SECRET.blurb}};
function syncSecret(){const L=FOLDERS.levels.items,i=L.indexOf(SECRET),want=FG_SAVE.size>0;if(want&&i<0)L.push(SECRET);else if(!want&&i>=0)L.splice(i,1)}
const FOLDERS={
  root:{path:'C:\\LUCID_HEELS',items:[
    {name:'play.exe',play:1,type:'Application',get blurb(){const n=lastLevel();return n?'carry on: '+levelFile(n).base+', from its start':'start dreaming from the beginning'},run:()=>startGame(false,lastLevel())},
    {name:'choose_level',folder:'levels',type:'File folder',blurb:'pick a dream'},
    {name:'endless.exe',endless:1,icon:'tv',tint:'#c2303f',type:'Application',blurb:'endless waves that keep getting harder',run:()=>startEndless()},
    {name:'practice.exe',icon:'smile',tint:'#2f9e7a',type:'Application',blurb:'the practice room. he does not mind',run:()=>startGame(true)},
    {name:'combo_trial.exe',icon:'moon',tint:'#c2418f',type:'Application',blurb:'Lucid Nightmare: the 28-step monster',run:()=>{startGame(true);startTrial();G.banner=0;G.enemies[0].spawnT=.3}},
    {name:'wake_up.exe',icon:'hourglass',tint:'#c27a1f',type:'Application',blurb:'preview the wake-up ending',run:()=>{auInit();const keep=lastLevel();startGame(false);setLastLevel(keep);G.banner=0;P.x=360;G.cam=0;startEnding(true)}},
    {name:'moves.txt',moves:1,text:1,type:'Text document',blurb:'every move and combo'},
    {name:'readme.txt',text:1,type:'Text document',blurb:'controls'},
    {name:'Notes.ntp',notes:1,type:'Notepad file',blurb:'pages you have found'},
    {name:'ults.cfg',opts:1,tab:'ult',icon:'cone',tint:'#d8641f',type:'Settings file',blurb:'choose which ult you carry'},
    {name:'options.cfg',opts:1,type:'Settings file',blurb:'graphics, volume, sfx, colour aid, desktop, controls'},
    {name:'cmd.exe',cmd:1,type:'Application',blurb:'command prompt'},
    {name:'recycle_bin',folder:'bin',bin:1,type:'System folder',blurb:'where old dreams go'}
  ]},
  bin:{path:'C:\\recycle_bin',title:'recycle_bin',empty:'empty.<br>you can\'t throw a dream away.',items:[]},
  levels:{path:'C:\\LUCID_HEELS\\choose_level',title:'choose_level',items:[
    lvl(0,'fall_asleep.exe','cloudA','#4a78b8','01 · the field that remembers you'),
    lvl(1,'nostalgia_pool.exe','flamingo','#1f9fb8','02 · a very large, very sunny waterpark'),
    lvl(2,'c_i_t_y.exe','dBox','#b8434a','03 · the city is not responding'),
    lvl(3,'maze_of_wonders.wad','sFire','#3f9a6a','04 · the white walls are very patient'),
    lvl(4,'maj3sty_motel.dmp','mtKeyTag','#7c141f','05 · there is always vacancy'),
    lvl(5,'trail.dll','trPine','#2f6a46','06 · a short walk to the campsite')
  ]}
};

const DT={win:null,sel:0,desk:0,last:{k:'',t:-9999},busy:false};
const FOLDER_SVG='<svg viewBox="0 0 64 52" aria-hidden="true"><path d="M3 9h21l6 7h31v33H3z" fill="#c8912f" stroke="#3a2a10" stroke-width="2"/><path d="M3 21h58v28H3z" fill="#ffd66b" stroke="#3a2a10" stroke-width="2"/><path d="M6 24h52" stroke="#fff3c4" stroke-width="3"/></svg>';
const BIN_SVG='<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M17 15h30l-3 39H20z" fill="#dfeaf0" stroke="#27323f" stroke-width="2"/><path d="M13 9h38v6H13z" fill="#aebdc9" stroke="#27323f" stroke-width="2"/><path d="M26 4h12v5H26z" fill="#aebdc9" stroke="#27323f" stroke-width="2"/><path d="M26 22l1 25M32 22v25M38 22l-1 25" stroke="#6d8296" stroke-width="3"/></svg>';
const NOTE_SVG='<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M13 6h38v47H13z" fill="#fff6c9" stroke="#3a2d10" stroke-width="2"/><path d="M13 6h38v9H13z" fill="#5d8fd8" stroke="#3a2d10" stroke-width="2"/><path d="M20 3v8M28 3v8M36 3v8M44 3v8" stroke="#2d2547" stroke-width="3"/><path d="M19 24h26M19 31h26M19 38h26M19 45h15" stroke="#9a86b8" stroke-width="2"/></svg>';
const TEXT_SVG='<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M13 3h28l11 11v39H13z" fill="#fdfbff" stroke="#2d2547" stroke-width="2"/><path d="M41 3v11h11" fill="#cfc9dc" stroke="#2d2547" stroke-width="2"/><path d="M20 22h25M20 29h25M20 36h25M20 43h16" stroke="#6a62a0" stroke-width="3"/></svg>';
const CFG_SVG='<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M13 3h28l11 11v39H13z" fill="#fdfbff" stroke="#2d2547" stroke-width="2"/><path d="M41 3v11h11" fill="#cfc9dc" stroke="#2d2547" stroke-width="2"/><path d="M19 24h26M19 34h26M19 44h26" stroke="#6a62a0" stroke-width="3"/><circle cx="27" cy="24" r="4.5" fill="#ff7ad9" stroke="#2d2547" stroke-width="2"/><circle cx="39" cy="34" r="4.5" fill="#5de2ee" stroke="#2d2547" stroke-width="2"/><circle cx="31" cy="44" r="4.5" fill="#ffe56b" stroke="#2d2547" stroke-width="2"/></svg>';
const CMD_SVG='<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M5 7h54v43H5z" fill="#c9c5cf" stroke="#1d1530" stroke-width="2"/><path d="M8 16h48v31H8z" fill="#08060e"/><path d="M8 10h48v4H8z" fill="#14128a"/><path d="M13 23l7 5-7 5" fill="none" stroke="#e8e6f0" stroke-width="3"/><path d="M24 35h14" stroke="#e8e6f0" stroke-width="3"/></svg>';
function iconHTML(f){
  if(f.play)return balloonIcon('big');
  if(f.opts&&!f.tab)return CFG_SVG;if(f.cmd)return CMD_SVG;
  if(f.notes)return NOTE_SVG;if(f.bin)return BIN_SVG;if(f.folder)return FOLDER_SVG;if(f.text)return TEXT_SVG;
  const src=typeof SRC[f.icon]==='string'?SRC[f.icon]:'';
  return `<span class="exe" style="--t:${f.tint}"><i></i><img alt="" draggable="false" src="${src}"></span>`;
}
const fileHTML=(f,i,sel)=>{const b=f.endless?(enBest()?'w'+enBest().wave:null):f.best&&bestOf(f.best);
  return `<button class="file${sel?' sel':''}" data-i="${i}" aria-label="${f.name}, ${f.blurb}">${iconHTML(f)}<span class="fname">${f.name.replace(/\.(?=[a-z])/g,'<wbr>.').replace(/_/g,'_<wbr>')}</span>${b?`<span class="fbest">${b}</span>`:''}</button>`};
const touchy=()=>document.body.classList.contains('touchdev');
const boxOf=()=>DT.win?$('files'):$('icons');
const dirOf=()=>FOLDERS[DT.win||'root'];
function drawDesktop(){
  DT.win=null;DT.sel=DT.desk;DT.last.k='';
  $('icons').innerHTML=FOLDERS.root.items.map((f,i)=>fileHTML(f,i,i===DT.desk)).join('');
  $('dwin').hidden=true;$('dtask').hidden=true;startMenu(false);winReset($('dwin'));if(typeof iconLayout==='function')iconLayout();
  $('dtip').textContent=(touchy()?'double-tap':'double-click')+' to open';
}
function openWindow(name,title){
  DT.win=name;DT.sel=0;DT.last.k='';winFront($('dwin'));
  $('notesview').hidden=true;$('movesview').hidden=true;$('dwin').classList.toggle('wide',name==='moves');document.querySelector('#dwin .pane').scrollTop=0;$('dwin').hidden=false;$('wtitle').textContent=title+' — File Explorer';$('dtask').hidden=false;$('dtask').textContent=title;
  for(const b of $('icons').children)b.classList.remove('sel');
}
function goDir(d){
  if(d==='root'){drawDesktop();return}
  if(d==='levels')syncSecret();
  const F=FOLDERS[d];openWindow(d,F.title);
  $('readme').hidden=true;$('files').hidden=false;$('dpath').textContent=F.path;$('dback').disabled=false;
  $('files').innerHTML=F.items.length?F.items.map((f,i)=>fileHTML(f,i,i===0)).join(''):`<p class="empty">${F.empty}</p>`;
  status();
}
function showReadme(){
  openWindow('readme','readme.txt');$('files').innerHTML='';$('files').hidden=true;$('readme').hidden=false;
  $('dpath').textContent=FOLDERS.root.path+'\\readme.txt';$('dback').disabled=false;$('dstat').textContent='controls';$('dhow').textContent='✕ to close';
}
function drawDeskMoves(){
  renderMoves($('movesview'),1);
  const c=G.nextPin&&COMBOS.find(c=>c.id===G.nextPin);
  if(c)for(const b of $('movesview').querySelectorAll(`.combo[data-id="${c.id}"]`)){b.classList.add('pinned');b.querySelector('.cn').insertAdjacentHTML('beforeend','<em>pinned</em>')}
  $('dstat').textContent=c?c.name+' will be pinned in your next dream':'tap a combo to pin it for your next dream';
}
function showMoves(){
  openWindow('moves','moves.txt');$('files').innerHTML='';$('files').hidden=true;$('readme').hidden=true;$('movesview').hidden=false;
  $('dpath').textContent=FOLDERS.root.path+'\\moves.txt';$('dback').disabled=false;$('dhow').textContent='✕ to close';
  GD.c=null;drawDeskMoves();
}
function showNotes(pick){
  openWindow('notes','Notes.ntp');$('files').innerHTML='';$('files').hidden=true;$('readme').hidden=true;$('notesview').hidden=false;
  $('dpath').textContent=FOLDERS.root.path+'\\Notes.ntp';$('dback').disabled=false;
  const got=NOTES.filter(n=>NOTE_SAVE.has(n.id)),cur=pick||got[0]||NOTES[0],open=NOTE_SAVE.has(cur.id);
  $('notetabs').innerHTML=NOTES.map(n=>`<button data-n="${n.id}" aria-pressed="${n===cur}">${n.title}${NOTE_SAVE.has(n.id)?'':' (missing)'}</button>`).join('');
  $('notepage').classList.toggle('missing',!open);
  $('notepage').innerHTML=open?paperHTML(cur):`<p>this page is missing.</p><p>it's somewhere in ${cur.where}</p>`;
  $('notepage').scrollTop=0;$('dstat').textContent=`${got.length} of ${NOTES.length} found`;$('dhow').textContent='✕ to close';
}
function status(){
  if(DT.win==='readme'||DT.win==='notes'||DT.win==='moves')return;
  const F=dirOf(),f=F.items[DT.sel];
  if(!DT.win){$('dtip').textContent=f?f.blurb:'';return}
  $('dstat').textContent=f?f.blurb:`${F.items.length} items`;$('dhow').textContent=f?(touchy()?'double-tap':'double-click')+' to open':'';
}
function select(i){
  DT.sel=i;if(!DT.win)DT.desk=i;
  for(const b of boxOf().children)if(b.dataset.i!==undefined)b.classList.toggle('sel',+b.dataset.i===i);
  status();
}
function startMenu(on){
  const m=$('startmenu');m.hidden=!on;$('dstart').setAttribute('aria-expanded',on);
  if(on)$('startlist').innerHTML=FOLDERS.root.items.map((f,i)=>`<button data-s="${i}"><span class="sico">${iconHTML(f).replace('playb big','playb mini')}</span>${f.name}</button>`).join('')+'<hr><button data-s="-1"><span class="sico"></span>show desktop</button>';
}
function launch(f,el){
  if(f.folder){sfx('openDir');goDir(f.folder);return}
  if(f.moves){sfx('openDir');showMoves();return}
  if(f.text){sfx('openDir');showReadme();return}
  if(f.notes){sfx('openDir');showNotes();return}
  if(f.opts){openOptions(f.tab||'gfx');return}
  if(f.cmd){openCmd();return}

  DT.busy=true;sfx('exec');
  const r=el.getBoundingClientRect(),z=$('zoom');
  z.innerHTML='';
  for(let k=0;k<4;k++){const o=document.createElement('i');Object.assign(o.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',transitionDelay:k*55+'ms'});z.appendChild(o)}
  z.hidden=false;document.body.classList.add('busy');z.getBoundingClientRect();
  for(const o of z.children)Object.assign(o.style,{left:'1%',top:'1%',width:'98%',height:'98%',opacity:'0'});
  setTimeout(()=>{z.hidden=true;DT.busy=false;document.body.classList.remove('busy');if(G.mode==='title')f.run()},520);
}
function openFile(i){
  if(DT.busy)return;const f=dirOf().items[i];if(f)launch(f,boxOf().querySelector(`[data-i="${i}"]`));
}
function desktopBack(){
  if(!$('startmenu').hidden){sfx('back');startMenu(false);return}
  if(DT.win){sfx('back');drawDesktop();$('icons').children[DT.sel]?.classList.add('sel');status()}
}
function setupDesktop(){
  const boxes=[$('icons'),$('files')];
  for(const box of boxes){
    box.addEventListener('pointerdown',e=>{const b=e.target.closest('.file');startMenu(false);if(!b||DT.busy)return;auInit();sfx('mdown');b.classList.add('down')});
    box.addEventListener('click',e=>{
      const b=e.target.closest('.file');if(!b||DT.busy)return;const i=+b.dataset.i,key=box.id+i;
      if(box.id==='icons'&&DT.win){const was=i;drawDesktop();DT.desk=was}
      if(e.detail===0){select(i);openFile(i);return}
      const now=performance.now(),twice=DT.last.k===key&&now-DT.last.t<520;
      DT.last={k:key,t:twice?-9999:now};select(i);
      if(twice)openFile(i);
    });
  }
  const lift=e=>{for(const box of boxes)for(const b of box.children)if(b.classList.contains('down')){b.classList.remove('down');if(e.type==='pointerup')sfx('mup')}};
  addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
  const click=(id,fn)=>{$(id).addEventListener('pointerdown',()=>{auInit();sfx('mdown')});$(id).addEventListener('click',()=>{sfx('mup');fn()})};
  click('dback',desktopBack);
  click('dclose',()=>{startMenu(false);desktopBack()});
  click('dtask',()=>startMenu(false));
  click('dstart',()=>startMenu($('startmenu').hidden));
  $('notetabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){sfx('mup');showNotes(NOTES.find(n=>n.id===b.dataset.n))}});
  $('movesview').addEventListener('click',e=>{
    const t=e.target.closest('.mtabs button');if(t){auInit();sfx('mup');pickTab($('movesview'),t.dataset.tab);return}
    const b=e.target.closest('.combo');if(!b)return;auInit();sfx('mup');
    G.nextPin=G.nextPin===b.dataset.id?null:b.dataset.id;
    const pane=document.querySelector('#dwin .pane'),y=pane.scrollTop;drawDeskMoves();pane.scrollTop=y;
  });
  $('startlist').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||DT.busy)return;const i=+b.dataset.s;auInit();sfx('mdown');sfx('mup');
    if(i<0){drawDesktop();cmdHide();return}const f=FOLDERS.root.items[i];if(f.opts||f.cmd){startMenu(false);launch(f);return}drawDesktop();select(i);openFile(i);
  });
  document.querySelector('.wall').addEventListener('pointerdown',()=>{startMenu(false)});
  addEventListener('keydown',e=>{
    if(G.mode!=='title'||DT.busy||CTL.on||MIX.on)return;
    if(e.target&&e.target.id==='cmdin')return;
    if(e.key==='Backspace'||e.key==='Escape'){e.preventDefault();desktopBack();return}
    if(!$('startmenu').hidden)return;
    if(e.code==='Space'){if(DT.win!=='readme'&&DT.win!=='notes'&&DT.win!=='moves'&&!e.target.closest('button'))openFile(DT.sel);return}
    if(DT.win==='readme'||DT.win==='notes'||DT.win==='moves')return;
    const box=boxOf(),n=dirOf().items.length;if(!n)return;
    const cs=getComputedStyle(box),rows=cs.gridTemplateRows.split(' ').length,cols=cs.gridTemplateColumns.split(' ').length;

    const step_=(DT.win?{ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}:{ArrowDown:1,ArrowUp:-1,ArrowRight:rows,ArrowLeft:-rows})[e.key];
    if(step_){e.preventDefault();const j=!DT.win&&box.classList.contains('grid')?iconStep(DT.sel,e.key):clamp(DT.sel+step_,0,n-1);select(j);box.children[j].focus({preventScroll:true});sfx('mup')}
  });
  const clock=()=>{$('dclock').textContent='3:'+String(7+Math.floor(performance.now()/60000)%53).padStart(2,'0')+' AM'};clock();setInterval(clock,5000);
  drawDesktop();
}

const FEEL={shake:true,flash:true,glitch:true,warn:false,fps:false};
try{const s=JSON.parse(localStorage.getItem('lh-feel')||'null');if(s)for(const k in FEEL)if(typeof s[k]==='boolean')FEEL[k]=s[k]}catch(_){}
const feelSave=()=>{try{localStorage.setItem('lh-feel',JSON.stringify(FEEL))}catch(_){}};
const gfxChoice=()=>{try{const v=localStorage.getItem('lh-gfx');return v==='smooth'||v==='pretty'?v:'auto'}catch(_){return 'auto'}};
function pickQuality(v){
  if(v==='auto'){try{localStorage.removeItem('lh-gfx')}catch(_){}setGraphics(matchMedia('(pointer:coarse)').matches,false)}
  else setGraphics(v==='smooth',true);
  PICKQ=v;cvdPresent();
}
let PICKQ=gfxChoice();

const FPSM={n:0,t:0,worst:0};
function fpsTick(raw){
  if(!FEEL.fps||raw>500)return;
  FPSM.n++;FPSM.t+=raw;FPSM.worst=Math.max(FPSM.worst,raw);
  if(FPSM.t>=500){$('fps').textContent=Math.round(1000*FPSM.n/FPSM.t)+' fps · slowest frame '+Math.round(FPSM.worst)+' ms · '+(GFX.fast?'smooth':'pretty');FPSM.n=FPSM.t=FPSM.worst=0}
}

const CVD_MODES=[
  ['off','Off','No filter.'],
  ['protan','Protanopia','For trouble with reds. Moves the lost red detail into colours you can tell apart.'],
  ['deutan','Deuteranopia','For trouble with greens (the most common kind).'],
  ['tritan','Tritanopia','For trouble with blues and yellows.']
];

const CVD_SIM={protan:[.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],deutan:[.367322,.860646,-.227968,.280085,.672501,.047413,-.01182,.04294,.968881],tritan:[1.255528,-.076749,-.178779,-.078411,.930809,.147602,.004733,.691367,.3039]};
const CVD_SHIFT={protan:[0,0,0,.7,1,0,.7,0,1],deutan:[0,0,0,.7,1,0,.7,0,1],tritan:[1,0,.7,0,1,.7,0,0,0]};
const CVD={mode:'off',k:1,gl:null,cv:null,broken:false};
try{const s=JSON.parse(localStorage.getItem('lh-cvd')||'null');if(s){if(CVD_MODES.some(m=>m[0]===s.mode))CVD.mode=s.mode;if(s.k>=.2&&s.k<=1)CVD.k=s.k}}catch(_){}
const cvdSave=()=>{try{localStorage.setItem('lh-cvd',JSON.stringify({mode:CVD.mode,k:CVD.k}))}catch(_){}};
const mul3=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
function cvdColour(rgb,mode,k){
  if(mode==='off')return rgb;
  const lin=rgb.map(v=>Math.pow(v/255,2.2)),sim=mul3(CVD_SIM[mode],lin),err=lin.map((v,i)=>v-sim[i]),add=mul3(CVD_SHIFT[mode],err);
  return lin.map((v,i)=>Math.round(255*Math.pow(clamp(v+add[i]*k,0,1),1/2.2)));
}
function cvdSetup(){
  if(CVD.gl||CVD.broken)return !!CVD.gl;
  const c=document.createElement('canvas');c.id='cvd';c.setAttribute('aria-hidden','true');
  const gl=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl){CVD.broken=true;return false}
  const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  try{
    const p=gl.createProgram();
    gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 u;uniform sampler2D t;uniform mat3 S,E;uniform float k;void main(){vec3 c=texture2D(t,u).rgb;vec3 l=pow(c,vec3(2.2));vec3 e=l-S*l;vec3 o=clamp(l+(E*e)*k,0.,1.);gl_FragColor=vec4(pow(o,vec3(1./2.2)),1.);}'));
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link');gl.useProgram(p);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
    for(const [n,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,n,v);
    CVD.u={S:gl.getUniformLocation(p,'S'),E:gl.getUniformLocation(p,'E'),k:gl.getUniformLocation(p,'k')};
  }catch(err){console.warn('colour filter unavailable',err);CVD.broken=true;return false}
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();c.remove();CVD.gl=null;CVD.cv=null});
  cv.insertAdjacentElement('afterend',c);CVD.cv=c;CVD.gl=gl;return true;
}
const colMajor=m=>new Float32Array([m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);
function cvdPresent(){
  if(CVD.mode==='off'||G.mode==='title'||!cvdSetup()){if(CVD.cv)CVD.cv.hidden=true;return}
  const c=CVD.cv,gl=CVD.gl;c.hidden=false;
  if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height;gl.viewport(0,0,c.width,c.height)}
  const st=cv.offsetLeft+'|'+cv.offsetTop+'|'+cv.style.width+'|'+cv.style.height;
  if(c.dataset.at!==st){c.dataset.at=st;Object.assign(c.style,{left:cv.offsetLeft+'px',top:cv.offsetTop+'px',width:cv.style.width,height:cv.style.height})}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,cv);
  gl.uniformMatrix3fv(CVD.u.S,false,colMajor(CVD_SIM[CVD.mode]));gl.uniformMatrix3fv(CVD.u.E,false,colMajor(CVD_SHIFT[CVD.mode]));gl.uniform1f(CVD.u.k,CVD.k);
  gl.drawArrays(gl.TRIANGLES,0,3);
}

function warnSign(x,y,s){
  X.save();X.translate(x,y);X.scale(s,s);X.lineJoin='round';
  X.beginPath();X.moveTo(0,-19);X.lineTo(20,15);X.lineTo(-20,15);X.closePath();
  X.lineWidth=8;X.strokeStyle='#000';X.stroke();X.lineWidth=3.5;X.strokeStyle='#fff';X.stroke();X.fillStyle='#ffe000';X.fill();
  X.fillStyle='#000';X.fillRect(-2.6,-8,5.2,13);X.fillRect(-2.6,8,5.2,5);X.restore();
}
function dashRing(x,y,rx,ry){
  X.save();X.beginPath();X.ellipse(x,y,rx,ry,0,0,TAU);X.lineWidth=6;X.strokeStyle='#000';X.stroke();X.lineWidth=3;X.strokeStyle='#fff';X.setLineDash([9,7]);X.lineDashOffset=-G.time*40;X.stroke();X.restore();
}
function drawWarnings(){
  const beat=1+Math.max(0,Math.sin(G.time*18))*.18;
  for(const e of G.enemies){if(e.dead||e.spawnT>0||e.ai!=='wind')continue;dashRing(e.x,e.y+2,e.w*.75+10,10);warnSign(e.x,e.y-e.h-34,(e.d.boss?1.35:1)*beat)}
  for(const s of G.shots)if(!s.friend)dashRing(s.x,s.y,s.r+9,s.r+9);
  for(const d of G.drops)if(d.foe){dashRing(d.x,d.fl??FLOOR,d.w*.5+4,13);if(d.wait>0)warnSign(d.x,(d.fl??FLOOR)-42,beat)}
}

const OPT={tab:'gfx'};
const FEEL_ROWS=[['shake','Screen shake'],['flash','Screen flashes'],['glitch','Glitch effects'],['fps','FPS counter']];
function toggleHTML(k,name){return `<button data-f="${k}" aria-pressed="${FEEL[k]}"><span>${name}</span><b>${FEEL[k]?'on':'off'}</b></button>`}
function swatchDraw(){
  const c=$('optswatch'),x=c.getContext('2d'),cols=[[230,40,60],[40,170,70],[255,140,0],[255,63,180],[53,232,255],[255,229,107],[110,80,230],[140,200,60]];
  x.fillStyle='#1d1530';x.fillRect(0,0,320,76);
  cols.forEach((col,i)=>{x.fillStyle=`rgb(${col})`;x.fillRect(4+i*39.5,4,35,32);x.fillStyle=`rgb(${cvdColour(col,CVD.mode,CVD.k)})`;x.fillRect(4+i*39.5,40,35,32)});
}
function optDraw(){
  for(const b of $('opttabs').children)b.setAttribute('aria-selected',b.dataset.t===OPT.tab);
  for(const p of $('optbody').children)p.hidden=p.dataset.p!==OPT.tab;
  for(const b of $('optq').children)b.setAttribute('aria-pressed',b.dataset.v===PICKQ);
  $('optqnote').textContent=PICKQ==='auto'?'Auto picks Smooth on touch screens and Pretty on computers. Right now: '+(GFX.fast?'smooth':'pretty')+'.':PICKQ==='smooth'?'Fewer particles and a lighter picture. Best for phones.':'Everything on. Best for computers.';
  $('optfeel').innerHTML=FEEL_ROWS.map(r=>toggleHTML(...r)).join('');
  $('optpacks').innerHTML=PACKS.map(([id,name,say])=>`<button class="packbtn" data-pack="${id}" aria-pressed="${PK.cur===id}"><span>${PK.cur===id?'● ':''}${name}</span><small>${say}</small></button>`).join('');
  $('optcvd').innerHTML=CVD_MODES.map(([id,name])=>`<button data-cvd="${id}" aria-pressed="${CVD.mode===id}">${name}</button>`).join('');
  const k=Math.round(CVD.k*100),i=$('optcvdk');i.value=k;i.style.setProperty('--v',((k-20)/.8)+'%');$('optcvdv').textContent=k;i.disabled=CVD.mode==='off';
  $('optcvdnote').textContent=CVD.broken?'This device couldn\'t start the colour filter. Clear danger warnings still work.':CVD_MODES.find(m=>m[0]===CVD.mode)[2]+' Top row: normal. Bottom row: filtered.';
  $('optwarn').innerHTML=toggleHTML('warn','Clear danger warnings');
  if(OPT.tab==='colour')swatchDraw();
  if(OPT.tab==='desk')deskOptDraw();
  mixDraw();
}
function openOptions(tab){
  auInit();if(tab)OPT.tab=tab;
  if(!MIX.on){MIX.on=true;MIX.was=document.activeElement}
  if(typeof startMenu==='function')startMenu(false);if(typeof ctxHide==='function')ctxHide();
  $('mixer').hidden=false;optDraw();$('optbody').scrollTop=0;
  $('opttabs').querySelector(`[data-t="${OPT.tab}"]`).focus({preventScroll:true});
}

function packDemo(){
  const id=PK.cur;[[0,'swish'],[110,'hit'],[330,'swish'],[440,'hit'],[680,'heel'],[900,'bigswish'],[1060,'heavy'],[1450,'launch'],[1900,'slam']].forEach(([at,k])=>setTimeout(()=>{if(PK.cur===id&&MIX.on&&OPT.tab==='sfx')sfx(k)},at+60));
}
function setupOptions(){
  const f=document.createElement('div');f.id='fps';f.hidden=!FEEL.fps;f.textContent='measuring...';document.body.appendChild(f);
  const on=(id,fn)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;auInit();fn(b,e)});
  on('opttabs',b=>{sfx('ui');OPT.tab=b.dataset.t;optDraw();$('optbody').scrollTop=0});
  on('optq',b=>{sfx('ui');pickQuality(b.dataset.v);optDraw()});
  const flip=b=>{const k=b.dataset.f;FEEL[k]=!FEEL[k];feelSave();sfx('ui');$('fps').hidden=!FEEL.fps;optDraw();if(G.mode==='pause'){render();cvdPresent()}};
  on('optfeel',flip);on('optwarn',flip);
  on('optpacks',b=>{setPack(b.dataset.pack);optDraw();packDemo()});
  on('optcvd',b=>{sfx('ui');CVD.mode=b.dataset.cvd;cvdSave();cvdPresent();optDraw()});
  $('optcvdk').addEventListener('input',e=>{CVD.k=+e.target.value/100;cvdSave();cvdPresent();optDraw()});
  $('ctlopen').onclick=()=>{sfx('ui');closeMixer();openControls()};
  addEventListener('resize',()=>setTimeout(cvdPresent,60));
}

const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(_){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};

const WPAPERS=[['classic','Lucid teal'],['hills','Green hills'],['cosmos','Cosmic'],['grove','Blossom grove'],['pines','Snowy night'],['pool','Pool day'],['checker','Checker dream']];
const WP={cur:lsGet('lh-wall','classic'),cv:null,size:''};
if(!WPAPERS.some(w=>w[0]===WP.cur))WP.cur='classic';

function wpTile(x,name,y0,w,h,size,al=1){
  const i=IMG[name];if(!i||!i.width)return;const th=size*i.height/i.width;x.save();x.globalAlpha=al;
  for(let r=0,y=y0;y<y0+h;r++,y+=th)for(let c=0,px=0;px<w;c++,px+=size){x.save();x.translate(px+(c%2?size:0),y+(r%2?th:0));x.scale(c%2?-1:1,r%2?-1:1);x.drawImage(i,0,0,size+.6,th+.6);x.restore()}
  x.restore();
}
function wpPut(x,name,cx,foot,w,al=1,flip=1){const i=IMG[name];if(!i||!i.width)return;const h=w*i.height/i.width;x.save();x.globalAlpha=al;x.translate(cx,foot);x.scale(flip,1);x.drawImage(i,-w/2,-h,w,h);x.restore()}
function wpGrad(x,w,y0,y1,stops){const g=x.createLinearGradient(0,y0,0,y1);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));x.fillStyle=g;x.fillRect(0,y0,w,y1-y0)}

function wpHill(x,w,h,pts,paint){
  const at=u=>{let i=0;while(i<pts.length-2&&u>pts[i+1][0])i++;const [a,b]=[pts[i],pts[i+1]],k=clamp((u-a[0])/(b[0]-a[0]),0,1),s=k*k*(3-2*k);return h*lerp(a[1],b[1],s)};
  x.save();x.beginPath();x.moveTo(0,h);for(let i=0;i<=60;i++)x.lineTo(w*i/60,at(i/60));x.lineTo(w,h);x.closePath();x.clip();paint();x.restore();
  return px=>at(px/w);
}
function wpDraw(id,x,w,h){
  const u=Math.max(w,h*1.5)/1000;
  x.clearRect(0,0,w,h);
  if(id==='classic'){const g=x.createLinearGradient(0,0,w*.5,h);g.addColorStop(0,'#0f6f78');g.addColorStop(.45,'#175a7a');g.addColorStop(1,'#2c2f6e');x.fillStyle=g;x.fillRect(0,0,w,h);return}
  if(id==='hills'){
    wpTile(x,'wp_bluesky',0,w,h*.7,Math.max(w*.62,h*.75));wpGrad(x,w,0,h*.7,['#1a5ad044','#0000','#eaf6ff77']);
    wpHill(x,w,h,[[0,.62],[.3,.55],[.62,.66],[1,.54]],()=>{wpTile(x,'tx_grass',h*.5,w,h*.5,260*u);const g=x.createLinearGradient(0,h*.54,0,h);g.addColorStop(0,'#b9f06a99');g.addColorStop(1,'#1d5a1466');x.fillStyle=g;x.fillRect(0,0,w,h)});
    wpHill(x,w,h,[[0,.8],[.42,.68],[.75,.8],[1,.9]],()=>{wpTile(x,'tx_grass',h*.64,w,h*.4,360*u);const g=x.createLinearGradient(0,h*.68,0,h);g.addColorStop(0,'#d6ff6a88');g.addColorStop(.5,'#58a82a44');g.addColorStop(1,'#0e3a0c99');x.fillStyle=g;x.fillRect(0,0,w,h)});
    return;
  }
  if(id==='cosmos'){
    wpTile(x,'tx_galaxy',0,w,h,Math.max(w,h)*.62);wpGrad(x,w,0,h,['#0a0624cc','#0a062433','#05021acc']);
    wpTile(x,'tx_stars',0,w,h,Math.max(w,h)*.4,.22);
    wpPut(x,'ringPlanet',w*.8,h*.32,230*u);wpPut(x,'moon',w*.2,h*.86,190*u,.95);wpPut(x,'saturn',w*.9,h*.8,110*u,.9);wpPut(x,'crescent',w*.44,h*.2,52*u,.9);
    return;
  }
  if(id==='grove'){
    wpGrad(x,w,0,h,['#8fb6ee','#d9c4f0','#ffdbe8']);
    wpPut(x,'cloudP',w*.24,h*.24,200*u,.9);wpPut(x,'cloudA',w*.74,h*.18,170*u,.85);
    const back=wpHill(x,w,h,[[0,.66],[.35,.6],[.7,.69],[1,.61]],()=>{wpTile(x,'tx_clover',h*.55,w,h*.45,105*u);x.fillStyle='#c4c8dc99';x.fillRect(0,0,w,h)});
    for(const [px,k,wd] of [[.06,'wtree',150],[.3,'cherry',105],[.52,'cypress',40],[.57,'cypress',32],[.93,'wtree',130]])wpPut(x,k,w*px,back(w*px)+7*u,wd*u,.92);
    const front=wpHill(x,w,h,[[0,.84],[.3,.79],[.65,.86],[1,.76]],()=>{wpTile(x,'tx_daisies',h*.74,w,h*.3,260*u);x.fillStyle='#7aa64a40';x.fillRect(0,0,w,h)});
    wpPut(x,'blossom',w*.81,front(w*.81)+14*u,330*u);wpPut(x,'cherry',w*.13,front(w*.13)+14*u,170*u,1,-1);
    return;
  }
  if(id==='pines'){
    wpGrad(x,w,0,h,['#070b26','#1c2260','#4a4a8e']);wpTile(x,'tx_stars',0,w,h*.7,Math.max(w,h)*.42,.5);
    wpPut(x,'goldmoon',w*.8,h*.28,80*u);
    const snow=(pts,a,b)=>wpHill(x,w,h,pts,()=>wpGrad(x,w,h*.55,h,[a,b]));
    const far=snow([[0,.68],[.4,.62],[.7,.7],[1,.63]],'#8f98cc','#5b639c');
    for(let i=0;i<9;i++){const px=w*(.04+i*.118+(i%2)*.025);wpPut(x,'pine',px,far(px)+6*u,(34+(i*37)%26)*u,.7)}
    const near=snow([[0,.82],[.35,.88],[.7,.78],[1,.84]],'#eef0ff','#9aa2d0');
    for(const [px,wd] of [[.06,150],[.16,95],[.76,100],[.87,175],[.97,110]])wpPut(x,'pine',w*px,near(w*px)+12*u,wd*u);
    return;
  }
  if(id==='pool'){wpTile(x,'tx_waterpool',0,w,h,Math.max(w,h)*.3);wpGrad(x,w,0,h,['#bff6ff33','#0000','#0a3a7a66']);wpPut(x,'flamingo',w*.82,h*.8,150*u);wpPut(x,'beachball',w*.2,h*.86,62*u);return}
  if(id==='checker'){
    wpGrad(x,w,0,h,['#14062e','#5b2a9a','#e58ad0']);
    const hz=h*.56;x.fillStyle='#0c0418';x.fillRect(0,hz,w,h-hz);x.fillStyle='#a020e8';
    const rows=14,depth=k=>hz+(h-hz)*Math.pow(k/rows,2.1);
    for(let r=0;r<rows;r++){const y0=depth(r),y1=depth(r+1),s0=(y0-hz)/(h-hz),s1=(y1-hz)/(h-hz),cw=w*.16;
      for(let c=-40;c<40;c++){if((c+r)&1)continue;x.beginPath();x.moveTo(w/2+c*cw*(s0+.02),y0);x.lineTo(w/2+(c+1)*cw*(s0+.02),y0);x.lineTo(w/2+(c+1)*cw*(s1+.02),y1);x.lineTo(w/2+c*cw*(s1+.02),y1);x.fill()}}
    const g=x.createLinearGradient(0,hz,0,hz+(h-hz)*.45);g.addColorStop(0,'#e58ad0');g.addColorStop(1,'#e58ad000');x.fillStyle=g;x.fillRect(0,hz,w,h-hz);
    wpPut(x,'moon',w*.78,h*.3,110*u,.9);wpPut(x,'cloudP',w*.2,h*.34,190*u,.8);
  }
}

function wallPaint(force){
  const wall=document.querySelector('.wall');if(!wall)return;
  const k=Math.min(1,1400/Math.max(innerWidth,innerHeight)),w=Math.max(200,Math.round(innerWidth*k)),h=Math.max(200,Math.round(innerHeight*k)),key=WP.cur+'|'+w+'x'+h+'|'+loaded;
  if(!force&&key===WP.size)return;WP.size=key;
  if(!WP.cv){WP.cv=document.createElement('canvas');WP.cv.className='wallpic';wall.prepend(WP.cv)}
  wall.dataset.wall=WP.cur;WP.cv.hidden=WP.cur==='classic';
  if(WP.cur!=='classic'){WP.cv.width=w;WP.cv.height=h;wpDraw(WP.cur,WP.cv.getContext('2d'),w,h)}
}
function setWall(id){if(!WPAPERS.some(w=>w[0]===id))return false;WP.cur=id;lsSet('lh-wall',id);wallPaint(true);return true}

const THEMES=[['dream','Dream','#14128a,#7a5cff,#ff7ad9'],['xp','Classic blue','#0a3fb8,#2a7cf0,#5aa8ff'],['sakura','Sakura','#8a1f5e,#e0559a,#ffb0d0'],['moss','Moss','#14482a,#2f8f55,#8fd88a'],['night','Midnight','#05040f,#26224a,#575090'],['motel','Motel red','#4a0610,#a0142a,#e0555a']];
const TH={cur:lsGet('lh-theme','dream')};
function setTheme(id){const t=THEMES.find(t=>t[0]===id)||THEMES[0];TH.cur=t[0];lsSet('lh-theme',t[0]);document.documentElement.style.setProperty('--bar',`linear-gradient(90deg,${t[2]})`)}
function deskOptDraw(){
  const box=$('optwalls');
  box.innerHTML=WPAPERS.map(([id,name])=>`<button class="wallbtn" data-wall="${id}" aria-pressed="${WP.cur===id}"><canvas width="192" height="120"></canvas>${name}</button>`).join('');
  for(const b of box.children)wpDraw(b.dataset.wall,b.querySelector('canvas').getContext('2d'),192,120);
  $('optthemes').innerHTML=THEMES.map(([id,name,c])=>`<button data-theme="${id}" aria-pressed="${TH.cur===id}"><i class="swatch" style="background:linear-gradient(90deg,${c})"></i>${name}</button>`).join('');
}

function dragWindow(win,bar){
  bar.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||win.classList.contains('max'))return;e.preventDefault();
    const r=win.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
    winPlace(win,r.left,r.top);
    const move=m=>{if(m.pointerId===e.pointerId)winPlace(win,m.clientX-dx,m.clientY-dy)};
    const up=m=>{if(m.pointerId!==e.pointerId)return;removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};
    addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  });
}

function winPlace(win,x,y){
  const w=win.offsetWidth;win.classList.add('moved');
  win.style.left=clamp(x,80-w,innerWidth-80)+'px';win.style.top=clamp(y,0,innerHeight-70)+'px';
}
function winReset(win){win.classList.remove('moved','max');win.style.left=win.style.top=''}
function winFront(win){for(const w of [$('dwin'),$('cmdwin')])w.classList.toggle('front',w===win)}

const ICO={drag:null,dragged:0};
const icoShape=()=>innerHeight>innerWidth?'p':'l';
const icoKey=()=>'lh-grid-'+icoShape();

const ICO_MEM={p:null,l:null};
const icoSaved=()=>ICO_MEM[icoShape()]||lsGet(icoKey(),null);

function iconMetrics(){
  const box=$('icons'),on=box.classList.contains('grid');box.classList.add('grid');
  const cs=getComputedStyle(box),h=parseFloat(box.dataset.rowh)||0;
  const w=parseFloat(cs.gridAutoColumns)||100,cg=parseFloat(cs.columnGap)||0,rg=parseFloat(cs.rowGap)||0;
  const rowh=parseFloat(cs.getPropertyValue('--cellh'))||h||92;
  const m={w,h:rowh,pw:w+cg,ph:rowh+rg,cols:Math.max(1,Math.floor((box.clientWidth+cg)/(w+cg))),rows:Math.max(1,Math.floor((box.clientHeight+rg)/(rowh+rg)))};
  if(!on)box.classList.remove('grid');
  return m;
}

function iconNearest(m,taken,c,r){
  let best=null,bd=1e9;
  for(let x=0;x<m.cols;x++)for(let y=0;y<m.rows;y++){
    if(taken.has(x+','+y))continue;const d=Math.hypot((x-c)*m.pw,(y-r)*m.ph);
    if(d<bd-.01){bd=d;best=[x,y]}
  }
  return best;
}
function iconPlace(b,at){b.dataset.col=at[0];b.dataset.row=at[1];b.style.gridColumn=at[0]+1;b.style.gridRow=at[1]+1}
function iconTidy(){const box=$('icons');box.classList.remove('grid');for(const b of box.children){b.style.gridColumn=b.style.gridRow='';delete b.dataset.col;delete b.dataset.row}}
function iconLayout(){
  const box=$('icons'),saved=icoSaved();
  iconTidy();if(!saved||!box.clientHeight)return;
  const m=iconMetrics(),list=[...box.children];
  if(m.cols*m.rows<list.length)return;
  box.classList.add('grid');
  const taken=new Set(),waiting=[];

  list.forEach((b,i)=>{const at=saved[FOLDERS.root.items[i].name];
    if(at&&at[0]<m.cols&&at[1]<m.rows&&!taken.has(at[0]+','+at[1])){taken.add(at[0]+','+at[1]);iconPlace(b,at)}else waiting.push([b,at||[0,0]])});
  for(const [b,want] of waiting){const at=iconNearest(m,taken,Math.min(want[0],m.cols-1),Math.min(want[1],m.rows-1));taken.add(at[0]+','+at[1]);iconPlace(b,at)}
}

function iconPin(){
  const box=$('icons');if(box.classList.contains('grid'))return true;
  const m=iconMetrics(),list=[...box.children];if(m.cols*m.rows<list.length)return false;
  const at=list.map((b,i)=>[Math.floor(i/m.rows),i%m.rows]);
  box.classList.add('grid');list.forEach((b,i)=>iconPlace(b,at[i]));return true;
}
function iconSave(){
  const out={};[...$('icons').children].forEach((b,i)=>out[FOLDERS.root.items[i].name]=[+b.dataset.col,+b.dataset.row]);
  ICO_MEM[icoShape()]=out;lsSet(icoKey(),out);
}
function iconArrange(){ICO_MEM.p=ICO_MEM.l=null;try{localStorage.removeItem('lh-grid-p');localStorage.removeItem('lh-grid-l')}catch(_){}drawDesktop()}

function iconTarget(d){
  const m=d.m,taken=new Set([...$('icons').children].filter(b=>b!==d.b).map(b=>b.dataset.col+','+b.dataset.row));
  return iconNearest(m,taken,clamp(Math.round((d.ox+d.dx)/m.pw),0,m.cols-1),clamp(Math.round((d.oy+d.dy)/m.ph),0,m.rows-1));
}
function iconDrop(){const d=ICO.drag;if(!d)return;$('icoghost').hidden=true;d.b.classList.remove('dragging');d.b.style.transform=''}

function iconStep(from,key){
  const dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[key],list=[...$('icons').children],a=list[from];if(!dir||!a)return null;
  let best=null,bd=1e9;
  list.forEach((b,i)=>{const dx=b.dataset.col-a.dataset.col,dy=b.dataset.row-a.dataset.row,ahead=dx*dir[0]+dy*dir[1],side=Math.abs(dx*dir[1])+Math.abs(dy*dir[0]);
    if(ahead>0&&ahead+side*2.5<bd){bd=ahead+side*2.5;best=i}});
  return best??from;
}
function setupIconDrag(){
  const box=$('icons');
  box.addEventListener('pointerdown',e=>{const b=e.target.closest('.file');if(!b||DT.busy||e.button>0||ICO.drag?.on)return;ICO.drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,on:false}});
  addEventListener('pointermove',e=>{
    const d=ICO.drag;if(!d||e.pointerId!==d.id)return;
    if(!d.on){
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<(e.pointerType==='mouse'?6:14))return;
      if(!d.b.isConnected||!iconPin()){ICO.drag=null;return}
      d.on=true;d.m=iconMetrics();d.ox=d.b.offsetLeft;d.oy=d.b.offsetTop;d.b.classList.add('dragging');
    }
    d.dx=clamp(e.clientX-d.x,-d.ox,box.clientWidth-d.b.offsetWidth-d.ox);d.dy=clamp(e.clientY-d.y,-d.oy,box.clientHeight-d.b.offsetHeight-d.oy);
    d.b.style.transform=`translate(${d.dx}px,${d.dy}px)`;

    const at=iconTarget(d),g=$('icoghost');g.hidden=false;
    Object.assign(g.style,{left:box.offsetLeft+at[0]*d.m.pw+'px',top:box.offsetTop+at[1]*d.m.ph+'px',width:d.m.w+'px',height:d.m.h+'px'});
  });
  const end=e=>{
    const d=ICO.drag;if(!d||e.pointerId!==d.id)return;
    if(d.on){const at=e.type==='pointerup'&&d.b.isConnected?iconTarget(d):null;iconDrop();if(at){iconPlace(d.b,at);iconSave();sfx('mup')}ICO.dragged=performance.now()}
    ICO.drag=null;
  };
  addEventListener('pointerup',end);addEventListener('pointercancel',end);

  box.addEventListener('click',e=>{if(performance.now()-ICO.dragged<350){e.stopImmediatePropagation();e.preventDefault()}},true);
}

function ctxHide(){$('ctxmenu').hidden=true}
function ctxShow(x,y,icon){
  startMenu(false);
  const items=icon!=null?[['open','Open'],['-'],['arrange','Arrange icons']]:[['arrange','Arrange icons'],['refresh','Refresh'],['-'],['nextwall','Next wallpaper'],['wall','Change wallpaper...'],['-'],['cmd','Command prompt'],['opt','Options']];
  const m=$('ctxmenu');m.dataset.i=icon??'';m.innerHTML=items.map(([k,n])=>k==='-'?'<hr>':`<button data-c="${k}">${n}</button>`).join('');
  m.hidden=false;m.style.left=Math.max(4,Math.min(x+8,innerWidth-m.offsetWidth-4))+'px';m.style.top=Math.max(4,Math.min(y+8,innerHeight-m.offsetHeight-4))+'px';
}
function setupContext(){
  const title=$('title'),onDesk=t=>t.closest('.wall,#icons');
  title.addEventListener('contextmenu',e=>{if(!onDesk(e.target))return;e.preventDefault();const b=e.target.closest('.file');if(b)select(+b.dataset.i);ctxShow(e.clientX,e.clientY,b?+b.dataset.i:null)});
  let hold=null;
  const stop=()=>{clearTimeout(hold?.t);hold=null};
  title.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#ctxmenu'))ctxHide();stop();
    if(e.pointerType==='mouse'||!e.target.closest('.wall'))return;
    hold={x:e.clientX,y:e.clientY,t:setTimeout(()=>{if(G.mode==='title'){sfx('mdown');ctxShow(hold.x,hold.y,null)}},520)};
  });
  title.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>12)stop()});
  title.addEventListener('pointerup',stop);title.addEventListener('pointercancel',stop);
  $('ctxmenu').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;const k=b.dataset.c,i=$('ctxmenu').dataset.i;ctxHide();auInit();sfx('mup');
    if(k==='open'){if(DT.win)drawDesktop();select(+i);openFile(+i)}
    if(k==='arrange')iconArrange();
    if(k==='refresh'){const ic=$('icons');ic.style.visibility='hidden';setTimeout(()=>{ic.style.visibility='';wallPaint(true)},130)}
    if(k==='nextwall')setWall(WPAPERS[(WPAPERS.findIndex(w=>w[0]===WP.cur)+1)%WPAPERS.length][0]);
    if(k==='wall')openOptions('desk');
    if(k==='cmd')openCmd();
    if(k==='opt')openOptions('gfx');
  });

  document.querySelector('.wall').addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return;
    const band=$('band'),x0=e.clientX,y0=e.clientY;
    const move=m=>{const l=Math.min(x0,m.clientX),t=Math.min(y0,m.clientY),r=Math.max(x0,m.clientX),bt=Math.max(y0,m.clientY);
      band.hidden=false;Object.assign(band.style,{left:l+'px',top:t+'px',width:r-l+'px',height:bt-t+'px'});
      for(const f of $('icons').children){const q=f.getBoundingClientRect();f.classList.toggle('sel',q.left<r&&q.right>l&&q.top<bt&&q.bottom>t)}};
    const up=()=>{band.hidden=true;removeEventListener('pointermove',move);removeEventListener('pointerup',up)};
    addEventListener('pointermove',move);addEventListener('pointerup',up);
  });
}
function setupDeskPlus(){
  setTheme(TH.cur);
  dragWindow($('dwin'),document.querySelector('#dwin .bar'));dragWindow($('cmdwin'),$('cmdbar'));dragWindow(document.querySelector('#mixer .win'),$('optbar'));
  for(const w of [$('dwin'),$('cmdwin')])w.addEventListener('pointerdown',()=>winFront(w),true);
  $('dmin').addEventListener('click',()=>{sfx('mup');$('dwin').hidden=true});
  $('dmax').addEventListener('click',()=>{sfx('mup');$('dwin').classList.toggle('max')});
  $('dtask').addEventListener('click',()=>{if(!DT.win)return;sfx('mup');const w=$('dwin');if(w.hidden){w.hidden=false;winFront(w)}else if($('cmdwin').classList.contains('front')&&!$('cmdwin').hidden)winFront(w);else w.hidden=true});
  $('optwalls').addEventListener('click',e=>{const b=e.target.closest('button');if(b){auInit();sfx('mup');setWall(b.dataset.wall);deskOptDraw()}});
  $('optthemes').addEventListener('click',e=>{const b=e.target.closest('button');if(b){auInit();sfx('mup');setTheme(b.dataset.theme);deskOptDraw()}});
  $('opticons').addEventListener('click',()=>{auInit();sfx('ui');iconArrange()});
  setupIconDrag();setupContext();
  let t=0;addEventListener('resize',()=>{if(ICO.drag){iconDrop();ICO.drag=null}clearTimeout(t);t=setTimeout(()=>{wallPaint();if(G.mode==='title'){iconLayout();for(const w of [$('dwin'),$('cmdwin')])if(w.classList.contains('moved'))winPlace(w,w.offsetLeft,w.offsetTop)}},150)});

  const wait=()=>{wallPaint();if(loaded<Object.keys(SRC).length)setTimeout(wait,250);else wallPaint(true)};wait();
  iconLayout();
}

const CMD={list:new Map(),hist:[],at:0,dir:'root',booted:false};
const CMD_FILES={};
const CMD_HIDDEN_FILES=new Set();
function cmdAdd(names,help,run,o={}){const all=[].concat(names),c={name:all[0],help,run,hidden:!!o.hidden};for(const n of all)CMD.list.set(n,c)}
function cmdPrint(text='',cls){
  const out=$('cmdout'),d=document.createElement('div');d.textContent=text||'\u00a0';if(cls)d.className=cls;out.appendChild(d);
  while(out.children.length>220)out.firstChild.remove();
  $('cmdscroll').scrollTop=$('cmdscroll').scrollHeight;
}
const cmdPath=()=>FOLDERS[CMD.dir].path;
const cmdPrompt=()=>$('cmdps').textContent=cmdPath()+'>';
function cmdRun(line){
  line=line.trim();cmdPrint(cmdPath()+'>'+line,'echo');
  if(!line)return;
  CMD.hist.push(line);if(CMD.hist.length>40)CMD.hist.shift();CMD.at=CMD.hist.length;
  const [word_,...rest]=line.split(/\s+/),c=CMD.list.get(word_.toLowerCase());
  if(c)c.run(rest.join(' '),rest);
  else if(cmdFind(line))cmdOpen(line);
  else{cmdPrint(`'${word_}' is not recognized as a command, program or dream.`);sfx('error')}
  cmdPrompt();$('cmdscroll').scrollTop=$('cmdscroll').scrollHeight;
}

function cmdFind(n){
  n=n.toLowerCase().replace(/[\\/]+$/,'');const L=FOLDERS[CMD.dir].items;
  return L.find(f=>f.name.toLowerCase()===n)||L.find(f=>f.name.toLowerCase().replace(/\.[a-z]+$/,'')===n);
}
function cmdOpen(n){
  const f=cmdFind(n);if(!f){cmdPrint('The system cannot find the file specified.');return}
  if(f.cmd){cmdPrint('You are already here.');return}
  if(f.folder){CMD.dir=f.folder;if(f.folder==='levels')syncSecret();return}
  cmdPrint('starting '+f.name+'...');
  if(f.opts){openOptions(f.tab||'gfx');return}
  cmdHide();if(DT.win)drawDesktop();
  launch(f,$('dtaskcmd'));
}
const CMD_COLOURS={green:'#7dff8a',amber:'#ffc04d',pink:'#ff8ad8',white:'#e8e6f0',blue:'#8fd0ff',red:'#ff7a7a'};
function cmdColour(n){$('cmdwin').style.setProperty('--cmd',CMD_COLOURS[n]);lsSet('lh-cmdcolour',n)}
cmdAdd(['help','?'],'show this list',()=>{
  const seen=new Set();for(const c of CMD.list.values())if(!c.hidden&&!seen.has(c)){seen.add(c);cmdPrint(c.name.padEnd(11)+c.help)}
});
cmdAdd(['dir','ls'],'list the files here',()=>{
  if(CMD.dir==='levels')syncSecret();
  cmdPrint(' Directory of '+cmdPath());cmdPrint();
  if(CMD.dir!=='root')cmdPrint('<DIR>   ..');
  const L=FOLDERS[CMD.dir].items;
  for(const f of L)cmdPrint((f.folder?'<DIR>   ':'        ')+f.name);
  const extra=CMD.dir==='root'?Object.keys(CMD_FILES).filter(n=>!CMD_HIDDEN_FILES.has(n)):[];for(const n of extra)cmdPrint('        '+n);
  cmdPrint();cmdPrint(`        ${L.length+extra.length} item(s)`);
});
cmdAdd('cd','change folder:  cd choose_level   cd ..',a=>{
  if(!a){cmdPrint(cmdPath());return}
  if(a==='..'||a==='\\'||a==='/'){CMD.dir='root';return}
  const f=cmdFind(a);if(f&&f.folder){cmdOpen(a)}else cmdPrint('The system cannot find the path specified.');
});
cmdAdd(['open','start','run'],'open a file:  open play',a=>a?cmdOpen(a):cmdPrint('open what?'));
cmdAdd(['type','cat'],'read a text file:  type readme.txt',a=>{
  if(!a){cmdPrint('type what?');return}
  const n=a.toLowerCase();
  if(CMD.dir==='root'&&CMD_FILES[n]!==undefined){for(const l of String(CMD_FILES[n]).split('\n'))cmdPrint(l);return}
  if(CMD.dir==='root'&&(n==='readme.txt'||n==='readme')){
    for(const p of $('readme').querySelectorAll(touchy()?'.mob,p:not(.pc)':'.pc,p:not(.mob)'))for(const l of p.innerHTML.split(/<br\s*\/?>/i)){const t=document.createElement('div');t.innerHTML=l;cmdPrint(t.textContent.trim())}
    return}
  cmdPrint(cmdFind(a)?'That isn\'t a text file. Try: open '+a:'The system cannot find the file specified.');
});
cmdAdd(['cls','clear'],'clear the screen',()=>{$('cmdout').textContent=''});
cmdAdd('echo','say something back',a=>cmdPrint(a));
cmdAdd('ver','version',()=>cmdPrint('LUCID OS [Version 3.07]'));
cmdAdd('time','what time is it',()=>cmdPrint('The current time is '+$('dclock').textContent+'.'));
cmdAdd(['color','colour'],'text colour:  color amber',a=>{const n=a.toLowerCase();if(CMD_COLOURS[n])cmdColour(n);else cmdPrint('colours: '+Object.keys(CMD_COLOURS).join(', '))});
cmdAdd('wallpaper','change the desktop:  wallpaper cosmos',a=>{if(setWall(a.toLowerCase()))cmdPrint('wallpaper changed.');else cmdPrint('wallpapers: '+WPAPERS.map(w=>w[0]).join(', '))});
cmdAdd('options','open options',()=>openOptions('gfx'));
cmdAdd(['exit','quit'],'close this window',()=>cmdClose());
function openCmd(){
  auInit();startMenu(false);ctxHide();
  const w=$('cmdwin');w.hidden=false;winFront(w);$('dtaskcmd').hidden=false;
  if(!CMD.booted){CMD.booted=true;cmdPrint('LUCID OS [Version 3.07]');cmdPrint('Type "help" for a list of commands.');cmdPrint()}
  cmdPrompt();

  if(!touchy())$('cmdin').focus({preventScroll:true});
}
function cmdHide(){$('cmdin').blur();$('cmdwin').hidden=true}
function cmdClose(){cmdHide();$('dtaskcmd').hidden=true;winReset($('cmdwin'));CMD.booted=false;$('cmdout').textContent='';CMD.dir='root'}
function setupCmd(){
  const c=lsGet('lh-cmdcolour','white');if(CMD_COLOURS[c])cmdColour(c);
  const i=$('cmdin');

  i.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Enter'){e.preventDefault();const v=i.value;i.value='';sfx('mup');cmdRun(v)}
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();CMD.at=clamp(CMD.at+(e.key==='ArrowUp'?-1:1),0,CMD.hist.length);i.value=CMD.hist[CMD.at]||''}
    else if(e.key==='Escape'){e.preventDefault();cmdHide();$('dtaskcmd').hidden=false}
  });
  i.addEventListener('keyup',e=>e.stopPropagation());

  i.addEventListener('focus',()=>{if(touchy())$('cmdwin').classList.add('typing')});
  i.addEventListener('blur',()=>$('cmdwin').classList.remove('typing'));

  $('cmdchips').addEventListener('pointerdown',e=>e.preventDefault());
  $('cmdform').addEventListener('submit',e=>{e.preventDefault();const v=i.value;i.value='';cmdRun(v)});
  $('cmdscroll').addEventListener('click',()=>{if(!String(getSelection()))i.focus({preventScroll:true})});
  $('cmdchips').addEventListener('click',e=>{const b=e.target.closest('button');if(b){auInit();sfx('mup');cmdRun(b.textContent)}});
  $('cmdclose').addEventListener('click',()=>{sfx('mup');cmdClose()});
  $('cmdmin').addEventListener('click',()=>{sfx('mup');cmdHide()});
  $('cmdmax').addEventListener('click',()=>{sfx('mup');$('cmdwin').classList.toggle('max')});
  $('dtaskcmd').addEventListener('click',()=>{sfx('mup');const w=$('cmdwin');if(w.hidden){w.hidden=false;winFront(w)}else if(!w.classList.contains('front'))winFront(w);else cmdHide()});
}

const CTL={on:false,from:'',sel:'light',scheme:'arrows',land:{},port:{},pts:new Map(),drag:null,pinch:null};
const CTL_NAMES={move:'MOVEMENT',light:'LIGHT',heavy:'HEAVY',jump:'JUMP',dash:'DASH',special:'S',pause:'PAUSE'};
const CTL_BASE={light:[74,74],heavy:[74,74],jump:[66,66],dash:[60,60],special:[54,54],pause:[50,32]};
const ctlRange=k=>k==='pause'?[.8,2.2]:k==='move'?[.65,1.5]:[.6,1.8];
const ctlPortrait=()=>document.body.classList.contains('portrait');
const ctlMap=()=>CTL[ctlPortrait()?'port':'land'];
const ctlEl=k=>k==='pause'?$('pausebtn'):k==='move'?$(CTL.scheme==='stick'?'stick':'dpad'):document.querySelector(`#btns [data-a="${k}"]`);
const ctlSize=k=>k==='move'?(ctlPortrait()?[168,168]:[180,180]):CTL_BASE[k];
function ctlLoad(){
  try{const s=JSON.parse(localStorage.getItem('lh-controls')||'null');if(!s)return;
    CTL.scheme=s.scheme==='stick'?'stick':'arrows';
    for(const o of['land','port'])for(const k in CTL_NAMES){const v=s[o]&&s[o][k];
      if(v&&[v.x,v.y,v.s].every(Number.isFinite))CTL[o][k]={x:clamp(v.x,0,1),y:clamp(v.y,0,1),s:clamp(v.s,...ctlRange(k))}}
  }catch(_){}
}
function ctlSave(){try{localStorage.setItem('lh-controls',JSON.stringify({scheme:CTL.scheme,land:CTL.land,port:CTL.port}))}catch(_){}}

function ctlPlace(el,k,v){
  const st=el.style;
  if(!v){for(const p of['position','left','top','right','bottom','width','height','margin','padding','fontSize'])st[p]='';st.removeProperty('--k');return}
  const [bw,bh]=ctlSize(k),w=bw*v.s,h=bh*v.s;
  Object.assign(st,{position:'fixed',right:'auto',bottom:'auto',margin:'0',width:w+'px',height:h+'px',
    left:clamp(v.x*innerWidth-w/2,0,Math.max(0,innerWidth-w))+'px',top:clamp(v.y*innerHeight-h/2,0,Math.max(0,innerHeight-h))+'px'});
  if(k==='pause'){st.padding='0';st.fontSize=20*v.s+'px'}
  else if(k!=='move')st.fontSize=19*v.s+'px';
  st.setProperty('--k',v.s);
}
function applyControls(){
  document.body.classList.toggle('usestick',CTL.scheme==='stick');
  const map=ctlMap();
  for(const k in CTL_NAMES){
    if(k==='move'){for(const id of['dpad','stick'])ctlPlace($(id),k,map.move);continue}
    ctlPlace(ctlEl(k),k,map[k]);
  }
  if(CTL.on)ctlPanel();
}

function ctlGet(k){
  const m=ctlMap();
  if(!m[k]){const r=ctlEl(k).getBoundingClientRect(),[bw]=ctlSize(k);
    m[k]={x:(r.x+r.width/2)/innerWidth,y:(r.y+r.height/2)/innerHeight,s:k==='pause'?1:clamp(r.width/bw,...ctlRange(k))}}
  return m[k];
}
function ctlScale(k,s){const v=ctlGet(k);v.s=clamp(s,...ctlRange(k));ctlPlace(ctlEl(k),k,v);if(k==='move')applyControls();ctlPanel()}
function ctlCentre(k){const r=ctlEl(k).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,r}}
function ctlHit(x,y){
  let best=null,area=1e12;
  for(const k in CTL_NAMES){const c=ctlCentre(k),pad=8;
    if(x<c.r.left-pad||x>c.r.right+pad||y<c.r.top-pad||y>c.r.bottom+pad)continue;
    const a=k===CTL.sel?0:c.w*c.h;if(a<area){area=a;best=k}}
  return best;
}

function ctlTarget(k){
  const a=ctlCentre(k);let best=null,bd=1e9;
  for(const o in CTL_NAMES){if(o===k)continue;const b=ctlCentre(o),d=Math.hypot(a.x-b.x,a.y-b.y);
    if(d<Math.min(a.w,b.w)*.42&&d<bd){bd=d;best=o}}
  return best;
}
function ctlMark(target){
  for(const k in CTL_NAMES)for(const el of k==='move'?[$('dpad'),$('stick')]:[ctlEl(k)]){
    el.classList.toggle('picked',CTL.on&&k===CTL.sel);el.classList.toggle('swapme',CTL.on&&k===target)}
}
function ctlPanel(){
  const k=CTL.sel,v=ctlMap()[k],[lo,hi]=ctlRange(k),base=ctlSize(k)[0],s=v?v.s:k==='pause'?1:ctlEl(k).getBoundingClientRect().width/base;
  $('ctlname').textContent=CTL_NAMES[k];
  const sl=$('ctlsize');sl.min=Math.round(lo*100);sl.max=Math.round(hi*100);sl.value=Math.round(s*100);
  $('ctlpct').textContent=Math.round(s*100)+'%';
  for(const b of $('ctlscheme').children)b.setAttribute('aria-pressed',b.dataset.s===CTL.scheme);
  $('ctlwhich').textContent=ctlPortrait()?'upright':'sideways';
  ctlMark();
}
function openControls(){
  if(CTL.on)return;
  CTL.on=true;CTL.from=G.mode;CTL.pts.clear();CTL.drag=CTL.pinch=null;
  if(IN.resetPad)IN.resetPad();IN.held={};
  document.body.classList.add('editing');
  if(CTL.from==='pause')$('pause').hidden=true;
  $('pausebtn').hidden=false;$('ctlveil').hidden=false;$('ctlpanel').hidden=false;
  const p=$('ctlpanel');p.style.left=p.style.top=p.style.transform='';
  applyControls();
}
function closeControls(){
  if(!CTL.on)return;
  CTL.on=false;ctlSave();ctlMark();
  document.body.classList.remove('editing');$('ctlveil').hidden=true;$('ctlpanel').hidden=true;
  $('pausebtn').hidden=G.mode!=='play';if(CTL.from==='pause'&&G.mode==='pause')$('pause').hidden=false;
}
function ctlSwapSides(){
  const all=Object.keys(CTL_NAMES).map(k=>[k,ctlGet(k)]);

  for(const [k,v] of all)if(k!=='pause')v.x=1-v.x;
  applyControls();ctlSave();
}

function ctlPress(el,fn){
  let armed=null;
  el.addEventListener('pointerdown',e=>{armed=e.pointerId});
  el.addEventListener('pointercancel',()=>{armed=null});
  el.addEventListener('pointerup',e=>{if(armed!==e.pointerId)return;armed=null;const r=el.getBoundingClientRect();
    if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)fn()});

  el.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  el.addEventListener('click',e=>{if(e.detail===0)fn()});
}
function setupControls(){
  ctlLoad();applyControls();
  const veil=$('ctlveil'),two=()=>{const [a,b]=[...CTL.pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  veil.addEventListener('pointerdown',e=>{
    e.preventDefault();try{veil.setPointerCapture(e.pointerId)}catch(_){}
    CTL.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(CTL.pts.size===2){CTL.drag=null;CTL.pinch={d:two()||1,s:ctlGet(CTL.sel).s};return}
    const k=ctlHit(e.clientX,e.clientY);if(!k)return;
    CTL.sel=k;const c=ctlCentre(k);
    CTL.drag={id:e.pointerId,k,sx:e.clientX,sy:e.clientY,cx:c.x,cy:c.y,moved:false,home:null};
    sfx('mdown');ctlPanel();
  });
  veil.addEventListener('pointermove',e=>{
    const p=CTL.pts.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
    if(CTL.pinch&&CTL.pts.size>=2){ctlScale(CTL.sel,CTL.pinch.s*two()/CTL.pinch.d);return}
    const D_=CTL.drag;if(!D_||D_.id!==e.pointerId)return;
    const dx=e.clientX-D_.sx,dy=e.clientY-D_.sy;
    if(!D_.moved){if(Math.hypot(dx,dy)<6)return;D_.moved=true;D_.home=Object.assign({},ctlGet(D_.k))}
    const v=ctlGet(D_.k),c=ctlCentre(D_.k),w=c.w,h=c.h;
    v.x=clamp(D_.cx+dx,w/2,innerWidth-w/2)/innerWidth;v.y=clamp(D_.cy+dy,h/2,innerHeight-h/2)/innerHeight;
    if(D_.k==='move')for(const id of['dpad','stick'])ctlPlace($(id),'move',v);else ctlPlace(ctlEl(D_.k),D_.k,v);
    ctlMark(ctlTarget(D_.k));
  });
  const end=e=>{
    if(!CTL.pts.delete(e.pointerId))return;
    if(CTL.pts.size<2)CTL.pinch=null;
    const D_=CTL.drag;
    if(D_&&D_.id===e.pointerId){CTL.drag=null;
      if(D_.moved){const t=e.type==='pointerup'&&ctlTarget(D_.k);
        if(t){const mine=ctlGet(D_.k),theirs=ctlGet(t),spot={x:theirs.x,y:theirs.y};theirs.x=D_.home.x;theirs.y=D_.home.y;mine.x=spot.x;mine.y=spot.y;applyControls();sfx('ui')}
        else sfx('mup')}
      ctlMark();
    }
    ctlSave();
  };
  veil.addEventListener('pointerup',end);veil.addEventListener('pointercancel',end);
  $('ctlsize').addEventListener('input',e=>{ctlScale(CTL.sel,e.target.value/100);ctlSave()});
  for(const [id,d] of[['ctlminus',-.1],['ctlplus',.1]])ctlPress($(id),()=>{ctlScale(CTL.sel,ctlGet(CTL.sel).s+d);ctlSave();sfx('ui')});
  for(const b of $('ctlscheme').children)ctlPress(b,()=>{CTL.scheme=b.dataset.s;CTL.sel='move';applyControls();ctlSave();sfx('ui')});
  ctlPress($('ctlflip'),()=>{ctlSwapSides();sfx('ui')});
  ctlPress($('ctlreset'),()=>{const m=ctlMap();for(const k in m)delete m[k];applyControls();ctlSave();sfx('back')});
  ctlPress($('ctldone'),()=>{closeControls();sfx('ui')});

  const panel=$('ctlpanel'),bar=$('ctlbar');let at=null;
  bar.addEventListener('pointerdown',e=>{e.preventDefault();const r=panel.getBoundingClientRect();at={x:e.clientX-r.x,y:e.clientY-r.y};try{bar.setPointerCapture(e.pointerId)}catch(_){}});
  bar.addEventListener('pointermove',e=>{if(!at)return;const r=panel.getBoundingClientRect();
    Object.assign(panel.style,{transform:'none',left:clamp(e.clientX-at.x,0,innerWidth-r.width)+'px',top:clamp(e.clientY-at.y,0,innerHeight-40)+'px'})});
  const drop=()=>{at=null};bar.addEventListener('pointerup',drop);bar.addEventListener('pointercancel',drop);
}

Object.assign(MOVES,{
 ptag:{name:'Pillow Tag Team',dur:1.72,cancel:1.5,anim:'ptag',hang:1,cost:15,invuln:1.9,hits:[],next:{light:'dogstrike'}},
 dogstrike:{name:'Dog Missile',dur:.74,cancel:.58,anim:'dogstrike',hang:1,cost:15,invuln:.7,hits:[],next:{}},
});
const PT_UP=.16,PT_VOL=[.48,.63,.77,.9,1.02,1.13],PT_END=1.42,PT_REACH=132;

const PT_MINE=[PT_VOL[0],PT_VOL[2],PT_VOL[4],PT_END],PT_CATS=[PT_VOL[1],PT_VOL[3],PT_VOL[5],PT_END];
const ptLive=()=>P.state==='attack'&&P.move==='ptag'&&P.tag;

function ptSwing(list){const h=list.find(h=>P.mt<h+.07)??list[list.length-1];return clamp(PW_HIT+(P.mt-h),0,.34)}

function ptTargets(){
  const near=e=>!e.dead&&e.spawnT<=0&&G.enemies.includes(e);
  let q=P.pillowFoe&&near(P.pillowFoe)&&Math.abs(P.pillowFoe.x-P.x)<430&&Math.abs(P.pillowFoe.y-P.y)<330?P.pillowFoe:nearestEnemy(430,360,e=>!e.d.prop);
  if(!q||q.d.prop)return[];
  if(q.d.boss)return[q];

  const smacked=e=>G.time-(e.pillowed??-9)<3.2&&Math.abs(e.x-P.x)<620;
  const more=G.enemies.filter(e=>e!==q&&near(e)&&!e.d.boss&&!e.d.prop&&inReach(e)&&Math.abs(e.y-q.y)<260&&(smacked(e)||Math.abs(e.x-q.x)<190||Math.abs(e.x-P.x)<190))
    .sort((a,b)=>Math.abs(a.x-q.x)-Math.abs(b.x-q.x)).slice(0,4);
  return[q,...more];
}
function ptBegin(){
  const list=ptTargets(),q=list[0],boss=!!(q&&q.d.boss),side=q?(Math.sign(q.x-P.x)||P.face):P.face;
  const base=surfaceAt(P.x,P.y).y,reach=boss?q.w/2+64:PT_REACH,mid=base-188;
  const cx=boss?q.x:clamp(q?q.x:P.x+side*90,reach+34,Math.max(reach+34,G.area.w-reach-34));
  G.summons=G.summons.filter(s=>s.id!=='catpillow');
  P.face=side;
  P.tag={side,boss,base,mid,cx,reach,list:list.map((e,i)=>({e,i,x0:e.x,y0:e.y,ox:i?((i+1)%3-1)*34:0,oy:i?(i%2?-30:24):0})),
    from:{x:P.x,y:P.y},cat:{x:q?q.x+side*(q.w/2+52):P.x+side*180,y:Math.min(base-62,q?q.y-q.h/2:base-90)},cx0:0,cy0:0,hit:-1};
  P.tag.cx0=P.tag.cat.x;P.tag.cy0=P.tag.cat.y;P.tagFoes=list;
  sfx('meow');stars(P.tag.cat.x,P.tag.cat.y,8,'#fff');
}
const ptAlive=T=>T.list.filter(o=>!o.e.dead&&G.enemies.includes(o.e));

function ptBallX(T,t){
  const a=T.cx-T.side*52,b=T.cx+T.side*52;
  if(t<PT_VOL[0])return lerp(T.cx,a,ease(clamp((t-.3)/(PT_VOL[0]-.3),0,1)));
  for(let n=0;n<6;n++){const t0=PT_VOL[n],t1=n<5?PT_VOL[n+1]:PT_END;if(t<t1){const u=clamp((t-t0)/(t1-t0),0,1),from=n%2?b:a,to=n===5?T.cx:n%2?a:b;return lerp(from,to,1-(1-u)*(1-u))}}
  return T.cx;
}
function ptHit(e,o){hitEnemy(e,Object.assign({kx:0,ky:0,stun:1.4,stop:.045,snd:'pillow',id:'ptag'},o));if(!e.dead&&!e.d.boss)e.juggle=Math.min(e.juggle,3)}
function ptUpdate(old){
  if(!P.tag||old===0)ptBegin();
  const T=P.tag,t=P.mt,s=T.side,at=v=>old<v&&t>=v;

  const u=ease(clamp((t-PT_UP-.02)/.24,0,1)),hx=clamp(T.cx-s*T.reach,30,G.area.w-30),catX=clamp(T.cx+s*T.reach,30,G.area.w-30);
  const lunge=list=>{const h=list.find(h=>t<h+.1);return h===undefined?0:Math.max(0,1-Math.abs(t-h)/.1)};
  if(t<1.5){
    P.x=lerp(T.from.x,hx,u)+s*lunge(PT_MINE)*20;P.y=lerp(T.from.y,Math.min(T.base-4,T.mid+56),u)+(u>=1?Math.sin(t*14)*4:0);
    P.vx=0;P.vy=0;P.ground=false;P.face=s;
  }else if(old<1.5){P.vy=-240;P.vx=-s*60}
  const c=T.cat;c.x=lerp(T.cx0,catX,u)-s*lunge(PT_CATS)*20;c.y=lerp(T.cy0,T.mid+4,u)+(u>=1?Math.sin(t*14+Math.PI)*4:0);
  if(!ptAlive(T).length&&t>PT_UP+.1&&t<1.18){P.mt=Math.max(P.mt,1.18)}

  if(at(PT_UP)){
    sfx('bigswish');fx({k:'slash',x:P.x+s*26,y:P.y-62,a0:1.6,a1:-1.6,r:122,col:'#fff',sy:1,face:s,life:.26});
    let n=0;for(const o of ptAlive(T)){const e=o.e;o.x0=e.x;o.y0=e.y;ptHit(e,{dmg:8,ky:T.boss?0:-560,launch:1,big:1,stop:.1});feathers(e.x,e.y-e.h*.55,s,8);n++}
    if(n){word(T.cx,T.base-262,'UP YOU GO','#fff',28);shake=Math.max(shake,12)}
  }

  if(!T.boss&&t>PT_UP&&t<PT_END){
    const bx=ptBallX(T,t),rise=ease(clamp((t-PT_UP)/.26,0,1));
    for(const o of ptAlive(T)){const e=o.e,ty=Math.min(T.base-26,T.mid+e.h/2+o.oy),tx=clamp(bx+o.ox,24,G.area.w-24);
      hold(e);e.stun=Math.max(e.stun,1.1);
      if(rise<1){e.x=lerp(o.x0,tx,rise);e.y=lerp(o.y0,ty,rise)}else{e.x=tx;e.y=ty-Math.abs(Math.sin(t*23+o.i))*7;
        if(Math.random()<.18)fx({k:'twinkle',x:e.x+R(-20,20),y:e.y-e.h/2+R(-20,20),vx:0,vy:0,r:R(4,9),col:PAL[Math.floor(R(0,5))],life:.24})}}
  }

  for(let n=0;n<6;n++){if(!at(PT_VOL[n]))continue;
    const mine=n%2===0,dir=mine?s:-s,from=mine?{x:P.x,y:P.y-62}:{x:c.x,y:c.y};
    sfx('swish',1+n*.09);fx({k:'slash',x:from.x+dir*30,y:from.y,a0:-1.9,a1:.9,r:96,col:mine?'#ffd0ee':'#cfffff',sy:.8,face:dir,life:.2});
    const got=ptAlive(T);for(const o of got)ptHit(o.e,{dmg:5,stop:.055,big:n>3?1:0});
    if(got.length){const hxx=from.x+dir*(T.boss?T.reach-T.list[0].e.w/2+20:72),hy=T.mid;feathers(hxx,hy,dir,7);spark(hxx,hy,n>3);shake=Math.max(shake,6+n);
      word(from.x-dir*18,from.y-(mine?104:88)-(n>>1)*8,mine?['FWUMP','AGAIN','AND AGAIN'][n/2]:['MRRP','MEW!','MRRROW!'][(n-1)/2],mine?'#ffe56b':'#9ff6ff',26+n*3);if(!mine)sfx('meow',1+n*.07)}
  }

  if(at(PT_END)){
    sfx('bigswish');sfx('heavy');
    for(const[x,y,d]of[[P.x,P.y-62,s],[c.x,c.y,-s]])fx({k:'slash',x:x+d*30,y,a0:-2.4,a1:1.2,r:128,col:'#ffe56b',sy:.95,face:d,life:.28});
    const got=ptAlive(T);for(const o of got){ptHit(o.e,{dmg:18,kx:s*(T.boss?0:300),ky:T.boss?0:-400,launch:1,big:1,chase:1,stun:2.1,stop:.2});feathers(o.e.x,o.e.y-o.e.h/2,s,12)}
    if(got.length){word(T.cx,T.mid-110,'BEDTIME!','#ffe56b',52);flash=.22;flashCol='#fff';shake=Math.max(shake,19);fx({k:'ring',x:T.cx,y:T.mid,r:170,col:'#fff',life:.38});bonus('TAG TEAM',600,16)}
  }
  if(at(PT_END+.1)&&P.meter>=MOVES.dogstrike.cost&&ptAlive(T).length)word(P.x-s*20,P.y+34,'LIGHT: DOG MISSILE','#e6dcff',22);
  if(old<MOVES.ptag.cancel&&t>=MOVES.ptag.cancel){P.airUsed={};P.airDash=1;P.jumps=1}
}

const DOGS=[],DS_THROW=.38;
function dogThrow(){
  DOGS.push({area:G.area,t:0,x:P.x+P.face*48,y:P.y-100,vx:P.face*70,vy:-920,a:0,dir:P.face,foes:(P.tagFoes||[]).slice(),aim:null,speed:420});
  sfx('whip');sfx('launch',1.3);fx({k:'ring',x:P.x+P.face*40,y:P.y-100,r:56,col:'#e6dcff',life:.28});word(P.x,P.y-182,'FETCH!','#e6dcff',34);P.vy=-180;
}

function dogAim(d){
  const ok=e=>!e.dead&&e.spawnT<=0&&G.enemies.includes(e);
  let list=d.foes.filter(ok);if(!list.length){const q=nearestTo(d.x,900);list=q?[q]:[]}
  if(!list.length)return null;
  return list.reduce((best,e)=>{const n=list.filter(o=>Math.abs(o.x-e.x)<220).length;return!best||n>best.n?{e,n}:best},null).e;
}
function dogBoom(d,x,y){
  d.done=true;sfx('boom');sfx('boom',.7);sfx('porcelain');shake=Math.max(shake,24);hitstop=Math.max(hitstop,.2);slowmo=Math.max(slowmo,.35);flash=.55;flashCol='#efe6ff';glitch=Math.max(glitch,.2);
  const got=new Set();areaHit(got,x,y,400,340,{dmg:36,kx:190,radial:1,ky:-900,stun:1.9,stop:.12,id:'dogstrike'});

  for(const e of d.foes)if(!got.has(e)&&!e.dead&&G.enemies.includes(e)&&Math.hypot(e.x-x,(e.y-e.h/2)-y)<330)hitEnemy(e,{dmg:36,kx:(e.x>=x?1:-1)*190,ky:-900,launch:1,big:1,stun:1.9,stop:.1,snd:'heavy',id:'dogstrike'});
  fx({k:'burst',x,y,r:185,rot:R(0,TAU),life:.4,col:'#d8c2ff'});fx({k:'burst',x,y,r:110,rot:R(0,TAU),life:.3,col:'#fff'});
  for(const[r,col,l]of[[300,'#e6dcff',.5],[215,'#fff',.4],[125,'#c9a8ff',.32]])fx({k:'ring',x,y,r,col,life:l});
  for(let i=0;i<(GFX.fast?26:52);i++){const a=R(0,TAU),v=R(140,760);fx({k:'shard',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-160,r:R(5,15),rot:R(0,TAU),vr:R(-15,15),col:['#c9a8ff','#e6dcff','#a8c8ff','#fff'][i%4],life:R(.4,1)})}
  stars(x,y,18,'#fff');word(x,y-104,'POP!!','#fff',72);
}
function dogStep(d,dt){
  d.t+=dt;
  if(d.t<.34){
    d.vy+=2100*dt;d.x+=d.vx*dt;d.y=Math.max(86-(G.camY||0),d.y+d.vy*dt);d.a+=dt*17*d.dir;
  }else if(d.t<.5){
    if(!d.aim){d.aim=dogAim(d);sfx('ping',1.4);if(d.aim)d.dir=d.aim.x>=d.x?1:-1}
    const q=d.aim,tx=q?q.x:d.x+d.dir*220,ty=q?q.y-q.h/2:FLOOR-30,want=Math.atan2(ty-d.y,tx-d.x);
    d.a+=Math.atan2(Math.sin(want-d.a),Math.cos(want-d.a))*Math.min(1,dt*30);d.y+=Math.sin(d.t*60)*1.2;
  }else{
    if(d.aim&&(d.aim.dead||!G.enemies.includes(d.aim)))d.aim=dogAim(d);
    const q=d.aim;
    if(!d.go){d.go=1;sfx('rev',1.9);sfx('bigswish')}
    if(q){d.tx=q.x;d.ty=q.y-q.h/2}else if(d.tx===undefined){d.tx=clamp(d.x+d.dir*260,30,G.area.w-30);d.ty=surfaceAt(d.tx,d.y).y-30}
    const dx=d.tx-d.x,dy=d.ty-d.y,gap=Math.hypot(dx,dy);d.speed=Math.min(1900,d.speed+4200*dt);d.a=Math.atan2(dy,dx);
    const step=d.speed*dt;
    fx({k:'puff',x:d.x-Math.cos(d.a)*40+R(-8,8),y:d.y-Math.sin(d.a)*40+R(-8,8),vx:R(-30,30),vy:R(-30,30),r:R(7,14),life:.32});
    fx({k:'line',x:d.x,y:d.y,x2:d.x-Math.cos(d.a)*R(80,150),y2:d.y-Math.sin(d.a)*R(80,150),w:R(4,9),col:PAL[Math.floor(R(0,5))],life:.16});
    if(gap<=step+34||d.t>2.2){dogBoom(d,gap<=step+34?d.tx:d.x,gap<=step+34?d.ty:d.y);return}
    d.x+=dx/gap*step;d.y+=dy/gap*step;
  }
}
function drawDogs(){
  for(const d of DOGS){const i=IMG.balloonDog;if(!i||!i.width||d.area!==G.area)continue;
    const spin=d.t<.34,w=92+Math.min(1,d.t/.5)*40,flip=Math.cos(d.a)>=0?-1:1;
    X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.35;X.drawImage(glowDot('#cdb4ff'),d.x-w*.8,d.y-w*.8,w*1.6,w*1.6);X.restore();
    spr('balloonDog',d.x,d.y,w,spin?d.a:flip<0?clamp(Math.atan2(Math.sin(d.a),Math.cos(d.a)),-1.35,1.35):clamp(Math.atan2(Math.sin(d.a),-Math.cos(d.a)),-1.35,1.35)*-1,flip,1,1);

    if(d.t>.36&&d.aim&&!d.aim.dead){const q=d.aim,y=q.y-q.h/2,r=34+Math.max(0,.6-d.t)*150;X.save();X.strokeStyle='#ff4d8d';X.lineWidth=3;X.setLineDash([12,9]);X.lineDashOffset=-G.time*90;X.beginPath();X.arc(q.x,y,r,0,TAU);X.stroke();X.restore()}
  }
}

const _ptPlayer=updatePlayer;updatePlayer=function(dt){
  const was=P.state==='attack'?P.move:null,wasAt=was?P.mt:0,at0=P.moveAt;
  _ptPlayer(dt);
  if(P.state==='attack'&&(P.move==='ptag'||P.move==='dogstrike')){
    const old=was===P.move&&at0===P.moveAt?wasAt:0;
    if(P.move==='ptag')ptUpdate(old);
    else{const t=P.mt,at=v=>old<v&&t>=v;P.vx*=.8;if(!P.ground)P.vy=Math.min(P.vy,t<DS_THROW?0:60);
      if(at(.02)||at(.1))sfx('grow');if(at(.2)||at(.25))sfx('scratch');if(at(.3)){sfx('full');stars(P.x+P.face*60,P.y-66,8,'#e6dcff')}
      if(old===0){const q=dogAim({x:P.x,foes:(P.tagFoes||[])});if(q&&Math.abs(q.x-P.x)>10)P.face=q.x>P.x?1:-1}
      if(at(DS_THROW))dogThrow()}
  }

  if(P.state==='attack'&&P.move==='dogstrike'||DOGS.length){
    for(const e of P.tagFoes||[]){if(e.dead||e.d.boss||e.d.prop||!G.enemies.includes(e))continue;
      e.vx*=Math.pow(.004,dt);e.stun=Math.max(e.stun,.35);
      if(e.vy<0)e.vy*=Math.pow(.002,dt);else e.vy=Math.min(e.vy,90);
      const top=(P.tag?P.tag.base:FLOOR)-150;if(e.y<top){e.y=lerp(e.y,top,1-Math.pow(.001,dt));e.vy=Math.max(e.vy,0)}
      const edge=clamp(e.x,P.x-290,P.x+290);if(edge!==e.x)e.x=clamp(lerp(e.x,edge,1-Math.pow(.001,dt)),24,G.area.w-24)}
  }
  for(const d of [...DOGS]){if(d.area!==G.area||P.state==='dead'){DOGS.splice(DOGS.indexOf(d),1);continue}dogStep(d,dt);if(d.done)DOGS.splice(DOGS.indexOf(d),1)}
};
const _ptPillow=pillowHit;pillowHit=function(e){e.pillowed=G.time;_ptPillow(e)};

const ptAfter=(id,gap)=>P.state==='attack'&&P.move===id||P.state==='free'&&P.last&&P.last.id===id&&G.time-P.last.at<gap;
const _ptSpecial=specialMotion;specialMotion=function(chain){
  if(ptAfter('pfight',.42)&&(isDown('up')||IN.dirs.some(e=>e.d==='up'&&G.time-e.t<.45))){IN.dirs.length=0;return'ptag'}
  return _ptSpecial(chain);
};

const _ptOpen=chooseOpener;chooseOpener=function(btn){
  if(btn==='light'&&ptAfter('ptag',.6)&&P.meter>=MOVES.dogstrike.cost){IN.dirs.length=0;return'dogstrike'}
  return _ptOpen(btn);
};
chooseOpener.peek=_ptOpen.peek;
const _ptStart=startMove;startMove=function(id){
  if((id==='ptag'||id==='dogstrike')&&P.meter<MOVES[id].cost){word(P.x,P.y-150,'NEED MORE SIGNAL','#ff8a8a',20);sfx('error');P.buf=null;return}
  return _ptStart(id);
};

const _ptPose=pose8;pose8=function(o,m,t){
  if(m.anim==='ptag'){
    if(t<PT_UP+.14){
      const w=ease(clamp(t/.1,0,1)),k=ease(clamp((t-.11)/.09,0,1));
      o.hf=[lerp(lerp(43,18,w),60,k),lerp(lerp(-48,-14,w),-128,k),lerp(.9*w,-1.3,k),1+.25*k];o.hb=[lerp(-48,-40,w),lerp(-46,-30,w)-70*k,.6-1.2*k,1];o.tv[2]=.22*w-.42*k;o.tv[1]+=10*w*(1-k)-8*k;
    }else _ptPose(o,{anim:'pillow'},ptSwing(PT_MINE));
    if(t>.2&&t<1.5){o.sf=[o.sf[0]-6,o.sf[1]-8,.35,1];o.sb=[o.sb[0]+4,o.sb[1]-12,-.3,1]}
    return true;
  }
  if(m.anim==='dogstrike'){
    if(t<.2){const b=Math.sin(t*44);o.hf=[64,-54,-.5,1.1];o.hb=[34,-40,.7,1.05];o.tv=[b*2.5,-66,-.07-.05*b,1+.05*Math.max(0,-b)]}
    else if(t<.31){const a=t*60;o.hf=[66+Math.cos(a)*20,-58+Math.sin(a)*18,Math.sin(a),1.3];o.hb=[52-Math.cos(a)*20,-56-Math.sin(a)*18,-Math.sin(a),1.2];o.tv[2]=.1}
    else{const k=ease(clamp((t-.34)/.07,0,1)),r=clamp((t-.54)/.18,0,1);
      o.hf=[lerp(lerp(52,40,k),43,r),lerp(lerp(-30,-148,k),-48,r),lerp(lerp(.6,-1.5,k),0,r),1.3];o.hb=[-46,-58+20*k*(1-r),.7,1];o.tv[2]=lerp(lerp(.2,-.3,k),0,r)}
    return true;
  }
  return _ptPose(o,m,t);
};
const _ptBalloon=drawBalloon;drawBalloon=function(o){
  _ptBalloon(o);
  if(P.move==='ptag'&&P.state==='attack'){
    const t=P.mt,al=clamp((1.62-t)/.12,0,1);if(al<=0)return;
    if(t<PT_UP+.12){const w=ease(clamp(t/.1,0,1)),k=ease(clamp((t-.11)/.09,0,1)),a=lerp(lerp(-.3,2.1,w),-1.75,k);spr('pillow',6+Math.cos(a)*68,-66+Math.sin(a)*68,96*ease(clamp(t/.06,0,1))+1,a*.8+.25,1,1,al)}
    else pillowArc(6,-66,ptSwing(PT_MINE),70,al);
  }
  if(P.move==='dogstrike'&&P.state==='attack'&&P.mt<DS_THROW){
    const t=P.mt,x=o.hf[0]-18,y=o.hf[1]-6;
    if(t<.2){const g=ease(clamp(t/.19,0,1));spr('orbSoft',o.tv[0]+42+g*18,o.tv[1]+4,9+50*g,Math.sin(t*60)*.06,1,1)}
    else if(t<.3){const k=Math.floor((t-.2)/.033),a=[[1.55,.55],[.6,1.45],[1.35,.7]][k%3];spr('orbSoft',o.tv[0]+60+R(-3,3),o.tv[1]+4+R(-3,3),48,(k%2?1:-1)*.45,a[0],a[1])}
    else{const g=ease(clamp((t-.3)/.06,0,1));spr('balloonDog',x+20,y,40+48*g,0,-1,1)}
  }
};

function drawTagCat(){
  const T=P.tag,c=T.cat,t=P.mt,al=clamp(t/.07,0,1)*clamp((1.66-t)/.16,0,1),face=-T.side;if(al<=0)return;
  const pt=ptSwing(PT_CATS),tw=ease(clamp(pt/.16,0,1)),sw=ease(clamp((pt-.17)/.07,0,1)),lean=(-.34*tw+.8*sw)*face;
  spr('cat',c.x,c.y,68,lean,face,1,al);
  X.save();X.translate(c.x+face*8,c.y-4);X.scale(face,1);pillowArc(0,0,pt,64,al);X.restore();
}
const _ptDraw=drawPlayer;drawPlayer=function(){if(ptLive())drawTagCat();_ptDraw();drawDogs()};

MOTION_MOVES.push('ptag','dogstrike');
{const mine=COMBO_LIST[0][1],i=mine.findIndex(c=>c.id==='pillowfight');
 const tag=[Tap('F'),Tap('D'),Tap('F'),Sp('pillow'),L_('pfight','B'),Hit('ptag','special','U')];
 for(const g of COMBO_LIST)for(const c of g[1])c.fresh=0;
 mine.splice(i+1,0,
  CB('pillowtag','Pillow Tag Team',tag,'smack them up, then you and The Cat rally them, 3 hits each. 15 signal. chaseable',{motion:1,fresh:1}),
  CB('dogmissile','Dog Missile',[...tag,L_('dogstrike')],'LIGHT after the tag team: throw a balloon dog up and it dives on them. 15 signal',{motion:1,fresh:1}));
 COMBOS.length=0;COMBOS.push(...COMBO_LIST.flatMap(g=>g[1]));}

Object.assign(MOVES,{
 stampede:{name:'PET STAMPEDE',dur:.9,cancel:.74,anim:'ultcall',special:1,hits:[],next:{},cost:100,invuln:1.5},
 weather:{name:'WEATHER REPORT',dur:.8,cancel:.64,anim:'ultsky',special:1,hits:[],next:{},cost:100,invuln:1.1},
 road:{name:'ROAD ACCIDENT',dur:3,cancel:2.82,anim:'road',hits:[],next:{},cost:100},
});
const ULTS=[
 {id:'moon',name:'Blue Moon',icon:'moon',say:'The moon comes down on everyone nearby.',good:'quick and simple'},
 {id:'stampede',name:'Pet Stampede',icon:'teddy',say:'Cats, plushies and animals charge in from behind you and trample what is ahead.',good:'crowds on your floor. misses anyone in the air or up higher'},
 {id:'weather',name:'Weather Report',icon:'cloud',say:'A cloud follows every enemy near you for 6 seconds. Their rain hurts anyone under it.',good:'group them up: up to 4 clouds stack on one enemy'},
 {id:'road',name:'Road Accident',icon:'cone',say:'The cone grows, and slowly tips. One enormous hit on everything in front.',good:'bosses. a hit while it grows stops it (half your signal back)'}
];
const ULT_IDS=new Set(ULTS.map(u=>u.id));
const ULT={cur:'moon'};
try{const v=localStorage.getItem('lh-ult');if(ULT_IDS.has(v))ULT.cur=v}catch(_){}
const ultInfo=()=>ULTS.find(u=>u.id===ULT.cur);

function ultGuide(){
  const c=COMBOS.find(c=>c.id==='moon'),u=ultInfo();if(!c)return;
  c.name=u.name+' (your ult)';c.note='needs full signal. swap it in ults.cfg';c.steps[c.steps.length-1].move=u.id;
}
function ultSet(id){if(!ULT_IDS.has(id))return;ULT.cur=id;try{localStorage.setItem('lh-ult',id)}catch(_){}ultGuide();if(GD.c&&GD.c.id==='moon')pinCombo('moon')}

const ultLocked=()=>G.mode!=='title'&&!G.training;
const grounded=(e,fl)=>!e.air&&Math.abs(fl-e.y)<46;
const ultFoe=e=>!e.dead&&e.spawnT<=0&&!(e.ghost>0);

const HERD=[['cat',46,1,30],['teddy',72,1,44],['ghorse',122,1,30],['plush',64,1,48],['balloonDog',82,-1,40],['kHorse',132,-1,26],['duck',58,-1,40],['teddyW',66,1,46],
 ['lion',112,-1,14],['cat',54,1,40],['bunny',48,1,62],['wfrog',62,-1,70],['flamingo',96,-1,30],['wteddy',62,1,44],['balloondog',70,-1,52],['dove',86,-1,16]];
const STAMP={on:null};
const ST_TIME=1.9,ST_COUNT=46,ST_BACK=180,ST_AHEAD=760;
function stampedeStart(){
  const fl=surfaceAt(P.x,P.y).y;
  STAMP.on={area:G.area,t:0,n:0,dir:P.face,cx:P.x,floor:fl,list:[],cd:new Map(),hits:0,thud:0};
  sfx('meow',.8);sfx('bigswish',.7);word(P.x,P.y-205,'EVERYBODY, GO!','#ffe56b',30);
}
function stampedeStep(S,dt){
  S.t+=dt;
  const want=Math.min(ST_COUNT,Math.floor(S.t/ST_TIME*ST_COUNT)+1);
  while(S.n<want){
    const[k,w,face,hop]=HERD[S.n%HERD.length],big=R(.9,1.18),lane=S.n%3;
    S.list.push({k,w:w*big,face,hop:hop*R(.7,1.2),x:S.cx-S.dir*(Math.max(560,W*.72)+R(0,120)),v:R(1000,1340),ph:R(0,3.14),rate:R(9,14),lane});S.n++;
    if(S.n%6===0)sfx('meow',R(.8,1.5));
  }
  let near=false;
  for(const a of S.list){
    a.x+=S.dir*a.v*dt;a.ph+=a.rate*dt;
    const rel=(a.x-S.cx)*S.dir;if(rel<-ST_BACK||rel>ST_AHEAD)continue;near=true;
    if(Math.random()<dt*7)dust(a.x-S.dir*30,S.floor,1);
    for(const e of G.enemies){
      if(!ultFoe(e)||e.d.prop||!grounded(e,S.floor)||Math.abs(e.x-a.x)>e.w/2+a.w*.28||G.time<(S.cd.get(e)||0))continue;
      S.cd.set(e,G.time+.105);S.hits++;

      hitEnemy(e,{dmg:11,kx:S.dir*36,ky:0,stun:.42,stop:.008,snd:S.hits%3?'hit':'heavy',id:'stampede'});
      fx({k:'burst',x:e.x+R(-22,22),y:e.y-R(10,Math.min(90,e.h)),r:R(22,40),rot:R(0,TAU),life:.18,col:PAL[S.hits%5]});
    }
  }
  if(near){shake=Math.max(shake,6);S.thud-=dt;if(S.thud<=0){S.thud=.11;sfx('heavy',R(.45,.65))}}
  if(S.n>=ST_COUNT&&S.list.every(a=>(a.x-S.cx)*S.dir>Math.max(ST_AHEAD,W)+200))STAMP.on=null;
}
function drawHerd(front){
  const S=STAMP.on;if(!S||S.area!==G.area)return;
  for(const a of S.list){
    if((a.lane===2)!==front)continue;
    if(Math.abs(a.x-G.cam-W/2)>W*.5+200)continue;
    const i=IMG[a.k];if(!i||!i.width)continue;
    const h=a.w*i.height/i.width,up=Math.abs(Math.sin(a.ph))*a.hop+(a.k==='dove'?54:0),y=S.floor+(a.lane-1)*7-h/2-up+3;
    const lean=S.dir*(Math.cos(a.ph*2)*.12+.06),flip=a.face===S.dir?1:-1;
    if(!GFX.fast)spr(a.k,a.x-S.dir*38,y,a.w,lean,flip,1,.2);
    spr(a.k,a.x,y,a.w,lean,flip,1,1);
  }
}

const RAIN={on:null};
const WX_TIME=6,WX_TICK=.3,WX_DMG=5,WX_CAP=4,WX_HALF=66,WX_RANGE=640;
const wxTargets=()=>G.enemies.filter(e=>ultFoe(e)&&!e.d.prop&&Math.abs(e.x-P.x)<WX_RANGE&&inReach(e));
const wxHigh=e=>Math.max(e.y-e.h-84,44-(G.camY||0));
function weatherStart(){
  RAIN.on={area:G.area,t:0,tick:.25,n:0,clouds:wxTargets().map((e,i)=>({e,x:e.x,y:wxHigh(e),t:-i*.07,gone:0,seed:R(0,9)})),seen:new Set(),bolt:0};
  sfx('splash',.7);sfx('heavy',.4);word(P.x,P.y-205,'CHANCE OF RAIN: 100%','#bcd8ff',28);
}

function rainHurt(e,dmg){
  if(e.type==='wisdom')dmg=Math.max(1,dmg*WT.mult[wtPopped(e)]);
  e.hp-=dmg;e.flashT=Math.max(e.flashT,.04);e.wet=(e.wet||0)+dmg;
  if(e.hp<=0&&e.type!=='dummy'){wxNumber(e,e.wetN||1);G.combo++;G.comboT=2.2;killEnemy(e)}
}
function wxNumber(e,n){
  if(!e.wet)return;
  fx({k:'word',x:e.x+R(-22,22),y:e.y-e.h-2,s:''+Math.round(e.wet),col:['#cfe4ff','#cfe4ff','#9ff6ff','#ffe56b','#ff9ee6'][n]||'#cfe4ff',size:17+n*3,life:.5});e.wet=0;
}
function wxCover(C,e){let n=0;for(const c of C)if(c.t>0&&e.y>c.y+20&&Math.abs(e.x-c.x)<WX_HALF+e.w*.3)n++;return n}
function weatherStep(S,dt){
  S.t+=dt;S.tick-=dt;S.bolt-=dt;
  for(const c of S.clouds){
    c.t+=dt;
    if(!c.gone&&(c.e.dead||!G.enemies.includes(c.e)||S.t>WX_TIME))c.gone=.001;
    if(c.gone){c.gone+=dt;continue}
    const k=1-Math.pow(.002,dt);c.x=lerp(c.x,c.e.x,k);c.y=lerp(c.y,wxHigh(c.e),k);
  }

  S.clouds=S.clouds.filter(c=>c.gone<(S.t>WX_TIME?.4:1.1));
  if(S.tick<=0){
    S.tick+=WX_TICK;S.n++;let wet=0;const live=S.clouds.filter(c=>c.gone<.9);
    for(const e of [...G.enemies]){
      if(!ultFoe(e)||e.d.prop)continue;
      const n=Math.min(WX_CAP,wxCover(live,e));if(!n){wxNumber(e,e.wetN||1);continue}
      wet++;e.wetN=n;e.poiseT=Math.max(e.poiseT||0,.4);
      rainHurt(e,WX_DMG*n);
      for(let i=0;i<Math.min(3,n);i++)fx({k:'twinkle',x:e.x+R(-e.w*.4,e.w*.4),y:e.y-e.h+R(0,24),vx:R(-60,60),vy:-R(40,140),r:R(3,6),col:'#cfe4ff',life:.25});
      if(!e.dead&&S.n%2===0){wxNumber(e,n);G.combo++;G.comboT=2.2;G.best=Math.max(G.best,G.combo);style(1.6+n,'weather')}
      if(n>=3&&!S.seen.has(e)){S.seen.add(e);word(e.x,e.y-e.h-104,n>=WX_CAP?'DOWNPOUR ×4':'DOWNPOUR ×3','#ffe56b',30);S.bolt=.16;S.bx=e.x;S.by=e.y;sfx('heavy',.5);shake=Math.max(shake,9);bonus('DOWNPOUR',500,12,2)}
    }
    if(wet&&S.n%3===0)sfx('drip',R(.7,1.3));
    if(wet>0&&S.n%9===0)sfx('splash',R(1.1,1.5));
  }
  if(S.t>WX_TIME&&!S.clouds.length)RAIN.on=null;
}
function drawWeather(){
  const S=RAIN.on;if(!S||S.area!==G.area)return;
  const live=S.clouds.filter(c=>c.t>0);

  X.save();X.lineCap='round';
  for(const c of live){
    const al=c.gone?clamp(1-c.gone/1.1,0,1):clamp(c.t/.25,0,1),foot=surfaceAt(c.x,c.y).y,len=Math.max(60,foot-c.y-8),drops=GFX.fast?13:24;
    for(const[col,wd,off]of[['#35487f',4,0],['#d6ecff',1.8,-1]]){
      X.strokeStyle=col;X.lineWidth=wd;X.globalAlpha=al*(off?.95:.55);X.beginPath();
      for(let i=0;i<drops;i++){const p=(G.time*(2.1+(i%4)*.24)+i*.6180339+c.seed)%1,x=c.x+(((i*.754877+c.seed)%1)-.5)*WX_HALF*1.9-p*14,y=c.y+14+p*len,l=Math.min(24,foot-y);if(l<3)continue;X.moveTo(x+off,y);X.lineTo(x+off-3,y+l)}
      X.stroke();
    }
    X.globalAlpha=al*.35;X.strokeStyle='#d6ecff';X.lineWidth=2;for(let i=0;i<3;i++){const p=(G.time*2.4+i/3+c.seed)%1;X.beginPath();X.ellipse(c.x+((i-1)*40),foot+2,4+p*16,1+p*4,0,0,TAU);X.stroke()}
  }
  X.restore();
  for(const c of live){
    const i=IMG.cloud;if(!i||!i.width)continue;
    const grow=ease(clamp(c.t/.3,0,1)),fade=c.gone?clamp(1-c.gone/1.1,0,1):1,w=150*(.3+.7*grow),h=w*i.height/i.width,y=c.y+Math.sin(G.time*2.6+c.seed)*3;
    spr('cloud',c.x,y,w,0,c.seed>4.5?-1:1,1,fade);
    X.save();X.globalAlpha=.55*fade;X.drawImage(tinted('cloud','#27335e'),c.x-w/2,y-h/2,w,h);X.restore();
  }
  if(S.bolt>0){X.save();X.strokeStyle='#fff7b8';X.lineWidth=4;X.lineJoin='miter';X.beginPath();let x=S.bx,y=S.by-190;X.moveTo(x,y);while(y<S.by-20){y+=30;x=S.bx+R(-18,18);X.lineTo(x,y)}X.stroke();X.lineWidth=1.5;X.strokeStyle='#fff';X.stroke();X.restore()}
}

const RD={grow:1.05,commit:1.2,hit:2.3,lift:2.65,H:362,reach:470};
const roadLive=()=>P.state==='attack'&&P.move==='road';
function roadShape(){
  const t=P.mt,g=ease(clamp(t/RD.grow,0,1)),back=clamp((t-RD.lift)/(MOVES.road.dur-RD.lift),0,1),size=back?1-ease(back):g;
  const u=clamp((t-RD.commit)/(RD.hit-RD.commit),0,1),fall=u*u*(.25+.75*u);
  const teeter=t>RD.grow-.1&&t<RD.commit?Math.sin((t-RD.grow+.1)*17)*.045:0;
  return{h:lerp(60,RD.H,size),fall:back?1:fall,teeter,shrink:back};
}
function roadImpact(){
  const R_=P.road,fl=R_.floor,f=P.face;
  sfx('boom',.55);sfx('slam',.6);sfx('porcelain',.6);shake=34;hitstop=Math.max(hitstop,.34);slowmo=Math.max(slowmo,.5);flash=.5;flashCol='#fff';glitch=Math.max(glitch,.5);
  let n=0;
  for(const e of [...G.enemies]){
    if(!ultFoe(e)||!inReach(e))continue;const rel=(e.x-P.x)*f;
    if(rel<-24-e.w/2||rel>RD.reach+e.w/2||e.y<fl-RD.H-10||e.y>fl+46)continue;
    n++;hitEnemy(e,{dmg:280,kx:f*140,ky:900,spike:1,bounce:-520,launch:1,big:1,stun:2.2,stop:0,snd:'heavy',id:'road'});
  }
  for(let x=40;x<=RD.reach;x+=62){dust(P.x+f*x,fl,GFX.fast?3:7);if(x%124<62)fx({k:'ring',x:P.x+f*x,y:fl,r:70+x*.12,flat:1,col:x%248<124?'#fff':'#ff9a3c',life:.45})}
  for(let i=0;i<(GFX.fast?18:40);i++){const x=P.x+f*R(40,RD.reach);fx({k:'shard',x,y:fl-R(0,20),vx:R(-190,190),vy:-R(180,720),r:R(4,13),rot:R(0,TAU),vr:R(-12,12),col:['#4a4458','#8a8498','#ff7a2a','#fff'][i%4],life:R(.5,1.1)})}
  if(n)bonus('PILE UP',n*250,14);
}
function roadUpdate(old){
  const t=P.mt,at=v=>old<v&&t>=v;
  if(!P.road||old===0)P.road={t:0,floor:surfaceAt(P.x,P.y).y,said:0};
  P.road.t=t;P.road.floor=surfaceAt(P.x,P.y).y;
  P.vx*=.7;if(!P.ground)P.vy=Math.max(P.vy,520);
  if(at(.02))sfx('grow',.5);if(at(.34))sfx('grow',.42);if(at(.68))sfx('grow',.36);
  if(t<RD.grow)shake=Math.max(shake,2+t*3);
  if(at(RD.commit)){P.inv=Math.max(P.inv,MOVES.road.dur-RD.commit+.25);sfx('creak');sfx('clank',.45);word(P.x-P.face*70,P.y-150,'no stopping now','#fff',20)}
  if(at(1.75))sfx('creak',.7);if(at(2.06))sfx('whip',.45);
  if(at(RD.hit))roadImpact();
}
function drawRoadCone(){
  const i=IMG.cone;if(!i||!i.width)return;
  const S=roadShape(),h=S.h,w=h*i.width/i.height,b=w*.34,f=P.face,fl=P.road.floor;

  const lift=S.shrink,down=S.fall*(1-lift);
  const px=P.x+f*(lerp(b-3,74,down)),py=lerp(P.y-88,fl+2,Math.pow(down,.7));
  const ang=down*(Math.PI/2+.25)+S.teeter*(1-down)+(P.mt>RD.hit&&P.mt<RD.hit+.18?Math.sin((P.mt-RD.hit)*52)*.04:0);
  const pic=(a,al)=>{X.save();X.translate(px,py);X.scale(f,1);X.rotate(a);spr('cone',-b,-h/2,w,.17,1,1,al);X.restore()};
  if(P.mt>RD.commit+.45&&P.mt<RD.hit&&!GFX.fast){pic(ang-.17,.16);pic(ang-.09,.28)}
  pic(ang,1);
}

function ultReset(){STAMP.on=null;RAIN.on=null;P.road=null}
const _ultStart=startMove;startMove=function(id){
  if(id==='weather'&&!wxTargets().length){word(P.x,P.y-150,'NOBODY TO RAIN ON','#bcd8ff',20);sfx('error');P.buf=null;return}
  const r=_ultStart(id);
  if(id==='road'){P.road=null;CONE_IN_HAND.includes(id)||CONE_IN_HAND.push(id);if(coneAway())recallCone();slowmo=.22;sfx('moon',.5)}
  return r;
};
const _ultOpen=chooseOpener;chooseOpener=function(btn){const r=_ultOpen(btn);return r==='moon'&&!G.trial?ULT.cur:r};
chooseOpener.peek=_ultOpen.peek;

const _ultInput=handleInput;handleInput=function(){
  if(P.state==='attack'&&(P.move==='stampede'||P.move==='weather'||P.move==='road')&&P.mt<MOVES[P.move].cancel-.14){IN.queue.length=0;P.buf=null}
  return _ultInput();
};
const _ultPlayer=updatePlayer;updatePlayer=function(dt){
  const was=P.state==='attack'?P.move:null,wasAt=was?P.mt:0,at0=P.moveAt;
  _ultPlayer(dt);
  if(P.state==='attack'){
    const m=P.move,old=was===m&&at0===P.moveAt?wasAt:0;
    if(m==='stampede'&&old<.3&&P.mt>=.3)stampedeStart();
    if(m==='weather'&&old<.34&&P.mt>=.34)weatherStart();
    if(m==='road')roadUpdate(old);
  }
  if(P.road&&!roadLive()){
    if(P.road.t<RD.commit&&P.state==='hurt'){P.meter=Math.min(100,P.meter+50);word(P.x,P.y-185,'INTERRUPTED. half your signal back','#ff8a8a',22);sfx('error')}
    P.road=null;
  }
  for(const O of[STAMP,RAIN])if(O.on&&(O.on.area!==G.area||P.state==='dead'))O.on=null;
  if(STAMP.on)stampedeStep(STAMP.on,dt);
  if(RAIN.on)weatherStep(RAIN.on,dt);
};

const _ultPose=pose8;pose8=function(o,m,t){
  if(m.anim==='ultcall'){
    const w=ease(clamp(t/.22,0,1)),k=ease(clamp((t-.26)/.12,0,1)),r=ease(clamp((t-.68)/.2,0,1));
    o.hf=[lerp(lerp(lerp(43,-58,w),82,k),43,r),lerp(lerp(lerp(-48,-112,w),-72,k),-48,r),lerp(lerp(-1.2*w,.15,k),0,r),1+.4*w*(1-r)];
    o.tv[2]=lerp(-.2*w,.2,k)*(1-r);o.hb=[-44,-54-14*k*(1-r),.4,1];return true;
  }
  if(m.anim==='ultsky'){
    const w=ease(clamp(t/.28,0,1)),r=ease(clamp((t-.6)/.2,0,1)),u=w*(1-r);
    o.hf=[lerp(43,34,u),lerp(-48,-146,u),-1.5*u,1+.45*u];o.hb=[lerp(-41,-34,u),lerp(-52,-138,u),1.5*u,1+.3*u];o.tv[1]-=8*u;o.tv[2]=-.12*u;return true;
  }
  if(m.anim==='road'){
    const g=ease(clamp(t/.3,0,1)),u=clamp((t-RD.commit)/(RD.hit-RD.commit),0,1),bow=u*u*(1-ease(clamp((t-RD.lift)/.3,0,1))),back=ease(clamp((t-RD.lift)/.3,0,1)),hold=g*(1-back),sh=t<RD.hit?Math.sin(t*46)*2.2*hold:0;
    o.tv=[lerp(0,22,bow)+sh*.4,lerp(-66,-48,bow)+hold*(1-bow)*7,.55*bow,1];
    o.hf=[lerp(43,lerp(50,70,bow),hold),lerp(-48,lerp(-104,-46,bow),hold)+sh,lerp(0,lerp(-1.2,.6,bow),hold),1.1];
    o.hb=[lerp(-41,lerp(-50,-30,bow),hold),lerp(-52,lerp(-102,-60,bow),hold)-sh,lerp(0,lerp(1.2,-.3,bow),hold),1.1];
    o.sf=[24,-12,0,1];o.sb=[-26,-13,0,1];return true;
  }
  return _ultPose(o,m,t);
};
const _ultSummons=drawSummons;drawSummons=function(back){
  if(back&&roadLive()){
    const al=clamp(P.mt/.3,0,1)*clamp((MOVES.road.dur-P.mt)/.4,0,1);
    X.save();X.globalAlpha=.62*al;X.fillStyle='#05040c';X.fillRect(G.cam-500,-1000,W+1000,H+2000);X.restore();
  }
  _ultSummons(back);
  if(back)drawHerd(false);else{drawHerd(true);drawWeather()}
};
const _ultDraw=drawPlayer;drawPlayer=function(){
  _ultDraw();
  if(roadLive()&&P.road){
    drawRoadCone();
    const al=clamp((P.mt-.35)/.35,0,1)*clamp((RD.commit+.5-P.mt)/.35,0,1);
    if(al>0){X.save();X.globalAlpha=al;X.font='38px "VT323",monospace';X.textAlign='center';X.fillStyle='#fff';const x=clamp(P.x-P.face*190,G.cam+150,G.cam+W-150);X.fillText('road accident',x,P.y-190);X.restore()}
  }
};

function ultOptDraw(){
  const lock=ultLocked();
  $('ultnote').textContent=lock?'You can swap between dreams, from the desktop (or any time in the practice room).':'Your ult: ↓ ↓ + HEAVY with a full signal bar. Pick one to carry.';
  $('ultlist').innerHTML=ULTS.map(u=>`<button class="packbtn ultbtn" data-ult="${u.id}" aria-pressed="${ULT.cur===u.id}"${lock?' disabled':''}><span>${ULT.cur===u.id?'● ':''}${u.name}</span><small>${u.say}</small><small class="ultgood">${u.good}</small></button>`).join('');
}
const _ultOptDraw=optDraw;optDraw=function(){_ultOptDraw();ultOptDraw();$('mixname').textContent=OPT.tab==='ult'?'ults.cfg':'options.cfg'};
const _ultSetup=setupOptions;setupOptions=function(){
  _ultSetup();
  $('ultlist').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||ultLocked())return;auInit();sfx('full');ultSet(b.dataset.ult);optDraw();if(G.mode==='pause')render()});
};
MOTION_MOVES.push('stampede','weather','road');
ultGuide();

const G={mode:'title',time:0,areaI:0,area:AREAS[0],enemies:[],shots:[],drops:[],hazards:[],echoes:[],level:0,debris:[],pickups:[],summons:[],bandCd:0,trial:null,wave:0,waveT:1,cam:0,combo:0,comboT:0,best:0,style:0,rank:0,recent:[],kills:0,training:false,deadT:0,won:false,cleared:false,banner:0,moonT:0,run:0,deaths:0,peak:0,touchRecent:-9999};
const RANKS=[[0,'',''],[18,'D','drowsy'],[50,'C','cozy?'],[95,'B','blurry'],[150,'A','awake-ish'],[235,'S','surreal'],[325,'SS','lost in it'],[435,'SSS','DON\'T WAKE UP']];
const STYLE_GAIN=.5;
function style(n,id){
  const rep=G.recent.filter(r=>r===id).length,now=G.time;if(!G.lastUse)G.lastUse={};
  const same=now-(G.lastUse[id]||-9)<.12;
  G.style=Math.min(470,G.style+Math.min(n,11)*STYLE_GAIN*(same?.35:1)*Math.max(.1,1-rep*.17));

  if(G.recent[G.recent.length-1]!==id||now-(G.lastUse[id]||-9)>.4){G.recent.push(id);if(G.recent.length>10)G.recent.shift()}
  G.lastUse[id]=now;
}
const $=id=>document.getElementById(id);

const RS={armed:null,t:0};
function restartReset(){clearTimeout(RS.t);RS.armed=null;for(const id of['restart','deadrestart']){const b=$(id);if(!b)continue;b.textContent=G.endless?'Restart Run':'Restart Level';b.hidden=!!(G.training||G.trial)}}
function restartLevel(){
  restartReset();IN.held={};IN.queue.length=0;IN.dirs.length=0;if(IN.resetPad)IN.resetPad();
  hitstop=0;slowmo=0;shake=0;flash=0;glitch=0;
  if(G.endless){startEndless();return}
  G.nextPin=GD.c?GD.c.id:null;startGame(false,G.level);
}
function restartTap(e){
  const b=e.currentTarget;if(RS.armed===b){restartLevel();return}
  restartReset();RS.armed=b;b.textContent='Tap again to restart';sfx('ui');RS.t=setTimeout(restartReset,3000);
}
function show(id){if(id==='pause'||id==='dead')restartReset();if(IN.resetPad)IN.resetPad();for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;$('touch').classList.toggle('off',G.mode!=='play');$('pausebtn').hidden=G.mode!=='play';if(id==='title'&&typeof iconLayout==='function')iconLayout()}
function loadArea(i,training,custom){
  G.training=!!training;G.areaI=training?0:i;G.area=custom||(training?TRAINING:longArea(G.level,i));G.sub=null;G.cpWave=0;
  Object.assign(G,{echoes:[],junkT:2.5,carT:4,rumbleT:2,boomAt:-9,enemies:[],shots:[],drops:[],hazards:[],debris:[],pickups:[],summons:[],bandCd:0,wave:0,waveT:1.6,cam:0,combo:0,comboT:0,style:0,recent:[],cleared:false,banner:G.area.long&&!training?5:3.4,moonT:0,deadT:0,won:false,winT:0});
  FX=[];GIBS=null;styleReset(false);slowmo=0;AU.ctx&&AU.mus.gain.setTargetAtTime(.34,AU.ctx.currentTime,.2);resetPlayer();IN.queue=[];IN.dirs=[];
  if(training){P.meter=100;G.enemies.push(makeEnemy('dummy',600))}
  if(!training)fgRestore();
  motelEnter();
  setSong(G.area.song);
}
function startGame(training,level=0){
  auInit();sfx('ui');G.endless=null;G.level=level;if(!training)setLastLevel(level);missionReset();pinCombo(G.nextPin||null);G.nextPin=null;G.mode='play';G.run=0;G.deaths=0;G.best=0;G.peak=0;P.meter=0;G.trial=null;styleReset(true);loadArea(0,training);startSplit();G.split=null;show('');
}
function togglePause(){
  if(G.mode==='play'){G.mode='pause';buildMoveList();show('pause')}else if(G.mode==='pause'){G.mode='play';IN.held={};show('')}
}
function spawnWave(){
  const list=G.area.waves[G.wave];
  list.forEach((type,i)=>{
    const side=i%2?1:-1;
    const sx=spotX(i);
    let x=ETYPE[type].boss?G.area.w*.72:sx!==null?sx:P.x+side*(230+Math.floor(i/2)*95+R(-20,20));
    if(x<70||x>G.area.w-70)x=P.x-side*(250+i*60);
    const e=makeEnemy(type,clamp(x,70,G.area.w-70));if(e.d.proc)wonderSetup(e);else e.skin=Math.floor(R(0,24));e.spawnT=.7+i*.18;e.cd=R(.8,1.8)+i*.2;e.counts=true;G.enemies.push(e);
  });
  G.wave++;sfx('wave');
}
function nextArea(){
  if(G.areaI<LEVELS[G.level].areas.length-1){const hp=Math.min(100,P.hp+60),m=P.meter;loadArea(G.areaI+1);startSplit();P.hp=hp;P.meter=m;glitch=.7;sfx('chase')}
}
function update(dt){
  G.time+=dt;
  if(G.banner>0)G.banner-=dt;
  updatePlayer(dt);
  for(const e of G.enemies)stepEnemy(e,dt);
  G.enemies=G.enemies.filter(e=>!e.dead);
  updateSummons(dt);wonderUpdate(dt);
  {const gx=gateAt();if(gx!==null&&P.x>gx-34)P.x=gx-34}
  chaos(dt);
  for(const g of G.echoes)if(g.born===undefined)g.born=G.time+g.t;
  G.echoes=G.echoes.filter(g=>G.time-g.born<.3);
  hazardUpdate(dt);
  for(const s of G.shots){
    s.life-=dt;s.vy+=(s.g||0)*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot=(s.rot||0)+(s.spin||0)*dt;
    if(s.friend){
      if(Math.random()<dt*30)fx({k:'twinkle',x:s.x,y:s.y,vx:0,vy:0,r:7,col:'#9ff6ff',life:.25});
      for(const e of G.enemies){if(e.dead||e.spawnT>0||(s.pierce&&s.pierce.has(e)))continue;if(Math.abs(e.x-s.x)<e.w/2+s.r&&Math.abs(e.y-e.h/2-s.y)<e.h/2+s.r){hitEnemy(e,{dmg:s.dmg,kx:Math.sign(s.vx)*300,ky:-260,stun:.55,stop:.05,big:!s.pierce,launch:1,snd:'hit',id:s.pierce?'hands':'reflect'});if(s.pierce)s.pierce.add(e);else{s.life=0;break}}}
    }else{const ax=Math.abs(P.x-s.x),ay=Math.abs(P.y-58-s.y),touch=ax<24+s.r&&ay<46+s.r,near=ax<48+s.r&&ay<70+s.r;
      const th=s.th||(s.th={});if(threat(th,touch,near,s.dmg,s.x-s.vx))s.life=0;else if(!near)threatEnd(th)}
    if(G.area.solids&&G.area.solids.some(q=>s.x>q.x&&s.x<q.x+q.w&&s.y>q.y&&s.y<q.y+q.h)){s.life=0;dust(s.x,s.y,3)}
    if(s.y>FLOOR+4){s.life=0;dust(s.x,FLOOR,3)}
  }
  G.shots=G.shots.filter(s=>s.life>0&&s.x>-80&&s.x<G.area.w+80);
  for(const d of G.drops){
    d.t+=dt;
    if(d.wait>0){d.wait-=dt;if(d.wait<=0)d.vy=500;continue}
    d.vy+=2300*dt;d.y+=d.vy*dt;
    if(d.foe){const ax=Math.abs(P.x-d.x),ay=Math.abs(P.y-55-d.y),near=ax<d.w*.4+46&&ay<80,th=d.th||(d.th={});
      threat(th,ax<d.w*.4+18&&ay<55,near,d.dmg,d.x);if(!near||d.y>(d.fl??FLOOR)-18)threatEnd(th)}
    else for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;d.seen=d.seen||new Set();if(!d.seen.has(e)&&Math.abs(e.x-d.x)<d.w/2+e.w/2&&Math.abs(e.y-e.h/2-d.y)<e.h/2+46){d.seen.add(e);hitEnemy(e,{dmg:d.dmg,kx:(e.x>d.x?1:-1)*70,ky:900,stun:.9,stop:.12,big:1,spike:1,launch:1,snd:'heavy',id:'sure'})}}
    const fl=d.fl??FLOOR;if(d.y>fl-18){d.done=true;dust(d.x,fl,12);spark(d.x,fl-20,!d.foe);shake=Math.max(shake,8);sfx(d.foe?'hit':'error');if(!d.foe)word(d.x,fl-90,'YES.','#fff',46)}
  }
  G.drops=G.drops.filter(d=>!d.done);
  for(const p of G.debris){p.t+=dt;p.vy+=1500*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;if(p.y>(p.fl??FLOOR)-10&&p.vy>0){p.y=(p.fl??FLOOR)-10;p.vy*=-.45;p.vx*=.7;p.vr*=.6}}
  G.debris=G.debris.filter(p=>p.t<1.6);
  for(const p of G.pickups){p.t+=dt;p.vy=Math.min(p.vy+900*dt,220);p.y=Math.min((p.fl??FLOOR)-34,p.y+p.vy*dt);if(p.t>.4){const d=Math.hypot(P.x-p.x,P.y-55-p.y);if(d<150){p.x=lerp(p.x,P.x,dt*5);p.y=lerp(p.y,P.y-55,dt*5)}if(d<42){p.got=1;P.hp=Math.min(100,P.hp+10);stars(p.x,p.y,8,'#ff9ee6');word(p.x,p.y-20,'+10','#ff9ee6',24);sfx('ping')}}}
  G.pickups=G.pickups.filter(p=>!p.got&&p.t<12);
  styleUpdate(dt);guideUpdate(dt);noteUpdate();
  if(G.moonT>0){G.moonT+=dt;if(G.moonT>1.5)G.moonT=0}
  AU.intensity=G.enemies.length&&!G.training?1:0;
  if(G.training){P.meter=Math.min(100,P.meter+dt*25);const d=G.enemies[0];if(d){d.hp=d.max}}
  else if(P.state!=='dead'){
    G.run+=dt;
    if(G.endless)endlessUpdate(dt);
    else if(G.area.attic||G.area.maze||G.area.sideroom||G.area.elevator||G.area.ambush||G.area.piece&&!(PIECES[G.area.piece]&&PIECES[G.area.piece].waves)){}
    else if(G.area.spots)longUpdate();
    else if(!G.enemies.length&&!G.cleared){
      if(G.wave<G.area.waves.length){G.waveT-=dt;if(G.waveT<=0){spawnWave();G.waveT=1.1}}
      else{G.cleared=true;sfx('wave');if(G.areaI===LEVELS[G.level].areas.length-1){G.won=true;G.winT=0}else word(P.x,P.y-180,'A DOOR REMEMBERS YOU →','#fff',28)}
    }
    if(!G.endless){puzzleUpdate(dt);motelUpdate(dt)}
    bonusWatch();
    if(G.won){endSplit();G.winT+=dt;if(G.winT>2.4&&G.mode==='play')startEnding(false)}
  }
  if(P.state==='dead'){G.deadT+=dt;if(G.deadT>3.1&&G.mode==='play'){G.mode='dead';showDead()}}
}
function txt(s,x,y,size,col,align='left',shadow=1){
  X.font=`${size}px "VT323",monospace`;X.textAlign=align;
  if(shadow){X.fillStyle='#1a0626';X.fillText(s,x+2,y+2);X.fillStyle='#ff3fb4';X.fillText(s,x+1,y)}
  X.fillStyle=col;X.fillText(s,x,y);
}
function drawHUD(){

  const win=(x,y,w,h)=>{X.fillStyle='#c9c5cf';X.fillRect(x,y,w,h);X.fillStyle='#fff';X.fillRect(x,y,w,2);X.fillRect(x,y,2,h);X.fillStyle='#4a4458';X.fillRect(x,y+h-2,w,2);X.fillRect(x+w-2,y,2,h)};
  win(10,10,236,54);
  const bar=(y,v,c1,c2,label)=>{txt(label,18,y+11,17,'#1d1530','left',0);X.fillStyle='#15101f';X.fillRect(80,y,156,13);const g=X.createLinearGradient(80,0,236,0);g.addColorStop(0,c1);g.addColorStop(1,c2);X.fillStyle=g;X.fillRect(82,y+2,152*clamp(v,0,1),9)};
  bar(19,P.hp/100,'#ff3f7f','#ffb27a','SELF');
  bar(41,P.meter/100,'#5b6bff',P.meter>=100?(Math.floor(G.time*8)%2?'#fff':'#9ff6ff'):'#9ff6ff','SIGNAL');
  X.fillStyle='#fff';X.fillRect(82+152*.35,41,2,13);
  if(P.meter>=100)txt('↓ ↓ + HEAVY · '+ultInfo().name,18,81,18,'#9ff6ff');else if(P.meter>=35)txt('← → + HEAVY ready',18,81,18,'#cfd4ff');
  const boss=G.enemies.find(e=>e.d.boss);
  if(boss){const w=Math.min(430,W*.5),x=W/2-w/2,y=H-34;txt(boss.d.title,W/2,y-5,24,'#fff','center');X.fillStyle='#000a';X.fillRect(x,y,w,13);X.fillStyle='#ff3f7f';X.fillRect(x+2,y+2,(w-4)*Math.max(0,boss.hp/boss.max),9);X.fillStyle='#ffe56b';X.fillRect(x,y+15,w*Math.min(1,boss.poise/130),3)}

  drawStyle();
  if(G.endless){if(!boss)endlessHUD()}
  else if(!G.training&&!G.cleared&&!G.area.attic&&G.wave>0&&!boss)txt(`memory ${G.wave}/${G.area.waves.length}`,Math.max(W/2,320),24,20,'#fff','center');
  if(G.banner>0){X.save();X.globalAlpha=clamp(Math.min(G.banner,((G.area.long?5:3.4)-G.banner)*3),0,1);X.fillStyle='#0b0612aa';X.fillRect(0,128,W,76);txt(G.area.name,W/2,164,Math.min(40,W/17),'#fff','center');X.font='22px "VT323",monospace';txt(G.area.sub,W/2,190,Math.min(22,22*(W-24)/X.measureText(G.area.sub).width),'#cfd4ff','center');X.restore()}
  if(G.trial)drawTrial();
  else if(GD.c&&!G.won)drawGuide();
  else if(G.training){
    const m=P.move?MOVES[P.move].name:(P.last&&G.time-P.last.at<1?MOVES[P.last.id].name:'');
    txt(m,W/2,92,32,'#ffe56b','center');
    txt('pause ▸ tap any combo to get a live step-by-step',W/2,H-12,18,'#fff','center');
  }
  longHUD(boss);motelHUD();forgottenHUD();drawBonusPop();
  if(P.hop&&Math.abs(P.vx)>=450){const v=Math.round(Math.abs(P.vx)),top=v>=HOP.cap-1;txt('SPEED '+v+(top?' ▸▸▸':v>=720?' ▸▸':' ▸'),18,128,22,top?'#ffe56b':'#9ff6ff')}
  drawGo();
  if(G.won&&G.winT>.5)txt('YOU ARE ALLOWED TO WAKE UP',W/2,190,Math.min(40,W/18),'#fff','center');
}

function goTarget(){
  const A=G.area;if(G.won||G.endless||G.training||G.mode!=='play'||P.state==='dead')return null;
  if(A.sideroom||A.forgot||A.attic||A.elevator)return null;
  if(!G.cleared)return null;
  const d=exitAt();if(!d)return null;
  if(A.motel?A.needKey&&!mtHas(A.needKey):!doorOpen()||A.keyAt&&!A.keyAt.have)return null;
  if(!A.motel)return {x:d.x,y:d.y,h:Math.abs(P.x-d.x)<170&&Math.abs(P.y-d.y)<140?244:200};
  return {x:d.x,y:d.y,h:A.exitKind==='lift'?264:250};
}
function goArrow(x,y,a){
  X.save();X.translate(x,y);X.rotate(a);X.beginPath();[[-17,-6],[2,-6],[2,-15],[20,0],[2,15],[2,6],[-17,6]].forEach(([px,py],i)=>i?X.lineTo(px,py):X.moveTo(px,py));X.closePath();
  X.lineJoin='round';X.lineWidth=5;X.strokeStyle='#1a0626';X.stroke();X.fillStyle='#fff';X.fill();X.restore();
}
function goWhere(){
  const t=goTarget();if(!t)return null;
  const off=Math.max(0,(W-G.area.w)/2)-G.cam,cy=Math.round(G.camY||0);
  const sx=t.x+off,sy=t.y+cy;

  const busy=x=>x>W-230;
  if(sx>36&&sx<W-36&&sy>70&&sy<H+30){const x=clamp(sx,56,W-56);return {over:1,x,y:Math.max(busy(x)?158:112,sy-t.h),a:Math.PI/2}}
  const dx=t.x-P.x,dy=t.y-P.y,side=sx<=36?-1:sx>=W-36?1:0;
  if(side)return {over:0,side,x:side>0?W-30:30,y:234,a:Math.abs(dy)<140?(side>0?0:Math.PI):Math.atan2(dy,side*Math.max(Math.abs(dx),240))};
  const up=sy<=70;
  return {over:0,side,x:clamp(sx,90,W-250),y:up?158:H-150,a:up?-Math.PI/2:Math.PI/2};
}
function drawGo(){
  const g=goWhere();if(!g)return;const bob=Math.sin(G.time*6)*7;
  if(g.over){txt('GO',g.x,g.y+bob-14,34,'#fff','center');goArrow(g.x,g.y+bob+10,g.a);return}
  if(g.side){const x=g.side>0?W-30:30,push=bob*.9;
    goArrow(x+Math.cos(g.a)*push,g.y-11+Math.sin(g.a)*push,g.a);txt('GO',x-g.side*28,g.y,34,'#fff',g.side>0?'right':'left');return}
  txt('GO',g.x,g.y,34,'#fff','center');goArrow(g.x,g.y+(g.a<0?-42:24)+bob*Math.sign(g.a),g.a);
}
let grain=null;
function render(){
  X.setTransform(GFX.q,0,0,GFX.q,0,0);
  const t=G.time;
  const target=clamp(P.x-W/2+P.face*60,0,Math.max(0,G.area.w-W));

  const rush=G.mode==='play'&&P.hop?Math.sign(P.vx)*Math.max(0,Math.abs(P.vx)-360)*.34:0;
  G.cam=lerp(G.cam,clamp(target+rush,0,Math.max(0,G.area.w-W)),.09);

  let top=P.y;for(const e of G.enemies)if((e.stun>0||e.chaseT>0)&&e.air&&Math.abs(e.x-P.x)<340)top=Math.min(top,e.y);
  if(P.state==='attack'&&P.move==='road')top=Math.min(top,P.y-480);
  const ty=G.mode==='title'||P.state==='dead'?0:clamp(Math.min(205-top,H-25-P.y),0,G.area.camMax||520);

  const mzv=(G.area.maze||G.area.forgot)&&G.mode!=='title'&&P.state!=='dead',want=mzv?clamp((402-P.y)*.9,0,G.area.camMax||760):ty;
  G.camY=lerp(G.camY||0,want,want>(G.camY||0)?.16:.1);if(G.camY<.5)G.camY=0;
  const cy=Math.round(G.camY);
  const sx=shake>0&&FEEL.shake?R(-shake,shake):0,sy=shake>0&&FEEL.shake?R(-shake,shake)*.7:0;
  const wide=Math.max(0,(W-G.area.w)/2);
  if(G.mode==='wake'){

    const k=ease(clamp(WK.t/2.6,0,1)),z=1+1.9*k,px=P.x-G.cam+wide,py=P.y-78+cy;
    X.translate(lerp(px,W/2,k),lerp(py,H*.46,k));X.scale(z,z);X.translate(-px,-py);
  }
  drawBackground(G.cam,t);
  towerWash();
  X.save();X.translate(sx,sy+cy);drawGround(G.cam);
  X.translate(-Math.round(G.cam)+wide,0);
  drawWonderMid();
  drawPuzzleBack();drawExit();drawMotelMid();
  drawSolids();
  drawPlats();
  drawAtticKey();
  drawWonderMirror();
  drawStrokers(false);
  drawNote();
  drawRedBalloon(Math.round(G.cam)-wide-sx,-cy-sy);
  for(const p of G.debris)spr(p.k,p.x,p.y,p.w,p.rot,1,1,clamp((1.6-p.t)*2,0,1));
  for(const p of G.pickups){const y=p.y+Math.sin(p.t*5)*4;spr('heart',p.x,y,30,Math.sin(p.t*3)*.2,Math.abs(Math.cos(p.t*3))*.5+.5)}

  if(G.moonT>0){const m=G.moonT,fall=m<.7?ease(m/.7)*.35:Math.min(1,.35+(m-.7)/.15*.65);X.save();X.globalAlpha=m>1.1?Math.max(0,1-(m-1.1)/.4):1;X.fillStyle='#070626aa';X.fillRect(G.cam-wide-30,-cy-30,W+60,H+cy+60);spr('moon',P.x,lerp(-260-cy,FLOOR-110,fall),420,m*.4);X.restore()}
  drawSummons(true);
  drawHazards();
  drawEchoes();
  for(const e of G.enemies)drawFoe(e);
  motelFoeFx();
  rmDrawHeads();
  drawHealLinks();
  drawStingAim();
  drawPlayer();
  drawStrokers(true);
  drawSummons(false);
  for(const s of G.shots){if(!s.friend){X.save();X.globalCompositeOperation='lighter';X.fillStyle='#ff3f7f55';X.beginPath();X.arc(s.x,s.y,s.r+6+Math.sin(t*20)*2,0,TAU);X.fill();X.restore()}spr(s.k,s.x,s.y,s.w,s.rot)}
  for(const d of G.drops){if(d.wait>0){X.save();X.strokeStyle='#ff4d8d';X.lineWidth=3;X.setLineDash([8,6]);X.beginPath();X.ellipse(d.x,d.fl??FLOOR,d.w*.5,10,0,0,TAU);X.stroke();X.globalAlpha=.25;X.beginPath();X.moveTo(d.x,d.y);X.lineTo(d.x,d.fl??FLOOR);X.stroke();X.restore()}spr(d.k,d.x,d.y,d.w,d.k==='cursor'?-.8:Math.sin(d.t*9)*.06)}
  fxDraw();
  if(FEEL.warn)drawWarnings();
  X.restore();
  X.save();X.translate(0,cy*1.1);drawFront(G.cam-wide,t);X.restore();
  if(G.area.motel&&!GFX.fast)mtLight();
  motelOverlay();

  if(glitch>0&&FEEL.glitch&&!GFX.fast){for(let i=0;i<7;i++){const y=R(0,H-20),h=R(3,22),k=cv.height/H;X.drawImage(cv,0,y*k,cv.width,h*k,R(-36,36)*Math.min(1,glitch*3),y,W,h)}}
  else if(glitch>0&&FEEL.glitch){for(let i=0;i<5;i++){X.fillStyle=['#ff3fb444','#35e8ff44','#ffffff33'][i%3];X.fillRect(0,R(0,H),W,R(2,10))}}
  if(flash>0&&FEEL.flash){X.globalAlpha=Math.min(.8,flash);X.fillStyle=flashCol;X.fillRect(0,0,W,H);X.globalAlpha=1}
  const low=P.hp<30&&G.mode==='play';if(low!==render.low){render.low=low;$('overlay').classList.toggle('low',low)}
  if(!GFX.fast){
    if(!grain){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),d=x.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){const n=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=n;d.data[i+3]=16}x.putImageData(d,0,0);grain=X.createPattern(c,'repeat')}
    X.save();const ox=Math.floor(R(0,128)),oy=Math.floor(R(0,128));X.translate(-ox,-oy);X.fillStyle=grain;X.fillRect(0,0,W+128,H+128);X.restore();
  }
  if(G.mode==='wake'){
    X.setTransform(GFX.q,0,0,GFX.q,0,0);dreamerLids(ease(clamp(WK.t/1.2,0,1)),P.lid);
    const dark=clamp((WK.t-3.2)/.7,0,1);if(dark>0){X.globalAlpha=dark*.9;X.fillRect(0,0,W,H);X.globalAlpha=1}
  }
  else if(G.mode!=='title')drawHUD();
}
function dreamerLids(k,v){
  const reach=H*(.045*k+.13*v),m=30,N=GFX.fast?9:12;

  X.fillStyle=GFX.fast?'rgba(3,1,10,.25)':'rgba(3,1,10,.2)';
  for(let i=0;i<=N;i++){
    const d=(i/N-.5)*84*k;
    for(const dir of[1,-1]){const at=y=>(dir>0?0:H)+dir*y;
      X.beginPath();X.moveTo(-m,at(-m));X.lineTo(W+m,at(-m));X.lineTo(W+m,at(reach*1.75+d));
      X.bezierCurveTo(W*.76,at(reach*.6+d),W*.24,at(reach*.6+d),-m,at(reach*1.75+d));X.closePath();X.fill()}
  }
}
function resize(){
  const w=innerWidth,h=innerHeight,portrait=h>w*1.05;
  document.body.classList.toggle('portrait',portrait);
  let cw,ch;
  if(portrait){W=560;cw=w;ch=Math.min(h*.6,w*H/W)}
  else{W=Math.round(clamp(H*w/h,720,1080));const s=Math.min(w/W,h/H);cw=W*s;ch=H*s}
  cv.style.width=cw+'px';cv.style.height=ch+'px';
  if(CTL.ready)applyControls();
  cv.width=Math.round(W*GFX.q);cv.height=Math.round(H*GFX.q);X.imageSmoothingEnabled=true;grain=null;
  const o=$('overlay');Object.assign(o.style,{left:cv.offsetLeft+'px',top:cv.offsetTop+'px',width:cw+'px',height:ch+'px'});
  if(G.mode==='pause')render();
}
let prev=0;
function step(dt){
  if(G.mode==='play')trialUpdate(dt);
  if(G.mode==='play'||G.mode==='dead'||G.mode==='end'){
    let d=dt;
    if(slowmo>0){slowmo-=dt;d*=.4}
    if(hitstop>0){hitstop-=dt;}
    else{update(d)}
    fxUpdate(hitstop>0?d*.25:d);
  }else if(G.mode==='wake'){wakeDream(dt);fxUpdate(dt)}
  else if(G.mode==='woke'){wakeScreen(dt)
  }else if(G.mode==='title'){G.time+=dt;P.t+=dt;P.inv=0;P.x=W*(W<700?.5:.8);P.y=FLOOR;P.face=-1;P.cone.a=Math.sin(G.time*2)*.12}
  shake=Math.max(0,shake-dt*46);flash=Math.max(0,flash-dt*2.6);glitch=Math.max(0,glitch-dt);
}
let slowFor=0,avg=16.7;
function frame(now){
  requestAnimationFrame(frame);
  AWAY.beat=performance.now();
  if(now-prev<10)return;
  const raw=now-prev,dt=Math.min(.066,raw/1000||.016);prev=now;
  const n=dt>.024?Math.ceil(dt/.017):1;
  for(let i=0;i<n;i++)step(dt/n);
  if(G.mode!=='pause'&&G.mode!=='woke'&&G.mode!=='title'){render();cvdPresent()}
  fpsTick(raw);

  if(G.mode==='play'&&raw<200){avg=lerp(avg,raw,.04);slowFor=avg>23?slowFor+dt:0;if(GFX.fast&&slowFor>3&&GFX.q>.6){GFX.q=.58;SIZED.clear();resize();slowFor=0}}
}
function setGraphics(fast,save){
  GFX.fast=fast;GFX.q=fast?.72:1;SIZED.clear();slowFor=0;avg=16.7;
  if(save)try{localStorage.setItem('lh-gfx',fast?'smooth':'pretty')}catch(_){}
  resize();
}
$('pausebtn').onclick=()=>togglePause();
$('resume').onclick=()=>togglePause();
$('restart').onclick=$('deadrestart').onclick=restartTap;
$('noteclose').onclick=closeNote;
$('unpin').onclick=()=>{pinCombo(null);buildMoveList()};
$('combos').addEventListener('click',e=>{const t=e.target.closest('.mtabs button');if(t){sfx('ui');pickTab($('combos'),t.dataset.tab);return}const b=e.target.closest('.combo');if(!b)return;sfx('ui');pinCombo(b.dataset.id);P.last=null;IN.dirs.length=0;IN.queue.length=0;togglePause()});
$('quit').onclick=$('deadquit').onclick=()=>{enSave();G.endless=null;G.mode='title';G.trial=null;G.level=0;loadArea(0);setSong('title');drawDesktop();show('title')};
$('wake').addEventListener('pointerdown',e=>{if(e.target.id!=='wakeDone'&&e.target.id!=='bonusFlip')wakeSkip()});
cv.addEventListener('pointerdown',wakeSkip);
addEventListener('keydown',e=>{if(WK.on&&!e.repeat&&(e.key==='Enter'||e.key===' '||e.key==='Escape'))wakeSkip()});
$('retry').onclick=()=>{if(G.endless){startEndless();return}G.deaths++;const m=P.meter,cp=G.cp;loadArea(G.areaI);G.tainted=true;loadCheckpoint(cp);P.meter=m;G.mode='play';show('')};
document.addEventListener('pointerdown',()=>{auInit();if(G.mode==='title')setSong('title')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play')togglePause()});
addEventListener('resize',resize);
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touchdev');
addEventListener('touchstart',()=>document.body.classList.add('touchdev'),{passive:true,once:true});
setupTouch();setupDesktop();setupControls();setupMixer();setupOptions();setupDeskPlus();setupCmd();scareSetup();CTL.ready=true;loadArea(0);
{let v=null;try{v=localStorage.getItem('lh-gfx')}catch(_){}setGraphics(v?v==='smooth':matchMedia('(pointer:coarse)').matches)}G.banner=0;show('title');requestAnimationFrame(frame);

const VALS=[[0,'inanimate things'],[.5,'platforms'],[1,'anything with a script'],[3,'enemies'],[3.5,'their attacks'],[4,'bosses']];
const VAL_COL={0:'#cfd4ff',.5:'#8fd0ff',1:'#9ff6ff',3:'#ff9ad0',3.5:'#ff7a7a',4:'#ffe56b'};
const NDR={on:false},BAKE=new Set();
const ACC={dkt:true,gme:false,key:''};
{const s=lsGet('lh-cmdacc',{});if(s&&typeof s==='object'){ACC.dkt=s.dkt!==false;ACC.gme=s.gme===true;ACC.key=typeof s.key==='string'&&s.key.length===1?s.key:''}if(ACC.gme&&!ACC.key)ACC.gme=false}
const accSave=()=>lsSet('lh-cmdacc',ACC);
const inDream=()=>!!CMD.game;

const KEY_TAKEN=new Set(['a','d','w','s','j','k','z','x','l','i','c','p',' ']);
function cmdErr(t){cmdPrint(t,'err')}
function cmdGlitch(){const w=$('cmdwin');w.classList.remove('cmdglitch');void w.offsetWidth;w.classList.add('cmdglitch');sfx('error')}

cmdAdd('get','',a=>{
  const m=/^\(?\s*identification\s+morrison\.([^)\s]+)\s*\)?\s*lucid$/i.exec(a.trim());
  if(!m){cmdPrint('usage:  get (Identification Morrison.Name) lucid');return}
  const n=m[1].toLowerCase();cmdPrint('contacting IDM...');
  if(n==='alice')setTimeout(()=>{cmdErr('IDM unavailable.');cmdGlitch()},900);
  else if(n==='terrance')setTimeout(()=>{cmdErr('Error Code: 104 (Cannot gather information on SELF.)');cmdGlitch()},900);
  else if(n==='name')setTimeout(()=>cmdPrint('"Name" is a placeholder. Put a name in.'),500);
  else setTimeout(()=>{cmdErr('Error Code: 404 (No identification on file for Morrison.'+m[1]+'.)');sfx('error')},800);
},{hidden:true});

function ndrSet(on){
  NDR.on=on;document.body.classList.toggle('ndr',on);
  if(G.mode==='cmd'||G.mode==='pause'||G.mode==='play')render();
}
cmdAdd('ndr.stp','',a=>{
  const v=a.replace(/^=\s*/,'').trim().toLowerCase();
  if(!v){cmdPrint('Ndr.stp = '+(NDR.on?'TRUE':'FALSE'));return}
  if(!/^(true|false|1|0|on|off)$/.test(v)){cmdPrint('Ndr.stp takes True or False.');return}
  const on=/^(true|1|on)$/.test(v);ndrSet(on);
  cmdPrint('Ndr.stp = '+(on?'TRUE':'FALSE'));
  if(on){cmdPrint('every value is on screen now:');for(const[n,w]of VALS)cmdPrint('  '+String(n).padEnd(4)+w)}
},{hidden:true});

cmdAdd('bake-zone','',a=>{
  if(!inDream()){cmdErr('bake-zone has nothing to bake out here. it only exists inside a dream.');return}
  const t=a.trim();
  if(!t){cmdPrint(BAKE.size?'baked: '+[...BAKE].sort((x,y)=>x-y).join(', '):'nothing is baked.');return}
  const v=parseFloat(t.replace(/[()]/g,''));
  if(!VALS.some(x=>x[0]===v)){cmdErr('No such value in this zone.  ('+VALS.map(x=>x[0]).join(', ')+')');return}
  const name=VALS.find(x=>x[0]===v)[1];
  if(BAKE.has(v)){BAKE.delete(v);cmdPrint('bake-zone.'+v+' restored: '+name+'.')}
  else{
    BAKE.add(v);cmdPrint('bake-zone.'+v+' baked out: '+name+'.');
    if(v===1)cmdPrint('(SELF has a value of 1 too. SELF stays.)');
    if(!G.training&&!G.baked){G.baked=true;cmdPrint('this run will not be recorded.')}
  }
  bakeUI();render();
},{hidden:true});
const bakeUI=()=>document.body.classList.toggle('bake1',BAKE.has(1));

cmdAdd('cmdprompt.acc','who can open this prompt:  cmdprompt.acc dkt = true ; gme = true ; keycode = \'k\' (Jor) lucid',a=>{
  if(!a.trim()){cmdPrint('cmdprompt.acc');cmdPrint('  dkt (desktop)  = '+ACC.dkt);cmdPrint('  gme (in game)  = '+ACC.gme);cmdPrint('  keycode        = '+(ACC.key?"'"+ACC.key+"'":'none'));return}
  const m=/^(.*?)\s*\(\s*jor\s*\)\s*lucid\s*$/i.exec(a.trim());
  if(!m){cmdErr('Unsigned. End the line with  (Jor) lucid');return}
  const next={dkt:ACC.dkt,gme:ACC.gme,key:ACC.key};
  for(const part of m[1].split(';').map(s=>s.trim()).filter(Boolean)){
    const kv=/^(dkt|gme|keycode)\s*=\s*(.+)$/i.exec(part);
    if(!kv){cmdErr('Cannot read: '+part);return}
    const k=kv[1].toLowerCase(),raw=kv[2].trim().replace(/^['"]|['"]$/g,'');
    if(k==='keycode'){
      if(raw.length!==1){cmdErr('keycode is one key, like  \'u\'');return}
      if(KEY_TAKEN.has(raw.toLowerCase())){cmdErr("'"+raw+"' already does something in a dream. Pick another.");return}
      next.key=raw.toLowerCase();
    }else{
      if(!/^(true|false)$/i.test(raw)){cmdErr(k+' takes true or false.');return}
      next[k==='dkt'?'dkt':'gme']=/^true$/i.test(raw);
    }
  }
  if(next.gme&&!next.key){cmdErr('gme needs a keycode.  keycode = \'u\'');return}
  if(!next.dkt&&!next.gme){cmdErr('Refused. That would leave no way to reach this prompt.');return}
  Object.assign(ACC,next);accSave();gcmdBtn();
  cmdPrint('saved.  dkt = '+ACC.dkt+' ; gme = '+ACC.gme+(ACC.key?" ; keycode = '"+ACC.key+"'":''));
  if(ACC.gme)cmdPrint(touchy()?'in a dream: tap the  >_  button by pause.':"in a dream: press '"+ACC.key+"'.");
  if(!ACC.dkt)cmdPrint('the desktop no longer opens this prompt.');
});

const GAME_OK=new Set(['help','cls','echo','ver','time','color','exit','get','ndr.stp','bake-zone','cmdprompt.acc']);
const _lcRun=cmdRun;
cmdRun=function(line){

  let norm=line.trim().replace(/^>\s*/,'');
  norm=norm.replace(/^bake-zone\.\(?\s*([\d.]+)\s*\)?\s*$/i,'bake-zone $1').replace(/^ndr\.stp\s*=\s*(\S+)\s*$/i,'ndr.stp $1');
  if(inDream()){
    const w=norm.split(/\s+/)[0].toLowerCase();
    if(w&&!GAME_OK.has(w)&&CMD.list.has(w)){cmdPrint(cmdPath()+'>'+line.trim(),'echo');cmdErr('Not while dreaming.');sfx('error');return}
    if(w&&!CMD.list.has(w)&&w!==''){cmdPrint(cmdPath()+'>'+line.trim(),'echo');cmdPrint(`'${w}' is not recognized as a command, program or dream.`);sfx('error');return}
  }
  return _lcRun(norm===line.trim()?line:norm);
};

{const h=CMD.list.get('help');const old=h.run;h.run=(a,r)=>{if(!inDream())return old(a,r);const seen=new Set();for(const c of CMD.list.values())if(!c.hidden&&!seen.has(c)&&GAME_OK.has(c.name)){seen.add(c);cmdPrint(c.name.padEnd(11)+c.help)}}}

const _lcOpenCmd=openCmd;openCmd=function(){
  if(!ACC.dkt){auInit();sfx('error');$('dstat').textContent='cmd.exe: access denied (cmdprompt.acc)';return}
  return _lcOpenCmd();
};

let gcmdHome=null,gcmdChips=null;
function gcmdBtn(){const b=document.getElementById('gcmdbtn');if(b)b.hidden=!(ACC.gme&&G.mode==='play'&&touchy())}
function openGameCmd(){
  if(!ACC.gme||G.mode!=='play'||P.state==='dead')return;
  auInit();CMD.game=true;G.mode='cmd';IN.held={};
  const w=$('cmdwin');gcmdHome=w.parentNode;$('gcmd').appendChild(w);
  show('gcmd');$('gcmdbtn').hidden=true;
  w.hidden=false;winFront(w);w.querySelector('.bar span').textContent='C:\\ command prompt (dreaming)';
  gcmdChips=$('cmdchips').innerHTML;$('cmdchips').innerHTML='<button>help</button><button>cls</button><button>exit</button>';
  CMD.dir='root';cmdPrompt();$('cmdout').textContent='';
  cmdPrint('LUCID OS [Version 3.07]  (dream session)');cmdPrint('Most of this is locked while you dream. "help" shows what isn\'t.');cmdPrint();
  if(!touchy())$('cmdin').focus({preventScroll:true});
}
function closeGameCmd(){
  if(!CMD.game)return;
  $('cmdin').blur();const w=$('cmdwin');w.hidden=true;
  if(gcmdHome)gcmdHome.appendChild(w);gcmdHome=null;
  w.querySelector('.bar span').textContent='C:\\ command prompt';if(gcmdChips)$('cmdchips').innerHTML=gcmdChips;gcmdChips=null;
  $('cmdout').textContent='';CMD.booted=false;CMD.game=false;CMD.dir='root';
  G.mode='play';IN.held={};show('');gcmdBtn();
}
const _lcClose=cmdClose;cmdClose=function(){if(CMD.game){closeGameCmd();return}return _lcClose()};
{const _hide=cmdHide;cmdHide=function(){if(CMD.game){closeGameCmd();return}return _hide()}}
const _lcShow=show;show=function(id){const r=_lcShow(id);gcmdBtn();bakeUI();return r};
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||!ACC.gme||!ACC.key||G.mode!=='play'||P.state==='dead')return;
  if(e.target&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;
  if(e.key&&e.key.toLowerCase()===ACC.key){e.preventDefault();openGameCmd()}
});
function setupGameCmd(){
  const d=document.createElement('div');d.id='gcmd';d.className='screen';d.hidden=true;document.body.appendChild(d);
  const b=document.createElement('button');b.id='gcmdbtn';b.hidden=true;b.textContent='>_';b.setAttribute('aria-label','Command prompt');b.onclick=()=>{auInit();sfx('mup');openGameCmd()};document.body.appendChild(b);
  gcmdBtn();
}

let bakeS=null;
const foeVal=e=>e.d&&e.d.boss?4:3;
function bakeApply(){
  if(bakeS)return false;
  if(!BAKE.size||!G.area||G.mode==='title'||G.mode==='wake'||G.mode==='woke')return false;
  const A=G.area,S=bakeS={area:A};
  if(BAKE.has(0)){S.props=A.props;S.front=A.front;S.debris=G.debris;A.props=[];if(A.front)A.front=[];G.debris=[]}
  if(BAKE.has(.5)){S.plats=A.plats;S.solids=A.solids;if(A.plats)A.plats=A.plats.map(p=>({...p,w:0,h:0}));if(A.solids)A.solids=A.solids.map(q=>({...q,w:0,h:0}))}
  if(BAKE.has(1)){S.pick=G.pickups;S.sum=G.summons;G.pickups=[];G.summons=[]}
  if(BAKE.has(3)||BAKE.has(4)){S.foes=G.enemies.filter(e=>BAKE.has(foeVal(e)));G.enemies=G.enemies.filter(e=>!BAKE.has(foeVal(e)))}
  if(BAKE.has(3.5)){S.shots=G.shots.filter(s=>!s.friend);G.shots=G.shots.filter(s=>s.friend);S.haz=G.hazards;G.hazards=[];S.drops=G.drops.filter(d=>d.foe);G.drops=G.drops.filter(d=>!d.foe)}
  return true;
}
function bakeRestore(){
  const S=bakeS;if(!S)return;bakeS=null;const A=S.area;
  if(S.props){A.props=S.props;if(S.front)A.front=S.front}
  if(S.plats!==undefined&&S.plats){A.plats=S.plats}
  if(S.solids!==undefined&&S.solids){A.solids=S.solids}
  if(G.area!==A)return;
  if(S.props)G.debris=S.debris;
  if(S.pick){G.pickups=S.pick;G.summons=S.sum}
  if(S.foes){const mine=G.enemies.filter(e=>BAKE.has(foeVal(e))),keep=G.enemies.filter(e=>!BAKE.has(foeVal(e)));G.enemies=keep.concat(S.foes.filter(e=>!e.dead),mine)}
  if(S.shots){G.shots=G.shots.filter(s=>s.friend).concat(S.shots);G.hazards=S.haz;G.drops=G.drops.filter(d=>!d.foe).concat(S.drops)}
}
{const _step=step;step=function(dt){const m=bakeApply();try{return _step(dt)}finally{if(m)bakeRestore()}}}
const _lcExit=exitAt;exitAt=()=>BAKE.has(1)?null:_lcExit();
const _lcNote=noteHere;noteHere=()=>BAKE.has(1)?null:_lcNote();
for(const n of['drawRedBalloon','drawAtticKey','drawStrokers']){const f=globalThis[n];if(typeof f==='function')globalThis[n]=function(...a){return BAKE.has(1)?undefined:f.apply(this,a)}}
{const _s=startGame;startGame=function(...a){BAKE.clear();bakeUI();G.baked=false;return _s(...a)}}

function ndrLabel(v,x,y,col){
  const s=String(v);X.font='15px "VT323",monospace';const w=X.measureText(s).width+8;
  X.globalAlpha=.78;X.fillStyle='#07050d';X.fillRect(x-w/2,y-9,w,17);X.globalAlpha=1;
  X.strokeStyle=col||VAL_COL[v]||'#fff';X.lineWidth=1;X.strokeRect(x-w/2+.5,y-8.5,w-1,16);
  X.fillStyle=col||VAL_COL[v]||'#fff';X.textAlign='center';X.textBaseline='middle';X.fillText(s,x,y+1);
}
function ndrDraw(){
  if(!NDR.on||G.mode==='title'||G.mode==='wake'||G.mode==='woke'||!G.area)return;
  const A=G.area,cam=Math.round(G.cam),wide=Math.max(0,(W-A.w)/2),cy=Math.round(G.camY||0);
  X.save();X.setTransform(GFX.q,0,0,GFX.q,0,0);
  const wx=x=>x-cam+wide,wy=y=>y+cy,on=(x,y)=>x>-30&&x<W+30&&y>-30&&y<H+30,put=(v,x,y,col)=>{if(on(x,y))ndrLabel(v,x,y,col)};
  try{
    put(0,W/2,26);
    put(0,W/2,FLOOR+cy+30);
    for(const p of A.props||[]){const par=p[4]||0,x=p[1]-cam*par,y=p[2]+(G.camY||0)*Math.min(1,par*1.4);put(0,x,y)}
    for(const f of A.front||[])put(0,f[1]-cam*1.18,f[2]<200?30:f[2]);
    for(const p of A.plats||[])put(.5,wx(p.x),wy(p.y));
    for(const q of A.solids||[])put(.5,wx(q.x+q.w/2),wy(q.y));
    for(const d of G.debris||[])put(0,wx(d.x),wy(d.y));
    for(const e of G.enemies){const v=e.d&&e.d.boss?4:3;put(v,wx(e.x),wy(e.y-e.h-14))}
    for(const s of G.shots)put(s.friend?1:3.5,wx(s.x),wy(s.y));
    for(const d of G.drops)put(d.foe?3.5:1,wx(d.x),wy(d.y));
    for(const h of G.hazards)put(3.5,wx(h.x),wy(h.y!==undefined?h.y:(h.fl??FLOOR)-14));
    for(const p of G.pickups)put(1,wx(p.x),wy(p.y-18));
    for(const s of G.summons)if(Number.isFinite(s.x))put(1,wx(s.x),wy((Number.isFinite(s.y)?s.y:FLOOR)-60));
    const d=exitAt();if(d&&!G.won)put(1,wx(d.x),wy(d.y-190));
    const n=noteHere();if(n)put(1,wx(n.x),wy(n.y-48));
    put(1,wx(P.x),wy(P.y-150));
  }catch(_){}
  X.restore();
}
{const _r=render;render=function(){const m=bakeApply();try{_r();ndrDraw()}finally{if(m)bakeRestore()}}}

{const _trSecret=drawSecret;drawSecret=function(w){if(w.falls){drawFallsDoor(w);return}_trSecret(w)}}

{const _trLong=longArea;longArea=function(l,i){
  const B=_trLong(l,i),falls=(FG_WALLS[l+'-'+i]||[]).filter(f=>f.falls);
  if(!falls.length)return B;
  const walls=falls.map(f=>{const x=Math.round(B.spots?(B.spots[0]+B.spots[1])/2+60:B.w*.4);return{...f,x,dx:x,y:402,w:34,h:200,hp:0,flash:0,broken:true,at:-99}});
  const out={...B,walls,plats:B.plats.filter(p=>walls.every(f=>Math.abs(p.x-f.x)>250))};delete out.near;return out;
};
}
{const _ptStartGame=startGame;startGame=function(...a){DOGS.length=0;P.tag=null;P.tagFoes=null;return _ptStartGame(...a)};
}
{const _ultStartGame=startGame;startGame=function(...a){ultReset();const r=_ultStartGame(...a);ultGuide();return r};
}
{const _ultLoad=loadArea;loadArea=function(...a){ultReset();return _ultLoad(...a)};
}
setupGameCmd();

const PIECES={};
const PC={s:null};
const pcOn=id=>!!(G.area&&G.area.piece===id&&PC.s);

{const _la=loadArea;loadArea=function(i,t,c){_la(i,t,c);PC.s=null;const A=G.area;if(A&&A.piece&&PIECES[A.piece]&&!G.training&&!G.endless){PC.s=PIECES[A.piece].enter(A)||{};PC.s.t=0}}}
const pcH=()=>PC.s&&G.area&&G.area.piece&&PIECES[G.area.piece];
{const _u=update;update=function(dt){const h=pcH();if(h){PC.s.t+=dt;if(h.pre&&P.state!=='dead'&&G.mode==='play')h.pre(dt,PC.s)}_u(dt);const h2=pcH();if(h2&&h2.post&&P.state!=='dead'&&G.mode==='play')h2.post(dt,PC.s)}}
{const _d=drawHazards;drawHazards=function(){const h=pcH();if(h&&h.back)h.back(PC.s);_d()}}
{const _f=drawFront;drawFront=function(cam,t){const h=pcH();_f(h&&PC.s.scroll!==undefined?cam+PC.s.scroll:cam,t);if(h&&h.front)h.front(PC.s,cam,t)}}
{const _g=drawGround;drawGround=function(cam){const h=pcH();if(h&&h.ground&&h.ground(PC.s,cam))return;_g(h&&PC.s.scroll!==undefined?cam+PC.s.scroll:cam)}}
{const _b=drawBackground;drawBackground=function(cam,t){const h=pcH();_b(h&&PC.s.scroll!==undefined?cam+PC.s.scroll:cam,t)}}
{const _hud=drawHUD;drawHUD=function(){_hud();const h=pcH();if(h&&h.hud)h.hud(PC.s)}}
{const _dp=drawPlayer;drawPlayer=function(){const h=pcH();if(h&&h.player){h.player(PC.s,_dp);return}_dp()}}

{const _he=hitEnemy;hitEnemy=function(e,h){const was=e.dead;_he(e,h);if(e.dead&&!was&&!e.pcCounted){e.pcCounted=1;const p=pcH();if(p&&p.kill)p.kill(e,PC.s)}}}

function pcSpawn(type,x,o){
  const e=makeEnemy(type,clamp(x,70,G.area.w-70));
  if(e.d.proc)wonderSetup(e);else e.skin=Math.floor(R(0,24));
  e.spawnT=.7;e.cd=R(.8,1.8);e.counts=true;Object.assign(e,o||{});G.enemies.push(e);return e;
}
const pcAlive=f=>G.enemies.filter(e=>!e.dead&&(!f||f(e))).length;

function mkArt(key,w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);IMG[key]=c}
function pcArt(){
  if(IMG.pcBoombox)return;

  mkArt('pcBoombox',200,132,(c,w,h)=>{
    const rr=(x,y,ww,hh,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+ww,y,x+ww,y+hh,r);c.arcTo(x+ww,y+hh,x,y+hh,r);c.arcTo(x,y+hh,x,y,r);c.arcTo(x,y,x+ww,y,r);c.closePath()};
    c.strokeStyle='#8b8b99';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(44,30);c.lineTo(44,14);c.quadraticCurveTo(100,-4,156,14);c.lineTo(156,30);c.stroke();
    c.strokeStyle='#cfcfdc';c.lineWidth=2;c.beginPath();c.moveTo(168,34);c.lineTo(190,2);c.stroke();c.fillStyle='#ff4f7d';c.beginPath();c.arc(190,3,3.5,0,7);c.fill();
    let g=c.createLinearGradient(0,30,0,128);g.addColorStop(0,'#3a3a46');g.addColorStop(.5,'#1d1d26');g.addColorStop(1,'#0e0e14');
    c.fillStyle=g;rr(6,30,188,96,13);c.fill();c.strokeStyle='#b9b9c8';c.lineWidth=3;c.stroke();
    c.fillStyle='#ffffff18';rr(12,34,176,10,5);c.fill();
    for(const sx of[44,156]){
      c.fillStyle='#08080c';c.beginPath();c.arc(sx,82,35,0,7);c.fill();c.strokeStyle='#9a9aab';c.lineWidth=3;c.stroke();
      for(const[r,col]of[[28,'#2a2a34'],[21,'#4a4a58'],[14,'#2a2a34'],[8,'#8a8a9a']]){c.fillStyle=col;c.beginPath();c.arc(sx,82,r,0,7);c.fill()}
      c.fillStyle='#fff';c.beginPath();c.arc(sx-4,78,2.6,0,7);c.fill();
      c.fillStyle='#ffd84a';c.beginPath();c.arc(sx,45,3.2,0,7);c.fill();
    }
    c.fillStyle='#0b0b10';rr(78,42,44,26,4);c.fill();c.strokeStyle='#6a6a7a';c.lineWidth=2;c.stroke();
    c.fillStyle='#d8d2c0';for(const rx of[90,110]){c.beginPath();c.arc(rx,55,6,0,7);c.fill();c.fillStyle='#0b0b10';c.beginPath();c.arc(rx,55,2.4,0,7);c.fill();c.fillStyle='#d8d2c0'}
    c.fillStyle='#33e07a';c.fillRect(80,74,40,5);c.fillStyle='#ffd84a';c.fillRect(80,74,22,5);
    for(let i=0;i<5;i++){c.fillStyle=['#ff4f7d','#ffd84a','#8fe3ff','#9aa','#9aa'][i];rr(80+i*9,86,7,9,2);c.fill()}
    c.fillStyle='#ffffff30';c.fillRect(78,104,44,3);
  });
  mkArt('pcNote',44,52,(c,w,h)=>{
    c.fillStyle='#ffd84a';c.strokeStyle='#fff';c.lineWidth=3;
    c.beginPath();c.ellipse(15,40,11,8,-.35,0,7);c.fill();c.stroke();
    c.fillRect(23,6,5,34);c.strokeRect(23,6,5,34);
    c.beginPath();c.moveTo(28,6);c.bezierCurveTo(40,10,42,22,34,30);c.bezierCurveTo(38,20,34,16,28,16);c.closePath();c.fill();c.stroke();
  });

  mkArt('pcDyn',120,100,(c,w,h)=>{
    const stick=(x,y,rot)=>{c.save();c.translate(x,y);c.rotate(rot);
      let g=c.createLinearGradient(-13,0,13,0);g.addColorStop(0,'#7a0f12');g.addColorStop(.4,'#e23a3a');g.addColorStop(1,'#8e1417');c.fillStyle=g;c.fillRect(-13,-38,26,76);
      c.fillStyle='#e9e2c4';c.fillRect(-13,-8,26,16);c.fillStyle='#222';c.font='bold 9px monospace';c.textAlign='center';c.fillText('TNT',0,4);
      c.strokeStyle='#3a0508';c.lineWidth=2;c.strokeRect(-13,-38,26,76);c.fillStyle='#4a0a0c';c.fillRect(-13,-38,26,4);c.restore()};
    stick(36,56,-.12);stick(60,52,.02);stick(84,56,.13);
    c.fillStyle='#111';c.fillRect(20,50,80,9);c.fillStyle='#ffffff20';c.fillRect(20,50,80,2);
    c.strokeStyle='#d8c58a';c.lineWidth=3;c.beginPath();c.moveTo(60,14);c.bezierCurveTo(52,4,70,-2,66,-8);c.stroke();
  });
}
pcArt();

Object.assign(ETYPE,{
 boombox:{hp:78,w:112,h:76,spd:150,weight:.8,fly:1,hover:205,col:'#ffd84a',kit:1,spr:'pcBoombox'},
 subwoof:{hp:520,w:190,h:128,spd:90,weight:2.2,fly:1,hover:190,col:'#ff4f7d',kit:1,spr:'pcBoombox',boss:1,title:'THE SUBWOOFER'}
});
{const _t=think;think=function(e,dt){if(e.d.kit&&KIT[e.type]){kitThink(e,dt);return}_t(e,dt)}}
{const _p=enemyParts;enemyParts=function(e){if(e.d.kit&&e.d.spr){const bob=Math.sin(e.t*5)*3,tilt=e.ai==='wind'?Math.sin(e.t*40)*.06:Math.sin(e.t*3)*.04;return[[e.d.spr,0,-e.h/2+bob,e.w*1.08,tilt]]}return _p(e)}}
const KIT={};
function kitThink(e,dt){
  e.cd-=dt;e.at+=dt;
  const dx=P.x-e.x,ad=Math.abs(dx);
  KIT[e.type](e,dt,{dx,ad,face:()=>{if(ad>6)e.face=dx>0?1:-1},
    go:a=>{e.ai=a;e.at=0;if(a==='wind'){e.th=null;sfx('warn')}},
    may:()=>G.enemies.filter(o=>!o.dead&&o!==e&&(o.ai==='wind'||o.ai==='strike')).length<2&&e.cd<=0&&P.state!=='dead',
    glide:(tx,ty,k=2.2)=>{e.vx=lerp(e.vx,clamp((tx-e.x)*k,-300,300),1-Math.pow(.02,dt));e.vy=lerp(e.vy,clamp((ty-e.y+e.h/2)*2.4,-240,240),1-Math.pow(.02,dt))}});
}
function pcNote(x,y,ang,speed,dmg=8){G.shots.push({k:'pcNote',x,y,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed,g:0,w:38,r:15,dmg,life:3.2,spin:5,rot:0})}
KIT.boombox=(e,dt,c)=>{
  if(e.stun>0)return;
  c.face();
  e.n=e.n||0;if(!e.side)e.side=Math.random()<.5?-1:1;
  if(e.ai==='idle'){
    c.glide(P.x+e.side*(210+(e.n%3)*55),FLOOR-150-(e.n%2)*70+Math.sin(e.t*2.1)*14);
    if(c.may()){e.role=Math.random()<.34?'dive':'shoot';c.go('wind')}
  }else if(e.ai==='wind'){
    e.vx*=Math.pow(.02,dt);e.vy=lerp(e.vy,-60,1-Math.pow(.02,dt));
    if(e.role==='dive'&&!e.lock)e.lock={x:P.x,y:P.y-50};
    if(e.at>(e.role==='dive'?.62:.55)){c.go('strike');e.fired=false;if(e.role==='dive'){e.lock={x:P.x,y:P.y-40};sfx('whip')}}
  }else if(e.ai==='strike'){
    if(e.role==='shoot'){
      e.vx*=Math.pow(.05,dt);
      if(!e.fired){e.fired=true;sfx('shoot');const a0=Math.atan2(P.y-60-(e.y-e.h/2),P.x-e.x);for(const k of[-.32,0,.32])pcNote(e.x+e.face*30,e.y-e.h/2,a0+k,330)}
      if(e.at>.55){e.ai='idle';e.at=0;e.cd=R(1.4,2.4);e.n++;e.th=null}
    }else{
      const L=e.lock||{x:P.x,y:P.y-40},ax=L.x-e.x,ay=L.y-(e.y-e.h/2),d=Math.max(1,Math.hypot(ax,ay));
      if(e.at<.5){e.vx=ax/d*620;e.vy=ay/d*620}else{e.vx*=Math.pow(.03,dt);e.vy=lerp(e.vy,-200,1-Math.pow(.03,dt))}
      const a=e.th||(e.th={});a.last=G.time;
      const tx=Math.abs(P.x-e.x),ty=Math.abs((P.y-55)-(e.y-e.h/2));
      if(e.at<.6)threat(a,tx<e.w/2+24&&ty<e.h/2+50,tx<e.w/2+60&&ty<e.h/2+90,10,e.x);
      if(e.at>.85){e.ai='idle';e.at=0;e.cd=R(1.6,2.6);e.n++;e.th=null;e.lock=null}
    }
  }
};

KIT.subwoof=(e,dt,c)=>{
  if(e.stun>0)return;
  c.face();e.n=e.n||0;
  if(e.ai==='idle'){
    c.glide(P.x+(e.n%2?-1:1)*280,FLOOR-170+Math.sin(e.t*1.6)*16,1.6);
    if(c.may()){e.role=['bass','fan','bass','dive'][e.n%4];c.go('wind')}
  }else if(e.ai==='wind'){
    e.vx*=Math.pow(.02,dt);e.vy=lerp(e.vy,e.role==='bass'?150:-40,1-Math.pow(.05,dt));
    if(e.at>(e.role==='dive'?.8:.9)){c.go('strike');e.fired=false;if(e.role==='dive')e.lock={x:P.x,y:P.y-40}}
  }else if(e.ai==='strike'){
    const a=e.th||(e.th={});a.last=G.time;
    if(e.role==='bass'){
      e.vx*=Math.pow(.02,dt);e.vy=lerp(e.vy,240,1-Math.pow(.01,dt));
      if(!e.fired&&e.y>FLOOR-e.h*.62){e.fired=true;sfx('boom');shake=Math.max(shake,18);flash=Math.max(flash,.2);flashCol='#ffd8f0';
        fx({k:'ring',x:e.x,y:FLOOR,r:360,flat:1,col:'#ff4f7d',life:.5});e.ring=0;dust(e.x,FLOOR,12)}
      if(e.fired){e.ring+=dt;const r=e.ring*760;
        for(const s of[-1,1]){const x=e.x+s*r;threat(e.th2||(e.th2={}),Math.abs(P.x-x)<36&&P.y>FLOOR-70,Math.abs(P.x-x)<70&&P.y>FLOOR-120,16,x-s*40)}}
      if(e.at>1.2){e.ai='idle';e.at=0;e.cd=R(1.1,1.8);e.n++;e.th2=null}
    }else if(e.role==='fan'){
      e.vx*=Math.pow(.05,dt);
      if(!e.fired){e.fired=true;sfx('shoot');const a0=Math.atan2(P.y-60-(e.y-e.h/2),P.x-e.x);for(let k=-3;k<=3;k++)pcNote(e.x+e.face*50,e.y-e.h/2,a0+k*.2,300,9)}
      if(e.at>.7){e.ai='idle';e.at=0;e.cd=R(1,1.6);e.n++}
    }else{
      const L=e.lock||{x:P.x,y:P.y-40},ax=L.x-e.x,ay=L.y-(e.y-e.h/2),d=Math.max(1,Math.hypot(ax,ay));
      if(e.at<.6){e.vx=ax/d*560;e.vy=ay/d*560}else{e.vx*=Math.pow(.03,dt);e.vy=lerp(e.vy,-200,1-Math.pow(.03,dt))}
      const tx=Math.abs(P.x-e.x),ty=Math.abs((P.y-55)-(e.y-e.h/2));
      if(e.at<.7)threat(a,tx<e.w/2+24&&ty<e.h/2+50,tx<e.w/2+60&&ty<e.h/2+90,18,e.x);
      if(e.at>1){e.ai='idle';e.at=0;e.cd=R(1.2,2);e.n++;e.th=null;e.lock=null}
    }
  }
};

{const _dr=drawHazards;}

function vehicleStep(S,dt,speed,wrapAt){
  S.scroll=(S.scroll||0)+speed*dt;
  S.dist=(S.dist||0)+speed*dt;

  if(S.scroll>wrapAt){S.scroll-=wrapAt;glitch=Math.max(glitch,.35);S.loops=(S.loops||0)+1}
}

function vehicleDeck(S,x,y,w){
  S.deck={x,y,w,h:14,vehicle:1};G.area.solids=[S.deck];
}
function vehicleKeep(S){
  const d=S.deck;if(!d)return;
  P.x=clamp(P.x,d.x+22,d.x+d.w-22);
  for(const e of G.enemies){if(e.dead||e.d.fly)continue;if(e.x>d.x-4&&e.x<d.x+d.w+4&&e.y>=FLOOR-4&&!e.air)e.x=e.x<d.x+d.w/2?d.x-6:d.x+d.w+6}
}

function pcBase(l,i,over){
  const B=longArea(l,i),A={...B};
  for(const k of['walls','spots','pz','total','need','near','keyAt','groups'])delete A[k];
  return Object.assign(A,{waves:[[]],plats:[],solids:undefined,piece:null,cp:undefined},over);
}

const VN={g:1750,ay:26,reach:78,damp:.2};
PIECES.vines={
  enter(A){
    const W=A.w,seg=A.ledges.map(([a,b])=>[Math.round(a*W),Math.round(b*W)]);
    A.floor=seg;A.pits=[];for(let i=1;i<seg.length;i++)A.pits.push([seg[i-1][1],seg[i][0]]);
    const vines=[];
    A.pits.forEach(([a,b],gi)=>{const n=b-a>560?3:2;for(let k=0;k<n;k++){const x=Math.round(a+(b-a)*(k+.62)/(n+.24)),L=236+((gi*3+k*5)%4)*14;vines.push({x,L,th:(k%2?-1:1)*(.4+.1*(gi%2)),w:0,pump:0,ph:gi*1.7+k*2.3})}});
    const S={vines,v:null,noGrab:0,jumpWas:false,safe:{x:200},spawned:new Set(),airT:6,hint:7,done:0,fall:0,hold:0};
    P.x=140;P.y=FLOOR;G.cam=0;P.face=1;
    A.groups=undefined;
    return S;
  },
  pre(dt,S){
    const A=G.area;
    for(const v of S.vines){
      const on=S.v===v;
      const wind=Math.sin(S.t*.9+v.ph)*.55;
      const a=-(VN.g/v.L)*Math.sin(v.th)-VN.damp*v.w+(on?v.pump*2.6:0)+(on?0:wind);
      v.w+=a*dt;v.w=clamp(v.w,-4.6,4.6);v.th+=v.w*dt;v.th=clamp(v.th,-1.35,1.35);
    }
    S.noGrab-=dt;S.hint-=dt;
    const jumpEdge=IN.queue.some(q=>q.a==='jump');
    if(S.v){
      IN.queue.length=0;S.hold+=dt;
      {const d=(isDown('right')?1:0)-(isDown('left')?1:0);S.v.pump=d?(Math.abs(S.v.w)<.25?d:Math.sign(S.v.w)):0}
      if(jumpEdge||(isDown('down')&&S.hold>.3)){
        const v=S.v,Lw=v.L*v.w,c=Math.cos(v.th),s=Math.sin(v.th);
        P.vx=Lw*c*1.08+S.v.pump*40;P.vy=-Lw*s-(jumpEdge?250:60);P.ground=false;P.jumps=1;P.airDash=1;P.state='free';P.move=null;P.hop=0;
        S.v=null;S.noGrab=.4;S.hold=0;sfx('jump');dust(P.x,P.y-90,4);
      }
    }else if(!P.ground&&S.noGrab<=0&&P.state!=='hurt'){
      for(const v of S.vines){
        const hx=v.x+v.L*Math.sin(v.th),hy=VN.ay+v.L*Math.cos(v.th);
        if(Math.hypot(P.x-hx,(P.y-100)-hy)<VN.reach){
          const c=Math.cos(v.th),s=Math.sin(v.th),vt=P.vx*c-P.vy*s;
          v.w=clamp(v.w*.4+vt/v.L*.75,-4.2,4.2);S.v=v;S.hold=0;P.state='free';P.move=null;P.dashT=0;
          sfx('swish');stars(hx,hy,5,'#8dffb0');break;
        }
      }
    }
  },
  post(dt,S){
    const A=G.area;
    if(S.v){
      const v=S.v,hx=v.x+v.L*Math.sin(v.th),hy=VN.ay+v.L*Math.cos(v.th);
      P.x=hx;P.y=hy+100;P.vx=v.L*v.w*Math.cos(v.th);P.vy=-v.L*v.w*Math.sin(v.th);P.ground=false;P.face=P.vx>=0?1:-1;P.jumps=2;
      if(Math.random()<dt*14)fx({k:'twinkle',x:hx+R(-14,14),y:hy+R(-6,30),vx:0,vy:R(20,60),r:R(3,6),col:'#8dffb0',life:.5});
    }

    if(P.ground&&Math.abs(P.y-FLOOR)<2&&!overPit(P.x)){const s=A.floor.find(([a,b])=>P.x>a+30&&P.x<b-30);if(s)S.safe={x:clamp(P.x,s[0]+50,s[1]-50)}}
    if(P.y>FLOOR+150&&P.state!=='dead'){
      S.v=null;P.hp-=12;MS.taken++;styleHurt();sfx('hurt');flash=.5;flashCol='#000';glitch=.6;shake=12;
      if(P.hp<=0){P.hp=0;P.y=FLOOR;P.x=S.safe.x;startDeath(P.x-20);P.state='dead';P.move=null;G.deadT=0;return}
      resetPlayer0(S.safe.x,1);P.inv=1.3;G.cam=clamp(S.safe.x-W/2,0,A.w-W);word(P.x,P.y-165,'the vines let you try again','#8dffb0',22);
    }

    for(const e of G.enemies){if(e.dead||e.d.fly||e.air&&e.stun>0)continue;
      const s=A.floor.find(([a,b])=>e.x>a-10&&e.x<b+10)||A.floor.reduce((m,q)=>Math.abs(e.x-(q[0]+q[1])/2)<Math.abs(e.x-(m[0]+m[1])/2)?q:m);
      e.x=clamp(e.x,s[0]+e.w/2+6,s[1]-e.w/2-6)}

    A.crews.forEach((c,i)=>{if(!S.spawned.has(i)&&P.x>c.at){S.spawned.add(i);c.list.forEach((t,k)=>pcSpawn(t,c.x+(k%2?1:-1)*(60+k*46)))}});

    S.airT-=dt;
    if(S.airT<=0&&P.x>600&&overPit(P.x)||S.airT<=-3){S.airT=R(6,9);if(pcAlive(e=>e.d.fly)<2){const side=Math.random()<.5?-1:1;pcSpawn(Math.random()<.5?'wasp':'dragonfly',P.x+side*520)}}

    const arch=A.arch;
    if(!S.done&&P.x>arch-70){
      if(pcAlive()===0){S.done=1;S.doneT=0;word(P.x,P.y-180,'THE OTHER SIDE','#8dffb0',34);sfx('full');stars(P.x,P.y-80,16,'#8dffb0')}
      else if(!S.said){S.said=1;word(P.x,P.y-175,'THE ARCH IS WATCHED','#ff9ee6',24)}
    }
    if(S.done){S.doneT+=dt;if(S.doneT>1.3&&!S.gone){S.gone=1;nextArea()}}
  },
  ground(S,cam){return false},
  back(S){
    const A=G.area;if(!A.pits)return;

    for(const [a,b] of A.pits){
      const g=X.createLinearGradient(0,FLOOR-14,0,FLOOR+330);g.addColorStop(0,'#0b0714');g.addColorStop(.35,'#06030c');g.addColorStop(1,'#000');
      X.fillStyle=g;X.fillRect(a,FLOOR-14,b-a,360);
      X.fillStyle='#1b2a1c';X.beginPath();X.moveTo(a-6,FLOOR-14);
      for(let y=0;y<=70;y+=10)X.lineTo(a+8+((y*37)%17),FLOOR-14+y);
      X.lineTo(a-6,FLOOR+60);X.fill();
      X.beginPath();X.moveTo(b+6,FLOOR-14);for(let y=0;y<=70;y+=10)X.lineTo(b-8-((y*53)%17),FLOOR-14+y);X.lineTo(b+6,FLOOR+60);X.fill();

      X.save();X.globalAlpha=.22;X.fillStyle='#9fd2c0';for(let i=0;i<7;i++){const x=a+((i*131+S.t*18)%(b-a)),y=FLOOR+10+Math.sin(S.t*.8+i)*8;X.beginPath();X.ellipse(x,y,60,10,0,0,TAU);X.fill()}X.restore();
      spr('trRockMound',a+22,FLOOR+22,120,0,1,1,.9);spr('trRockMound',b-22,FLOOR+22,120,0,-1,1,.9);
    }

    const ar=A.arch;spr('trVineArch',ar,FLOOR-95,250,0,1,1,1);

    for(const v of S.vines){
      const hx=v.x+v.L*Math.sin(v.th),hy=VN.ay+v.L*Math.cos(v.th),on=S.v===v;
      X.save();X.strokeStyle='#33261a';X.lineWidth=on?5:4;X.lineCap='round';X.beginPath();X.moveTo(v.x,VN.ay-30);
      X.quadraticCurveTo(v.x+(hx-v.x)*.45+Math.sin(S.t*2+v.ph)*3,VN.ay+(hy-VN.ay)*.55,hx,hy);X.stroke();
      X.strokeStyle=on?'#c8ffd8':'#4c7a3c';X.lineWidth=1.5;X.stroke();
      X.translate(v.x,VN.ay);X.rotate(-v.th);X.globalAlpha=.95;
      const i=IMG.vineA;if(i&&i.width){const w=54,h=v.L+34;X.drawImage(i,-w/2,-6,w,h)}
      X.restore();
      if(!on){X.save();X.fillStyle='#8dffb0';X.globalAlpha=.45+Math.sin(S.t*4+v.ph)*.2;X.beginPath();X.arc(hx,hy,7,0,TAU);X.fill();X.restore()}
    }
  },
  player(S,draw){
    if(!S.v){draw();return}
    X.save();X.translate(P.x,P.y-100);X.rotate(-S.v.th*.4);X.translate(-P.x,-(P.y-100));draw();X.restore();
  },
  hud(S){
    if(S.hint>0){X.save();X.globalAlpha=Math.min(1,S.hint);X.font='22px "VT323",monospace';X.textAlign='center';X.fillStyle='#000';X.fillText('JUMP TO GRAB A VINE  ·  JUMP AGAIN TO LET GO  ·  ← → TO SWING',W/2+1,H-24);X.fillStyle='#8dffb0';X.fillText('JUMP TO GRAB A VINE  ·  JUMP AGAIN TO LET GO  ·  ← → TO SWING',W/2,H-25);X.restore()}
  }
};

const CART={x:1500,deckY:FLOOR-34,w:210,speed:430,need:12};
PIECES.cart={
  enter(A){
    const S={scroll:0,speed:0,kills:0,spawnT:1.8,phase:'ride',ct:0,rot:0,wrap:Math.max(1200,A.w-W-CART.x-400),jolt:3,gone:0,debris:0};
    vehicleDeck(S,CART.x-CART.w/2,CART.deckY,CART.w);
    P.x=CART.x;P.y=CART.deckY;P.vy=0;P.ground=true;P.face=1;G.cam=CART.x-W/2;
    return S;
  },
  pre(dt,S){
    if(S.phase==='ride'){S.speed=lerp(S.speed,CART.speed,1-Math.pow(.2,dt))}
    else if(S.phase==='crash'){S.speed=lerp(S.speed,S.ct<1.5?CART.speed*1.3:0,1-Math.pow(S.ct<1.5?.3:.001,dt))}
    vehicleStep(S,dt,S.speed,S.wrap);S.rot+=S.speed*dt/46;
  },
  post(dt,S){
    S.ct+=S.phase==='crash'?dt:0;
    if(S.phase==='ride'){
      if(shake<2.4&&FEEL.shake)shake=2.4;
      vehicleKeep(S);
      S.jolt-=dt;if(S.jolt<=0){S.jolt=R(3.6,5.4);sfx('rattle');shake=Math.max(shake,7);if(P.ground&&P.state==='free'){P.vy=-230;P.ground=false}}

      S.spawnT-=dt;
      if(S.spawnT<=0){S.spawnT=R(2.4,3.4);
        if(pcAlive()<5){const side=Math.random()<.7?1:-1,n=1+(Math.random()<.4?1:0);
          for(let k=0;k<n;k++){const fly=Math.random()<.35,t=fly?['wasp','pixie','moth','dragonfly'][Math.floor(R(0,4))]:['lurker','logger','tumbler','spider','capling'][Math.floor(R(0,5))];
            pcSpawn(t,P.x+side*(470+k*90))}}}
      for(const e of G.enemies)if(!e.dead&&Math.abs(e.x-P.x)>760)e.dead=true;
      if(S.kills>=CART.need){S.phase='crash';S.ct=0;word(P.x,P.y-190,'HOLD ON!!','#ffe56b',44);sfx('warn');for(const e of G.enemies)e.dead=true;glitch=.4}
    }else if(S.phase==='crash'){
      if(S.ct<1.4){shake=Math.max(shake,5+S.ct*7)}
      else if(!S.crashed){
        S.crashed=true;sfx('boom');shake=34;flash=1;flashCol='#fff';hitstop=.18;glitch=.8;
        G.area.solids=[];S.deck=null;
        const d=CART.x;
        for(const [k,w,vx,vy] of[['trWheel',90,-260,-700],['trWheel',90,300,-640],['trLog',150,60,-760],['trCrate',70,-120,-520],['trLogBroke',120,200,-560]])
          G.debris.push({k,x:d+R(-40,40),y:CART.deckY+20,w,rot:0,vx:vx+R(-50,50),vy,vr:R(-8,8),t:0,fl:FLOOR+30});
        dust(d,FLOOR,22);stars(d,FLOOR-60,24,'#ffe56b');
        P.vx=340;P.vy=-880;P.ground=false;P.state='free';P.move=null;P.hop=0;P.inv=2;word(P.x,P.y-170,'CRASH!','#ff4d6a',54);
      }
      if(S.crashed&&!S.gone&&S.ct>3.6){S.gone=1;nextArea()}
      else if(S.crashed&&!S.said&&S.ct>2){S.said=1;word(CART.x+160,FLOOR-130,'THE BOTTOM.','#fff',38)}
    }
  },
  kill(e,S){if(S.phase!=='ride')return;S.kills++;if(S.kills<CART.need)word(e.x,e.y-e.h-12,S.kills+'/'+CART.need,'#ffe56b',20)},
  back(S){
    const D=S.deck;

    const ty=FLOOR+40,off=(S.scroll*1.0)%80;
    X.save();
    X.fillStyle='#120a08';X.fillRect(0,ty-2,G.area.w,16);
    X.fillStyle='#4a3a2c';for(let x=-80;x<G.area.w+80;x+=80)X.fillRect(x-off+G.cam%1,ty+2,22,12);
    X.fillStyle='#a8a2b2';X.fillRect(0,ty-5,G.area.w,4);X.fillStyle='#ffffff40';X.fillRect(0,ty-5,G.area.w,1);
    X.restore();
    if(!D&&!S.crashed)return;
    if(D){
      const j=Math.sin(S.t*43)*(S.phase==='ride'?1.3:0),x=D.x,y=D.y+j;
      for(const wx of[x+52,x+D.w-52]){spr('trWheel',wx,y+36,92,S.rot);}
      X.fillStyle='#2a1a0e';X.fillRect(x+10,y+12,D.w-20,10);
      let g=X.createLinearGradient(0,y,0,y+18);g.addColorStop(0,'#9b6c3f');g.addColorStop(1,'#5a3a1e');X.fillStyle=g;X.fillRect(x,y,D.w,18);
      X.strokeStyle='#3a2410';X.lineWidth=2;for(let px=x+34;px<x+D.w;px+=34){X.beginPath();X.moveTo(px,y);X.lineTo(px,y+18);X.stroke()}
      X.strokeRect(x,y,D.w,18);X.fillStyle='#ffffff22';X.fillRect(x,y,D.w,2);
      for(const sx of[x-2,x+D.w-8]){X.fillStyle='#7a5230';X.fillRect(sx,y-30,10,48);X.strokeStyle='#3a2410';X.strokeRect(sx,y-30,10,48)}

      X.fillStyle='#5a3a1e';X.fillRect(x+D.w,y+8,34,6);
    }
  },
  front(S,cam,t){

    const d=Math.min(S.wrap-S.scroll,S.scroll),a=clamp(1-d/260,0,.9);
    if(a>.01){X.save();X.globalAlpha=a;const g=X.createLinearGradient(0,0,0,H);g.addColorStop(0,'#030a05');g.addColorStop(.5,'#06140a');g.addColorStop(1,'#020503');X.fillStyle=g;X.fillRect(0,0,W,H);X.restore();
      X.save();X.globalAlpha=a*.9;for(let i=0;i<5;i++){spr('trBushBig',(i*230+S.scroll*2.3)%(W+300)-80,i%2?H-30:30,320,0,1,i%2?1:-1)}X.restore()}
  },
  hud(S){
    const n=Math.min(S.kills,CART.need),bw=240,x=W/2-bw/2,y=56;
    X.save();X.fillStyle='#000a';X.fillRect(x-4,y-4,bw+8,34);X.fillStyle='#1a0e08';X.fillRect(x,y+14,bw,10);
    X.fillStyle='#ffe56b';X.fillRect(x+1,y+15,(bw-2)*n/CART.need,8);
    X.font='20px "VT323",monospace';X.textAlign='center';X.fillStyle='#fff';
    X.fillText(S.phase==='ride'?'THE BRAKES ARE GONE  ·  '+n+' / '+CART.need:'HOLD ON',W/2,y+11);X.restore();
  }
};

{
  const gB=pcBase(5,2,{name:'THE GORGE',sub:'the other side keeps moving away.',song:'lacewing',stars:0,
    ledges:[[0,.16],[.29,.385],[.5,.595],[.71,.805],[.885,1]]});
  const cB=pcBase(5,6,{name:'THE LONG WAY DOWN',sub:'nobody built this hill for a cart.',song:'lacewing'});
  gB.piece='vines';cB.piece='cart';

  const L=gB.w,fr=f=>Math.round(f*L);
  gB.crews=[{at:fr(.2),x:fr(.335),list:['lurker']},{at:fr(.42),x:fr(.545),list:['tumbler','lurker']},{at:fr(.62),x:fr(.755),list:['logger','spider']},{at:fr(.8),x:fr(.94),list:['logger','lurker','tumbler','pixie']}];
  gB.arch=fr(.965);
  const rk=['5-6','5-5'];for(const k of rk){if(FG_WALLS[k]){FG_WALLS['5-'+(+k[2]+1)]=FG_WALLS[k];delete FG_WALLS[k]}}
  const ar=LEVELS[5].areas;ar.splice(5,0,gB);ar.splice(ar.length-1,0,cB);
}

const TX={stop:1250,roofY:FLOOR-104,w:250,deckW:140,speed:520,
  waves:[['boombox','boombox'],['boombox','boombox','boombox'],['boombox','boombox','boombox','boombox'],['subwoof']]};
const TX_CARS=['redcar','van','sedan','police','carK'];
PIECES.taxi={
  enter(A){
    const S={phase:'wait',dial:0,wave:0,clear:0,taxiX:-400,kills:0,rot:0,scrollOn:false,spd:0,said:0,boarded:0,end:0,fare:0};
    P.x=380;P.y=FLOOR;G.cam=0;P.face=1;
    G.area.solids=[];
    return S;
  },
  pre(dt,S){
    if(S.phase==='dial'){S.dial+=dt;if(S.dial>3.4){S.phase='arrive';sfx('horn')}}
    if(S.phase==='arrive'){S.taxiX=lerp(S.taxiX,TX.stop,1-Math.pow(.06,dt));if(Math.abs(S.taxiX-TX.stop)<2){S.taxiX=TX.stop;S.phase='board';vehicleDeck(S,TX.stop-TX.deckW/2,TX.roofY,TX.deckW);word(TX.stop,TX.roofY-90,'CLIMB ON','#ffe56b',30);sfx('ui')}}
    if(S.phase==='ride'||S.phase==='stop'){
      S.spd=lerp(S.spd,S.phase==='ride'?TX.speed:0,1-Math.pow(S.phase==='ride'?.3:.04,dt));
      vehicleStep(S,dt,S.spd,S.wrap);S.rot+=S.spd*dt/40;
    }
  },
  post(dt,S){
    const btn=document.getElementById('pcbtn');if(btn)btn.hidden=!(S.phase==='wait'&&G.mode==='play');
    if(S.phase==='wait'||S.phase==='dial'||S.phase==='arrive'){P.x=clamp(P.x,80,TX.stop+420)}
    if(S.phase==='wait'&&!S.said&&G.time>1.2){S.said=1;word(P.x,P.y-190,'TOO FAR TO WALK','#ffe56b',30)}
    if(S.phase==='board'){
      const D=S.deck;if(P.ground&&Math.abs(P.y-D.y)<3&&P.x>D.x&&P.x<D.x+D.w){S.boarded+=dt;if(S.boarded>.35){S.phase='ride';S.scroll=0;S.wrap=Math.max(1500,G.area.w-W-TX.stop-500);S.rideT=0;sfx('rev');glitch=.3;word(P.x,P.y-190,'DRIVE','#fff',34)}}else S.boarded=0;
      P.x=clamp(P.x,80,TX.stop+420);
    }
    if(S.phase==='ride'||S.phase==='stop'){
      vehicleKeep(S);S.rideT=(S.rideT||0)+dt;
      if(S.phase==='ride'){
        if(shake<1.6&&FEEL.shake)shake=1.6;
        S.wave=Math.min(S.wave,TX.waves.length);
        if(S.cur===undefined||S.cur===null){
          S.clear+=dt;
          if(S.clear>(S.wave?1.8:1.2)&&S.wave<TX.waves.length){const list=TX.waves[S.wave];S.cur=list.length;S.curN=list.length;
            word(P.x,P.y-200,S.wave===TX.waves.length-1?'SOMETHING BIG':'WAVE '+(S.wave+1),'#ff9ee6',32);sfx('wave');
            list.forEach((t,k)=>pcSpawn(t,P.x+(k%2?-1:1)*(430+k*70),{role:undefined}));S.clear=0}
          else if(S.wave>=TX.waves.length){S.phase='stop';S.stopT=0;word(P.x,P.y-170,'ARRIVING','#8dffb0',30)}
        }else if(!pcAlive()){S.cur=null;S.wave++;S.clear=0;G.pickups.push({x:P.x+R(-40,40),y:FLOOR-300,vy:0,t:0})}
      }
      if(S.phase==='stop'){S.stopT+=dt;
        if(S.spd<8&&!S.fare){S.fare=1;word(P.x,P.y-190,'FARE: ♪   (ON THE HOUSE)','#ffe56b',28);sfx('full');stars(P.x,P.y-80,14,'#ffe56b')}
        if(S.stopT>3.4&&!S.end){S.end=1;nextArea()}}
    }
  },
  kill(e,S){S.kills++},
  back(S){
    const ty=FLOOR;

    if(S.scroll!==undefined){
      for(let k=0;k<5;k++){const sp=1.9,x=(((k*650-S.scroll*sp)%3250)+3250)%3250-300+G.cam-200,key=TX_CARS[k%TX_CARS.length];
        X.save();X.globalAlpha=.78;spr(key,x,FLOOR-34+((k*7)%5),210,0,-1,1);X.restore()}
    }
    if(S.taxiX>-300){
      const bob=S.phase==='ride'||S.phase==='stop'?Math.sin(S.t*21)*1.4+Math.sin(S.t*9)*.8:0,w=TX.w;
      X.save();X.fillStyle='#0008';X.beginPath();X.ellipse(S.taxiX,FLOOR+3,w*.46,9,0,0,TAU);X.fill();X.restore();
      const i=IMG.taxi,h=i&&i.width?w*i.height/i.width:0;
      spr('taxi',S.taxiX,FLOOR+4-h/2+bob,w,0,1,1);

      if(S.phase==='ride'||S.phase==='stop'){X.save();X.globalAlpha=.55;X.strokeStyle='#ddd';X.lineWidth=2;for(const wx of[-w*.30,w*.28]){X.beginPath();X.arc(S.taxiX+wx,FLOOR-14+bob,15,S.rot,S.rot+1.3);X.stroke()}X.restore()}
      if(S.phase==='ride'){X.save();X.fillStyle='#ffffff30';for(let k=0;k<4;k++){const px=S.taxiX-w*.5-((S.t*300+k*60)%240);X.fillRect(px,FLOOR-8-k*9,40+k*10,2)}X.restore()}
    }
  },
  front(S,cam,t){
    if(S.scroll===undefined)return;
    const d=Math.min(S.wrap-S.scroll,S.scroll),a=clamp(1-d/260,0,.92);
    if(a>.01){X.save();X.globalAlpha=a;const g=X.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05040e');g.addColorStop(.6,'#0a0818');g.addColorStop(1,'#030208');X.fillStyle=g;X.fillRect(0,0,W,H);
      X.globalAlpha=a*.8;X.fillStyle='#ffe9a8';for(let i=0;i<9;i++){const x=(i*130+S.scroll*3.1)%(W+200)-60;X.fillRect(x,70+(i%3)*26,70,3)}X.restore()}
  },
  hud(S){

    if(S.phase==='dial'||(S.phase==='wait'&&S.dial>0)){
      const i=IMG.phone;if(i&&i.width){
        const w=118,h=w*i.height/i.width,x=W-w/2-34,y=H-h/2-18;
        X.save();X.translate(x,y);const wob=S.phase==='dial'?Math.sin(S.dial*34)*.012:0;X.rotate(wob-.04);
        X.drawImage(i,-w/2,-h/2,w,h);
        const lines=S.dial<1.0?['T A X I','']:S.dial<2.4?['CALLING...','TAXI CO. 24H']:['CONNECTED','ETA 00:0'+Math.max(0,Math.ceil(3.4-S.dial))];
        X.fillStyle='#16241a';X.font='19px "VT323",monospace';X.textAlign='center';
        X.fillText(lines[0],0,-h/2+h*.205);X.fillText(lines[1],0,-h/2+h*.255);
        X.restore();
      }
    }
    if(S.phase==='ride'&&S.cur!==undefined&&S.cur!==null){
      X.save();X.font='20px "VT323",monospace';X.textAlign='center';X.fillStyle='#000a';X.fillRect(W/2-120,56,240,26);X.fillStyle='#ffd84a';
      X.fillText('NOISE COMPLAINT  ·  '+(S.wave+1)+' / '+TX.waves.length,W/2,75);X.restore();
    }
  }
};

function pcDial(){
  const S=PC.s;if(!S||G.area.piece!=='taxi'||S.phase!=='wait')return;
  S.phase='dial';S.dial=0;auInit();sfx('ui');
  const b=document.getElementById('pcbtn');if(b)b.hidden=true;
}
function setupPieces(){
  const b=document.createElement('button');b.id='pcbtn';b.hidden=true;b.textContent='CALL TAXI';b.onclick=()=>{auInit();pcDial()};document.body.appendChild(b);
  addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&G.mode==='play'&&e.target.tagName!=='INPUT'){pcDial()}});
}
{const _la=loadArea;loadArea=function(i,t,c){const b=document.getElementById('pcbtn');if(b)b.hidden=true;_la(i,t,c)}}

{
  const tB=pcBase(2,1,{name:'THE NEXT BLOCK',sub:'the last broadcast is on the other side of town.',song:'city'});
  delete tB.chaos;tB.piece='taxi';
  const ar=LEVELS[2].areas;ar.splice(ar.length-1,0,tB);
}

const HL={Y:[402,102,-198],LID:-498,HW:90,MAZE:.4,SPAN:1900,BACK:380};
PIECES.hall={
  waves:true,
  enter(A){
    const W=A.w,M=Math.round(W*HL.MAZE/10)*10,wallX=W-HL.BACK,Y=HL.Y;
    const slab=(y,x0,x1,holes)=>{const out=[];let at=x0;for(const h of[...holes].sort((a,b)=>a-b)){const a=h-HL.HW,b=h+HL.HW;if(a>at)out.push({x:at,y,w:a-at,h:20});at=b}if(at<x1)out.push({x:at,y,w:x1-at,h:20});return out};
    const wall=(x,floorY)=>({x:x-17,y:floorY-280+20,w:34,h:280-20,pillar:1});
    const X1=M+HL.SPAN,m=o=>M+o;
    const solids=[
      ...slab(Y[1],M,X1,[m(110),m(1650)]),
      ...slab(Y[2],M,X1,[m(340),m(720),m(900),m(1500)]),
      {x:M,y:HL.LID,w:HL.SPAN,h:20},
      wall(m(520),Y[1]),wall(m(1250),Y[1]),
      wall(m(800),Y[2])
    ];

    const steps=[];for(const [h,fb] of[[m(110),Y[0]],[m(340),Y[1]],[m(900),Y[1]]]){steps.push({x:h-250,y:fb-75,w:110},{x:h-150,y:fb-150,w:110},{x:h-52,y:fb-225,w:104})}
    for(const s of steps)A.plats.push(climbStep(3,s.x,s.y,s.w));

    const wl={x:wallX,y:-320,w:64,h:722,wall:1};solids.push(wl);
    A.solids=solids;
    A.dyn={M,wallX,wl,at:{x:m(1790),y:Y[2]}};
    const S={has:false,fuse:-1,blown:false,hint:7,said:0,near:0,sparks:0,gone:0,pick:false,wallT:0};
    return S;
  },
  post(dt,S){
    const A=G.area,D=A.dyn;if(!D)return;
    S.hint-=dt;

    if(!S.has&&Math.abs(P.x-D.at.x)<56&&Math.abs((P.y-60)-(D.at.y-40))<80){S.has=true;sfx('full');stars(D.at.x,D.at.y-40,18,'#ff6b4d');word(P.x,P.y-170,'DYNAMITE','#ff6b4d',38);flash=.25;flashCol='#ffd0c0'}

    const near=Math.abs(P.x-(D.wallX-8))<190&&!S.blown;
    if(near&&!S.has&&S.said<G.time-4){S.said=G.time;word(P.x,P.y-170,'SOLID. IT NEEDS SOMETHING LOUD.','#ff9ee6',24)}
    if(near&&S.has&&S.fuse<0){S.fuse=0;S.has=false;sfx('chase');word(P.x,P.y-170,'BACK UP','#ffe56b',34);
      for(const k of[-1,1])pcSpawn(k<0?'moth':'peeper',D.wallX+k*460)}
    if(S.fuse>=0&&!S.blown){
      S.fuse+=dt;const left=4.2-S.fuse;
      if(Math.floor(left)!==Math.floor(left+dt)&&left>0)sfx('tock');
      S.sparks-=dt;if(S.sparks<=0){S.sparks=.04;fx({k:'twinkle',x:D.wallX-26+R(-5,5),y:FLOOR-60+R(-4,4),vx:R(-90,90),vy:R(-220,-60),r:R(3,7),col:['#ffe56b','#ff9a3d','#fff'][Math.floor(R(0,3))],life:.35})}
      if(S.fuse>=4.2)hallBoom(S);
    }
    if(S.blown){
      S.wallT+=dt;
      if(!S.gone&&P.x>D.wallX+110){S.gone=1;word(P.x,P.y-180,'A HOLE IN THE ROOM','#fff',34);sfx('full')}
      if(S.gone&&P.x>D.wallX+230&&S.gone===1){S.gone=2;nextArea()}
    }
  },
  back(S){
    const A=G.area,D=A.dyn;if(!D)return;

    if(!S.has&&!S.blown&&S.fuse<0){
      const bob=Math.sin(S.t*3)*5;X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(D.at.x,D.at.y-40+bob,4,D.at.x,D.at.y-40+bob,90);g.addColorStop(0,'#ff6b4d88');g.addColorStop(1,'#ff6b4d00');X.fillStyle=g;X.fillRect(D.at.x-90,D.at.y-130,180,180);X.restore();
      spr('pcDyn',D.at.x,D.at.y-36+bob,78,Math.sin(S.t*2)*.05)}

    const wl=D.wl,x=wl.x,top=wl.y,bot=FLOOR+80;
    if(S.blown){
      const a=clamp(S.wallT/1.2,0,1);
      X.save();const g=X.createLinearGradient(x,0,x+400,0);g.addColorStop(0,'#fff8e0cc');g.addColorStop(1,'#fff8e000');X.globalAlpha=a;X.fillStyle=g;X.fillRect(x-30,top,430,bot-top);X.restore();
      spr('wdoorW',A.w-120,FLOOR-110,170,0,1,1,a);
    }else{
      X.save();
      let g=X.createLinearGradient(x,0,x+wl.w,0);g.addColorStop(0,'#2a2238');g.addColorStop(.5,'#3c3050');g.addColorStop(1,'#1a1426');X.fillStyle=g;X.fillRect(x,top,wl.w,bot-top);
      X.strokeStyle='#120c1c';X.lineWidth=2;
      for(let y=top;y<bot;y+=34){X.beginPath();X.moveTo(x,y);X.lineTo(x+wl.w,y);X.stroke();const o=((y-top)/34|0)%2?0:32;X.beginPath();X.moveTo(x+o,y);X.lineTo(x+o,y+34);X.stroke();X.beginPath();X.moveTo(x+o+wl.w/2,y);X.lineTo(x+o+wl.w/2,y+34);X.stroke()}
      X.strokeStyle='#ffe9b0';X.globalAlpha=.55;X.lineWidth=2;X.beginPath();X.moveTo(x+30,FLOOR-190);X.lineTo(x+44,FLOOR-150);X.lineTo(x+22,FLOOR-110);X.lineTo(x+38,FLOOR-60);X.stroke();
      X.globalAlpha=1;X.strokeStyle='#8a7aa8';X.lineWidth=3;X.strokeRect(x,top,wl.w,bot-top);
      X.restore();
    }

    if(S.fuse>=0&&!S.blown){spr('pcDyn',D.wallX-30,FLOOR-30,64,-.04);
      const left=Math.max(0,4.2-S.fuse);X.save();X.font='40px "VT323",monospace';X.textAlign='center';X.fillStyle='#000';X.fillText(left.toFixed(1),D.wallX-29,FLOOR-86);X.fillStyle=left<1.5?'#ff4d6a':'#ffe56b';X.fillText(left.toFixed(1),D.wallX-30,FLOOR-87);X.restore()}
  },
  hud(S){
    if(S.has){
      const i=IMG.pcDyn;X.save();X.fillStyle='#000a';X.fillRect(W-186,84,176,42);X.drawImage(i,W-182,86,52,43);X.font='20px "VT323",monospace';X.fillStyle='#ff9a7d';X.textAlign='left';X.fillText('DYNAMITE',W-126,102);X.fillStyle='#fff';X.fillText('→ THE WALL',W-126,120);X.restore();
    }else if(S.hint>0&&!S.blown){
      X.save();X.globalAlpha=Math.min(1,S.hint);X.font='22px "VT323",monospace';X.textAlign='center';X.fillStyle='#000';X.fillText('THE WALL AT THE END OF THE HALL IS SOLID. SOMETHING IN HERE IS LOUD.',W/2+1,H-24);X.fillStyle='#ffe0f0';X.fillText('THE WALL AT THE END OF THE HALL IS SOLID. SOMETHING IN HERE IS LOUD.',W/2,H-25);X.restore();
    }
  }
};
function hallBoom(S){
  const A=G.area,D=A.dyn;S.blown=true;S.wallT=0;
  sfx('boom');sfx('heavy');shake=42;flash=1;flashCol='#fff3d0';hitstop=.2;glitch=.7;
  A.solids=A.solids.filter(s=>s!==D.wl);
  for(let i=0;i<22;i++){const k=['trRockA','trRockB','trRockC','trPebble','trRockLow'][i%5];
    G.debris.push({k,x:D.wallX+R(0,60),y:FLOOR-R(20,260),w:R(36,96),rot:R(0,TAU),vx:R(-380,520),vy:R(-820,-120),vr:R(-9,9),t:0})}
  dust(D.wallX+30,FLOOR,26);stars(D.wallX+30,FLOOR-120,26,'#ffe56b');
  for(const e of G.enemies)if(!e.dead&&Math.abs(e.x-D.wallX)<460)hitEnemy(e,{dmg:320,kx:(e.x>D.wallX?1:-1)*420,ky:-520,stun:1.2,stop:.1,big:1,launch:1,snd:'heavy',id:'boom'});
  if(Math.abs(P.x-D.wallX)<260){P.vx=-440;P.vy=-340;P.ground=false;P.inv=Math.max(P.inv,1.2);P.state='free';P.move=null}
  word(D.wallX-10,FLOOR-230,'BOOM','#ffe56b',70);
}
{const _ex=exitAt;exitAt=()=>G.area&&G.area.piece==='hall'?null:_ex()}

{
  const H3=LEVELS[3].areas[1];
  delete PUZZLES['3-1'];
  H3.waves=[
    ['capling','moth','peeper'],['wallarm','scorpion','peeper'],['capling','capling','moth','peeper'],['wallarm','capling','scorpion','moth'],
    ['peeper','peeper','wallarm','capling','moth'],['wallarm','wallarm','scorpion','capling'],['capling','moth','wallarm','peeper','scorpion'],['wallarm','scorpion','peeper','capling','moth']];
  H3.sub='one hall. one wall. something loud.';H3.piece='hall';

  const m=MISSIONS[3];m.par.time+=150;m.par.slow+=220;
}

setupPieces();


const AMO={have:false,done:{},open:false};
try{AMO.have=localStorage.getItem('lh-disc')==='1';AMO.done=JSON.parse(localStorage.getItem('lh-amo')||'{}')||{}}catch(_){}
const amoSave=()=>{try{localStorage.setItem('lh-disc',AMO.have?'1':'0');localStorage.setItem('lh-amo',JSON.stringify(AMO.done))}catch(_){}};
const AMO_ITEM={name:'mix.exe',icon:'floppy',tint:'#6b6b7d',type:'Application',blurb:'Amo',run:()=>amoOpen()};
function syncAmo(){
  const L=FOLDERS.root.items,i=L.indexOf(AMO_ITEM);
  if(AMO.have&&i<0){const w=L.findIndex(f=>f.name==='wake_up.exe');L.splice(w>=0?w+1:L.length,0,AMO_ITEM)}
  else if(!AMO.have&&i>=0)L.splice(i,1);
}
syncAmo();
try{if(AMO.have&&typeof drawDesktop==='function')drawDesktop()}catch(_){}
window.addEventListener('load',()=>{try{syncAmo();if(AMO.have)drawDesktop()}catch(_){}});

const DSC={hx:4780,rise:120,topY:-1098};
{const _ma=mazeArea;mazeArea=function(B,key){const A=_ma(B,key);if(key==='0-3')discClimb(A);return A}}
function discClimb(A){
  const lidY=MZ_Y[2]-MZ_GAP,W=A.w,hx=DSC.hx;
  const lid=A.solids.find(s=>s.y===lidY&&s.x===0&&s.w===W);
  if(!lid)return;
  A.solids.splice(A.solids.indexOf(lid),1,{x:0,y:lidY,w:hx-70,h:20},{x:hx+70,y:lidY,w:W-hx-70,h:20});
  A.plats.push(climbStep(0,hx,lidY+150,124));
  const stops=[];
  for(let i=1;i<=5;i++){
    const y=lidY-i*DSC.rise,last=i===5;
    stops.push({x:last?hx:hx+(i%2?150:-150),y,w:last?330:150});
  }
  for(const s of stops)A.plats.push(climbStep(0,s.x,s.y,s.w));
  A.camMax=1560;
  A.disc={hx,doorX:hx,doorY:DSC.topY,top:stops[stops.length-1]};
}

const DISC={fade:0,room:null};
function discAudio(g){if(AU.ctx)AU.mus.gain.setTargetAtTime(g,AU.ctx.currentTime,.18)}
{const _u=update;update=function(dt){_u(dt);discTick(dt)}}
function discTick(dt){
  const A=G.area;if(!A)return;
  if(A.disc&&G.mode==='play'&&P.state!=='dead'){
    const f=clamp((-198-P.y)/(-198-DSC.topY),0,1);DISC.fade=f;
    discAudio(.34*Math.pow(1-f,1.4));
    if(wantsDoor(A.disc.doorX,A.disc.doorY))discEnter();
  }else if(A.piece==='discroom'){
  }else if(DISC.fade>0){DISC.fade=0;discAudio(.34)}
}
function discDoorArt(x,y,a){
  const w=118,i=IMG.doorWhite;if(!i||!i.width)return;const h=w*i.height/i.width;
  X.save();X.globalAlpha=a;spr('doorWhite',x,y-h/2,w);X.restore();
}
{const _dh=drawHazards;drawHazards=function(){
  const A=G.area;
  if(A&&A.disc){
    const d=A.disc,t=G.time;
    const near=clamp((-198-P.y)/300,0,1);
    X.save();
    X.globalCompositeOperation='lighter';
    const g=X.createLinearGradient(0,d.doorY-420,0,-498);
    g.addColorStop(0,'rgba(255,248,230,0)');g.addColorStop(1,'rgba(255,248,230,'+(.07+.05*Math.sin(t*1.3))+')');
    X.fillStyle=g;X.fillRect(d.hx-70,d.doorY-420,140,d.doorY*-1+(-498)+420);
    X.restore();
    discDoorArt(d.doorX,d.doorY,.35+.65*near);
    if(Math.abs(P.x-d.doorX)<110&&Math.abs(P.y-d.doorY)<30)doorLabel(d.doorX,d.doorY-170,'^','#fff');
  }
  _dh();
}}
{const _hud=drawHUD;drawHUD=function(){
  _hud();
  const A=G.area;
  if(A&&A.disc&&DISC.fade>.05){X.save();X.globalAlpha=DISC.fade*.55;X.fillStyle='#000';X.fillRect(0,0,W,H);
    const g=X.createRadialGradient(W/2,H/2,H*.15,W/2,H/2,H*.9);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.9)');X.globalAlpha=DISC.fade;X.fillStyle=g;X.fillRect(0,0,W,H);X.restore()}
}}

function discEnter(){
  const A=G.area;
  const R_={name:'',sub:'',song:A.song,w:1000,sky:['#040706','#0a1210','#121c19'],ground:['#222c28','#080c0b'],checker:1,props:[],waves:[],plats:[],piece:'discroom',camMax:0};
  G.sub={area:A,x:P.x,y:P.y,face:P.face,pickups:G.pickups,enemies:G.enemies,cam:G.cam,wave:G.wave,camY:G.camY};
  Object.assign(G,{area:R_,pickups:[],enemies:[],shots:[],drops:[],hazards:[],debris:[],summons:[],echoes:[],banner:0,cam:0,camY:0});
  FX=[];resetPlayer0(150,1);
  PC.s=PIECES.discroom.enter(R_);PC.s.t=0;
  if(AU.ctx)AU.mus.gain.setTargetAtTime(0,AU.ctx.currentTime,.05);
  sfx('openDir');glitch=.5;flash=.6;flashCol='#fff';
}
function discLeave(){
  const s=G.sub;if(!s||G.area.piece!=='discroom')return;
  G.sub=null;PC.s=null;
  Object.assign(G,{area:s.area,pickups:s.pickups,wave:s.wave,enemies:s.enemies,shots:[],drops:[],hazards:[],debris:[],summons:[],banner:0,camY:s.camY});
  FX=[];resetPlayer0(s.x,s.face);P.y=s.y;P.inv=1.2;G.cam=clamp(s.x-W/2,0,Math.max(0,G.area.w-W));
  sfx('chase');glitch=.5;flash=.3;flashCol='#fff';
}
const DR={door:110,disc:720,tv:860,port:330,win:520};
PIECES.discroom={
  enter(){return{got:AMO.have,said:0,lamp:0}},
  post(dt,S){
    if(!S.got&&wantsDoor(DR.disc,402)){
      S.got=true;AMO.have=true;amoSave();syncAmo();
      sfx('full');flash=.5;flashCol='#fff';stars(DR.disc,360,22,'#cfd6ff');
      word(DR.disc,300,'FLOPPY DISC','#fff',38);
      setTimeout(()=>{if(G.area&&G.area.piece==='discroom')word(P.x,P.y-190,'something new is on your desktop','#cfd6ff',22)},1700);
    }
    if(wantsDoor(DR.door,402))discLeave();
  },
  back(S){
    const A=G.area,t=G.time,w=A.w;
    X.save();
    let g=X.createLinearGradient(0,-300,0,402);g.addColorStop(0,'#0b1512');g.addColorStop(1,'#16231e');
    X.fillStyle=g;X.fillRect(0,-300,w,702);
    X.fillStyle='#ffffff08';for(let x=0;x<w;x+=46)X.fillRect(x,-300,22,702);
    X.fillStyle='#050807';X.fillRect(0,376,w,26);
    X.fillStyle='#0003';X.fillRect(0,-300,w,300);
    const wx=DR.win,gl=X.createLinearGradient(0,60,0,330);gl.addColorStop(0,'#f4f2ee');gl.addColorStop(1,'#bdbab4');
    X.fillStyle=gl;X.fillRect(wx-46,70,92,250);
    X.fillStyle='#0a100e';X.fillRect(wx-3,70,6,250);X.fillRect(wx-46,170,92,6);X.fillRect(wx-52,64,104,7);X.fillRect(wx-52,318,104,8);X.fillRect(wx-52,64,6,262);X.fillRect(wx+46,64,6,262);
    X.globalCompositeOperation='lighter';
    const cone=X.createLinearGradient(wx,326,wx+120,402);cone.addColorStop(0,'rgba(245,243,236,.20)');cone.addColorStop(1,'rgba(245,243,236,0)');
    X.fillStyle=cone;X.beginPath();X.moveTo(wx-46,326);X.lineTo(wx+46,326);X.lineTo(wx+230,402);X.lineTo(wx+60,402);X.closePath();X.fill();
    X.globalCompositeOperation='source-over';
    const h=(k,wd)=>{const i=IMG[k];return i&&i.width?wd*i.height/i.width:wd};
    spr('portrait',DR.port,150,92,.02);
    discDoorArt(DR.door,402,1);
    spr('oldtv',DR.tv,402-h('oldtv',150)/2,150);
    X.fillStyle='#fff';
    if(!S.got){
      const bob=Math.sin(t*2)*3;
      X.globalCompositeOperation='lighter';
      const rg=X.createRadialGradient(DR.disc,390,4,DR.disc,390,110);rg.addColorStop(0,'rgba(210,220,255,.40)');rg.addColorStop(1,'rgba(210,220,255,0)');
      X.fillStyle=rg;X.fillRect(DR.disc-120,270,240,140);
      X.globalCompositeOperation='source-over';
      X.fillStyle='#0006';X.beginPath();X.ellipse(DR.disc,398,34,7,0,0,7);X.fill();
      spr('floppy',DR.disc,372+bob*.4,60,.18);
      if(Math.abs(P.x-DR.disc)<90)doorLabel(DR.disc,300,'^ to take','#fff');
    }
    if(Math.abs(P.x-DR.door)<90)doorLabel(DR.door,200,'^ to leave','#fff');
    X.restore();
  },
  hud(S){
    S.lamp+=.016;
    const fl=.82+.1*Math.sin(G.time*31)*Math.sin(G.time*7.3)+(Math.sin(G.time*.9)>.985?-.5:0);
    X.save();
    const g=X.createRadialGradient(W/2,H*.55,H*.12,W/2,H*.55,H*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+clamp(fl,.4,.95)+')');
    X.fillStyle=g;X.fillRect(0,0,W,H);
    X.restore();
  }
};

const AMOUI={};
const $a=id=>document.getElementById(id);
function amoTick(f=1800,v=.16,d=.02,type='square'){
  if(!AU.ctx)return;
  const c=AU.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(AU.sfxVol||c.destination);o.start(t);o.stop(t+d+.02);
}
function amoLogo(cv,wpx){
  const i=IMG.amosmoke;if(!i||!i.width)return;
  const hpx=Math.round(wpx*i.height/i.width);cv.width=wpx;cv.height=hpx;
  const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,wpx,hpx);c.drawImage(i,0,0,wpx,hpx);
  const d=c.getImageData(0,0,wpx,hpx),a=d.data;
  for(let k=0;k<a.length;k+=4)for(let j=0;j<3;j++)a[k+j]=Math.round(a[k+j]/255*5)/5*255;
  c.putImageData(d,0,0);
}
function amoMake(){
  if(AMOUI.root)return;
  const r=document.createElement('div');r.id='amo';r.hidden=true;
  r.innerHTML='<div class="amowin" role="dialog" aria-label="Amo">'
   +'<div class="amobar"><span class="amoic"></span><b>Amo</b><span class="amobtns"><button type="button" class="amob" id="amomin" tabindex="-1" aria-label="Minimise">_</button><button type="button" class="amob" id="amomax" tabindex="-1" aria-label="Maximise">&#9633;</button><button type="button" class="amob amox" id="amox" aria-label="Close">&#10005;</button></span></div>'
   +'<div class="amomenu"><span>File</span><span>View</span><span>Help</span></div>'
   +'<div class="amobody" id="amobody">'
   +'<div class="amoscr amoboot" id="amoboot"><canvas id="amologo"></canvas><div class="amoname">Amo</div><div class="amoload" id="amoload"></div></div>'
   +'<div class="amoscr amomn" id="amomn" hidden><div class="amoside"><canvas id="amologo2"></canvas><b>Amo</b></div>'
   +'<div class="amolist"><p>Select a program to run:</p>'
   +'<button type="button" class="amogm" data-g="temp"><i>1</i><span>Temporary</span><em id="amotick"></em></button>'
   +'<button type="button" class="amogm" data-g="b" disabled><i>2</i><span>????????</span></button>'
   +'<button type="button" class="amogm" data-g="c" disabled><i>3</i><span>????????</span></button></div></div>'
   +'<div class="amoscr amogame" id="amogame" hidden><canvas id="tmpcv" width="160" height="120"></canvas><canvas id="tmpfx" width="160" height="120"></canvas>'
   +'<div id="tmptext" hidden></div><div id="tmpbig"></div><div id="tmphint"></div><button type="button" id="tmpuse" hidden>USE</button><div id="tmpring" hidden><i></i></div></div>'
   +'</div><div class="amostat"><span id="amost">Ready</span><span class="amover">Amo 0.9</span></div></div>';
  document.body.appendChild(r);
  AMOUI.root=r;
  $a('amox').onclick=amoClose;$a('amomin').onclick=amoClose;
  $a('amomax').onclick=()=>{r.classList.toggle('big');amoTick(900,.1,.02)};
  for(const b of r.querySelectorAll('.amogm'))b.onclick=()=>{if(b.disabled)return;amoTick(1200,.14,.03);if(b.dataset.g==='temp')tmpStart()};
  window.addEventListener('keydown',amoKey,true);
  window.addEventListener('keyup',amoKeyUp,true);
  tmpInputSetup();
}
function amoScreen(id){for(const s of AMOUI.root.querySelectorAll('.amoscr'))s.hidden=s.id!==id;AMO.screen=id}
function amoOpen(){
  auInit();amoMake();
  if(AMO.open)return;
  AMO.open=true;AMO.vol=AU.ctx?AU.mus.gain.value:.34;if(AMO.vol<.05)AMO.vol=.34;
  if(AU.ctx)AU.mus.gain.setTargetAtTime(0,AU.ctx.currentTime,.03);
  document.body.classList.add('amoon');AMOUI.root.hidden=false;AMOUI.root.classList.remove('big');
  $a('amost').textContent='Loading...';amoBoot();
}
function amoClose(){
  if(!AMO.open)return;
  tmpStop();clearInterval(AMO.bootT);AMO.open=false;AMOUI.root.hidden=true;document.body.classList.remove('amoon');
  if(document.exitPointerLock)try{document.exitPointerLock()}catch(_){}
  if(AU.ctx)AU.mus.gain.setTargetAtTime(AMO.vol||.34,AU.ctx.currentTime,.2);
  amoTick(700,.12,.03);
}
function amoBoot(){
  amoScreen('amoboot');amoLogo($a('amologo'),52);
  const L=$a('amoload');L.innerHTML='<i></i>'.repeat(14);let n=0;clearInterval(AMO.bootT);
  AMO.bootT=setInterval(()=>{
    if(!AMO.open){clearInterval(AMO.bootT);return}
    if(n<14){L.children[n].classList.add('on');amoTick(1300+n*70,.12,.018)}
    n++;if(n>16){clearInterval(AMO.bootT);amoMenu()}
  },210);
}
function amoMenu(){
  tmpStop();amoScreen('amomn');amoLogo($a('amologo2'),26);
  $a('amotick').textContent=AMO.done.temp?'\u2713':'';$a('amost').textContent='Ready';
}
function amoKey(e){
  if(!AMO.open)return;
  e.stopImmediatePropagation();
  const c=e.code;
  if(c==='Escape'){e.preventDefault();if(AMO.screen==='amogame')amoMenu();else amoClose();return}
  if(AMO.screen==='amogame'){
    if(['KeyW','KeyA','KeyS','KeyD','KeyE','Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(c))e.preventDefault();
    TMP.keys[c]=true;
    if(!e.repeat&&(c==='KeyE'||c==='Space'||c==='Enter'))TMP.useQ=true;
    return;
  }
  if(AMO.screen==='amomn'&&!e.repeat){
    if(c==='Digit1'||c==='Numpad1'||c==='Enter'){amoTick(1200,.14,.03);tmpStart()}
  }
}
function amoKeyUp(e){if(!AMO.open)return;e.stopImmediatePropagation();TMP.keys[e.code]=false}

const TMP={keys:{},useQ:false,on:false,raf:0,state:'idle',yaw:0,pitch:0,mv:{x:0,y:0},look:null,stick:null};
const m4={
  persp(f,a,n,fa){const t=1/Math.tan(f/2),nf=1/(n-fa);return[t/a,0,0,0,0,t,0,0,0,0,(fa+n)*nf,-1,0,0,2*fa*n*nf,0]},
  look(e,c,u){
    let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;
    let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz);xx/=l;xy/=l;xz/=l;
    const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
    return[xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1];
  },
  mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
};
const TMP_STEP=.42,TMP_CH=3.3,TMP_FOV=1.18;
function tmpMaze0(N,seed){
  let s=seed>>>0;const rnd=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  const S=2*N+1,map=[];for(let z=0;z<S;z++)map.push(new Array(S).fill(1));
  const st=[[1,1]];map[1][1]=0;
  while(st.length){
    const [x,z]=st[st.length-1];
    const nb=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dz])=>{const nx=x+dx,nz=z+dz;return nx>0&&nz>0&&nx<S-1&&nz<S-1&&map[nz][nx]===1});
    if(!nb.length){st.pop();continue}
    const [dx,dz]=nb[Math.floor(rnd()*nb.length)];
    map[z+dz/2][x+dx/2]=0;map[z+dz][x+dx]=0;st.push([x+dx,z+dz]);
  }
  const dist=[],par=[];for(let z=0;z<S;z++){dist.push(new Array(S).fill(-1));par.push(new Array(S).fill(null))}
  const q=[[1,1]];dist[1][1]=0;let far=[1,1];
  for(let i=0;i<q.length;i++){
    const [x,z]=q[i];if(dist[z][x]>dist[far[1]][far[0]])far=[x,z];
    for(const [dx,dz] of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(!map[nz][nx]&&dist[nz][nx]<0){dist[nz][nx]=dist[z][x]+1;par[nz][nx]=[x,z];q.push([nx,nz])}}
  }
  const maxD=dist[far[1]][far[0]];
  const hs=d=>{const t=d%24;return t<8?0:t<12?t-7:t<20?4:23-t};
  const hgt=[];for(let z=0;z<S;z++){hgt.push([]);for(let x=0;x<S;x++)hgt[z].push(dist[z][x]<0?0:hs(dist[z][x])*TMP_STEP)}
  const open=(x,z)=>!map[z][x];
  const ends=[];for(let z=1;z<S-1;z++)for(let x=1;x<S-1;x++)if(open(x,z)&&((open(x+1,z)?1:0)+(open(x-1,z)?1:0)+(open(x,z+1)?1:0)+(open(x,z-1)?1:0))===1&&!(x===far[0]&&z===far[1])&&!(x===1&&z===1))ends.push([x,z]);
  let basin=ends[0];{const ok=ends.filter(e=>dist[e[1]][e[0]]>=maxD*.45&&Math.hypot(e[0]-1,e[1]-1)>=S*.45),pool=ok.length?ok:ends,tg=maxD*.6;basin=pool[0];for(const e of pool)if(Math.abs(dist[e[1]][e[0]]-tg)<Math.abs(dist[basin[1]][basin[0]]-tg))basin=e}
  const dirOf=(x,z)=>{for(const [dx,dz] of[[1,0],[-1,0],[0,1],[0,-1]])if(open(x+dx,z+dz))return [dx,dz];return[1,0]};
  return{S,map,dist,par,hgt,far,maxD,basin,basinDir:dirOf(basin[0],basin[1]),exitDir:dirOf(far[0],far[1]),start:[1,1],startDir:dirOf(1,1)};
}

function tmpMaze(N,seed){
  const B=tmpMaze0(N,seed),K=3,S=B.S*K,map=[];
  for(let z=0;z<S;z++){map.push([]);for(let x=0;x<S;x++)map[z].push(B.map[(z/K)|0][(x/K)|0])}
  const c=b=>b*K+1;
  const pin=(b,d)=>[c(b[0])-d[0],c(b[1])-d[1]];
  const start=[c(1),c(1)],far=pin(B.far,B.exitDir),basin=pin(B.basin,B.basinDir);
  const dist=[],par=[];for(let z=0;z<S;z++){dist.push(new Array(S).fill(-1));par.push(new Array(S).fill(null))}
  const q=[start];dist[start[1]][start[0]]=0;
  for(let i=0;i<q.length;i++){
    const [x,z]=q[i];
    for(const [dx,dz] of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(!map[nz][nx]&&dist[nz][nx]<0){dist[nz][nx]=dist[z][x]+1;par[nz][nx]=[x,z];q.push([nx,nz])}}
  }
  const maxD=dist[far[1]][far[0]];
  const hs=d=>{const t=d%72;return t<24?0:t<36?((t-21)/3|0):t<60?4:(69-t)/3|0};
  const hgt=[];for(let z=0;z<S;z++){hgt.push([]);for(let x=0;x<S;x++)hgt[z].push(dist[z][x]<0?0:Math.max(0,hs(dist[z][x]))*TMP_STEP)}
  return{S,map,dist,par,hgt,far,maxD,basin,basinDir:B.basinDir,exitDir:B.exitDir,start,startDir:B.startDir};
}
function tmpTex(name){
  const H=name==='wall'?128:32,c=document.createElement('canvas');c.width=32;c.height=H;const x=c.getContext('2d'),d=x.createImageData(32,H),a=d.data;
  let s=name.length*977;const rn=()=>(s=(Math.imul(s,1103515245)+12345)>>>0)/4294967296;
  const put=(i,r,g,b)=>{a[i]=Math.max(0,Math.min(255,r));a[i+1]=Math.max(0,Math.min(255,g));a[i+2]=Math.max(0,Math.min(255,b));a[i+3]=255};
  for(let py=0;py<H;py++)for(let px=0;px<32;px++){
    const i=(py*32+px)*4,n=(rn()-.5)*2;
    let r,g,b;
    if(name==='wall'||name==='wallu'){
      const k=n*.8;
      if(name==='wall'&&py<36){
        const gx=px%8===0||py%8===0;r=122;g=156;b=156;
        if(gx){r=118;g=146;b=146}else if(py%8===1||px%8===1){r+=16;g+=14;b+=12}
      }else if(name==='wall'&&py<42){r=44;g=92;b=96}
      else{r=150;g=166;b=166}
      r+=k;g+=k;b+=k;
    }else if(name==='floor'){
      const ch=((px>>4)+(py>>4))%2;r=ch?104:98;g=ch?116:110;b=ch?126:120;const k=n*1.2;r+=k;g+=k;b+=k;
      if(px%16===0||py%16===0){r*=.86;g*=.86;b*=.88}
    }else if(name==='ceil'){
      r=206;g=212;b=214;const k=n*.8;r+=k;g+=k;b+=k;if(px%16===0||py%16===0){r*=.72;g*=.74;b*=.76}
    }else if(name==='riser'){
      r=132;g=136;b=140;const k=n*1;r+=k;g+=k;b+=k;if(py<4){r=206;g=176;b=44}else if(py%8===0){r*=.86;g*=.86;b*=.86}
    }else if(name==='exit'){
      const dx=(px-15.5)/15.5,dy=(py-15.5)/15.5,e=Math.max(Math.abs(dx),Math.abs(dy));
      if(e>.86){r=90;g=80;b=60}else{const k=1-e*.45;r=190*k;g=255*k;b=214*k}
    }else if(name==='lamp'){
      const e=Math.max(Math.abs((px-15.5)/15.5),Math.abs((py-15.5)/15.5));
      if(e>.84){r=150;g=160;b=166}else{r=232;g=248;b=255}
    }else if(name==='stone'){
      r=226;g=234;b=234;const k=n*1;r+=k;g+=k;b+=k;if(py%11===0){r*=.9;g*=.92;b*=.92}
    }else{
      r=36;g=96;b=120;const k=n*6;r+=k;g+=k;b+=k*1.5;if((px+py*3)%13===0){r+=50;g+=70;b+=70}
    }
    put(i,r,g,b);
  }
  x.putImageData(d,0,0);return c;
}
function tmpEntityArt(){
  const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');
  x.fillStyle='#030305';
  x.beginPath();x.ellipse(32,19,8.5,12,0,0,7);x.fill();
  x.beginPath();x.moveTo(26,28);x.lineTo(38,28);x.lineTo(46,80);x.lineTo(50,126);x.lineTo(14,126);x.lineTo(18,80);x.closePath();x.fill();
  x.lineWidth=5;x.lineCap='round';x.strokeStyle='#030305';
  x.beginPath();x.moveTo(22,36);x.lineTo(11,70);x.lineTo(13,108);x.stroke();
  x.beginPath();x.moveTo(42,36);x.lineTo(53,70);x.lineTo(51,108);x.stroke();
  const d=x.getImageData(0,0,64,128),a=d.data;for(let i=3;i<a.length;i+=4)a[i]=a[i]>110?255:0;x.putImageData(d,0,0);
  x.fillStyle='#e6ecff';x.fillRect(28,17,2,2);x.fillRect(34,17,2,2);
  return c;
}
function tmpGL(cv){
  const gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl)return null;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const p=gl.createProgram();
  gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec3 a_p;attribute vec2 a_t;attribute float a_s;uniform mat4 u_m;uniform vec3 u_c;varying vec2 v_t;varying float v_s;varying float v_d;void main(){gl_Position=u_m*vec4(a_p,1.);v_t=a_t;v_s=a_s;v_d=length(a_p-u_c);}'));
  gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D u_x;uniform vec3 u_f;uniform float u_far;uniform float u_glow;uniform float u_lv;varying vec2 v_t;varying float v_s;varying float v_d;void main(){vec4 c=texture2D(u_x,v_t);if(c.a<.5)discard;vec3 col=c.rgb*v_s;float f=clamp(v_d/u_far,0.,1.);f=f*f*(1.-u_glow*.9);col=mix(col,u_f,f);col=floor(col*u_lv+.5)/u_lv;gl_FragColor=vec4(col,1.);}'));
  gl.bindAttribLocation(p,0,'a_p');gl.bindAttribLocation(p,1,'a_t');gl.bindAttribLocation(p,2,'a_s');
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  const U={};for(const n of['u_m','u_c','u_x','u_f','u_far','u_glow','u_lv'])U[n]=gl.getUniformLocation(p,n);
  gl.enable(gl.DEPTH_TEST);
  return{gl,U};
}
function tmpTexture(gl,cv,rep){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  const w=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
  return t;
}
function tmpBuild(M){
  const L={wall:[],floor:[],ceil:[],riser:[],exit:[],stone:[],water:[],lamp:[],wallu:[]};
  const quad=(l,a,b,c,d,su,sv,sh)=>{const v=(p,u,w)=>L[l].push(p[0],p[1],p[2],u,w,sh);v(a,0,0);v(b,su,0);v(c,su,sv);v(a,0,0);v(c,su,sv);v(d,0,sv)};
  const wallQ=(l,x0,z0,x1,z1,yl,yh,sh)=>quad(l,[x0,yl,z0],[x1,yl,z1],[x1,yh,z1],[x0,yh,z0],Math.hypot(x1-x0,z1-z0),l==='wall'?(yh-yl)/4:yh-yl,sh);
  const S=M.S;
  for(let z=1;z<S-1;z++)for(let x=1;x<S-1;x++){
    if(M.map[z][x])continue;
    const h=M.hgt[z][x],c=h+TMP_CH;
    quad('floor',[x,h,z],[x+1,h,z],[x+1,h,z+1],[x,h,z+1],1,1,.95);
    quad('ceil',[x,c,z],[x+1,c,z],[x+1,c,z+1],[x,c,z+1],1,1,.8);
    if(x%6===3&&z%6===3&&!M.map[z+1][x+1]){const q=c-.02;quad('lamp',[x-.5,q,z-.5],[x+1.5,q,z-.5],[x+1.5,q,z+1.5],[x-.5,q,z+1.5],1,1,1)}
    const E=[[-1,0,x,z,x,z+1,.78],[1,0,x+1,z,x+1,z+1,.78],[0,-1,x,z,x+1,z,1],[0,1,x,z+1,x+1,z+1,1]];
    for(const [dx,dz,x0,z0,x1,z1,sh] of E){
      const nx=x+dx,nz=z+dz;
      if(M.map[nz][nx]){wallQ('wall',x0,z0,x1,z1,h,c,sh);continue}
      const nh=M.hgt[nz][nx];
      if(nh>h+.001)wallQ('riser',x0,z0,x1,z1,h,nh,sh*.95);
      else if(nh<h-.001)wallQ('wallu',x0,z0,x1,z1,nh+TMP_CH,c,sh*.8);
    }
  }
  const [fx,fz]=M.far,[edx,edz]=M.exitDir,eh=M.hgt[fz][fx];
  const ox=fx+.5-edx*.5+(-edx)*0,oz=fz+.5-edz*.5;
  {
    const px=fx+.5-edx*.499,pz=fz+.5-edz*.499,sx=edx?0:.42,sz=edz?0:.42;
    quad('exit',[px-sx,eh,pz-sz],[px+sx,eh,pz+sz],[px+sx,eh+2.5,pz+sz],[px-sx,eh+2.5,pz-sz],1,1,1);
  }
  const [bx,bz]=M.basin,bh=M.hgt[bz][bx],cx=bx+.5,cz=bz+.5;
  const box=(l,x0,y0,z0,x1,y1,z1,sh)=>{
    quad(l,[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],x1-x0,y1-y0,sh);quad(l,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],x1-x0,y1-y0,sh*.9);
    quad(l,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],z1-z0,y1-y0,sh*.8);quad(l,[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],z1-z0,y1-y0,sh*.85);
    quad(l,[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],x1-x0,z1-z0,sh);
  };
  box('stone',cx-.22,bh,cz-.22,cx+.22,bh+.7,cz+.22,1);
  box('stone',cx-.42,bh+.7,cz-.42,cx+.42,bh+.92,cz+.42,1);
  quad('water',[cx-.33,bh+.93,cz-.33],[cx+.33,bh+.93,cz-.33],[cx+.33,bh+.93,cz+.33],[cx-.33,bh+.93,cz+.33],1,1,1);
  return L;
}
function tmpStart(){
  tmpStop();
  const gcv=$a('tmpcv');
  let R_;try{R_=tmpGL(gcv)}catch(e){R_=null}
  if(!R_){$a('amost').textContent='This program cannot run on this machine.';return}
  amoScreen('amogame');$a('amost').textContent='Temporary';
  const {gl,U}=R_,seed=(Date.now()&0xffffff)^0x5a17;
  const M=tmpMaze(7,seed),L=tmpBuild(M);
  const bufs={},texs={},counts={};
  for(const k in L){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L[k]),gl.STATIC_DRAW);bufs[k]=b;counts[k]=L[k].length/6;texs[k]=tmpTexture(gl,tmpTex(k),true)}
  const sprB=gl.createBuffer(),sprT=tmpTexture(gl,tmpEntityArt(),false);
  const [sx,sz]=M.start,[sdx,sdz]=M.startDir;
  Object.assign(TMP,{on:true,gl,U,M,bufs,texs,counts,sprB,sprT,state:'explore',t:0,
    x:sx+.5,z:sz+.5,yaw:Math.atan2(sdx,-sdz),pitch:0,eye:M.hgt[sz][sx]+1.35,walk:0,stepT:0,
    ent:null,field:null,fieldAt:'',lines:null,li:0,shown:0,bigT:0,hintT:7,caught:0,tries:0,used:false,whiteT:0,seen:false,beat:0,keys:{},useQ:false});
  $a('tmphint').textContent=document.body.classList.contains('touchdev')?'LEFT THUMB: MOVE   RIGHT THUMB: LOOK':'W A S D MOVE   MOUSE LOOK   E USE';
  $a('tmptext').hidden=true;$a('tmpbig').textContent='';
  cancelAnimationFrame(TMP.raf);TMP.last=performance.now();TMP.raf=requestAnimationFrame(tmpLoop);
}
function tmpStop(){
  TMP.on=false;cancelAnimationFrame(TMP.raf);TMP.state='idle';
  if(document.pointerLockElement&&document.exitPointerLock)try{document.exitPointerLock()}catch(_){}
  const u=$a('tmpuse');if(u)u.hidden=true;
}
function tmpBfs(M,tx,tz){
  const S=M.S,d=new Int16Array(S*S).fill(-1),q=[[tx,tz]];d[tz*S+tx]=0;
  for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(!M.map[nz][nx]&&d[nz*S+nx]<0){d[nz*S+nx]=d[z*S+x]+1;q.push([nx,nz])}}}
  return d;
}
function tmpLos(M,x0,z0,x1,z1){
  const dx=x1-x0,dz=z1-z0,n=Math.ceil(Math.hypot(dx,dz)/.2);
  for(let i=1;i<n;i++){if(M.map[Math.floor(z0+dz*i/n)][Math.floor(x0+dx*i/n)])return false}
  return true;
}
const TMP_LINES=['Greetings friend.','Apologies, but I must leave you.',"It's been fun",'I love you.'];
function tmpSay(lines){TMP.lines=lines;TMP.li=0;TMP.shown=0;TMP.state='talk';$a('tmptext').hidden=false;$a('tmpuse').hidden=true}
function tmpSpawnEnt(){
  const M=TMP.M;let [x,z]=M.basin;
  for(let i=0;i<30;i++){const p=M.par[z][x];if(!p)break;[x,z]=p}
  TMP.ent={x:x+.5,z:z+.5,tx:x,tz:z};
}
function tmpMove(dt){
  const M=TMP.M,K=TMP.keys;
  let fx=0,fy=0,turn=0;
  if(K.KeyW||K.ArrowUp)fy+=1;if(K.KeyS||K.ArrowDown)fy-=1;if(K.KeyD)fx+=1;if(K.KeyA)fx-=1;
  if(K.ArrowLeft)turn-=1;if(K.ArrowRight)turn+=1;
  TMP.yaw+=turn*1.9*dt;
  let mag=1;
  if(TMP.mv&&(TMP.mv.x||TMP.mv.y)){fx+=TMP.mv.x;fy+=-TMP.mv.y;mag=1}
  const l=Math.hypot(fx,fy);if(l>1){fx/=l;fy/=l}
  const sp=(K.ShiftLeft||K.ShiftRight?4.6:3.2)*(TMP.mv&&(TMP.mv.x||TMP.mv.y)?1.12:1);
  const sy=Math.sin(TMP.yaw),cy=Math.cos(TMP.yaw);
  const vx=(sy*fy+cy*fx)*sp,vz=(-cy*fy+sy*fx)*sp;
  const r=.26,free=(x,z)=>!(M.map[Math.floor(z-r)][Math.floor(x-r)]||M.map[Math.floor(z-r)][Math.floor(x+r)]||M.map[Math.floor(z+r)][Math.floor(x-r)]||M.map[Math.floor(z+r)][Math.floor(x+r)]);
  let nx=TMP.x+vx*dt,nz=TMP.z+vz*dt;
  if(free(nx,TMP.z))TMP.x=nx;if(free(TMP.x,nz))TMP.z=nz;
  const bx=M.basin[0]+.5,bz=M.basin[1]+.5,dx=TMP.x-bx,dz=TMP.z-bz,dd=Math.hypot(dx,dz);
  if(dd<.62&&dd>0){TMP.x=bx+dx/dd*.62;TMP.z=bz+dz/dd*.62}
  const moving=Math.hypot(vx,vz)>.3;
  if(moving){TMP.walk+=dt*sp*1.7;TMP.stepT-=dt*sp;if(TMP.stepT<=0){TMP.stepT=1.35;amoTick(240,.07,.02,'triangle')}}
  const fh=M.hgt[Math.floor(TMP.z)][Math.floor(TMP.x)]+1.35;
  TMP.eye+=(fh-TMP.eye)*Math.min(1,dt*11);
  return moving;
}
function tmpLook(dx,dy){TMP.yaw+=dx;TMP.pitch=Math.max(-.7,Math.min(.7,TMP.pitch-dy))}
function tmpLoop(ts){
  if(!TMP.on)return;
  TMP.raf=requestAnimationFrame(tmpLoop);
  const dt=Math.min(.05,(ts-TMP.last)/1000);TMP.last=ts;TMP.t+=dt;
  tmpUpdate(dt);tmpDraw();
}
function tmpUpdate(dt){
  const M=TMP.M,st=TMP.state;
  if(TMP.hintT>0){TMP.hintT-=dt;if(TMP.hintT<=0)$a('tmphint').textContent=''}
  if(TMP.bigT>0){TMP.bigT-=dt;if(TMP.bigT<=0)$a('tmpbig').textContent=''}
  const bx=M.basin[0]+.5,bz=M.basin[1]+.5,nearB=!TMP.used&&Math.hypot(TMP.x-bx,TMP.z-bz)<1.5;
  const use=TMP.useQ;TMP.useQ=false;
  if(st==='explore'||st==='chase'){
    const mv=tmpMove(dt);
    const ub=$a('tmpuse');ub.hidden=!(nearB&&document.body.classList.contains('touchdev'));
    if(nearB&&st==='explore'){$a('tmphint').textContent=document.body.classList.contains('touchdev')?'':'E  USE';TMP.hintT=.2}
    if(nearB&&use&&st==='explore'){tmpSay(TMP_LINES.slice());amoTick(500,.1,.04)}
    TMP.beat=Math.max(0,TMP.beat-dt);
  }
  if(st==='talk'){
    $a('tmpuse').hidden=true;
    const line=TMP.lines[TMP.li];
    if(TMP.shown<line.length){const was=Math.floor(TMP.shown);TMP.shown=Math.min(line.length,TMP.shown+dt*24);if(Math.floor(TMP.shown)!==was&&Math.floor(TMP.shown)%2===0)amoTick(2300,.05,.01)}
    $a('tmptext').textContent=line.slice(0,Math.floor(TMP.shown));
    if(use){
      amoTick(1000,.09,.02);
      if(TMP.shown<line.length)TMP.shown=line.length;
      else if(++TMP.li>=TMP.lines.length){
        $a('tmptext').hidden=true;TMP.used=true;TMP.state='chase';
        $a('tmpbig').textContent='Get to the exit';TMP.bigT=4.5;
        tmpSpawnEnt();TMP.fieldAt='';amoTick(110,.22,.18,'sine');
      }else TMP.shown=0;
    }
  }
  if(st==='chase')tmpChase(dt);
  if(st==='caught'){
    TMP.caught-=dt;
    if(TMP.caught<=0){
      TMP.tries++;TMP.x=bx;TMP.z=bz;
      const [dx,dz]=M.basinDir;TMP.x=bx+dx;TMP.z=bz+dz;TMP.yaw=Math.atan2(dx,-dz);
      tmpSpawnEnt();TMP.fieldAt='';TMP.state='chase';$a('tmpbig').textContent='Get to the exit';TMP.bigT=3;
    }
  }
  if(st==='won'){
    TMP.whiteT+=dt;
    if(TMP.whiteT>2.6){AMO.done.temp=1;amoSave();amoMenu();$a('amost').textContent='Temporary: finished'}
  }
}
function tmpChase(dt){
  const M=TMP.M,S=M.S,e=TMP.ent;if(!e)return;
  const px=Math.floor(TMP.x),pz=Math.floor(TMP.z),key=px+','+pz;
  if(TMP.fieldAt!==key){TMP.field=tmpBfs(M,px,pz);TMP.fieldAt=key}
  const dx=e.x-TMP.x,dz=e.z-TMP.z,dist=Math.hypot(dx,dz);
  const fw=[Math.sin(TMP.yaw),-Math.cos(TMP.yaw)],ang=Math.acos(Math.max(-1,Math.min(1,(fw[0]*dx+fw[1]*dz)/(dist||1))));
  const hfov=2*Math.atan(Math.tan(TMP_FOV/2)*(160/120));
  TMP.seen=dist<15&&ang<hfov/2+.16&&tmpLos(M,TMP.x,TMP.z,e.x,e.z);
  if(!TMP.seen){
    const cx=Math.floor(e.x),cz=Math.floor(e.z);let best=null,bd=TMP.field[cz*S+cx];
    for(const [ox,oz] of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+ox,nz=cz+oz;if(M.map[nz][nx])continue;const d=TMP.field[nz*S+nx];if(d>=0&&d<bd){bd=d;best=[nx,nz]}}
    if(best){
      const tx=best[0]+.5,tz=best[1]+.5,ddx=tx-e.x,ddz=tz-e.z,l=Math.hypot(ddx,ddz),stp=3.35*dt;
      if(l<=stp){e.x=tx;e.z=tz}else{e.x+=ddx/l*stp;e.z+=ddz/l*stp}
    }else{
      const l=dist||1,stp=3.35*dt;e.x-=dx/l*Math.min(stp,l);e.z-=dz/l*Math.min(stp,l);
    }
  }
  if(dist<7&&!TMP.seen){TMP.beat-=dt;if(TMP.beat<=0){TMP.beat=.3+dist*.1;amoTick(62,.3,.12,'sine')}}
  if(dist<.75){TMP.state='caught';TMP.caught=1.7;$a('tmpbig').textContent='';amoTick(40,.3,.5,'sawtooth')}
  const [fx,fz]=M.far;
  if(Math.hypot(TMP.x-(fx+.5),TMP.z-(fz+.5))<.85){TMP.state='won';TMP.whiteT=0;amoTick(660,.1,.5,'sine')}
}
function tmpDraw(){
  const {gl,U,M}=TMP,cv=$a('tmpcv');
  gl.viewport(0,0,cv.width,cv.height);
  const fog=[.035,.06,.075];
  gl.clearColor(fog[0],fog[1],fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const bob=Math.sin(TMP.walk*2.3)*.035,ey=TMP.eye+bob;
  const fw=[Math.sin(TMP.yaw)*Math.cos(TMP.pitch),Math.sin(TMP.pitch),-Math.cos(TMP.yaw)*Math.cos(TMP.pitch)];
  const eye=[TMP.x,ey,TMP.z],mat=m4.mul(m4.persp(TMP_FOV,cv.width/cv.height,.05,40),m4.look(eye,[eye[0]+fw[0],eye[1]+fw[1],eye[2]+fw[2]],[0,1,0]));
  gl.uniformMatrix4fv(U.u_m,false,new Float32Array(mat));gl.uniform3fv(U.u_c,eye);gl.uniform3fv(U.u_f,fog);
  gl.uniform1f(U.u_far,22);gl.uniform1f(U.u_lv,TMP.state==='caught'?3:9);gl.uniform1i(U.u_x,0);
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.enableVertexAttribArray(2);
  const bind=(buf)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12);gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20)};
  for(const k in TMP.bufs){
    gl.uniform1f(U.u_glow,k==='exit'||k==='lamp'?1:0);
    gl.bindTexture(gl.TEXTURE_2D,TMP.texs[k]);bind(TMP.bufs[k]);gl.drawArrays(gl.TRIANGLES,0,TMP.counts[k]);
  }
  if(TMP.ent&&TMP.state!=='won'){
    const e=TMP.ent,fh=M.hgt[Math.floor(e.z)][Math.floor(e.x)],rx=Math.cos(TMP.yaw),rz=Math.sin(TMP.yaw),w=.46,h=2.15,sw=TMP.seen?0:Math.sin(TMP.t*3)*.03;
    const v=[];const P_=(x,y,z,u,t)=>v.push(x,y,z,u,t,1);
    const ax=e.x-rx*w+sw,az=e.z-rz*w,bx=e.x+rx*w+sw,bz=e.z+rz*w;
    P_(ax,fh,az,0,1);P_(bx,fh,bz,1,1);P_(bx,fh+h,bz,1,0);P_(ax,fh,az,0,1);P_(bx,fh+h,bz,1,0);P_(ax,fh+h,az,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,TMP.sprB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,TMP.sprB);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12);gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20);
    gl.uniform1f(U.u_glow,0);gl.bindTexture(gl.TEXTURE_2D,TMP.sprT);gl.drawArrays(gl.TRIANGLES,0,6);
  }
  const fx=$a('tmpfx'),c=fx.getContext('2d'),W_=fx.width,H_=fx.height;
  c.clearRect(0,0,W_,H_);
  let noise=0;
  if(TMP.state==='caught')noise=.95;
  else if(TMP.state==='chase'&&TMP.ent){const d=Math.hypot(TMP.ent.x-TMP.x,TMP.ent.z-TMP.z);if(d<9)noise=(1-d/9)*(TMP.seen?.5:.22)}
  if(noise>0){
    const id=c.createImageData(W_,H_),a=id.data;
    for(let i=0;i<a.length;i+=4){if(Math.random()<noise*.55){const n=Math.random()<.5?0:255;a[i]=a[i+1]=a[i+2]=n;a[i+3]=Math.min(255,noise*255)}}
    c.putImageData(id,0,0);
  }
  if(TMP.state==='won'){c.fillStyle='rgba(255,255,255,'+Math.min(1,TMP.whiteT/1.6)+')';c.fillRect(0,0,W_,H_)}
}
function tmpInputSetup(){
  const g=$a('amogame'),ring=$a('tmpring');
  g.addEventListener('contextmenu',e=>e.preventDefault());
  $a('tmpuse').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();TMP.useQ=true});
  const tap={};
  g.addEventListener('pointerdown',e=>{
    if(!TMP.on)return;
    if(e.target.id==='tmpuse')return;
    const r=g.getBoundingClientRect(),left=e.clientX-r.left<r.width*.45;
    tap[e.pointerId]={x:e.clientX,y:e.clientY,t:performance.now(),moved:0};
    if(e.pointerType==='mouse'){
      if(!document.pointerLockElement&&g.requestPointerLock&&TMP.state!=='talk')try{g.requestPointerLock()}catch(_){}
      TMP.drag=e.pointerId;
    }else if(left&&!TMP.stick){
      TMP.stick={id:e.pointerId,x:e.clientX,y:e.clientY};ring.hidden=false;ring.style.left=(e.clientX-r.left)+'px';ring.style.top=(e.clientY-r.top)+'px';
    }else if(!TMP.look){TMP.look={id:e.pointerId,x:e.clientX,y:e.clientY}}
    try{g.setPointerCapture(e.pointerId)}catch(_){}
    e.preventDefault();
  });
  g.addEventListener('pointermove',e=>{
    if(!TMP.on)return;
    const t=tap[e.pointerId];if(t)t.moved+=Math.abs(e.movementX||0)+Math.abs(e.movementY||0)+(e.pointerType!=='mouse'?Math.abs(e.clientX-t.x)+Math.abs(e.clientY-t.y):0);
    if(e.pointerType==='mouse'){
      if(document.pointerLockElement===g||TMP.drag===e.pointerId&&e.buttons&1){if(TMP.state==='explore'||TMP.state==='chase')tmpLook((e.movementX||0)*.0042,(e.movementY||0)*.0036)}
      return;
    }
    if(TMP.stick&&TMP.stick.id===e.pointerId){
      const dx=e.clientX-TMP.stick.x,dy=e.clientY-TMP.stick.y,m=48,l=Math.hypot(dx,dy),k=Math.min(1,l/m);
      TMP.mv={x:l?dx/l*k:0,y:l?dy/l*k:0};
      const kn=ring.firstElementChild;kn.style.transform='translate('+(l?dx/l*Math.min(l,m):0)+'px,'+(l?dy/l*Math.min(l,m):0)+'px)';
    }else if(TMP.look&&TMP.look.id===e.pointerId){
      const dx=e.clientX-TMP.look.x,dy=e.clientY-TMP.look.y;TMP.look.x=e.clientX;TMP.look.y=e.clientY;
      if(TMP.state==='explore'||TMP.state==='chase')tmpLook(dx*.0085,dy*.006);
    }
  });
  const up=e=>{
    const t=tap[e.pointerId];delete tap[e.pointerId];
    if(TMP.stick&&TMP.stick.id===e.pointerId){TMP.stick=null;TMP.mv={x:0,y:0};ring.hidden=true;ring.firstElementChild.style.transform=''}
    if(TMP.look&&TMP.look.id===e.pointerId)TMP.look=null;
    if(TMP.drag===e.pointerId)TMP.drag=null;
    if(t&&t.moved<10&&performance.now()-t.t<420&&TMP.state==='talk')TMP.useQ=true;
  };
  g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);
}

