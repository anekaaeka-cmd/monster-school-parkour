// v58 phone layout fixes (loaded by js/comfort.js): keeps HUD buttons, context actions,
// popup menus, event panels and the co-op chat button from covering each other on phones in landscape.
// Only CSS overrides (+ a tiny class toggle); no game logic.
const style = document.createElement('style');
style.id = 'msp-uilayout-style';
style.textContent = `
/* ---------- phones held sideways (touch) ---------- */
@media (orientation:landscape) and (max-height:560px) and (pointer:coarse) {
  /* Wither snow BUILD: was at left 104px / top ~150px, on top of EMOTES. Now just left of HACK. */
  #wBuildBtn{left:auto !important;right:calc(env(safe-area-inset-right) + 262px) !important;top:auto !important;
    bottom:calc(env(safe-area-inset-bottom) + 16px) !important;z-index:30 !important;padding:8px 12px !important;font-size:12px !important;}
  /* its menu opens upward from the BUILD button, 2 columns, never taller than the screen */
  #wBuildMenu{left:auto !important;right:calc(env(safe-area-inset-right) + 262px) !important;top:auto !important;
    bottom:calc(env(safe-area-inset-bottom) + 118px) !important;width:250px !important;box-sizing:border-box;
    max-height:calc(100vh - 76px) !important;max-height:calc(100dvh - 76px) !important;overflow-y:auto !important;
    -webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;}
  #wBuildMenu .wb-grid{grid-template-columns:1fr 1fr !important;gap:5px !important;}
  #wBuildMenu .wb-item{padding:7px 6px !important;font-size:12px !important;white-space:nowrap;}

  /* context actions (gifts, snowballs, tubes, rink...): compact row at bottom-centre,
     between the joystick and HACK, instead of a tall stack over FLY / BOTTLE FLIP / JUMP */
  #nyBar{left:calc(env(safe-area-inset-left) + 150px) !important;right:auto !important;top:auto !important;bottom:calc(env(safe-area-inset-bottom) + 8px) !important;
    transform:none !important;flex-direction:row !important;flex-wrap:wrap-reverse !important;
    justify-content:center !important;align-items:flex-end !important;gap:5px !important;
    width:calc(100vw - 150px - 356px - env(safe-area-inset-left) - env(safe-area-inset-right)) !important;max-width:none !important;z-index:30 !important;}
  #nyBar button{padding:5px 9px !important;min-height:32px !important;font-size:11px !important;border-radius:11px !important;white-space:nowrap;}

  /* other context actions (stalls, held food, figurines, golem) sit just above that row */
  #arenaActions.in-touch{right:auto !important;left:calc(env(safe-area-inset-left) + 150px) !important;transform:none !important;
    width:calc(100vw - 150px - 356px - env(safe-area-inset-left) - env(safe-area-inset-right)) !important;
    bottom:calc(env(safe-area-inset-bottom) + 8px) !important;flex-direction:row !important;flex-wrap:wrap-reverse !important;
    justify-content:center !important;align-items:flex-end !important;gap:5px !important;max-width:none !important;}
  #arenaActions.in-touch .ar-btn{padding:5px 9px !important;font-size:11px !important;border-radius:11px !important;}
  body.msp-nybar-on #arenaActions.in-touch{bottom:calc(env(safe-area-inset-bottom) + 48px) !important;}

  /* event / score panel (Snowman Contest ...) covered SHOCK: move to top-centre under the event banner */
  #nyScore{left:auto !important;right:calc(env(safe-area-inset-right) + 10px) !important;top:calc(env(safe-area-inset-top) + 94px) !important;transform:none !important;
    min-width:0 !important;max-width:46vw;padding:3px 10px !important;font-size:11px !important;line-height:1.25 !important;
    text-align:center;pointer-events:none;}

  /* co-op room: the room pill and the 💬 stickers & chat button sat under AFK / CROUCH / SHOCK.
     Put them in the free spot right of CROUCH, above the camera buttons. */
  #coopPill{left:calc(env(safe-area-inset-left) + 196px) !important;top:calc(env(safe-area-inset-top) + 52px) !important;z-index:31 !important;}
  #coopControls{left:calc(env(safe-area-inset-left) + 196px) !important;top:calc(env(safe-area-inset-top) + 88px) !important;z-index:31 !important;}
  #coopControls button{width:54px !important;height:46px !important;}

  /* emote panel opened over the co-op chat button and the score panel: start it right of the chat button */
  #emoteBar.in-touch{left:calc(env(safe-area-inset-left) + 258px) !important;
    width:min(330px,calc(100vw - 258px - 150px)) !important;}

  /* 844px wide: the event banner reached the 3RD camera button -> slide camera + TP buttons right (room before BOSS EVENT) */
  #camViewBtn{right:calc(env(safe-area-inset-right) + 270px) !important;}
  #tpPlaceBtn.in-touch{right:calc(env(safe-area-inset-right) + 208px) !important;}
  #emoteBar.in-touch{top:122px !important;max-height:calc(100vh - 130px) !important;max-height:calc(100dvh - 130px) !important;}

  /* BOSS EVENT badge hung 10-16px into MEMES / pause */
  #pkBossBtn{top:calc(env(safe-area-inset-top) + 60px) !important;}
  #pkSantaBtn{top:calc(env(safe-area-inset-top) + 92px) !important;}
}
`;
document.head.appendChild(style);

// arena actions move up a row while the #nyBar context row is visible
const nyBar = () => document.getElementById('nyBar');
setInterval(() => {
  const b = nyBar();
  const on = !!b && !b.classList.contains('hidden') && b.children.length > 0;
  document.body.classList.toggle('msp-nybar-on', on);
}, 150);
