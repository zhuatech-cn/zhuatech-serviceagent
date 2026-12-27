/* 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
import {deltas,checkedExport,downloadAllowed,exportCsv,flaggedPage,pickedRows,deadlineTotals,states,verbs,roles,splitEvidence,draft,bodyFor,pages,diff} from './desk-utils.js';

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function attachDesk({request, guarded, status, schema, token, checkedPayload, format}) {
  const $ = key => document.getElementById(key);
  const panel = $('case-panel');
  const content = $('case-body');
  let desk = null, current = 1, session = null;
  let filter = {state:'ALL',focus:'ALL',band:'ALL',search:''};

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function el(tag, message = '', style = '') {
    const node = document.createElement(tag);
    node.textContent = message;
    if (style) node.className = style;
    return node;
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function button(label, run, style = '') {
    const item = el('button',label,style);
    item.type = 'button';
    item.onclick = run;
    return item;
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function close() {
    if (panel.open) panel.close();
    content.oninput=null;
    content.replaceChildren();
    $('case-tip').textContent = '';
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function clear() {
    const batch=$('open-page-batch')
    if(batch){batch.hidden=true;batch.onclick=null}

    $('desk-export').hidden=true
    $('desk-day').textContent=''
    $('desk-timing').querySelectorAll('[data-window]').forEach(b=>{
      b.querySelector('strong').textContent='0'
      b.setAttribute('aria-pressed',String(b.dataset.window==='ALL'))
    })

    close();
    $('desk').hidden = true;
    $('desk-lines').replaceChildren();
    $('desk-actor').textContent = '';
    $('desk-search').reset();
    desk = session = null;
    current = 1;
    filter = {state:'ALL', focus:'ALL',band:'ALL', search:''};
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function updatePager() {
    if (!desk) return;
    $('desk-back').disabled = current <= 1;
    $('desk-more').disabled = current >= pages(desk.total,desk.size);
    $('desk-focus').querySelector('[value="REVIEW"]').hidden = !['QUALITY','ADMIN'].includes(desk.role);
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function ensureSession(active = session) {
    if (!active || active !== session || active !== token()) {
      clear();
      throw new Error('账号已切换，请重新加载工作台');
    }
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  async function access(path, body) {
    const active = session;
    ensureSession(active);
    try {
      const output = await request('cases'+path,body);
      ensureSession(active);
      return output;
    } catch (error) {
      if (!session) clear();
      throw error;
    }
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  async function reload(index = 1) {
    const query = new URLSearchParams({...filter,page:String(index)});
    const data = await access('?'+query);
    if (index > 1 && !data.rows.length) return reload(pages(data.total,data.size));
    current = index;
    desk = data;
    $('desk').hidden = false;
    $('desk-actor').textContent = desk.user + ' / ' + roles[desk.role];
    $('desk-lines').replaceChildren();
    for (const {ticket:t,overdue} of data.rows) {
      const tr = el('tr');
      const date = el('td',t.due+(overdue?' · 已逾期':''));
      if (overdue) date.dataset.late = 'yes';
      const action = el('td');
      action.append(button('查看记录',()=>work(()=>detail(t.id)),'link-action'));
      tr.append(el('td',t.record),el('td',t.unit),el('td',t.asOf),
        el('td',t.severity==='HOLD'?'暂不满足':'需复核'),el('td',states[t.state]),el('td',t.owner),date,action);
      $('desk-lines').append(tr);
    }
    if (!desk.rows.length) {
      const empty=el('td','当前范围暂无记录');
      empty.colSpan=8;
      const row=el('tr'); row.append(empty);
      $('desk-lines').append(row);
    }
    $('desk-export').hidden=!downloadAllowed(data.role)
    const totalsByBand=deadlineTotals(data.bands,data.matched);
    $('desk-timing').querySelectorAll('[data-window]').forEach(btn=>{
      const band=btn.dataset.window
      btn.setAttribute('aria-pressed',String(band===filter.band))
      btn.querySelector('strong').textContent=String(totalsByBand[band])
    })
    $('desk-day').textContent='统计日期 '+data.today
    $('desk-count').textContent='共 '+data.total+' 条';
    $('desk-page').textContent=current+' / '+pages(data.total,data.size);
    updatePager();
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function orderRef() {
    const params=new URLSearchParams(location.search)
    const no=params.get('no'), unit=params.get('unit'), task=params.get('task')
    if(!no || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,31}$/.test(no) || !unit || !/^[1-9][0-9]{0,17}$/.test(task||''))return null
    return {no,unit,task}
  }

  async function start() {
    clear();
    session = token();
    await reload();
    const ref=orderRef()
    if(ref && desk.units.some(u=>u.code===ref.unit)){
      $('desk-query').value=ref.no
      filter.search=ref.no
      await reload()
    }
    const target=location.hash.match(/^#desk\/([a-f0-9-]{36})$/)
    if(target) await detail(target[1])
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function work(fn) {
    return guarded(async()=>{
      $('case-tip').textContent = '';
      try {
        await fn();
      } catch (err) {
        if (panel.open) $('case-tip').textContent = err.name==='AbortError'?'提交结果未知，请刷新台账核对。':err.message;
        else if (!desk && session) $('desk').hidden=false;
        throw err;
      }
    });
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function show(title) {
    content.replaceChildren();
    $('case-tip').textContent='';
    $('case-title').textContent=title;
    if (!panel.open) panel.showModal();
    else $('case-exit').focus();
    content.scrollTop=0;
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function evidenceTable(data, original, recent, edit, metrics = false) {
    const table=el('table'), head=el('tr'), controls={};
    const columns=metrics ? data.columns : data.fields;
    for(const title of [metrics?'指标':'字段','首次核算',edit?'修正值':'最近提交']) head.append(el('th',title));
    const header=el('thead'); header.append(head); table.append(header);
    const body=el('tbody');
    for(const field of diff(columns,original,recent)) {
      const tr=el('tr'), fixed=field.key==='id'||desk.fixed.includes(field.key);
      const value=x => field.type==='ENUM' ? format[x]||x : x;
      const cell=el('td');
      tr.append(el('td',field.label+(edit&&fixed?'（固定）':'')),el('td',value(field.before)),cell);
      if (edit && !fixed) {
        const input=el(field.type==='ENUM'?'select':'input');
        if(field.type==='ENUM') {
          for(const v of field.options) input.add(new Option(value(v),v));
        } else {
          input.type=field.type==='DATE'?'date':'text';
          input.maxLength=200;
          if(field.type==='NUMBER')input.inputMode='decimal';
        }
        input.value=field.after;
        input.setAttribute('aria-label','修正 · '+field.label);
        input.oninput=()=>{ cell.classList.toggle('case-edited',input.value!==field.before); };
        controls[field.key]=input;
        cell.append(input);
      } else cell.textContent=value(field.after);
      if (field.changed)cell.classList.add('case-edited');
      body.append(tr);
    }
    table.append(body);
    content.append(table);
    return () => draft(original,Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value])),desk.fixed);
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function noteBox(title) {
    const label=el('label',title,'case-note'), input=el('textarea');
    input.rows=2; input.maxLength=200; input.minLength=4;
    input.placeholder='填写依据或凭证编号，4–200 字，不填写密码或密钥';
    label.append(input);
    content.append(label);
    return input;
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function renderBatch(rows) {
    const trigger=$('open-page-batch')
    if(!trigger)return
    trigger.hidden=true
    trigger.onclick=null
    if(!desk?.canOpen || !desk.units.length || !checkedPayload())return
    const eligible=rows.filter(r=>r.decision==='REVIEW'||r.decision==='HOLD')
    if(eligible.length<2)return
    trigger.textContent='登记本页异常（'+eligible.length+'）'
    trigger.hidden=false
    trigger.onclick=()=>work(async()=>{
      ensureSession()
      const snapshot=checkedPayload()
      const choices=flaggedPage(snapshot,eligible)
      show('批量登记异常')
      content.append(el('p','核对日期 '+snapshot.asOf+'　·　请选择同一部门的记录，最多 20 条。'))
      const deptLabel=el('label','所属部门'), dept=el('select')
      if(desk.units.length>1)dept.add(new Option('请选择部门',''))
      for(const unit of desk.units)dept.add(new Option(unit.name+' / '+unit.code,unit.code))
      deptLabel.append(dept)
      content.append(deptLabel)
      const group=el('fieldset','','desk-batch')
      const summary=el('legend')
      group.append(summary)
      const checks=choices.map((choice,index)=>{
        const label=el('label'),check=el('input')
        check.type='checkbox'
        check.checked=index<20
        label.append(check,el('b',choice.record.id),el('span',choice.status==='HOLD'?'暂不满足':'需复核'),el('span',choice.basis))
        group.append(label)
        return check
      })
      content.append(group)
      const reason=noteBox('共同原因 / 依据')
      const footer=el('div','','case-bar')
      const confirm=button('确认登记',()=>work(async()=>{
        if(checkedPayload()!==snapshot)throw new Error('原始输入已变化，请重新核算')
        if(!dept.value)throw new Error('请选择所属部门')
        const selected=pickedRows(choices,checks.map(x=>x.checked))
        const note=reason.value.trim()
        if(note.length<4)throw new Error('登记原因至少四个字')
        const result=await access('/batch',{unit:dept.value,asOf:snapshot.asOf,note,records:selected})
        show('登记结果')
        content.append(el('p','已登记 '+result.registered.length+' 条异常，选择编号查看处置记录。'))
        const list=el('ol')
        for(const info of result.registered){
          const line=el('li')
          line.append(button(info.record,()=>work(()=>detail(info.id)),'link-action'))
          list.append(line)
        }
        content.append(list,button('关闭',close))
        status('已完成登记。','success')
        await reload()
      }),'primary')
      const update=()=>{
        const picked=checks.filter(x=>x.checked).length
        summary.textContent='已选择 '+picked+' / '+checks.length+' 条'
        confirm.disabled=picked<1||picked>20
      }
      for(const check of checks)check.onchange=update
      update()
      footer.append(button('取消',close),confirm)
      content.append(footer)
    })
  }


  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  /** 原始核算版本差异，不更改复核依据。上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function comparison(events){
    const history=events.filter(v=>v.evidence)
    if(history.length<2)return
    const pane=el('section','','case-compare'),tools=el('div','','case-pair')
    const select=(label,index)=>{
      const outer=el('label',label),box=el('select')
      history.forEach((v,i)=>box.add(new Option('V'+v.revision+' · '+verbs[v.action_code]+' / '+v.actor_name,String(i))))
      box.value=String(index)
      outer.append(box)
      tools.append(outer)
      return box
    }
    const a=select('对照版本',history.length-2),b=select('核对版本',history.length-1)
    const toggle=el('input'),label=el('label','只看变化')
    toggle.type='checkbox'
    toggle.checked=true
    label.prepend(toggle)
    tools.append(label)
    const output=el('div','','case-delta'),info=el('p','','case-subtle')
    info.setAttribute('role','status')
    pane.append(el('h3','版本对照'),el('p',desk.proof,'case-subtle'),tools,info,output)
    content.append(pane)
    function update(){
      output.replaceChildren()
      if(+a.value>=+b.value){info.textContent='核对版本应晚于对照版本';return}
      try{
        const x=history[a.value],y=history[b.value]
        const values=deltas(schema().fields,desk.fixed,x.evidence,y.evidence)
        drawComparison(output,info,x,y,values,toggle.checked)
      }catch(e){info.textContent=e.message}
    }
    tools.onchange=update
    update()
  }


  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function drawComparison(output,info,x,y,values,onlyChanges){
    const changes=values.filter(f=>f.changed)
    const fixed=changes.filter(f=>f.fixed)
    const state=obj=>({PASS:'满足',HOLD:'暂不满足',REVIEW:'需复核'})[obj.decision]||'未标注'
    info.textContent=state(x.evidence)+' → '+state(y.evidence)+'　变化 '+changes.length+' 项'+(fixed.length?'，其中固定口径变更 '+fixed.length+' 项，请核对原始记录':'')
    const visible=onlyChanges?changes:values
    if(!visible.length){output.append(el('p','两个版本输入一致'));return}
    const table=el('table'),head=el('thead'),body=el('tbody'),tr=el('tr')
    for(const text of ['核对字段','V'+x.revision,'V'+y.revision,'结果'])tr.append(el('th',text))
    head.append(tr)
    for(const f of visible){
      const line=el('tr')
      line.append(el('th',f.label),el('td',f.before),el('td',f.after,f.changed?'case-changed':''),
        el('td',f.fixed?(f.changed?'口径变化':'固定项'):f.changed?'已变化':'相同'))
      body.append(line)
    }
    table.append(head,body)
    output.append(table)
  }


  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function register(id) {
    if (!session) return;
    const payload = checkedPayload();
    const row = payload?.records.find(r=>r.id===id);
    if (!row || !desk?.canOpen || !desk.units.length) {
      status('请确认部门有效，并重新核算。','error');
      return;
    }
    show('登记异常 / '+id);
    const business=el('p','核对日期：'+payload.asOf+'　·　同一部门、日期和编号只登记一次。');
    const label = el('label','所属部门'), select = el('select');
    for (const u of desk.units) select.add(new Option(u.name+' / '+u.code,u.code));
    if (desk.units.length>1) {
      select.add(new Option('请选择部门',''),0);
      select.value='';
    }
    const selected=orderRef()
    if (selected && selected.no.toLowerCase()===id.toLowerCase() && desk.units.some(u=>u.code===selected.unit)) {
      select.value=selected.unit
    }
    label.append(select);
    content.append(business,el('p','请核实样例数据已替换为实际记录。确认登记后会保存该行输入和核算结果。','case-subtle'),label,el('h3','原始记录'));
    evidenceTable(schema(),row,row,false);
    content.append(el('p',desk.proof,'case-subtle'));
    const message=noteBox('登记原因');
    const bar=el('div','','case-bar');
    bar.append(button('取消',close),button('确认登记',()=>work(async()=>{
      if (!select.value)throw new Error('请选择所属部门');
      const note=message.value.trim();
      if (note.length<4)throw new Error('登记原因至少四个字');
      if (checkedPayload()!==payload)throw new Error('输入已变化，请重新核算');
      const response=await access('',{row,unit:select.value,asOf:payload.asOf,note});
      close();
      await reload();
      await detail(response.id);
      status('已登记 '+id+'。','success');
    }),'primary'));
    content.append(bar);
  }  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  async function detail(id) {
    const data=await access('/'+id);
    const t=data.ticket;
    const {opened,current:last}=splitEvidence(data.events);
    show('异常详情 / '+t.record);
    const meta=el('div','','case-meta');
    meta.append(el('span',states[t.state],'case-state'),el('span',t.unit),
      el('span','核对日期 '+t.asOf),el('span','责任人 '+t.owner),el('span','截止 '+t.due));
    content.append(meta,
      el('p',desk.proof,'case-subtle'),el('h3','核算指标'));
    evidenceTable(schema(),opened.output,last.output,false,true);
    content.append(el('p',last.output.reason,'case-subtle'),el('h3','操作记录'));
    const list=el('ol','','case-history');
    for(const item of data.events) {
      const li=el('li',verbs[item.action_code]+' · '+item.actor_name);
      li.append(el('span',new Date(item.time).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})+' · 版本 '+item.revision),
        el('p',item.action_note));
      if (item.evidence && item.revision > 0) {
        const snapshot=el('details');
        snapshot.append(el('summary','查看本次提交的字段'));
        const table=el('table'), body=el('tbody');
        for(const field of diff(schema().fields,opened.input,item.evidence.input)) {
          const row=el('tr');
          row.append(el('th',field.label),el('td',field.before),el('td',field.after,field.changed?'case-edited':''));
          body.append(row);
        }
        table.append(body);
        snapshot.append(table);li.append(snapshot);
      }
      list.append(li);
    }
    content.append(list);
    comparison(data.events);
    const editing=data.actions.includes('SUBMIT');
    content.append(el('h3',editing?'修正业务数据':'输入核对'));
    if (editing)content.append(el('p','保留原编号、核对日期和固定口径，条件满足后才能提交复核。','case-subtle'));
    const values=evidenceTable(schema(),opened.input,last.input,editing);
    if (!data.actions.length) {
      content.append(el('p',t.state==='CLOSED'?'已办结，仅供查阅。':t.state==='PENDING'
        ?'等待独立复核，登记人和提交人不能复核本单。':'当前由 '+t.owner+' 处理。'));
      return;
    }
    const memo=noteBox(editing?'修正说明和依据':data.actions.includes('CLAIM')?'接管理由':'复核意见');
    const bar=el('div','','case-bar');
    if (editing) {
      const preview=el('div','', 'case-subtle');
      content.append(preview);
      content.oninput=e=>{
        if (e.target.matches('input,select')) preview.replaceChildren();
      };
      bar.append(button('试算修正值',()=>work(async()=>{
        ensureSession();
        const data=await request('evaluate',{asOf:t.asOf,records:[values()]});
        ensureSession();
        const result=data.results[0];
        preview.replaceChildren(el('h3','试算结果 · '+({PASS:'条件满足',REVIEW:'需复核',HOLD:'暂不满足'})[result.decision]),
          el('p',schema().columns.map(c=>c.label+'：'+result[c.key]).join('　/　')));
        status('试算未写入台账。','success');
      })));
    }
    for (const action of data.actions) {
      bar.append(button(verbs[action],()=>work(async()=>{
        const payload=bodyFor(action,t.revision,memo.value,editing?values():null);
        await access('/'+id+'/actions',payload);
        close();
        status(verbs[action]+'成功。','success');
        await reload(current);
        await detail(id);
      }), action==='RETURN'?'':'primary'));
    }
    content.append(bar);
  }

  /** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  function registerAction(row, tr) {
    const cell=el('td');
    if (row.decision!=='PASS' && desk?.canOpen) {
      cell.append(button('登记异常',()=>register(row.id),'link-action'));
    } else cell.textContent='—';
    tr.append(cell);
  }

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
  async function exportQueue() {
    const origin=desk,active=session
    ensureSession(active)
    const input={
      state:$('desk-state').value,focus:$('desk-focus').value,
      search:$('desk-query').value.trim()
    }
    const expected={...filter}
    function assertCurrent() {
      ensureSession(active)
      if(desk!==origin||Object.keys(expected).some(k=>filter[k]!==expected[k])||
        Object.keys(input).some(k=>input[k]!==expected[k])||$('desk-state').value!==input.state||
        $('desk-focus').value!==input.focus||$('desk-query').value.trim()!==input.search) {
        throw new Error('条件已改变，请查询后再导出')
      }
    }
    assertCurrent()
    const entries=await checkedExport(origin,async index=>{
      assertCurrent()
      const answer=await access('?'+new URLSearchParams({...expected,page:String(index)}))
      assertCurrent()
      return answer
    })
    assertCurrent()
    const payload=exportCsv(entries,states)
    const file=new Blob([payload],{type:'text/csv;charset=utf-8'})
    const url=URL.createObjectURL(file)
    const link=el('a')
    try{
      link.href=url
      link.download='异常清单-'+origin.today+'-'+expected.band+'-'+entries.length+'.csv'
      document.body.append(link)
      link.click()
    } finally {
      link.remove()
      URL.revokeObjectURL(url)
    }
    status('已生成 '+entries.length+' 条异常清单，统计日期 '+origin.today+'。','success')
  }

  $('desk-export').onclick=()=>work(exportQueue)


  $('desk-refresh').onclick=()=>work(async()=>{
    await reload(current);
    status('台账已刷新。','success');
  });
  $('desk-search').onsubmit=event=>{
    event.preventDefault();
    work(async()=>{
      filter={state:$('desk-state').value,focus:$('desk-focus').value,band:'ALL',search:$('desk-query').value.trim()};
      await reload();
      status('查询完成。','success');
    });
  };
  $('desk-reset').onclick=()=>work(async()=>{
    $('desk-search').reset();
    filter={state:'ALL',focus:'ALL',band:'ALL',search:''};
    await reload();
    status('已重置筛选条件。','success');
  });
  $('desk-timing').onclick=ev=>{
    const btn=ev.target.closest('button[data-window]')
    if(!btn || btn.getAttribute('aria-pressed')==='true')return
    work(async()=>{
      const prior=filter
      filter={...prior,band:btn.dataset.window}
      try {await reload(1);status('处置期限已更新。','success')}
      catch(err){filter=prior;throw err}
    })
  }
  $('desk-back').onclick=()=>work(async()=>{await reload(current-1);status('查询完成。','success');});
  $('desk-more').onclick=()=>work(async()=>{await reload(current+1);status('查询完成。','success');});
  $('case-exit').onclick=close;
  panel.addEventListener('cancel', e=>{e.preventDefault();close();});
  return {start,clear,registerAction,renderBatch,updatePager};
}
