import "./site.css";
import { getChoice, initAnalytics, saveChoice, trackEvent } from "../lib/analytics";
import { LostLeads, Main, MiniAudit } from "./logic";

const all = (selector, root = document) => [...root.querySelectorAll(selector)];

// ---- Cookie notice
const showCookieNotice = () => {
  if (document.querySelector(".cookie")) return;
  const box = document.createElement("section");
  box.className = "cookie";
  box.setAttribute("aria-label", "Cookie notice");
  box.innerHTML =
    '<p>This site uses Google Analytics and Microsoft Clarity cookies to see how people use it. <a href="/privacy">Privacy details</a></p><div><button type="button">Decline</button><button type="button">Accept</button></div>';
  const [decline, accept] = all("button", box);
  decline.addEventListener("click", () => { saveChoice("denied"); box.remove(); });
  accept.addEventListener("click", () => { saveChoice("granted"); box.remove(); });
  document.body.appendChild(box);
};
initAnalytics();
if (getChoice() === null) showCookieNotice();
all("[data-cookies]").forEach((button) => button.addEventListener("click", showCookieNotice));

// ---- Interactive pages: fill the page from the logic each time something changes
const page = document.querySelector("[data-page]")?.dataset.page;
const Logic = { Main, MiniAudit, LostLeads }[page];
let logic = null;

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
  };
  logic.onChange = draw;

  document.addEventListener("click", (event) => {
    const node = event.target.closest("[data-act]");
    if (!node) return;
    const action = logic.renderVals()[node.dataset.act];
    const before = page === "MiniAudit" ? logic.state.a.length : 0;
    if (Array.isArray(action)) action[Number(node.dataset.i)].pick();
    else action();
    if (node.dataset.act === "restart") {
      all('[data-if="sent"]').forEach((el) => { el.hidden = true; });
      all('[data-if="notSent"]').forEach((el) => { el.hidden = false; });
      document.getElementById("main").scrollIntoView();
      document.querySelector('[data-act="options"]').focus();
    }
    if (page === "MiniAudit" && before === 0 && logic.state.a.length === 1) trackEvent("mini_audit_start");
    if (page === "MiniAudit" && before === 11 && logic.state.a.length === 12) trackEvent("mini_audit_complete");
  });
  all("[data-in]").forEach((input) => {
    input.addEventListener("input", () => logic.setState({ [input.dataset.in]: input.value }));
    if (input.value !== logic.state[input.dataset.in]) logic.setState({ [input.dataset.in]: input.value });
  });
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
  const text = `KnightVzn mini audit results\nhttps://knightvzn.ai/free-audit\n\n${resultsText()}\n\nWant help? Book a free call: https://calendly.com/shelbieknight\n`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  link.download = "my-mini-audit-results.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// ---- Forms: send to Shelbie's inbox through Web3Forms
all("form[data-form]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    const error = form.querySelector("[data-error]");
    const label = button.textContent;
    const data = new FormData(form);
    if (page === "MiniAudit") data.append("results", resultsText());
    if (page === "LostLeads") {
      const { leads, buy, sale } = logic.state;
      data.append("numbers", `${leads} leads a month, ${buy} buy, $${sale} a sale. Estimate: ${logic.renderVals().value} a year.`);
    }
    error.hidden = true;
    button.disabled = true;
    button.textContent = "Sending...";
    try {
      const response = await fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: data });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Form was not accepted");
      trackEvent("generate_lead", { form_name: form.dataset.form });
      form.reset();
      const before = form.closest('[data-if="notSent"]');
      const after = before.parentElement.querySelector('[data-if="sent"]');
      before.hidden = true;
      after.hidden = false;
      const heading = after.querySelector("h2, h3");
      heading.tabIndex = -1;
      heading.focus();
    } catch {
      error.hidden = false;
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
});

all("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select the text above to copy it";
    }
    setTimeout(() => { button.textContent = "Copy this message"; }, 2500);
  });
});

all("[data-link]").forEach((link) => {
  link.addEventListener("click", () => trackEvent("links_page_click", { link_url: link.getAttribute("href") }));
});
