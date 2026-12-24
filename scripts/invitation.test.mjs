// Run with Node 24: node --test scripts/invitation.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { eligible, invitation, invitationConfig, assign, taggedLink } from "../app/tiktok-wrapped/lib/invitation.ts";
import { harm, handleInvite, review } from "../sites/tiktok/invite.mjs";

test("only supported iPhones", () => {
  assert.ok(eligible("Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit"));
  assert.ok(eligible("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)"));
  for (const ua of ["Android", "Macintosh", "iPad; CPU OS 18_3", "iPhone; CPU iPhone OS 17_5"]) assert.ok(!eligible(ua));
});

test("variants, placements and demos stay separate on the same Adjust parent", () => {
  const group = arm => invitation({phase:"ac",arm,slot:6000000,counted:[]},false);
  for (const side of ["a","c"]) {
    const item = group(side);
    assert.equal(item.variant,side);
    for (const place of ["story","share"]) {
      const link = new URL(item.link(place));
      assert.equal(link.origin,"https://links.gobadger.app");
      const q=link.searchParams;
      assert.deepEqual(["adj_t","adj_label","adj_campaign","adj_adgroup","adj_creative","adj_fallback","adj_redirect_macos"].map(k=>q.get(k)),
        ["27x29nzw","tiktok_wrapped","tw27_ac","copy_"+side,place,"https://gobadger.app","https://gobadger.app"]);
    }
  }
  const demo = invitation(null,true,"c");
  assert.equal(demo.variant,"c");
  assert.equal(invitation(null,true,"b").variant,"b");
  assert.match(demo.link("share"),/adj_adgroup=demo/);
  assert.match(taggedLink("landing","entry"), /tw27_other.*entry.*landing/);
  assert.equal(invitation(null,false,"c").variant,"a");
});

test("one exposure, one unique tap and one share action on replay, no exported data", async t => {
  const bodies=[];
  const tab=new Map();
  Object.defineProperty(globalThis, "sessionStorage",{configurable:true,value:{getItem:k=>tab.get(k),setItem:(k,v)=>tab.set(k,v)}});
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    assert.equal(url,"/_tw/count");
    assert.equal(options.credentials,"omit");
    assert.equal(options.referrerPolicy,"no-referrer");
    bodies.push(options.body);
    return new Response(null,{status:204});
  });
  const config = {slot:6000000,phase:"ac"};
  const group=assign(config);
  for (const isDemo of [true,false,false]) {
    const it=invitation(assign(config),isDemo);
    it.count("seen");it.tap("story");it.tap("share");it.count("card");it.action("save");it.action("shared");
    if (isDemo) assert.equal(bodies.length,0);
  }
  assert.deepEqual(bodies,["seen","story_tap","any_tap","card_tap","card","save","action","shared"].map(ev=>"ac."+group.arm+".6000000."+ev));
  assert.deepEqual(assign(config),{...group,counted:["seen","story_tap","any_tap","card_tap","card","save","action","shared"]});
  delete globalThis.sessionStorage;
});

