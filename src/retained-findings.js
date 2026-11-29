// Read-only projection of retained public-site audit findings. No crawl or KV writes.
export async function retainedFindingsResponse(request, env) {
  const reply = (data,status=200) => new Response(JSON.stringify(data,null,2),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow, noarchive'}});
  if(request.method!=='GET') return reply({ok:false,error:'Method not allowed'},405);
  const url=new URL(request.url);
  const offset=Number(url.searchParams.get('offset')??0),limit=Number(url.searchParams.get('limit')??100);
  if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>100) return reply({ok:false,error:'Invalid pagination'},400);
  try {
    const state=await env.CURATOR_INTEGRITY_RECORDS?.get('integrity:state:v1','json');
    if(!state?.pages||!state.updatedAt) return reply({ok:false,error:'Retained audit state unavailable'},503);
    const str=(v,n=1000)=>typeof v==='string'?v.slice(0,n):null;
    const rows=Object.values(state.pages).filter(r=>r&&r.ok===false&&typeof r.path==='string'&&r.path.startsWith('/')&&!r.path.startsWith('//')).sort((a,b)=>a.path.localeCompare(b.path));
    const pages=rows.slice(offset,offset+limit).map(r=>({path:r.path,checkedAt:r.checkedAt??null,findingCount:r.findingCount??null,auditFailed:Boolean(r.error),findings:(Array.isArray(r.findings)?r.findings:[]).map(f=>({rule:str(f.rule,150),category:str(f.category,150),severity:str(f.severity,40),label:str(f.label,300),detail:str(f.detail,2000)}))}));
    return reply({ok:true,schemaVersion:1,mode:'retained-audit-findings',generatedAt:state.updatedAt,inventoryCount:state.inventoryCount??null,auditedPageCount:Object.keys(state.pages).length,problemPageCount:rows.length,offset,limit,nextOffset:offset+limit<rows.length?offset+limit:null,pages});
  } catch {return reply({ok:false,error:'Unable to read retained audit state'},503);}
}
