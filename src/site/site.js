import "./site.css";
import { analyticsOn, getChoice, initAnalytics, saveChoice, trackEvent } from "../lib/analytics";
import { BooksCheck, LostLeads, Main, MiniAudit, RealPay } from "./logic";

const all = (selector, root = document) => [...root.querySelectorAll(selector)];

// ---- Analytics, with an opt-out button on the Privacy page
initAnalytics();
const labelAnalytics = () => all("[data-analytics]").forEach((button) => {
  button.textContent = analyticsOn() ? "Opt out of analytics" : "Analytics is off. Turn it on";
});
labelAnalytics();
["pageshow", "storage", "focus"].forEach((name) => window.addEventListener(name, labelAnalytics));
const teamTitle = document.querySelector("[data-team-title]");
if (teamTitle) {
  // Save the choice even when the server's cookie already turned tracking off, so tabs that are already open hear about it
  const on = analyticsOn();
  saveChoice("denied");
  const off = !on || getChoice() === "denied";
  teamTitle.textContent = off ? "You're set. This browser isn't counted." : "This browser is still being counted.";
  document.querySelector("[data-team-text]").textContent = off
    ? "Your visits to knightvzn.ai from this browser won't show up in Google Analytics or Clarity."
    : "Your browser is blocking saved settings. Try a regular window instead of a private one.";
}
all("[data-analytics]").forEach((button) => button.addEventListener("click", () => {
  saveChoice(analyticsOn() ? "denied" : "granted");
  labelAnalytics();
}));

// ---- Where this visit started, so a lead email can say "Instagram" or "Google"
// Kept in this browser tab only. Skipped when the visitor has analytics turned off.
const SITES = [
  [/instagram|^ig$/, "Instagram"], [/linkedin|lnkd/, "LinkedIn"], [/facebook|^fb/, "Facebook"], [/tiktok/, "TikTok"],
  [/chatgpt|openai/, "ChatGPT"], [/claude/, "Claude"], [/perplexity/, "Perplexity"], [/gemini/, "Gemini"], [/copilot/, "Copilot"],
  [/google/, "Google"], [/bing/, "Bing"], [/duckduckgo/, "DuckDuckGo"], [/youtube|youtu\.be/, "YouTube"], [/mail/, "Email"],
];
const findSource = () => {
  const tags = new URLSearchParams(window.location.search);
  let from = (tags.get("utm_source") || "").toLowerCase();
  if (!from && document.referrer) {
    const host = new URL(document.referrer).hostname.replace(/^www\./, "");
    if (host !== window.location.hostname.replace(/^www\./, "")) from = host;
  }
  const known = SITES.find(([test]) => test.test(from));
  return {
    source: known ? known[1] : from.slice(0, 60) || "Direct or unknown",
    campaign: (tags.get("utm_campaign") || "").slice(0, 60),
    landing: window.location.pathname,
  };
};
let visit = (() => {
  if (!analyticsOn()) return { source: "Not shared", campaign: "", landing: "" };
  try {
    const saved = JSON.parse(sessionStorage.getItem("visit"));
    if (saved) return saved;
    const found = findSource();
    sessionStorage.setItem("visit", JSON.stringify(found));
    return found;
  } catch {
    return findSource();
  }
})();

// Someone whose visit started on Anthony's links page or one of his tools is his lead
const fromAnthony = /^\/(anthony|books-checkup|what-you-really-make)(\.html|\/)?$/i.test(visit.landing);

// Tell Calendly which page and source a booking came from
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="https://calendly.com"]');
  if (!link || !analyticsOn()) return;
  const url = new URL(link.href);
  url.searchParams.set("utm_source", visit.source.toLowerCase().replace(/\W+/g, "-"));
  url.searchParams.set("utm_medium", "website");
  url.searchParams.set("utm_content", window.location.pathname.replace(/\W+/g, "") || "home");
  if (fromAnthony) url.searchParams.set("utm_campaign", "anthony");
  link.href = url.href;
}, true);

// ---- Count taps that lead to the application, and which page they came from
document.addEventListener("click", (event) => {
  if (event.target.closest('a[href="/apply"]')) trackEvent("apply_click", { from_page: window.location.pathname });
});

// ---- Homepage headline test: which one they saw, and whether they tapped its button
const { hero } = document.documentElement.dataset;
if (hero && !/[?&]hero=/.test(window.location.search)) {
  if (analyticsOn()) { try { localStorage.setItem("kv-hero", hero); } catch { /* storage is off */ } }
  trackEvent("hero_view", { hero });
  document.querySelector(".eh .kb").addEventListener("click", () => trackEvent("hero_click", { hero }));
}

