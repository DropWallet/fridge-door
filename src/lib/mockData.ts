import type { Card } from './types'

/** Hardcoded text cards for mock UI development */
export const MOCK_CARDS: Card[] = [
  {
    id: 'mock-1',
    type: 'text',
    content: { text: "Don't forget milk!" },
    x_pos: 100,
    y_pos: 80,
    z_index: 0,
  },
  {
    id: 'mock-2',
    type: 'text',
    content: { text: 'Movie night Friday?' },
    x_pos: 320,
    y_pos: 150,
    z_index: 0,
  },
  {
    id: 'mock-3',
    type: 'text',
    content: { text: 'Water the plants' },
    x_pos: 180,
    y_pos: 300,
    z_index: 0,
  },
]
