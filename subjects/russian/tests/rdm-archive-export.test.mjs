import test from 'node:test';
import assert from 'node:assert/strict';
import {collectRussianArchive,attachRussianArchiveExport,SOURCE_KEYS,MAX_ARCHIVE_BYTES} from '../assets/rdm-archive-export.mjs';
test('archive preserves exact selected source bytes including damaged JSON and excludes unrelated keys',()=>{
 const rows=new Map([[SOURCE_KEYS[0],'{"note":"молоко́"}'],[SOURCE_KEYS[1],'{broken'],['unrelated','private'],['bauman_identity_overlay_v1','shared']]);
 const reads=[],before=JSON.stringify([...rows]);const storage={getItem:k=>{reads.push(k);return rows.get(k)??null}};
 const result=collectRussianArchive(storage);
 assert.deepEqual(result.packet.records,[{key:SOURCE_KEYS[0],raw:rows.get(SOURCE_KEYS[0])},{key:SOURCE_KEYS[1],raw:'{broken'}]);
 assert.equal(JSON.stringify([...rows]),before);assert.equal(reads.length,SOURCE_KEYS.length*2);
 assert.ok(reads.every(k=>SOURCE_KEYS.includes(k)));assert.doesNotMatch(result.serialized,/unrelated|private|bauman_identity_overlay_v1/);
});
test('archive rejects changing storage and oversized payload, without truncation',()=>{
 let n=0;assert.throws(()=>collectRussianArchive({getItem:k=>k===SOURCE_KEYS[0]?String(++n):null}),/SOURCE_CHANGED/);
 assert.throws(()=>collectRussianArchive({getItem:k=>k===SOURCE_KEYS[0]?'x'.repeat(MAX_ARCHIVE_BYTES):null}),/ARCHIVE_TOO_LARGE/);
 assert.throws(()=>collectRussianArchive(null),/STORAGE_UNAVAILABLE/);
});
test('export click is explicit, cancellation and empty storage do not download',()=>{
 let action,status={textContent:''},downloads=0,consents=0,allow=false,raw=null;
 const button={addEventListener:(name,fn)=>{assert.equal(name,'click');action=fn}};
 const doc={getElementById:id=>id==='rdmArchiveExport'?button:status};
 attachRussianArchiveExport(doc,()=>({getItem:k=>k===SOURCE_KEYS[0]?raw:null}),()=>{consents++;return allow},s=>{downloads++;assert.ok(s.includes('stored'))});
 assert.equal(consents,0);action();assert.equal(consents,0);assert.equal(downloads,0);
 raw='stored';action();assert.equal(consents,1);assert.equal(downloads,0);
 allow=true;action();assert.equal(consents,2);assert.equal(downloads,1);
});
