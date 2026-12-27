import { getFutureModulesEnvFlags } from '../config.js';

/**
 * Modular service stub for future Gemini AI Campus Assistant.
 * SECURITY: GEMINI_API_KEY is read strictly on the backend and NEVER returned to clients.
 */
export function getAiAssistantStatus() {
  const flags = getFutureModulesEnvFlags();
  return {
    id: 'gemini-assistant',
    name: 'Gemini AI Campus Assistant',
    status: 'pending',
    enabled: false,
    phase: 'Later Phase',
    backendKeyConfigured: flags.geminiKeyConfigured,
    model: flags.geminiModel,
    description:
      'API calls will be proxied securely through the Node.js backend once GEMINI_API_KEY and GEMINI_ENABLED=true are configured in backend/.env. Keys are never exposed in frontend code.',
  };
}

export async function handleAssistantQuery(prompt) {
  const flags = getFutureModulesEnvFlags();
  if (!flags.geminiEnabled || !flags.geminiKeyConfigured) {
    return {
      ok: false,
      status: 501,
      error:
        'Gemini AI Assistant is pending activation. Set GEMINI_ENABLED=true and GEMINI_API_KEY in backend/.env on the server to enable it.',
    };
  }
  return {
    ok: false,
    status: 501,
    error: `Gemini integration stub reached for prompt length ${String(prompt || '').length}. Live LLM call will be activated in the AI Assistant phase.`,
  };
}
