// =====================================================
//  Bang! card and character icons (inline SVG)
//  Simple western-themed silhouettes, all 48x48 viewBox.
// =====================================================

const ICONS = {
  // ---- brown (action) cards ----
  bang: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="#2a1a08"><path d="M4 26 h22 v-6 h6 v6 h10 v6 h-10 l-2 4 h-8 v-4 h-18 z"/><circle cx="36" cy="29" r="2" fill="#f0c040"/><path d="M38 20 l4 -4 M38 24 l6 -1 M36 17 l2 -5" stroke="#f0c040" stroke-width="2" stroke-linecap="round"/></g></svg>`,

  missed: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#2a1a08" stroke-width="2.5" stroke-linecap="round"><path d="M8 24 h24 l-4 -4 M32 24 l-4 4"/><path d="M34 10 L22 36" stroke-dasharray="4,3"/></g><circle cx="12" cy="24" r="2" fill="#2a1a08"/></svg>`,

  beer: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M14 12 Q14 8 18 10 Q22 8 26 10 Q30 8 34 12 L34 15 L14 15 Z" fill="#fff8d0" stroke="#4a2a08" stroke-width="1"/><rect x="14" y="15" width="20" height="24" fill="#d89828" stroke="#4a2a08" stroke-width="1" rx="1"/><path d="M34 20 L40 20 L40 32 L34 32" stroke="#4a2a08" stroke-width="2.5" fill="none"/><line x1="19" y1="18" x2="19" y2="36" stroke="#8a5820" stroke-width="1"/><line x1="24" y1="18" x2="24" y2="36" stroke="#8a5820" stroke-width="1"/><line x1="29" y1="18" x2="29" y2="36" stroke="#8a5820" stroke-width="1"/></svg>`,

  stagecoach: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="16" width="32" height="18" fill="#a05828" stroke="#2a1a08" stroke-width="1.2"/><rect x="11" y="19" width="12" height="7" fill="#f4e4b4"/><rect x="25" y="19" width="12" height="7" fill="#f4e4b4"/><circle cx="14" cy="38" r="5" fill="none" stroke="#2a1a08" stroke-width="2"/><circle cx="34" cy="38" r="5" fill="none" stroke="#2a1a08" stroke-width="2"/><circle cx="14" cy="38" r="1.5" fill="#2a1a08"/><circle cx="34" cy="38" r="1.5" fill="#2a1a08"/></svg>`,

  wells_fargo: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="12" width="32" height="24" fill="#f4e4b4" stroke="#8a5820" stroke-width="1.2"/><circle cx="8" cy="18" r="3" fill="#f4e4b4" stroke="#8a5820" stroke-width="1.2"/><circle cx="40" cy="18" r="3" fill="#f4e4b4" stroke="#8a5820" stroke-width="1.2"/><circle cx="8" cy="30" r="3" fill="#f4e4b4" stroke="#8a5820" stroke-width="1.2"/><circle cx="40" cy="30" r="3" fill="#f4e4b4" stroke="#8a5820" stroke-width="1.2"/><line x1="14" y1="20" x2="34" y2="20" stroke="#8a5820"/><line x1="14" y1="24" x2="34" y2="24" stroke="#8a5820"/><line x1="14" y1="28" x2="28" y2="28" stroke="#8a5820"/></svg>`,

  general_store: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M6 20 L24 8 L42 20 Z" fill="#c8482a" stroke="#2a1a08" stroke-width="1.2"/><rect x="8" y="20" width="32" height="18" fill="#d89828" stroke="#2a1a08" stroke-width="1.2"/><rect x="20" y="24" width="8" height="14" fill="#2a1a08"/><rect x="12" y="24" width="5" height="5" fill="#f4e4b4"/><rect x="31" y="24" width="5" height="5" fill="#f4e4b4"/><rect x="18" y="14" width="12" height="4" fill="#f4e4b4"/></svg>`,

  indians: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M24 6 L8 40 L40 40 Z" fill="#a04828" stroke="#2a1a08" stroke-width="1.5"/><line x1="24" y1="6" x2="16" y2="40" stroke="#2a1a08" stroke-width="1"/><line x1="24" y1="6" x2="32" y2="40" stroke="#2a1a08" stroke-width="1"/><path d="M20 28 L24 20 L28 28 Z" fill="#2a1a08"/><path d="M24 6 L22 2 M24 6 L26 2" stroke="#2a1a08" stroke-width="1.5"/></svg>`,

  duel: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="#2a1a08"><path d="M4 20 h14 v-3 h3 v3 h3 v4 h-3 l-1 2 h-3 v-2 h-13 z"/><path d="M44 28 h-14 v-3 h-3 v3 h-3 v4 h3 l1 2 h3 v-2 h13 z" transform="rotate(180 24 26)"/></g><circle cx="24" cy="24" r="3" fill="#c8384a"/></svg>`,

  gatling: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><circle cx="14" cy="24" r="8" fill="#4a3a28" stroke="#1a0a00" stroke-width="1.2"/><g fill="#2a1a08"><rect x="14" y="14" width="26" height="3"/><rect x="14" y="19" width="26" height="3"/><rect x="14" y="24" width="26" height="3"/><rect x="14" y="29" width="26" height="3"/></g><rect x="40" y="18" width="4" height="12" fill="#3a2a18"/><circle cx="14" cy="24" r="2" fill="#1a0a00"/></svg>`,

  saloon: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="8" width="36" height="34" fill="#4a2808" stroke="#1a0800" stroke-width="1.2"/><rect x="8" y="12" width="14" height="28" fill="#c88828" stroke="#4a2808"/><rect x="26" y="12" width="14" height="28" fill="#c88828" stroke="#4a2808"/><path d="M14 18 Q14 24 14 30" stroke="#4a2808" stroke-width="2" fill="none"/><path d="M34 18 Q34 24 34 30" stroke="#4a2808" stroke-width="2" fill="none"/><rect x="6" y="6" width="36" height="4" fill="#d89828" stroke="#4a2808"/></svg>`,

  panic: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="#c87848" stroke="#4a1a08" stroke-width="1.2"><path d="M14 8 L14 24 L10 24 L10 32 Q10 40 20 40 L32 40 Q38 40 38 32 L38 20 L34 20 L34 26 L30 26 L30 10 L26 10 L26 24 L22 24 L22 6 L18 6 L18 22 L14 22"/></g></svg>`,

  cat_balou: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M12 22 L16 10 L22 20 L26 20 L32 10 L36 22 L36 34 Q36 42 24 42 Q12 42 12 34 Z" fill="#1a0a08"/><ellipse cx="19" cy="26" rx="2" ry="3" fill="#f4c848"/><ellipse cx="29" cy="26" rx="2" ry="3" fill="#f4c848"/><circle cx="19" cy="27" r="0.8" fill="#1a0a08"/><circle cx="29" cy="27" r="0.8" fill="#1a0a08"/><path d="M22 34 Q24 32 26 34" stroke="#f4c848" stroke-width="1" fill="none"/><path d="M24 32 L24 30" stroke="#f4c848" stroke-width="1"/></svg>`,

  // ---- blue (weapon) cards ----
  volcanic: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M6 42 L18 18 L22 26 L24 12 L28 22 L32 16 L42 42 Z" fill="#c8481a" stroke="#4a1a00" stroke-width="1"/><path d="M12 42 L20 30 L24 36 L30 28 L36 42 Z" fill="#f4a828"/><circle cx="24" cy="18" r="1.5" fill="#fff"/></svg>`,

  schofield: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="#5a3818"><path d="M2 24 h26 v-5 h5 v5 h10 v6 h-10 l-2 4 h-9 v-4 h-20 z"/><circle cx="33" cy="26.5" r="2" fill="#f0c040"/></g></svg>`,

  remington: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="#4a2a18"><path d="M2 24 h30 v-5 h5 v5 h9 v6 h-11 l-2 4 h-9 v-4 h-22 z"/><circle cx="36" cy="26.5" r="2" fill="#f0c040"/></g></svg>`,

  carabine: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="#4a2a0a"><path d="M2 22 h38 v-3 h4 v3 h2 v4 h-2 v3 h-4 v-3 h-8 l-2 2 h-6 v-2 h-22 z"/><rect x="18" y="26" width="3" height="3" fill="#8a5828"/></g></svg>`,

  winchester: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g fill="#3a1a0a"><path d="M2 22 h40 v-3 h4 v8 h-4 v-3 h-8 l-2 2 h-6 v-2 h-24 z"/><rect x="16" y="26" width="4" height="3" fill="#8a5828"/><circle cx="36" cy="22" r="1" fill="#f0c040"/></g></svg>`,

  // ---- blue (permanent equipment) cards ----
  barrel: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><ellipse cx="24" cy="10" rx="13" ry="3" fill="#8a5828" stroke="#4a2a08" stroke-width="1"/><path d="M11 10 Q10 24 11 38 Q24 44 37 38 Q38 24 37 10 Z" fill="#c88848" stroke="#4a2a08" stroke-width="1.2"/><ellipse cx="24" cy="38" rx="13" ry="3" fill="#6a3808"/><line x1="11" y1="18" x2="37" y2="18" stroke="#4a2a08" stroke-width="2.5"/><line x1="11" y1="30" x2="37" y2="30" stroke="#4a2a08" stroke-width="2.5"/><line x1="18" y1="14" x2="18" y2="36" stroke="#8a5820" stroke-width="0.5"/><line x1="24" y1="14" x2="24" y2="36" stroke="#8a5820" stroke-width="0.5"/><line x1="30" y1="14" x2="30" y2="36" stroke="#8a5820" stroke-width="0.5"/></svg>`,

  scope: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><g stroke="#2a1a08" stroke-width="2" fill="none"><circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="8"/><line x1="24" y1="2" x2="24" y2="14"/><line x1="24" y1="34" x2="24" y2="46"/><line x1="2" y1="24" x2="14" y2="24"/><line x1="34" y1="24" x2="46" y2="24"/></g><circle cx="24" cy="24" r="2" fill="#c8384a"/></svg>`,

  mustang: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M6 40 Q8 30 14 26 Q16 22 20 22 L24 14 L26 8 L32 10 L38 12 L42 18 L38 24 L36 30 L38 40 L32 40 L30 32 L22 32 L18 40 Z" fill="#6a3818" stroke="#2a0a00" stroke-width="1"/><circle cx="36" cy="14" r="1" fill="#fff"/><path d="M26 8 L30 4 L33 6" stroke="#2a0a00" stroke-width="1" fill="none"/></svg>`,

  jail: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="6" width="36" height="36" fill="none" stroke="#2a1a08" stroke-width="3"/><g stroke="#2a1a08" stroke-width="3"><line x1="15" y1="6" x2="15" y2="42"/><line x1="24" y1="6" x2="24" y2="42"/><line x1="33" y1="6" x2="33" y2="42"/></g><rect x="6" y="20" width="36" height="6" fill="#2a1a08"/><circle cx="24" cy="23" r="2.5" fill="#f0c040"/></svg>`,

  dynamite: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="14" y="14" width="20" height="26" fill="#c8384a" stroke="#4a0a1a" stroke-width="1.2"/><rect x="14" y="14" width="20" height="4" fill="#8a1a2a"/><rect x="14" y="36" width="20" height="4" fill="#8a1a2a"/><line x1="24" y1="18" x2="24" y2="36" stroke="#4a0a1a" stroke-width="0.6"/><path d="M24 14 Q24 10 28 8 Q32 6 30 2" stroke="#4a2a0a" stroke-width="2" fill="none"/><circle cx="30" cy="2" r="2.5" fill="#f4a828"/><circle cx="30" cy="2" r="1" fill="#fff8d0"/></svg>`,

  // ---- generic card back / unknown ----
  back: `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="40" height="40" fill="#5a3818" stroke="#2a1a08" stroke-width="2"/><path d="M12 12 L36 36 M36 12 L12 36" stroke="#c8a862" stroke-width="2"/></svg>`,
};

