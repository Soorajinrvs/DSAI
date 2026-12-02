'use strict';

function isExplicitOutlookAppLaunch(messages, capabilities) {
  if (!Array.isArray(capabilities) || !capabilities.includes('outlook')) return false;
  const latestUserMessage = [...messages].reverse().find((message) => message.role === 'user');
  if (!latestUserMessage || typeof latestUserMessage.content !== 'string') return false;
  return /^\s*(?:please\s+)?(?:open|launch|start)\s+(?:my\s+)?(?:microsoft\s+)?outlook(?:\s+(?:desktop\s+)?(?:app|application))?[.!?]*\s*$/i
    .test(latestUserMessage.content);
}

module.exports = { isExplicitOutlookAppLaunch };
