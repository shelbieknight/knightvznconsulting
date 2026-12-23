// Emails mini audit results through Brevo, then adds the person to the follow-up list.
// The score and every sentence are worked out here from the ten answers, so nobody can
// use this address to send their own text to someone else.
// Settings live in Cloudflare Pages: BREVO_API_KEY (secret), BREVO_LIST_ID, MAIL_ADDRESS.
import { MiniAudit } from "../../src/site/logic.js";

const CALL = "https://calendly.com/shelbieknight?utm_source=email&utm_medium=email&utm_campaign=mini-audit&utm_content=results";
const esc = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const reply = (status, ok) => new Response(JSON.stringify({ ok }), { status, headers: { "Content-Type": "application/json" } });

export function readBody(body) {
  const email = String(body?.email ?? "").trim().toLowerCase();
  const answers = body?.answers;
  if (email.length > 200 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/.test(email)) return null;
  if (!Array.isArray(answers) || answers.length !== 10 || !answers.every((x) => [0, 1, 2, 3].includes(x))) return null;
  // Letters, spaces, hyphens and apostrophes only, so a name can't carry a link
  const name = String(body.name ?? "").replace(/[^\p{L}\p{M} '’-]/gu, "").trim().slice(0, 40) || "there";
  const source = String(body.source ?? "").replace(/[^\w .-]/g, "").slice(0, 60);
  return { email, answers, name, source, marketing: body.marketing === true };
}

export function score(answers) {
  const quiz = new MiniAudit();
  quiz.state.a = answers;
  const { overall, scope, areas, leakTitle, leakBody, fix, fix2 } = quiz.renderVals();
  return { overall, scope, areas, leakTitle, leakBody, fix, fix2 };
}

export function resultsEmail(name, r, address) {
  const total = r.overall === "N/A" ? "Not enough information yet" : `${r.overall} out of 100`;
  const subject = r.overall === "N/A" ? "Your mini audit results" : `Your mini audit score: ${r.overall}`;
  const areas = r.areas.map((a) => [a.name, a.label]);
  const close = r.fix ? "That one step is worth doing this week, even if you never talk to me." : "";
  const offer = "Want a second set of eyes on it? Bring your score to a free 30-minute call and we'll go over it together.";
  const why = "You're getting this because you asked for your mini audit results at knightvzn.ai.";
  const text = [
    `Hi ${name},`, "Thanks for taking the mini audit. Here's what your answers showed.",
    `Your score: ${total}\n${areas.map(([a, b]) => `${a}: ${b}`).join("\n")}`,
    `${r.leakTitle}\n${r.leakBody}`, r.fix && `Fix this first: ${r.fix}`, close, offer, `Book my call: ${CALL}`,
    "Shelbie Knight\nKnightVzn", `${why}\nKnightVzn, ${address}`,
  ].filter(Boolean).join("\n\n");
  const p = (html, style = "") => `<p style="margin:0 0 18px;${style}">${html}</p>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#f3f4f8;color:#171b26;font:17px/1.55 Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#080b12;padding:22px 28px"><img src="https://knightvzn.ai/images/knightvzn-logo-email.png" width="170" height="44" alt="KnightVzn" style="display:block;border:0;color:#ffffff;font-size:20px;font-weight:bold"></td></tr>
<tr><td style="padding:28px">
${p(`Hi ${esc(name)},`)}${p("Thanks for taking the mini audit. Here's what your answers showed.")}
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.25">Your score: ${esc(total)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:17px">${areas.map(([a, b]) => `<tr><td style="padding:9px 0;border-top:1px solid #dfe2ec">${esc(a)}</td><td align="right" style="padding:9px 0;border-top:1px solid #dfe2ec;font-weight:bold">${esc(b)}</td></tr>`).join("")}</table>
<h2 style="margin:0 0 8px;font-size:20px;line-height:1.3">${esc(r.leakTitle)}</h2>${p(esc(r.leakBody))}
${r.fix ? `<div style="margin:0 0 18px;border-left:4px solid #6d4ff0;padding:4px 0 4px 16px"><strong>Fix this first</strong><br>${esc(r.fix)}</div>${p(close)}` : ""}
${p(offer)}
<p style="margin:0 0 26px"><a href="${esc(CALL)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 26px;border-radius:10px">Book my call</a></p>
${p("Shelbie Knight<br>KnightVzn", "margin-bottom:0;")}
</td></tr></table>
<p style="max-width:600px;margin:18px auto 0;font-size:14px;color:#565d70">${why}<br>KnightVzn, ${esc(address)}</p>
</td></tr></table></body></html>`;
  return { subject, text, html };
}

export async function onRequestPost({ request, env }) {
  if (!env.BREVO_API_KEY || !env.BREVO_LIST_ID || !env.MAIL_ADDRESS) return reply(503, false);
  const origin = request.headers.get("Origin");
  if (origin !== new URL(request.url).origin) return reply(403, false);
  const raw = await request.text();
  if (raw.length > 2000) return reply(413, false);
  let person;
  try { person = readBody(JSON.parse(raw)); } catch { person = null; }
  if (!person) return reply(400, false);
  const r = score(person.answers);
  const send = (path, body) => fetch(`https://api.brevo.com/v3/${path}`, {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const mail = resultsEmail(person.name, r, env.MAIL_ADDRESS);
  const sent = await send("smtp/email", {
    sender: { name: "Shelbie Knight", email: "shelbie@knightvzn.ai" },
    replyTo: { name: "Shelbie Knight", email: "shelbie@knightvzn.ai" },
    to: [{ email: person.email, name: person.name }],
    subject: mail.subject, htmlContent: mail.html, textContent: mail.text, tags: ["mini-audit-results"],
  });
  if (!sent.ok) {
    console.error("Results email failed", sent.status);
    return reply(502, false);
  }
  // Follow-ups go only to people who didn't opt out, in the United States (other countries
  // want people to opt in first), and only when there is a fix to follow up on
  if (!person.marketing || request.cf?.country !== "US") return reply(200, true);
  const added = await send("contacts", {
    email: person.email, updateEnabled: true,
    attributes: { FIRSTNAME: person.name === "there" ? "" : person.name, SCORE: String(r.overall), LEAK: r.leakTitle, FIRST_FIX: r.fix, SECOND_FIX: r.fix2, SOURCE: person.source },
    ...(r.fix ? { listIds: [Number(env.BREVO_LIST_ID)] } : {}),
  });
  if (!added.ok) console.error("Contact was not saved", added.status);
  return reply(200, true);
}
