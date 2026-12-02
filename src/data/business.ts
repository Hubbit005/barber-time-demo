export const BOOKSY =
  'https://booksy.com/pl-pl/232160_barber-time_barber-shop_17930_gorzow-wielkopolski';
export const INSTAGRAM = 'https://www.instagram.com/_barber_time_/';
export const PHONE_DISPLAY = '780 060 766';
export const PHONE_HREF = 'tel:+48780060766';
export const ADDRESS_LINE1 = 'ul. Bolesława Chrobrego 29';
export const ADDRESS_LINE2 = '66-400 Gorzów Wielkopolski';
export const RATING = '4,9';
export const REVIEWS = 296;

const q = encodeURIComponent('Barber Time, Bolesława Chrobrego 29, 66-400 Gorzów Wielkopolski');
export const MAPS_EMBED = `https://www.google.com/maps?q=${q}&output=embed`;
export const MAPS_DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${q}`;

/** Cennik z Booksy (02.12.2026). price: null = cena tylko w Booksy. */
export const SERVICES = [
  { key: 'fade', time: true, price: 80, promo: true },
  { key: 'clipper', time: true, price: 60 },
  { key: 'combo', time: true, price: 150 },
  { key: 'shave', time: true, price: 40 },
  { key: 'wash', time: true, price: 30 },
  { key: 'long', time: false, price: null },
  { key: 'kids', time: false, price: null },
  { key: 'beardcolor', time: false, price: null },
] as const;
