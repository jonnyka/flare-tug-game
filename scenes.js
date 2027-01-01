// The event dialog after waves 5 and 7, with one small picture per event.
function meet(id){
  const offers=deals(run);
  choose(events[id].toUpperCase(),[
    ...offers.map((deal,i)=>[deal.name,deal.cost+'|'+deal.gain.replace(/\. /,'\n'),i,!deal.available]),
    ['Move on','No cost and no gain']
  ],i=>{
    const deal=offers[i];
    settle(run,i);
    dock(deal?deal.name+'   /   '+deal.cost+' · '+deal.gain.split('. ')[0]:'');
  },eventScene(id),'EVENT');
}
// A strip of stars with helpers for ships in whole pixels
function stage(seed){
  const el=document.createElement('canvas'),g=el.getContext('2d'),rand=random(seed);
  el.className='scene';el.width=400;el.height=56;
  const dot=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
  // Whole pixels only, so sprites stay as sharp as in the cockpit. Hostile ships face left.
  const hull=(texture,x,y,z,from=0,to=1,hostile=false)=>{
    const cut=Math.round(texture.width*from),w=Math.round(texture.width*to)-cut;
    g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(y));
    if(hostile)g.scale(-1,1);
    g.drawImage(texture,cut,0,w,texture.height,-Math.round(w*z/2),-Math.round(texture.height*z/2),w*z,texture.height*z);
    g.restore();
  };
  dot(0,0,400,56,p.space);
  for(let i=0;i<90;i++)dot(rand()*400,rand()*56,1,1,i%5?'#9186dc':p.paper);
  return {el,rand,dot,hull};
}
// Three small ships become one large ship.
function mergeScene(type){
  const {el,dot,hull}=stage(type*31+7);
  for(let i=0;i<3;i++)hull(hullTexture(type),64+i*54,28,1.5);
  for(let i=0;i<5;i++)dot(212+i*5,28-i*3,5,1+i*6,p.amber);
  for(let i=0;i<7;i++)dot(236+i*3,16+i*2,3,26-i*4,p.amber);
  hull(hullTexture(type,true),306,28,3);
  return el;
}
function eventScene(id){
  const {el,rand,dot,hull}=stage(id*97+11);
  if(id===0){
    // A dead carrier in two halves. The engines are dark and the hull is grey.
    const wreck=document.createElement('canvas'),carrier=hullTexture(4),w=wreck.getContext('2d');
    wreck.width=carrier.width;wreck.height=carrier.height;
    w.drawImage(carrier,0,0);
    const image=w.getImageData(0,0,wreck.width,wreck.height),d=image.data;
    for(let i=0;i<d.length;i+=4){
      const gray=(d[i]*.3+d[i+1]*.6+d[i+2]*.1)*.72;
      d[i]=gray;d[i+1]=gray;d[i+2]=gray*1.12;
    }
    w.putImageData(image,0,0);
    // Torn plating along the break
    for(let y=0;y<wreck.height;y++){const torn=1+Math.floor(rand()*4);w.clearRect(Math.floor(wreck.width/2)-torn+1,y,torn+Math.floor(rand()*4),1)}
    hull(wreck,164,22,2,0,.5);hull(wreck,240,35,2,.5,1);
    for(let i=0;i<34;i++)dot(184+rand()*36,4+rand()*48,2+i%3,2,i%3?'#8d8ba6':'#474779');
    for(const [x,y] of [[186,18],[188,26],[216,31],[214,39]]){dot(x,y,4,2,p.amber);dot(x+1,y-2,2,2,p.danger)}
  }
  if(id===1){
    hull(hullTexture(1),120,32,2);
    dot(118,4,4,8,p.amber);dot(118,14,4,4,p.amber);
    // Radio waves leave to both sides of the ship.
    for(const side of [-1,1])for(const r of [40,52,64])for(let a=-.5;a<=.5;a+=3/r)dot(120+side*r*Math.cos(a),30+r*Math.sin(a),2,2,p.amber);
    for(let i=0;i<raiders;i++)hull(hullTexture(5),250+i*52,[18,40,18][i],1,0,1,true);
  }
  if(id===2){
    const best=run.fleet.slice(0,berths).reduce((a,s)=>might(s)>might(a)?s:a);
    for(const y of [0,48]){
      dot(100,y,200,8,'#474779');
      for(let x=104;x<290;x+=16)dot(x,y+2,8,4,p.amber);
    }
    hull(hullTexture(best.type,best.rank>1),200,28,2);
    // Two crane arms weld the hull.
    for(const [x,y,tall] of [[179,8,9],[215,39,9]])dot(x,y,6,tall,'#9daacc');
    for(const [x,y] of [[182,17],[218,38]]){dot(x-5,y,11,2,p.ice);dot(x-1,y-4,2,10,p.ice);dot(x-1,y,2,2,'#fff')}
  }
  return el;
}
