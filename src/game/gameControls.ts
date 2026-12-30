// Shared keyboard and pointer policy. Key releases always reach the engine, even
// when a modal took focus or the tab stopped receiving keydown events.
export interface Controls {
  playing:()=>boolean;
  story:()=>boolean;
  advance:(skip:boolean)=>void;
  cancel:()=>void;
  pack:()=>void;
  view:()=>void;
  key:(key:string,pressed:boolean,trigger?:boolean)=>void;
  clear:()=>void;
  suspend:()=>void;
  drag:(dx:number,dy:number)=>void;
  zoom:(delta:number)=>void;
}
const controls=new Set([' ','arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',
  'shift','f','q','g','e','control','z','c','x','r','m','v']);
export function bindControls(win:Window,doc:Document,canvas:HTMLCanvasElement,c:Controls){
  let pointer:number|null=null,x=0,y=0;
  const stopDrag=()=>{
    if(pointer!==null&&canvas.hasPointerCapture?.(pointer))canvas.releasePointerCapture(pointer);
    pointer=null;canvas.style.cursor='grab';
  };
  const clear=()=>{stopDrag();c.clear();};
  const down=(e:KeyboardEvent)=>{
    const k=e.key.toLowerCase();
    if(e.isComposing||e.altKey||e.metaKey)return;
    if(c.story()){
      if(['enter',' ','r','escape'].includes(k)){e.preventDefault();if(!e.repeat)c.advance(k==='escape');}
      return;
    }
    if(k==='escape'){e.preventDefault();if(!e.repeat)c.cancel();return;}
    if((e.target as HTMLElement|null)?.matches?.('input,select,textarea,[contenteditable=true]'))return;
    if(k==='i'){if(!e.repeat)c.pack();return;}
    if(!c.playing()||!controls.has(k))return;
    e.preventDefault();
    if(e.repeat)return;
    if(k==='v')c.view();else c.key(k,true,true);
  };
  const up=(e:KeyboardEvent)=>c.key(e.key.toLowerCase(),false);
  const pointerDown=(e:PointerEvent)=>{
    if(!c.playing()||pointer!==null||(e.button!==0&&e.button!==2&&e.pointerType!=='touch'))return;
    pointer=e.pointerId;x=e.clientX;y=e.clientY;
    canvas.setPointerCapture(pointer);canvas.style.cursor='grabbing';c.drag(0,0);
  };
  const move=(e:PointerEvent)=>{
    if(pointer!==e.pointerId||!c.playing())return;
    c.drag(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY;
  };
  const release=(e:PointerEvent)=>{
    if(e.pointerId===pointer){pointer=null;canvas.style.cursor='grab';}
  };
  const prevent=(e:Event)=>e.preventDefault();
  const wheel=(e:WheelEvent)=>{if(c.playing()){e.preventDefault();c.zoom(e.deltaY);}};
  const suspend=()=>{clear();c.suspend();};
  const visibility=()=>{if(doc.hidden)suspend();};
  const controller=new AbortController(),options={signal:controller.signal};
  win.addEventListener('keydown',down,options);
  win.addEventListener('keyup',up,options);
  win.addEventListener('blur',suspend,options);
  win.addEventListener('pagehide',suspend,options);
  doc.addEventListener('visibilitychange',visibility,options);
  canvas.addEventListener('pointerdown',pointerDown,options);
  canvas.addEventListener('pointermove',move,options);
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(type,release,options);
  canvas.addEventListener('wheel',wheel,{...options,passive:false});
  canvas.addEventListener('contextmenu',prevent,options);
  return {stopDrag,dragging:()=>pointer!==null,dispose:()=>{controller.abort();clear();}};
}
