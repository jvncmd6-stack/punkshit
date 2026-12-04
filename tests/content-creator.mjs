import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const storage=new Map();

const context=vm.createContext({
  window:{},
  localStorage:{
    setItem:(k,v)=>storage.set(k,v),
    getItem:k=>storage.get(k)||null,
    removeItem:k=>storage.delete(k)
  }
});

for(const f of [
  'catalog','images','drafts'
]){
  vm.runInContext(
    fs.readFileSync(
      'js/creative/templates/'+f+'.js','utf8'
    ),
    context
  );
}

const W=context.window;
const T=W.PunkTemplateCatalog;
const D=W.PunkContentDrafts;

assert.equal(T.templates.length,8);

assert.equal(
  new Set(T.templates.map(t=>t.id)).size,
  8
);

console.log('PASS: Eight unique templates');

const draft=D.normalize({
  template:'about',
  paper:'invalid',
  format:'invalid',
  name:'A'.repeat(200),
  images:['private photo']
});

assert.equal(draft.format,'portrait');
assert.equal(draft.paper,T.get('about').paper);
assert.equal(draft.labels.length,12);
assert.equal(draft.name.length,50);
assert.equal(draft.images,undefined);

console.log('PASS: Draft validation and photo exclusion');

D.save('1',{
  template:'friendship',
  name:'Alpha',
  partner:'Private partner'
});

assert.equal(D.load('1').partner,'');
assert.equal(D.load('2'),null);

D.remove('1');

assert.equal(D.load('1'),null);

console.log('PASS: Account-specific drafts and deletion');

let calls=[];

const ctx=new Proxy({},{
  get(target,key){
    if(key==='createLinearGradient'||
       key==='createRadialGradient'){
      return ()=>({addColorStop(){}});
    }

    return (...args)=>{
      for(const v of args){
        if(typeof v==='number'){
          assert.ok(Number.isFinite(v));
        }
      }

      calls.push([key,...args]);
    };
  },
  set(target,key,value){
    target[key]=value;
    return true;
  }
});

W.PunkCreativeExport={
  fitText(){},
  contain(){}
};

// Load renderers after installing export helpers.
for(const f of [
  'composition-helpers',
  'layouts-editorial',
  'layouts-memory',
  'composition'
]){
  vm.runInContext(
    fs.readFileSync(
      'js/creative/templates/'+f+'.js','utf8'
    ),
    context
  );
}

const signatures=new Set();

for(const template of T.templates){
  for(const format of Object.keys(T.formats)){
    const canvas={
      width:0,height:0,
      getContext:()=>ctx
    };

    calls=[];

    W.PunkTemplateComposition.render(canvas,{
      ...D.normalize({
        template:template.id,
        format,
        name:'Alpha',
        partner:'Beta'
      }),
      detail:'30 DAYS',
      images:[],
      positions:[],
      placeholders:true
    });

    assert.equal(
      canvas.width,T.formats[format][0]
    );

    assert.equal(
      canvas.height,T.formats[format][1]
    );

    assert.ok(calls.length>0);

    if(format==='portrait'){
      signatures.add(JSON.stringify(calls));
    }
  }

  console.log('PASS: Layout execution',template.id);
}

// Together and Friendship intentionally share layout.
assert.ok(signatures.size>=7);

console.log('PASS: 24 template-format executions');
console.log('ALL CONTENT CREATOR TESTS PASSED');
