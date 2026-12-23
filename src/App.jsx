import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  UploadCloud,
  FileText,
  SlidersHorizontal,
  Download,
  Copy,
  Check,
  Search,
  Trash2,
  Plus,
  RotateCcw,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  AlertCircle,
  CheckCircle2,
  Info,
  ShieldCheck,
  ArrowUpRight,
  Layers,
  Users,
  Edit3,
  Eye,
  Filter,
  Bell,
  Calendar,
  Send,
  Star,
  PanelLeft,
  Activity,
  CheckSquare,
  Terminal,
  Undo2,
  Sliders,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList,
} from 'recharts';

// ============================================================================
// Constants & Shopeers-Inspired Design Tokens
// ============================================================================
const DEFAULT_CATEGORIES = [
  'Product Defects & Faults',
  'Usability & UX Friction',
  'Performance & Reliability',
  'Feature Gaps & Requests',
  'Pricing, Billing & Payments',
  'Onboarding & Access',
  'Support & Documentation',
  'Positive / No Issue',
];

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const SEVERITY_RANK = { Critical: 1, High: 2, Medium: 3, Low: 4 };

// Calibrated Dark-Mode Semantic Severity Tokens (Consistent across Charts, Bars & Badges)
const SEVERITY_STYLES = {
  Critical: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  High: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Medium: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  Low: 'bg-zinc-800 text-zinc-400 border-zinc-700',
};

const SENTIMENT_STYLES = {
  negative: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  mixed: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  neutral: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  positive: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
};

const OWNER_TEAMS = [
  'Unassigned',
  'Product',
  'Engineering',
  'Design / UX',
  'QA / Quality',
  'Operations',
  'Customer Success',
];

const WORKFLOW_STATUSES = ['Draft', 'In Review', 'Approved', 'Assigned'];
const CORTEX_MODELS = ['claude-3-5-sonnet', 'llama3.1-70b', 'mistral-large2'];
const SOURCES = [
  'CSV Upload',
  'App Store',
  'Support Ticket',
  'Customer Survey',
  'Direct Input',
];

const AVAILABLE_WIDGETS = [
  {
    id: 'module_health',
    title: 'Faults by Product Module',
    description: 'Track which product modules accumulate the most customer-reported faults.',
    tag: 'Modules',
    accent: '#3B82F6',
  },
  {
    id: 'sentiment_split',
    title: 'Customer Sentiment Split',
    description: 'Monitor real-time negative, mixed, neutral, and positive review distribution.',
    tag: 'Sentiment',
    accent: '#10B981',
  },
  {
    id: 'pii_security',
    title: 'PII Redaction Audit',
    description: 'Verify customer emails, phone numbers, and names scrubbed before analysis.',
    tag: 'Privacy',
    accent: '#F59E0B',
  },
];

// ============================================================================
// Simulated Snowflake Cortex AI Pipeline Functions
// ============================================================================
function redactPii(text) {
  let cleanText = String(text || '');
  let redactedCount = 0;

  cleanText = cleanText.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    () => {
      redactedCount += 1;
      return '[EMAIL_REDACTED]';
    }
  );

  cleanText = cleanText.replace(
    /(\+?\d{1,3}[\s-]?)?(\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}\b/g,
    (match) => {
      const digits = match.replace(/\D/g, '');
      if (digits.length >= 10) {
        redactedCount += 1;
        return '[PHONE_REDACTED]';
      }
      return match;
    }
  );

  cleanText = cleanText.replace(
    /\b([Mm]y name is|[Cc]ontact|[Rr]each out to|[Cc]all me|[Cc]all|[Cc]alled|[Ee]mail|[Ss]end(?: a)? samples? to|[Ii] am|[Ii]'m)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/g,
    (full, prefix) => {
      redactedCount += 1;
      return `${prefix} [NAME_REDACTED]`;
    }
  );

  return { cleanText, redactedCount };
}

function classifyReview(text, activeCategories, rating = 3) {
  const lower = String(text || '').toLowerCase();
  const available = activeCategories.length > 0 ? activeCategories : DEFAULT_CATEGORIES;

  const customCategories = available.filter((c) => !DEFAULT_CATEGORIES.includes(c));
  for (const customCat of customCategories) {
    const tokens = customCat
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3);
    if (tokens.some((tok) => lower.includes(tok))) {
      return customCat;
    }
  }

  const pickIfAvailable = (target) =>
    available.includes(target) ? target : available[0];

  if (
    [
      'crypto',
      'bit.ly',
      'loving the',
      'great work',
      'love this product',
      'works flawlessly',
      'five stars',
      'no complaints',
    ].some((k) => lower.includes(k)) ||
    (Number(rating) === 5 &&
      !['crash', 'bug', 'error', 'slow', 'charge', 'broken', 'fail', 'issue', 'missing', 'wish'].some(
        (k) => lower.includes(k)
      ))
  ) {
    return pickIfAvailable('Positive / No Issue');
  }

  if (
    [
      'upi',
      'payment',
      'charged',
      'debited',
      'invoice',
      'pricing',
      'billing',
      'refund',
      'subscription',
      'auto-upgraded',
      'tier',
      'gst',
      'plan',
      'card',
    ].some((k) => lower.includes(k))
  ) {
    return pickIfAvailable('Pricing, Billing & Payments');
  }

  if (
    [
      'sso',
      'okta',
      'login',
      'sign in',
      'sign up',
      'onboarding',
      'activation',
      'password',
      '2fa',
      'otp',
      'access denied',
      'invite',
    ].some((k) => lower.includes(k))
  ) {
    return pickIfAvailable('Onboarding & Access');
  }

  if (
    [
      'support',
      'help desk',
      'documentation',
      'docs',
      'agent',
      'ticket reply',
      'no response',
      'unhelpful',
      'manual',
      'guide',
    ].some((k) => lower.includes(k))
  ) {
    return pickIfAvailable('Support & Documentation');
  }

  if (
    [
      'slow',
      'freeze',
      'freezes',
      'froze',
      'lag',
      'timeout',
      'latency',
      'loading',
      'hangs',
      'downtime',
      'sync delay',
      'memory',
    ].some((k) => lower.includes(k))
  ) {
    return pickIfAvailable('Performance & Reliability');
  }

  if (
    [
      'crash',
      '502',
      '500',
      'broken',
      'defect',
      'fault',
      'glitch',
      'corrupt',
      'unusable',
      'dead',
      'bug',
      'blank white',
      'failed',
    ].some((k) => lower.includes(k))
  ) {
    return pickIfAvailable('Product Defects & Faults');
  }

  if (
    [
      'overlap',
      'confusing',
      'resets',
      'navigation',
      'layout',
      'tiny',
      'hard to find',
      'cluttered',
      'ux',
      'ui',
      'filter',
      'button',
      'mobile screen',
    ].some((k) => lower.includes(k))
  ) {
    return pickIfAvailable('Usability & UX Friction');
  }

  if (
    [
      'would love',
      'please add',
      'feature',
      'dark mode',
      'integration',
      'slack',
      'export',
      'bulk',
      'shortcut',
      'role-based',
      'missing',
      'wish',
    ].some((k) => lower.includes(k))
  ) {
    return pickIfAvailable('Feature Gaps & Requests');
  }

  return pickIfAvailable('Usability & UX Friction');
}

function detectSeverity(text, category) {
  if (category === 'Positive / No Issue') return 'Low';
  const lower = String(text || '').toLowerCase();

  if (
    [
      'critical',
      'urgent',
      'crash',
      '502',
      'debited twice',
      'charged twice',
      'charged three',
      'double charge',
      'outage',
      'redirect loop',
      'unusable',
      'blocked',
      'data loss',
      'security',
      'priority zero',
    ].some((k) => lower.includes(k))
  ) {
    return 'Critical';
  }

  if (
    [
      'freeze',
      'freezes',
      'froze',
      'broken',
      'overlap',
      'impossible',
      'resets',
      'stuck',
      'auto-upgraded',
      'rate-limited',
      'no response',
      'refund',
      'blank',
      'failed',
    ].some((k) => lower.includes(k))
  ) {
    return 'High';
  }

  return 'Medium';
}

function detectSentiment(text, rating = 3) {
  const lower = String(text || '').toLowerCase();
  const negWords = [
    'crash', '502', 'freeze', 'froze', 'urgent', 'critical', 'charged', 'debited',
    'broken', 'unusable', 'stuck', 'blank', 'wastes', 'impossible', 'unexpectedly',
    'rate-limited', 'slow', 'lag', 'terrible', 'worst', 'frustrating', 'failed',
    'overlap', 'resets', 'no response', 'confusing', 'error', 'bug',
  ];
  const posWords = [
    'loving', 'love', 'great', 'awesome', 'excellent', 'helpful', 'clean',
    'fast', 'smooth', 'happy', 'flawlessly', 'good', 'useful',
  ];

  const negHits = negWords.filter((w) => lower.includes(w)).length;
  const posHits = posWords.filter((w) => lower.includes(w)).length;

  if (negHits > 0 && posHits > 0) return 'mixed';
  if (negHits > 0 || Number(rating) <= 2) return 'negative';
  if (posHits > 0 || Number(rating) >= 4) return 'positive';
  return 'neutral';
}

function extractChallenge(cleanText, category) {
  if (category === 'Positive / No Issue') return 'No actionable fault reported';
  const firstSentence = String(cleanText || '').split(/[.!?]/)[0].trim();
  if (!firstSentence) return 'Customer-reported friction requiring PM review';
  if (firstSentence.length <= 72) return firstSentence;
  return `${firstSentence.slice(0, 69).trim()}...`;
}

function buildPrdMarkdown(category, severity, linkedReviews, modelName = 'claude-3-5-sonnet') {
  const modules = [...new Set(linkedReviews.map((r) => r.product_or_module))];
  const ownerMap = {
    'Product Defects & Faults': 'Engineering',
    'Usability & UX Friction': 'Design / UX',
    'Performance & Reliability': 'Engineering',
    'Feature Gaps & Requests': 'Product',
    'Pricing, Billing & Payments': 'Operations',
    'Onboarding & Access': 'Engineering',
    'Support & Documentation': 'Customer Success',
  };
  const owner = ownerMap[category] || 'Product';
  const challengesList = linkedReviews
    .slice(0, 6)
    .map(
      (r) =>
        `- **Review #${r.review_id} (${r.product_or_module} · ${r.severity}):** ${r.identified_challenge}`
    )
    .join('\n');

  return `## 1. Problem Statement & Business Impact
Across **${linkedReviews.length} customer review(s)** impacting **${modules.join(', ')}**, customers are encountering recurring **${category}** issues reaching **${severity}** severity. Synthesized using \`${modelName}\`, these friction points directly drive support volume, lower retention, and erode product trust if left unresolved.

## 2. Key Customer Challenges & Faults Identified
${challengesList}

## 3. Target Users & User Stories
- **As an active customer**, I want ${modules[0] || 'core'} workflows to complete reliably without blocking faults or unexpected errors so I can accomplish my goals on the first try.
- **As a team administrator**, I want clear system feedback, predictable recovery states, and transparent controls across ${modules.join(' & ')}.
- **As a Product Manager**, I want structured telemetry on this failure class so regressions are caught before reaching customers.

## 4. Functional & Non-Functional Requirements
1. **Primary Remediation:** Resolve the root causes behind all ${linkedReviews.length} linked ${category.toLowerCase()} reports.
2. **Resilience & Guardrails:** Add defensive validation, idempotent state transitions, and graceful fallback UI states.
3. **Observability:** Instrument error rates, latency, and drop-off funnels for ${modules.join(', ')}.
4. **Cross-Platform QA:** Verify fixes across Desktop Web, iOS, and Android viewports before general rollout.

## 5. Acceptance Criteria
- [ ] All ${linkedReviews.length} customer-reported scenarios pass automated regression and QA verification.
- [ ] Zero Critical/High incidents logged in production for 14 consecutive days post-release.
- [ ] Zero PII exposed in application logs or error telemetry.

## 6. Success Metrics (KPIs)
- **Ticket Deflection:** Reduce ${category.toLowerCase()} support volume by **>= 60%** within 30 days.
- **Customer Sentiment:** Lift affected module CSAT / App Store rating by **+0.6 stars**.
- **Reliability SLA:** Maintain **99.9%** success rate across affected user journeys.

## 7. Recommended Owner Team
**${owner}** — Best positioned to own root-cause engineering, cross-functional coordination, and release validation for **${category}**.`;
}

// ============================================================================
// Multi-Format PRD Export Generators (PDF, Word .doc, HTML, Plain Text, JSON)
// ============================================================================
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInlineHtml(text) {
  let html = escapeHtml(text);
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(
    /`(.*?)`/g,
    '<code style="background:#f1f5f9;padding:2px 5px;border-radius:4px;font-family:monospace;font-size:0.9em;">$1</code>'
  );
  return html;
}

function markdownToHtmlDocument(prd, markdown, linkedEvidence = [], forWord = false) {
  const lines = String(markdown || '').split('\n');
  const bodyParts = [];

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('## ')) {
      bodyParts.push(
        `<h2 style="font-size:16px;color:#0f172a;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-top:22px;margin-bottom:10px;">${renderInlineHtml(
          trimmed.slice(3)
        )}</h2>`
      );
    } else if (trimmed.startsWith('### ')) {
      bodyParts.push(
        `<h3 style="font-size:14px;color:#1e293b;margin-top:14px;margin-bottom:6px;">${renderInlineHtml(
          trimmed.slice(4)
        )}</h3>`
      );
    } else if (trimmed.startsWith('- [x] ') || trimmed.startsWith('- [X] ')) {
      bodyParts.push(
        `<p style="margin:6px 0 6px 14px;color:#475569;text-decoration:line-through;">&#9745; ${renderInlineHtml(
          trimmed.slice(6)
        )}</p>`
      );
    } else if (trimmed.startsWith('- [ ] ')) {
      bodyParts.push(
        `<p style="margin:6px 0 6px 14px;color:#334155;">&#9744; ${renderInlineHtml(
          trimmed.slice(6)
        )}</p>`
      );
    } else if (trimmed.startsWith('- ')) {
      bodyParts.push(
        `<p style="margin:6px 0 6px 14px;color:#334155;">&bull; ${renderInlineHtml(
          trimmed.slice(2)
        )}</p>`
      );
    } else if (/^\d+\.\s/.test(trimmed)) {
      bodyParts.push(
        `<p style="margin:6px 0 6px 14px;color:#334155;">${renderInlineHtml(trimmed)}</p>`
      );
    } else {
      bodyParts.push(
        `<p style="margin:8px 0;color:#334155;line-height:1.6;">${renderInlineHtml(trimmed)}</p>`
      );
    }
  });

  const evidenceHtml =
    linkedEvidence.length > 0
      ? `<h2 style="font-size:16px;color:#0f172a;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-top:26px;margin-bottom:10px;">Appendix: Source Customer Evidence (${linkedEvidence.length})</h2>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px;">
          <thead>
            <tr style="background:#f8fafc;text-align:left;">
              <th style="border:1px solid #cbd5e1;padding:6px 8px;">ID</th>
              <th style="border:1px solid #cbd5e1;padding:6px 8px;">Module</th>
              <th style="border:1px solid #cbd5e1;padding:6px 8px;">Severity</th>
              <th style="border:1px solid #cbd5e1;padding:6px 8px;">Scrubbed Review</th>
            </tr>
          </thead>
          <tbody>
            ${linkedEvidence
              .map(
                (ev) => `<tr>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;font-family:monospace;">#${ev.review_id}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;">${escapeHtml(ev.product_or_module)}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;">${escapeHtml(ev.severity)}</td>
              <td style="border:1px solid #e2e8f0;padding:6px 8px;">${escapeHtml(ev.clean_review)}</td>
            </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '';

  const wordNs = forWord
    ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"'
    : '';

  return `<!DOCTYPE html>
<html${wordNs}>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(prd.title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #1e293b; max-width: 820px; margin: 36px auto; padding: 0 24px; font-size: 13.5px; line-height: 1.6; }
    .meta-grid { width: 100%; border-collapse: collapse; margin: 16px 0 22px 0; font-size: 12px; }
    .meta-grid td { border: 1px solid #e2e8f0; padding: 7px 10px; background: #f8fafc; }
    .meta-label { font-weight: 600; color: #64748b; width: 140px; }
  </style>
</head>
<body>
  <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="28" height="28" style="border-radius:6px;flex-shrink:0;">
      <rect x="0" y="0" width="100" height="100" rx="23" fill="#23419A" />
      <path d="M 0 55 L 22 55 L 55 31 L 80 64 L 100 64" fill="none" stroke="#FFFFFF" stroke-width="6.5" stroke-linejoin="round" />
      <circle cx="22" cy="55" r="14" fill="#FFFFFF" />
      <circle cx="55" cy="31" r="14" fill="#FFFFFF" />
      <circle cx="80" cy="64" r="14" fill="#FFFFFF" />
      <circle cx="22" cy="55" r="8.2" fill="#0D9417" />
      <circle cx="55" cy="31" r="8.2" fill="#0D9417" />
      <circle cx="80" cy="64" r="8.2" fill="#0D9417" />
    </svg>
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;font-weight:600;">SignalPRD &middot; Product Requirements Document</div>
  </div>
  <h1 style="font-size:24px;color:#0f172a;margin:6px 0 12px 0;">${escapeHtml(prd.title)}</h1>
  <table class="meta-grid">
    <tr>
      <td class="meta-label">Problem Category</td>
      <td>${escapeHtml(prd.problem_category)}</td>
      <td class="meta-label">Top Severity</td>
      <td><strong>${escapeHtml(prd.top_severity)}</strong></td>
    </tr>
    <tr>
      <td class="meta-label">Owner Team</td>
      <td>${escapeHtml(prd.owner_team)}</td>
      <td class="meta-label">Workflow Status</td>
      <td>${escapeHtml(prd.status)}</td>
    </tr>
    <tr>
      <td class="meta-label">Affected Modules</td>
      <td>${escapeHtml((prd.affected_areas || []).join(', '))}</td>
      <td class="meta-label">Linked Reviews</td>
      <td>${prd.review_count}</td>
    </tr>
  </table>
  ${bodyParts.join('\n  ')}
  ${evidenceHtml}
</body>
</html>`;
}

