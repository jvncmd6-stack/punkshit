
import { InlineKeyboard } from 'grammy';
import { db } from '../database/db.js';
import { ENV } from '../config/env.js';
import { isStrictOwner } from './adminEconomyCmds.js';

const modes = {
  off:0,
  low:2,
  normal:3,
  active:5
};

function authorized(ctx) {
  return Boolean(
    ctx.from &&
    !ctx.from.is_bot &&
    ctx.chat?.type === 'private' &&
    isStrictOwner(ctx.from.id)
  );
}

function get(key,fallback) {
  return db.prepare(
    'SELECT value FROM bot_settings WHERE key=?'
  ).get(key)?.value ?? fallback;
}

function set(key,value) {
  db.prepare(`
    INSERT INTO bot_settings(key,value)
    VALUES (?,?)
    ON CONFLICT(key)
    DO UPDATE SET value=excluded.value
  `).run(key,String(value));
}

function status() {
  const enabled = get('raka_npc_enabled','1') !== '0';
  const raw = get('raka_routine_mode','low');

  const mode = Object.hasOwn(modes,raw)
    ? raw : 'low';

  return {
    enabled,
    mode,
    daily:enabled ? modes[mode] : 0,
    groupConfigured:Boolean(ENV.GROUP_ID)
  };
}

function render() {
  const s = status();

  return [
    'MAS RAKA — CONTROL CENTER',
    '',
    'NPC: '+(s.enabled?'ONLINE':'OFFLINE'),
    'Rutinitas: '+s.mode.toUpperCase(),
    'Pesan terjadwal: '+s.daily+' slot/hari',
    'Grup resmi: '+(
      s.groupConfigured?'Terhubung':'Belum dikonfigurasi'
    ),
    '',
    'Pengaturan berlaku langsung.',
    'Command utama OS tetap berjalan.'
  ].join('\n');
}

function keyboard() {
  const s = status();

  const kb = new InlineKeyboard()
    .text(
      s.enabled?'Nonaktifkan NPC':'Aktifkan NPC',
      s.enabled?'raka_ctl_off':'raka_ctl_on'
    ).row();

  for (const mode of ['off','low','normal','active']) {
    kb.text(
      (s.mode===mode?'✓ ':'')+mode.toUpperCase(),
      'raka_ctl_mode_'+mode
    );

    if (mode==='low') kb.row();
  }

  return kb.row()
    .text('Emergency Mute','raka_ctl_mute')
    .row()
    .text('Refresh','raka_ctl_refresh');
}

const changeSetting = db.transaction(
  (actor,changes,action)=>{
    for (const [key,value] of changes) {
      set(key,value);
    }

    db.prepare(`
      INSERT INTO audit_logs
        (actor_id,action,detail,created_at)
      VALUES (?,?,?,?)
    `).run(
      String(actor),
      'RAKA_CONTROL',
      action,
      Date.now()
    );
  }
);

async function updatePanel(ctx) {
  try {
    await ctx.editMessageText(render(),{
      reply_markup:keyboard()
    });
  } catch (err) {
    if (!String(err.description || err.message)
      .includes('message is not modified')) {
      throw err;
    }
  }
}

export function registerRakaControl(bot) {
  bot.command('rakacontrol',async ctx=>{
    if (!authorized(ctx)) return;

    await ctx.reply(render(),{
      reply_markup:keyboard()
    });
  });

  bot.callbackQuery(/^raka_ctl_/,async ctx=>{
    if (!authorized(ctx)) {
      return ctx.answerCallbackQuery({
        text:'Khusus owner melalui chat pribadi.',
        show_alert:true
      });
    }

    const action = ctx.callbackQuery.data;

    let changes = [];

    if (action==='raka_ctl_off') {
      changes = [['raka_npc_enabled','0']];

    } else if (action==='raka_ctl_on') {
      changes = [['raka_npc_enabled','1']];

    } else if (action==='raka_ctl_mute') {
      changes = [
        ['raka_npc_enabled','0'],
        ['raka_routine_mode','off']
      ];

    } else if (action.startsWith('raka_ctl_mode_')) {
      const mode = action.slice('raka_ctl_mode_'.length);

      if (!Object.hasOwn(modes,mode)) {
        return ctx.answerCallbackQuery({
          text:'Mode tidak valid.'
        });
      }

      changes = [['raka_routine_mode',mode]];

    } else if (action!=='raka_ctl_refresh') {
      return ctx.answerCallbackQuery({
        text:'Tindakan tidak dikenal.'
      });
    }

    try {
      if (changes.length) {
        changeSetting(
          ctx.from.id,changes,action
        );
      }
    } catch (err) {
      console.error('[Raka Control]',err.name);

      return ctx.answerCallbackQuery({
        text:'Pengaturan gagal disimpan.',
        show_alert:true
      });
    }

    await ctx.answerCallbackQuery({
      text:changes.length
        ? 'Pengaturan tersimpan.'
        : 'Status diperbarui.'
    });

    await updatePanel(ctx);
  });
}
