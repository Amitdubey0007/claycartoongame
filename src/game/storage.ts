// Keep both copies at the same revision. A damaged primary should not undo the
// last purchase, mission or reward when the next session starts.
const failed=new Set<string>();
export function storageWarning(){
  return failed.size ? 'Local save unavailable or damaged. Keep this tab open until storage is available.' : '';
}
export function readSave(key:string,valid:(data:unknown)=>boolean){
  let damaged=false;
  for(const name of [key,key+'.backup']){
    try{
      const text=localStorage.getItem(name);
      if(text===null)continue;
      const data=JSON.parse(text);
      if(valid(data)){
        if(name!==key)writeSave(key,data);
        return data;
      }
    }catch{/* Try the mirror. */}
    damaged=true;
  }
  if(damaged)failed.add(key);
}
export function writeSave(key:string,value:unknown){
  try{
    const text=JSON.stringify(value);
    localStorage.setItem(key,text);
    localStorage.setItem(key+'.backup',text);
    failed.delete(key);
    return true;
  }catch{
    failed.add(key);
    return false;
  }
}
export const isRecord=(x:unknown)=>x!==null&&typeof x==='object'&&!Array.isArray(x);
