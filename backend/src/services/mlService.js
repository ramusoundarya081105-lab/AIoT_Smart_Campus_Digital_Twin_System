import { getFutureModulesEnvFlags } from '../config.js';

/**
 * Modular service stub for future Python ML predictive analytics phase.
 * Returns pending status for all models — zero fake forecasts.
 */
export function getMlModulesStatus() {
  const flags = getFutureModulesEnvFlags();
  return {
    id: 'machine-learning',
    name: 'Python ML Predictive Engine',
    status: 'pending',
    enabled: false,
    phase: 'Later Phase',
    serviceConfigured: flags.mlEnabled,
    stack: 'Python, Pandas, Scikit-learn',
    models: [
      {
        id: 'occupancy-prediction',
        name: 'Occupancy Prediction',
        status: 'Pending Historical Data',
        requires: 'MySQL historical IR sensor counts',
      },
      {
        id: 'energy-forecasting',
        name: 'Energy Consumption Forecasting',
        status: 'Pending Hardware & Data',
        requires: 'INA219 energy sensor + historical logs',
      },
      {
        id: 'water-refill-prediction',
        name: 'Water Refill Prediction',
        status: 'Pending Historical Data',
        requires: 'MySQL historical HC-SR04 water level series',
      },
      {
        id: 'anomaly-detection',
        name: 'Anomaly Detection',
        status: 'Pending Historical Data',
        requires: 'Multi-sensor historical baseline dataset',
      },
    ],
  };
}
