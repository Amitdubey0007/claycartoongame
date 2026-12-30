// Cap both downloads and GLB parsing. Share in-flight work for repeated stage requests.
export class AssetQueue<T> {
  private waiting:Array<()=>void>=[];
  private active=0;
  private entries=new Map<string,Promise<T|undefined>>();
  private fetchAsset:(name:string)=>Promise<T|undefined>;
  private limit:number;
  constructor(fetchAsset:(name:string)=>Promise<T|undefined>,limit=4){
    this.fetchAsset=fetchAsset;this.limit=Math.max(1,limit);
  }
  load(name:string):Promise<T|undefined>{
    const existing=this.entries.get(name);
    if(existing)return existing;
    const result=new Promise<T|undefined>(resolve=>{
      this.waiting.push(()=>{
        this.active++;
        void Promise.resolve().then(()=>this.fetchAsset(name))
          .catch(error=>{console.warn('Clay asset fallback',name,error);return undefined;})
          .then(resolve).finally(()=>{this.active--;this.drain();});
      });
      this.drain();
    });
    this.entries.set(name,result);
    return result;
  }
  private drain(){
    while(this.active<this.limit&&this.waiting.length)this.waiting.shift()!();
  }
}
