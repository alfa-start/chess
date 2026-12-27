/* =====================================================================
   pieces.js — Crisp, Chess.com-neo-inspired vector SVG chess pieces
   100% offline, zero external assets.
   ===================================================================== */
(function (global) {
  'use strict';

  const W_FILL = '#f8f8f5';
  const W_SHADE = '#d9d6cc';
  const W_STROKE = '#262421';

  const B_FILL = '#4d4a46';
  const B_SHADE = '#2f2d2a';
  const B_STROKE = '#1a1917';
  const B_HIGHLIGHT = '#75716b';

  const SVGS = {
    // WHITE PIECES
    P: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${W_FILL}" stroke="${W_STROKE}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M12.5 39h20c-.4-5.2-3.4-9.8-7.4-11.5h-5.2c-4 1.7-7 6.3-7.4 11.5z" fill="${W_SHADE}" opacity=".35"/>
      <path d="M11 39.5h23" stroke="${W_STROKE}" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
    R: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="${W_FILL}" stroke="${W_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/>
        <path d="M34 14l-3 3H14l-3-3"/>
        <path d="M31 17v12.5H14V17"/>
        <path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/>
        <path d="M14 29.5h17" fill="none"/>
      </g>
      <path d="M26 17h5v12.5h-5z" fill="${W_SHADE}" opacity=".45"/>
    </svg>`,
    N: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" fill-rule="evenodd" stroke="${W_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="${W_FILL}"/>
        <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="${W_FILL}"/>
        <circle cx="9.5" cy="25.5" r=".8" fill="${W_STROKE}"/>
        <path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="${W_STROKE}"/>
        <path d="M24.5 10.5c7.5 1.5 12.2 8 12.2 27.5H31c.2-10-3-19-8.5-24" fill="${W_SHADE}" stroke="none" opacity=".4"/>
      </g>
    </svg>`,
    B: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke="${W_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" fill="${W_FILL}"/>
        <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" fill="${W_FILL}"/>
        <circle cx="22.5" cy="8" r="2.5" fill="${W_FILL}"/>
        <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-width="1.6"/>
      </g>
    </svg>`,
    Q: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="${W_FILL}" stroke="${W_STROKE}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z"/>
        <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/>
        <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/>
        <circle cx="6" cy="12" r="2"/>
        <circle cx="14" cy="9" r="2"/>
        <circle cx="22.5" cy="8" r="2"/>
        <circle cx="31" cy="9" r="2"/>
        <circle cx="39" cy="12" r="2"/>
      </g>
    </svg>`,
    K: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke="${W_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22.5 11.63V6M20 8h5"/>
        <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="${W_FILL}"/>
        <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="${W_FILL}"/>
        <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0"/>
      </g>
    </svg>`,

    // BLACK PIECES
    p: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${B_FILL}" stroke="${B_STROKE}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M19.8 11.8c.5-1 1.4-1.5 2.5-1.5" stroke="${B_HIGHLIGHT}" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".8"/>
      <path d="M11 39.5h23" stroke="${B_STROKE}" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
    r: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="${B_FILL}" stroke="${B_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z"/>
        <path d="M14 29.5v-13h17v13H14z"/>
        <path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z"/>
      </g>
      <path d="M13 35.5h19M13.5 31.5h18M15 29h15M15 16.5h15M12 13.5h21" stroke="${B_HIGHLIGHT}" stroke-width="1.1" fill="none" opacity=".7"/>
    </svg>`,
    n: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="${B_FILL}" stroke="${B_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/>
        <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/>
      </g>
      <path d="M9.5 25.5a.8.8 0 1 1-1.6 0 .8.8 0 1 1 1.6 0z" fill="#ecebe7"/>
      <path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#ecebe7"/>
      <path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="${B_HIGHLIGHT}" stroke="none" opacity=".6"/>
    </svg>`,
    b: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="${B_FILL}" stroke="${B_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/>
        <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/>
        <circle cx="22.5" cy="8" r="2.5"/>
      </g>
      <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#d9d6cc" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".9"/>
    </svg>`,
    q: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="${B_FILL}" stroke="${B_STROKE}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="6" cy="12" r="2"/>
        <circle cx="14" cy="9" r="2"/>
        <circle cx="22.5" cy="8" r="2"/>
        <circle cx="31" cy="9" r="2"/>
        <circle cx="39" cy="12" r="2"/>
        <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/>
        <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/>
      </g>
      <path d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0M10.5 37.5a35 35 1 0 0 24 0" fill="none" stroke="#d9d6cc" stroke-width="1.2" stroke-linecap="round" opacity=".75"/>
    </svg>`,
    k: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke="${B_STROKE}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22.5 11.63V6M20 8h5"/>
        <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="${B_FILL}"/>
        <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="${B_FILL}"/>
      </g>
      <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="#d9d6cc" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>
    </svg>`
  };

  global.PIECES_SVG = SVGS;
})(typeof window !== 'undefined' ? window : globalThis);
