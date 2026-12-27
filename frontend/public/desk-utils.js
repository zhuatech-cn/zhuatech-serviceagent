/* 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export const states = {OPEN:'待处理', RETURNED:'已退回', PENDING:'待复核', CLOSED:'已办结'};
export const verbs = {OPEN:'登记异常', CLAIM:'接管处理', SUBMIT:'提交复核', RETURN:'退回修改', CLOSE:'确认办结'};
export const roles = {ADMIN:'管理员', DOMAIN_USER:'经办人', DOMAIN_OPERATOR:'业务主管', QUALITY:'复核人'};

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function splitEvidence(events) {
  const chain = events.filter(e => e.evidence);
  if (!chain.length || events.some((e, i) => e.revision !== i)) {
    throw new Error('处置记录不完整，请刷新后重新核对。');
  }
  return {opened:chain[0].evidence, current:chain.at(-1).evidence};
}

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function draft(row, changes, locked) {
  const merged = {...row};
  for (const [field,value] of Object.entries(changes)) {
    if (field === 'id' || !Object.hasOwn(row,field) || locked.includes(field)) {
      throw new Error('修正范围超出原记录');
    }
    merged[field] = String(value).trim();
  }
  return merged;
}

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function bodyFor(action, version, note, row) {
  const reason = note.trim();
  if (reason.length < 4 || reason.length > 200 || !/[\p{L}\p{N}]/u.test(reason) || /[\u0000-\u001f\u007f]/.test(reason)) {
    throw new Error('依据须为 4–200 字的单行文字');
  }
  if (!Number.isSafeInteger(version) || version < 0 || !Object.hasOwn(verbs,action) || action === 'OPEN') {
    throw new Error('请重新打开记录');
  }
  if (action === 'SUBMIT' && !row) throw new Error('请填写修正数据');
  return {action, version, note:reason, ...(action === 'SUBMIT' ? {row} : {})};
}

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function pages(total, size) {
  return Math.max(1, Math.ceil(total / size));
}

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function diff(fields, opened, current) {
  return fields.map(f => ({
    ...f, before: String(opened[f.key] ?? '—'), after:String(current[f.key] ?? '—'),
    changed: String(opened[f.key]) !== String(current[f.key])
  }));
}

/** 同一组统计必须与当前权限和查询命中数一致。上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function deadlineTotals(bands,matched){
  const result={ALL:matched}
  let sum=0
  for(const key of ['OVERDUE','TODAY','NEXT3','LATER','ARCHIVED']){
    const count=bands?.[key]
    if(!Number.isSafeInteger(count)||count<0)throw new Error('期限汇总不可用，请刷新')
    sum+=count
    result[key]=count
  }
  if(!Number.isSafeInteger(sum)||sum!==matched)throw new Error('台账汇总已变化，请刷新')
  return Object.freeze(result)
}

/** 当前页与本次核算的原始快照必须一一对应，不能把结果里的派生字段当作原始证据。上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function flaggedPage(input, results){
  if(!input || !Array.isArray(input.records) || !Array.isArray(results)) return []
  const rows=new Map(input.records.map(x=>[x.id,x]))
  const unique=new Set()
  const eligible=[]
  for(const result of results){
    if(!['HOLD','REVIEW'].includes(result.decision)) continue
    if(!rows.has(result.id) || unique.has(result.id)) throw new Error('记录编号与核算快照不一致，请重新核算')
    unique.add(result.id)
    eligible.push({record:rows.get(result.id),status:result.decision,basis:result.reason})
  }
  return eligible
}

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function pickedRows(options,flags){
  if(flags.length!==options.length)throw new Error('选择与当前页不匹配')
  const rows=options.filter((_,i)=>flags[i]===true).map(it=>it.record)
  if(!rows.length||rows.length>20)throw new Error('请选择 1 至 20 条记录')
  return rows
}

/** 仅核对业务清单，不导出原始请求、处置意见、用户凭据或权限配置。上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function downloadAllowed(role) {
  return role==='QUALITY'||role==='ADMIN'
}

/** 不允许表格将业务编号、用户名或异常文本解释为公式。上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function csvField(input) {
  let s=String(input??'').normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/gu,' ')
  const dangerous=/^[=+@-]/u.test(s.normalize('NFKC').replace(/^[\s\p{Cf}]+/u,''))
  if(dangerous||/^0\d+$/u.test(s)||/^\d{15,}$/u.test(s))s="'"+s
  return '"'+s.replaceAll('"','""')+'"'
}

/** 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function exportCsv(entries,labels) {
  const output=[['业务编号','所属部门','核对日期','核对结论','处置状态','责任人','截止日期','期限状态','修订号']]
  for(const {ticket:t,overdue} of entries) {
    if(!Object.hasOwn(labels,t.state)||!['HOLD','REVIEW'].includes(t.severity))throw new Error('发现未知业务状态，请刷新台账')
    output.push([t.record,t.unit,t.asOf,t.severity==='HOLD'?'暂不满足':'需复核',labels[t.state],
      t.owner,t.due,t.state==='CLOSED'?'已办结':overdue?'已逾期':'未逾期',t.revision])
  }
  return '\uFEFF'+output.map(row=>row.map(csvField).join(',')).join('\r\n')+'\r\n'
}

/** 以已应用的查询为准，每页重做授权检查；数据漂移时不生成残缺的清单。上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export async function checkedExport(anchor,readPage) {
  if(!downloadAllowed(anchor?.role))throw new Error('仅复核人或管理员可导出')
  if(!anchor.total)throw new Error('当前查询无可导出的记录')
  if(!Number.isSafeInteger(anchor.total)||anchor.total<0||anchor.total>500||!Number.isSafeInteger(anchor.size)||anchor.size<1)
    throw new Error('每次最多导出 500 条，请缩小编号或期限范围')
  const items=[],seen=new Set()
  const pages=Math.ceil(anchor.total/anchor.size)
  if(pages>25)throw new Error('查询超过 25 页，请缩小范围')
  const error='台账已变化，请刷新核对后再导出'
  const check=data=>{
    if(!data || ['role','user','size','today','total','matched'].some(k=>data[k]!==anchor[k])
      ||!Array.isArray(data.rows)||!data.bands||Object.keys(anchor.bands).some(k=>data.bands[k]!==anchor.bands[k]))
      throw new Error(error)
  }
  for(let i=1;i<=pages;i++){
    const data=await readPage(i)
    check(data)
    if(data.rows.length!==Math.min(anchor.size,anchor.total-items.length))throw new Error(error)
    for(const row of data.rows) {
      const key=row?.ticket?.id
      if(typeof key!=='string'||!key||seen.has(key))throw new Error(error)
      seen.add(key);items.push(row)
    }
  }
  if(pages>1){
    for(let i=1;i<=pages;i++){
      const verify=await readPage(i)
      check(verify)
      if(JSON.stringify(verify.rows)!==JSON.stringify(items.slice((i-1)*anchor.size,i*anchor.size)))
         throw new Error(error)
    }
  }
  return items
}

/* 上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
/** 十进制按字符串精确比较，不舍入金额、长整型及百分比。上海如静知华信息科技有限公司 · https://www.zhuatech.cn/ 商业授权或定制开发请微信添加微信号zhuatech或zhuatech2进行咨询。 */
export function deltas(fields,fixed,first,last) {
  const norm=(f,s)=>f.type==='NUMBER'&&/^\d+(\.\d+)?$/.test(s)?
    s.replace(/^0+(?=\d)/,'').replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,''):s
  if(!first?.input||!last?.input||!fields?.length)throw new Error('缺少核算依据')
  return fields.map(f=>{
    if(!Object.hasOwn(first.input,f.key)||!Object.hasOwn(last.input,f.key)||first.input[f.key]==null||last.input[f.key]==null)
      throw new Error('历史版本缺少字段：'+f.label)
    const before=String(first.input[f.key]),after=String(last.input[f.key])
    return {key:f.key,label:f.label,before,after,fixed:f.key==='id'||fixed.includes(f.key),changed:norm(f,before)!==norm(f,after)}
  })
}
