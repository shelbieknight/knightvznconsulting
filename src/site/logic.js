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
      ['Does at least one thing, like referrals, Google or social media, bring you new people every month?', 'Pick one way people already find you. Do one thing this week to get more from it, then keep going for 30 days.'],
      ['Can people buy, book or ask for a price without hunting for it?', 'Start with your homepage. Put one clear button at the top so people can buy, book or ask for a price. If someone else runs your site, send them this.'],
      ['Does every new lead hear back within one business day?', 'Set up an automatic reply that goes out right away. Then pick one person to call or write back by the next business day.'],
      ['When a lead goes quiet, do you follow up more than once?', 'Write three short follow-up messages this week. Send them over two weeks to any lead that goes quiet.'],
      ['Could the work keep moving if you took a week off?', 'Write down the steps for the one task that only you know how to do.'],
      ['Can you quickly see your key numbers, like sales, leads and what you really made last month?', 'Put three numbers on one page. Check sales and new leads every Monday. Once a month, add what was left after costs and your own pay.'],
      ['Do you check in with past customers regularly?', 'Send past customers one helpful email this week, and invite them to come back.'],
      ['Is there a clear next thing for customers to buy, renew or book?', 'Decide what customers should do next, and tell them within a week of making the sale or finishing the job.']
    ];
    const leaks = [
      "The right people may not be finding you, or you can't tell what's bringing them in. Start here, so you have more leads to work with.",
      "People are interested, but some may be slipping away before they buy. It's a good place to start, because these people already reached out to you.",
      "Too much may be running through you, or getting done by hand. It's hard to take on more customers that way.",
      'You work hard to get customers, and some may be drifting off. Start with the people who already bought from you. They know you.'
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
    const unsure = a.filter(x => x === 3).length;
    const one = unsure === 1;
    const leakNames = ['getting found', 'catching leads', 'getting the work done', 'keeping customers'];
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
      leakName: leak >= 0 ? leakNames[leak] : '',
      leakTitle: leak >= 0 ? (tied.length ? 'Start here: ' : res[leak].score >= 80 ? 'One place to tighten up: ' : all ? 'Your biggest leak: ' : 'Your biggest leak so far: ') + leakNames[leak] : sure ? "We don't see a leak in your answers" : known.length ? "Your leak may be in what you can't see" : 'We need a few more answers',
      leakBody: leak >= 0 ? leaks[leak] + (tied.length ? tied.length === 3 ? ' All four areas scored the same, so start with this one.' : ' ' + tied.map(k => areas[k]).join(' and ') + ' scored the same, so look there next.' : '') + (sure ? '' : one ? ' You picked "Not sure" on one question, so we left it out. Go find that answer next.' : ' You picked "Not sure" on ' + unsure + ' questions, so we left them out. Go find those answers next.') : sure ? "Nice work. You're doing a lot right. If you want to talk about what's next, book a call." : known.length ? one ? 'You picked "Not sure" on one question, so this score only counts the rest. Go find that answer, or book a call and we\'ll work through it together.' : 'You picked "Not sure" on ' + unsure + ' questions, so this score only counts the rest. Go find those answers, or book a call and we\'ll work through them together.' : 'There were too many "Not sure" answers for us to give you a fair score. That\'s okay. Try again with your best guess, or book a call and we\'ll go through them together.',
      hasFix: fix !== '', fix: fix,
      callNote: known.length ? "We'll look at the real numbers behind your score. If we're not the right fit, we'll tell you before you pay." : "We'll find the answers in your real numbers. If we're not the right fit, we'll tell you before you pay.",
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
    const over = leads > 0 && buy > leads;
    const none = leads > 0 && buy === leads;
    const minus = [this.state.leads, this.state.buy, this.state.sale].some(v => parseFloat(v) < 0);
    const ok = !minus && !over && !none && leads > 0 && sale > 0 && String(this.state.buy).trim() !== '';
    const lost = Math.round(Math.max(0, leads - buy));
    const year = Math.round(lost * 0.05 * sale * 12);
    const note = minus ? 'Use 0 or more in each box.' : over ? "Check your numbers. Buyers can't be more than leads." : none ? 'Every lead buys. Your next step is bringing in more of them.' : !ok && [this.state.leads, this.state.buy, this.state.sale].every(v => String(v).trim() !== '') ? 'Use numbers above 0 for leads and for one sale.' : !ok ? 'Fill in all three numbers to see your estimate.' : lost.toLocaleString('en-US') + (lost === 1 ? " lead a month doesn't buy." : " leads a month don't buy.") + ' If you won back 5 out of every 100, that would be about';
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

// Anthony's email, filled in for the visitor to read before they send it
const mailTo = (subject, lines) => `mailto:anthony@knightvzn.ai?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n'))}`;
const noPrivate = '(Please leave out bank details and tax documents.)';

export class BooksCheck extends DCLogic {
  constructor() {
    super();
    this.state = { last: '', match: '', mix: '', hand: '', know: '' };
  }
  renderVals() {
    const s = this.state;
    const keys = ['last', 'match', 'mix', 'hand', 'know'];
    const left = keys.filter(k => s[k] === '').length;
    const [last, match, mix, hand, know] = keys.map(k => Number(s[k]));
    const behind = last >= 1 && last <= 4;
    const titles = ["You're caught up", "You're a little behind", "You're a few months behind", "You're most of a year behind", "You're more than a year behind", "Let's find your starting line", "You're starting fresh"];
    const bodies = [
      mix ? 'Nice work. The next job is keeping business and personal spending apart.' : 'Nice work. Now the job is keeping it that way.',
      'This is a good time to catch up, while you still remember what each charge was for.',
      "It happens. You don't have to fix it all at once. Work through one month at a time, oldest first.",
      "It happens to busy owners. Start with the oldest month that's missing and work forward.",
      "You're not the first, and it can be sorted out. Start with the oldest month that's missing and work forward.",
      "Not knowing is common. Once you know the last month that's finished, you'll know how much there is to do.",
      "Everyone starts somewhere. You don't need to fix everything at once."
    ];
    const noSales = last === 0 && hand === 3;
    const close = last === 0 && match !== 0;
    const steps = [];
    if (noSales) steps.push("Add your sales to your books, starting with last month's.");
    if (last === 5) steps.push('Open your books and find the last month ' + (hand === 3 ? 'you worked on' : 'with every sale and bill in it') + '. Everything after that is what needs catching up.');
    if (last === 6) steps.push('Download your bank and card statements for this year and last year. A bookkeeper will ask for those first.');
    if (behind) steps.push("Download your bank and card statements for each month that's missing. A bookkeeper will ask for those first.");
    if (hand === 3 && !noSales) steps.push("Get your sales into your books. Without them, you can't see what you made.");
    if (mix === 2) steps.push('Pick one bank account and one card for the business, and stop mixing starting today.');
    if (match !== 0 && last !== 6) steps.push("Check your last finished month against your bank and card statements. Every line should have a match.");
    if (mix === 1) steps.push('Move the last few personal charges off your business accounts.');
    if (hand === 1 || hand === 2) steps.push("Look at connecting the tools you use for sales to your accounting system, so there's less to type in by hand.");
    if (know >= 1) steps.push("When you finish a month, open its profit and loss report and look at the last line. That's your profit. Money you took out for yourself may not be counted there.");
    if (!steps.length) steps.push('Pick one day each month to finish your books, and protect it.');
    const done = left === 0;
    const pick = k => document.querySelector(`[data-in="${k}"] option:checked`)?.textContent || '';
    const ask = { last: 'Books finished through', match: 'Books match statements', mix: 'Business and personal apart', hand: 'How sales get in', know: 'Know what I made last month' };
    return {
      ...s, asking: !done, done, togo: left === 1 ? '1 question to go.' : `${left} questions to go.`,
      title: noSales ? 'Your sales are missing' : close ? "You're close" : titles[last] || '',
      body: noSales ? "Until your sales are in your books, you can't see what you really made." : close ? "You're up to date, but the books may not match the bank yet. That check is what makes the numbers safe to use." : bodies[last] || '',
      ready: last === 0 && match === 0 && mix === 0 && !noSales
        ? "You'd have finished books to hand your tax preparer. They're also what a buyer would ask to see, if you ever sell."
        : noSales ? "You'd be handing over unfinished books, because your sales aren't in them. Starting now gives you more room."
        : last === 0
          ? `You'd have books to hand over, but your tax preparer may come back with questions. ${steps.length > 1 ? 'The steps below will help.' : 'Start with the step below.'}`
          : last >= 5 ? "You'd be racing to get your books together. Starting now gives you more room."
          : "You'd be handing over unfinished books, or racing to finish them. Starting now gives you more room.",
      first: steps[0], next: steps[1] || '', hasNext: steps.length > 1,
      mail: done ? mailTo('Help with my books', ['Hi Anthony,', '', 'My business is:', '', 'I took the books checkup. My answers:', ...keys.map(k => `${ask[k]}: ${pick(k)}`), '', noPrivate]) : ''
    };
  }
}

export class RealPay extends DCLogic {
  constructor() {
    super();
    this.state = { sales: '40000', work: '16000', other: '14000', pay: '6000' };
  }
  renderVals() {
    const s = this.state;
    const n = v => Math.min(1e9, Math.max(0, parseFloat(String(v).replace(/[$,\s]/g, '')) || 0));
    const minus = Object.values(s).some(v => parseFloat(v) < 0);
    const full = Object.values(s).every(v => String(v).trim() !== '');
    const ok = !minus && full && Object.values(s).some(v => n(v) > 0);
    const sales = n(s.sales), left = Math.round(sales - n(s.work) - n(s.other) - n(s.pay));
    const cents = Math.round(left / sales * 100);
    const share = cents < 1 ? 'less than 1 cent' : cents === 1 ? 'about 1 cent' : `about ${cents} cents`;
    return {
      ...s, ok, notOk: !ok,
      note: minus ? 'Use 0 or more in each box.' : full && !ok ? "Type in your sales for the month to see what's left." : !ok ? 'Fill in all four numbers to see what\'s left. Use 0 if you don\'t have one.' : left < 0 ? "After your costs and your own pay, you're short" : "After your costs and your own pay, there's",
      value: '$' + Math.abs(left).toLocaleString('en-US'),
      hasTotal: ok && left >= 0 && n(s.pay) > 0,
      total: `Add the $${Math.round(n(s.pay)).toLocaleString('en-US')} you pay yourself, and you make about $${(left + Math.round(n(s.pay))).toLocaleString('en-US')} a month in all.`,
      after: left < 0 ? 'each month. More is going out than coming in.' : left === 0 ? "left each month. You're covering everything, with nothing extra." : cents > 99 ? "left each month. That's nearly every dollar you bring in, so check that all your costs are in there." : `left each month. That's ${share} of every dollar you bring in.`,
      mail: mailTo('Help with my books', ['Hi Anthony,', '', 'My business is:', '', 'I need help with:', '', noPrivate])
    };
  }
}
