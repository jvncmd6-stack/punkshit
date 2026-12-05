import {
  profileItem
} from '../api/personalization/profileCollection.js';

export function createProfileCosmetics(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS profile_cosmetic_equipment(
      user_id TEXT PRIMARY KEY,
      left_id TEXT NOT NULL DEFAULT '',
      right_id TEXT NOT NULL DEFAULT '',
      emote_id TEXT NOT NULL DEFAULT '',
      motion TEXT NOT NULL DEFAULT 'walk',
      updated_at INTEGER NOT NULL
    );
  `);

  const slots={
    left:'profileDecor',
    right:'profileDecor',
    emote:'profileEmote'
  };

  function owns(uid,id){
    return Boolean(db.prepare(`
      SELECT 1 FROM personalization_owned
      WHERE user_id=? AND item_id=?
    `).get(uid,id));
  }

  function get(uid){
    const row=db.prepare(`
      SELECT *
      FROM profile_cosmetic_equipment
      WHERE user_id=?
    `).get(uid);

    const result={
      left:'',
      right:'',
      emote:'',
      motion:row?.motion==='idle'?'idle':'walk'
    };

    for(const [slot,kind] of Object.entries(slots)){
      const id=row?.[slot+'_id'];
      const item=profileItem(id);

      if(item?.kind===kind&&owns(uid,id)){
        result[slot]=id;
      }
    }

    return result;
  }

  const save=db.transaction((uid,input)=>{
    const member=db.prepare(`
      SELECT id FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(uid);

    if(!member)throw new Error('Akun dibatasi.');

    if(!['walk','idle'].includes(input.motion)){
      throw new Error('Animasi tidak valid.');
    }

    for(const [slot,kind] of Object.entries(slots)){
      const id=input[slot];

      if(typeof id!=='string'){
        throw new Error('Pilihan tidak valid.');
      }

      if(!id)continue;

      const item=profileItem(id);

      if(item?.kind!==kind||!owns(uid,id)){
        throw new Error('Item belum dimiliki.');
      }
    }

    if(input.left&&input.left===input.right){
      throw new Error('Pilih dua dekorasi berbeda.');
    }

    db.prepare(`
      INSERT INTO profile_cosmetic_equipment(
        user_id,left_id,right_id,emote_id,
        motion,updated_at
      ) VALUES(?,?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET
        left_id=excluded.left_id,
        right_id=excluded.right_id,
        emote_id=excluded.emote_id,
        motion=excluded.motion,
        updated_at=excluded.updated_at
    `).run(
      uid,input.left,input.right,input.emote,
      input.motion,Date.now()
    );

    return get(uid);
  });

  return {
    get,
    save:(uid,input)=>save.immediate(uid,input)
  };
}
