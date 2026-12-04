import {REASONS} from './engine.js';

export function showcaseReports(db,E,clock=Date.now){
  const {guard,fail,requireStaff}=E.A;

  const submit=db.transaction((uid,b)=>{
    guard(uid);

    const work=E.get(b.id);

    if(!E.visible(uid,work)){
      fail('Karya tidak tersedia.',404);
    }

    if(!REASONS.includes(b.reason)){
      fail('Alasan tidak valid.');
    }

    const detail=typeof b.detail==='string'
      ?b.detail.trim().slice(0,300):'';

    const n=db.prepare(`
      SELECT COUNT(*) n FROM showcase_reports
      WHERE reporter_id=? AND created_at>?
    `).get(uid,clock()-86400000).n;

    if(n>=10)fail('Batas laporan harian.',429);

    db.prepare(`
      INSERT OR IGNORE INTO showcase_reports(
        work_id,reporter_id,reason,detail,created_at
      ) VALUES (?,?,?,?,?)
    `).run(work.id,uid,b.reason,detail,clock());

    return {ok:true};
  });

  function list(uid){
    requireStaff(uid);

    return db.prepare(`
      SELECT r.id,r.work_id AS workId,
        r.reason,r.detail,r.created_at AS createdAt,
        w.title,w.status AS workStatus
      FROM showcase_reports r
      JOIN showcase_works w ON w.id=r.work_id
      WHERE r.status='open'
      ORDER BY r.created_at ASC LIMIT 50
    `).all();
  }

  const resolve=db.transaction((uid,b)=>{
    requireStaff(uid);

    if(!['dismiss','takedown'].includes(b.action)){
      fail('Keputusan tidak valid.');
    }

    const r=db.prepare(`
      SELECT * FROM showcase_reports
      WHERE id=? AND status='open'
    `).get(b.id);

    if(!r)fail('Laporan tidak tersedia.',404);

    const work=E.get(r.work_id);

    if(b.action==='takedown'&&work){
      if(work.status==='approved'){
        E.review(uid,{
          id:work.id,
          action:'reject',
          note:'Ditangguhkan setelah laporan moderasi.'
        });
      }
    }

    db.prepare(`
      UPDATE showcase_reports
      SET status=?,reviewed_by=? WHERE id=?
    `).run(b.action,uid,r.id);

    return {ok:true};
  });

  return {
    list,
    submit:(...a)=>submit.immediate(...a),
    resolve:(...a)=>resolve.immediate(...a)
  };
}
