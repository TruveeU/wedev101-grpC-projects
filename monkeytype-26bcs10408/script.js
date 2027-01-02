const $=id=>document.getElementById(id);
const BANK="the be of and a to in he have it that for they with as not on she at by this we you do but from or which one would all will there say who make when can more if no man out other so what time up go about than into could state only new year some take come these know see use get like then first any work now may such give over think most even find day also after way many must look before great back through long where much should well people down own just because good each those feel seem how high too place little world very still nation hand old life tell write become here show house both between need mean call develop under last right move thing general school never same another begin while number part turn real leave might want point form off child few small since against ask late home interest large person end open public follow during present without again hold govern around possible head consider word program problem however lead system set order eye plan run keep face fact group play stand increase early course change help line".split(" ");
let mode="time",len=30,punct=false,nums=false;
let words,typed,i,start,timer,keys,good,miss,done,prev;

function makeWord(){
  if(nums&&Math.random()<.12)return String(Math.floor(Math.random()*1000));
  let w=BANK[Math.random()*BANK.length|0];
  if(punct){
    const r=Math.random();
    if(r<.08)w+=",";else if(r<.14)w+=".";else if(r<.17)w+="?";
    if(Math.random()<.1)w=w[0].toUpperCase()+w.slice(1);
  }
  return w;
}
function settings(){
  const n=$("nav");n.innerHTML="";
  const add=(t,on,fn)=>{const b=document.createElement("button");b.textContent=t;b.setAttribute("aria-pressed",on);b.onclick=()=>{fn();reset()};n.append(b)};
  const gap=()=>n.append(document.createElement("span"));
  add("punctuation",punct,()=>punct=!punct);add("numbers",nums,()=>nums=!nums);gap();
  add("time",mode=="time",()=>{mode="time";len=30});add("words",mode=="words",()=>{mode="words";len=25});gap();
  (mode=="time"?[15,30,60]:[10,25,50]).forEach(v=>add(v,len==v,()=>len=v));
}
function addWords(n){
  for(let k=0;k<n;k++){
    const w=makeWord();words.push(w);
    const d=document.createElement("div");$("words").append(d);paint(words.length-1);
  }
}
function paint(k){
  const w=words[k],t=typed[k]||"",cur=k==i;
  let h="";
  for(let j=0;j<Math.max(w.length,t.length);j++){
    let c=j<t.length?(t[j]===w[j]?"c":"x"):(k<i?"x":"");
    if(cur&&j==t.length)c+=" cur";
    if(cur&&j==t.length-1&&t.length>=w.length)c+=" end";
    const ch=j<w.length?w[j]:t[j];
    h+=`<span class="${c}">${ch.replace(/&/g,"&amp;").replace(/</g,"&lt;")}</span>`;
  }
  $("words").children[k].innerHTML=h;
}
function reset(){
  clearInterval(timer);
  words=[];typed=[];i=0;start=0;keys=0;good=0;miss={};done=false;prev="";
  $("words").innerHTML="";$("words").style.top="0";
  $("in").value="";$("res").hidden=true;$("play").hidden=false;
  settings();addWords(mode=="time"?80:len);
  $("stat").textContent=mode=="time"?len+"s":"0/"+len;
  $("in").focus();
}
function wpm(){
  let c=0;
  for(let k=0;k<=i&&k<words.length;k++){
    const t=typed[k]||"";
    if(k<i){if(t===words[k])c+=t.length+1}
    else if(words[k].startsWith(t))c+=t.length;
  }
  return Math.round(c/5/Math.max((Date.now()-start)/60000,1/60));
}
function tick(){
  const s=(Date.now()-start)/1000;
  if(mode=="time"&&s>=len)return finish();
  $("stat").textContent=(mode=="time"?Math.ceil(len-s)+"s":i+"/"+len)+"   "+wpm()+" wpm";
}
function finish(){
  if(done)return;done=true;clearInterval(timer);
  const speed=wpm(),acc=keys?Math.round(good/keys*100):0;
  const key=`keysprint-${mode}-${len}-${punct}-${nums}`;
  let best=0;
  try{best=+localStorage.getItem(key)||0;if(acc>=90&&speed>best)localStorage.setItem(key,speed)}catch(e){}
  const weak=Object.entries(miss).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>`${k.replace(/&/g,"&amp;").replace(/</g,"&lt;")} (${v})`).join(", ");
  $("res").innerHTML=`<b>${speed} wpm</b><p>Accuracy: ${acc}%</p><p>Most missed keys: ${weak||"none"}</p><p>${acc<90?"Slow down. Below 90% accuracy doesn’t count as a best.":speed>best?"New personal best.":"Personal best: "+best+" wpm"}</p>`;
  $("play").hidden=true;$("res").hidden=false;$("again").focus();
}
$("in").addEventListener("input",()=>{
  if(done)return;
  let v=$("in").value;
  if(!start&&v.trim()){start=Date.now();timer=setInterval(tick,200)}
  const space=/\s/.test(v);
  v=v.split(/\s/)[0];
  for(let j=prev.length;j<v.length;j++){
    keys++;
    const want=words[i][j];
    if(v[j]===want)good++;else if(want)miss[want]=(miss[want]||0)+1;
  }
  typed[i]=v;prev=v;
  if(space){
    if(!v){$("in").value="";return}
    keys++;if(v===words[i])good++;
    i++;prev="";$("in").value="";paint(i-1);
    if(mode=="words"&&i>=len)return finish();
    if(words.length-i<30&&mode=="time")addWords(40);
  }else $("in").value=v;
  paint(i);
  if(mode=="words"&&i==len-1&&v===words[i])return finish();
  const el=$("words").children[i],line=$("words").children[0].offsetHeight;
  $("words").style.top=-Math.max(0,el.offsetTop-line)+"px";
});
$("in").addEventListener("keydown",e=>{
  if(e.key=="Backspace"&&!$("in").value&&i>0&&typed[i-1]!==words[i-1]){
    e.preventDefault();typed[i]="";i--;prev=typed[i];$("in").value=prev;paint(i+1);paint(i);
  }
});
document.addEventListener("keydown",e=>{
  if(e.key=="Escape")reset();
  else if(!done&&e.key.length==1&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!="BUTTON")$("in").focus();
});
$("box").onclick=()=>$("in").focus();
$("again").onclick=reset;
reset();
