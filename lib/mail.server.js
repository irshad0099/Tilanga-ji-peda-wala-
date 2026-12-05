// Transactional email through Resend (https://resend.com) — server-only.
// Needs RESEND_API_KEY and MAIL_FROM (e.g. "Tilangaji <noreply@tilangaji.com>",
// on a domain verified in Resend). Without them, email features stay off.

export function isMailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export async function sendMail({ to, subject, html, text }) {
  if (!isMailConfigured()) throw new Error("Email is not configured");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, html, text }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend ${res.status}: ${detail.slice(0, 200)}`);
  }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function resetPasswordEmail({ name, link, minutes }) {
  const first = String(name || "").split(" ")[0] || "ji";
  return {
    subject: "Tilangaji — naya password banaiye",
    text: `Namaste ${first},\n\nTilangaji website ka naya password banane ke liye ye link kholiye (${minutes} minute tak chalega):\n${link}\n\nAgar aapne ye nahi maanga tha to is email ko chhod dijiye — aapka password nahi badlega.\n\nTilanga Ji Ka Mashahur Peda Dukan, Sakaddi`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;background:#FFF9EC;border-radius:16px;color:#2b2b2b">
  <h2 style="color:#2F4A1D;margin:0 0 12px">Namaste ${esc(first)},</h2>
  <p>Tilangaji website ka naya password banane ke liye neeche ka button dabaiye. Ye link <b>${minutes} minute</b> tak chalega.</p>
  <p style="text-align:center;margin:28px 0"><a href="${esc(link)}" style="background:#3D5A1C;color:#fff;padding:14px 26px;border-radius:10px;text-decoration:none;font-weight:bold">Naya password banaiye</a></p>
  <p style="font-size:13px;color:#666">Button na chale to ye link copy karke browser mein kholiye:<br><span style="word-break:break-all">${esc(link)}</span></p>
  <p style="font-size:13px;color:#666">Agar aapne ye nahi maanga tha to is email ko chhod dijiye — aapka password nahi badlega.</p>
  <p style="font-size:13px;color:#2F4A1D;margin-top:24px">Tilanga Ji Ka Mashahur Peda Dukan, Sakaddi</p>
</div>`,
  };
}