// ---- Phone menu: close it with Escape, a tap outside, or by moving past it
const menu = document.querySelector(".mnu");
if (menu) {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target) || event.target.closest("a")) menu.open = false;
  });
  menu.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
}

// ---- Phone button bar: only when no other main button is on screen
const bar = document.querySelector(".stick");
if (bar && "IntersectionObserver" in window) {
  const seen = new Set();
  const show = () => bar.classList.toggle("on", window.scrollY > 200 && seen.size === 0);
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) seen.add(entry.target);
      else seen.delete(entry.target);
    });
    show();
  });
  window.addEventListener("scroll", show, { passive: true });
  all("main .kb, footer").forEach((node) => watch.observe(node));
}

// ---- Gentle motion: sections fade in, results count up, the Friday night story plays once
// Skipped for anyone who asks for less motion. Nothing already on screen is hidden.
if ("IntersectionObserver" in window && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const below = (node) => node.getBoundingClientRect().top > window.innerHeight;
  const countUp = (node) => {
    const text = [...node.childNodes].find((child) => child.nodeType === 3 && /\d/.test(child.nodeValue));
    const final = text.nodeValue;
    const target = Number(final.match(/\d+/)[0]);
    const start = performance.now();
    const step = (now) => {
      const done = Math.min(1, Math.max(0, (now - start) / 1300));
      text.nodeValue = done === 1 ? final : final.replace(/\d+/, Math.round(target * (1 - (1 - done) ** 3)));
      if (done < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const motion = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    motion.unobserve(target);
    if (target.matches("dd")) countUp(target);
    else if (target.matches(".db")) [...target.children].forEach((item) => item.classList.add("in"));
    else target.classList.add("in");
  }), { rootMargin: "0px 0px -8% 0px" });
  all("main > section > div, .pc").filter((node) => below(node) && !node.querySelector(".pc")).forEach((node) => {
    node.classList.add("rv");
    motion.observe(node);
  });
  all("main dl dd").filter(below).forEach((node) => motion.observe(node));
  all(".db").filter(below).forEach((list) => {
    [...list.children].forEach((item, i) => {
      item.classList.add("rv");
      item.style.setProperty("--w", `${0.3 + i * 0.7}s`);
    });
    motion.observe(list);
  });
  // Tabbing to a link or jumping to a section never lands on something hidden
  document.addEventListener("focusin", (event) => event.target.closest(".rv")?.classList.add("in"));
}

// ---- "Questions and cost" in the menu opens the cost answer
const openCost = () => {
  if (window.location.hash === "#cost") document.getElementById("cost")?.setAttribute("open", "");
};
openCost();
window.addEventListener("hashchange", openCost);
document.addEventListener("click", (event) => {
  if (event.target.closest('a[href="/#cost"]')) document.getElementById("cost")?.setAttribute("open", "");
});

// ---- How far people get in each free tool. Counts steps only, never answers, and each step once per visit to the page
const counted = new Set();
const step = (name, params) => {
  if (counted.has(name)) return;
  counted.add(name);
  trackEvent(name, params);
};
// Forms: when someone starts typing, and how many boxes they fill in
all("form[data-form]").forEach((form) => {
  const name = `${form.dataset.form}_form`;
  const filled = new Set();
  form.addEventListener("input", () => step(`${name}_start`));
  form.addEventListener("change", (event) => {
    const field = event.target;
    if (!field.name || field.name === "botcheck" || field.type === "checkbox" || !field.value.trim()) return;
    filled.add(field.name);
    step(`${name}_field_${filled.size}`);
  });
});

// ---- Interactive pages: fill the page from the logic each time something changes
const page = document.querySelector("[data-page]")?.dataset.page;
const Logic = { Main, MiniAudit, LostLeads, BooksCheck, RealPay }[page];
let logic = null;
let lastAnswer = -1000;