const CHAR_SVG = {
  bart_cassidy:   `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#5a3818"/><circle cx="24" cy="24" r="14" fill="none" stroke="#f0c040" stroke-width="2"/><circle cx="24" cy="24" r="8" fill="none" stroke="#f0c040" stroke-width="2"/><circle cx="24" cy="24" r="2" fill="#c8384a"/></svg>`,
  black_jack:     `<svg viewBox="0 0 48 48"><rect x="10" y="6" width="22" height="30" fill="#f4e4b4" stroke="#2a1a08" stroke-width="1" transform="rotate(-10 21 21)"/><rect x="16" y="12" width="22" height="30" fill="#f4e4b4" stroke="#2a1a08" stroke-width="1" transform="rotate(10 27 27)"/><text x="19" y="26" font-size="14" fill="#2a1a08" font-weight="bold">J</text></svg>`,
  calamity_janet: `<svg viewBox="0 0 48 48"><path d="M16 8 L24 8 L26 28 L36 28 L36 36 L14 36 L14 28 L18 28 Z" fill="#6a3818" stroke="#2a1a08" stroke-width="1"/><path d="M14 36 L14 40 L36 40 L36 36" fill="#2a1a08"/></svg>`,
  el_gringo:      `<svg viewBox="0 0 48 48"><path d="M20 6 L28 6 L28 20 L36 22 L36 26 L28 24 L28 42 L20 42 L20 24 L12 26 L12 22 L20 20 Z" fill="#3a7a1a" stroke="#1a3a00" stroke-width="1"/><circle cx="18" cy="12" r="1" fill="#f0c040"/><circle cx="30" cy="16" r="1" fill="#f0c040"/></svg>`,
  jesse_jones:    `<svg viewBox="0 0 48 48"><path d="M8 32 Q24 20 40 32 L40 36 L8 36 Z" fill="#4a2a08" stroke="#1a0a00" stroke-width="1"/><path d="M14 32 Q24 16 34 32 Z" fill="#8a5820" stroke="#1a0a00" stroke-width="1"/></svg>`,
  jourdonnais:    `<svg viewBox="0 0 48 48"><circle cx="24" cy="12" r="4" fill="none" stroke="#2a1a08" stroke-width="2"/><line x1="24" y1="16" x2="24" y2="34" stroke="#2a1a08" stroke-width="2"/><line x1="16" y1="22" x2="32" y2="22" stroke="#2a1a08" stroke-width="2"/><path d="M14 34 Q24 42 34 34" stroke="#2a1a08" stroke-width="2" fill="none"/></svg>`,
  kit_carlson:    `<svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="12" fill="none" stroke="#2a1a08" stroke-width="2.5"/><line x1="28" y1="28" x2="40" y2="40" stroke="#2a1a08" stroke-width="3" stroke-linecap="round"/></svg>`,
  lucky_duke:     `<svg viewBox="0 0 48 48"><path d="M24 8 Q18 14 24 20 Q30 14 24 8" fill="#3a7a1a"/><path d="M8 24 Q14 18 20 24 Q14 30 8 24" fill="#3a7a1a"/><path d="M28 24 Q34 18 40 24 Q34 30 28 24" fill="#3a7a1a"/><path d="M24 28 Q18 34 24 40 Q30 34 24 28" fill="#3a7a1a"/><circle cx="24" cy="24" r="3" fill="#8a3818"/></svg>`,
  paul_regret:    `<svg viewBox="0 0 48 48"><path d="M6 40 Q10 28 16 24 L22 14 L28 10 L34 12 L38 20 L34 26 L34 40 L28 40 L26 30 L20 30 L16 40 Z" fill="#8a4828" stroke="#2a1a08" stroke-width="1"/></svg>`,
  pedro_ramirez:  `<svg viewBox="0 0 48 48"><path d="M20 8 L24 6 L28 8 L28 28 L36 36 L32 40 L24 32 L16 40 L12 36 L20 28 Z" fill="#8a4828" stroke="#2a1a08" stroke-width="1"/><line x1="18" y1="18" x2="30" y2="18" stroke="#2a1a08"/><line x1="18" y1="22" x2="30" y2="22" stroke="#2a1a08"/></svg>`,
  rose_doolan:    `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="10" fill="#c8384a" stroke="#4a0808" stroke-width="1"/><circle cx="24" cy="24" r="6" fill="#8a1828"/><circle cx="24" cy="24" r="2" fill="#4a0808"/><path d="M14 24 L8 28 M14 24 L8 20 M34 24 L40 28 M34 24 L40 20 M24 14 L20 8 M24 14 L28 8 M24 34 L20 40 M24 34 L28 40" stroke="#2a7818" stroke-width="2"/></svg>`,
  sid_ketchum:    `<svg viewBox="0 0 48 48"><path d="M14 12 L34 12 L32 38 Q32 42 24 42 Q16 42 16 38 Z" fill="#a85828" stroke="#2a1a08" stroke-width="1"/><path d="M14 12 L34 12 L34 16 L14 16 Z" fill="#f4a828"/><path d="M18 20 Q24 22 30 20" stroke="#4a2808" stroke-width="1" fill="none"/></svg>`,
  slab_the_killer:`<svg viewBox="0 0 48 48"><path d="M24 6 Q10 6 10 22 L10 30 Q10 34 14 36 L14 42 L34 42 L34 36 Q38 34 38 30 L38 22 Q38 6 24 6 Z" fill="#f4e4b4" stroke="#2a1a08" stroke-width="1.2"/><circle cx="18" cy="22" r="3" fill="#2a1a08"/><circle cx="30" cy="22" r="3" fill="#2a1a08"/><path d="M20 32 L22 36 L26 36 L28 32" stroke="#2a1a08" stroke-width="1.5" fill="none"/></svg>`,
  suzy_lafayette: `<svg viewBox="0 0 48 48"><path d="M24 14 Q18 10 14 14 Q14 20 24 24 Q34 20 34 14 Q30 10 24 14 Z" fill="#c8384a" stroke="#4a0808" stroke-width="1"/><path d="M24 24 L24 36" stroke="#4a0808" stroke-width="2"/><circle cx="18" cy="16" r="2" fill="#4a0808"/><circle cx="30" cy="16" r="2" fill="#4a0808"/></svg>`,
  vulture_sam:    `<svg viewBox="0 0 48 48"><path d="M8 20 L24 10 L40 20 L36 30 L24 26 L12 30 Z" fill="#2a1a08" stroke="#1a0a00" stroke-width="1"/><path d="M22 24 L18 40 M26 24 L30 40" stroke="#2a1a08" stroke-width="3"/><path d="M24 10 L24 4 L28 6" stroke="#c88828" stroke-width="2" fill="none"/></svg>`,
  willy_the_kid:  `<svg viewBox="0 0 48 48"><circle cx="24" cy="18" r="10" fill="#f4c898" stroke="#2a1a08" stroke-width="1"/><path d="M16 28 Q24 36 32 28 L34 42 L14 42 Z" fill="#4a7898" stroke="#2a1a08"/><circle cx="20" cy="18" r="1.5" fill="#2a1a08"/><circle cx="28" cy="18" r="1.5" fill="#2a1a08"/></svg>`,
};

