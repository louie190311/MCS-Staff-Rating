const http=require("http"),fs=require("fs"),path=require("path");
const PIN=process.env.GM_PIN||"gm1234",PORT=process.env.PORT||3000;
const SAMPLE=[["Alex Rivera","Network Engineer"],["Priya Nair","Systems Administrator"],["Marco Santos","Database Analyst"],["Hana Kim","Security Specialist"],["Luis Ortega","Help Desk Lead"],["Dana Cruz","Cloud Engineer"],["Ken Mori","DevOps Engineer"]];
const P={};
let S={staff:SAMPLE.map((p,i)=>({id:"s"+i,name:p[0],role:p[1],active:i<6})),status:"waiting",round:1,roundStaff:[],responses:[]};
const send=(res,c,o)=>{const t=typeof o==="string";res.writeHead(c,{"Content-Type":t?"text/plain":"application/json","Cache-Control":"no-store"});res.end(t?o:JSON.stringify(o))};
const body=req=>new Promise(r=>{let d="";req.on("data",c=>{d+=c;if(d.length>3e6)req.destroy()});req.on("end",()=>{try{r(JSON.parse(d||"{}"))}catch(e){r({})}})});
http.createServer(async(req,res)=>{
  const u=new URL(req.url,"http://x");
  if(u.pathname==="/api/public"){const t=u.searchParams.get("token");
    return send(res,200,{status:S.status,round:S.round,roundStaff:S.status==="open"?S.roundStaff:[],done:S.responses.some(r=>r.token===t&&r.round===S.round)})}
  if(u.pathname==="/api/photo"){const d=P[u.searchParams.get("id")],m=d&&d.match(/^data:(image\/\w+);base64,(.+)$/);if(!m)return send(res,404,"No photo");res.writeHead(200,{"Content-Type":m[1],"Cache-Control":"public, max-age=86400"});return res.end(Buffer.from(m[2],"base64"))}
  if(u.pathname==="/api/submit"&&req.method==="POST"){const b=await body(req);
    if(S.status!=="open")return send(res,400,"Rating is closed");
    if(typeof b.token!=="string"||!b.token||b.token.length>64)return send(res,400,"Bad token");
    if(S.responses.some(r=>r.token===b.token&&r.round===S.round))return send(res,200,{ok:true,dup:true});
    const name=String(b.name||"").trim().slice(0,60);if(!name)return send(res,400,"Name required");
    const ratings={};
    for(const s of S.roundStaff){const x=b.ratings&&b.ratings[s.id];
      if(x&&x.na===true){ratings[s.id]={na:true};continue}
      if(!x||!Array.isArray(x.t)||x.t.length!==10||!x.t.every(v=>Number.isInteger(v)&&v>=1&&v<=5))return send(res,400,"Incomplete ratings");
      ratings[s.id]={t:x.t,c:String(x.c||"").slice(0,140)}}
    S.responses.push({round:S.round,token:b.token,name,ratings});return send(res,200,{ok:true})}
  if(u.pathname==="/api/gm"){
    if(req.headers["x-gm-pin"]!==PIN)return send(res,401,"Wrong PIN");
    if(req.method==="POST"){const b=await body(req);
      if(Array.isArray(b.staff))S.staff=b.staff.slice(0,20);
      if(["waiting","open","results"].includes(b.status))S.status=b.status;
      if(Number.isInteger(b.round))S.round=b.round;
      if(Array.isArray(b.roundStaff))S.roundStaff=b.roundStaff.slice(0,20);
      if(b.setPhoto&&typeof b.setPhoto.data==="string"&&/^data:image\/(jpeg|png|webp);base64,/.test(b.setPhoto.data)&&b.setPhoto.data.length<400000)P[String(b.setPhoto.id)]=b.setPhoto.data;
      if(b.removePhoto)delete P[b.removePhoto];
      for(const k of Object.keys(P))if(!S.staff.some(s=>s.id===k))delete P[k];
      if(b.resetResponses)S.responses=[];
      if(Array.isArray(b.addResponses))S.responses.push(...b.addResponses)}
    return send(res,200,{...S,ph:Object.keys(P)})}
  fs.readFile(path.join(__dirname,"index.html"),(e,d)=>{if(e)return send(res,500,"index.html missing");res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache, no-store, must-revalidate"});res.end(d)})
}).listen(PORT,()=>console.log("Running on "+PORT));
