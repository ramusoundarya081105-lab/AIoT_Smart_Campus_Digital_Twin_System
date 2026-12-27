# Gemini AI Campus Assistant (Planned — Later Phase)

This folder reserves space for the prompt templates, tool schemas, and evaluation notes for the **Gemini API**-powered campus assistant.

## Security Policy

- `GEMINI_API_KEY` must **only** live on the Node.js backend (`backend/.env`).
- Never place API keys in `frontend/` files, Vite `VITE_*` variables, or client bundles.
- All AI assistant calls will be proxied through `backend/src/services/aiAssistantService.js` once enabled (`GEMINI_ENABLED=true`).

## Planned Capabilities

1. Natural-language queries over live Classroom 1 & water tank telemetry.
2. Context-aware facility recommendations (low water alerts, occupancy-based lighting audits).
3. Historical trend summaries once MySQL persistence is enabled.
4. Predictive insight explanations once Python ML models are deployed.
