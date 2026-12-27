import { getFutureModulesEnvFlags } from '../config.js';

/**
 * Modular service stub for future MySQL historical storage phase.
 * Never claims persistence is active until mysql2 pool is configured and connected.
 */
export function getDatabaseStatus() {
  const flags = getFutureModulesEnvFlags();
  return {
    id: 'mysql',
    name: 'MySQL Historical Data Storage',
    status: flags.dbEnabled ? 'pending_implementation' : 'pending',
    enabled: false,
    phase: 'Next Phase',
    description:
      'Normalized schema is prepared in database/schema.sql. Current telemetry is stored in memory only.',
    details: {
      configuredHost: flags.dbHost,
      configuredDatabase: flags.dbName,
      currentMode: 'In-memory ring buffer',
    },
  };
}