// Remember mini audit answers in this browser tab, so a refresh or the Back button doesn't lose them
const KEEP = "mini-audit-10";
const keep = (sent) => {
  try { sessionStorage.setItem(KEEP, JSON.stringify({ a: logic.state.a, sent })); } catch { /* storage is off */ }
};
const kept = () => {
  try { return JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch { return {}; }
};
const showSent = (sent) => {
  all('[data-if="sent"]').forEach((el) => { el.hidden = !sent; });
  all('[data-if="notSent"]').forEach((el) => { el.hidden = sent; });
  gate();
};

// Mini audit: the score and the leak show right away. The first fix and the four area scores show after the email.
// Nothing is held back when there's no fix to show, or when the form can't be sent.
let formDown = false;
const gate = () => {
  if (page !== "MiniAudit") return;
  const sent = !document.querySelector('[data-if="sent"]').hidden;
  const locked = logic.renderVals().hasFix && !sent && !formDown;
  all("[data-lock]").forEach((el) => { el.hidden = locked; });
  // What comes next only shows once they have a score and can see all of it
  const { done, overall } = logic.renderVals();
  all("[data-after]").forEach((el) => { el.hidden = locked || !done || overall === "N/A"; });
  all("[data-gate]").forEach((el) => { el.hidden = (el.dataset.gate === "on") !== locked; });
};

if (Logic) {
  logic = new Logic();
  const read = (values, path) => path.split(".").reduce((value, key) => value?.[key], values);
  const draw = () => {
    const values = logic.renderVals();
    all("[data-t]").forEach((node) => {
      const text = String(read(values, node.dataset.t) ?? "");
      if (node.textContent !== text) node.textContent = text;
    });
    all("[data-w]").forEach((node) => { node.style.width = read(values, node.dataset.w); });
    all("[data-if]").forEach((node) => {
      const key = node.dataset.if;
      if (key !== "sent" && key !== "notSent") node.hidden = !values[key];
    });
    all('[data-act="people"]').forEach((node) => node.setAttribute("aria-pressed", String(values.people[node.dataset.i].on)));
    gate();
  };
  logic.onChange = draw;
  if (page === "BooksCheck" || page === "RealPay") draw();
  if (page === "MiniAudit") {
    const { a, sent } = kept();
    if (Array.isArray(a) && a.length <= logic.renderVals().total && a.every((x) => [0, 1, 2, 3].includes(x))) {
      logic.setState({ a });
      if (sent && a.length === logic.renderVals().total) showSent(true);
    }
    draw();
  }

  document.addEventListener("click", (event) => {
    const node = event.target.closest("[data-act]");
    if (!node) return;
    if (node.dataset.act === "options") {
      // Ignore a fast second tap or a held key, so nobody skips a question by accident
      const wait = event.timeStamp - lastAnswer < 350;
      lastAnswer = event.timeStamp;
      if (wait) return;
    }
    const action = logic.renderVals()[node.dataset.act];
    const before = page === "MiniAudit" ? logic.state.a.length : 0;
    if (Array.isArray(action)) action[Number(node.dataset.i)].pick();
    else action();
    if (node.dataset.act === "restart") {
      showSent(false);
      document.getElementById("main").scrollIntoView();
      document.querySelector('[data-act="options"]').focus();
    }
    if (node.dataset.act === "back") document.querySelector('[data-act="options"]').focus();
    if (page === "MiniAudit") keep(false);
    if (page === "MiniAudit" && before === 0 && logic.state.a.length === 1) step("mini_audit_start");
    if (page === "MiniAudit" && logic.state.a.length > before) step(`mini_audit_q${logic.state.a.length}`);
    if (page === "MiniAudit" && node.dataset.act === "options" && logic.state.a.length === logic.renderVals().total) {
      step("mini_audit_complete");
      window.scrollTo(0, 0);
    }
  });
  const toolName = { LostLeads: "lost_leads", BooksCheck: "books_checkup", RealPay: "real_make" }[page];
  const touched = new Set();
  // The answers go into the email only when someone taps the button, so tracking tools never see them in the link
  all("[data-mail]").forEach((link) => link.addEventListener("click", (event) => {
    event.preventDefault();
    step(`${toolName}_email_click`);
    window.location.href = logic.renderVals().mail;
  }));
  // Bring the checkup result into view the first time it appears, unless its title is already on screen.
  // Where the result and the last question don't fit on one screen, keyboard users stay on the box they're still choosing in.
  let shown = false;
  let keys = false;
  document.addEventListener("keydown", () => { keys = true; });
  document.addEventListener("pointerdown", () => { keys = false; });
  const showResult = () => {
    if (shown || !logic.renderVals().done) return;
    shown = true;
    const box = document.querySelector(".rbox");
    const { top } = box.querySelector("[data-t=title]").getBoundingClientRect();
    if ((keys && (window.innerWidth <= 920 || box.offsetHeight + 16 > window.innerHeight)) || (top > 0 && top < window.innerHeight - 160)) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => box.scrollIntoView({ behavior: calm ? "auto" : "smooth" }), 150);
  };
  // Calculators: tell screen readers the result once typing stops, not at every key
  const say = document.querySelector("[data-say]");
  let quiet = 0;
  const speak = () => {
    clearTimeout(quiet);
    quiet = setTimeout(() => { say.textContent = all("[data-t], [data-read]").filter((node) => node.offsetParent).map((node) => node.textContent).join(" "); }, 1000);
  };
  all("[data-in]").forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.value) return;
      touched.add(input.dataset.in);
      step(`${toolName}_q${touched.size}`);
      if (touched.size === all("[data-in]").length && all("[data-in]").every((box) => box.value)) step(`${toolName}_complete`);
      if (page === "BooksCheck") showResult();
    });
    // Select the example number, so typing replaces it
    let fresh = false;
    input.addEventListener("focus", () => { fresh = true; input.select?.(); });
    input.addEventListener("click", () => { if (fresh) input.select?.(); fresh = false; });
    input.addEventListener("keydown", () => { fresh = false; });
    input.addEventListener("input", () => { logic.setState({ [input.dataset.in]: input.value }); if (say) speak(); });
  });
  // Browsers can put typed answers back when someone returns to the page, so read the boxes now and again once it's ready
  const readBoxes = () => all("[data-in]").forEach((input) => {
    if (input.value !== logic.state[input.dataset.in]) logic.setState({ [input.dataset.in]: input.value });
  });
  readBoxes();
  window.addEventListener("pageshow", readBoxes);
}

