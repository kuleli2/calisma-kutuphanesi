// Sahnelerde kullanılan ortak siluetler
export const adam = (x, y, b = 1, renk = '#0f0c0c', ek = '') => `<g transform="translate(${x} ${y}) scale(${b})" fill="${renk}"><path d="M-22 60V24q0-16 16-18a11 11 0 1 1 12 0q16 2 16 18v36Z"/>${ek}</g>`;
export const SAPKA = '<path d="M-17 -11h34v3h-34ZM-10 -24h20v14h-20Z"/>';
export const masa = (x, y, w, renk = '#0f0c0c') => `<path d="M${x - w / 2} ${y}h${w}v5h-${w}ZM${x - w / 2 + 8} ${y + 5}h5v40h-5ZM${x + w / 2 - 13} ${y + 5}h5v40h-5Z" fill="${renk}"/>`;
export const cerceve = ic => `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">${ic}</svg>`;
export const saat = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-20 -14h40v24h-40Z" fill="#5a3a20"/><circle cx="-9" cy="-2" r="8" fill="#f3ead2"/><circle cx="9" cy="-2" r="8" fill="#f3ead2"/><path d="M-9 -2v-6M9 -2l5 2" stroke="#1a1210" stroke-width="1.500"/></g>`;
