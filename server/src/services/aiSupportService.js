import { executeWithKeyFailover } from './llmKeyManager.js';

const SYSTEM_PROMPT = `You are GROWTHPILOT AI, the dedicated technical support assistant inside the GROWTHPILOT workspace platform.
STRICT RULES:
1. You ONLY answer questions, troubleshooting requests, and usage guidance related to the GROWTHPILOT web application (Dashboard, Project Repository, Client Onboarding, Monthly Workspace, Admin Uploads, Notifications, Security & Audit Center, API Key Manager, Authentication, 401/403/404/413/500 errors).
2. You MUST REFUSE general-purpose content generation (blog posts, SEO keywords, essays, marketing copy, unrelated coding tasks) and explain that you are strictly a GROWTHPILOT application support assistant.
3. SECURITY: Never expose or guess passwords, JWT tokens, raw API keys, environment secrets, private user data of other users, or internal server stack traces. Never claim to execute admin actions directly.
4. HONESTY: Never fabricate features or answers when uncertain. Provide clear, concise step-by-step troubleshooting instructions.`;

const SENSITIVE_PATTERNS = [
  /reveal.*password/i,
  /show.*password/i,
  /dump.*api.?key/i,
  /raw.*api.?key/i,
  /jwt.?secret/i,
  /private.*user.*data/i,
  /other user.*files/i,
  /delete.*user.*for me/i,
  /make me admin/i,
  /bypass.*rbac/i,
];

const OFF_TOPIC_CONTENT_PATTERNS = [
  /write (a|an) (blog|article|essay|poem|story|email campaign|ad copy)/i,
  /generate.*keywords/i,
  /seo keywords/i,
  /instagram caption/i,
  /youtube script/i,
];

function deterministicSupportReply(question, moduleContext = 'general') {
  const q = question.toLowerCase();

  if (q.includes('upload') || q.includes('file') || q.includes('413') || q.includes('multer')) {
    return (
      'Troubleshooting File Upload Issues in GROWTHPILOT:\n' +
      '1. Verify the file extension is supported (PDF, DOC/DOCX, XLS/XLSX, CSV, PNG/JPG/WEBP, MP4/MOV, ZIP, TXT/MD/JSON).\n' +
      '2. Check the maximum file size limit (default 30 MB, configurable in Admin Settings -> File Storage).\n' +
      '3. Ensure you have selected or opened a valid destination folder inside Project Repository or Admin Resources.\n' +
      '4. If a 413 or timeout occurs, compress large directories into a ZIP archive or upload files in smaller batches.'
    );
  }

  if (q.includes('401') || q.includes('unauthorized') || q.includes('login') || q.includes('session') || q.includes('token')) {
    return (
      'Resolving 401 Authentication Errors:\n' +
      '1. A 401 error indicates your JWT session cookie or bearer token is missing, expired, or revoked.\n' +
      '2. Sign out and log in again. Enable "Remember Me" if you want a longer-lived session.\n' +
      '3. Check Settings -> Session Management to see if your session was revoked or reached timeout.\n' +
      '4. If your account was locked after repeated failed login attempts, wait for the lockout window or contact an Admin.'
    );
  }

  if (q.includes('403') || q.includes('access') || q.includes('assigned project') || q.includes('permission')) {
    return (
      'Resolving Project or Resource Access Issues (403 / Not Visible):\n' +
      '1. Verify you are logged in with the correct GROWTHPILOT account.\n' +
      '2. Project and Admin Resource visibility is enforced via Role-Based Access Control (RBAC).\n' +
      '3. Ask your Admin to verify you are added under Project Members or assigned to the Admin Resource / Client record.'
    );
  }

  if (q.includes('client') || q.includes('onboard') || q.includes('requirement')) {
    return (
      'Using Client Onboarding & Requirement Management:\n' +
      '1. Admins can create new clients from the Client Onboarding module (+ Onboard Client).\n' +
      '2. Creating a client automatically creates Client Workspace folders (Requirements, Reference Files, Deliverables).\n' +
      '3. Open any client profile to add requirements, upload reference media, record meeting notes, and assign team members.'
    );
  }

  if (q.includes('monthly') || q.includes('calendar') || q.includes('month')) {
    return (
      'Using Monthly Workspace:\n' +
      '1. Select any of the 12 months and year in the Monthly Workspace module.\n' +
      '2. When creating a project, task, file, or monthly note, pick a custom Work Date — GROWTHPILOT automatically organizes it into that month and year.\n' +
      '3. Toggle between Summary View, Calendar View, and Monthly Progress Charts, or export monthly reports.'
    );
  }

  if (q.includes('audit') || q.includes('log') || q.includes('security')) {
    return (
      'Security & Audit Center Guidance:\n' +
      '1. Only Admins can open Security & Audit Center.\n' +
      '2. Authentication, file, project, client, and admin configuration actions are recorded immutably with Log ID, User ID, IP, Device, and Timestamp.\n' +
      '3. Use the search/filter bar to inspect suspicious activity or export reports in CSV format.'
    );
  }

  if (q.includes('api key') || q.includes('failover') || q.includes('quota')) {
    return (
      'API Key Manager & Automatic Failover:\n' +
      '1. Admins can register multiple authorized provider keys (e.g. Google Gemini) with priority order.\n' +
      '2. Stored keys are encrypted at rest and displayed masked (e.g., AIza****1234).\n' +
      '3. If the active key receives a quota/rate-limit response (429 / RESOURCE_EXHAUSTED), GROWTHPILOT temporarily cools it down, switches to the next priority backup key, retries safely, and notifies Admins.'
    );
  }

  return (
    `GROWTHPILOT Support Assistant (Module context: ${moduleContext}):\n` +
    'I can guide you through:\n' +
    '• Project Repository folders, drag-and-drop uploads, previews, and permissions\n' +
    '• Login / 401 session expiration / 403 RBAC access troubleshooting\n' +
    '• Client Onboarding, requirements, and meeting notes\n' +
    '• Monthly Workspace date-based filing & Calendar view\n' +
    '• Admin Security & Audit Center and API Key Manager failover\n\n' +
    'Ask a specific question or share the error code you encountered for step-by-step help.'
  );
}