function database() {
  const sql=new DatabaseSync(":memory:");
  sql.exec(readFileSync(new URL("../sites/tiktok/invite.sql",import.meta.url),"utf8"));
  return {
    sql,
    prepare(query) {
      const stmt=sql.prepare(query);
      let args=[];
      return {
        bind(...v){args=v;return this},
        first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),
        run:()=>({meta:stmt.run(...args)})
      };
    },
    batch: queries=>queries.map(q=>q.run())
  };
}
test("switch, event allowlist, tally and emergency stop",async ()=>{
  const db=database();
  const url="https://tiktok-wrapped.com/_tw/";
  const config=async()=> (await handleInvite(new Request(url+"invite"),db)).json();
  const {phase,slot}=await config();
  assert.equal(phase,"off");
  const send=(name,origin="https://tiktok-wrapped.com")=>{
    const body="ac.c."+slot+"."+name;
    return handleInvite(new Request(url+"count",{method:"POST",body,headers:{
      Origin:origin,"X-Wrapped":"invite-27","Content-Length":String(body.length)
    }}),db);
  };
  assert.equal((await send("seen")).status,409);
  db.sql.exec("UPDATE experiments SET status='live',ends=unixepoch()+3600");
  assert.equal((await config()).phase,"ac");
  assert.equal((await send("seen","https://example.com")).status,403);
  assert.equal((await send("other")).status,400);
  for(const name of ["seen","card","story_tap","any_tap","action","save"])assert.equal((await send(name)).status,204);
  const score=db.sql.prepare("SELECT * FROM score").get();
  assert.equal(score.viewers,1);
  assert.equal(score.taps,1);
  assert.equal(score.saves,1);
  db.sql.exec("INSERT INTO counts (phase,slot,arm,seen,card) VALUES ('ac',1,'a',500,450),('ac',1,'c',500,300)");
  await review(db);
  assert.equal((await config()).phase,"off");
  assert.equal(db.sql.prepare("SELECT reason FROM experiments").get().reason,"regression card");
  assert.equal((await send("seen")).status,409);
});
test("no early winner, detect severe harm, imbalance and expiration",async ()=>{
  const a={arm:"a",seen:1000,card:900,any_tap:100,action:100,preview:200,failed:0};
  const c={...a,arm:"c"};
  assert.equal(harm([a,c]),"");
  assert.equal(harm([a,{...c,card:895,any_tap:130}]),"");
  assert.equal(harm([a]),"imbalanced assignment");
  assert.equal(harm([a,{...c,failed:120}]),"regression failed");
  assert.equal(harm([a,{...c,action:35}]),"regression action");
  assert.equal(harm([a,{...c,any_tap:40}]),"regression any_tap");
  assert.equal(harm([a,{...c,preview:95}]),"regression preview");
  const db=database();
  db.sql.exec("UPDATE experiments SET status='live',ends=1");
  await review(db);
  assert.equal(db.sql.prepare("SELECT status FROM experiments").get().status,"closed");
});

test("a cached A/B tab cannot switch into A/C and old config cannot enroll new clients",async t=>{
  const old = {phase:"live",arm:"b",slot:6000000,counted:["seen"]};
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis,"navigator");
  Object.defineProperty(globalThis,"navigator",{configurable:true,value:{userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)"}});
  t.after(()=>Object.defineProperty(globalThis,"navigator",originalNavigator));
  let stored = JSON.stringify(old);
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{getItem:key=>key==="tw-invite-27"?stored:null}});
  t.after(()=>{delete globalThis.sessionStorage;});
  let phase = "ac";
  t.mock.method(globalThis,"fetch",async ()=>Response.json({phase,slot:6000001}));
  assert.equal(await invitationConfig(),null);
  stored = null;
  phase = "live";
  assert.equal(await invitationConfig(),null);
  phase = "ac";
  assert.deepEqual(await invitationConfig(),{phase:"ac",slot:6000001});
});

test("the old A, B and late arrivals never count as new A/C exposures or affect its guard",async ()=>{
  const db=database();
  const slot=Math.floor(Date.now()/300000);
  db.sql.exec(`UPDATE control SET phase='closed', started=unixepoch()-3600,ends=unixepoch();
    UPDATE experiments SET status='live',started=unixepoch()-300,ends=unixepoch()+3600;
    INSERT INTO counts (phase,slot,arm,seen,card) VALUES
      ('live',${slot-4},'a',1000,900),('live',${slot-4},'b',1000,90);`);
  const send=(phase,arm,event)=>{
    const body=[phase,arm,slot,event].join(".");
    return handleInvite(new Request("https://tiktok-wrapped.com/_tw/count",{method:"POST",body,headers:{
      "X-Wrapped":"invite-27","Content-Length":String(body.length)
    }}),db);
  };
  for (const arm of ["a","c"]) assert.equal((await send("ac",arm,"seen")).status,204);
  assert.equal((await send("ac","b","seen")).status,400);
  assert.equal((await send("live","c","seen")).status,400);
  assert.equal((await send("live","b","story_tap")).status,204);
  assert.equal((await send("live","a","card")).status,204);
  await review(db);
  assert.equal(db.sql.prepare("SELECT status FROM experiments").get().status,"live");
  const scores=()=>db.sql.prepare("SELECT phase,arm,viewers,cards,story_taps FROM score ORDER BY phase,arm").all().map(Object.values);
  assert.deepEqual(scores(),[["ac","a",1,0,0],["ac","c",1,0,0],["live","a",1000,901,0],["live","b",1000,90,1]]);
  db.sql.exec("UPDATE control SET ends=unixepoch()-1000");
  assert.equal((await send("live","b","story_tap")).status,409);
  db.sql.exec(readFileSync(new URL("../sites/tiktok/invite.sql",import.meta.url),"utf8"));
  assert.equal(db.sql.prepare("SELECT status FROM experiments").get().status,"live");
  assert.equal(scores().length,4);
});
