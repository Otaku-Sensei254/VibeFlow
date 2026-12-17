import { useState } from "react";
import { adminApi } from "../../utils/api";
import { motion } from "framer-motion";

const STATES = {
  IDLE: "idle",
  SENDING: "sending",
  SUCCESS: "success",
  ERROR: "error",
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTodayDate() {
  return new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatMultilineHtml(value) {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function normalizeUrl(url, fallback = "https://vibe-flow-snmr.vercel.app") {
  const trimmed = String(url ?? "").trim();
  if (!trimmed) return fallback;
  if (/^\{[^}]+\}$/.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function calloutBox({ bg = "#f8fafc", border = "#e2e8f0", accent = null, title, titleColor = "#0f172a", contentHtml, marginBottom = "18px" }) {
  const borderLeft = accent ? `border-left:3px solid ${accent};` : "";
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin:0 0 ${marginBottom} 0;background-color:${bg};border:1px solid ${border};${borderLeft}border-radius:12px;">
  <tr>
    <td class="vf-email-box" style="padding:18px 22px;word-break:break-word;overflow-wrap:anywhere;">
      ${title ? `<p style="margin:0 0 10px 0;font-weight:700;color:${titleColor};font-size:12px;text-transform:uppercase;letter-spacing:0.06em;">${title}</p>` : ""}
      ${contentHtml}
    </td>
  </tr>
</table>`;
}

// Unified table-based responsive email shell matching ZCHAT UserNotifier.
function wrapEmail({ badge, title, subtitle, mainHtml, ctaText, ctaUrl, footerNote }) {
  return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%;background-color:#f1f5f9;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <tr>
    <td align="center" class="vf-email-gutter" style="padding:28px 14px;">
      <!--[if (gte mso 9)|(IE)]>
      <table align="center" border="0" cellspacing="0" cellpadding="0" width="600">
      <tr>
      <td align="center" valign="top" width="600">
      <![endif]-->
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;width:100%;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
        <!-- Top Brand Strip -->
        <tr>
          <td style="height:4px;line-height:4px;font-size:4px;background-color:#06b6d4;background-image:linear-gradient(90deg,#06b6d4 0%,#3b82f6 50%,#9333ea 100%);">&nbsp;</td>
        </tr>
        <!-- Header -->
        <tr>
          <td class="vf-email-header" style="padding:22px 32px;border-bottom:1px solid #f1f5f9;background-color:#ffffff;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
              <tr>
                <td valign="middle" style="font-size:18px;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">
                  VIBE<span style="color:#0891b2;">FLOW</span>
                </td>
                <td valign="middle" align="right">
                  <span style="font-size:11px;font-weight:700;color:#0e7490;background-color:#ecfeff;border:1px solid #a5f3fc;padding:4px 11px;border-radius:9999px;text-transform:uppercase;letter-spacing:0.05em;display:inline-block;white-space:nowrap;">
                    ${badge}
                  </span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <!-- Main Content -->
        <tr>
          <td class="vf-email-body" style="padding:30px 32px 28px 32px;text-align:left;word-break:break-word;overflow-wrap:anywhere;">
            <h1 class="vf-email-title" style="margin:0 0 10px 0;font-size:23px;font-weight:800;color:#0f172a;letter-spacing:-0.02em;line-height:1.28;word-break:break-word;">
              ${title}
            </h1>
            <p style="margin:0 0 22px 0;font-size:15px;color:#64748b;line-height:1.6;">
              ${subtitle}
            </p>
            <div style="font-size:15px;line-height:1.65;color:#334155;">
              ${mainHtml}
            </div>
            ${ctaUrl ? `
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top:26px;">
              <tr>
                <td align="left">
                  <table role="presentation" border="0" cellpadding="0" cellspacing="0">
                    <tr>
                      <td align="center" bgcolor="#0891b2" style="border-radius:10px;background-color:#0891b2;background-image:linear-gradient(90deg,#06b6d4 0%,#3b82f6 55%,#7c3aed 100%);">
                        <a href="${ctaUrl}" target="_blank" rel="noopener noreferrer" class="vf-email-cta" style="font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;padding:13px 28px;border-radius:10px;display:inline-block;letter-spacing:0.01em;">
                          ${ctaText} &rarr;
                        </a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>` : ""}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td class="vf-email-footer" style="padding:22px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.6;text-align:center;">
            <p style="margin:0 0 6px 0;font-weight:700;color:#334155;">{{sender_name}}</p>
            <p style="margin:0 0 10px 0;">${footerNote || "You received this email because you are a registered member of VibeFlow."}</p>
            <div style="font-size:11px;color:#94a3b8;">
              <a href="https://vibe-flow-snmr.vercel.app" target="_blank" rel="noopener noreferrer" style="color:#64748b;text-decoration:underline;">VibeFlow</a> &bull;
              <a href="https://vibe-flow-snmr.vercel.app/settings" target="_blank" rel="noopener noreferrer" style="color:#64748b;text-decoration:underline;">Preferences</a> &bull;
              <a href="https://vibe-flow-snmr.vercel.app/terms" target="_blank" rel="noopener noreferrer" style="color:#64748b;text-decoration:underline;">Terms</a>
            </div>
          </td>
        </tr>
      </table>
      <!--[if (gte mso 9)|(IE)]>
      </td>
      </tr>
      </table>
      <![endif]-->
    </td>
  </tr>
</table>`;
}

function buildIframeDocument(fragmentHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body, table, td, p, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    img { max-width: 100%; border: 0; }
    @media only screen and (max-width: 620px) {
      .vf-email-gutter { padding: 14px 10px !important; }
      .vf-email-header { padding: 20px 18px !important; }
      .vf-email-body { padding: 24px 18px !important; }
      .vf-email-footer { padding: 18px 18px !important; }
      .vf-email-box { padding: 16px 16px !important; }
      .vf-email-title { font-size: 20px !important; line-height: 1.3 !important; }
      .vf-email-cta { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;">${fragmentHtml}</body>
</html>`;
}

const TEMPLATES = {
  announcement: {
    name: "Product Announcement",
    description: "Launch new features and updates with high visual polish",
    icon: "🎉",
    subject: "🎉 New Update: {title}",
    body: wrapEmail({
      badge: "Product Update",
      title: "{title}",
      subtitle: "Hi {{username}}, we're excited to introduce our latest enhancements to your creative flow.",
      mainHtml: `<p style="margin:0 0 18px 0;color:#334155;">{description}</p>
${calloutBox({
  title: "What's New",
  accent: "#06b6d4",
  contentHtml: `<div style="font-size:14px;color:#475569;line-height:1.75;">{bullets}</div>`,
})}
<p style="margin:0;font-size:14px;color:#64748b;">Head over to VibeFlow to start using these updates right away.</p>`,
      ctaText: "Explore Now",
      ctaUrl: "{cta_link}",
    }),
  },
  newsletter: {
    name: "Weekly Digest",
    description: "Regular newsletter with highlights and creator spotlights",
    icon: "📰",
    subject: "📰 VibeFlow Weekly — {date}",
    body: wrapEmail({
      badge: "Weekly Digest",
      title: "VibeFlow Weekly Digest — {date}",
      subtitle: "Hi {{username}}, here's a handpicked curation of what's happening across the community this week.",
      mainHtml: `${calloutBox({
        title: "🔥 This Week's Highlights",
        accent: "#06b6d4",
        contentHtml: `<div style="font-size:14px;color:#475569;line-height:1.75;">{highlights}</div>`,
      })}
${calloutBox({
  title: "🌟 Community Spotlight",
  contentHtml: `<div style="font-size:14px;color:#475569;line-height:1.7;">{spotlight}</div>`,
})}
${calloutBox({
  bg: "#ecfeff",
  border: "#a5f3fc",
  title: "💡 Creator Tip",
  titleColor: "#0e7490",
  marginBottom: "0",
  contentHtml: `<p style="margin:0;font-size:14px;color:#155e75;line-height:1.6;">{tip}</p>`,
})}`,
      ctaText: "Read on VibeFlow",
      ctaUrl: "{blog_link}",
    }),
  },
  welcome: {
    name: "Welcome Series",
    description: "Warm welcome sequence for newly registered members",
    icon: "👋",
    subject: "👋 Welcome to VibeFlow, {{username}}!",
    body: wrapEmail({
      badge: "Welcome",
      title: "Welcome to VibeFlow, {{username}}!",
      subtitle: "We're thrilled to have you join our growing ecosystem of creators and builders.",
      mainHtml: `${calloutBox({
        title: "🚀 4 Ways to Get Started",
        accent: "#06b6d4",
        contentHtml: `<ol style="margin:0;padding-left:20px;font-size:14px;color:#475569;line-height:1.85;">
  <li><strong>Complete your profile:</strong> Add an avatar and creative bio</li>
  <li><strong>Explore the Currents:</strong> Discover audio clips and fresh ideas</li>
  <li><strong>Create your first post:</strong> Share your thoughts with the feed</li>
  <li><strong>Drop a Drift:</strong> Leave an ephemeral vibe note for others</li>
</ol>`,
      })}
${calloutBox({
  bg: "#ecfeff",
  border: "#a5f3fc",
  marginBottom: "0",
  contentHtml: `<p style="margin:0;font-size:13px;color:#155e75;line-height:1.6;"><strong>Pro Tip:</strong> Use topic tags like #design or #tech to help like-minded creators discover your posts.</p>`,
})}`,
      ctaText: "Jump into Your Feed",
      ctaUrl: "https://vibe-flow-snmr.vercel.app/feed",
    }),
  },
  maintenance: {
    name: "Maintenance Notice",
    description: "System updates, scheduled maintenance, and downtime",
    icon: "⚙️",
    subject: "⚙️ Scheduled Maintenance: {date}",
    body: wrapEmail({
      badge: "Maintenance",
      title: "Scheduled Maintenance Notice",
      subtitle: "Hi {{username}}, we wanted to give you advance notice regarding upcoming infrastructure maintenance.",
      mainHtml: `${calloutBox({
        bg: "#fefce8",
        border: "#fde047",
        accent: "#eab308",
        contentHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:14px;color:#713f12;line-height:1.75;width:100%;">
  <tr><td valign="top" style="font-weight:700;padding:3px 12px 3px 0;white-space:nowrap;">When:</td><td valign="top" style="padding:3px 0;">{date} at {time} UTC</td></tr>
  <tr><td valign="top" style="font-weight:700;padding:3px 12px 3px 0;white-space:nowrap;">Duration:</td><td valign="top" style="padding:3px 0;">~{duration}</td></tr>
  <tr><td valign="top" style="font-weight:700;padding:3px 12px 3px 0;white-space:nowrap;">Impact:</td><td valign="top" style="padding:3px 0;">{impact}</td></tr>
</table>`,
      })}
<p style="margin:0 0 12px 0;font-size:14px;line-height:1.65;color:#334155;">During this maintenance window, background tasks and indexing may cause brief service interruptions.</p>
<p style="margin:0;font-size:14px;color:#64748b;line-height:1.65;">We appreciate your patience while we work to keep VibeFlow fast and reliable.</p>`,
      ctaText: "Check Service Status",
      ctaUrl: "https://vibe-flow-snmr.vercel.app",
    }),
  },
  reengagement: {
    name: "Re-engagement",
    description: "Friendly check-in with inactive users and comeback perks",
    icon: "✨",
    subject: "We miss you on VibeFlow, {{username}} 👋",
    body: wrapEmail({
      badge: "We Miss You",
      title: "It's been a while, {{username}}!",
      subtitle: "Things have been moving quickly on VibeFlow and we'd love to see you back.",
      mainHtml: `${calloutBox({
        title: "✨ What You Missed",
        accent: "#6366f1",
        contentHtml: `<div style="font-size:14px;color:#475569;line-height:1.75;">{new_features}</div>
<p style="margin:12px 0 0 0;font-size:13px;color:#64748b;"><strong>Community Milestone:</strong> {community_milestone}</p>`,
      })}
${calloutBox({
  bg: "#fefce8",
  border: "#fde047",
  marginBottom: "0",
  contentHtml: `<p style="margin:0;font-size:13px;color:#713f12;line-height:1.6;"><strong>Welcome Back Perk:</strong> {incentive}</p>`,
})}`,
      ctaText: "Return to VibeFlow",
      ctaUrl: "{return_link}",
    }),
  },
  custom: {
    name: "Custom HTML",
    description: "Write or paste raw HTML code directly",
    icon: "✏️",
    subject: "{title}",
    body: wrapEmail({
      badge: "Notice",
      title: "{title}",
      subtitle: "Hi {{username}}, here is an update from the team.",
      mainHtml: `<p style="margin:0;">{description}</p>`,
      ctaText: "Visit Platform",
      ctaUrl: "{cta_link}",
    }),
  },
};

const MULTILINE_VARS = new Set([
  "bullets",
  "highlights",
  "description",
  "new_features",
  "spotlight",
]);

function extractTemplateVars(template) {
  if (!template) return [];
  const combined = `${template.subject || ""} ${template.body || ""}`.replace(
    /\{\{[^}]+\}\}/g,
    ""
  );
  const matches = combined.match(/\{([a-zA-Z0-9_]+)\}/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1, -1)))).filter(
    (v) => v !== "username" && v !== "email" && v !== "sender_name"
  );
}

export default function AdminCommunicationsHub() {
  const [formData, setFormData] = useState({
    subject: TEMPLATES.announcement.subject,
    body: TEMPLATES.announcement.body,
    sender_name: "",
    template: "announcement",
    title: "VibeFlow 2.0 Studio Upgrade",
    description:
      "We have released an extensive redesign with faster feeds, upgraded live streams, and sleek dark mode surfaces.",
    bullets:
      "• Ultra-fast sticky feed navigation\n• Redesigned editorial post detail pages\n• Enhanced real-time chat with presence & message skins",
    cta_link: "https://vibe-flow-snmr.vercel.app/feed",
    date: formatTodayDate(),
    highlights:
      "• New Creator Studio for crafting posts with live previews\n• Upgraded Currents & continuous audio controls\n• Responsive profile & search experiences",
    spotlight:
      "Shoutout to all the creators publishing daily posts, Currents, and audio tracks in VibeFlow Studio!",
    tip: "Tag your posts with #design or #tech to help like-minded creators discover your work.",
    blog_link: "https://vibe-flow-snmr.vercel.app/feed",
    time: "02:00",
    duration: "45 minutes",
    impact: "Brief intermittent lag during database indexing",
    new_features:
      "• Redesigned Creator Studio & live post preview\n• Background audio selection & playback controls\n• Improved media carousel alignment",
    community_milestone: "Growing creator conversations every day on VibeFlow",
    return_link: "https://vibe-flow-snmr.vercel.app/feed",
    incentive: "Jump back in to explore the latest Creator Studio tools",
  });

  const [state, setState] = useState(STATES.IDLE);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [previewTab, setPreviewTab] = useState("preview"); // "preview" | "code"
  const [previewViewport, setPreviewViewport] = useState("desktop"); // "desktop" | "mobile"

  const [verificationState, setVerificationState] = useState(STATES.IDLE);
  const [verificationResult, setVerificationResult] = useState(null);
  const [verificationError, setVerificationError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const applyTemplate = (templateKey) => {
    const template = TEMPLATES[templateKey];
    if (!template) return;

    setFormData((prev) => ({
      ...prev,
      template: templateKey,
      subject: template.subject || prev.subject,
      body: template.body || prev.body,
    }));
  };

  const resolvedSenderName = formData.sender_name.trim() || "VibeFlow Team";

  // Populates template placeholders across BOTH subject & body.
  // For sending (`forPreview: false`), leaves `{{username}}` intact so the
  // Elixir mailer injects each recipient's actual username & email.
  const populateTemplate = (raw, { isHtml = false, forPreview = false } = {}) => {
    if (!raw) return "";

    const fmt = (val, multiline = false) => {
      if (!isHtml) return String(val ?? "");
      return multiline ? formatMultilineHtml(val) : escapeHtml(val);
    };

    const resolvedDate = formData.date.trim() || formatTodayDate();

    let output = raw
      .replace(/\{title\}/g, fmt(formData.title || "Latest Update"))
      .replace(/\{description\}/g, fmt(formData.description || "", true))
      .replace(/\{bullets\}/g, fmt(formData.bullets || "", true))
      .replace(
        /\{cta_link\}/g,
        isHtml
          ? escapeHtml(normalizeUrl(formData.cta_link))
          : normalizeUrl(formData.cta_link)
      )
      .replace(/\{date\}/g, fmt(resolvedDate))
      .replace(/\{highlights\}/g, fmt(formData.highlights || "", true))
      .replace(/\{spotlight\}/g, fmt(formData.spotlight || "", true))
      .replace(/\{tip\}/g, fmt(formData.tip || "", true))
      .replace(
        /\{blog_link\}/g,
        isHtml
          ? escapeHtml(normalizeUrl(formData.blog_link))
          : normalizeUrl(formData.blog_link)
      )
      .replace(/\{time\}/g, fmt(formData.time || "00:00"))
      .replace(/\{duration\}/g, fmt(formData.duration || "30 minutes"))
      .replace(/\{impact\}/g, fmt(formData.impact || "Minimal disruption"))
      .replace(/\{new_features\}/g, fmt(formData.new_features || "", true))
      .replace(
        /\{community_milestone\}/g,
        fmt(formData.community_milestone || "")
      )
      .replace(
        /\{return_link\}/g,
        isHtml
          ? escapeHtml(normalizeUrl(formData.return_link))
          : normalizeUrl(formData.return_link)
      )
      .replace(/\{incentive\}/g, fmt(formData.incentive || ""))
      .replace(/\{\{sender_name\}\}|\{sender_name\}/g, fmt(resolvedSenderName));

    if (forPreview) {
      output = output
        .replace(/\{\{username\}\}|\{username\}/g, fmt("Alex"))
        .replace(/\{\{email\}\}|\{email\}/g, fmt("alex@creator.io"));
    }

    return output;
  };

  const previewSubject = populateTemplate(formData.subject, {
    isHtml: false,
    forPreview: true,
  });
  const previewBody = populateTemplate(formData.body, {
    isHtml: true,
    forPreview: true,
  });

  const handleSendVerificationReminders = async () => {
    setVerificationState(STATES.SENDING);
    setVerificationError(null);
    setVerificationResult(null);

    try {
      const data = await adminApi.sendVerificationReminders({
        sender_name: resolvedSenderName,
      });
      setVerificationResult(data);
      setVerificationState(STATES.SUCCESS);
    } catch (err) {
      setVerificationError(
        err.response?.data?.error ||
          err.message ||
          "Failed to send verification reminders. Please try again."
      );
      setVerificationState(STATES.ERROR);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setState(STATES.SENDING);
    setError(null);
    setResult(null);

    // Keep {{username}} and {{email}} unreplaced so the backend injects
    // each recipient's real username/email individually.
    const finalSubject = populateTemplate(formData.subject, {
      isHtml: false,
      forPreview: false,
    });
    const finalBody = populateTemplate(formData.body, {
      isHtml: true,
      forPreview: false,
    });

    try {
      const data = await adminApi.sendBroadcastEmail({
        subject: finalSubject,
        body: finalBody,
        sender_name: resolvedSenderName,
      });
      setResult(data);
      setState(STATES.SUCCESS);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Failed to send broadcast email. Please try again."
      );
      setState(STATES.ERROR);
    }
  };

  const isLoading = state === STATES.SENDING;
  const currentTemplate = TEMPLATES[formData.template];
  const activeVars = extractTemplateVars(currentTemplate);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="rounded-2xl border border-gray-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 lg:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">
              Communications Hub
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Design and dispatch responsive, personalized emails tailored to each recipient.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tide-50 dark:bg-tide-900/30 text-tide-700 dark:text-tide-300 text-xs font-semibold self-start sm:self-auto border border-tide-200/60 dark:border-tide-800/40">
            <span className="w-2 h-2 rounded-full bg-tide-500 animate-pulse" />
            Live Broadcast Ready
          </div>
        </div>
      </div>

      {/* Template Selector */}
      <div className="rounded-2xl border border-gray-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
              Email Template
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Select a pre-designed responsive template or customize HTML directly.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(TEMPLATES).map(([key, template]) => {
            const isSelected = formData.template === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyTemplate(key)}
                className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  isSelected
                    ? "border-tide-500 bg-tide-50/70 dark:bg-tide-900/20 ring-1 ring-tide-500"
                    : "border-gray-200/80 dark:border-zinc-800 hover:border-gray-300 dark:hover:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900"
                }`}
              >
                <div>
                  <div className="text-2xl mb-1.5">{template.icon}</div>
                  <div className="font-bold text-xs text-gray-900 dark:text-gray-100 line-clamp-1">
                    {template.name}
                  </div>
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-2 line-clamp-2 leading-tight">
                  {template.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Template Variables */}
      {activeVars.length > 0 && (
        <div className="rounded-2xl border border-gray-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-100 dark:border-zinc-800">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                Template Variables
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Populate exact titles, dates, and details across subject & body. Recipients receive their own <code className="text-tide-600 dark:text-tide-400">{"{{username}}"}</code>.
              </p>
            </div>
            <span className="text-xs text-tide-700 dark:text-tide-300 bg-tide-50 dark:bg-tide-900/30 border border-tide-200/60 dark:border-tide-800/40 px-2.5 py-1 rounded-full font-medium">
              Live Preview Linked
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeVars.map((varName) => {
              const isMultiLine = MULTILINE_VARS.has(varName);
              return (
                <div key={varName} className={isMultiLine ? "md:col-span-2" : ""}>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 capitalize">
                      {varName.replace(/_/g, " ")}
                    </label>
                    {varName === "date" && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, date: formatTodayDate() }))
                        }
                        className="text-[11px] font-medium text-tide-600 dark:text-tide-400 hover:underline"
                      >
                        Use today ({formatTodayDate()})
                      </button>
                    )}
                  </div>
                  {isMultiLine ? (
                    <textarea
                      name={varName}
                      value={formData[varName] || ""}
                      onChange={handleChange}
                      rows={3}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/60 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-tide-500 outline-none resize-y"
                      placeholder={`Enter ${varName.replace(/_/g, " ")}`}
                    />
                  ) : (
                    <input
                      type="text"
                      name={varName}
                      value={formData[varName] || ""}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-800/60 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-tide-500 outline-none"
                      placeholder={`Enter ${varName.replace(/_/g, " ")}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Broadcast Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-gray-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Email Subject
              </label>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                required
                disabled={isLoading}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-tide-500 outline-none disabled:opacity-50"
                placeholder="Enter subject line"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Sender Name
              </label>
              <input
                type="text"
                name="sender_name"
                value={formData.sender_name}
                onChange={handleChange}
                disabled={isLoading}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-tide-500 outline-none disabled:opacity-50"
                placeholder="VibeFlow Team (default)"
              />
            </div>
          </div>

          {/* Email Preview & Code Toggle */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Email Template Layout
              </label>
              <div className="flex items-center gap-2">
                {previewTab === "preview" && (
                  <div className="flex items-center gap-1 bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport("desktop")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                        previewViewport === "desktop"
                          ? "bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-sm"
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport("mobile")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                        previewViewport === "mobile"
                          ? "bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-sm"
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      Mobile
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1 bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("preview")}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      previewTab === "preview"
                        ? "bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-sm"
                        : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                    }`}
                  >
                    Interactive Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("code")}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      previewTab === "code"
                        ? "bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-sm"
                        : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                    }`}
                  >
                    HTML Source Code
                  </button>
                </div>
              </div>
            </div>

            {previewTab === "preview" ? (
              <div className="rounded-2xl border border-gray-200/80 dark:border-zinc-800 overflow-hidden bg-slate-100 dark:bg-zinc-950">
                {/* Simulated Email Envelope Bar */}
                <div className="px-4 py-3 bg-white dark:bg-zinc-900 border-b border-gray-200/80 dark:border-zinc-800 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-400 dark:text-zinc-500 w-14">From:</span>
                    <span className="text-gray-800 dark:text-gray-200 font-medium">
                      {resolvedSenderName} &lt;vibeflowtech@gmail.com&gt;
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-400 dark:text-zinc-500 w-14">To:</span>
                    <span className="text-gray-800 dark:text-gray-200">
                      Alex &lt;alex@creator.io&gt; <span className="text-gray-400">(sample recipient)</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-400 dark:text-zinc-500 w-14">Subject:</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {previewSubject}
                    </span>
                  </div>
                </div>

                {/* Isolated Responsive Email Viewport */}
                <div className="p-3 sm:p-6 flex justify-center bg-slate-100 dark:bg-zinc-950">
                  <iframe
                    title="Broadcast email preview"
                    srcDoc={buildIframeDocument(previewBody)}
                    className={`border border-gray-200 dark:border-zinc-800 rounded-xl bg-[#f1f5f9] transition-all duration-200 ${
                      previewViewport === "mobile"
                        ? "w-[375px] max-w-full h-[640px]"
                        : "w-full h-[620px]"
                    }`}
                  />
                </div>
              </div>
            ) : (
              <textarea
                name="body"
                value={formData.body}
                onChange={handleChange}
                required
                disabled={isLoading}
                rows={14}
                className="w-full p-4 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50/70 dark:bg-zinc-900 text-gray-900 dark:text-gray-100 font-mono text-xs focus:ring-2 focus:ring-tide-500 outline-none resize-y"
                placeholder="Enter HTML template with {placeholders}..."
              />
            )}
          </div>

          {/* Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              <code>{"{{username}}"}</code> personalizes automatically for each recipient upon delivery.
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-tide-600 text-white rounded-xl font-bold text-sm hover:bg-tide-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-tide-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Sending Broadcast...</span>
                </>
              ) : (
                <>
                  <span>Send Broadcast Email</span>
                  <span>&rarr;</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Verification Reminders Action Card */}
        <div className="rounded-2xl border border-gray-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Email Verification Reminders
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xl">
                Automatically remind registered users who haven&apos;t verified their email yet. Improves inbox deliverability and security.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSendVerificationReminders}
              disabled={isLoading || verificationState === STATES.SENDING}
              className="inline-flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 shrink-0"
            >
              {verificationState === STATES.SENDING ? "Sending Reminders..." : "Send Verification Reminders"}
            </button>
          </div>

          {verificationState === STATES.SUCCESS && verificationResult && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-3.5 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800/60 rounded-xl text-xs text-green-800 dark:text-green-300 font-medium"
            >
              Verification reminders sent successfully to {verificationResult.sent} of {verificationResult.total} unverified users.
            </motion.div>
          )}

          {verificationState === STATES.ERROR && verificationError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/60 rounded-xl text-xs text-red-800 dark:text-red-300 font-medium"
            >
              {verificationError}
            </motion.div>
          )}
        </div>
      </form>

      {/* Broadcast Result Banners */}
      {state === STATES.SUCCESS && result && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800/60 rounded-2xl text-sm text-green-800 dark:text-green-300 font-semibold"
        >
          Broadcast dispatched! Successfully sent to {result.sent} of {result.total} users.
        </motion.div>
      )}

      {state === STATES.ERROR && error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/60 rounded-2xl text-sm text-red-800 dark:text-red-300 font-semibold"
        >
          {error}
        </motion.div>
      )}
    </div>
  );
}
