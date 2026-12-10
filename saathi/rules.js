/* Saathi note + flag rules for the web version.
   Hindi rules = a line-for-line port of notes.py in the Mac app (checked against it on every test call).
   English rules = the same logic in English words, for the English tester mode. */
(function (root) {
  'use strict';

  const MISSED_NOTE = "Papa didn't pick up this morning's call. Nothing to worry about yet, but maybe give him a ring this evening.";

  // ---------- shared helpers (same as notes.py) ----------
  const wordCount = t => t.split(/\s+/).filter(Boolean).length;
  const sentences = t => t.split(/[।.?!]/).map(s => s.trim()).filter(Boolean);
  const clauses = t => t.split(/[।.?!,]/).map(s => s.trim()).filter(Boolean);
  function firstSentenceWith(text, test, alsoQ) {  // Hindi: exactly notes.py; English also splits on ? and !
    const t = alsoQ ? text.replace(/[।?!]/g, '.') : text.replace(/।/g, '.');
    for (const part of t.replace(/,/g, '.').split('.')) if (test(part)) return part.trim();
    return '';
  }
  const complaintPhrase = w => (w === 'pain' ? 'some pain' : 'a ' + w);
  function oxfordJoin(items) {
    if (!items.length) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + ' and ' + items[1];
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  // ---------- Hindi (port of notes.py) ----------
  const HI = {
    complaints: [['जुकाम', 'cold'], ['खांसी', 'cough'], ['बुखार', 'fever'], ['दर्द', 'pain']],
    hasNeg: s => s.includes('नहीं') || s.includes('नही'),
    meds: ['गोली', 'दवाई', 'दवा'],
    found(text) { return this.complaints.filter(([hi]) => text.includes(hi)).map(([, en]) => en); },
    quote(text) {
      for (const [hi] of this.complaints) if (text.includes(hi)) return firstSentenceWith(text, p => p.includes(hi));
      return '';
    },
    hasMed(s) { return this.meds.some(m => s.includes(m)); },
    tookMed(text) {
      for (const c of clauses(text)) {
        if (!this.hasMed(c) || this.hasNeg(c)) continue;
        const squashed = c.replace(/ /g, '');
        if (this.meds.some(m => squashed.includes(m + 'लेली')) || /(गोली|दवाई|दवा)[^।.?!,]{0,12}?ले\s*ली/.test(c)) return true;
      }
      return false;
    },
    unsure: s => s.includes('शायद'),
    sleptWell(c) { return c.includes('नींद') && !this.hasNeg(c) && ['अच्छी', 'अची', 'अच्छ', 'ठीक'].some(w => c.includes(w)); },
    ate(c) { return !this.hasNeg(c) && ['खाया', 'खाए', 'खाये', 'खाई', 'नाश्ते', 'नाश्ता'].some(w => c.includes(w)); },
    // live call: a short reply to "how did you sleep?" / "what did you eat?" still counts
    sleepAnswer(a) { a = (a || '').trim(); return !!a && !this.hasNeg(a) && ['अच्छी', 'अच्छ', 'अची', 'ठीक', 'बढ़िया', 'बढिया'].some(w => a.includes(w)); },
    breakfastAnswer(a) { a = (a || '').trim(); return !!a && !this.hasNeg(a); },
    medicineAnswer(answer) {
      const a = (answer || '').trim();
      if (!a) return null;
      if (a.includes('शायद') || a.includes('याद नहीं')) return 'unsure';
      if (this.hasNeg(a)) return 'no';
      const words = a.match(/[ऀ-ॿ]+/g) || [];
      const squashed = a.replace(/ /g, '');
      if ((words.length && ['हाँ', 'हां', 'हा', 'जी'].includes(words[0])) || ['लेली', 'लीहै', 'खाली'].some(p => squashed.includes(p))) return 'yes';
      return null;
    },
  };

  // ---------- English (tester mode) ----------
  const EN = {
    complaints: [[/\bcold\b/i, 'cold'], [/\bcough/i, 'cough'], [/\b(fever|temperature)\b/i, 'fever'],
                 [/\b(pain|ache|aches|aching|hurts?|sore)\b/i, 'pain']],
    negRe: /\b(not|no|never|nothing|didn'?t|did not|don'?t|haven'?t|hasn'?t|couldn'?t|wasn'?t|skipped|badly|poorly)\b/i,
    hasNeg(s) { return this.negRe.test(s); },
    medRe: /\b(medicines?|medication|meds|pills?|tablets?)\b/i,
    unsureRe: /\b(maybe|not sure|i think|don'?t remember|can'?t remember|probably|might have|perhaps)\b/i,
    found(text) { return this.complaints.filter(([re]) => re.test(text)).map(([, en]) => en); },
    quote(text) {
      for (const [re] of this.complaints) if (re.test(text)) return firstSentenceWith(text, p => re.test(p), true);
      return '';
    },
    hasMed(s) { return this.medRe.test(s); },
    tookMed(text) {
      return sentences(text).some(s => this.medRe.test(s) && /\b(took|taken|had)\b/i.test(s) && !this.hasNeg(s) && !this.unsureRe.test(s));
    },
    unsure(s) { return this.unsureRe.test(s); },
    sleptWell(c) { return /\b(sleep|slept)\b/i.test(c) && !this.hasNeg(c) && /\b(well|good|fine|great|okay|ok|nicely|soundly|peacefully)\b/i.test(c); },
    ate(c) { return !this.hasNeg(c) && /\b(breakfast|ate|eaten)\b/i.test(c); },
    sleepAnswer(a) { a = (a || '').trim(); return !!a && !this.hasNeg(a) && /\b(well|good|fine|great|okay|ok|nicely|soundly|peacefully|alright)\b/i.test(a); },
    breakfastAnswer(a) { a = (a || '').trim(); return !!a && !this.hasNeg(a); },
    medicineAnswer(answer) {
      const a = (answer || '').trim();
      if (!a) return null;
      if (this.unsureRe.test(a)) return 'unsure';
      if (this.hasNeg(a)) return 'no';
      if (/^\s*(yes|yeah|yep|yup|ya|i did|i have|done|of course|sure)\b/i.test(a) || (this.medRe.test(a) && /\b(took|taken)\b/i.test(a))) return 'yes';
      return null;
    },
  };

  const LANGS = { hi: HI, en: EN };

  function evaluateCall(text, history, lang) {
    const L = LANGS[lang || 'hi'];
    const found = L.found(text);
    const tookMed = L.tookMed(text);
    const medSentences = sentences(text).filter(s => L.hasMed(s));
    const unsureMed = !tookMed && medSentences.some(s => L.unsure(s));
    const medSaidNo = !tookMed && medSentences.some(s => L.hasNeg(s));
    const wc = wordCount(text);
    const avg = history && history.length ? history.reduce((a, b) => a + b, 0) / history.length : null;
    const short = avg !== null && wc < 0.5 * avg;
    return {
      flagged: (short && found.length > 0) || (found.length > 0 && unsureMed),
      found, took_med: tookMed, unsure_med: unsureMed, med_mentioned: medSentences.length > 0,
      med_said_no: medSaidNo, short, quote: L.quote(text), word_count: wc, lang: lang || 'hi',
    };
  }

  function applyMedicineAnswer(ev, ans) {
    if (ans === 'yes') Object.assign(ev, { took_med: true, unsure_med: false, med_said_no: false, med_mentioned: true });
    else if (ans === 'no') Object.assign(ev, { took_med: false, unsure_med: false, med_said_no: true, med_mentioned: true });
    else if (ans === 'unsure') {
      Object.assign(ev, { took_med: false, unsure_med: true, med_said_no: false, med_mentioned: true });
      ev.flagged = ev.flagged || ev.found.length > 0;
    }
    return ev;
  }

  function buildNote(text, ev) {
    const L = LANGS[ev.lang || 'hi'];
    if (ev.flagged) {
      const parts = ["Hi, a quick heads-up 🧡 Papa didn't sound like himself this morning."];
      if (ev.short && ev.found.length) parts.push(`The call was much shorter than usual and he mentioned ${complaintPhrase(ev.found[0])}.`);
      else if (ev.found.length) parts.push(`He mentioned ${complaintPhrase(ev.found[0])}.`);
      if (ev.quote) parts.push(`In his words: "${ev.quote}".`);
      if (ev.unsure_med) parts.push("He wasn't sure he took his medicine.");
      parts.push("Maybe call him this evening and ask how he's really feeling.");
      return parts.join(' ');
    }
    const facts = [];
    const cl = clauses(text);
    if (cl.some(c => L.sleptWell(c)) || ev.ctx_slept) facts.push('slept well');
    if (cl.some(c => L.ate(c)) || ev.ctx_ate) facts.push('had breakfast');
    if (ev.took_med) facts.push('took his morning medicine');
    const parts = [ev.found.length ? 'Good morning 🙏 Papa sounded mostly fine today.' : 'Good morning 🙏 Papa sounded like himself today.'];
    if (facts.length) parts.push(`He ${oxfordJoin(facts)}.`);
    if (ev.found.length) parts.push(`He mentioned ${complaintPhrase(ev.found[0])}.`);
    if (!ev.took_med) {
      if (ev.med_said_no) parts.push("He said he hasn't taken his medicine yet.");
      else if (ev.med_mentioned) parts.push("He wasn't clear about his medicine.");
      else parts.push("He didn't mention his medicine.");
    }
    parts.push('Something to ask him tonight: how was his day?');
    return parts.join(' ');
  }

  /* A live call: four answers, one per question. Browser speech recognition gives no punctuation,
     so each answer is joined as its own sentence; the medicine answer is read as a reply to its question. */
  function noteForLiveCall(answers, history, lang) {
    const sep = lang === 'en' ? '. ' : '। ';
    const text = answers.map(a => (a || '').trim()).filter(Boolean).join(sep);
    const L = LANGS[lang || 'hi'];
    const ev = applyMedicineAnswer(evaluateCall(text, history, lang), L.medicineAnswer(answers[2]));
    ev.ctx_slept = L.sleepAnswer(answers[0]);   // each answer is read as a reply to its own question
    ev.ctx_ate = L.breakfastAnswer(answers[1]);
    return { text, ev, note: buildNote(text, ev) };
  }

  const api = { MISSED_NOTE, evaluateCall, applyMedicineAnswer, buildNote, noteForLiveCall,
                medicineAnswer: (a, lang) => LANGS[lang || 'hi'].medicineAnswer(a), wordCount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SaathiRules = api;
})(this);