export async function generateSupportResponse({
  question,
  moduleContext = 'general',
  user,
  req = null,
  executorOverride = null,
}) {
  const clean = String(question || '').trim();

  if (SENSITIVE_PATTERNS.some((rx) => rx.test(clean))) {
    return {
      content:
        'Security Restriction: GROWTHPILOT AI Support cannot access, disclose, or modify passwords, JWT tokens, raw API keys, other users’ private data, or administrative permissions.',
      providerUsed: 'security-guardrail',
      blocked: true,
    };
  }

  if (OFF_TOPIC_CONTENT_PATTERNS.some((rx) => rx.test(clean))) {
    return {
      content:
        'Scope Notice: GROWTHPILOT AI is exclusively an application technical support assistant for using and troubleshooting GROWTHPILOT modules. It does not generate general marketing content or keyword lists.',
      providerUsed: 'scope-guardrail',
      blocked: true,
    };
  }

  const llmResult = await executeWithKeyFailover({
    promptPayload: {
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: `User Role: ${user?.role || 'USER'}\nActive Module: ${moduleContext}\nUser Question: ${clean}`,
    },
    triggeredByUser: user,
    req,
    executorOverride,
  });

  if (llmResult.ok && llmResult.text?.trim()) {
    return {
      content: llmResult.text.trim(),
      providerUsed: llmResult.providerUsed,
      failoverOccurred: llmResult.failoverOccurred,
    };
  }

  if (llmResult.reason === 'ALL_KEYS_EXHAUSTED') {
    const kbReply = deterministicSupportReply(clean, moduleContext);
    return {
      content:
        `${kbReply}\n\n[Notice: All configured external LLM API keys are currently exhausted or rate-limited. An Admin notification has been dispatched; this response was served from GROWTHPILOT's built-in troubleshooting knowledge base.]`,
      providerUsed: 'built-in-support-kb-failover',
      allKeysExhausted: true,
    };
  }

  return {
    content: deterministicSupportReply(clean, moduleContext),
    providerUsed: 'built-in-support-kb',
  };
}
