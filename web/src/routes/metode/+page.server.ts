import { modelSummary } from '#lib/server/model.js';

export const load = () => ({ model: modelSummary() });
