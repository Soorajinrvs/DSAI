'use strict';

const {
  classifyPrivacy,
  decideRoute
} = require('./dsai-learning');

// Deterministic routing first, model judgement second.
// decideRoute() in tools/dsai-learning.js owns the rules; these wrappers
// keep the web chat's existing call sites (Outlook helpers below) working
// and give the web server / tests one place to ask "where does this go?"
function decideTaskRoute(messages, capabilities, options = {}) {
  const latestUserMessage = [...(messages || [])].reverse()
    .find((message) => message.role === 'user');
  const request = typeof latestUserMessage?.content === 'string'
    ? latestUserMessage.content : '';
  return decideRoute({
    request,
    capabilities: capabilities || [],
    geminiAvailable: Boolean(options.geminiAvailable),
    offline: Boolean(options.offline),
    localFailed: Boolean(options.localFailed),
    localTimedOut: Boolean(options.localTimedOut),
    localError: Boolean(options.localError),
    taskType: options.taskType
  });
}

function isPrivateTask(messages, capabilities) {
  const latestUserMessage = [...(messages || [])].reverse()
    .find((message) => message.role === 'user');
  const request = typeof latestUserMessage?.content === 'string'
    ? latestUserMessage.content : '';
  return classifyPrivacy({ request, capabilities: capabilities || [] });
}

function shouldEscalateToGemini(messages, capabilities, options = {}) {
  const decision = decideTaskRoute(messages, capabilities, options);
  return decision.route === 'gemini' || decision.route === 'gemini-optional'
    ? decision : null;
}

function isExplicitOutlookAppLaunch(messages, capabilities) {
  if (!Array.isArray(capabilities) || !capabilities.includes('outlook')) return false;
  const latestUserMessage = [...messages].reverse().find((message) => message.role === 'user');
  if (!latestUserMessage || typeof latestUserMessage.content !== 'string') return false;
  if (/^\s*(?:please\s+)?(?:open|launch|start)\s+(?:my\s+)?(?:microsoft\s+)?outlook(?:\s+(?:desktop\s+)?(?:app|application))?[.!?]*\s*$/i
    .test(latestUserMessage.content)) {
    return true;
  }

  const isContextualOpenRequest = /^\s*(?:can|could)\s+(?:you|u)\s+open(?:\s+(?:it|that|outlook|the app))?[?!.]*\s*$/i
    .test(latestUserMessage.content);
  if (!isContextualOpenRequest) return false;

  const earlierOutlookRequest = messages.some((message) =>
    message.role === 'user' &&
    /\boutlook\b/i.test(message.content) &&
    /\b(?:open|launch|start)\b/i.test(message.content)
  );
  const latestAssistantMessage = [...messages].reverse().find((message) => message.role === 'assistant');
  const assistantConfirmedOpen = latestAssistantMessage &&
    (
      /\b(?:outlook|it)\b.{0,30}\balready open\b/i.test(latestAssistantMessage.content) ||
      /\bopened\b.{0,30}\b(?:outlook|it)\b/i.test(latestAssistantMessage.content)
    );
  return earlierOutlookRequest && assistantConfirmedOpen;
}

function getOutlookSendLimitation(messages, capabilities) {
  if (!Array.isArray(capabilities) ||
      !capabilities.includes('outlook') ||
      capabilities.includes('browser')) return null;

  const latestUserMessage = [...messages].reverse().find((message) => message.role === 'user');
  if (!latestUserMessage || typeof latestUserMessage.content !== 'string' ||
      !/\b(?:send|email)\b/i.test(latestUserMessage.content)) return null;

  const recentOutlookContext = messages.slice(-6).some((message) =>
    typeof message.content === 'string' && /\boutlook\b/i.test(message.content)
  );
  if (!recentOutlookContext) return null;

  return 'I can open Outlook, but the selected Outlook connector cannot send email. It supports Classic Outlook Inbox access and approved draft creation only; New Outlook email actions are not supported. No email was sent. Enable Browser to work in a signed-in Outlook web session; sending still requires review and explicit confirmation.';
}

module.exports = {
  decideTaskRoute,
  isPrivateTask,
  shouldEscalateToGemini,
  getOutlookSendLimitation,
  isExplicitOutlookAppLaunch
};
