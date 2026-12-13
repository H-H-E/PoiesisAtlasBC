/// <reference path="./core/vendor.d.ts" />
import { createEngine } from './core/engine';
import { foundationCatalog } from './catalog/foundations';
import { advancedCatalog } from './catalog/advanced';
export * from './core/index';
export const math = createEngine({
  catalog: [...foundationCatalog, ...advancedCatalog],
  loaders: {
    foundations: () => import('./domains/foundations'),
    algebra: () => import('./domains/algebra'),
    functions: () => import('./domains/functions'),
    geometry: () => import('./domains/geometry'),
    calculus: () => import('./domains/calculus'),
    'linear-algebra': () => import('./domains/linear-algebra'),
    probability: () => import('./domains/probability'),
    statistics: () => import('./domains/statistics'),
    discrete: () => import('./domains/discrete'),
    finance: () => import('./domains/finance')
  }
});
export default math;
