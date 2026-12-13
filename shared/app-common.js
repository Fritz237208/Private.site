/* ============================================================
   PaperVault — shared configuration & utilities
   ============================================================
   Loaded with a plain <script> tag (no build step, no bundler),
   so everything here is attached to `window` and used as a global —
   the same way the code that used to be copy-pasted into each page
   worked. The only change is that a fix made here now applies to
   every page that loads this file, instead of needing the same edit
   repeated in four places.

   Include this BEFORE each page's own <script> block:
     <script src="shared/app-common.js"></script>          (pages at the site root)
     <script src="../shared/app-common.js"></script>       (pages inside Admin/)
   ============================================================ */

window.SUPABASE_URL      = 'https://holrvftsfzacydkoxagd.supabase.co';
window.SUPABASE_ANON_KEY = 'sb_publishable_XPEr2Xz5yeB3DI3FX_KORQ_XiqzvH_o';

/* ------------------------------------------------------------
   esc(v) — escape a value before it goes into an innerHTML
   template. Stops stored XSS from user-controlled fields such
   as full_name / momo_name / titles.
   ------------------------------------------------------------ */
window.esc = function esc(v){
  return String(v == null ? '' : v)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
};

/* ------------------------------------------------------------
   pvAuthStorage — auth storage that honours "Remember me":
   when the flag is '0' the login lives only in sessionStorage
   (gone when the tab/browser closes); otherwise it is kept in
   localStorage exactly as before. Existing logins keep working.
   ------------------------------------------------------------ */
window.pvAuthStorage = {
  _persist(){ try { return localStorage.getItem('pv_remember') !== '0'; } catch(e){ return true; } },
  getItem(k){ try { return sessionStorage.getItem(k) ?? localStorage.getItem(k); } catch(e){ return null; } },
  setItem(k,v){
    try {
      if (this._persist()) { localStorage.setItem(k,v); sessionStorage.removeItem(k); }
      else { sessionStorage.setItem(k,v); localStorage.removeItem(k); }
    } catch(e){}
  },
  removeItem(k){ try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch(e){} }
};

/* ------------------------------------------------------------
   CameroonMomo — single source of truth for MTN vs Orange Money
   prefix ranges. Previously this knowledge was duplicated as two
   separate regexes (one in dashboard.html's withdrawal validator,
   one in Admin/admin.html's provider display) — if the prefix
   ranges ever change, this is now the only place to update.
   ------------------------------------------------------------ */
window.CameroonMomo = {
  MTN_PREFIXES: ['650','651','652','653','654','670','671','672','673','674',
                 '675','676','677','678','679','680','681','682','683','684'],
  ORANGE_PREFIXES: ['690','691','692','693','694','695','696','697','698','699'],

  // True for a 9-digit Cameroonian MTN or Orange Money number.
  isValidNumber(phone){
    const all = this.MTN_PREFIXES.concat(this.ORANGE_PREFIXES);
    return new RegExp('^(' + all.join('|') + ')\\d{6}$').test(phone);
  },

  // 'MTN MoMo', 'Orange Money', or 'Unknown' — pass the digits-only phone number.
  detectProvider(phone){
    const digits = String(phone || '').replace(/\D/g, '');
    if (this.ORANGE_PREFIXES.some(p => digits.startsWith(p))) return 'Orange Money';
    if (this.MTN_PREFIXES.some(p => digits.startsWith(p))) return 'MTN MoMo';
    return 'Unknown';
  }
};
