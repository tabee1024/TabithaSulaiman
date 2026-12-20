import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContact, contactFingerprint, createContactHandler, duplicateWindowMs } from '../utils/contactSubmission.mjs';
const valid = () => ({name:' Visitor ',email:'VISITOR@example.com',title:'',company:'',reason:'Networking',message:' Hello! ',website:''});
function fixture({failIndex=false,failStorage=false,failEmail=false}={}) {
    let time=1_800_000_000_000, notifications=0;
    const rows=[], logs=[];
    const ContactMessage = {
        async updateMany(filter,update,options) {
            assert.deepEqual(update,{$unset:{dedupeKey:1}}); assert.equal(options.timestamps,false);
            for (const r of rows) if (r.dedupeKey===filter.dedupeKey && r.createdAt<=filter.createdAt.$lte) delete r.dedupeKey;
        },
        async create(fields) {
            if (failStorage) throw Error('storage failure');
            if (rows.some(r=>r.dedupeKey===fields.dedupeKey)) throw Object.assign(Error('unique violation'),{code:11000});
            const saved={...fields,createdAt:new Date(time)}; rows.push(saved); return saved;
        },
        async exists(filter) { return rows.find(r=>r.dedupeKey===filter.dedupeKey) || null; }
    };
    const handler=createContactHandler({ContactMessage,ensureIndex:async()=>{if(failIndex)throw Error('index unavailable');},notify:async()=>{notifications++;if(failEmail)throw Error('mail failure');},now:()=>time,logger:{error:(...v)=>logs.push(v)}});
    async function send(body=valid()) { const res={headers:{},set(k,v){this.headers[k]=v;return this;},status(code){this.code=code;return this;},json(body){this.body=body;return this;}}; await handler({body},res); return res; }
    return {rows,logs,send,notifications:()=>notifications,advance:n=>{time+=n;}};
}
test('normalizes six fields and strips unknown and honeypot fields',()=>assert.deepEqual(validateContact({...valid(),isRead:true,adminNote:'bad',dedupeKey:'bad'}),{name:'Visitor',email:'visitor@example.com',title:'',company:'',message:'Hello!',reason:'Networking'}));
test('old clients may omit optional fields and trap',()=>assert.deepEqual(validateContact({name:'A',email:'a@example.com',message:'B'}),{name:'A',email:'a@example.com',title:'',company:'',message:'B',reason:'Other'}));
test('rejects non-object bodies, wrong types, whitespace and email errors',()=>{for(const body of [null,[],{}, {...valid(),name:{}},{...valid(),email:'no'},{...valid(),message:' '},{...valid(),title:2},{...valid(),reason:[]},{...valid(),reason:'unknown'}])assert.throws(()=>validateContact(body));});
test('validates all lengths and rejects header control characters',()=>{for(const [key,max] of Object.entries({name:80,email:120,title:80,company:100,message:2000}))assert.throws(()=>validateContact({...valid(),[key]:'a'.repeat(max+1)}));assert.throws(()=>validateContact({...valid(),name:'a\r\nb'}));assert.equal(validateContact({...valid(),message:'a\nb'}).message,'a\nb');});
test('fingerprint is stable across trimming and email case, differs for changed message',()=>{assert.equal(contactFingerprint(validateContact(valid())),contactFingerprint(validateContact({...valid(),name:'Visitor',email:'visitor@example.com'})));assert.notEqual(contactFingerprint(validateContact(valid())),contactFingerprint(validateContact({...valid(),message:'different'})));});
test('honeypot and malformed input cannot save or notify',async()=>{const f=fixture();for(const body of [{...valid(),website:'https://example.com'},{...valid(),website:[]},{...valid(),email:'invalid'}])assert.equal((await f.send(body)).code,400);assert.equal(f.rows.length,0);assert.equal(f.notifications(),0);});
test('successful write returns 201, no-store and one notification',async()=>{const f=fixture(),r=await f.send();assert.equal(r.code,201);assert.equal(r.body.status,'success');assert.equal(r.headers['Cache-Control'],'no-store');assert.equal(f.rows.length,1);assert.equal(f.notifications(),1);});
test('simultaneous identical requests receive one write and one notification',async()=>{const f=fixture(),r=await Promise.all([f.send(),f.send(),f.send()]);assert.deepEqual(r.map(x=>x.code).sort(),[200,200,201]);assert.equal(r.filter(x=>x.body.duplicate).length,2);assert.equal(f.rows.length,1);assert.equal(f.notifications(),1);});
test('rolling 30 second window permits later resubmission without deleting history',async()=>{const f=fixture();await f.send();f.advance(duplicateWindowMs-1);assert.equal((await f.send()).code,200);f.advance(1);assert.equal((await f.send()).code,201);assert.equal(f.rows.length,2);assert.equal(f.rows[0].dedupeKey,undefined);assert.equal(f.notifications(),2);});
test('different messages are not deduplicated',async()=>{const f=fixture();await f.send();assert.equal((await f.send({...valid(),message:'another'})).code,201);assert.equal(f.rows.length,2);});
test('index or storage failure never reports success or sends mail',async()=>{for(const opts of [{failIndex:true},{failStorage:true}]){const f=fixture(opts);assert.equal((await f.send()).code,500);assert.equal(f.rows.length,0);assert.equal(f.notifications(),0);}});
test('email failure does not lose stored message or trigger duplicate notification',async()=>{const f=fixture({failEmail:true});assert.equal((await f.send()).code,201);assert.equal((await f.send()).code,200);assert.equal(f.rows.length,1);assert.equal(f.notifications(),1);assert.equal(f.logs.length,1);});
