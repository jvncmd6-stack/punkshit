import {normalizeRaka} from './personality.js';

export function communityIntent(text){
  const t=normalizeRaka(text);

  if(/\b(misi|mission|quest|tugas harian)\b/.test(t)){
    return 'missions';
  }

  if(/\b(surat|mail|letter)\b/.test(t)&&
     /\b(baru|masuk|belum|berapa|ada|cek)\b/.test(t)){
    return 'mailbox';
  }

  if(/\b(hadiah|gift|kado)\b/.test(t)&&
     /\b(baru|masuk|belum|berapa|ada|cek)\b/.test(t)){
    return 'gifts';
  }

  if(/\b(online|onlen|yang aktif|berapa orang)\b/.test(t)){
    return 'presence';
  }

  if(/\b(event|agenda|acara|jadwal)\b/.test(t)){
    return 'events';
  }

  if(/\b(undangan|invite)\b/.test(t)){
    return 'invitations';
  }

  if(/\b(rekomendasi aktivitas|enaknya ngapain|mau ngapain|ada kegiatan apa)\b/.test(t)){
    return 'recommendation';
  }

  return null;
}

const PRIVATE=new Set([
  'missions','mailbox','gifts','invitations'
]);

const ACTIONS={
  missions:{id:'missions',label:'Lihat misi'},
  mailbox:{id:'post-office',label:'Buka Post Office'},
  gifts:{id:'gift-studio',label:'Buka Gift Studio'},
  events:{id:'markas',label:'Buka agenda markas'},
  presence:{id:'warga',label:'Lihat member'},
  invitations:{id:'social',label:'Lihat undangan'},
  recommendation:{id:'markas',label:'Jelajahi markas'}
};

