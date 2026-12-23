// Page logic for the quiz, the calculator and the homepage picker.
class DCLogic {
  setState(next) {
    Object.assign(this.state, next);
    if (this.onChange) this.onChange();
  }
}

export class Main extends DCLogic {
  constructor() {
    super();
    this.state = { i: 0 };
  }
  renderVals() {
    const list = [
      ['I need more customers', 'Bring in new people and wake up your list', 'We start with the people who already know you, then bring in new ones through search, social media, email and landing pages.'],
      ["Leads come in, but they don't buy", 'Stop losing the leads you worked for', 'We set up fast replies, steady follow-up and an easy way to buy. You can see who is still waiting to hear from you.'],
      ["I'm stuck doing everything", 'Get the work out of your head', 'We write down how the work gets done, hand the repeat parts to AI and give everything else a clear owner.'],
      ['Customers buy once and disappear', 'Give people a reason to come back', 'We build check-ins, renewals and offers that go out at the right time, based on what each customer does.']
    ];
    const c = list[this.state.i];
    return {
      people: list.map((p, i) => { const on = i === this.state.i; return { name: p[0], head: p[1], body: p[2], on: on, bg: on ? '#211c3d' : 'transparent', fg: '#f1f4f9', pick: () => this.setState({ i: i }) }; }),
      head: c[1], body: c[2]
    };
  }
}

export class MiniAudit extends DCLogic {
  constructor() {
    super();
    this.state = { a: [], sent: false };
  }
  renderVals() {
    const areas = ['Get found', 'Catch leads', 'Deliver', 'Keep customers'];
    const qs = [
      ["Can a stranger tell what you sell within five seconds of seeing your homepage?", "Rewrite the top of your homepage. Say what you sell, who it's for, and give people one button to click."],
      ['Do you know where your last ten customers came from?', 'Ask every new customer how they found you, and keep the answers in one place.'],
      ['Does at least one source bring you new people every month?', 'Pick one way people already find you and work on it every week for the next 30 days.'],
      ['Can people buy, book or ask for a price without hunting for it?', 'Put one clear button on every page that lets people buy, book or ask for a price.'],
      ['Does every new lead hear back within one business day?', 'Set up an automatic reply that goes out right away and tells people what happens next.'],
      ['When a lead goes quiet, do you follow up more than once?', 'Write three short follow-up messages and send them over two weeks.'],
      ['Could the work keep moving if you took a week off?', 'Write down the steps for the one task that only you know how to do.'],
      ['Can you see your key numbers without building a report by hand?', 'Choose three numbers that matter and put them on one page you check every Monday.'],
      ['Have past customers heard from you in the last 30 days?', 'Send past customers one helpful email this week, and invite them to come back.'],
      ['Is there a clear next thing for customers to buy, renew or book?', 'Decide what customers should do next, and tell them within a week of their purchase.']
    ];
    const leaks = [
      "The right people may not be finding you, or it's hard to tell what's working. Fixing this gives you more leads to follow up with.",
      'People are interested, but some may slip away before they buy. This is often the quickest one to fix, because the leads are already yours.',
      'Some of your work may depend on you, on tasks done by hand, or on customers guessing what happens next. That makes it hard to take on more customers.',
      'You work hard to win customers, but some may drift away. People who already bought from you are a good place to start.'
    ];
    const pts = [2, 1, 0, null];
    const from = [0, 3, 6, 8, 10];
    const total = qs.length;
    const a = this.state.a;
    const n = a.length;
    const done = n === total;
    const i = Math.min(n, total - 1);
    const res = areas.map((name, k) => {
      const v = a.slice(from[k], from[k + 1]).map(x => pts[x]).filter(x => x !== null && x !== undefined);
      const score = v.length >= (from[k + 1] - from[k]) / 2 ? Math.round(v.reduce((s, x) => s + x, 0) / (v.length * 2) * 100) : null;
      return { name: name, score: score, label: score === null ? 'Not enough info' : String(score), width: (score || 0) + '%' };
    });
    const known = res.filter(r => r.score !== null);
    const overall = known.length ? Math.round(known.reduce((s, r) => s + r.score, 0) / known.length) : null;
    const all = known.length === 4;
    const sure = !a.includes(3);
    const one = a.filter(x => x === 3).length === 1;
    let leak = -1;
    res.forEach((r, k) => { if (r.score !== null && r.score < 100 && (leak < 0 || r.score < res[leak].score)) leak = k; });
    const tied = res.map((r, k) => k).filter(k => leak >= 0 && k !== leak && res[k].score === res[leak].score);
    let fix = '';
    if (leak >= 0) {
      let best = -1;
      for (let k = from[leak]; k < from[leak + 1]; k++) {
        const v = pts[a[k]];
        if (v !== null && v !== undefined && v < 2 && (best < 0 || v < pts[a[best]])) best = k;
      }
      if (best >= 0) fix = qs[best][1];
    }
    return {
      total: total, asking: !done, done: done,
      area: areas[from.findIndex((x, k) => i >= x && i < from[k + 1])], num: i + 1, pct: Math.round((n + 1) / total * 100) + '%', q: qs[i][0],
      options: ['Yes', 'Partly', 'No', 'Not sure'].map((label, k) => ({ label: label, pick: () => {
        this.setState({ a: a.concat(k) });
        if (n === total - 1) setTimeout(() => { const h = document.getElementById('score'); if (h) h.focus(); }, 60);
      } })),
      canBack: n > 0, back: () => this.setState({ a: a.slice(0, -1) }),
      overall: overall === null ? 'N/A' : overall, areas: res,
      scope: !known.length ? 'No score yet.' : sure ? 'Out of 100. Higher is better.' : all ? 'Out of 100, not counting your "Not sure" answers.' : 'Out of 100 so far, from ' + known.length + ' of 4 areas.',
      leakTitle: leak >= 0 ? (all ? 'Your biggest leak: ' : 'Your biggest leak so far: ') + ['getting found', 'catching leads', 'delivery', 'keeping customers'][leak] : sure ? 'No clear leak in your answers' : known.length ? "Your leak may be in what you can't see" : 'We need a few more answers',
      leakBody: leak >= 0 ? leaks[leak] + (tied.length ? tied.length === 3 ? ' All four areas scored the same, so start here.' : ' ' + tied.map(k => areas[k]).join(' and ') + ' scored the same, so look there next.' : '') + (sure ? '' : one ? ' You picked "Not sure" on one question, so we left it out. Finding that answer is a good next step.' : ' You picked "Not sure" on some questions, so we left those out. Finding those answers is a good next step.') : sure ? 'You have a strong base. A closer look could show where to grow next.' : known.length ? one ? 'You picked "Not sure" on one question, so this score only counts the rest. Start by finding that answer, or book a call and we\'ll work through it together.' : 'You picked "Not sure" on some questions, so this score only counts the rest. Start by finding those answers, or book a call and we\'ll work through them together.' : 'You picked "Not sure" too often for us to score you yet. Start over with your best guess, or book a call and we\'ll work through it together.',
      hasFix: fix !== '', fix: fix,
      callNote: known.length ? 'Bring your score, and Shelbie will go over it with you.' : 'Shelbie will go through the questions with you.',
      sent: this.state.sent, notSent: !this.state.sent,
      submit: e => { e.preventDefault(); this.setState({ sent: true }); },
      restart: () => this.setState({ a: [], sent: false })
    };
  }
}

