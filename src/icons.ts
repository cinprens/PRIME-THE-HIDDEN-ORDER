export const paths: Record<string, string> = {
  world: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  cube: '<path d="m12 3 9 5v9l-9 5-9-5V8Zm9 5-9 5-9-5m9 5v9M7 5.7l9 5"/>',
  book: '<path d="M12 6C9 4 5 3.8 2.5 5v14c3-1.5 6-1 9.5.8 3.5-1.8 6.5-2.3 9.5-.8V5C19 3.8 15 4 12 6Zm0 0v13"/>',
  sound: '<path d="m3 9 4 0 5-4v14l-5-4H3Zm13-2c3 3 3 7 0 10m3-13c5 5 5 11 0 16"/>',
  mute: '<path d="m3 9 4 0 5-4v14l-5-4H3Zm13 0 5 6m0-6-5 6"/>',
  settings:
    '<path d="m10 3 4 0 .7 2.5 2 .9 2.2-.8 2 3.4-1.8 1.8v2.4l1.8 1.8-2 3.4-2.3-.7-2 .9L14 21h-4l-.7-2.5-2-.9-2.2.8-2-3.4 1.8-1.8v-2.4L3 9l2-3.4 2.3.7 2-.9Z"/><circle cx="12" cy="12" r="3"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8Zm-9 10 9 4.5 9-4.5m-18 5 9 4.5 9-4.5"/>',
  gem: '<path d="m12 2 7 10-7 10-7-10Zm0 0 2 10-2 10m-7-10 9 0 5 0"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  pin: '<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  cursor: '<path d="m5 3 14 11-7 .8L9 21Z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  link: '<path d="m10 13 4-4m-6 7-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 8a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1"/>',
  check: '<path d="m3 13 6 6 12-14"/>',
  flask: '<path d="M8 3h8m-6 0v6l-6 9q-1 3 2 3h12q3 0 2-3l-6-9V3m-8 12h12"/>',
  scan: '<path d="M3 8V3h5m8 0h5v5M3 16v5h5m13-5v5h-5"/><path d="m8 12 4-4 4 4-4 4Z"/>',
  chart: '<path d="M3 3v18h18m-16-6 4-6 4 4 6-9"/>',
  store:
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v6c0 4 16 4 16 0v-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1m-11 4h10"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  plus: '<path d="M12 5v14m-7-7h14"/>',
  minus: '<path d="M5 12h14"/>',
  chev: '<path d="m8 10 4 4 4-4"/>',
  flag: '<path d="M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  wave: '<path d="M2 12h4l3-8 5 16 3-8h5"/>',
  spark: '<path d="m12 2 2 7 7 3-7 2-2 8-2-8-7-2 7-3Z"/>',
  save: '<path d="M4 3h13l4 4v14H3V3Zm3 0v6h9V3M7 21v-8h10v8"/>',
  map: '<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2Zm6-2v15m8-12v15"/>',
}
export const icon = (name: string, size = 18) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
  (paths[name] || paths.spark) +
  '</svg>'
export const mark =
  '<svg aria-hidden="true" viewBox="0 0 44 54" width="40" height="46"><path d="m22 2 16 25-16 24L6 27Z" fill="#332655" stroke="#c9a5ff" stroke-width="1.5"/><path d="M22 2 16 26l6 25 6-24Z" fill="#e4cdff"/><path d="M22 2 6 27l10-1Z" fill="#956bde"/><path d="m22 2 6 25 10 0Z" fill="#b994f8"/><path d="m6 27 16 24-6-25Z" fill="#7b5eb5"/><path d="m28 27-6 24 16-24Z" fill="#5b4d94"/><path d="m4 16-2 11 5 9m33-20 2 11-5 9" fill="none" stroke="#a690d1"/></svg>'
