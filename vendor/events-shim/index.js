export class EventEmitter {
  constructor(){this._e={};}
  on(n,f){(this._e[n]??=[]).push(f);return this;}
  once(n,f){const w=(...a)=>{this.off(n,w);f(...a);};return this.on(n,w);}
  off(n,f){if(!n){this._e={};return this;}if(!f){delete this._e[n];return this;}const a=this._e[n]||[];this._e[n]=a.filter(x=>x!==f);return this;}
  emit(n,...a){for(const f of [...(this._e[n]||[])])f(...a);return true;}
  removeListener(n,f){return this.off(n,f);}
  removeAllListeners(n){return this.off(n);}
  listenerCount(n){return (this._e[n]||[]).length;}
}
export default EventEmitter;