export class LostLeads extends DCLogic {
  constructor() {
    super();
    this.state = { leads: '100', buy: '20', sale: '200', sent: false };
  }
  renderVals() {
    const n = v => Math.min(1e9, Math.max(0, parseFloat(String(v).replace(/[$,\s]/g, '')) || 0));
    const leads = n(this.state.leads), buy = n(this.state.buy), sale = n(this.state.sale);
    const over = buy > leads;
    const none = leads > 0 && buy === leads;
    const ok = !over && !none && leads > 0 && sale > 0 && String(this.state.buy).trim() !== '';
    const lost = Math.round(Math.max(0, leads - buy));
    const year = Math.round(lost * 0.05 * sale * 12);
    const note = over ? "Check your numbers. Buyers can't be more than leads." : none ? 'Every lead buys. Your next step is bringing in more of them.' : !ok ? 'Fill in all three numbers to see your estimate.' : lost.toLocaleString('en-US') + (lost === 1 ? " lead a month doesn't buy." : " leads a month don't buy.") + ' If you won back 5 out of every 100, that would be about';
    return {
      leads: this.state.leads, buy: this.state.buy, sale: this.state.sale,
      set_leads: e => this.setState({ leads: e.target.value }),
      set_buy: e => this.setState({ buy: e.target.value }),
      set_sale: e => this.setState({ sale: e.target.value }),
      note: note, ok: ok, sent: this.state.sent, notSent: !this.state.sent, submit: e => { e.preventDefault(); this.setState({ sent: true }); },
      value: '$' + year.toLocaleString('en-US')
    };
  }
}
