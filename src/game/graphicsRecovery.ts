export function compatibilityUrl(href:string){
  const url=new URL(href);
  if(url.searchParams.get('compat')==='1')return;
  url.searchParams.set('compat','1');
  return url.href;
}
export function watchGraphics(canvas:HTMLCanvasElement,handlers:{
  lost:()=>void;restored:()=>void;fallback:()=>void;
},delay=5000){
  let waiting=false,timeout:ReturnType<typeof setTimeout>|undefined;
  const fallback=()=>{
    if(!waiting)return;
    waiting=false;handlers.fallback();
  };
  const lost=(e:Event)=>{
    e.preventDefault();
    if(waiting)return;
    waiting=true;handlers.lost();
    timeout=setTimeout(fallback,delay);
  };
  const restored=()=>{
    if(!waiting)return;
    clearTimeout(timeout);
    try{handlers.restored();waiting=false;}
    catch{fallback();}
  };
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',restored);
  return ()=>{waiting=false;clearTimeout(timeout);canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);};
}