// Role: shield-shaped SVG with icon
const ROLE_SVG = {
  sheriff:  `<svg viewBox="0 0 24 24"><path d="M12 2 L22 6 L22 12 Q22 20 12 22 Q2 20 2 12 L2 6 Z" fill="#f0c040" stroke="#8a5810"/><path d="M12 7 L13.5 11 L17.5 11 L14.2 13.5 L15.5 17.5 L12 15 L8.5 17.5 L9.8 13.5 L6.5 11 L10.5 11 Z" fill="#8a5810"/></svg>`,
  deputy:   `<svg viewBox="0 0 24 24"><path d="M12 2 L22 6 L22 12 Q22 20 12 22 Q2 20 2 12 L2 6 Z" fill="#4a7ac8" stroke="#1a3a78"/><path d="M8 11 L11 14 L16 8" stroke="#fff" stroke-width="2.5" fill="none"/></svg>`,
  outlaw:   `<svg viewBox="0 0 24 24"><path d="M12 2 L22 6 L22 12 Q22 20 12 22 Q2 20 2 12 L2 6 Z" fill="#c0383a" stroke="#4a0808"/><path d="M12 4 Q8 6 8 10 Q8 14 12 14 Q16 14 16 10 Q16 6 12 4 Z" fill="#f4e4b4"/><circle cx="10" cy="10" r="1" fill="#4a0808"/><circle cx="14" cy="10" r="1" fill="#4a0808"/><path d="M4 18 L8 18 L4 16 Z M20 18 L16 18 L20 16 Z" fill="#4a0808"/></svg>`,
  renegade: `<svg viewBox="0 0 24 24"><path d="M12 2 L22 6 L22 12 Q22 20 12 22 Q2 20 2 12 L2 6 Z" fill="#7a3a9f" stroke="#2a0a3a"/><path d="M12 6 L16 10 L18 8 L18 14 L12 14 L6 14 L6 8 L8 10 Z" fill="#f4e4b4"/></svg>`,
};

if (typeof module !== 'undefined') module.exports = { ICONS, CHAR_SVG, ROLE_SVG };
