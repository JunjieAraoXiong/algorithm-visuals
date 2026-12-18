function updateResults() {
  const root=$('results')
  root.replaceChildren()
  if(!result){
    root.append(create('p','muted',busy?'Running this case…':dirty?'Your code changed. Run it again to refresh the results.':lastStatus?'Edit your code and run it again.':'Run your code to see the return value for each call.'))
    return
  }
  if(live&&debugTarget){
    root.append(create('p','error','Last test failed. '+debugTarget.message))
  }else if(live&&!result.results.length)root.append(create('p','muted','No call to next() has returned yet. Open Call stack to inspect each function’s variables.'))
  if(result.error)root.append(create('p','error',result.error.type+'  '+result.error.message))
  if(checkState&&!result.error&&checkState.first){
    const n=checkState.first
    root.append(create('p','error','First mismatch at call '+n+'. '+callLabel(n)+' returned '+format(result.results[n-1])+', expected '+format(checkState.want[n-1])+'.'))
  }else if(checkState?.extra&&!result.error){
    const {input,first,want,results,error}=checkState.extra
    const problem=error?error.type+'  '+error.message:'Call '+first+' returned '+format(results[first-1])+', expected '+format(want[first-1])+'.'
    const info=create('div','row')
    info.append(create('span','error','This case passed. Another case failed with size = '+input.size+'. '+problem),
      action(engine.canDebug?'Debug failed case':'Run failed case',()=>debugCase(input)))
    root.append(info)
  }else if(checkState&&!result.error){
    root.append(create('p','pass',checkState.single?'Every call returned the expected value.':'All local tests passed. Nothing was submitted to LeetCode.'))
  }
  if(checkState){
    const stats=create('div','row')
    const passed=[...testReports.values()].filter(item=>!item.failed).length
    stats.append(action(checkState.single?'View tests':'View tests ('+passed+' of '+caseList().length+' passed)',()=>switchTab('cases')))
    if(engine.canDebug&&(checkState.first||result.error)&&!result.error?.setup){
      const target=testReports.get(caseKey(data))?.target
      stats.append(action(target?'Debug call '+target:'Debug this case',()=>debugCase(data)))
    }
    root.append(stats)
  }
  if(result.results.length){
    const list=create('div','resultList')
    const numbers=visibleNumbers(result.results.length,Math.min(call,result.results.length)).filter(n=>n>0)
    const available=new Set(frameList().map(f=>f.call))
    let last=0
    for(const n of numbers){
      if(n>last+1)list.append(create('small','','…'))
      last=n
      const v=result.results[n-1]
      const fail=checkState&&(typeof v!=='number'||Math.abs(v-checkState.want[n-1])>1e-5)
      const button=action(callLabel(n)+' → '+format(v),()=>visit(n),fail?'error':'')
      button.dataset.result=String(n)
      button.setAttribute('aria-label','Call '+n+', '+button.textContent+(fail?', mismatch':''))
      button.setAttribute('aria-current',String(n===call))
      button.disabled=busy||!available.has(n)
      if(checkState)button.title='Expected '+format(checkState.want[n-1])
      list.append(button)
    }
    root.append(list)
    if(!busy&&!result.error&&!checkState)list.append(action('Check this case',checkCurrent))
    if(result.results.length>13){
      const tools=create('div','row')
      const prefix=create('label','','Call number')
      const num=create('input');num.type='number';num.min='1';num.max=String(result.results.length)
      num.value=String(Math.max(1,Math.min(result.results.length,call)))
      num.id='lookAt';num.style.width='92px';prefix.htmlFor='lookAt'
      const msg=create('code')
      function readResult(){
        const n=Number(num.value)
        msg.textContent=Number.isInteger(n)&&n>=1&&n<=result.results.length?callLabel(n)+' → '+format(result.results[n-1]):'Enter a number from 1 to '+result.results.length+'.'
      }
      num.oninput=readResult;readResult()
      tools.append(prefix,num,create('span','','Result'),msg);root.append(tools)
    }
  }
  if(prior&&result.results.length&&prior.results.length){
    const changed=result.results.findIndex((value,i)=>i<prior.results.length&&value!==prior.results[i])
    if(changed>=0){
      root.append(create('p','muted','Call '+(changed+1)+' was the first to change since your last run. It returned '+format(result.results[changed])+' instead of '+format(prior.results[changed])+'.'))
    }
  }
  if(result.truncated)root.append(create('p','muted','Some steps or output were cut short. Dimmed calls have no replay.'))
}
function updateHistory() {
  const root=$('history')
  root.replaceChildren()
  const histories=new Map()
  for(const [i,frame] of frameList().entries()){
    for(const group of ['fields','locals']){
      for(const [name,v] of Object.entries(frame[group])){
        const key=group+':'+name
        if(!histories.has(key))histories.set(key,[])
        const list=histories.get(key),prev=list.at(-1)
        if(!prev||!same(v,prev.v)||(group==='locals'&&(frame.kind==='enter'||prev.frame.call!==frame.call||prev.frame.method!==frame.method)))
          list.push({frame,v,i})
      }
    }
  }
  if(!histories.size){root.append(create('p','muted','Run your code, then select a variable to see when its value changed.'));return}
  if(!histories.has(watch))watch=[...histories.keys()].find(key=>key.startsWith('fields:')&&histories.get(key).length>1)||histories.keys().next().value
  const row=create('div','row'),select=create('select')
  select.setAttribute('aria-label','Variable history')
  for(const key of histories.keys()){
    const label=key.startsWith('fields:')?'self.'+key.slice(7):key.slice(7)+' (local)'
    select.append(new Option(label,key))
  }
  select.value=watch;select.onchange=()=>{watch=select.value;updateHistory();$('history').querySelector('select').focus({preventScroll:true})}
  const list=histories.get(watch)
  const prev=list.findLast(v=>v.i<idx),next=list.find(v=>v.i>idx)
  const prevBtn=action('Previous change',()=>go(prev.i)),nextBtn=action('Next change',()=>go(next.i))
  prevBtn.disabled=busy||!prev;nextBtn.disabled=busy||!next
  prevBtn.id='earlier';nextBtn.id='later'
  row.append(select)
  if(live)row.append(create('small','','These values come from recent pauses. Finish debugging for a step-by-step replay.'))
  else row.append(prevBtn,nextBtn)
  const items=create('div','hist')
  const start=Math.max(0,Math.min(list.length-12,list.filter(x=>x.i<=idx).length-6))
  for(const {frame,v,i} of list.slice(start,start+12)){
    const btn=action((frame.call?'#'+frame.call:'Init')+'  L'+frame.line+'  '+v.text,()=>live?editor.gotoLine(frame.line):go(i))
    btn.dataset.change=String(i)
    btn.setAttribute('aria-pressed',String(idx===i))
    if(i===idx)btn.className='dark'
    items.append(btn)
  }
  root.append(row,items)
}
const tabs=Array.from(document.querySelectorAll('[data-tab]'))
function switchTab(name) {
  tab=name
  for(const button of tabs){
    const active=button.dataset.tab===tab
    button.setAttribute('aria-pressed',String(active));$(button.dataset.tab).hidden=!active
  }
  if(tab==='results')updateResults()
  if(tab==='history')updateHistory()
  if(tab==='cases')showCases()
  if(tab==='stack')showStack()
  if(tab==='console'){
    const out=result?.stdout||''
    $('output').textContent=out||'No output yet. Use print() in your code to see values here.'
    if(result?.error)$('output').textContent+='\n'+result.error.type+'  '+result.error.message
  }
}
function render(){
  const active=document.activeElement
  let selector=''
  if(active.matches('#earlier,#later'))selector='#'+active.id+':enabled'
  if(active.matches('[data-change]'))selector='[data-change="'+active.dataset.change+'"]'
  if(active.matches('[data-result]'))selector='[data-result="'+active.dataset.result+'"]'
  if(active.closest('.flowNode'))selector='.flowNode:last-child'
  renderControls();renderCalls();updateState();updateCoach()
  if(current())editor.highlight(current().line,current().kind==='error')
  else if(result?.error?.line)editor.highlight(result.error.line,true)
  switchTab(tab)
  if(selector)(document.querySelector(selector)||document.querySelector('#history:not([hidden]) [aria-pressed=true]')||$('slider')).focus({preventScroll:true})
}
for(const button of tabs)button.onclick=()=>switchTab(button.dataset.tab)
$('mine').onclick=()=>changeMode('mine')
$('demo').onclick=()=>changeMode('demo')
$('run').onclick=()=>execute()
$('check').onclick=()=>execute(true)
$('stop').onclick=()=>cancelRun('Run stopped.')
$('prev').onclick=()=>go(idx-1)
$('next').onclick=()=>go(idx+1)
$('home').onclick=()=>go(0)
$('end').onclick=()=>go(frameList().length-1)
$('slider').oninput=()=>go(Number($('slider').value))
$('jump').onclick=()=>{
  const hits=frameList().map((frame,i)=>bps.includes(frame.line)?i:-1).filter(i=>i!==-1)
  go(hits.find(i=>i>idx)??hits[0])
}
$('ask').onclick=()=>{tipOpen=!tipOpen;showRule=false;renderControls();renderCalls();updateCoach()}
$('download').onclick=()=>{
  const blob=new Blob([editor.getValue()],{type:'text/plain;charset=utf-8'})
  const url=URL.createObjectURL(blob),a=create('a')
  a.href=url
  const imported=imports.find(item=>item.key===mode)
  a.download=imported?imported.name.replace(/\.py$/i,'_practice.py'):mode==='mine'?'moving_average.py':'moving_average_demo.py'
  a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
$('licenses').onclick=()=>$('notices').showModal()
$('closeNotices').onclick=()=>$('notices').close()
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]'))return
  if(e.target.closest('#editArea,select,input,textarea,[contenteditable]'))return
  if(!result||busy)return
  const positions={ArrowLeft:idx-1,ArrowRight:idx+1,Home:0,End:frameList().length-1}
  if(Object.hasOwn(positions,e.key)){e.preventDefault();go(positions[e.key])}
})
function setTheme(theme){
  document.documentElement.dataset.theme=theme
  $('theme').title=theme==='dark'?'Switch to light mode':'Switch to dark mode'
  $('theme').setAttribute('aria-label',$('theme').title)
}
$('theme').onclick=()=>{
  const theme=document.documentElement.dataset.theme==='dark'?'light':'dark'
  setTheme(theme);storage.write('workspaceTheme',theme)
}
function setSize(n) {
  fontSize=Math.min(21,Math.max(12,n))
  $('editArea').style.setProperty('--code-size',fontSize+'px')
  $('larger').disabled=fontSize>=21;$('smaller').disabled=fontSize<=12
  if(current())editor.highlight(current().line,current().kind==='error')
}
$('larger').onclick=()=>setSize(fontSize+1)
$('smaller').onclick=()=>setSize(fontSize-1)
setTheme(storage.read('workspaceTheme','light'))
setSize(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--code-size'),10))
initializeEngine()
changeMode('mine',true)
let resizeTimer
new ResizeObserver(()=>{
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(()=>{
    const f=current()
    if(f)editor.highlight(f.line,f.kind==='error')
  },80)
}).observe($('editArea'))
})()