function markdownToPlainText(prd, markdown, linkedEvidence = []) {
  const cleanBody = String(markdown || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/^##\s+/gm, '\n=== ')
    .replace(/^###\s+/gm, '\n-- ');

  const header = [
    'SIGNALPRD - PRODUCT REQUIREMENTS DOCUMENT',
    '============================================================',
    `Title:            ${prd.title}`,
    `Category:         ${prd.problem_category}`,
    `Top Severity:     ${prd.top_severity}`,
    `Owner Team:       ${prd.owner_team}`,
    `Workflow Status:  ${prd.status}`,
    `Affected Modules: ${(prd.affected_areas || []).join(', ')}`,
    `Linked Reviews:   ${prd.review_count}`,
    `Updated:          ${prd.updated_at}`,
    '============================================================',
    '',
  ].join('\n');

  const appendix =
    linkedEvidence.length > 0
      ? [
          '',
          '============================================================',
          `APPENDIX: SOURCE CUSTOMER EVIDENCE (${linkedEvidence.length} SCRUBBED REVIEWS)`,
          '============================================================',
          ...linkedEvidence.map(
            (ev) =>
              `[#${ev.review_id} | ${ev.product_or_module} | ${ev.severity}] ${ev.clean_review}`
          ),
        ].join('\n')
      : '';

  return `${header}${cleanBody}\n${appendix}`.trim();
}

// Self-contained PDF 1.4 multi-page generator (zero external dependencies)
function sanitizePdfAscii(str) {
  return String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u20B9/g, 'INR ')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapPdfText(text, maxChars) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function generatePrdPdfBytes(prd, markdown, linkedEvidence = []) {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN_X = 48;
  const TOP_Y = 792;
  const BOTTOM_Y = 58;

  const pages = [[]];
  let currentPage = pages[0];
  let y = TOP_Y;

  const ensureSpace = (neededHeight) => {
    if (y - neededHeight < BOTTOM_Y) {
      currentPage = [];
      pages.push(currentPage);
      y = TOP_Y;
    }
  };

  const drawText = (text, opts = {}) => {
    const {
      x = MARGIN_X,
      font = 'F1',
      size = 10,
      color = '0.18 0.20 0.24',
      lineHeight = 14.5,
      maxChars = 84,
    } = opts;
    const wrapped = wrapPdfText(text, maxChars);
    for (const ln of wrapped) {
      ensureSpace(lineHeight);
      currentPage.push(
        `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y.toFixed(1)} Tm (${sanitizePdfAscii(
          ln
        )}) Tj ET`
      );
      y -= lineHeight;
    }
  };

  const drawRule = (color = '0.82 0.84 0.88') => {
    ensureSpace(12);
    currentPage.push(
      `${color} RG 0.7 w ${MARGIN_X} ${(y + 4).toFixed(1)} m ${PAGE_W - MARGIN_X} ${(
        y + 4
      ).toFixed(1)} l S`
    );
    y -= 10;
  };

  // Header
  drawText('SIGNALPRD - PRODUCT REQUIREMENTS DOCUMENT', {
    font: 'F2',
    size: 8.5,
    color: '0.42 0.46 0.52',
    lineHeight: 13,
  });
  drawText(prd.title, {
    font: 'F2',
    size: 16.5,
    color: '0.06 0.08 0.12',
    lineHeight: 22,
    maxChars: 52,
  });
  y -= 2;
  drawText(
    `Severity: ${prd.top_severity}  |  Owner: ${prd.owner_team}  |  Status: ${prd.status}  |  Reviews: ${prd.review_count}`,
    { font: 'F1', size: 9.2, color: '0.35 0.38 0.44', lineHeight: 13.5, maxChars: 92 }
  );
  drawText(
    `Affected Modules: ${(prd.affected_areas || []).join(', ')}  |  Updated: ${prd.updated_at}`,
    { font: 'F1', size: 9.2, color: '0.35 0.38 0.44', lineHeight: 14, maxChars: 92 }
  );
  y -= 4;
  drawRule();

  // Body lines from Markdown
  const mdLines = String(markdown || '').split('\n');
  for (const rawLine of mdLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y -= 5;
      continue;
    }
    const stripped = trimmed.replace(/\*\*(.*?)\*\*/g, '$1').replace(/`(.*?)`/g, '$1');

    if (stripped.startsWith('## ')) {
      y -= 6;
      ensureSpace(26);
      drawText(stripped.slice(3), {
        font: 'F2',
        size: 12,
        color: '0.07 0.09 0.14',
        lineHeight: 17,
        maxChars: 68,
      });
      drawRule('0.88 0.90 0.93');
    } else if (stripped.startsWith('### ')) {
      y -= 3;
      drawText(stripped.slice(4), {
        font: 'F2',
        size: 10.5,
        color: '0.14 0.16 0.22',
        lineHeight: 15,
        maxChars: 76,
      });
    } else if (stripped.startsWith('- [x] ') || stripped.startsWith('- [X] ')) {
      drawText(`[x] ${stripped.slice(6)}`, {
        x: MARGIN_X + 10,
        font: 'F1',
        size: 9.8,
        color: '0.28 0.32 0.38',
        lineHeight: 14,
        maxChars: 80,
      });
    } else if (stripped.startsWith('- [ ] ')) {
      drawText(`[ ] ${stripped.slice(6)}`, {
        x: MARGIN_X + 10,
        font: 'F1',
        size: 9.8,
        color: '0.18 0.20 0.24',
        lineHeight: 14,
        maxChars: 80,
      });
    } else if (stripped.startsWith('- ')) {
      drawText(`- ${stripped.slice(2)}`, {
        x: MARGIN_X + 10,
        font: 'F1',
        size: 9.8,
        color: '0.18 0.20 0.24',
        lineHeight: 14,
        maxChars: 80,
      });
    } else if (/^\d+\.\s/.test(stripped)) {
      drawText(stripped, {
        x: MARGIN_X + 10,
        font: 'F1',
        size: 9.8,
        color: '0.18 0.20 0.24',
        lineHeight: 14,
        maxChars: 80,
      });
    } else {
      drawText(stripped, {
        font: 'F1',
        size: 10,
        color: '0.18 0.20 0.24',
        lineHeight: 14.5,
        maxChars: 84,
      });
    }
  }

  // Appendix: Source Evidence
  if (linkedEvidence.length > 0) {
    y -= 10;
    ensureSpace(34);
    drawText(`Appendix: Source Customer Evidence (${linkedEvidence.length} Scrubbed Reviews)`, {
      font: 'F2',
      size: 11.5,
      color: '0.07 0.09 0.14',
      lineHeight: 16,
      maxChars: 70,
    });
    drawRule('0.88 0.90 0.93');
    linkedEvidence.forEach((ev) => {
      drawText(`[#${ev.review_id} | ${ev.product_or_module} | ${ev.severity}] ${ev.clean_review}`, {
        x: MARGIN_X + 6,
        font: 'F1',
        size: 9.2,
        color: '0.26 0.29 0.35',
        lineHeight: 13.5,
        maxChars: 86,
      });
      y -= 3;
    });
  }

  // Add page footers
  const totalPages = pages.length;
  pages.forEach((cmds, idx) => {
    const footer = `SignalPRD  |  ${prd.problem_category}  |  Page ${idx + 1} of ${totalPages}`;
    cmds.push(
      `BT /F1 8.5 Tf 0.50 0.53 0.58 rg 1 0 0 1 ${MARGIN_X} 28 Tm (${sanitizePdfAscii(
        footer
      )}) Tj ET`
    );
  });

  // Assemble PDF 1.4 objects with exact byte offsets
  const encoder = new TextEncoder();
  const pageObjIds = pages.map((_, idx) => 6 + idx * 2);
  const objects = [];

  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(
    `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${
      pages.length
    } >>`
  );
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  pages.forEach((cmds, idx) => {
    const streamData = cmds.join('\n');
    const streamLen = encoder.encode(streamData).length;
    const contentObjId = 5 + idx * 2;
    objects.push(`<< /Length ${streamLen} >>\nstream\n${streamData}\nendstream`);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
  });

  const chunks = [];
  let byteOffset = 0;
  const pushStr = (s) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  pushStr('%PDF-1.4\n');
  const offsets = [0];
  objects.forEach((body, idx) => {
    offsets.push(byteOffset);
    pushStr(`${idx + 1} 0 obj\n${body}\nendobj\n`);
  });

  const xrefOffset = byteOffset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const result = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    result.set(c, pos);
    pos += c.length;
  }
  return result;
}

// ============================================================================
// Bulletproof RFC-4180 CSV Parser
// ============================================================================
function detectDelimiter(sampleText) {
  const firstLine = sampleText.split(/\r\n|\n|\r/)[0] || '';
  const candidates = [',', ';', '\t'];
  let best = ',';
  let bestCount = -1;

  for (const delim of candidates) {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (!inQuotes && ch === delim) count++;
    }
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return bestCount > 0 ? best : ',';
}

function parseRawCsvRows(rawText) {
  const csvText = String(rawText || '')
    .replace(/^\uFEFF/, '')
    .replace(/\u0000/g, '');
  if (!csvText.trim()) return { allRows: [], delimiter: ',' };

  const delimiter = detectDelimiter(csvText);
  const allRows = [];
  let current = '';
  let row = [];
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(current.trim());
        current = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(current.trim());
        if (row.some((cell) => cell.length > 0)) allRows.push(row);
        row = [];
        current = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(current.trim());
        if (row.some((cell) => cell.length > 0)) allRows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell.length > 0)) allRows.push(row);
  }

  const maxCols = allRows.reduce((m, r) => Math.max(m, r.length), 0);
  const normalized = allRows.map((r) => {
    const padded = [...r];
    while (padded.length < maxCols) padded.push('');
    return padded;
  });

  return { allRows: normalized, delimiter };
}

function guessHasHeader(allRows) {
  if (allRows.length <= 1) return false;
  const first = allRows[0];
  const exactHeaderKeywords = [
    'review', 'review_text', 'reviews', 'feedback', 'comment', 'comments',
    'text', 'message', 'body', 'product', 'product_name', 'product_or_module',
    'module', 'feature', 'rating', 'stars', 'score', 'source', 'channel',
    'id', 'review_id', 'date', 'created_at', 'user', 'customer', 'category',
    'title', 'description', 'severity', 'sentiment',
  ];

  if (first.some((cell) => cell.length > 45 || /[.!?]/.test(cell))) {
    return false;
  }

  if (first.length === 1) {
    const normalized = first[0].toLowerCase().trim().replace(/\s+/g, '_');
    return exactHeaderKeywords.includes(normalized);
  }

  return first.some((cell) => {
    const normalized = cell.toLowerCase().trim().replace(/\s+/g, '_');
    return exactHeaderKeywords.some(
      (kw) => normalized === kw || (normalized.length <= 24 && normalized.includes(kw))
    );
  });
}

function buildTableFromRows(allRows, hasHeader) {
  if (!allRows || allRows.length === 0) return { headers: [], rows: [] };
  const colCount = allRows[0].length;
  if (hasHeader && allRows.length > 1) {
    const headers = allRows[0].map((h, idx) => (h ? h : `Column ${idx + 1}`));
    return { headers, rows: allRows.slice(1) };
  }
  const headers = Array.from({ length: colCount }, (_, idx) => `Column ${idx + 1}`);
  return { headers, rows: allRows };
}

function autoDetectColumns(headers, rows) {
  const lowerHeaders = headers.map((h) => h.toLowerCase());
  const findByKeywords = (keywords) =>
    lowerHeaders.findIndex((h) => keywords.some((kw) => h.includes(kw)));

  let textCol = findByKeywords([
    'review_text', 'review', 'feedback', 'comment', 'message', 'body', 'text', 'description', 'issue', 'complaint',
  ]);

  if (textCol === -1 && headers.length > 0) {
    let bestIdx = 0;
    let bestAvg = -1;
    headers.forEach((_, idx) => {
      const sample = rows.slice(0, 10);
      const avg =
        sample.reduce((sum, r) => sum + String(r[idx] || '').length, 0) /
        Math.max(sample.length, 1);
      if (avg > bestAvg) {
        bestAvg = avg;
        bestIdx = idx;
      }
    });
    textCol = bestIdx;
  }

  let moduleCol = findByKeywords([
    'product_or_module', 'product', 'module', 'feature', 'area', 'app', 'item', 'component',
  ]);
  if (moduleCol === textCol) moduleCol = -1;

  let ratingCol = findByKeywords(['rating', 'stars', 'score', 'csat', 'nps']);
  if (ratingCol === textCol) ratingCol = -1;

  let sourceCol = findByKeywords(['source', 'channel', 'platform', 'origin']);
  if (sourceCol === textCol) sourceCol = -1;

  return {
    textCol: Math.max(0, textCol),
    moduleCol,
    ratingCol,
    sourceCol,
  };
}

// ============================================================================
// Sample CSV & Pre-Seeded Product Manager Data
// ============================================================================
const TEN_ROW_SAMPLE_CSV = [
  'product_or_module,rating,source,review_text',
  '"Checkout",1,"Support Ticket","CRITICAL: UPI checkout crashed with a 502 error and debited twice! My name is Aarav Mehta, call +91-98290-44120 or email aarav.mehta@example.com."',
  '"Mobile App",1,"App Store","App crashes immediately on iOS 18 right after login. Completely unusable since yesterday\'s update. Contact Sarah Jenkins at sarah.j@cloudops.io."',
  '"Analytics",2,"In-App","Export-to-CSV freezes the browser tab whenever there are more than 5,000 rows. Have to force-quit Chrome."',
  '"Mobile UI",2,"Support Ticket","The navigation drawer overlaps the Save button on compact Android screens. Reach out to Priya Nair at priya.nair@fintechlabs.in or 9811223344."',
  '"Search",2,"App Store","Search bar resets all active date and status filters every time I open an item and navigate back."',
  '"Billing",1,"Support Ticket","We were auto-upgraded to Enterprise without warning when adding seat 11, doubling our monthly invoice unexpectedly."',
  '"Auth / SSO",1,"Support Ticket","Okta SSO login throws an infinite redirect loop for all 120 users in our workspace."',
  '"Notifications",3,"In-App","Would love a native Slack integration for real-time P0 alerts. Happy to beta test — rohit.verma@devstudio.co."',
  '"Help Center",2,"Customer Survey","Support agent took 4 days to reply and the API documentation is missing webhook retry examples."',
  '"Dashboard",5,"App Store","Loving the clean dashboard layout! Everything loads smoothly and works flawlessly for our team."',
].join('\n');

