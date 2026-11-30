// Banco de dados local (IndexedDB) - salva perfil, progresso e histórico de treinos
const DB={db:null,
init(){return new Promise(r=>{const q=indexedDB.open('fitquest',1);
 q.onupgradeneeded=()=>{q.result.createObjectStore('kv');q.result.createObjectStore('logs',{autoIncrement:true})};
 q.onsuccess=()=>{this.db=q.result;r()}})},
st(n,m='readonly'){return this.db.transaction(n,m).objectStore(n)},
get(k){return new Promise(r=>{const q=this.st('kv').get(k);q.onsuccess=()=>r(q.result)})},
set(k,v){return new Promise(r=>{const q=this.st('kv','readwrite').put(v,k);q.onsuccess=()=>r()})},
addLog(l){return new Promise(r=>{const q=this.st('logs','readwrite').add(l);q.onsuccess=()=>r()})},
logs(){return new Promise(r=>{const q=this.st('logs').getAll();q.onsuccess=()=>r(q.result)})},
clear(){indexedDB.deleteDatabase('fitquest');location.reload()}};
