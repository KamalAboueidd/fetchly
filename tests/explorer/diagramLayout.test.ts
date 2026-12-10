import { describe, it, expect } from 'vitest';
import {
  buildDiagramLayout,
  computeFitTransform,
  nodeMatchesDiagramSearch,
} from '../../src/components/explorer/diagramLayout';

describe('diagramLayout', () => {
  it('builds non-overlapping nodes and edges for nested JSON responses', () => {
    const sample = {
      meals: [
        { idMeal: '52772', strMeal: 'Teriyaki Chicken', strArea: 'Japanese' },
        { idMeal: '52773', strMeal: 'Honey Teriyaki Salmon', strArea: 'Japanese' },
      ],
    };

    const layout = buildDiagramLayout(sample, 'response');
    expect(layout.nodes.length).toBe(4); // response -> meals -> meals[0], meals[1]
    expect(layout.edges.length).toBe(3);
    expect(layout.width).toBeGreaterThan(400);
    expect(layout.height).toBeGreaterThan(200);
  });

  it('computes centered auto-fit zoom and pan inside a viewport', () => {
    const fit = computeFitTransform(900, 600, 1200, 720, 36);
    expect(fit.zoom).toBeGreaterThanOrEqual(0.35);
    expect(fit.zoom).toBeLessThanOrEqual(1.15);
    expect(fit.x).toBeGreaterThanOrEqual(0);
    expect(fit.y).toBeGreaterThanOrEqual(0);
  });

  it('matches search queries against node titles and all fields', () => {
    const layout = buildDiagramLayout({
      user: { name: 'Kamal', city: 'Alexandria' },
    });
    const userNode = layout.nodes.find((n) => n.fullTitle === 'user');
    expect(userNode).toBeDefined();
    expect(nodeMatchesDiagramSearch(userNode!, 'alexandria')).toBe(true);
    expect(nodeMatchesDiagramSearch(userNode!, 'tokyo')).toBe(false);
  });
});
