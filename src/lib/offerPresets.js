export const offerPresets = [
  { id: 'emerald', name: 'Emerald Gold', bg: '#07392c', accent: '#e4c078', ink: '#fff7e4' },
  { id: 'ivory', name: 'Minimal Ivory', bg: '#f1e5ca', accent: '#98703a', ink: '#28382c' },
  { id: 'noir', name: 'Velvet Noir', bg: '#201e23', accent: '#d8b777', ink: '#fff3dc' },
  { id: 'rose', name: 'Rose Luxe', bg: '#633947', accent: '#f0b9ac', ink: '#fff1e6' },
  { id: 'midnight', name: 'Midnight Blue', bg: '#17304b', accent: '#ddc083', ink: '#f2f2e8' },
  { id: 'festive', name: 'Festive Amber', bg: '#683414', accent: '#f4c66b', ink: '#fff2d6' },
  { id: 'ruby', name: 'Ruby Velvet', bg: '#612326', accent: '#f2c280', ink: '#fff2e0' },
  { id: 'lavender', name: 'Lavender Mist', bg: '#ded5ec', accent: '#715489', ink: '#352b42' },
  { id: 'champagne', name: 'Champagne Glow', bg: '#dcc59a', accent: '#805a30', ink: '#362b20' },
  { id: 'teal', name: 'Ocean Teal', bg: '#13545a', accent: '#bce2d3', ink: '#f2fff5' },
];

export function offerStyle(id) {
  const preset = offerPresets.find((entry) => entry.id === id) || offerPresets[0];
  return { '--offer-bg': preset.bg, '--offer-accent': preset.accent, '--offer-ink': preset.ink };
}
