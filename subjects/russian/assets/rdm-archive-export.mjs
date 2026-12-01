// Source-only, explicit offline migration backup. No enumeration or writes.
export const KIND='BAUMAN_RUSSIAN_LOCAL_ARCHIVE_V1';
export const SOURCE_REVISION='16d8f7a963e27a12520d510f29b161374b5c5df3';
export const MAX_ARCHIVE_BYTES=16*1024*1024;
export const SOURCE_KEYS=Object.freeze([
  "bauman_russian_survival_master_v11_clean_skeleton",
  "bauman_russian_survival_master_v11_clean_skeleton_db",
  "bauman_russian_survival_master_v11_clean_skeleton_recovery_meta",
  "bauman_russian_survival_master_v11_clean_skeleton_db_recovery_meta",
  "bauman_russian_learning_state_v1",
  "bauman_russian_learning_flow_v1",
  "bauman_russian_vocab_srs_v1",
  "bauman_russian_assessment_mastery_v1",
  "bauman_russian_assessment_mastery_v1_recovery_meta",
  "bauman_russian_personalization_v1",
  "bauman_russian_speaking_coach_v1",
  "bauman_russian_academic_language_v1",
  "bauman_russian_handwriting_recognition_v1",
  "bauman_russian_engine_evidence_outbox_v1",
  "bauman_universal_core_v1_russian",
  "bauman_subject_core_v5_russian",
  "ru_clean_controller_v4",
  "ru_clean_controller_v3",
  "ru_clean_controller_v2",
  "ru_clean_controller_v1"
]);
const bytes=value=>new TextEncoder().encode(value).length;
export function collectRussianArchive(storage){
 if(typeof storage?.getItem!=='function')throw Error('STORAGE_UNAVAILABLE');
 const read=()=>SOURCE_KEYS.map(key=>{const raw=storage.getItem(key);if(raw!==null&&typeof raw!=='string')throw Error('INVALID_STORAGE');return {key,raw}});
 const rows=read(),again=read();
 if(rows.some((row,index)=>row.raw!==again[index].raw))throw Error('SOURCE_CHANGED');
 // Raw strings retain even damaged JSON; never parse, repair or activate legacy content.
 const records=rows.filter(row=>row.raw!==null);
 const packet={kind:KIND,sourceRevision:SOURCE_REVISION,scope:'RUSSIAN_LOCAL_STORAGE_ALLOWLIST',records};
 const serialized=JSON.stringify(packet);
 if(bytes(serialized)>MAX_ARCHIVE_BYTES)throw Error('ARCHIVE_TOO_LARGE');
 return {packet,serialized};
}
export function attachRussianArchiveExport(doc,storageProvider,confirmExport,download){
 const button=doc.getElementById('rdmArchiveExport'),status=doc.getElementById('rdmArchiveStatus');
 if(!button||!status)return;
 button.addEventListener('click',()=>{
  try{
   const {packet,serialized}=collectRussianArchive(storageProvider());
   if(!packet.records.length){status.textContent='Không có dữ liệu tiếng Nga đã lưu trong phạm vi sao lưu.';return}
   if(!confirmExport('Sao lưu '+packet.records.length+' vùng dữ liệu tiếng Nga trên trình duyệt này? Bản cũ không tách dữ liệu theo tài khoản. Tệp có thể chứa bài làm và ghi chú cá nhân; chỉ lưu ở nơi riêng tư. Không gửi lên máy chủ, không xóa dữ liệu.')){status.textContent='Đã hủy sao lưu.';return}
   download(serialized);
   status.textContent='Đã yêu cầu tải bản sao lưu cục bộ. Giữ tệp gốc; chưa chuyển dữ liệu vào Russian Display-Master.';
  }catch{status.textContent='Không tạo được bản sao lưu: dữ liệu đã thay đổi, bộ nhớ không khả dụng hoặc vượt giới hạn 16 MiB. Không sửa dữ liệu gốc.'}
 });
}
if(typeof document!=='undefined'&&typeof window!=='undefined'){
 attachRussianArchiveExport(document,()=>window.localStorage,message=>window.confirm(message),serialized=>{
  const url=URL.createObjectURL(new Blob([serialized],{type:'application/json'}));
  try{
   const link=document.createElement('a');link.href=url;link.download='bauman-russian-local-archive.json';document.body.append(link);
   try{link.click()}finally{link.remove()}
  }finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
 });
}