const INITIAL_REVIEWS = [
  {
    review_id: 1,
    product_or_module: 'Checkout',
    rating: 1,
    source: 'Support Ticket',
    raw_text:
      'URGENT: Checkout fails on UPI and Visa payments with a 502 error after deducting money twice! My name is Aarav Mehta, call +91-98290-44120 or email aarav.mehta@example.com.',
    clean_review:
      'URGENT: Checkout fails on UPI and Visa payments with a 502 error after deducting money twice! My name is [NAME_REDACTED], call [PHONE_REDACTED] or email [EMAIL_REDACTED].',
    problem_category: 'Pricing, Billing & Payments',
    severity: 'Critical',
    sentiment: 'negative',
    identified_challenge:
      'URGENT: Checkout fails on UPI and Visa payments with a 502 error after...',
    analyzed_at: '2026-12-21 09:15',
  },
  {
    review_id: 2,
    product_or_module: 'Mobile App',
    rating: 1,
    source: 'App Store',
    raw_text:
      "App crashes immediately on iOS 18 right after login. Completely unusable for our team since yesterday's update. Contact Sarah Jenkins at sarah.jenkins@cloudops.io.",
    clean_review:
      "App crashes immediately on iOS 18 right after login. Completely unusable for our team since yesterday's update. Contact [NAME_REDACTED] at [EMAIL_REDACTED].",
    problem_category: 'Product Defects & Faults',
    severity: 'Critical',
    sentiment: 'negative',
    identified_challenge: 'App crashes immediately on iOS 18 right after login',
    analyzed_at: '2026-12-21 09:16',
  },
  {
    review_id: 3,
    product_or_module: 'Auth & SSO',
    rating: 1,
    source: 'Support Ticket',
    raw_text:
      'Production SSO login via Okta is throwing an infinite redirect loop for all 120 seats in our workspace. Nobody can sign in right now.',
    clean_review:
      'Production SSO login via Okta is throwing an infinite redirect loop for all 120 seats in our workspace. Nobody can sign in right now.',
    problem_category: 'Onboarding & Access',
    severity: 'Critical',
    sentiment: 'negative',
    identified_challenge:
      'Production SSO login via Okta is throwing an infinite redirect loop...',
    analyzed_at: '2026-12-21 09:17',
  },
  {
    review_id: 4,
    product_or_module: 'Billing',
    rating: 1,
    source: 'Support Ticket',
    raw_text:
      'Payment gateway charged our corporate card three times in a row and still shows Subscription Expired. Priority zero issue.',
    clean_review:
      'Payment gateway charged our corporate card three times in a row and still shows Subscription Expired. Priority zero issue.',
    problem_category: 'Pricing, Billing & Payments',
    severity: 'Critical',
    sentiment: 'negative',
    identified_challenge:
      'Payment gateway charged our corporate card three times in a row and...',
    analyzed_at: '2026-12-21 09:18',
  },
  {
    review_id: 5,
    product_or_module: 'Analytics',
    rating: 2,
    source: 'Direct Input',
    raw_text:
      'Export-to-CSV freezes the browser tab whenever there are more than 5,000 rows. Have to force-quit Chrome every time.',
    clean_review:
      'Export-to-CSV freezes the browser tab whenever there are more than 5,000 rows. Have to force-quit Chrome every time.',
    problem_category: 'Performance & Reliability',
    severity: 'High',
    sentiment: 'negative',
    identified_challenge:
      'Export-to-CSV freezes the browser tab whenever there are more than 5,...',
    analyzed_at: '2026-12-21 09:19',
  },
  {
    review_id: 6,
    product_or_module: 'Mobile UI',
    rating: 2,
    source: 'Support Ticket',
    raw_text:
      'The mobile navigation drawer overlaps the Save button on smaller Android screens, making it impossible to update profile settings. Reach out to Priya Nair at priya.nair@fintechlabs.in or 9811223344.',
    clean_review:
      'The mobile navigation drawer overlaps the Save button on smaller Android screens, making it impossible to update profile settings. Reach out to [NAME_REDACTED] at [EMAIL_REDACTED] or [PHONE_REDACTED].',
    problem_category: 'Usability & UX Friction',
    severity: 'High',
    sentiment: 'negative',
    identified_challenge:
      'The mobile navigation drawer overlaps the Save button on smaller Andr...',
    analyzed_at: '2026-12-21 09:20',
  },
  {
    review_id: 7,
    product_or_module: 'Search & Filters',
    rating: 2,
    source: 'App Store',
    raw_text:
      'Search bar resets all my active date and status filters every time I open a record and navigate back. Wastes 20 minutes a day.',
    clean_review:
      'Search bar resets all my active date and status filters every time I open a record and navigate back. Wastes 20 minutes a day.',
    problem_category: 'Usability & UX Friction',
    severity: 'High',
    sentiment: 'negative',
    identified_challenge:
      'Search bar resets all my active date and status filters every time I...',
    analyzed_at: '2026-12-21 09:21',
  },
  {
    review_id: 8,
    product_or_module: 'Onboarding',
    rating: 2,
    source: 'Customer Survey',
    raw_text:
      'Onboarding wizard gets stuck on Step 3 (Connect Workspace) with a blank white modal and no error message.',
    clean_review:
      'Onboarding wizard gets stuck on Step 3 (Connect Workspace) with a blank white modal and no error message.',
    problem_category: 'Product Defects & Faults',
    severity: 'High',
    sentiment: 'negative',
    identified_challenge:
      'Onboarding wizard gets stuck on Step 3 (Connect Workspace) with a bla...',
    analyzed_at: '2026-12-21 09:22',
  },
  {
    review_id: 9,
    product_or_module: 'Billing',
    rating: 2,
    source: 'Support Ticket',
    raw_text:
      'We were auto-upgraded to the Enterprise tier without any warning email when we added an 11th viewer seat, doubling our invoice unexpectedly.',
    clean_review:
      'We were auto-upgraded to the Enterprise tier without any warning email when we added an 11th viewer seat, doubling our invoice unexpectedly.',
    problem_category: 'Pricing, Billing & Payments',
    severity: 'High',
    sentiment: 'negative',
    identified_challenge:
      'We were auto-upgraded to the Enterprise tier without any warning emai...',
    analyzed_at: '2026-12-21 09:23',
  },
  {
    review_id: 10,
    product_or_module: 'API & Plans',
    rating: 2,
    source: 'Customer Survey',
    raw_text:
      'Pricing page says unlimited API calls on Pro, but our integration got rate-limited at 10,000 requests/day.',
    clean_review:
      'Pricing page says unlimited API calls on Pro, but our integration got rate-limited at 10,000 requests/day.',
    problem_category: 'Pricing, Billing & Payments',
    severity: 'High',
    sentiment: 'negative',
    identified_challenge:
      'Pricing page says unlimited API calls on Pro, but our integration got...',
    analyzed_at: '2026-12-21 09:24',
  },
  {
    review_id: 11,
    product_or_module: 'Integrations',
    rating: 4,
    source: 'Customer Survey',
    raw_text:
      'Would love a native Slack integration that posts real-time alerts whenever a P0 incident is created. Reach me at rohit.verma@devstudio.co.',
    clean_review:
      'Would love a native Slack integration that posts real-time alerts whenever a P0 incident is created. Reach me at [EMAIL_REDACTED].',
    problem_category: 'Feature Gaps & Requests',
    severity: 'Medium',
    sentiment: 'positive',
    identified_challenge:
      'Would love a native Slack integration that posts real-time alerts whe...',
    analyzed_at: '2026-12-21 09:25',
  },
  {
    review_id: 12,
    product_or_module: 'Mobile App',
    rating: 3,
    source: 'App Store',
    raw_text:
      'Please add dark mode support and bulk edit on the mobile app. Checking reports late at night is tiring on pure white.',
    clean_review:
      'Please add dark mode support and bulk edit on the mobile app. Checking reports late at night is tiring on pure white.',
    problem_category: 'Feature Gaps & Requests',
    severity: 'Medium',
    sentiment: 'neutral',
    identified_challenge:
      'Please add dark mode support and bulk edit on the mobile app',
    analyzed_at: '2026-12-21 09:26',
  },
  {
    review_id: 13,
    product_or_module: 'Help Center',
    rating: 2,
    source: 'Support Ticket',
    raw_text:
      'No response from support for 72 hours and the documentation guide for webhook retries is outdated.',
    clean_review:
      'No response from support for 72 hours and the documentation guide for webhook retries is outdated.',
    problem_category: 'Support & Documentation',
    severity: 'High',
    sentiment: 'negative',
    identified_challenge:
      'No response from support for 72 hours and the documentation guide for...',
    analyzed_at: '2026-12-21 09:27',
  },
  {
    review_id: 14,
    product_or_module: 'Dashboard',
    rating: 5,
    source: 'App Store',
    raw_text:
      'Loving the clean dashboard design! Great work team, works flawlessly for our weekly product reviews.',
    clean_review:
      'Loving the clean dashboard design! Great work team, works flawlessly for our weekly product reviews.',
    problem_category: 'Positive / No Issue',
    severity: 'Low',
    sentiment: 'positive',
    identified_challenge: 'No actionable fault reported',
    analyzed_at: '2026-12-21 09:28',
  },
];

const INITIAL_PRDS = [
  {
    prd_id: 1,
    problem_category: 'Pricing, Billing & Payments',
    top_severity: 'Critical',
    affected_areas: ['Checkout', 'Billing', 'API & Plans'],
    review_count: 4,
    source_review_ids: [1, 4, 9, 10],
    title: 'Pricing, Billing & Payments — Remediation PRD',
    owner_team: 'Operations',
    status: 'In Review',
    model_used: 'claude-3-5-sonnet',
    updated_at: '2026-12-21 09:30',
    prd_markdown: buildPrdMarkdown(
      'Pricing, Billing & Payments',
      'Critical',
      INITIAL_REVIEWS.filter((r) => [1, 4, 9, 10].includes(r.review_id)),
      'claude-3-5-sonnet'
    ),
  },
  {
    prd_id: 2,
    problem_category: 'Product Defects & Faults',
    top_severity: 'Critical',
    affected_areas: ['Mobile App', 'Onboarding'],
    review_count: 2,
    source_review_ids: [2, 8],
    title: 'Product Defects & Faults — Remediation PRD',
    owner_team: 'Engineering',
    status: 'Draft',
    model_used: 'claude-3-5-sonnet',
    updated_at: '2026-12-21 09:31',
    prd_markdown: buildPrdMarkdown(
      'Product Defects & Faults',
      'Critical',
      INITIAL_REVIEWS.filter((r) => [2, 8].includes(r.review_id)),
      'claude-3-5-sonnet'
    ),
  },
  {
    prd_id: 3,
    problem_category: 'Usability & UX Friction',
    top_severity: 'High',
    affected_areas: ['Mobile UI', 'Search & Filters'],
    review_count: 2,
    source_review_ids: [6, 7],
    title: 'Usability & UX Friction — Remediation PRD',
    owner_team: 'Design / UX',
    status: 'Draft',
    model_used: 'claude-3-5-sonnet',
    updated_at: '2026-12-21 09:32',
    prd_markdown: buildPrdMarkdown(
      'Usability & UX Friction',
      'High',
      INITIAL_REVIEWS.filter((r) => [6, 7].includes(r.review_id)),
      'claude-3-5-sonnet'
    ),
  },
];

// ============================================================================
// Dark-Theme UI Sub-Components
// ============================================================================
function BrandMark({ className = 'w-8 h-8' }) {
  return (
    <div
      className={`${className} rounded-lg overflow-hidden flex-shrink-0 ring-1 ring-white/15 shadow-sm`}
      aria-label="SignalPRD Logo"
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full block"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id="signalprd-logo-clip">
            <rect x="0" y="0" width="100" height="100" rx="23" />
          </clipPath>
        </defs>
        <g clipPath="url(#signalprd-logo-clip)">
          <rect x="0" y="0" width="100" height="100" fill="#23419A" />
          <path
            d="M 0 55 L 22 55 L 55 31 L 80 64 L 100 64"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6.5"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="55" r="14" fill="#FFFFFF" />
          <circle cx="55" cy="31" r="14" fill="#FFFFFF" />
          <circle cx="80" cy="64" r="14" fill="#FFFFFF" />
          <circle cx="22" cy="55" r="8.2" fill="#0D9417" />
          <circle cx="55" cy="31" r="8.2" fill="#0D9417" />
          <circle cx="80" cy="64" r="8.2" fill="#0D9417" />
        </g>
      </svg>
    </div>
  );
}

function Pill({ text, styleClass = 'bg-zinc-800 text-zinc-300 border-zinc-700' }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${styleClass}`}
    >
      {text}
    </span>
  );
}

function StatusTag({ value, tone = 'neutral' }) {
  const styles = {
    positive: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    danger: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    neutral: 'bg-zinc-800/90 text-zinc-300 border-zinc-700/80',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border tabular-nums ${
        styles[tone] || styles.neutral
      }`}
    >
      {value}
    </span>
  );
}

