const STORE="studyspark_cards_v2";
let cards=readCards(), filter="all";
const $=id=>document.getElementById(id);
function readCards(){try{return JSON.parse(localStorage.getItem(STORE))||[]}catch{return []}}
function save(){try{localStorage.setItem(STORE,JSON.stringify(cards))}catch(e){notify("Browser storage is full. Clear some cards.");}stats()}
function notify(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove("show"),4000)}
function setMaterial(text,label){$("notesInput").value=text;$("sourceStatus").textContent=label}
function cleanText(s){return String(s||"").replace(/\u0000/g,"").replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n").trim()}
$("pdfInput").addEventListener("change",async()=>{
 const file=$("pdfInput").files[0];if(!file)return;
 if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf")){notify("Please choose a PDF file.");return}
 if(file.size>25*1024*1024){notify("Please select a PDF smaller than 25 MB.");return}
 $("fileName").textContent=file.name;$("sourceStatus").textContent="Reading PDF…";
 try{
  if(!window.pdfjsLib)throw Error("PDF reader did not load. Check your internet connection and refresh.");
  pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  const pages=[];
  for(let n=1;n<=pdf.numPages;n++){
   const page=await pdf.getPage(n),content=await page.getTextContent();
   pages.push(content.items.map(x=>x.str).join(" "));
  }
  const text=cleanText(pages.join("\n"));
  if(text.length<30)throw Error("No selectable text found. This looks like a scanned PDF; convert it with OCR or paste its text.");
  setMaterial(text,`✓ Imported ${file.name} · ${pdf.numPages} page(s) · ${text.length} characters`);
  if(!$("topicInput").value)$("topicInput").value=file.name.replace(/\.pdf$/i,"");
  notify("PDF uploaded and text extracted.");
 }catch(e){$("sourceStatus").textContent="PDF import failed: "+e.message;notify(e.message||"Could not read PDF.");}
});
$("importUrlBtn").addEventListener("click",async()=>{
 const raw=$("urlInput").value.trim();if(!raw)return notify("Enter a webpage URL first.");
 let url;try{url=new URL(raw)}catch{return notify("Enter a valid URL beginning with https://")}
 if(!["http:","https:"].includes(url.protocol))return notify("Only HTTP and HTTPS URLs are supported.");
 const btn=$("importUrlBtn");btn.disabled=true;btn.textContent="Importing…";$("sourceStatus").textContent="Fetching webpage through local server…";
 try{
  const res=await fetch("/api/import-url",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:url.href})});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(data.error||`Import failed (${res.status}).`);
  const text=cleanText(data.text);
  if(text.length<30)throw Error("The webpage did not contain enough readable text.");
  setMaterial(text,`✓ Imported webpage · ${data.title||url.hostname} · ${text.length} characters`);
  if(!$("topicInput").value)$("topicInput").value=data.title||url.hostname;
  notify("Webpage imported successfully.");
 }catch(e){
  $("sourceStatus").textContent="URL import failed: "+e.message;
  notify(e.message+" You can copy the page text and paste it below.");
 }finally{btn.disabled=false;btn.textContent="Import"}
});
function splitLines(text){return text.split(/\n|(?<=[.!?])\s+/).map(s=>s.replace(/^[\s•\-*#\d.)]+/,"").trim()).filter(s=>s.length>=18)}
function trimAnswer(s){const w=s.split(/\s+/);return w.length>65?w.slice(0,65).join(" ")+"…":s}
function createCards(text,topic){
 const lines=splitLines(text),out=[],seen=new Set();if(!lines.length)return out;
 lines.forEach((line,i)=>{const k=line.toLowerCase();if(seen.has(k))return;seen.add(k);const heading=line.split(/[.:;—-]/)[0].trim();out.push({marks:2,question:`Write a short note on: ${(heading||"Key point "+(i+1)).slice(0,75)}`,answer:trimAnswer(line),topic})});
 for(let i=0;i<lines.length;i+=3){const group=lines.slice(i,i+3);if(group.length<2)continue;const heading=group[0].split(/[.:;—-]/)[0].trim();out.push({marks:4,question:`Explain in detail: ${(heading||"Topic "+(i/3+1)).slice(0,65)}`,answer:group.map((s,j)=>`${j+1}. ${trimAnswer(s)}`).join("\n"),topic})}
 return out.slice(0,80)
}
$("generateBtn").addEventListener("click",()=>{
 const text=cleanText($("notesInput").value);if(text.length<30)return notify("First upload a PDF, import a URL, or paste at least 30 characters of notes.");
 const generated=createCards(text,$("topicInput").value.trim()||"My study notes");
 if(!generated.length)return notify("Not enough readable text. Add longer notes or more topic details.");
 cards=generated.map((c,i)=>({id:Date.now()+"_"+i+"_"+Math.random().toString(36).slice(2),...c,known:false,dueAt:Date.now()}));
 filter="all";document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter==="all"));
 save();render();notify(`Created ${cards.length} flashcards.`);$("deck").scrollIntoView({behavior:"smooth"});
});
function getVisible(){const now=Date.now();return cards.filter(c=>filter==="all"||(filter==="2"&&c.marks===2)||(filter==="4"&&c.marks===4)||(filter==="known"&&c.known)||(filter==="due"&&!c.known&&c.dueAt<=now))}
function render(){
 const list=$("flashcardList"),shown=getVisible();$("deckCount").textContent=`${cards.length} cards`;$("showingCount").textContent=`${shown.length} shown`;list.replaceChildren();
 if(!shown.length){const e=document.createElement("div");e.className="empty";e.innerHTML=`<span>✧</span><h3>${cards.length?"No cards in this filter":"Your cards will appear here"}</h3><p>${cards.length?"Try another filter.":"Import or paste study material, then generate flashcards."}</p>`;list.append(e);stats();return}
 shown.forEach(card=>{
  const el=document.createElement("article");el.className=`flashcard mark-${card.marks}`;
  const pill=document.createElement("span");pill.className="mark-pill";pill.textContent=card.marks+" MARKS";
  const q=document.createElement("h3");q.textContent=card.question;
  const hint=document.createElement("span");hint.className="card-hint";hint.textContent="Tap to reveal answer ↗";
  const a=document.createElement("p");a.className="answer";a.hidden=true;a.textContent=card.answer;
  el.addEventListener("click",()=>{a.hidden=!a.hidden;hint.textContent=a.hidden?"Tap to reveal answer ↗":"Answer revealed"});
  const actions=document.createElement("div");actions.className="card-actions";
  [["Again",1],["Hard",5],["Good",1440],["Easy",4320]].forEach(([label,mins])=>{const b=document.createElement("button");b.textContent=label;b.title="Schedule next review";b.addEventListener("click",ev=>{ev.stopPropagation();card.known=label==="Good"||label==="Easy";card.dueAt=Date.now()+mins*60000;save();render();notify(label+": next review scheduled.")});actions.append(b)});
  el.append(pill,q,hint,a,actions);list.append(el)
 });stats()
}
function stats(){$("totalCount").textContent=cards.length;$("knownCount").textContent=cards.filter(c=>c.known).length;$("dueCount").textContent=cards.filter(c=>!c.known&&c.dueAt<=Date.now()).length}
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));render()}));
$("shuffleBtn").addEventListener("click",()=>{for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}save();render();notify("Deck shuffled.")});
$("clearBtn").addEventListener("click",()=>{if(!cards.length)return;if(!confirm("Clear all saved flashcards from this browser?"))return;cards=[];save();render();notify("Deck cleared.")});
stats();render();
