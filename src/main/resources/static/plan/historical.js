/* Archivo histórico: las páginas originales son la fuente visual; la clave pertenece a cada sección/modelo. */
'use strict';
let HISTORICAL=[];
let HISTORICAL_MOBILE={};
const HLETTER=['A','B','C','D'];
function historicalQid(s,q){return s.id+':'+(q.reserve?'R':'Q')+q.number}
function normalizeHistoricalRecord(rec){
 if(!rec)return null;
 if(rec.stem&&Array.isArray(rec.options)&&rec.options.length===4)return rec;
 if(rec.draftText&&Array.isArray(rec.draftOptions)&&rec.draftOptions.length===4&&!(rec.audit&&rec.audit.adaptation))return Object.assign({},rec,{stem:rec.draftText,options:rec.draftOptions});
 return rec;
}
function historicalReviewId(ex,section,q){
 return 'historical:'+ex.id+':'+historicalQid(section,q);
}
function historicalReviewQuestions(ids){
 const questions=new Map();
 if(!ids.size)return questions;
 for(const ex of HISTORICAL){
  for(const section of ex.sections){
   for(const q of section.questions){
    const id=historicalReviewId(ex,section,q);
    if(!ids.has(id))continue;
    const label=(q.reserve?'R':'Q')+q.number;
    const record=normalizeHistoricalRecord(HISTORICAL_MOBILE[ex.id+':'+section.id]?.items?.[label]);
    const master=record?.masterId&&!AUDIT_BLOCKED_IDS.has(record.masterId)?DATA_BY_ID.get(record.masterId):null;
    const key=HLETTER.indexOf(q.key);
    questions.set(id,{
     question:record?.stem||master?.question||ex.title+' · '+section.label+' · '+label,
     options:record?.stem?record.options||[]:master?.options||[],
     answer:key<0?null:key,
     explanation:master?.explanation||'',
    });
   }
  }
 }
 return questions;
}
function historicalScore(s,answers){
 const ordinary=s.questions.filter(q=>!q.reserve), reserves=s.questions.filter(q=>q.reserve&&HLETTER.includes(q.key));
 const cancelled=ordinary.filter(q=>q.key==='ANULADA').length;
 const eligible=ordinary.filter(q=>HLETTER.includes(q.key)).concat(reserves.slice(0,cancelled));
 let right=0,wrong=0,blank=0;for(const q of eligible){const a=answers[historicalQid(s,q)];if(!HLETTER.includes(a))blank++;else if(a===q.key)right++;else wrong++}
 return {right,wrong,blank,count:eligible.length,raw:right-wrong/3,grade10:eligible.length?Math.max(0,(right-wrong/3)/eligible.length*10):null,cancelled,usedReserves:Math.min(cancelled,reserves.length),eligible:eligible.map(q=>historicalQid(s,q))};
}
function historicalCatalog(onlyPractice=false){
 stopTicker();view='historical-catalog';const f=document.createDocumentFragment();f.append(btn('← Inicio',home,'btn quiet'));
 f.append(element('div',`<h1>${onlyPractice?'Supuestos prácticos':'Exámenes históricos'}</h1><p>Selecciona la convocatoria y el modelo. Los exámenes actuales y los históricos están en el mismo selector. Vista de pregunta individual, con acceso al original. Se conserva el formato de cada época; las notas son orientativas.</p>`,'sectionline'));
 const items=[...EXAMS.map(e=>({id:e.id,year:e.id.slice(0,4),title:e.tit+' · '+e.sub,modern:e})),...HISTORICAL.filter(e=>(!onlyPractice||e.sections.some(s=>s.kind==='practical')))].sort((a,b)=>b.year.localeCompare(a.year)||a.title.localeCompare(b.title));
 const filter=element('section','','panel');const fields=element('div','','fields');const yField=element('div','<label for="histYear">Convocatoria (año)</label>','field');const select=document.createElement('select');select.id='histYear';select.add(new Option('Todos los años','ALL'));[...new Set(items.map(x=>x.year))].forEach(y=>select.add(new Option(y,y)));yField.append(select);
 const eField=element('div','<label for="histExam">Examen / modelo</label>','field');const examSelect=document.createElement('select');examSelect.id='histExam';eField.append(examSelect);fields.append(yField,eField);filter.append(fields);const countLabel=element('p','','muted');countLabel.setAttribute('aria-live','polite');filter.append(countLabel);f.append(filter);let list=element('div','','actionlist');f.append(list);
 function updateModels(){examSelect.replaceChildren(new Option('Todos los modelos','ALL'));for(const ex of items.filter(e=>select.value==='ALL'||e.year===select.value))examSelect.add(new Option(ex.title+(ex.modern||ex.organism==='INAP · AGE · ingreso libre'?'':' · '+ex.organism),ex.id));refresh()}
 function refresh(){list.replaceChildren();const shown=items.filter(e=>(select.value==='ALL'||e.year===select.value)&&(examSelect.value==='ALL'||e.id===examSelect.value));countLabel.textContent=`${shown.length} convocatorias/modelos visibles · ${items.length} disponibles en total`;
 for(const ex of shown){
 if(ex.modern){const e=ex.modern;let p=element('section',`<h2>${esc(ex.title)}</h2><p class="muted">80 preguntas teóricas + 20 prácticas · formato actual · preguntas individuales.</p>`,'panel hist-card');const rows=element('div','','hist-actions');for(const block of ['III','IV']){if(!e.partes.some(x=>x.bloque===block))continue;const complete=hasFullCase(e,block);const b=btn((onlyPractice?'Supuesto · Bloque ':'Examen completo · Bloque ')+block+(complete?'':' · falta contexto'),()=>onlyPractice?startCase(e,block):startOfficial(e,block),complete?'btn':'btn secondary');b.disabled=!complete;rows.append(b)}p.append(rows);list.append(p);continue;}
 let p=element('section',`<h2>${esc(ex.title)}</h2><p class="tiny">${esc(ex.organism)}</p><p class="muted">${esc(ex.notes)}</p>`,'panel hist-card');const rows=element('div','','hist-actions');const practice=ex.sections.filter(s=>s.kind==='practical');const theory=ex.sections.filter(s=>s.kind==='theory');
 if(!onlyPractice&&ex.mode==='choose'){for(const s of practice)rows.append(btn('Examen completo · '+s.label,()=>historicalStart(ex,[theory[0],s],ex.minutes||120,ex.minutes?'Duración documental':'Duración de entrenamiento'),'btn'));}
 if(!onlyPractice&&ex.mode==='all'){rows.append(btn('Examen conjunto · todos los supuestos',()=>historicalStart(ex,ex.sections,ex.minutes||180,ex.minutes?'Duración documental':'Duración de entrenamiento'),'btn'));}
 if(!onlyPractice&&ex.mode==='oldchoose'){for(const s of theory.filter(s=>s.id!=='T12'))rows.append(btn('Primer ejercicio · '+s.label,()=>historicalStart(ex,[theory[0],s],ex.minutes||90,ex.minutes?'Duración documental':'Duración de entrenamiento'),'btn'));}
 for(const s of (onlyPractice?practice:ex.sections)){
 const n=s.questions.filter(q=>!q.reserve).length,r=s.questions.filter(q=>q.reserve).length;
 const b=btn(`${s.label}${n?' · '+n+(r?' + '+r+' reserva':''):''}${s.kind==='practical'&&s.keyStatus?` · ${s.keyStatus}`:''}`,()=>historicalStart(ex,[s],s.minutes||Math.ceil((n+r)*1.2)||0,s.minutes?'Duración documental':'Tiempo proporcional de entrenamiento'),'btn secondary');rows.append(b);
 }p.append(rows);list.append(p)}
 list.append(element('div','<b>Alcance documental:</b> se muestran los cuestionarios recuperados. Los formatos antiguos se presentan con su propia estructura.','note'));
 }select.onchange=updateModels;examSelect.onchange=refresh;updateModels();shell(f);
}
function historicalStart(ex,sections,minutes,timing){
 if(state.historicalSession&&!confirm('Hay un examen histórico guardado. ¿Sustituirlo por este?'))return;
 const graded=sections.every(s=>s.questions.length&&s.questions.every(q=>HLETTER.includes(q.key)||q.key==='ANULADA'));
 state.historicalSession={sourceRevision:'2.0.0',examId:ex.id,sectionIds:sections.map(s=>s.id),sectionIndex:0,pageIndex:0,answers:{},seconds:graded?minutes*60:0,paused:false,graded,timing,zoom:1,displayMode:'mobile',positions:{},flags:{},contextOpen:{},originalOpen:{}};persist();historicalRun();
}
function historicalRun(){
 stopTicker();view='historical-run';const hs=state.historicalSession;if(!hs)return historicalCatalog();const ex=HISTORICAL.find(e=>e.id===hs.examId);if(!ex){state.historicalSession=null;persist();return home()}
 const sections=hs.sectionIds.map(id=>ex.sections.find(s=>s.id===id));if(sections.some(s=>!s)){state.historicalSession=null;persist();return home()}
 hs.sectionIndex=Math.min(sections.length-1,Math.max(0,Number(hs.sectionIndex)||0));const s=sections[hs.sectionIndex];hs.pageIndex=Math.min(s.pages.length-1,Math.max(0,Number(hs.pageIndex)||0));const f=document.createDocumentFragment();const top=element('section',`<div><b>${esc(ex.title)}</b><div class="tiny hist-light">${esc(s.label)}</div></div>${hs.graded?`<div class="clock" id="histTimer">${timerText(hs.seconds)}</div>`:''}`,'quizhead');let topBtns=element('div','','row');
 if(hs.graded)topBtns.append(btn(hs.paused?'Reanudar':'Pausar',()=>{hs.paused=!hs.paused;persist();historicalRun()},'btn secondary'));
 topBtns.append(btn('Guardar y salir',()=>{hs.paused=true;persist();home()},'btn quiet'));top.append(topBtns);f.append(top);
 if(s.documentSource)f.append(element('p','Fuente documental: '+esc(s.documentSource),'tiny'));
 f.append(element('div',`<b>${hs.graded?'Examen histórico':s.questions.length?'Práctica sin calificación oficial':'Modo consulta · sin calificación'}</b><p>${esc(hs.timing||'')} · Las reservas solo computan para sustituir anuladas.</p>`,'note'));
 if(hs.paused&&hs.graded){f.append(element('div','Examen pausado. Reanuda para consultar y responder.','pausedveil'));shell(f);return}
 const switcher=element('div','','pillset');sections.forEach((p,i)=>switcher.append(btn(p.label,()=>{hs.sectionIndex=i;hs.pageIndex=0;persist();historicalRun()},'pill'+(i===hs.sectionIndex?' active':''))));f.append(switcher);
 if(s.questions.length){const mode=element('div','','hist-mode row');mode.append(btn('Pregunta a pregunta',()=>{hs.displayMode='mobile';persist();historicalRun()},'pill'+(hs.displayMode!=='document'?' active':'')),btn('Documento original',()=>{hs.displayMode='document';persist();historicalRun()},'pill'+(hs.displayMode==='document'?' active':'')));f.append(mode);}
 if(s.questions.length&&hs.displayMode!=='document'){historicalMobile(f,ex,s,hs,sections);}else{
 const layout=element('div','','historic-layout');let reader=element('section','','panel historic-reader');
 const nav=element('div','','row historic-nav');const pageLabel=element('b',`Página ${hs.pageIndex+1} / ${s.pages.length}`);const prev=btn('←',()=>{hs.pageIndex--;persist();historicalRun()},'btn quiet');prev.disabled=hs.pageIndex===0;const next=btn('→',()=>{hs.pageIndex++;persist();historicalRun()},'btn quiet');next.disabled=hs.pageIndex===s.pages.length-1;nav.append(prev,pageLabel,next);const pageSel=document.createElement('select');pageSel.setAttribute('aria-label','Seleccionar página');s.pages.forEach((_,i)=>pageSel.add(new Option(String(i+1),i)));pageSel.value=String(hs.pageIndex);pageSel.onchange=()=>{hs.pageIndex=Number(pageSel.value);persist();historicalRun()};nav.append(pageSel);const zoom=btn(hs.zoom===1?'Ampliar':'Ajustar',()=>{hs.zoom=hs.zoom===1?1.7:1;persist();historicalRun()},'btn secondary');nav.append(zoom);reader.append(nav);
 const canvas=element('div','','historic-page');const img=document.createElement('img');img.src='./'+s.pages[hs.pageIndex];img.alt='Página original del cuestionario, '+s.label;img.style.width=(hs.zoom||1)*100+'%';img.draggable=false;canvas.append(img);reader.append(canvas);layout.append(reader);
 const answer=element('section','','panel hist-answer');if(s.questions.length){answer.append(element('h2','Respuestas'));let count=element('p','','muted');function updateCount(){count.textContent=`${s.questions.filter(q=>HLETTER.includes(hs.answers[historicalQid(s,q)])).length} / ${s.questions.length} marcadas`};updateCount();answer.append(count);
 for(const q of s.questions){const key=historicalQid(s,q),r=element('div','','answer-line');r.append(element('span',`${q.reserve?'R':''}${q.number}`,'answer-num'));const actions=element('div','','answer-options');for(const a of HLETTER.concat('—')){const b=btn(a,()=>{if(a==='—')delete hs.answers[key];else hs.answers[key]=a;persist();for(const c of actions.children){c.classList.toggle('selected',c.textContent===hs.answers[key]);c.setAttribute('aria-pressed',String(c.textContent===hs.answers[key]))}updateCount()},'answer-button'+(hs.answers[key]===a?' selected':''));b.setAttribute('aria-label',`${q.reserve?'Reserva':'Pregunta'} ${q.number}, ${a==='—'?'borrar':a}`);b.setAttribute('aria-pressed',String(hs.answers[key]===a));actions.append(b)}r.append(actions);answer.append(r)}
 }else answer.append(element('p','No existe una clave completa y asociada a este documento. Puedes consultar las páginas, pero no se asignará una nota.','muted'));
 layout.append(answer);f.append(layout);}
 const bottom=element('div','','row');bottom.append(btn('Guardar y salir',()=>{hs.paused=true;persist();home()},'btn quiet'));if(hs.graded)bottom.append(btn('Finalizar y corregir',()=>{if(confirm('¿Finalizar el examen histórico y ver la corrección?'))historicalFinish()},'btn'));else bottom.append(btn(s.questions.length?'Finalizar práctica sin nota':'Cerrar consulta',()=>{if(s.questions.length&&!confirm('Finalizar sin calificación y descartar esta sesión? Usa Guardar y salir para conservarla.'))return;state.historicalSession=null;persist();historicalCatalog()},'btn'));f.append(bottom);shell(f);
 if(hs.graded&&!hs.paused){let last=Date.now();ticker=setInterval(()=>{const now=Date.now();hs.seconds=Math.max(0,hs.seconds-(now-last)/1000);last=now;const t=document.getElementById('histTimer');if(t)t.textContent=timerText(hs.seconds);persist();if(hs.seconds<=0)historicalFinish()},1000)}
}
function historicalFinish(){
 stopTicker();const hs=state.historicalSession;if(!hs||!hs.graded)return historicalCatalog();const ex=HISTORICAL.find(e=>e.id===hs.examId);const sections=hs.sectionIds.map(id=>ex.sections.find(s=>s.id===id));const results=sections.map(s=>({s,...historicalScore(s,hs.answers)}));
 for(const {s,eligible} of results){
  const scored=new Set(eligible);
  for(const q of s.questions){
   const id=historicalQid(s,q);
   if(!scored.has(id))continue;
   const choice=HLETTER.indexOf(hs.answers[id]);
   updateReview(historicalReviewId(ex,s,q),choice<0?null:choice,HLETTER.indexOf(q.key));
  }
 }
 const sum=(key)=>results.reduce((n,r)=>n+r[key],0);const parts={theory:{right:0,wrong:0,blank:0,count:0},practical:{right:0,wrong:0,blank:0,count:0}};for(const r of results)for(const k of ['right','wrong','blank','count'])parts[r.s.kind][k]+=r[k];const raw=sum('raw'),n=sum('count');const modern=ex.mode==='choose'&&parts.theory.count>0&&parts.practical.count>0;const grade=modern?TAIScore.calculate(parts,'official').grade10:Math.max(0,n?raw/n*10:0);const summary={date:new Date().toISOString(),kind:'historical',examId:ex.id,examTitle:ex.title,size:n,right:sum('right'),wrong:sum('wrong'),blank:sum('blank'),score:raw,grade10:grade,grade100:grade*10,parts,complete:true,sourceRevision:'2.0.0',generatedCount:0};state.history.unshift(summary);state.history=state.history.slice(0,100);state.total+=summary.right+summary.wrong;state.historicalSession=null;persist();view='historical-result';const f=document.createDocumentFragment();f.append(btn('← Inicio',home,'btn quiet'));f.append(element('h1','Resultado · '+esc(ex.title)));f.append(element('section',`<h2>Nota orientativa: ${grade.toFixed(2)} / 10</h2><p>${summary.right} aciertos · ${summary.wrong} errores · ${summary.blank} en blanco</p><p>Puntuación directa: ${raw.toFixed(2)} / ${n}. ${modern?'Ponderación de práctica 50/50 entre teoría y supuesto.':'Nota proporcional a las preguntas válidas.'} No reproduce la transformación oficial del tribunal.</p>`,'panel'));
 for(const r of results){let p=element('section',`<h2>${esc(r.s.label)} · ${r.grade10===null?'—':r.grade10.toFixed(2)+'/10'}</h2><p class="muted">Clave ${esc(r.s.keyStatus)} · ${esc(r.s.keySource)} · ${r.cancelled} anuladas · ${r.usedReserves} reservas utilizadas</p>`,'panel');for(const q of r.s.questions){const id=historicalQid(r.s,q),chosen=hs.answers[id]||'—';const status=q.key==='ANULADA'?'Anulada':!r.eligible.includes(id)?'Reserva no computada':chosen==='—'?'En blanco':chosen===q.key?'Acierto':'Error';const rec=normalizeHistoricalRecord(HISTORICAL_MOBILE[ex.id+':'+r.s.id]?.items?.[(q.reserve?'R':'Q')+q.number]);const row=element('div',`<b>${q.reserve?'R':''}${q.number}</b><span>Tu respuesta: ${esc(chosen)}</span><span>Clave: ${esc(q.key)}</span><span>${status}</span>`,'hist-review');p.append(row);const explained=DATA_BY_ID.get(HISTORICAL_MOBILE[ex.id+':'+r.s.id]?.items?.[(q.reserve?'R':'Q')+q.number]?.masterId);if(explained?.explanation){const explanation=element('div','<b>Explicación aportada</b><p>'+esc(explained.explanation)+'</p>'+(explained.common_error?'<b>Error frecuente</b><p>'+esc(explained.common_error)+'</p>':'')+'<small>Comentario aportado por la fuente, pendiente de validación independiente.</small>'+(explained.historical_warning?'<p>'+esc(explained.historical_warning)+'</p>':''),'explain-box');p.append(explanation)}if(rec?.stem){const det=element('details',`<summary>Ver pregunta${['BORRADOR_AUXILIAR','BORRADOR_OCR_2019'].includes(rec.status)?' · transcripción pendiente':''}</summary>`,'hist-result-question');det.append(element('p',esc(rec.stem),'hist-text'));rec.options.forEach((o,i)=>det.append(element('p',`${HLETTER[i]}. ${esc(o)}`,'hist-text')));p.append(det)}else if(rec?.questionFragments?.length){const det=element('details','<summary>Ver fragmento original</summary>','hist-result-question');for(const src of rec.questionFragments){const img=document.createElement('img');img.src='./'+src;img.alt='Pregunta original';img.loading='lazy';img.style.maxWidth='100%';det.append(img)}p.append(det)}else if(rec?.pages?.length){const det=element('details','<summary>Consultar pregunta en el original</summary>','hist-result-question');det.addEventListener('toggle',()=>{if(det.open&&!det.querySelector('.hist-inline-reader'))det.append(historicalPageReader(rec.pages,hs,'result:'+r.s.id+':'+id,'Páginas originales'))});p.append(det)}}f.append(p)}f.append(element('p','La corrección histórica usa la plantilla de la sección, no las letras del maestro ni explicaciones inventadas. En las transcripciones pendientes de cotejo prevalece el original; las claves provisionales no son definitivas. Los cuestionarios de años antiguos pueden contener normativa o tecnología superada.','note'));f.append(btn('Volver al histórico',()=>historicalCatalog(),'btn'));shell(f)
}
/* Presentación individual: comparte sesión, claves y corrección con el lector documental. */
function historicalMobile(f,ex,s,hs,sections){
 hs.positions ||= {};hs.flags ||= {};hs.contextOpen ||= {};hs.originalOpen ||= {};hs.displayMode ||= 'mobile';
 const i=Math.max(0,Math.min(s.questions.length-1,Number(hs.positions[s.id])||0));hs.positions[s.id]=i;
 const q=s.questions[i],id=historicalQid(s,q),rec=normalizeHistoricalRecord(HISTORICAL_MOBILE[ex.id+':'+s.id]?.items?.[(q.reserve?'R':'Q')+q.number]),info=HISTORICAL_MOBILE[ex.id+':'+s.id]||{};
 const total=sections.reduce((n,p)=>n+p.questions.length,0),answered=sections.reduce((n,p)=>n+p.questions.filter(v=>HLETTER.includes(hs.answers[historicalQid(p,v)])).length,0);
 const wrapper=element('div','','hist-mobile');
 const prog=element('div',`<div class="hist-progress-label"><b>${answered} de ${total} respuestas marcadas</b><span>${i+1} / ${s.questions.length} de esta sección</span></div><div class="progressbar"><div style="width:${total?answered/total*100:0}%"></div></div>`,'hist-progress');wrapper.append(prog);
 function move(j){hs.positions[s.id]=j;persist();historicalRun();window.scrollTo(0,0)}
 function moveSection(step){hs.sectionIndex+=step;hs.pageIndex=0;persist();historicalRun();window.scrollTo(0,0)}
 if(s.kind==='practical'){
  const context=element('details','<summary>Contexto del supuesto · texto y páginas originales</summary>','panel hist-context');context.open=!!hs.contextOpen[s.id];context.addEventListener('toggle',()=>{hs.contextOpen[s.id]=context.open;persist()});
  if(info.contextText){context.append(element('p','Transcripción automática del contexto inicial. Consulta las páginas originales para tablas, código, gráficos y ampliaciones del enunciado.','muted'));context.append(element('div',esc(info.contextText),'hist-text'));}
  else context.append(element('p','El contexto se conserva en las páginas originales. No se ha reconstruido su texto.','muted'));
  if(info.contextFigures?.length){for(const src of info.contextFigures){const figure=element('figure','','hist-figure');const viewport=element('div','','hist-figure-viewport');const img=document.createElement('img');img.src='./'+src;img.loading='lazy';img.alt='Fragmento original del contexto';img.className='hist-context-figure';viewport.append(img);const zoom=btn('Ampliar figura',()=>{const expanded=viewport.classList.toggle('expanded');zoom.textContent=expanded?'Ajustar figura':'Ampliar figura';zoom.setAttribute('aria-pressed',String(expanded))},'btn quiet');zoom.setAttribute('aria-pressed','false');figure.append(viewport,zoom);context.append(figure)}}
  context.append(historicalPageReader(s.pages,hs,'context:'+s.id,'Consultar todas las páginas de este supuesto'));wrapper.append(context);
 }
 const card=element('section','','panel question hist-question');const header=element('div',`<span class="badge">${q.reserve?'Reserva':'Pregunta'} ${q.number}</span><span class="badge">${esc(s.label)}</span>`,'hist-question-meta');card.append(header);
 if(rec?.stem){card.append(element('h2',esc(rec.stem),'hist-text'));}
 else if(rec?.questionFragments?.length){card.append(element('h2','Pregunta '+(q.reserve?'de reserva ':'')+q.number));card.append(element('p','Fragmento del cuestionario original · sin transcripción validada. Pulsa Ampliar para leerlo.','muted'));for(const src of rec.questionFragments){const fig=element('figure','','hist-figure');const viewport=element('div','','hist-figure-viewport');const img=document.createElement('img');img.src='./'+src;img.alt='Enunciado y alternativas de la pregunta '+q.number+' en el original';img.className='hist-context-figure';img.draggable=false;viewport.append(img);const zoom=btn('Ampliar',()=>{const expanded=viewport.classList.toggle('expanded');zoom.textContent=expanded?'Ajustar':'Ampliar';zoom.setAttribute('aria-pressed',String(expanded))},'btn quiet');zoom.setAttribute('aria-pressed','false');fig.append(viewport,zoom);card.append(fig)}}
 else{card.append(element('h2',`${q.reserve?'Pregunta de reserva':'Pregunta'} ${q.number}`));card.append(element('p',rec?.status==='ORIGINAL_OBLIGATORIO'?'Consulta el documento original para responder esta posición.':'Utiliza el documento original para responder esta posición.','note'));}
 const source=element('details',`<summary>${rec?.stem?'Ver pregunta en el original':'Leer documento original'}${rec?.pdfPage?' · pág. '+rec.pdfPage:''}</summary>`,'hist-source hist-source-small');source.open=!rec?.stem&&!rec?.questionFragments?.length;source.addEventListener('toggle',()=>{if(rec?.stem||rec?.questionFragments?.length){hs.originalOpen[id]=source.open;persist()}});source.append(historicalPageReader(rec?.pages?.length?rec.pages:s.pages,hs,'question:'+s.id+':'+id,rec?.stem?'Páginas de referencia':'Páginas del cuestionario'));
 let draft=null; if(rec?.draftText&&!rec?.stem){draft=element('details','<summary>Lectura auxiliar</summary>','hist-source hist-source-small');draft.append(element('p','Texto recuperado del maestro como apoyo de lectura.','tiny'),element('p',esc(rec.draftText),'hist-text'));(rec.draftOptions||[]).forEach((o,j)=>draft.append(element('p',HLETTER[j]+'. '+esc(o),'hist-text')));}

 const opts=element('div','','hist-mobile-options');for(const [j,a] of HLETTER.entries()){const b=btn('',()=>{hs.answers[id]=a;persist();historicalRun()},'opt hist-mobile-opt'+(hs.answers[id]===a?' selected':''));b.append(element('span',a,'optionletter'),element('span',rec?.stem?esc(rec.options[j]):'Marcar alternativa '+a,'hist-option-text'));b.setAttribute('aria-pressed',String(hs.answers[id]===a));b.setAttribute('aria-label','Respuesta '+a);opts.append(b)}card.append(opts);
 const tools=element('div','','row hist-question-tools');tools.append(btn('Dejar en blanco',()=>{delete hs.answers[id];persist();historicalRun()},'btn quiet'),btn(hs.flags[id]?'⚑ Marcada para revisar':'⚐ Marcar para revisar',()=>{if(hs.flags[id])delete hs.flags[id];else hs.flags[id]=true;persist();historicalRun()},'btn secondary'));card.append(tools); if(rec?.originalRecommended&&/\b(figura|gr[áa]fico|diagrama|esquema|tabla|imagen|c[óo]digo)\b/i.test(rec?.stem||''))card.append(element('p','Consulta el original si necesitas la figura o el código.','tiny')); const meta=element('div','','hist-after-options');meta.append(source); if(draft)meta.append(draft); card.append(meta);wrapper.append(card);
 const nav=element('div','','hist-mobile-nav');const prev=btn('← Anterior',()=>i?move(i-1):moveSection(-1),'btn secondary');prev.disabled=i===0&&hs.sectionIndex===0;const next=btn(i===s.questions.length-1&&hs.sectionIndex===sections.length-1?'Última pregunta':'Siguiente →',()=>i<s.questions.length-1?move(i+1):moveSection(1),'btn');next.disabled=i===s.questions.length-1&&hs.sectionIndex===sections.length-1;nav.append(prev,next);wrapper.append(nav);
 const grid=element('details','<summary>Ir a pregunta · respuestas y revisión</summary>','panel hist-grid');grid.open=!!hs.gridOpen;grid.addEventListener('toggle',()=>{hs.gridOpen=grid.open;persist()});const buttons=element('div','','qnav hist-mobile-grid');s.questions.forEach((v,j)=>{const k=historicalQid(s,v),b=btn((v.reserve?'R':'')+v.number+(hs.flags[k]?' ⚑':''),()=>move(j), (hs.answers[k]?'done ':'')+(j===i?'current ':'')+(hs.flags[k]?'flagged':''));b.setAttribute('aria-label',`${v.reserve?'Reserva':'Pregunta'} ${v.number}${hs.answers[k]?', respondida':''}${hs.flags[k]?', marcada para revisión':''}`);buttons.append(b)});grid.append(buttons);wrapper.append(grid);f.append(wrapper);
}
function historicalPageReader(pages,hs,key,label){
 hs.readerPositions ||= {};hs.readerZoom ||= {};const box=element('div','','hist-inline-reader');if(!pages.length){box.append(element('p','No hay páginas disponibles.','muted'));return box;}
 const pageKey=key+':'+pages[0];let index=Math.min(pages.length-1,Math.max(0,Number(hs.readerPositions[pageKey])||0));const nav=element('div','','historic-nav row');const caption=element('span','','tiny');const pic=element('div','','historic-page hist-inline-page');const img=document.createElement('img');img.loading='lazy';img.draggable=false;pic.append(img);
 const prev=btn('←',()=>set(index-1),'btn quiet'),next=btn('→',()=>set(index+1),'btn quiet');const select=document.createElement('select');select.setAttribute('aria-label','Página del original');pages.forEach((p,i)=>select.add(new Option(p.split('/').pop().replace(/\.webp$/,''),String(i))));select.onchange=()=>set(Number(select.value));const zoom=btn('Ampliar',()=>{hs.readerZoom[pageKey]=hs.readerZoom[pageKey]===1.7?1:1.7;set(index)},'btn secondary');
 function set(i){index=Math.max(0,Math.min(pages.length-1,i));hs.readerPositions[pageKey]=index;img.src='./'+pages[index];img.alt='Página original '+pages[index].split('/').pop();img.style.width=(hs.readerZoom[pageKey]||1)*100+'%';zoom.textContent=hs.readerZoom[pageKey]===1.7?'Ajustar':'Ampliar';caption.textContent=(index+1)+' / '+pages.length;select.value=String(index);prev.disabled=index===0;next.disabled=index===pages.length-1;persist()}
 nav.append(prev,caption,next,select,zoom);box.append(element('p',esc(label),'muted'),nav,pic);set(index);return box;
}
if(typeof module==='object'&&module.exports)module.exports={historicalScore,historicalQid};