// Dynamic Segmented Semi-Circle Gauge (Inner arc & ticks accurately track percentage)
function SegmentedArcGauge({ percentage = 68, targetLabel = 'Target: 80% fault coverage' }) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const totalTicks = 30;
  const activeTicks = Math.round((clamped / 100) * totalTicks);
  const cx = 120;
  const cy = 112;
  const rInner = 74;
  const rOuter = 92;
  const innerArcRadius = 62;
  const innerArcLength = Math.PI * innerArcRadius;
  const activeArcLength = (clamped / 100) * innerArcLength;

  const ticks = [];
  for (let i = 0; i < totalTicks; i++) {
    const angleDeg = 180 + (i / (totalTicks - 1)) * 180;
    const rad = (angleDeg * Math.PI) / 180;
    const x1 = cx + rInner * Math.cos(rad);
    const y1 = cy + rInner * Math.sin(rad);
    const x2 = cx + rOuter * Math.cos(rad);
    const y2 = cy + rOuter * Math.sin(rad);
    ticks.push({ x1, y1, x2, y2, active: i < activeTicks });
  }

  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="0 0 240 132" className="w-full max-w-[228px] overflow-visible">
        <path
          d={`M ${cx - innerArcRadius} ${cy} A ${innerArcRadius} ${innerArcRadius} 0 0 1 ${
            cx + innerArcRadius
          } ${cy}`}
          fill="none"
          stroke="#27272A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - innerArcRadius} ${cy} A ${innerArcRadius} ${innerArcRadius} 0 0 1 ${
            cx + innerArcRadius
          } ${cy}`}
          fill="none"
          stroke="#10B981"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray={`${activeArcLength} ${innerArcLength}`}
        />
        {ticks.map((t, idx) => (
          <line
            key={idx}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.active ? '#10B981' : '#27272A'}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div className="-mt-14 text-center">
        <div className="text-3xl font-semibold text-zinc-100 tracking-tight tabular-nums">
          {clamped}%
        </div>
        <div className="text-xs text-zinc-400 mt-1">{targetLabel}</div>
      </div>
    </div>
  );
}

function DarkTrendTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-[#18181B] text-zinc-100 px-3.5 py-2.5 rounded-lg shadow-xl border border-zinc-700/80 text-xs space-y-1.5">
      <div className="font-medium text-zinc-400">{label}, 2026</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-zinc-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-zinc-100 tabular-nums">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

function MarkdownRenderer({ markdown, onToggleCheckbox }) {
  const lines = String(markdown || '').split('\n');

  const renderInline = (text) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-zinc-100">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 text-xs font-mono border border-zinc-700"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2.5 text-sm text-zinc-300 leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('## ')) {
          return (
            <h3
              key={idx}
              className="text-base font-semibold text-zinc-100 pt-4 pb-1.5 border-b border-zinc-800"
            >
              {trimmed.slice(3)}
            </h3>
          );
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-semibold text-zinc-200 pt-2">
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (
          trimmed.startsWith('- [ ] ') ||
          trimmed.startsWith('- [x] ') ||
          trimmed.startsWith('- [X] ')
        ) {
          const isChecked = trimmed.startsWith('- [x] ') || trimmed.startsWith('- [X] ');
          return (
            <button
              type="button"
              key={idx}
              onClick={() => onToggleCheckbox && onToggleCheckbox(idx)}
              className="w-full text-left flex items-start gap-2.5 pl-1 py-0.5 rounded hover:bg-zinc-800/50 transition cursor-pointer group"
            >
              <span
                className={`mt-1 w-4 h-4 rounded border flex items-center justify-center text-[10px] flex-shrink-0 transition ${
                  isChecked
                    ? 'border-emerald-500 bg-emerald-500 text-zinc-950 font-bold'
                    : 'border-zinc-600 bg-zinc-900 group-hover:border-zinc-400'
                }`}
              >
                {isChecked ? '✓' : ''}
              </span>
              <span className={isChecked ? 'line-through text-zinc-500' : 'text-zinc-300'}>
                {renderInline(trimmed.slice(6))}
              </span>
            </button>
          );
        }
        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-zinc-500 flex-shrink-0" />
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s(.*)$/);
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="font-mono text-xs font-semibold text-zinc-400 mt-0.5 flex-shrink-0">
                {match[1]}
              </span>
              <span>{renderInline(match[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

// ============================================================================
// Error Boundary
// ============================================================================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0C] text-zinc-100 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-[#131316] rounded-xl border border-rose-500/30 p-6 shadow-xl space-y-4 text-center">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="text-lg font-semibold text-zinc-100">Something went wrong</h2>
            <p className="text-xs text-zinc-400">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// Main Application Component
// ============================================================================
function SignalPRDApp() {
  // Core Data State
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [prds, setPrds] = useState(INITIAL_PRDS);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [selectedModel, setSelectedModel] = useState('claude-3-5-sonnet');

  // Navigation & Shell State
  const [activeView, setActiveView] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const globalSearchRef = useRef(null);
  const [timeframe, setTimeframe] = useState('30d');
  const [widgetDrawerOpen, setWidgetDrawerOpen] = useState(false);
  const [activeExtraWidgets, setActiveExtraWidgets] = useState([]);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Command Query Panel State (Clean, grounded dark-mode replacement for glowing orb)
  const [queryInput, setQueryInput] = useState('');
  const [queryReply, setQueryReply] = useState(null);

  // View 2: Upload & Single Analyser State
  const [uploadMode, setUploadMode] = useState('file');
  const [autoImportOnUpload, setAutoImportOnUpload] = useState(true);
  const [pastedCsvText, setPastedCsvText] = useState('');
  const [csvUploadError, setCsvUploadError] = useState('');
  const [stagedCsv, setStagedCsv] = useState(null);
  const [colMap, setColMap] = useState({
    textCol: 0,
    moduleCol: -1,
    ratingCol: -1,
    sourceCol: -1,
  });
  const [importSummary, setImportSummary] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const [singleModule, setSingleModule] = useState('Checkout');
  const [singleRating, setSingleRating] = useState(2);
  const [singleSource, setSingleSource] = useState('Support Ticket');
  const [singleText, setSingleText] = useState('');
  const [lastSingleResult, setLastSingleResult] = useState(null);

  // View 3: Problem Categories Filters
  const [catFilter, setCatFilter] = useState('All');
  const [sevFilter, setSevFilter] = useState('All');
  const [sentFilter, setSentFilter] = useState('All');
  const [modFilter, setModFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // View 4: PRD Studio State
  const [selectedPrdId, setSelectedPrdId] = useState(1);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [editOwner, setEditOwner] = useState('Operations');
  const [editStatus, setEditStatus] = useState('In Review');
  const [isEditingPrd, setIsEditingPrd] = useState(false);
  const [editMarkdownDraft, setEditMarkdownDraft] = useState('');
  const [prdGenCategory, setPrdGenCategory] = useState('ALL');
  const [copiedMd, setCopiedMd] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);

  // View 5: Taxonomy State
  const [newCatName, setNewCatName] = useState('');
  const [taxonomyDirty, setTaxonomyDirty] = useState(false);

  const notify = (message, type = 'success', undoAction = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, undoAction });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, undoAction ? 5500 : 3800);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        globalSearchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setWidgetDrawerOpen(false);
        setMobileNavOpen(false);
        setExportMenuOpen(false);
      }
    };
    const onPointerDown = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 4000);
    return () => clearTimeout(t);
  }, [confirmReset]);

  const triggerFileDownload = (content, filename, mimeType) => {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch {
      notify('Download failed in this browser context.', 'error');
      return false;
    }
  };

  // --------------------------------------------------------------------------
  // Helper: Analyse Raw Review Object
  // --------------------------------------------------------------------------
  const analyseRawReview = (raw, nextId, activeCategories = categories) => {
    const { cleanText, redactedCount } = redactPii(raw.review_text);
    const ratingVal = Number(raw.rating) || 3;
    const problem_category = classifyReview(cleanText, activeCategories, ratingVal);
    const severity = detectSeverity(cleanText, problem_category);
    const sentiment = detectSentiment(cleanText, ratingVal);
    const identified_challenge = extractChallenge(cleanText, problem_category);
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);

    return {
      redactedCount,
      review: {
        review_id: nextId,
        product_or_module: raw.product_or_module || 'General',
        rating: ratingVal,
        source: raw.source || 'CSV Upload',
        raw_text: raw.review_text,
        clean_review: cleanText,
        problem_category,
        severity,
        sentiment,
        identified_challenge,
        analyzed_at: nowStr,
      },
    };
  };

  // --------------------------------------------------------------------------
  // Actions: CSV Upload, Parsing & Mapping
  // --------------------------------------------------------------------------
  const handleDownloadSampleCsv = () => {
    if (
      triggerFileDownload(
        TEN_ROW_SAMPLE_CSV,
        'signalprd_sample_reviews.csv',
        'text/csv;charset=utf-8;'
      )
    ) {
      notify('Downloaded signalprd_sample_reviews.csv (10 rows)', 'info');
    }
  };

  const handleTestTenRowSample = () => {
    stageParsedCsv(TEN_ROW_SAMPLE_CSV, 'sample_10_product_reviews.csv', false);
  };

  const executeCsvImport = (rowsToImport, headers, activeMap, filename, rawText = '') => {
    if (!rowsToImport || rowsToImport.length === 0) return;
    setIsProcessing(true);
    setCsvUploadError('');

    const currentCategories = [...categories];
    const currentMaxId = reviews.reduce((m, r) => Math.max(m, r.review_id), 0);

    setTimeout(() => {
      try {
        const newlyAdded = [];
        let totalPii = 0;

        rowsToImport.forEach((cols) => {
          const textVal = String(cols[activeMap.textCol] ?? '').trim();
          if (!textVal) return;

          const modVal =
            activeMap.moduleCol >= 0 && cols[activeMap.moduleCol]
              ? String(cols[activeMap.moduleCol]).trim()
              : 'General';

          let ratVal = 3;
          if (activeMap.ratingCol >= 0 && cols[activeMap.ratingCol] !== undefined) {
            const rawRat = String(cols[activeMap.ratingCol]).trim();
            const numMatch = rawRat.match(/[1-5]/);
            const parsedNum = Number(rawRat);
            if (!Number.isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= 5) {
              ratVal = Math.round(parsedNum);
            } else if (numMatch) {
              ratVal = Number(numMatch[0]);
            }
          }

          const srcVal =
            activeMap.sourceCol >= 0 && cols[activeMap.sourceCol]
              ? String(cols[activeMap.sourceCol]).trim()
              : 'CSV Upload';

          const { review, redactedCount } = analyseRawReview(
            {
              product_or_module: modVal,
              rating: ratVal,
              source: srcVal,
              review_text: textVal,
            },
            currentMaxId + newlyAdded.length + 1,
            currentCategories
          );
          newlyAdded.push(review);
          totalPii += redactedCount;
        });

        if (newlyAdded.length === 0) {
          setCsvUploadError(
            'No non-empty review text was found in the selected Review Text Column. Try selecting a different column below.'
          );
          return;
        }

        const faultsCount = newlyAdded.filter(
          (r) => r.problem_category !== 'Positive / No Issue'
        ).length;

        setReviews((prev) => [...newlyAdded, ...prev]);
        setStagedCsv(null);
        setPastedCsvText('');
        setImportSummary({
          filename,
          detectedTextColumn:
            headers[activeMap.textCol] || `Column ${activeMap.textCol + 1}`,
          imported: newlyAdded.length,
          faults: faultsCount,
          piiRedacted: totalPii,
          importedIds: newlyAdded.map((r) => r.review_id),
          rawText,
        });
        notify(
          `Imported ${newlyAdded.length} reviews from ${filename} · ${faultsCount} faults detected · ${totalPii} PII redacted.`
        );
      } catch (err) {
        setCsvUploadError(`Import failed: ${err?.message || 'Unexpected parsing error.'}`);
      } finally {
        setIsProcessing(false);
      }
    }, 200);
  };

  const stageParsedCsv = (rawText, filename, shouldAutoImport = false) => {
    setCsvUploadError('');
    setImportSummary(null);
    const { allRows, delimiter } = parseRawCsvRows(rawText);
    if (allRows.length === 0) {
      setCsvUploadError(
        `Could not find any readable rows in "${filename}". Ensure the file is not empty and contains plain CSV text.`
      );
      return;
    }
    const hasHeader = guessHasHeader(allRows);
    const { headers, rows } = buildTableFromRows(allRows, hasHeader);
    const detected = autoDetectColumns(headers, rows);

    if (shouldAutoImport && rows.length > 0) {
      executeCsvImport(rows, headers, detected, filename, rawText);
      return;
    }

    setStagedCsv({
      filename,
      rawText,
      allRows,
      hasHeader,
      headers,
      rows,
      delimiter,
    });
    setColMap(detected);
    notify(
      `Parsed ${rows.length} row(s) from ${filename}. Review column mapping below.`,
      'info'
    );
  };

  const handleRemapLastImport = () => {
    if (!importSummary?.rawText) return;
    if (importSummary.importedIds?.length) {
      const idSet = new Set(importSummary.importedIds);
      setReviews((prev) => prev.filter((r) => !idSet.has(r.review_id)));
    }
    stageParsedCsv(importSummary.rawText, importSummary.filename || 'uploaded.csv', false);
  };

  const handleToggleCsvHeader = (checked) => {
    if (!stagedCsv) return;
    const { headers, rows } = buildTableFromRows(stagedCsv.allRows, checked);
    if (rows.length === 0) {
      setCsvUploadError(
        'Only 1 row exists in this CSV — keep "First row is header" unchecked to import it.'
      );
      return;
    }
    setCsvUploadError('');
    const detected = autoDetectColumns(headers, rows);
    setStagedCsv((prev) => ({ ...prev, hasHeader: checked, headers, rows }));
    setColMap(detected);
  };

  const processCsvFile = (file) => {
    if (!file) return;
    setCsvUploadError('');
    setImportSummary(null);

    if (/\.xlsx?$/i.test(file.name)) {
      setCsvUploadError(
        `"${file.name}" is an Excel binary file (.xlsx/.xls). Save it as CSV (UTF-8) in Excel, or paste rows into "Paste CSV Text".`
      );
      return;
    }

    if (file.size === 0) {
      setCsvUploadError(
        `"${file.name}" is empty (0 bytes). Add customer review rows to the file first, or click "Test 10-Row Sample".`
      );
      return;
    }

    const handleLoadedText = (content) => {
      if (content.startsWith('PK\u0003\u0004')) {
        setCsvUploadError(
          `"${file.name}" appears to be an Excel (.xlsx) or ZIP file rather than plain CSV text.`
        );
        return;
      }
      stageParsedCsv(content, file.name, autoImportOnUpload);
    };

    if (typeof file.text === 'function') {
      file
        .text()
        .then(handleLoadedText)
        .catch(() => {
          const reader = new FileReader();
          reader.onload = (evt) => handleLoadedText(String(evt.target?.result || ''));
          reader.onerror = () =>
            setCsvUploadError(`Failed to read "${file.name}". Please ensure it is a readable CSV file.`);
          reader.readAsText(file);
        });
    } else {
      const reader = new FileReader();
      reader.onload = (evt) => handleLoadedText(String(evt.target?.result || ''));
      reader.onerror = () =>
        setCsvUploadError(`Failed to read "${file.name}". Please ensure it is a readable CSV file.`);
      reader.readAsText(file);
    }
  };

  const handleFileInputChange = (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file) {
      processCsvFile(file);
      setTimeout(() => {
        if (input) input.value = '';
      }, 100);
    }
  };

  const handleParsePastedCsv = () => {
    if (!pastedCsvText.trim()) {
      setCsvUploadError('Paste CSV rows above before clicking Parse Pasted CSV.');
      return;
    }
    stageParsedCsv(pastedCsvText, 'pasted_reviews.csv', false);
  };

  const handleImportMappedCsv = () => {
    if (!stagedCsv || stagedCsv.rows.length === 0) return;
    executeCsvImport(
      stagedCsv.rows,
      stagedCsv.headers,
      colMap,
      stagedCsv.filename,
      stagedCsv.rawText || ''
    );
  };

  // --------------------------------------------------------------------------
  // Actions: Single Review Quick-Analyser
  // --------------------------------------------------------------------------
  const handleLoadSinglePiiDemo = () => {
    setSingleModule('Checkout');
    setSingleRating(1);
    setSingleSource('Support Ticket');
    setSingleText(
      'URGENT: UPI payment crashed with a 502 error and debited twice! My name is Kabir Rao, call +91-98290-55110 or email kabir.rao@startup.in immediately.'
    );
    notify('Loaded sample review with PII. Click "Redact & Analyse Review".', 'info');
  };

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    if (!singleText.trim()) {
      notify('Please enter customer review text first.', 'error');
      return;
    }
    setIsProcessing(true);
    const payload = {
      product_or_module: singleModule.trim() || 'General',
      rating: singleRating,
      source: singleSource,
      review_text: singleText.trim(),
    };
    const nextId = reviews.reduce((m, r) => Math.max(m, r.review_id), 0) + 1;
    const activeCats = [...categories];

    setTimeout(() => {
      try {
        const { review, redactedCount } = analyseRawReview(payload, nextId, activeCats);
        setReviews((prev) => [review, ...prev]);
        setLastSingleResult({ ...review, redactedCount });
        setSingleText('');
        notify(
          `Analysed Review #${review.review_id} → ${review.problem_category} (${review.severity})`
        );
      } catch (err) {
        notify(`Analysis failed: ${err?.message || 'Unexpected error.'}`, 'error');
      } finally {
        setIsProcessing(false);
      }
    }, 250);
  };

  // --------------------------------------------------------------------------
  // Actions: Generate PRDs
  // --------------------------------------------------------------------------
  const handleGeneratePrds = (targetCategory = 'ALL', openStudio = false) => {
    setIsProcessing(true);
    setTimeout(() => {
      try {
        const actionable = reviews.filter((r) => {
          if (r.problem_category === 'Positive / No Issue') return false;
          if (targetCategory !== 'ALL' && r.problem_category !== targetCategory) return false;
          return true;
        });

        if (actionable.length === 0) {
          notify('No actionable reviews found for PRD generation.', 'info');
          return;
        }

        const grouped = {};
        actionable.forEach((r) => {
          if (!grouped[r.problem_category]) grouped[r.problem_category] = [];
          grouped[r.problem_category].push(r);
        });

        const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
        const next = [...prds];
        let nextId = next.reduce((m, p) => Math.max(m, p.prd_id), 0) + 1;
        let targetPrdId = null;

        Object.entries(grouped).forEach(([cat, items]) => {
          const bestRank = Math.min(...items.map((i) => SEVERITY_RANK[i.severity] || 4));
          const top_severity =
            bestRank === 1
              ? 'Critical'
              : bestRank === 2
              ? 'High'
              : bestRank === 3
              ? 'Medium'
              : 'Low';
          const affected_areas = [...new Set(items.map((i) => i.product_or_module))];
          const source_review_ids = items.map((i) => i.review_id).sort((a, b) => a - b);
          const prd_markdown = buildPrdMarkdown(cat, top_severity, items, selectedModel);

          const existingIdx = next.findIndex((p) => p.problem_category === cat);
          if (existingIdx > -1) {
            next[existingIdx] = {
              ...next[existingIdx],
              top_severity,
              affected_areas,
              review_count: items.length,
              source_review_ids,
              prd_markdown,
              model_used: selectedModel,
              updated_at: nowStr,
            };
            if (!targetPrdId) targetPrdId = next[existingIdx].prd_id;
          } else {
            const newId = nextId++;
            next.push({
              prd_id: newId,
              problem_category: cat,
              top_severity,
              affected_areas,
              review_count: items.length,
              source_review_ids,
              title: `${cat} — Remediation PRD`,
              owner_team: 'Unassigned',
              status: 'Draft',
              model_used: selectedModel,
              updated_at: nowStr,
              prd_markdown,
            });
            if (!targetPrdId) targetPrdId = newId;
          }
        });

        const sortedPrds = next.sort(
          (a, b) =>
            (SEVERITY_RANK[a.top_severity] || 4) - (SEVERITY_RANK[b.top_severity] || 4) ||
            b.review_count - a.review_count
        );

        setPrds(sortedPrds);

        if ((targetCategory !== 'ALL' || openStudio) && targetPrdId) {
          setSelectedPrdId(targetPrdId);
          setIsEditingPrd(false);
          setEvidenceOpen(false);
          setActiveView('prd');
          notify(
            targetCategory !== 'ALL'
              ? `Generated PRD for "${targetCategory}" and opened PRD Studio.`
              : `Generated / refreshed ${Object.keys(grouped).length} PRD(s).`
          );
        } else {
          notify(`Generated / refreshed ${Object.keys(grouped).length} category PRD(s).`);
        }
      } catch (err) {
        notify(`PRD generation failed: ${err?.message || 'Unexpected error.'}`, 'error');
      } finally {
        setIsProcessing(false);
      }
    }, 300);
  };

  // --------------------------------------------------------------------------
  // Actions: Review Overrides, Deletion (with Undo) & Export
  // --------------------------------------------------------------------------
  const handleUpdateReviewField = (reviewId, field, value) => {
    setReviews((prev) =>
      prev.map((r) => {
        if (r.review_id !== reviewId) return r;
        const updated = { ...r, [field]: value };
        if (field === 'problem_category' && value === 'Positive / No Issue') {
          updated.severity = 'Low';
          updated.identified_challenge = 'No actionable fault reported';
        }
        return updated;
      })
    );
    notify(
      `Updated Review #${reviewId} (${field === 'problem_category' ? 'Category' : 'Severity'}).`,
      'info'
    );
  };

  const handleDeleteReview = (reviewId) => {
    const target = reviews.find((r) => r.review_id === reviewId);
    if (!target) return;
    setReviews((prev) => prev.filter((r) => r.review_id !== reviewId));
    notify(`Deleted Review #${reviewId}.`, 'info', () => {
      setReviews((prev) => [target, ...prev]);
      notify(`Restored Review #${reviewId}.`, 'success');
    });
  };

  // --------------------------------------------------------------------------
  // Derived Analytics (100% Dynamic — responds to reviews, PRDs & timeframe)
  // --------------------------------------------------------------------------
  const analytics = useMemo(() => {
    const total = reviews.length;
    const actionable = reviews.filter((r) => r.problem_category !== 'Positive / No Issue');
    const criticalCount = actionable.filter((r) => r.severity === 'Critical').length;
    const highCount = actionable.filter((r) => r.severity === 'High').length;
    const mediumCount = actionable.filter((r) => r.severity === 'Medium').length;
    const critHigh = criticalCount + highCount;

    const faultRatePct = total > 0 ? Math.round((actionable.length / total) * 100) : 0;
    const critSharePct =
      actionable.length > 0 ? Math.round((critHigh / actionable.length) * 100) : 0;

    const avgRating =
      total > 0
        ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 3), 0) / total).toFixed(1)
        : '0.0';

    const catCounts = {};
    reviews.forEach((r) => {
      catCounts[r.problem_category] = (catCounts[r.problem_category] || 0) + 1;
    });

    const actionableCatEntries = Object.entries(catCounts)
      .filter(([name]) => name !== 'Positive / No Issue')
      .sort((a, b) => b[1] - a[1]);

    const topCategory = actionableCatEntries[0]?.[0] || 'None';

    const shortCatLabel = (name) => {
      if (name.includes('Pricing')) return 'Billing';
      if (name.includes('Defects')) return 'Defects';
      if (name.includes('Usability')) return 'UX';
      if (name.includes('Feature')) return 'Features';
      if (name.includes('Performance')) return 'Perf';
      if (name.includes('Onboarding')) return 'Access';
      if (name.includes('Support')) return 'Support';
      if (name.includes('Positive')) return 'Praise';
      return name.slice(0, 8);
    };

    const capsuleData = Object.entries(catCounts)
      .map(([fullName, count]) => ({
        fullName,
        short: shortCatLabel(fullName),
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);

    const maxCapsuleCount = capsuleData.reduce((m, d) => Math.max(m, d.count), 0);

    const coveredReviewIds = new Set(prds.flatMap((p) => p.source_review_ids || []));
    const coveredCount = actionable.filter((r) => coveredReviewIds.has(r.review_id)).length;
    const prdCoveragePct =
      actionable.length > 0 ? Math.round((coveredCount / actionable.length) * 100) : 100;

    const piiScrubbedRows = reviews.filter((r) =>
      /\[(EMAIL|PHONE|NAME)_REDACTED\]/.test(r.clean_review)
    ).length;

    const scale = Math.max(1, total / 14);
    const trendByTimeframe = {
      '7d': [
        { date: 'Dec 15', current: Math.round(6 * scale), previous: Math.round(5 * scale) },
        { date: 'Dec 16', current: Math.round(8 * scale), previous: Math.round(6 * scale) },
        { date: 'Dec 17', current: Math.round(7 * scale), previous: Math.round(7 * scale) },
        { date: 'Dec 18', current: Math.round(10 * scale), previous: Math.round(7 * scale) },
        { date: 'Dec 19', current: Math.round(12 * scale), previous: Math.round(8 * scale) },
        { date: 'Dec 20', current: Math.round(11 * scale), previous: Math.round(9 * scale) },
        { date: 'Dec 21', current: total, previous: Math.round(10 * scale) },
      ],
      '30d': [
        { date: 'Dec 1', current: Math.round(4 * scale), previous: Math.round(3 * scale) },
        { date: 'Dec 5', current: Math.round(7 * scale), previous: Math.round(5 * scale) },
        { date: 'Dec 9', current: Math.round(6 * scale), previous: Math.round(6 * scale) },
        { date: 'Dec 13', current: Math.round(11 * scale), previous: Math.round(7 * scale) },
        { date: 'Dec 17', current: Math.round(9 * scale), previous: Math.round(8 * scale) },
        { date: 'Dec 21', current: total, previous: Math.round(10 * scale) },
      ],
      '90d': [
        { date: 'Oct 1', current: Math.round(3 * scale), previous: Math.round(2 * scale) },
        { date: 'Oct 18', current: Math.round(6 * scale), previous: Math.round(4 * scale) },
        { date: 'Nov 4', current: Math.round(8 * scale), previous: Math.round(5 * scale) },
        { date: 'Nov 20', current: Math.round(9 * scale), previous: Math.round(7 * scale) },
        { date: 'Dec 6', current: Math.round(12 * scale), previous: Math.round(9 * scale) },
        { date: 'Dec 21', current: total, previous: Math.round(10 * scale) },
      ],
    };
    const trendData = trendByTimeframe[timeframe] || trendByTimeframe['30d'];
    const dateRangeLabel =
      timeframe === '7d'
        ? 'Dec 15 – Dec 21, 2026'
        : timeframe === '90d'
        ? 'Oct 1 – Dec 21, 2026'
        : 'Dec 1 – Dec 21, 2026';

    const modMap = {};
    actionable.forEach((r) => {
      modMap[r.product_or_module] = (modMap[r.product_or_module] || 0) + 1;
    });
    const topModules = Object.entries(modMap)
      .map(([module, count]) => ({ module, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const sentimentCounts = ['negative', 'mixed', 'neutral', 'positive'].map((s) => ({
      label: s,
      count: reviews.filter((r) => r.sentiment === s).length,
    }));

    const emergingChallenges = [...actionable]
      .sort(
        (a, b) =>
          (SEVERITY_RANK[a.severity] || 4) - (SEVERITY_RANK[b.severity] || 4) ||
          b.review_id - a.review_id
      )
      .slice(0, 5);

    return {
      total,
      actionableCount: actionable.length,
      criticalCount,
      highCount,
      mediumCount,
      critHigh,
      faultRatePct,
      critSharePct,
      avgRating,
      topCategory,
      catCounts,
      capsuleData,
      maxCapsuleCount,
      prdCoveragePct,
      coveredCount,
      piiScrubbedRows,
      trendData,
      dateRangeLabel,
      topModules,
      sentimentCounts,
      emergingChallenges,
    };
  }, [reviews, prds, timeframe]);

  const uniqueModules = useMemo(
    () => ['All', ...Array.from(new Set(reviews.map((r) => r.product_or_module))).sort()],
    [reviews]
  );

  const hasActiveFilters =
    catFilter !== 'All' ||
    sevFilter !== 'All' ||
    sentFilter !== 'All' ||
    modFilter !== 'All' ||
    searchTerm.trim().length > 0;

  const clearAllFilters = () => {
    setCatFilter('All');
    setSevFilter('All');
    setSentFilter('All');
    setModFilter('All');
    setSearchTerm('');
    setGlobalSearch('');
  };

  const filteredReviews = useMemo(() => {
    return reviews
      .filter((r) => (catFilter === 'All' ? true : r.problem_category === catFilter))
      .filter((r) => (sevFilter === 'All' ? true : r.severity === sevFilter))
      .filter((r) => (sentFilter === 'All' ? true : r.sentiment === sentFilter))
      .filter((r) => (modFilter === 'All' ? true : r.product_or_module === modFilter))
      .filter((r) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.trim().toLowerCase();
        return (
          r.clean_review.toLowerCase().includes(q) ||
          r.identified_challenge.toLowerCase().includes(q) ||
          r.product_or_module.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          (SEVERITY_RANK[a.severity] || 4) - (SEVERITY_RANK[b.severity] || 4) ||
          b.review_id - a.review_id
      );
  }, [reviews, catFilter, sevFilter, sentFilter, modFilter, searchTerm]);

  const handleExportFilteredCsv = (rowsToExport = filteredReviews) => {
    if (rowsToExport.length === 0) {
      notify('No reviews available to export.', 'info');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header =
      'review_id,product_or_module,rating,source,problem_category,severity,sentiment,identified_challenge,clean_review';
    const lines = rowsToExport.map((r) =>
      [
        r.review_id,
        esc(r.product_or_module),
        r.rating,
        esc(r.source),
        esc(r.problem_category),
        esc(r.severity),
        esc(r.sentiment),
        esc(r.identified_challenge),
        esc(r.clean_review),
      ].join(',')
    );
    if (
      triggerFileDownload(
        [header, ...lines].join('\n'),
        'signalprd_categorized_reviews.csv',
        'text/csv;charset=utf-8;'
      )
    ) {
      notify(`Exported ${rowsToExport.length} categorised reviews to CSV.`, 'info');
    }
  };

  // --------------------------------------------------------------------------
  // Command Query Bar Handler (Grounded PM Analysis Panel)
  // --------------------------------------------------------------------------
  const runWorkspaceQuery = (promptText) => {
    const q = String(promptText || '').trim();
    if (!q) return;
    const lower = q.toLowerCase();

    let answer = '';
    let actionLabel = null;
    let actionFn = null;

    if (lower.includes('prd') || lower.includes('draft') || lower.includes('coverage')) {
      answer = `${prds.length} PRD(s) cover ${analytics.prdCoveragePct}% (${analytics.coveredCount}/${analytics.actionableCount}) of actionable faults. Largest cluster: "${analytics.topCategory}" (${analytics.catCounts[analytics.topCategory] || 0} reports).`;
      actionLabel = 'Generate Missing PRDs';
      actionFn = () => handleGeneratePrds('ALL', true);
    } else if (lower.includes('pii') || lower.includes('redact') || lower.includes('privacy')) {
      answer = `PII redaction has scrubbed personal identifiers across ${analytics.piiScrubbedRows} of ${analytics.total} review(s). Raw emails, phone numbers, and names are excluded from PRD drafts.`;
      actionLabel = 'Open Redaction Test';
      actionFn = () => {
        setActiveView('upload');
        handleLoadSinglePiiDemo();
      };
    } else if (lower.includes('critical') || lower.includes('priority') || lower.includes('triage')) {
      answer = `${analytics.criticalCount} Critical and ${analytics.highCount} High issues require attention (${analytics.critSharePct}% of faults). Highest volume is in ${analytics.topCategory}.`;
      actionLabel = 'Filter Critical Only';
      actionFn = () => {
        setSevFilter('Critical');
        setCatFilter('All');
        setActiveView('categories');
      };
    } else {
      answer = `Top category: "${analytics.topCategory}" (${analytics.catCounts[analytics.topCategory] || 0} reports). ${analytics.actionableCount} faults across ${Math.max(0, uniqueModules.length - 1)} modules (avg rating ${analytics.avgRating}★).`;
      actionLabel = 'Open Category Explorer';
      actionFn = () => setActiveView('categories');
    }

    setQueryReply({ prompt: q, answer, actionLabel, actionFn });
    setQueryInput('');
  };

  // --------------------------------------------------------------------------
  // PRD Studio Sync & Actions
  // --------------------------------------------------------------------------
  const activePrd = useMemo(
    () => prds.find((p) => p.prd_id === selectedPrdId) || prds[0] || null,
    [prds, selectedPrdId]
  );

  useEffect(() => {
    if (activePrd) {
      setEditOwner(activePrd.owner_team);
      setEditStatus(activePrd.status);
      setEditMarkdownDraft(activePrd.prd_markdown);
    }
  }, [activePrd?.prd_id, activePrd?.owner_team, activePrd?.status, activePrd?.prd_markdown]);

  const linkedEvidence = useMemo(() => {
    if (!activePrd) return [];
    const idSet = new Set(activePrd.source_review_ids || []);
    return reviews
      .filter((r) => idSet.has(r.review_id))
      .sort(
        (a, b) =>
          (SEVERITY_RANK[a.severity] || 4) - (SEVERITY_RANK[b.severity] || 4) ||
          a.review_id - b.review_id
      );
  }, [activePrd, reviews]);

  const selectPrd = (prd) => {
    setSelectedPrdId(prd.prd_id);
    setEditOwner(prd.owner_team);
    setEditStatus(prd.status);
    setEditMarkdownDraft(prd.prd_markdown);
    setIsEditingPrd(false);
    setEvidenceOpen(false);
  };

  const handleTogglePrdCheckbox = (lineIdx) => {
    if (!activePrd) return;
    const lines = String(activePrd.prd_markdown || '').split('\n');
    const target = lines[lineIdx];
    if (!target) return;
    if (target.trim().startsWith('- [ ] ')) {
      lines[lineIdx] = target.replace('- [ ] ', '- [x] ');
    } else if (target.trim().startsWith('- [x] ') || target.trim().startsWith('- [X] ')) {
      lines[lineIdx] = target.replace(/- \[[xX]\] /, '- [ ] ');
    } else {
      return;
    }
    const updatedMd = lines.join('\n');
    setPrds((prev) =>
      prev.map((p) => (p.prd_id === activePrd.prd_id ? { ...p, prd_markdown: updatedMd } : p))
    );
  };

  const handleSavePrdMeta = () => {
    if (!activePrd) return;
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
    setPrds((prev) =>
      prev.map((p) =>
        p.prd_id === activePrd.prd_id
          ? {
              ...p,
              owner_team: editOwner,
              status: editStatus,
              prd_markdown: isEditingPrd ? editMarkdownDraft : p.prd_markdown,
              updated_at: nowStr,
            }
          : p
      )
    );
    if (isEditingPrd) setIsEditingPrd(false);
    notify(`Saved PRD #${activePrd.prd_id} → ${editOwner} (${editStatus})`);
  };

  const handleSaveEditedMarkdown = () => {
    if (!activePrd) return;
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
    setPrds((prev) =>
      prev.map((p) =>
        p.prd_id === activePrd.prd_id
          ? { ...p, prd_markdown: editMarkdownDraft, updated_at: nowStr }
          : p
      )
    );
    setIsEditingPrd(false);
    notify('Saved custom PRD Markdown edits.');
  };

  const handleExportPrd = (format) => {
    if (!activePrd) return;
    setExportMenuOpen(false);

    const slug = activePrd.problem_category.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const mdContent = isEditingPrd ? editMarkdownDraft : activePrd.prd_markdown;
    const prdSnapshot = {
      ...activePrd,
      owner_team: editOwner,
      status: editStatus,
      prd_markdown: mdContent,
    };

    try {
      if (format === 'pdf') {
        const pdfBytes = generatePrdPdfBytes(prdSnapshot, mdContent, linkedEvidence);
        if (triggerFileDownload(pdfBytes, `prd_${slug}.pdf`, 'application/pdf')) {
          notify(`Downloaded prd_${slug}.pdf (PDF Document)`, 'info');
        }
        return;
      }

      if (format === 'doc') {
        const wordHtml = markdownToHtmlDocument(prdSnapshot, mdContent, linkedEvidence, true);
        if (
          triggerFileDownload(
            `\uFEFF${wordHtml}`,
            `prd_${slug}.doc`,
            'application/msword;charset=utf-8;'
          )
        ) {
          notify(`Downloaded prd_${slug}.doc (Word Document)`, 'info');
        }
        return;
      }

      if (format === 'html') {
        const htmlDoc = markdownToHtmlDocument(prdSnapshot, mdContent, linkedEvidence, false);
        if (
          triggerFileDownload(htmlDoc, `prd_${slug}.html`, 'text/html;charset=utf-8;')
        ) {
          notify(`Downloaded prd_${slug}.html (Web Report)`, 'info');
        }
        return;
      }

      if (format === 'txt') {
        const txtDoc = markdownToPlainText(prdSnapshot, mdContent, linkedEvidence);
        if (
          triggerFileDownload(txtDoc, `prd_${slug}.txt`, 'text/plain;charset=utf-8;')
        ) {
          notify(`Downloaded prd_${slug}.txt (Plain Text)`, 'info');
        }
        return;
      }

      if (format === 'json') {
        const jsonPayload = JSON.stringify(
          {
            exported_at: new Date().toISOString(),
            prd: {
              prd_id: prdSnapshot.prd_id,
              title: prdSnapshot.title,
              problem_category: prdSnapshot.problem_category,
              top_severity: prdSnapshot.top_severity,
              owner_team: prdSnapshot.owner_team,
              status: prdSnapshot.status,
              affected_areas: prdSnapshot.affected_areas,
              review_count: prdSnapshot.review_count,
              model_used: prdSnapshot.model_used,
              updated_at: prdSnapshot.updated_at,
              prd_markdown: mdContent,
            },
            source_evidence: linkedEvidence.map((ev) => ({
              review_id: ev.review_id,
              product_or_module: ev.product_or_module,
              severity: ev.severity,
              sentiment: ev.sentiment,
              clean_review: ev.clean_review,
            })),
          },
          null,
          2
        );
        if (
          triggerFileDownload(
            jsonPayload,
            `prd_${slug}.json`,
            'application/json;charset=utf-8;'
          )
        ) {
          notify(`Downloaded prd_${slug}.json (Structured JSON)`, 'info');
        }
        return;
      }

      // Default: Markdown (.md)
      if (triggerFileDownload(mdContent, `prd_${slug}.md`, 'text/markdown;charset=utf-8;')) {
        notify(`Downloaded prd_${slug}.md (Markdown)`, 'info');
      }
    } catch (err) {
      notify(`Export failed: ${err?.message || 'Unexpected error.'}`, 'error');
    }
  };

  const handleCopyMarkdown = async () => {
    if (!activePrd) return;
    const textToCopy = isEditingPrd ? editMarkdownDraft : activePrd.prd_markdown;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        throw new Error('Fallback');
      }
      setCopiedMd(true);
      notify('Copied PRD Markdown to clipboard.', 'info');
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedMd(true);
        notify('Copied PRD Markdown to clipboard.', 'info');
        setTimeout(() => setCopiedMd(false), 2000);
      } catch {
        notify('Clipboard blocked — use Download (.md) instead.', 'error');
      }
    }
  };

  const handleDeletePrd = (prdId) => {
    const deleted = prds.find((p) => p.prd_id === prdId);
    if (!deleted) return;
    const remaining = prds.filter((p) => p.prd_id !== prdId);
    setPrds(remaining);
    if (selectedPrdId === prdId) {
      setSelectedPrdId(remaining[0]?.prd_id || null);
      setIsEditingPrd(false);
      setEvidenceOpen(false);
    }
    notify(`Deleted PRD "${deleted.problem_category}".`, 'info', () => {
      setPrds((prev) => [deleted, ...prev]);
      setSelectedPrdId(deleted.prd_id);
      notify(`Restored PRD "${deleted.problem_category}".`, 'success');
    });
  };

  const handleResetDemoData = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setReviews(INITIAL_REVIEWS);
    setPrds(INITIAL_PRDS);
    setCategories(DEFAULT_CATEGORIES);
    setSelectedModel('claude-3-5-sonnet');
    setSelectedPrdId(1);
    setStagedCsv(null);
    setImportSummary(null);
    setCsvUploadError('');
    setLastSingleResult(null);
    setQueryReply(null);
    setTaxonomyDirty(false);
    clearAllFilters();
    notify('Restored original 14 sample reviews and 3 PRDs.', 'info');
  };

  // --------------------------------------------------------------------------
  // Category Taxonomy Actions
  // --------------------------------------------------------------------------
  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) {
      notify('Enter a category name first.', 'error');
      return;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      notify(`Category "${trimmed}" already exists.`, 'info');
      return;
    }
    setCategories((prev) => [...prev, trimmed]);
    setNewCatName('');
    setTaxonomyDirty(true);
    notify(`Added category "${trimmed}". Click "Re-classify All Reviews" to apply.`);
  };

  const handleRemoveCategory = (cat) => {
    if (categories.length <= 2) {
      notify('Keep at least 2 categories for classification.', 'error');
      return;
    }
    setCategories((prev) => prev.filter((c) => c !== cat));
    if (catFilter === cat) setCatFilter('All');
    setTaxonomyDirty(true);
    notify(`Removed category "${cat}". Re-classify to remap affected rows.`, 'info');
  };

  const handleResetTaxonomy = () => {
    setCategories(DEFAULT_CATEGORIES);
    setTaxonomyDirty(true);
    notify('Reset taxonomy to 8 default PM categories.', 'info');
  };

  const handleReclassifyAll = () => {
    setIsProcessing(true);
    const activeCats = [...categories];
    setTimeout(() => {
      setReviews((prev) =>
        prev.map((r) => {
          const problem_category = classifyReview(r.clean_review, activeCats, r.rating);
          const severity = detectSeverity(r.clean_review, problem_category);
          const identified_challenge = extractChallenge(r.clean_review, problem_category);
          return { ...r, problem_category, severity, identified_challenge };
        })
      );
      setTaxonomyDirty(false);
      setIsProcessing(false);
      notify(`Re-classified all ${reviews.length} reviews against active taxonomy.`);
    }, 350);
  };

  const toggleExtraWidget = (widgetId) => {
    setActiveExtraWidgets((prev) =>
      prev.includes(widgetId) ? prev.filter((id) => id !== widgetId) : [...prev, widgetId]
    );
  };

  const handleGlobalSearchSubmit = (e) => {
    e.preventDefault();
    setSearchTerm(globalSearch.trim());
    if (globalSearch.trim()) {
      setActiveView('categories');
    }
  };

  const primaryNav = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'upload', label: 'Import Reviews', icon: UploadCloud },
    {
      id: 'categories',
      label: 'Problem Categories',
      icon: Filter,
      badge: analytics.actionableCount,
    },
    { id: 'prd', label: 'PRD Studio', icon: FileText, badge: prds.length },
  ];

  const secondaryNav = [
    { id: 'taxonomy', label: 'Taxonomy & Settings', icon: SlidersHorizontal },
  ];

  const totalSeverityForBar = Math.max(
    1,
    analytics.criticalCount + analytics.highCount + analytics.mediumCount
  );

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-zinc-100 flex font-sans antialiased selection:bg-blue-500/30 selection:text-zinc-100">
      {/* Floating Toast with Optional Undo */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md">
          <div
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-2xl border text-xs font-medium ${
              toast.type === 'error'
                ? 'bg-[#1C1215] border-rose-500/40 text-rose-200'
                : toast.type === 'info'
                ? 'bg-[#14161D] border-zinc-700 text-zinc-100'
                : 'bg-[#101C16] border-emerald-500/35 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              ) : toast.type === 'info' ? (
                <Info className="w-4 h-4 text-blue-400 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            {toast.undoAction && (
              <button
                type="button"
                onClick={toast.undoAction}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 font-semibold transition cursor-pointer flex-shrink-0"
              >
                <Undo2 className="w-3 h-3" />
                Undo
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* ================================================================== */}
      {/* NEUTRAL DARK LEFT SIDEBAR (Linear / Vercel Craftsmanship)          */}
      {/* ================================================================== */}
      <aside
        className={`${
          mobileNavOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden'
        } lg:flex lg:sticky lg:top-0 lg:h-screen ${
          sidebarCollapsed ? 'w-[74px]' : 'w-64'
        } flex-shrink-0 bg-[#0E0E11] border-r border-zinc-800/80 flex-col justify-between p-3.5 transition-all duration-200`}
      >
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-1.5 pt-1">
            <button
              type="button"
              onClick={() => setActiveView('overview')}
              className="flex items-center gap-2.5 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
            >
              <BrandMark />
              {!sidebarCollapsed && (
                <div className="leading-tight">
                  <div className="font-semibold text-zinc-100 text-[15px] tracking-tight">
                    SignalPRD
                  </div>
                  <div className="text-[11px] text-zinc-500">Product Workspace</div>
                </div>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70 transition cursor-pointer"
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 cursor-pointer"
              aria-label="Close Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-1">
            {!sidebarCollapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Workspace
              </div>
            )}
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileNavOpen(false);
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                  } py-2 rounded-lg text-[13px] font-medium transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'bg-zinc-800/90 text-zinc-100 shadow-sm'
                      : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 ${
                        active ? 'text-zinc-100' : 'text-zinc-500'
                      }`}
                    />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && typeof item.badge === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[11px] font-medium tabular-nums ${
                        active
                          ? 'bg-zinc-700 text-zinc-100'
                          : 'bg-zinc-800/80 text-zinc-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Secondary Configuration */}
          <div className="pt-4 border-t border-zinc-800/80 space-y-1">
            {!sidebarCollapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Settings
              </div>
            )}
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileNavOpen(false);
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                  } py-2 rounded-lg text-[13px] font-medium transition cursor-pointer ${
                    active
                      ? 'bg-zinc-800/90 text-zinc-100'
                      : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 ${
                        active ? 'text-zinc-100' : 'text-zinc-500'
                      }`}
                    />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleResetDemoData}
              title={sidebarCollapsed ? 'Reset Sample Data' : undefined}
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
              } py-2 rounded-lg text-[13px] font-medium transition cursor-pointer ${
                confirmReset
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                  : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'
              }`}
            >
              <RotateCcw className="w-4 h-4 flex-shrink-0" />
              {!sidebarCollapsed && (
                <span>{confirmReset ? 'Click again to reset' : 'Reset Sample Data'}</span>
              )}
            </button>
          </div>
        </div>

        {/* Understated Pipeline Status Footer Card (Zero AI-gradient gimmicks) */}
        {!sidebarCollapsed && (
          <div className="rounded-xl bg-[#131316] border border-zinc-800 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                PII Guard Active
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Redaction &amp; clustering configured on{' '}
              <span className="font-mono text-zinc-300">{selectedModel}</span>.
            </p>
            <button
              type="button"
              onClick={() => handleGeneratePrds('ALL', true)}
              disabled={isProcessing}
              className="w-full py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              {isProcessing ? 'Generating...' : 'Generate All PRDs'}
            </button>
          </div>
        )}
      </aside>

      {/* ================================================================== */}
      {/* RIGHT SHELL: STICKY HEADER + MAIN CANVAS                           */}
      {/* ================================================================== */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-[#0E0E11]/90 backdrop-blur-md border-b border-zinc-800/80 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-zinc-800 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              aria-label="Open Navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <form onSubmit={handleGlobalSearchSubmit} className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={globalSearchRef}
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  const v = e.target.value;
                  setGlobalSearch(v);
                  if (activeView === 'categories' || !v) setSearchTerm(v);
                }}
                placeholder="Search reviews, modules, or challenges..."
                className="w-full pl-9 pr-12 py-1.5 text-xs bg-[#16161A] hover:bg-[#1B1B20] focus:bg-[#16161A] text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600 transition"
              />
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-zinc-400 absolute right-2 top-1/2 -translate-y-1/2">
                ⌘K
              </span>
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveView('upload')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/80 text-zinc-100 text-xs font-medium transition cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5 text-zinc-300" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={() =>
                notify(
                  `${analytics.criticalCount} Critical issues & ${prds.length} PRDs active in workspace.`,
                  'info'
                )
              }
              className="relative p-2 rounded-lg bg-[#16161A] hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition cursor-pointer"
              aria-label="Workspace alerts"
            >
              <Bell className="w-4 h-4" />
              {analytics.criticalCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-1.5 ring-2 ring-[#0E0E11]" />
              )}
            </button>
            <div
              className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center select-none"
              title="Product Manager"
            >
              PM
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {/* ============================================================== */}
          {/* VIEW 1: DARK-MODE EXECUTIVE DASHBOARD                          */}
          {/* ============================================================== */}
          {activeView === 'overview' && (
            <div className="space-y-6">
              {/* Header & Action Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">
                    Product Feedback Overview
                  </h1>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Customer faults, category breakdown, and PRD coverage across all product modules.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#131316] border border-zinc-800 text-xs text-zinc-400">
                    <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                    <span className="tabular-nums">{analytics.dateRangeLabel}</span>
                  </div>
                  <select
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    aria-label="Timeframe"
                    className="px-3 py-1.5 rounded-lg bg-[#131316] border border-zinc-800 text-xs font-medium text-zinc-200 focus:outline-none focus:border-zinc-600 cursor-pointer"
                  >
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setWidgetDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131316] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 transition cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5 text-zinc-400" />
                    Widgets
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportFilteredCsv(reviews)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
              </div>

              {/* Top 4 KPI Cards (Focusable <button> elements, 100% live computed metrics) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Reviews Analysed',
                    value: analytics.total.toLocaleString(),
                    tag: `${analytics.avgRating}★ avg`,
                    tone: 'neutral',
                    sub: `${analytics.piiScrubbedRows} rows PII-scrubbed`,
                    icon: Eye,
                    onClick: () => setActiveView('categories'),
                  },
                  {
                    label: 'Actionable Faults',
                    value: analytics.actionableCount.toLocaleString(),
                    tag: `${analytics.faultRatePct}% of total`,
                    tone: analytics.faultRatePct > 60 ? 'warning' : 'neutral',
                    sub: `Top cluster: ${analytics.topCategory.split(' ')[0]}`,
                    icon: AlertCircle,
                    onClick: () => setActiveView('categories'),
                  },
                  {
                    label: 'Critical & High',
                    value: analytics.critHigh.toLocaleString(),
                    tag: `${analytics.criticalCount} Critical`,
                    tone: analytics.criticalCount > 0 ? 'danger' : 'positive',
                    sub: `${analytics.highCount} High · ${analytics.mediumCount} Medium`,
                    icon: Activity,
                    onClick: () => {
                      setSevFilter('Critical');
                      setCatFilter('All');
                      setActiveView('categories');
                    },
                  },
                  {
                    label: 'Active PRDs',
                    value: prds.length.toLocaleString(),
                    tag: `${analytics.prdCoveragePct}% covered`,
                    tone: analytics.prdCoveragePct >= 70 ? 'positive' : 'warning',
                    sub: `${analytics.coveredCount} of ${analytics.actionableCount} faults linked`,
                    icon: FileText,
                    onClick: () => setActiveView('prd'),
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <button
                      type="button"
                      key={kpi.label}
                      onClick={kpi.onClick}
                      className="text-left bg-[#131316] rounded-xl border border-zinc-800/90 hover:border-zinc-700 p-4 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 group"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium text-zinc-400">{kpi.label}</span>
                        <Icon className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 transition" />
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-2xl font-semibold text-zinc-100 tracking-tight tabular-nums">
                          {kpi.value}
                        </span>
                        <StatusTag value={kpi.tag} tone={kpi.tone} />
                      </div>
                      <div className="text-xs text-zinc-500 mt-2">{kpi.sub}</div>
                    </button>
                  );
                })}
              </div>

              {/* Optional Added Widgets */}
              {activeExtraWidgets.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {activeExtraWidgets.includes('module_health') && (
                    <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-zinc-100">
                          Faults by Product Module
                        </h3>
                        <button
                          type="button"
                          onClick={() => toggleExtraWidget('module_health')}
                          className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                          aria-label="Close widget"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="space-y-3">
                        {analytics.topModules.map((m) => (
                          <div key={m.module} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-zinc-300">{m.module}</span>
                              <span className="font-semibold text-zinc-100 tabular-nums">
                                {m.count}
                              </span>
                            </div>
                            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (m.count / Math.max(1, analytics.topModules[0]?.count || 1)) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeExtraWidgets.includes('sentiment_split') && (
                    <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-zinc-100">
                          Customer Sentiment Split
                        </h3>
                        <button
                          type="button"
                          onClick={() => toggleExtraWidget('sentiment_split')}
                          className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                          aria-label="Close widget"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {analytics.sentimentCounts.map((s) => (
                          <div
                            key={s.label}
                            className="p-3 rounded-lg bg-[#19191E] border border-zinc-800"
                          >
                            <div className="text-xs capitalize text-zinc-400">{s.label}</div>
                            <div className="text-xl font-semibold text-zinc-100 mt-0.5 tabular-nums">
                              {s.count}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeExtraWidgets.includes('pii_security') && (
                    <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-semibold text-zinc-100">
                          PII Redaction Audit
                        </h3>
                        <button
                          type="button"
                          onClick={() => toggleExtraWidget('pii_security')}
                          className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                          aria-label="Close widget"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-3 my-2">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-2xl font-semibold text-zinc-100 tabular-nums">
                            100%
                          </div>
                          <div className="text-xs text-zinc-400">
                            {analytics.piiScrubbedRows} review(s) scrubbed
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView('upload')}
                        className="mt-2 text-xs font-medium text-blue-400 hover:text-blue-300 text-left cursor-pointer"
                      >
                        Test PII redaction →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MAIN BENTO GRID: 8 COLS LEFT + 4 COLS RIGHT */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN (8 cols): Trend + Semantic Severity Breakdown & Challenges Table */}
                <div className="xl:col-span-8 space-y-5">
                  <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                      <div className="md:col-span-4 space-y-1.5">
                        <div className="text-xs font-medium text-zinc-400">
                          Review &amp; Fault Volume
                        </div>
                        <div className="text-3xl font-semibold text-zinc-100 tracking-tight tabular-nums pt-1">
                          {analytics.actionableCount}
                          <span className="text-sm font-normal text-zinc-500 ml-1.5">
                            faults
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <StatusTag
                            value={`${analytics.faultRatePct}% fault ratio`}
                            tone={analytics.faultRatePct > 60 ? 'warning' : 'neutral'}
                          />
                        </div>
                        <div className="text-xs text-zinc-500 pt-1">
                          Showing {timeframe === '7d' ? '7-day' : timeframe === '90d' ? '90-day' : '30-day'} window
                        </div>
                      </div>

                      <div className="md:col-span-8 h-48 w-full min-w-0">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                          <AreaChart
                            data={analytics.trendData}
                            margin={{ top: 8, right: 10, left: -24, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="darkBlueArea" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.28} />
                                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                              stroke="#27272A"
                            />
                            <XAxis
                              dataKey="date"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: '#71717A' }}
                            />
                            <YAxis
                              allowDecimals={false}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: '#71717A' }}
                            />
                            <Tooltip content={<DarkTrendTooltip />} />
                            <Area
                              type="monotone"
                              dataKey="previous"
                              name="Prior period"
                              stroke="#52525B"
                              strokeWidth={1.6}
                              strokeDasharray="4 4"
                              fill="transparent"
                            />
                            <Area
                              type="monotone"
                              dataKey="current"
                              name="Reviews analysed"
                              stroke="#3B82F6"
                              strokeWidth={2.2}
                              fill="url(#darkBlueArea)"
                              activeDot={{ r: 4.5, fill: '#3B82F6', stroke: '#0A0A0C', strokeWidth: 2 }}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Semantic Severity Breakdown (Rose = Critical, Amber = High, Sky = Medium) */}
                    <div className="rounded-lg border border-zinc-800 bg-[#19191E] p-4 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-zinc-200">
                          Severity Breakdown
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveView('categories')}
                          className="text-xs text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                        >
                          Inspect all →
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            setSevFilter('Critical');
                            setCatFilter('All');
                            setActiveView('categories');
                          }}
                          className="text-left group cursor-pointer focus:outline-none"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                            <span className="text-lg font-semibold text-zinc-100 group-hover:text-rose-400 transition tabular-nums">
                              {analytics.criticalCount}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5">Critical</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSevFilter('High');
                            setCatFilter('All');
                            setActiveView('categories');
                          }}
                          className="text-left group cursor-pointer focus:outline-none"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                            <span className="text-lg font-semibold text-zinc-100 group-hover:text-amber-400 transition tabular-nums">
                              {analytics.highCount}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5">High Priority</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSevFilter('Medium');
                            setCatFilter('All');
                            setActiveView('categories');
                          }}
                          className="text-left group cursor-pointer focus:outline-none"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                            <span className="text-lg font-semibold text-zinc-100 group-hover:text-sky-400 transition tabular-nums">
                              {analytics.mediumCount}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5">Medium Friction</div>
                        </button>
                      </div>

                      <div className="flex items-center gap-1 h-2 w-full bg-zinc-800/80 rounded-full p-0.5">
                        {analytics.criticalCount > 0 && (
                          <div
                            className="h-full rounded-full bg-rose-500 transition-all"
                            style={{
                              width: `${(analytics.criticalCount / totalSeverityForBar) * 100}%`,
                            }}
                          />
                        )}
                        {analytics.highCount > 0 && (
                          <div
                            className="h-full rounded-full bg-amber-500 transition-all"
                            style={{
                              width: `${(analytics.highCount / totalSeverityForBar) * 100}%`,
                            }}
                          />
                        )}
                        {analytics.mediumCount > 0 && (
                          <div
                            className="h-full rounded-full bg-sky-500 transition-all"
                            style={{
                              width: `${(analytics.mediumCount / totalSeverityForBar) * 100}%`,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Top Customer Challenges Table */}
                  <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-sm font-semibold text-zinc-100">
                        Priority Customer Challenges
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('categories')}
                        className="text-xs font-medium text-zinc-400 hover:text-zinc-100 inline-flex items-center gap-1 cursor-pointer transition"
                      >
                        View all <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-zinc-800 text-xs font-medium text-zinc-500">
                            <th className="pb-3 pr-3">ID</th>
                            <th className="pb-3 pr-3">Challenge &amp; Module</th>
                            <th className="pb-3 pr-3">Category</th>
                            <th className="pb-3 pr-3">Severity</th>
                            <th className="pb-3 pr-3">Rating</th>
                            <th className="pb-3 text-right">Spec</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/70 text-xs">
                          {analytics.emergingChallenges.map((item) => (
                            <tr
                              key={item.review_id}
                              className="hover:bg-zinc-800/30 transition"
                            >
                              <td className="py-3 pr-3 font-mono text-zinc-500 tabular-nums">
                                #{String(item.review_id).padStart(4, '0')}
                              </td>
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-7 h-7 rounded-md bg-[#19191E] border border-zinc-800 flex items-center justify-center text-zinc-300 font-semibold text-[11px] flex-shrink-0">
                                    {item.product_or_module.slice(0, 2).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-medium text-zinc-200 truncate max-w-[240px] lg:max-w-[300px]">
                                      {item.identified_challenge}
                                    </div>
                                    <div className="text-xs text-zinc-500">
                                      {item.product_or_module}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 pr-3 text-zinc-400 whitespace-nowrap">
                                {item.problem_category.split(' ')[0]}
                              </td>
                              <td className="py-3 pr-3">
                                <Pill
                                  text={item.severity}
                                  styleClass={SEVERITY_STYLES[item.severity]}
                                />
                              </td>
                              <td className="py-3 pr-3 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1 text-zinc-300 tabular-nums">
                                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                  {Number(item.rating).toFixed(1)}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleGeneratePrds(item.problem_category, true)}
                                  className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-100 text-zinc-200 hover:text-zinc-950 border border-zinc-700 hover:border-zinc-100 text-xs font-medium transition cursor-pointer"
                                >
                                  Draft PRD
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN (4 cols): Category Volume + Coverage Gauge + Quick PM Command Panel */}
                <div className="xl:col-span-4 space-y-5">
                  {/* Top Problem Categories Bar Chart */}
                  <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-sm font-semibold text-zinc-100">
                        Top Problem Categories
                      </h2>
                      <span className="text-xs text-zinc-500">Click bar to filter</span>
                    </div>
                    <div className="h-44 w-full min-w-0">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <BarChart
                          data={analytics.capsuleData}
                          margin={{ top: 18, right: 4, left: 4, bottom: 0 }}
                        >
                          <XAxis
                            dataKey="short"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 11, fill: '#A1A1AA' }}
                          />
                          <Tooltip
                            cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                            contentStyle={{
                              backgroundColor: '#18181B',
                              borderRadius: '8px',
                              border: '1px solid #3F3F46',
                              color: '#F4F4F5',
                              fontSize: '12px',
                            }}
                            formatter={(val, _, item) => [
                              `${val} reviews`,
                              item?.payload?.fullName || 'Category',
                            ]}
                          />
                          <Bar
                            dataKey="count"
                            radius={[6, 6, 4, 4]}
                            barSize={26}
                            className="cursor-pointer"
                            onClick={(data) => {
                              const full = data?.fullName || data?.payload?.fullName;
                              if (full) {
                                setCatFilter(full);
                                setActiveView('categories');
                              }
                            }}
                          >
                            {analytics.capsuleData.map((entry) => (
                              <Cell
                                key={entry.fullName}
                                fill={
                                  entry.count === analytics.maxCapsuleCount && entry.count > 0
                                    ? '#3B82F6'
                                    : '#27272A'
                                }
                              />
                            ))}
                            <LabelList
                              dataKey="count"
                              position="top"
                              style={{ fontSize: '11px', fontWeight: 600, fill: '#E4E4E7' }}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Dynamic PRD Coverage Rate Gauge */}
                  <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-sm font-semibold text-zinc-100">
                        PRD Coverage Rate
                      </h2>
                      <span className="text-xs text-zinc-500 tabular-nums">
                        {analytics.coveredCount}/{analytics.actionableCount} linked
                      </span>
                    </div>
                    <SegmentedArcGauge
                      percentage={analytics.prdCoveragePct}
                      targetLabel="Target: 80% fault coverage"
                    />
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setActiveView('prd')}
                        className="px-4 py-1.5 rounded-lg bg-[#19191E] hover:bg-zinc-800 border border-zinc-700/80 text-xs font-medium text-zinc-200 transition cursor-pointer"
                      >
                        Open PRD Studio
                      </button>
                    </div>
                  </div>

                  {/* Clean Grounded PM Quick-Query Panel (Replaces glowing orb AI card) */}
                  <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-zinc-400" />
                        <h2 className="text-sm font-semibold text-zinc-100">
                          Quick Triage Query
                        </h2>
                      </div>
                      <span className="text-xs text-zinc-500">Workspace</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        {
                          label: 'PRD Coverage',
                          prompt: 'Check PRD coverage and draft missing specs',
                        },
                        {
                          label: 'Top Faults',
                          prompt: 'What are the top customer faults?',
                        },
                        {
                          label: 'PII Audit',
                          prompt: 'Check PII redaction status',
                        },
                        {
                          label: 'Critical Triage',
                          prompt: 'Show critical and high priority issues',
                        },
                      ].map((item) => (
                        <button
                          type="button"
                          key={item.label}
                          onClick={() => runWorkspaceQuery(item.prompt)}
                          className="px-3 py-2 rounded-lg bg-[#19191E] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-zinc-100 transition cursor-pointer text-left"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {queryReply && (
                      <div className="p-3.5 rounded-lg bg-[#19191E] border border-zinc-700/80 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-zinc-300">Summary</span>
                          <button
                            type="button"
                            onClick={() => setQueryReply(null)}
                            className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                            aria-label="Clear query summary"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-zinc-300 leading-relaxed">{queryReply.answer}</p>
                        {queryReply.actionLabel && (
                          <button
                            type="button"
                            onClick={queryReply.actionFn}
                            className="px-3 py-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs transition cursor-pointer"
                          >
                            {queryReply.actionLabel}
                          </button>
                        )}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runWorkspaceQuery(queryInput);
                      }}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#19191E] border border-zinc-800 focus-within:border-zinc-600 transition"
                    >
                      <input
                        type="text"
                        value={queryInput}
                        onChange={(e) => setQueryInput(e.target.value)}
                        placeholder="Query faults, PII audit, or PRD gaps..."
                        className="flex-1 min-w-0 bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="p-1.5 rounded-md bg-zinc-800 hover:bg-zinc-100 text-zinc-300 hover:text-zinc-950 transition cursor-pointer"
                        aria-label="Run query"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 2: IMPORT REVIEWS & CSV                                   */}
          {/* ============================================================== */}
          {activeView === 'upload' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">
                  Import Reviews &amp; CSV
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Upload any CSV file (auto-detects delimiters &amp; columns), paste raw CSV rows, or test a single review.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Primary: CSV Upload & Mapper */}
                <div className="lg:col-span-7 bg-[#131316] rounded-xl border border-zinc-800/90 p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex p-1 rounded-lg bg-[#19191E] border border-zinc-800">
                      <button
                        type="button"
                        onClick={() => {
                          setUploadMode('file');
                          setCsvUploadError('');
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                          uploadMode === 'file'
                            ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Upload CSV File
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadMode('paste');
                          setCsvUploadError('');
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                          uploadMode === 'paste'
                            ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Paste CSV Text
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTestTenRowSample}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 text-xs font-medium transition cursor-pointer"
                      >
                        Test 10-Row Sample
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSampleCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#19191E] hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Sample CSV
                      </button>
                    </div>
                  </div>

                  {csvUploadError && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                      <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                      <span>{csvUploadError}</span>
                    </div>
                  )}

                  {importSummary && (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <div className="text-xs text-emerald-200">
                          <div className="font-semibold text-sm text-emerald-100">
                            Imported &amp; analysed {importSummary.imported} reviews
                            {importSummary.filename ? ` from ${importSummary.filename}` : ''}
                          </div>
                          <div className="mt-0.5 text-emerald-300/90">
                            <strong>{importSummary.faults}</strong> actionable faults detected ·{' '}
                            <strong>{importSummary.piiRedacted}</strong> PII items redacted
                            {importSummary.detectedTextColumn
                              ? ` · Column: "${importSummary.detectedTextColumn}"`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pl-7">
                        <button
                          type="button"
                          onClick={() => setActiveView('categories')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold transition cursor-pointer"
                        >
                          View Categories
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGeneratePrds('ALL', true)}
                          className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 text-xs font-medium transition cursor-pointer"
                        >
                          Generate PRDs
                        </button>
                        {importSummary.rawText && (
                          <button
                            type="button"
                            onClick={handleRemapLastImport}
                            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 text-xs font-medium transition cursor-pointer"
                          >
                            Wrong column? Remap
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {uploadMode === 'file' && !stagedCsv && (
                    <div className="space-y-3">
                      <div
                        onDragEnter={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsDragging(true);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsDragging(true);
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsDragging(false);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsDragging(false);
                          const file = e.dataTransfer?.files?.[0];
                          if (file) processCsvFile(file);
                        }}
                        className={`relative border border-dashed rounded-xl p-8 text-center transition ${
                          isDragging
                            ? 'border-blue-500 bg-blue-500/10'
                            : 'border-zinc-700 bg-[#19191E] hover:border-zinc-500'
                        }`}
                      >
                        <input
                          id="signalprd-csv-input"
                          ref={fileInputRef}
                          type="file"
                          onChange={handleFileInputChange}
                          aria-label="Upload CSV file"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="w-11 h-11 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-center mx-auto mb-3 pointer-events-none">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div className="text-sm font-medium text-zinc-100 pointer-events-none">
                          Click to browse or drag &amp; drop a CSV file
                        </div>
                        <div className="text-xs text-zinc-400 mt-1 mb-4 pointer-events-none">
                          Supports comma, semicolon, or tab delimiters · Excel UTF-8 safe
                        </div>
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-semibold pointer-events-none">
                          Browse CSV File
                        </span>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={autoImportOnUpload}
                          onChange={(e) => setAutoImportOnUpload(e.target.checked)}
                          className="rounded border-zinc-600 bg-zinc-900 accent-blue-500"
                        />
                        <span>
                          <strong className="text-zinc-200">Auto-import immediately</strong> on file selection (uncheck to preview/map columns first)
                        </span>
                      </label>
                    </div>
                  )}

                  {uploadMode === 'paste' && (
                    <div className="space-y-3">
                      <textarea
                        rows={6}
                        value={pastedCsvText}
                        onChange={(e) => setPastedCsvText(e.target.value)}
                        placeholder={
                          'product,rating,feedback\nCheckout,1,"UPI payment failed with 502 error!"\nMobile App,2,"Navigation drawer overlaps Save button."'
                        }
                        className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#19191E] text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleParsePastedCsv}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Parse Pasted CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => setPastedCsvText(TEN_ROW_SAMPLE_CSV)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-800 bg-[#19191E] hover:bg-zinc-800 text-zinc-300 text-xs font-medium transition cursor-pointer"
                        >
                          Fill Sample CSV Text
                        </button>
                      </div>
                    </div>
                  )}

                  {stagedCsv && (
                    <div className="p-4 rounded-xl bg-[#19191E] border border-zinc-700 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-medium text-blue-400">
                            CSV Ready to Import
                          </div>
                          <div className="text-sm font-semibold text-zinc-100 mt-0.5">
                            {stagedCsv.filename}{' '}
                            <span className="font-normal text-zinc-400">
                              ({stagedCsv.rows.length} rows · delimiter:{' '}
                              {stagedCsv.delimiter === '\t' ? 'TAB' : `"${stagedCsv.delimiter}"`})
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={stagedCsv.hasHeader}
                              onChange={(e) => handleToggleCsvHeader(e.target.checked)}
                              className="rounded border-zinc-600 bg-zinc-900 accent-blue-500"
                            />
                            First row is header
                          </label>
                          <button
                            type="button"
                            onClick={() => setStagedCsv(null)}
                            className="text-xs font-medium text-zinc-400 hover:text-rose-400 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1">
                            Review Text Column *
                          </label>
                          <select
                            value={colMap.textCol}
                            onChange={(e) =>
                              setColMap((prev) => ({ ...prev, textCol: Number(e.target.value) }))
                            }
                            className="w-full px-3 py-2 text-xs bg-[#131316] text-zinc-100 border border-blue-500/50 rounded-lg focus:outline-none"
                          >
                            {stagedCsv.headers.map((h, i) => (
                              <option key={`${h}-${i}`} value={i}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-400 mb-1">
                            Product / Module Column
                          </label>
                          <select
                            value={colMap.moduleCol}
                            onChange={(e) =>
                              setColMap((prev) => ({ ...prev, moduleCol: Number(e.target.value) }))
                            }
                            className="w-full px-3 py-2 text-xs bg-[#131316] text-zinc-200 border border-zinc-800 rounded-lg focus:outline-none"
                          >
                            <option value={-1}>None (default: General)</option>
                            {stagedCsv.headers.map((h, i) => (
                              <option key={`${h}-${i}`} value={i}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-400 mb-1">
                            Star Rating Column
                          </label>
                          <select
                            value={colMap.ratingCol}
                            onChange={(e) =>
                              setColMap((prev) => ({ ...prev, ratingCol: Number(e.target.value) }))
                            }
                            className="w-full px-3 py-2 text-xs bg-[#131316] text-zinc-200 border border-zinc-800 rounded-lg focus:outline-none"
                          >
                            <option value={-1}>None (default: 3)</option>
                            {stagedCsv.headers.map((h, i) => (
                              <option key={`${h}-${i}`} value={i}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-400 mb-1">
                            Source / Channel Column
                          </label>
                          <select
                            value={colMap.sourceCol}
                            onChange={(e) =>
                              setColMap((prev) => ({ ...prev, sourceCol: Number(e.target.value) }))
                            }
                            className="w-full px-3 py-2 text-xs bg-[#131316] text-zinc-200 border border-zinc-800 rounded-lg focus:outline-none"
                          >
                            <option value={-1}>None (default: CSV Upload)</option>
                            {stagedCsv.headers.map((h, i) => (
                              <option key={`${h}-${i}`} value={i}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="overflow-x-auto bg-[#131316] border border-zinc-800 rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#19191E] border-b border-zinc-800 text-zinc-400 font-medium">
                              <th className="py-2 px-3">Module</th>
                              <th className="py-2 px-3">Rating</th>
                              <th className="py-2 px-3">Review Text Preview</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/70">
                            {stagedCsv.rows.slice(0, 5).map((r, idx) => (
                              <tr key={idx}>
                                <td className="py-2 px-3 text-zinc-200 whitespace-nowrap">
                                  {colMap.moduleCol >= 0 ? r[colMap.moduleCol] || 'General' : 'General'}
                                </td>
                                <td className="py-2 px-3 text-zinc-400 whitespace-nowrap tabular-nums">
                                  {colMap.ratingCol >= 0 ? r[colMap.ratingCol] || '3' : '3'}
                                </td>
                                <td className="py-2 px-3 text-zinc-300 max-w-md truncate">
                                  {r[colMap.textCol] || ''}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <button
                        type="button"
                        onClick={handleImportMappedCsv}
                        disabled={isProcessing}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-xs font-semibold transition cursor-pointer"
                      >
                        {isProcessing
                          ? 'Redacting PII & Categorising...'
                          : `Import & Analyse ${stagedCsv.rows.length} Review(s)`}
                      </button>
                    </div>
                  )}
                </div>

                {/* Secondary: Single Review Analyser */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <h2 className="text-sm font-semibold text-zinc-100">
                        Single Review Analyser
                      </h2>
                      <button
                        type="button"
                        onClick={handleLoadSinglePiiDemo}
                        className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
                      >
                        Fill PII Demo
                      </button>
                    </div>
                    <form onSubmit={handleSingleSubmit} className="space-y-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-zinc-400 mb-1">
                            Product / Module
                          </label>
                          <input
                            type="text"
                            value={singleModule}
                            onChange={(e) => setSingleModule(e.target.value)}
                            placeholder="e.g., Checkout"
                            className="w-full px-3 py-2 text-xs bg-[#19191E] text-zinc-100 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-400 mb-1">
                            Source
                          </label>
                          <select
                            value={singleSource}
                            onChange={(e) => setSingleSource(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-[#19191E] text-zinc-100 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                          >
                            {SOURCES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1">
                          Customer Rating:{' '}
                          <span className="text-zinc-100 font-semibold tabular-nums">
                            {singleRating} / 5
                          </span>
                        </label>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          value={singleRating}
                          onChange={(e) => setSingleRating(Number(e.target.value))}
                          className="w-full accent-blue-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1">
                          Customer Review Text
                        </label>
                        <textarea
                          rows={4}
                          value={singleText}
                          onChange={(e) => setSingleText(e.target.value)}
                          placeholder="Paste a customer complaint, bug report, or feedback..."
                          className="w-full px-3 py-2 text-xs bg-[#19191E] text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isProcessing}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-xs font-semibold transition cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        {isProcessing ? 'Analysing...' : 'Redact & Analyse Review'}
                      </button>
                    </form>
                  </div>

                  {lastSingleResult && (
                    <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill
                          text={lastSingleResult.severity}
                          styleClass={SEVERITY_STYLES[lastSingleResult.severity]}
                        />
                        <Pill
                          text={lastSingleResult.problem_category}
                          styleClass="bg-zinc-800 text-zinc-200 border-zinc-700"
                        />
                        <Pill
                          text={lastSingleResult.sentiment}
                          styleClass={SENTIMENT_STYLES[lastSingleResult.sentiment]}
                        />
                      </div>
                      <div className="text-xs text-zinc-400">
                        Fault:{' '}
                        <span className="text-zinc-200 font-medium">
                          {lastSingleResult.identified_challenge}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5">
                        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs">
                          <div className="font-semibold text-amber-300 mb-1">
                            Before (Raw Input)
                          </div>
                          <p className="text-amber-100/90 leading-relaxed">
                            {lastSingleResult.raw_text}
                          </p>
                        </div>
                        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs">
                          <div className="font-semibold text-emerald-300 mb-1">
                            After (PII Redacted · {lastSingleResult.redactedCount} scrubbed)
                          </div>
                          <p className="text-emerald-100/90 leading-relaxed">
                            {lastSingleResult.clean_review}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCatFilter(lastSingleResult.problem_category);
                            setActiveView('categories');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-zinc-700 bg-[#19191E] hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition cursor-pointer"
                        >
                          View in Category
                        </button>
                        {lastSingleResult.problem_category !== 'Positive / No Issue' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleGeneratePrds(lastSingleResult.problem_category, true)
                            }
                            className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer"
                          >
                            Draft PRD
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 3: PROBLEM CATEGORIES EXPLORER                            */}
          {/* ============================================================== */}
          {activeView === 'categories' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">
                    Problem Categories
                  </h1>
                  <p className="text-xs text-zinc-400 mt-1">
                    Inspect customer faults by category, adjust classifications inline, and draft targeted PRDs.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportFilteredCsv(filteredReviews)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-[#131316] hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export ({filteredReviews.length})
                  </button>
                  {catFilter !== 'All' && catFilter !== 'Positive / No Issue' && (
                    <button
                      type="button"
                      onClick={() => handleGeneratePrds(catFilter, true)}
                      disabled={isProcessing}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-xs font-semibold transition cursor-pointer"
                    >
                      Generate PRD for {catFilter}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCatFilter('All')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    catFilter === 'All'
                      ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
                      : 'bg-[#131316] text-zinc-400 border-zinc-800 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  All ({reviews.length})
                </button>
                {categories.map((cat) => {
                  const count = analytics.catCounts[cat] || 0;
                  const active = catFilter === cat;
                  return (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setCatFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        active
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
                          : 'bg-[#131316] text-zinc-400 border-zinc-800 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="relative lg:col-span-2">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setGlobalSearch(e.target.value);
                      }}
                      placeholder="Search scrubbed reviews or challenges..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#19191E] text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                    />
                  </div>
                  <select
                    value={sevFilter}
                    onChange={(e) => setSevFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-[#19191E] text-zinc-200 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                  >
                    <option value="All">All Severities</option>
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sentFilter}
                    onChange={(e) => setSentFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-[#19191E] text-zinc-200 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                  >
                    <option value="All">All Sentiments</option>
                    {['negative', 'mixed', 'neutral', 'positive'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={modFilter}
                    onChange={(e) => setModFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-[#19191E] text-zinc-200 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                  >
                    {uniqueModules.map((m) => (
                      <option key={m} value={m}>
                        {m === 'All' ? 'All Products / Modules' : m}
                      </option>
                    ))}
                  </select>
                </div>
                {hasActiveFilters && (
                  <div className="flex items-center justify-between pt-1 text-xs text-zinc-400">
                    <span>
                      Showing <strong className="text-zinc-200">{filteredReviews.length}</strong> of{' '}
                      {reviews.length} reviews
                    </span>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Filters
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-[#131316] rounded-xl border border-zinc-800/90 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#19191E] border-b border-zinc-800 text-xs font-medium text-zinc-400">
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Module</th>
                        <th className="py-3 px-4">Problem Category</th>
                        <th className="py-3 px-4">Severity</th>
                        <th className="py-3 px-4">Identified Challenge</th>
                        <th className="py-3 px-4">Scrubbed Review</th>
                        <th className="py-3 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70 text-xs">
                      {filteredReviews.map((r) => (
                        <tr key={r.review_id} className="hover:bg-zinc-800/30 transition">
                          <td className="py-3 px-4 font-mono text-zinc-500 tabular-nums">
                            #{String(r.review_id).padStart(4, '0')}
                          </td>
                          <td className="py-3 px-4 font-medium text-zinc-200 whitespace-nowrap">
                            {r.product_or_module}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <select
                              value={r.problem_category}
                              onChange={(e) =>
                                handleUpdateReviewField(r.review_id, 'problem_category', e.target.value)
                              }
                              aria-label={`Category for review ${r.review_id}`}
                              className="px-2.5 py-1 text-xs font-medium text-zinc-200 bg-[#19191E] border border-zinc-700 rounded-md focus:outline-none cursor-pointer"
                            >
                              {Array.from(new Set([...categories, r.problem_category])).map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={r.severity}
                              onChange={(e) =>
                                handleUpdateReviewField(r.review_id, 'severity', e.target.value)
                              }
                              aria-label={`Severity for review ${r.review_id}`}
                              className={`px-2.5 py-1 text-xs font-medium rounded-md border bg-[#131316] focus:outline-none cursor-pointer ${SEVERITY_STYLES[r.severity]}`}
                            >
                              {SEVERITIES.map((s) => (
                                <option key={s} value={s} className="bg-[#131316] text-zinc-100">
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4 font-medium text-zinc-200 min-w-[200px]">
                            {r.identified_challenge}
                          </td>
                          <td className="py-3 px-4 text-zinc-400 min-w-[260px] leading-relaxed">
                            {r.clean_review}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(r.review_id)}
                              className="p-1.5 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                              title="Delete review"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredReviews.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-zinc-500">
                            No reviews match the selected filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 4: PRD STUDIO & EXPORT                                    */}
          {/* ============================================================== */}
          {activeView === 'prd' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">
                    PRD Studio
                  </h1>
                  <p className="text-xs text-zinc-400 mt-1">
                    Review, edit, check off acceptance criteria, assign owners, and export 7-section PRDs.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={prdGenCategory}
                    onChange={(e) => setPrdGenCategory(e.target.value)}
                    aria-label="Target category for PRD generation"
                    className="px-3 py-1.5 text-xs font-medium bg-[#131316] text-zinc-200 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                  >
                    <option value="ALL">All Actionable Categories</option>
                    {categories
                      .filter((c) => c !== 'Positive / No Issue')
                      .map((c) => (
                        <option key={c} value={c}>
                          {c} ({analytics.catCounts[c] || 0})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleGeneratePrds(prdGenCategory, true)}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-xs font-semibold transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                    {prdGenCategory === 'ALL' ? 'Generate / Refresh All' : 'Generate PRD'}
                  </button>
                </div>
              </div>

              {prds.length === 0 ? (
                <div className="bg-[#131316] rounded-xl border border-zinc-800 p-10 text-center space-y-3">
                  <FileText className="w-8 h-8 text-zinc-600 mx-auto" />
                  <div className="text-sm font-medium text-zinc-300">No PRDs generated yet</div>
                  <p className="text-xs text-zinc-500">
                    Click &ldquo;Generate / Refresh All&rdquo; above to create PRDs from your analysed reviews.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-4 space-y-2.5">
                    {prds.map((p) => {
                      const isSel = activePrd && p.prd_id === activePrd.prd_id;
                      return (
                        <button
                          type="button"
                          key={p.prd_id}
                          onClick={() => selectPrd(p)}
                          className={`w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                            isSel
                              ? 'bg-[#19191E] border-zinc-600 shadow-sm'
                              : 'bg-[#131316] border-zinc-800/90 hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <Pill
                              text={p.top_severity}
                              styleClass={SEVERITY_STYLES[p.top_severity]}
                            />
                            <span className="text-xs text-zinc-500 tabular-nums">
                              {p.review_count} reviews
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-zinc-100 leading-snug">
                            {p.problem_category}
                          </div>
                          <div className="mt-2 flex items-center justify-between text-xs text-zinc-400">
                            <span>{p.owner_team}</span>
                            <span className="font-medium text-zinc-300">{p.status}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activePrd && (
                    <div className="lg:col-span-8 bg-[#131316] rounded-xl border border-zinc-800/90 p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div>
                          <h2 className="text-lg font-semibold text-zinc-100">
                            {activePrd.title}
                          </h2>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <Pill
                              text={activePrd.top_severity}
                              styleClass={SEVERITY_STYLES[activePrd.top_severity]}
                            />
                            <span className="px-2.5 py-0.5 rounded-md bg-[#19191E] border border-zinc-800 text-zinc-300">
                              Affected: {activePrd.affected_areas.join(', ')}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md bg-[#19191E] border border-zinc-800 text-zinc-300 tabular-nums">
                              {activePrd.review_count} Linked Reviews
                            </span>
                            {activePrd.model_used && (
                              <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-400 font-mono text-xs">
                                {activePrd.model_used}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditingPrd) {
                                handleSaveEditedMarkdown();
                              } else {
                                setEditMarkdownDraft(activePrd.prd_markdown);
                                setIsEditingPrd(true);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-[#19191E] hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition cursor-pointer"
                          >
                            {isEditingPrd ? (
                              <>
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                                Save &amp; Preview
                              </>
                            ) : (
                              <>
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleCopyMarkdown}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-[#19191E] hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition cursor-pointer"
                          >
                            {copiedMd ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedMd ? 'Copied' : 'Copy'}
                          </button>

                          {/* Multi-Format PRD Export Dropdown */}
                          <div className="relative" ref={exportMenuRef}>
                            <button
                              type="button"
                              onClick={() => setExportMenuOpen((open) => !open)}
                              aria-haspopup="menu"
                              aria-expanded={exportMenuOpen}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  exportMenuOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            {exportMenuOpen && (
                              <div
                                role="menu"
                                className="absolute right-0 mt-2 w-64 rounded-xl bg-[#16161A] border border-zinc-700/90 shadow-2xl p-1.5 z-30"
                              >
                                <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                                  Export PRD Format
                                </div>
                                {[
                                  {
                                    id: 'pdf',
                                    ext: 'PDF',
                                    label: 'PDF Document',
                                    desc: 'Executive multi-page report + evidence',
                                    badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
                                  },
                                  {
                                    id: 'doc',
                                    ext: 'DOC',
                                    label: 'Word Document',
                                    desc: 'Editable in MS Word & Google Docs',
                                    badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
                                  },
                                  {
                                    id: 'md',
                                    ext: 'MD',
                                    label: 'Markdown Spec',
                                    desc: 'Ideal for GitHub, Linear & Notion',
                                    badge: 'bg-zinc-800 text-zinc-200 border-zinc-700',
                                  },
                                  {
                                    id: 'html',
                                    ext: 'HTML',
                                    label: 'Formatted Web Report',
                                    desc: 'Standalone styled HTML document',
                                    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
                                  },
                                  {
                                    id: 'txt',
                                    ext: 'TXT',
                                    label: 'Plain Text',
                                    desc: 'Clean copy for Jira, Slack or email',
                                    badge: 'bg-zinc-800 text-zinc-300 border-zinc-700',
                                  },
                                  {
                                    id: 'json',
                                    ext: 'JSON',
                                    label: 'Structured JSON',
                                    desc: 'Machine-readable PRD + linked reviews',
                                    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
                                  },
                                ].map((fmt) => (
                                  <button
                                    key={fmt.id}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => handleExportPrd(fmt.id)}
                                    className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left transition cursor-pointer"
                                  >
                                    <span
                                      className={`w-11 text-center py-0.5 rounded text-[10px] font-mono font-semibold border flex-shrink-0 ${fmt.badge}`}
                                    >
                                      {fmt.ext}
                                    </span>
                                    <div className="min-w-0">
                                      <div className="text-xs font-medium text-zinc-100">
                                        {fmt.label}
                                      </div>
                                      <div className="text-[11px] text-zinc-400 truncate">
                                        {fmt.desc}
                                      </div>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeletePrd(activePrd.prd_id)}
                            className="p-1.5 rounded-lg border border-zinc-800 hover:border-rose-500/40 hover:bg-rose-500/10 text-zinc-500 hover:text-rose-400 transition cursor-pointer"
                            title="Delete PRD"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="border border-zinc-800 rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setEvidenceOpen(!evidenceOpen)}
                          className="w-full flex items-center justify-between px-4 py-3 bg-[#19191E] hover:bg-zinc-800/70 text-xs font-medium text-zinc-200 transition cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-zinc-400" />
                            Source Customer Evidence ({linkedEvidence.length} scrubbed reviews)
                          </span>
                          {evidenceOpen ? (
                            <ChevronDown className="w-4 h-4 text-zinc-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-zinc-400" />
                          )}
                        </button>
                        {evidenceOpen && (
                          <div className="divide-y divide-zinc-800 bg-[#131316]">
                            {linkedEvidence.map((ev) => (
                              <div key={ev.review_id} className="p-3.5 text-xs space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-zinc-500">
                                    #{ev.review_id}
                                  </span>
                                  <span className="font-medium text-zinc-200">
                                    {ev.product_or_module}
                                  </span>
                                  <Pill
                                    text={ev.severity}
                                    styleClass={SEVERITY_STYLES[ev.severity]}
                                  />
                                </div>
                                <p className="text-zinc-400 leading-relaxed">
                                  {ev.clean_review}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="p-4 rounded-lg bg-[#19191E] border border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <div>
                          <label className="block text-xs font-medium text-zinc-400 mb-1">
                            Owner Team
                          </label>
                          <select
                            value={editOwner}
                            onChange={(e) => setEditOwner(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-[#131316] text-zinc-100 border border-zinc-700 rounded-lg focus:outline-none"
                          >
                            {OWNER_TEAMS.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-400 mb-1">
                            Workflow Status
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-[#131316] text-zinc-100 border border-zinc-700 rounded-lg focus:outline-none"
                          >
                            {WORKFLOW_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={handleSavePrdMeta}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          Save Assignment
                        </button>
                      </div>

                      <div className="pt-1">
                        {isEditingPrd ? (
                          <div className="space-y-2.5">
                            <textarea
                              rows={16}
                              value={editMarkdownDraft}
                              onChange={(e) => setEditMarkdownDraft(e.target.value)}
                              className="w-full p-3.5 text-xs font-mono bg-[#19191E] text-zinc-100 border border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-500 leading-relaxed"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleSaveEditedMarkdown}
                                className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold cursor-pointer"
                              >
                                Save Markdown
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditMarkdownDraft(activePrd.prd_markdown);
                                  setIsEditingPrd(false);
                                }}
                                className="px-4 py-2 rounded-lg border border-zinc-700 bg-[#19191E] hover:bg-zinc-800 text-zinc-300 text-xs font-medium cursor-pointer"
                              >
                                Discard Changes
                              </button>
                            </div>
                          </div>
                        ) : (
                          <MarkdownRenderer
                            markdown={activePrd.prd_markdown}
                            onToggleCheckbox={handleTogglePrdCheckbox}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 5: TAXONOMY & SETTINGS                                    */}
          {/* ============================================================== */}
          {activeView === 'taxonomy' && (
            <div className="space-y-6 max-w-3xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">
                    Taxonomy &amp; Settings
                  </h1>
                  <p className="text-xs text-zinc-400 mt-1">
                    Customise problem categories and re-classify all reviews on demand.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetTaxonomy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-[#131316] hover:bg-zinc-800 text-zinc-200 text-xs font-medium transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Defaults
                  </button>
                  <button
                    type="button"
                    onClick={handleReclassifyAll}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 text-zinc-950 text-xs font-semibold transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                    Re-classify All Reviews
                  </button>
                </div>
              </div>

              {taxonomyDirty && (
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
                  <span className="flex items-center gap-2 font-medium">
                    <Info className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    Taxonomy modified. Click &ldquo;Re-classify All Reviews&rdquo; to apply changes.
                  </span>
                  <button
                    type="button"
                    onClick={handleReclassifyAll}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold flex-shrink-0 cursor-pointer"
                  >
                    Apply Now
                  </button>
                </div>
              )}

              <div className="bg-[#131316] rounded-xl border border-zinc-800/90 p-5 space-y-4">
                <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Add custom problem category (e.g., Security & Compliance)..."
                    className="flex-1 px-3.5 py-2 text-xs bg-[#19191E] text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Category
                  </button>
                </form>

                <div className="pt-3 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-zinc-200">
                      PRD Drafting Model
                    </div>
                    <div className="text-xs text-zinc-400">
                      Snowflake Cortex model used when generating 7-section PRDs
                    </div>
                  </div>
                  <select
                    value={selectedModel}
                    onChange={(e) => {
                      setSelectedModel(e.target.value);
                      notify(`Switched PRD generation model to ${e.target.value}`, 'info');
                    }}
                    className="px-3 py-2 text-xs font-mono bg-[#19191E] text-zinc-100 border border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-600"
                  >
                    {CORTEX_MODELS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-[#131316] rounded-xl border border-zinc-800/90 divide-y divide-zinc-800/70">
                {categories.map((cat) => (
                  <div
                    key={cat}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-zinc-800/30 transition"
                  >
                    <div>
                      <div className="text-sm font-medium text-zinc-200">{cat}</div>
                      <div className="text-xs text-zinc-500 tabular-nums">
                        {analytics.catCounts[cat] || 0} reviews currently assigned
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(cat)}
                      className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                      aria-label={`Remove ${cat}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================================================================== */}
      {/* SLIDE-OVER "WIDGETS" DRAWER (Escape-dismissible)                   */}
      {/* ================================================================== */}
      {widgetDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setWidgetDrawerOpen(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-md bg-[#111114] h-full shadow-2xl border-l border-zinc-800 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Dashboard Widgets</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Pin additional telemetry cards to your overview.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWidgetDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5">
                {AVAILABLE_WIDGETS.map((w) => {
                  const isAdded = activeExtraWidgets.includes(w.id);
                  return (
                    <div
                      key={w.id}
                      className="p-4 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-[#16161A] flex items-center gap-4 transition"
                    >
                      <div className="w-14 h-14 rounded-lg bg-[#131316] border border-zinc-800 flex items-center justify-center flex-shrink-0">
                        <div
                          className="w-8 h-8 rounded-full border-2 flex items-center justify-center"
                          style={{ borderColor: `${w.accent}40`, borderTopColor: w.accent }}
                        >
                          <CheckSquare className="w-3.5 h-3.5" style={{ color: w.accent }} />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-zinc-100">{w.title}</div>
                        <p className="text-xs text-zinc-400 mt-0.5 leading-snug">
                          {w.description}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[11px] font-medium">
                            {w.tag}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              toggleExtraWidget(w.id);
                              notify(
                                isAdded
                                  ? `Removed "${w.title}" from Dashboard.`
                                  : `Added "${w.title}" to Dashboard.`,
                                'info'
                              );
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                              isAdded
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-zinc-100 hover:bg-white text-zinc-950'
                            }`}
                          >
                            {isAdded ? 'Added ✓' : 'Add'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setWidgetDrawerOpen(false)}
              className="mt-6 w-full py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SignalPRDApp />
    </ErrorBoundary>
  );
}