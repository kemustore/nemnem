/* ============================================================
   VIOLA — navigation.js
   Nav model (icons + labels)
   ============================================================ */
(function () {
  'use strict';

  var I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/></svg>',
    letter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.6 7 8.4 6 8.4-6"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="2.6"/><circle cx="8.4" cy="9.6" r="1.6"/><path d="m4 17 5-4.6 3.6 3.2L16 12l4 5"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8z"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="17.5" r="2.6"/><circle cx="17.5" cy="15.5" r="2.6"/><path d="M9.6 17.5V7l10.5-2v10.5"/></svg>',
    flower: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9.4" r="2.3"/><path d="M12 7.1c0-2.3 1-4 2.6-4s2.4 1.7 1.6 3.4M14.1 9.8c2.2-.8 4-.5 4.7 1s-.6 2.9-2.4 2.9M13.6 12.3c1.4 1.8 1.7 3.6.4 4.7s-2.9.3-3.6-1.4M10.4 12.3c-1.4 1.8-1.7 3.6-.4 4.7s2.9.3 3.6-1.4M9.9 9.8c-2.2-.8-4-.5-4.7 1s.6 2.9 2.4 2.9M12 14v6"/></svg>',
    game: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="10.5" rx="5"/><path d="M7.4 10.4v3.6M5.6 12.2h3.6"/><circle cx="16.4" cy="11.4" r="1"/><circle cx="18.4" cy="13.6" r="1"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.4" r="1.3"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="9" width="17" height="11.5" rx="2.4"/><path d="M3.5 13.4h17M12 9v11.5"/><path d="M12 9S9.4 8.6 8.3 7.4a2 2 0 0 1 2.8-2.8C12.3 5.8 12 9 12 9zM12 9s2.6-.4 3.7-1.6a2 2 0 0 0-2.8-2.8C11.7 5.8 12 9 12 9z"/></svg>',
    future: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 8.9 19a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 5 8.9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9.5a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };

  window.VIOLA_NAV = [
    { id: 'home',     href: 'index.html',            title: 'Home',         short: 'Home',         icon: I.home },
    { id: 'letters',  href: 'pages/letters.html',    title: 'My Letter',    short: 'Letters',      icon: I.letter },
    { id: 'memories', href: 'pages/memories.html',   title: 'Our Memories', short: 'Memories',     icon: I.image },
    { id: 'reasons',  href: 'pages/reasons.html',    title: 'Why Viola?',   short: 'Reasons',      icon: I.star },
    { id: 'music',    href: 'pages/music.html',      title: 'Our Music',    short: 'Music',        icon: I.music },
    { id: 'garden',   href: 'pages/garden.html',     title: 'Love Garden',  short: 'Garden',       icon: I.flower },
    { id: 'games',    href: 'pages/games.html',      title: 'Our Game',     short: 'Games',        icon: I.game },
    { id: 'secret',   href: 'pages/secret.html',     title: 'Secret Room',  short: 'Secret',       icon: I.lock },
    { id: 'gifts',    href: 'pages/gifts.html',      title: 'Gift For You', short: 'Gifts',        icon: I.gift },
    { id: 'future',   href: 'pages/future.html',     title: 'Our Future',   short: 'Future',       icon: I.future },
    { id: 'settings', href: 'pages/settings.html',   title: 'Settings',     short: 'Settings',     icon: I.gear }
  ];
})();