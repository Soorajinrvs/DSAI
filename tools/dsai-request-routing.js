'use strict';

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

module.exports = { getOutlookSendLimitation, isExplicitOutlookAppLaunch };