export function createCommunityIntelligence({
  db,
  missionList,
  onlineIds,
  clock=Date.now
}){
  function count(sql,...args){
    return Number(db.prepare(sql).get(...args)?.n||0);
  }

  function events(){
    const now=clock();

    return db.prepare(`
      SELECT id,title,starts_at,ends_at
      FROM community_events
      WHERE status='published'
        AND ends_at>?
      ORDER BY
        CASE WHEN starts_at<=? THEN 0 ELSE 1 END,
        starts_at ASC
      LIMIT 3
    `).all(now,now);
  }

  function online(){
    const ids=new Set(onlineIds().map(String));

    return db.prepare(`
      SELECT id FROM users
      WHERE COALESCE(is_frozen,0)=0
    `).all().filter(u=>ids.has(String(u.id))).length;
  }

  function time(timestamp){
    return new Intl.DateTimeFormat('id-ID',{
      timeZone:'Asia/Jakarta',
      weekday:'short',
      day:'numeric',
      month:'short',
      hour:'2-digit',
      minute:'2-digit',
      hourCycle:'h23'
    }).format(new Date(timestamp))+' WIB';
  }

  function result(intent,text,action=true){
    return {
      intent,
      text,
      action:action?ACTIONS[intent]||null:null,
      createdAt:clock(),
      source:'community-data'
    };
  }

  function answer(uid,text,scope){
    const intent=communityIntent(text);

    if(!intent)return null;

    uid=String(uid);

    const user=db.prepare(`
      SELECT id FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(uid);

    if(!user){
      return result(
        intent,
        'PunkID lu belum tersedia atau sedang dibatasi.',
        false
      );
    }

    const privateChat=[
      'web-private','telegram-private'
    ].includes(scope);

    if(PRIVATE.has(intent)&&!privateChat){
      return result(
        intent,
        'Kalau soal akun pribadi, ngobrol sama gua lewat chat pribadi aja.',
        false
      );
    }

    if(intent==='events'){
      const list=events();

      if(!list.length){
        return result(
          intent,
          'Belum ada event aktif atau terjadwal di agenda komunitas. Kalau mau, ajak anak markas bikin kegiatan bareng.'
        );
      }

      const lines=list.map(e=>{
        const title=String(e.title).replace(/\s+/g,' ').slice(0,80);

        return e.starts_at<=clock()
          ?title+' — lagi berlangsung.'
          :title+' — '+time(e.starts_at);
      });

      return result(
        intent,
        'Ini agenda komunitas yang tersedia:\n\n'+
        lines.join('\n')
      );
    }

    if(intent==='presence'){
      const n=online();

      return result(
        intent,
        n
          ?'Ada '+n+' member dengan sesi Mini App aktif sekarang. Coba mampir ke Warga.'
          :'Belum ada sesi Mini App aktif yang terdeteksi. Anak markas mungkin lagi ngobrol di Telegram.'
      );
    }

    if(intent==='missions'){
      const list=missionList(uid);

      const ready=list.filter(m=>
        m.done&&!m.claimed
      );

      if(ready.length){
        const reward=ready.reduce(
          (sum,m)=>sum+Number(m.rewardPsc||0),0
        );

        return result(
          intent,
          'Lu punya '+ready.length+
          ' misi siap diklaim, total '+reward+
          ' PSC.\n\n'+
          ready.map(m=>m.title).join('\n')
        );
      }

      const unfinished=list.filter(m=>!m.done);

      if(!unfinished.length){
        return result(
          intent,
          'Semua misi yang tersedia sudah selesai. Santai dulu, cuy.'
        );
      }

      const lines=unfinished.slice(0,4).map(m=>{
        const progress=m.target
          ?' ('+m.progress+'/'+m.target+')':'';

        return m.title+progress;
      });

      return result(
        intent,
        'Masih ada beberapa misi nih:\n\n'+lines.join('\n')
      );
    }

    if(intent==='mailbox'){
      const n=count(`
        SELECT COUNT(*) n FROM post_letters
        WHERE recipient_id=? AND opened_at IS NULL
      `,uid);

      return result(
        intent,
        n
          ?'Ada '+n+' surat yang belum lu buka. Mampir ke Post Office.'
          :'Kotak surat lu belum punya surat baru yang belum dibuka.'
      );
    }

    if(intent==='gifts'){
      const n=count(`
        SELECT COUNT(*) n FROM studio_gift_deliveries
        WHERE recipient_id=? AND opened_at IS NULL
      `,uid);

      return result(
        intent,
        n
          ?'Ada '+n+' hadiah yang masih terbungkus. Penasaran isinya?'
          :'Belum ada hadiah baru yang menunggu dibuka.'
      );
    }

    if(intent==='invitations'){
      const n=count(`
        SELECT COUNT(*) n FROM avatar_social_sessions s
        JOIN users u ON u.id=s.sender_id
        WHERE s.recipient_id=?
          AND s.status='pending'
          AND s.expires_at>?
          AND COALESCE(u.is_frozen,0)=0
          AND NOT EXISTS(
            SELECT 1 FROM avatar_social_blocks b
            WHERE
              (b.user_id=s.sender_id AND b.blocked_id=s.recipient_id)
              OR
              (b.user_id=s.recipient_id AND b.blocked_id=s.sender_id)
          )
      `,uid,clock());

      return result(
        intent,
        n
          ?'Ada '+n+' undangan Social Studio yang belum lu jawab.'
          :'Belum ada undangan sosial yang menunggu jawaban.'
      );
    }

    if(intent==='recommendation'){
      const list=events();

      if(list.length){
        return result(
          intent,
          'Coba cek agenda komunitas. Ada '+String(list[0].title).slice(0,80)+' yang bisa lu lihat detailnya.'
        );
      }

      if(online()>1){
        return result(
          intent,
          'Ada beberapa member dengan Mini App aktif. Coba ajak mereka ngobrol atau bikin Photobooth bareng.'
        );
      }

      return result(
        intent,
        'Belum ada event aktif. Saran gua, mampir Arena, rapihin kamar, atau tulis surat buat temen.'
      );
    }

    return null;
  }

  return {answer,events,online};
}
