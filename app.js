/* TextTidy by SWC main script */
(() => {
  const $ = (sel, el=document) => el.querySelector(sel);
  const $$ = (sel, el=document) => Array.from(el.querySelectorAll(sel));

  const input = $("#input");
  const output = $("#output");
  const runBtn = $("#runBtn");
  const copyOutBtn = $("#copyOutBtn");
  const pasteBtn = $("#pasteBtn");
  const clearBtn = $("#clearBtn");
  const liveMode = $("#liveMode");

  const charCount = $("#charCount");
  const wordCount = $("#wordCount");
  const lineCount = $("#lineCount");

  const extractEmailsBtn = $("#extractEmailsBtn");
  const extractUrlsBtn = $("#extractUrlsBtn");
  const swapBtn = $("#swapBtn");

  const buildUtmBtn = $("#buildUtmBtn");
  const copyUtmBtn = $("#copyUtmBtn");

  // UTM inputs
  const utmBase = $("#utmBase");
  const utmSource = $("#utmSource");
  const utmMedium = $("#utmMedium");
  const utmCampaign = $("#utmCampaign");
  const utmTerm = $("#utmTerm");
  const utmContent = $("#utmContent");
  const utmResult = $("#utmResult");
  const useFragment = $("#useFragment");

  // Pure helpers
  const normaliseSpaces = s => s.replace(/[\t\u00A0]+/g, " ").replace(/\s{2,}/g, " ");
  const trim = s => s.trim();
  const straightQuotes = s => s
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\u2013|\u2014/g, '-') // en and em dashes to hyphen
    ;
  const removeBlankLines = s => s.replace(/^(?:\s*\n)+|(?:\n\s*)+$/g, '').replace(/\n{2,}/g, '\n');
  const dedupeLines = s => {
    const seen = new Set();
    return s.split(/\r?\n/).filter(line => {
      const key = line.trim();
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).join('\n');
  };
  const sortLines = s => s.split(/\r?\n/).sort((a,b) => a.localeCompare(b)).join('\n');

  const lower = s => s.toLowerCase();
  const upper = s => s.toUpperCase();

  // Smarter title case while keeping small words lower unless at start or after punctuation
  const toTitleCase = s => {
    const small = new Set(['a','an','and','as','at','but','by','en','for','if','in','of','on','or','the','to','v','vs','via','with','nor','per']);
    return s.replace(/\w[\w']*/g, (word, idx, full) => {
      const prev = full[idx - 2]; // rough check for punctuation and space
      const lowerW = word.toLowerCase();
      if (idx === 0 || /[.!?]\s$/.test(full.slice(0, idx)) || !small.has(lowerW)) {
        return lowerW.charAt(0).toUpperCase() + lowerW.slice(1);
      }
      return lowerW;
    });
  };

  const toSentenceCase = s => {
    const lowerAll = s.toLowerCase();
    return lowerAll.replace(/(^\s*\w|[.!?]\s*\w)/g, c => c.toUpperCase());
  };

  const removeEmojis = s => s.replace(/[\p{Emoji_Presentation}\p{Emoji}\u200d]+/gu, '');

  const uniqueWords = s => {
    const words = s.toLowerCase().match(/[a-z0-9']+/g);
    if (!words) return s;
    return Array.from(new Set(words)).join(' ');
  };

  const countStats = s => {
    charCount.textContent = s.length;
    const words = s.trim().match(/\S+/g);
    wordCount.textContent = words ? words.length : 0;
    lineCount.textContent = s === '' ? 0 : s.split(/\r?\n/).length;
  };

  const extractEmails = s => {
    const re = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    return (s.match(re) || []).join('\n');
  };
  const extractUrls = s => {
    const re = /https?:\/\/[^\s)]+/g;
    return (s.match(re) || []).join('\n');
  };

  function applyTransforms() {
    let text = input.value;

    // Order matters
    if (checked('trim')) text = trim(text);
    if (checked('normaliseSpaces')) text = normaliseSpaces(text);
    if (checked('straightQuotes')) text = straightQuotes(text);
    if (checked('removeBlankLines')) text = removeBlankLines(text);
    if (checked('dedupeLines')) text = dedupeLines(text);
    if (checked('sortLines')) text = sortLines(text);
    if (checked('removeEmojis')) text = removeEmojis(text);
    if (checked('uniqueWords')) text = uniqueWords(text);

    const caseMode = checkedVal('case');
    if (caseMode === 'lower') text = lower(text);
    if (caseMode === 'upper') text = upper(text);
    if (caseMode === 'title') text = toTitleCase(text);
    if (caseMode === 'sentence') text = toSentenceCase(text);

    output.value = text;
    countStats(text);
    saveState();
  }

  function checked(name){
    return $$(".op[value='"+name+"']").some(el => el.checked);
  }
  function checkedVal(name){
    const el = $$('input[name="'+name+'"]').find(e => e.checked);
    return el ? el.value : null;
  }

  function saveState(){
    const state = {
      input: input.value,
      live: liveMode.checked,
      ops: $$('.op').map(el => ({name: el.value || el.name, checked: el.checked, type: el.type, group: el.name || null})),
      utm: {
        base: utmBase.value, source: utmSource.value, medium: utmMedium.value,
        campaign: utmCampaign.value, term: utmTerm.value, content: utmContent.value,
        fragment: useFragment.checked
      },
      output: output.value
    };
    localStorage.setItem('texttidy_state', JSON.stringify(state));
  }

  function restoreState(){
    const raw = localStorage.getItem('texttidy_state');
    if (!raw) return;
    try{
      const state = JSON.parse(raw);
      input.value = state.input || '';
      liveMode.checked = !!state.live;
      if (Array.isArray(state.ops)){
        state.ops.forEach(cfg => {
          const selector = cfg.type === 'radio' ? `input[name="${cfg.group}"][value="${cfg.name}"]` : `.op[value='${cfg.name}']`;
          const el = $(selector);
          if (el) el.checked = cfg.checked;
        });
      }
      if (state.utm){
        utmBase.value = state.utm.base || '';
        utmSource.value = state.utm.source || '';
        utmMedium.value = state.utm.medium || '';
        utmCampaign.value = state.utm.campaign || '';
        utmTerm.value = state.utm.term || '';
        utmContent.value = state.utm.content || '';
        useFragment.checked = !!state.utm.fragment;
      }
      output.value = state.output || '';
      countStats(output.value);
    }catch(e){ console.warn('bad state', e); }
  }

  function buildUtm(){
    try{
      const base = new URL(utmBase.value);
      const params = new URLSearchParams();
      if (utmSource.value) params.set('utm_source', utmSource.value);
      if (utmMedium.value) params.set('utm_medium', utmMedium.value);
      if (utmCampaign.value) params.set('utm_campaign', utmCampaign.value);
      if (utmTerm.value) params.set('utm_term', utmTerm.value);
      if (utmContent.value) params.set('utm_content', utmContent.value);

      let finalUrl = '';
      if (useFragment.checked){
        const frag = params.toString();
        base.hash = frag ? '#'+frag : '';
        finalUrl = base.toString();
      } else {
        base.search = params.toString();
        finalUrl = base.toString();
      }
      utmResult.value = finalUrl;
      navigator.clipboard && navigator.clipboard.writeText(finalUrl).catch(() => {});
      saveState();
    }catch(err){
      utmResult.value = 'Invalid base URL';
    }
  }

  function copyText(el){
    el.select();
    document.execCommand('copy');
  }

  // Events
  runBtn.addEventListener('click', applyTransforms);
  copyOutBtn.addEventListener('click', () => copyText(output));
  pasteBtn.addEventListener('click', async () => {
    try{
      const text = await navigator.clipboard.readText();
      input.value = text;
      if (liveMode.checked) applyTransforms();
    }catch(e){ /* ignore */ }
  });
  clearBtn.addEventListener('click', () => { input.value=''; if (liveMode.checked) applyTransforms(); saveState(); });
  input.addEventListener('input', () => { if (liveMode.checked) applyTransforms(); saveState(); });
  $$('.op').forEach(el => el.addEventListener('change', () => { if (liveMode.checked) applyTransforms(); saveState(); }));

  extractEmailsBtn.addEventListener('click', () => { output.value = extractEmails(input.value); countStats(output.value); saveState(); });
  extractUrlsBtn.addEventListener('click', () => { output.value = extractUrls(input.value); countStats(output.value); saveState(); });
  swapBtn.addEventListener('click', () => {
    const tmp = input.value; input.value = output.value; output.value = tmp;
    countStats(output.value); saveState();
  });

  buildUtmBtn.addEventListener('click', buildUtm);
  copyUtmBtn.addEventListener('click', () => copyText(utmResult));

  // Keyboard accelerators
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter'){ applyTransforms(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && document.activeElement === output){
      copyText(output);
    }
  });

  // Initial load
  restoreState();
  countStats(output.value);

})();
// Save as TXT
;(() => {
  const field = id => document.getElementById(id);
  const control = field('toolExtra');
  control.addEventListener('click', () => {
    const value = field('output').value;
    if (!value.trim()) return field('output').focus();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([value], {type: 'text/plain;charset=utf-8'}));
    a.download = 'cleaned.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
})();