// ---- What the visitor's answers looked like, for the email and the download
const resultsText = () => {
  const values = logic.renderVals();
  const names = ["Yes", "Partly", "No", "Not sure"];
  const saved = logic.state.a;
  const questions = saved.map((answer, i) => {
    logic.state.a = saved.slice(0, i);
    return `${i + 1}. ${logic.renderVals().q} ${names[answer]}`;
  });
  logic.state.a = saved;
  return [
    `Growth score: ${values.overall}${values.overall === "N/A" ? "" : " out of 100"}`,
    ...values.areas.map((area) => `${area.name}: ${area.label}`),
    "", values.leakTitle, values.leakBody,
    ...(values.fix ? ["", `Fix this first: ${values.fix}`] : []),
    "", "Your answers", ...questions,
  ].join("\n");
};

document.getElementById("dl-results")?.addEventListener("click", (event) => {
  event.preventDefault();
  const text = `KnightVzn mini audit results\nhttps://knightvzn.ai/free-audit\n\n${resultsText()}\n\nWant help? Apply for the full audit: https://knightvzn.ai/apply\n`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  link.download = "my-mini-audit-results.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// ---- AI team builder and home bundle: the text to copy is fetched once the form is sent
const loadText = async (box) => {
  await Promise.all(all("[data-load]", box).map(async (pre) => {
    try {
      const response = await fetch(pre.dataset.load);
      if (!response.ok) throw new Error("Text did not load");
      pre.textContent = await response.text();
    } catch {
      pre.hidden = true;
      box.querySelector(`[data-copy="${pre.id}"]`).hidden = true;
      box.querySelector("[role=status]").textContent = "Download the zip, open PASTE-INTO-ANY-AI, and paste the text into a new chat in your AI tool.";
    }
  }));
};

// A note in the lead email: what to talk about first, and whether to ask about their books
const fitNote = () => {
  const leak = logic.renderVals().leakName;
  const start = leak ? `Start with ${leak} (Shelbie).`
    : logic.state.a.includes(3) ? 'No leak shows yet because they picked "Not sure". Start with those answers (Shelbie).'
    : "No clear leak in their answers. Ask what they need (Shelbie).";
  // Question 8 asks if they can see sales, leads and what they really made. 0 means yes.
  const numbers = logic.state.a[7] !== 0;
  return numbers ? `${start} They didn't say yes to seeing their key numbers. Ask which ones: sales, leads or marketing means a dashboard. What they really made means books (Anthony), so ask who does them now.` : start;
};

// ---- Forms: send to Shelbie's inbox through Web3Forms
all("form[data-form]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    // Spaces alone don't count as an answer
    const empty = all("input[required], textarea[required]", form).find((box) => !box.value.trim());
    if (empty) { empty.value = ""; empty.reportValidity(); return; }
    const error = form.querySelector("[data-error]");
    const label = button.innerHTML;
    const data = new FormData(form);
    if (!analyticsOn()) visit = { source: "Not shared", campaign: "", landing: "" };
    const anthonys = fromAnthony && analyticsOn();
    all("[data-url]", form).forEach(({ name, value }) => {
      const address = value.trim();
      data.set(name, /^[a-z]+:\/\//i.test(address) ? address : `https://${address}`);
    });
    if (page === "MiniAudit") data.append("results", resultsText());
    // Send the mini audit score along when they took it in this same tab
    if (form.dataset.form === "full_audit") {
      const { a } = kept();
      const quiz = new MiniAudit();
      if (Array.isArray(a) && a.length === quiz.renderVals().total) {
        quiz.state.a = a;
        const { overall, leakTitle } = quiz.renderVals();
        data.append("mini_audit", `${overall}${overall === "N/A" ? "" : " out of 100"}. ${leakTitle}`);
      }
    }
    if (page === "LostLeads") {
      const { leads, buy, sale } = logic.state;
      const { ok, value } = logic.renderVals();
      const example = leads === "100" && buy === "20" && sale === "200";
      const same = [leads === "100" && "leads", buy === "20" && "buyers", sale === "200" && "sale price"].filter(Boolean);
      const check = same.length ? ` Still our example number: ${same.join(" and ")}. Ask for the real one.` : "";
      data.append("numbers", example ? "They left the example numbers in, so ask for their real ones."
        : `${leads || "?"} leads a month, ${buy || "?"} buy, $${sale || "?"} a sale. ${ok ? `Winning back 5 of every 100 lost leads: about ${value} a year.` : "No estimate shown. Check these numbers with them."}${check}`);
    }
    if (form.dataset.form === "ai_at_home") data.set("tips", data.get("tips") ? "Yes, send tips and offers" : "NO, do not add to any list");
    const cameFrom = { "Not shared": "source not shared", "Direct or unknown": "came direct or unknown" }[visit.source] || `from ${visit.source}`;
    data.append("came_from", visit.source);
    if (visit.campaign) data.append("campaign", visit.campaign);
    if (visit.landing) data.append("first_page", visit.landing);
    if (anthonys) data.append("lead_from", "Anthony's page or tools");
    if (page === "MiniAudit") {
      const { overall, leakTitle } = logic.renderVals();
      data.append("start_with", fitNote());
      data.set("subject", `Mini audit: ${overall}${overall === "N/A" ? "" : " out of 100"}, ${cameFrom}. ${leakTitle}`);
    } else if (form.dataset.form !== "team_application") {
      data.set("subject", `${data.get("subject")}, ${cameFrom}`);
    }
    if (anthonys) data.set("subject", `Anthony's lead. ${data.get("subject")}`);
    error.hidden = true;
    button.disabled = true;
    button.textContent = "Sending...";
    try {
      const response = await fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: data });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Form was not accepted");
      // Team applications and the home bundle get their own events, so they don't count as sales leads
      if (form.dataset.form === "team_application") trackEvent("team_application");
      else if (form.dataset.form === "ai_at_home") step("home_bundle_request");
      else step("generate_lead", { form_name: form.dataset.form });
      form.reset();
      if (page === "MiniAudit") keep(true);
      if (form.dataset.form === "ai_at_home") { try { sessionStorage.setItem("kv-home-bundle", "1"); } catch { /* the tools still show now */ } }
      const before = form.closest('[data-if="notSent"]');
      const after = before.parentElement.querySelector('[data-if="sent"]') || document.querySelector('[data-if="sent"]');
      await loadText(after);
      before.hidden = true;
      after.hidden = false;
      gate();
      if (page === "MiniAudit") window.scrollTo(0, 0);
      const heading = page === "MiniAudit" ? document.getElementById("leak") : after.querySelector("h2, h3");
      heading.tabIndex = -1;
      heading.focus();
    } catch {
      error.hidden = false;
      formDown = true;
    } finally {
      button.disabled = false;
      button.innerHTML = label;
      gate();
      if (!error.hidden) button.focus();
    }
  });
});

// Phones often reload the page after someone switches to their AI app, so keep the tools showing in that tab
const homeForm = document.querySelector('form[data-form="ai_at_home"]');
if (homeForm) {
  let had = false;
  try { had = sessionStorage.getItem("kv-home-bundle") === "1"; } catch { /* show the form */ }
  if (had) {
    const before = homeForm.closest('[data-if="notSent"]');
    const after = before.parentElement.querySelector('[data-if="sent"]');
    before.hidden = true;
    after.hidden = false;
    loadText(after);
  }
}

all("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select the text above to copy it";
    }
    setTimeout(() => { button.textContent = button.dataset.label || "Copy this message"; }, 2500);
  });
});

all("[data-link]").forEach((link) => {
  link.addEventListener("click", () => trackEvent("links_page_click", { link_url: link.getAttribute("href") }));
});
