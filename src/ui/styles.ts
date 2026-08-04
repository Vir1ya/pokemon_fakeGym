export const styles = `
#pg-root, #pg-root * { box-sizing: border-box; }
#pg-root { position:relative; width:100%; color:#182033; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif; animation:pg-page-in .28s ease-out; }
.pg-panel { min-height:680px; overflow:hidden; background:#f5f7fb; border-top:1px solid #eef1f5; }
.pg-header { min-height:108px; padding:22px 26px; display:flex; align-items:center; justify-content:space-between; gap:18px; background:linear-gradient(118deg,#182236 0%,#263653 52%,#564218 100%); color:#fff; position:relative; overflow:hidden; }
.pg-header:after { content:""; position:absolute; width:320px; height:320px; right:8%; top:-220px; border:70px solid rgba(255,210,66,.12); border-radius:50%; }
.pg-eyebrow { color:#ffd44d; font-size:11px; font-weight:800; letter-spacing:.16em; text-transform:uppercase; }
.pg-title { margin-top:4px; font-size:27px; line-height:1.15; font-weight:900; letter-spacing:.04em; }
.pg-subtitle { margin-top:7px; color:#b8c3d7; font-size:12px; }
.pg-close { position:relative; z-index:1; display:inline-flex; align-items:center; gap:7px; border:1px solid rgba(255,255,255,.2); background:rgba(255,255,255,.09); color:#fff; padding:9px 14px; border-radius:12px; font-size:13px; font-weight:700; cursor:pointer; backdrop-filter:blur(8px); }
.pg-close:hover { background:rgba(255,255,255,.16); }
.pg-body { padding:24px 26px 30px; }
.pg-muted { color:#748096; font-size:12px; }
.pg-button { border:1px solid #e1e6ed; border-radius:11px; padding:10px 16px; cursor:pointer; font-weight:800; background:#fff; color:#374258; transition:.16s ease; }
.pg-button:hover { border-color:#d4a91d; transform:translateY(-1px); }
.pg-button.primary { border-color:#e9af00; background:linear-gradient(135deg,#f0b600,#ffd64c); color:#493400; box-shadow:0 7px 18px rgba(226,166,0,.2); }
.pg-button:disabled { opacity:.42; cursor:not-allowed; transform:none; }
.pg-loading,.pg-error { min-height:420px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; color:#6d788d; }
.pg-loading:before { content:""; width:38px; height:38px; margin-bottom:16px; border:4px solid #e3e8ef; border-top-color:#edb514; border-radius:50%; animation:pg-spin .85s linear infinite; }
.pg-error { color:#a33b43; }

.pg-gym-intro { min-height:245px; display:grid; grid-template-columns:minmax(0,1.2fr) minmax(300px,.8fr); overflow:hidden; border-radius:20px; color:#fff; background:radial-gradient(circle at 76% 8%,rgba(255,211,65,.24),transparent 32%),linear-gradient(125deg,#202b41 0%,#35435e 60%,#6f541c 100%); box-shadow:0 14px 34px rgba(32,43,65,.14); }
.pg-gym-copy { padding:34px 38px; display:flex; flex-direction:column; justify-content:center; }
.pg-kicker { color:#ffd548; font-size:11px; font-weight:900; letter-spacing:.18em; }
.pg-gym-copy h2 { margin:7px 0 9px; font-size:32px; line-height:1.1; font-weight:900; }
.pg-gym-copy p { margin:0; max-width:530px; color:#d9e0ec; line-height:1.75; font-size:13px; }
.pg-gym-rules { display:flex; flex-wrap:wrap; gap:8px; margin-top:21px; }
.pg-gym-rules span { padding:6px 10px; border:1px solid rgba(255,255,255,.18); border-radius:999px; color:#e9eef6; background:rgba(255,255,255,.07); font-size:10px; font-weight:800; letter-spacing:.06em; }
.pg-gym-opponent { position:relative; min-height:245px; display:flex; align-items:flex-end; justify-content:center; padding:20px 24px; background:linear-gradient(145deg,rgba(255,255,255,.06),rgba(255,214,71,.12)); }
.pg-gym-opponent img { position:absolute; z-index:1; right:22px; bottom:38px; width:205px; height:205px; object-fit:contain; filter:drop-shadow(0 18px 12px rgba(0,0,0,.26)); }
.pg-gym-opponent>div:last-child { position:relative; z-index:2; width:100%; padding:12px 14px; border:1px solid rgba(255,255,255,.16); border-radius:12px; background:rgba(12,18,29,.56); backdrop-filter:blur(8px); }
.pg-gym-opponent strong,.pg-gym-opponent small { display:block; }
.pg-gym-opponent strong { font-size:14px; }
.pg-gym-opponent small { margin-top:3px; color:#cbd4e4; font-size:10px; }
.pg-gym-emblem { position:absolute; left:20px; top:20px; width:52px!important; height:52px; display:grid; place-items:center; padding:0!important; border:1px solid rgba(255,214,72,.38)!important; border-radius:16px!important; color:#ffd648; background:rgba(20,27,40,.35)!important; font-size:23px; font-weight:900; }

.pg-rule-picker { margin-top:16px; padding:15px 17px; display:flex; align-items:center; justify-content:space-between; gap:18px; border:1px solid #e1e6ee; border-radius:16px; background:#fff; }
.pg-rule-picker>div:first-child span,.pg-rule-picker>div:first-child strong { display:block; }
.pg-rule-picker>div:first-child span { color:#b18400; font-size:9px; font-weight:900; letter-spacing:.13em; }
.pg-rule-picker>div:first-child strong { margin-top:4px; font-size:15px; }
.pg-rule-options { display:flex; gap:8px; }
.pg-rule { min-width:128px; padding:9px 13px; text-align:left; border:1px solid #e1e6ed; border-radius:11px; background:#f8fafc; color:#344055; cursor:pointer; }
.pg-rule b,.pg-rule small { display:block; }
.pg-rule b { font-size:14px; }
.pg-rule small { margin-top:2px; color:#8a94a5; font-size:9px; }
.pg-rule.active { border-color:#e0aa08; background:#fff8de; box-shadow:inset 0 0 0 1px #e6b31a; }
.pg-rule:disabled { opacity:.42; cursor:not-allowed; }

.pg-section-heading { margin:28px 0 14px; display:flex; align-items:flex-end; justify-content:space-between; gap:18px; }
.pg-section-heading span { color:#c39300; font-size:10px; font-weight:900; letter-spacing:.15em; }
.pg-section-heading h3 { margin:3px 0 3px; color:#202a3c; font-size:21px; }
.pg-section-heading p { margin:0; color:#7a8598; font-size:12px; }
.pg-section-heading>b { padding:6px 10px; border-radius:9px; color:#695000; background:#fff2bc; font-size:11px; }
.pg-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(245px,1fr)); gap:12px; }
.pg-card { min-height:194px; position:relative; padding:16px; text-align:left; border:1px solid #e2e7ee; border-radius:16px; background:#fff; color:#1f293a; cursor:pointer; box-shadow:0 3px 10px rgba(37,48,66,.03); transition:.17s ease; }
.pg-card:hover,.pg-card.selected { border-color:#e2af12; box-shadow:0 10px 24px rgba(49,57,72,.1); transform:translateY(-3px); }
.pg-selection-order { position:absolute; z-index:2; right:12px; top:12px; width:27px; height:27px; display:grid; place-items:center; border-radius:50%; color:#463400; background:#ffd44b; box-shadow:0 4px 10px rgba(190,139,0,.22); font-size:12px; font-weight:900; }
.pg-pokemon { display:flex; align-items:center; gap:13px; }
.pg-pokemon>div:last-child { min-width:0; }
.pg-sprite { flex:0 0 auto; width:86px; height:86px; object-fit:contain; filter:drop-shadow(0 8px 7px rgba(24,31,45,.16)); }
.pg-sprite-placeholder { display:grid; place-items:center; border-radius:50%; background:#edf1f6; color:#99a4b5; font-size:26px; font-weight:900; }
.pg-name { overflow:hidden; color:#1e293a; font-size:16px; font-weight:900; text-overflow:ellipsis; white-space:nowrap; }
.pg-meta { margin-top:4px; color:#788397; font-size:11px; }
.pg-types,.pg-fighter-types { display:flex; gap:5px; flex-wrap:wrap; margin-top:7px; }
.pg-type { display:inline-flex; padding:3px 8px; border-radius:999px; color:#fff; background:#7d899a; font-size:10px; font-weight:800; }
.pg-type-fire{background:#e65a3b}.pg-type-water{background:#418bd7}.pg-type-electric{background:#d8aa19}.pg-type-grass{background:#55a852}.pg-type-ice{background:#5eb9c8}.pg-type-fighting{background:#b44d42}.pg-type-poison{background:#9457a8}.pg-type-ground{background:#b7864f}.pg-type-flying{background:#7798cc}.pg-type-psychic{background:#d65b80}.pg-type-bug{background:#8b9b34}.pg-type-rock{background:#a88d4b}.pg-type-ghost{background:#635f9d}.pg-type-dragon{background:#5e61b8}.pg-type-dark{background:#665a54}.pg-type-steel{background:#6f8d9c}.pg-type-fairy{background:#cf79a0}.pg-type-normal{background:#8d918a}
.pg-hp { height:7px; margin-top:12px; overflow:hidden; border-radius:99px; background:#edf0f4; }
.pg-hp>span { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#18ae87,#49d1a9); }
.pg-stats { display:grid; grid-template-columns:repeat(5,1fr); gap:3px; margin-top:12px; color:#8a94a6; font-size:9px; }
.pg-stat { text-align:center; }
.pg-stat strong { display:block; margin-top:2px; color:#313c50; font-size:12px; }
.pg-team-footer { margin-top:14px; padding:14px 16px; display:flex; align-items:center; justify-content:space-between; gap:14px; border:1px solid #e1e6ed; border-radius:14px; background:#fff; }

.pg-preparation-progress { display:grid; grid-template-columns:repeat(auto-fit,minmax(105px,1fr)); gap:8px; margin:-2px 0 14px; }
.pg-preparation-progress>span { flex:1; min-width:0; padding:8px 10px; display:flex; align-items:center; gap:8px; border:1px solid #e0e5ec; border-radius:10px; color:#8993a4; background:#fff; font-size:10px; font-weight:900; }
.pg-preparation-progress>span b { overflow:hidden; color:#657186; text-overflow:ellipsis; white-space:nowrap; }
.pg-preparation-progress>span.active { border-color:#e1ad10; color:#6b5100; background:#fff8dd; }
.pg-preparation-progress>span.active b { color:#4e3b00; }
.pg-preparation-progress>span.done { border-color:#78c7ad; color:#188261; background:#eefbf7; }
.pg-loadout { display:grid; grid-template-columns:280px minmax(0,1fr); gap:18px; }
.pg-loadout-pokemon { min-height:430px; position:relative; overflow:hidden; display:flex; flex-direction:column; justify-content:flex-end; padding:20px; border-radius:19px; background:radial-gradient(circle at 50% 35%,#fff6ca 0,transparent 37%),linear-gradient(150deg,#eef2f8,#dfe6f0); }
.pg-loadout-pokemon:after { content:""; position:absolute; width:280px; height:80px; left:50%; bottom:82px; transform:translateX(-50%); border-radius:50%; background:rgba(58,72,94,.13); filter:blur(2px); }
.pg-loadout-pokemon img { position:absolute; z-index:1; width:245px; height:245px; left:50%; top:36px; transform:translateX(-50%); object-fit:contain; filter:drop-shadow(0 20px 13px rgba(39,49,65,.2)); }
.pg-loadout-name { position:relative; z-index:2; padding:15px; border:1px solid rgba(255,255,255,.7); border-radius:14px; background:rgba(255,255,255,.78); backdrop-filter:blur(8px); }
.pg-loadout-name>span,.pg-loadout-name>strong,.pg-loadout-name>small { display:block; }
.pg-loadout-name>span { color:#a57c00; font-size:9px; font-weight:900; letter-spacing:.12em; }
.pg-loadout-name>strong { margin-top:4px; font-size:19px; }
.pg-loadout-name>small { margin-top:3px; color:#788397; }
.pg-loadout>section { display:flex; flex-direction:column; min-width:0; }
.pg-moves { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
.pg-move { min-height:100px; position:relative; padding:14px 48px 13px 14px; text-align:left; border:1px solid #dfe5ed; border-radius:14px; background:#fff; color:#273246; cursor:pointer; transition:.15s ease; }
.pg-move:hover,.pg-move.selected { border-color:#dfaa09; background:#fffaf0; box-shadow:0 7px 17px rgba(42,52,69,.08); }
.pg-move.selected { box-shadow:inset 0 0 0 1px #e4ad08,0 7px 17px rgba(42,52,69,.07); }
.pg-move i { position:absolute; right:14px; top:50%; width:27px; height:27px; display:grid; place-items:center; transform:translateY(-50%); border-radius:50%; color:#8a95a8; background:#eef1f5; font-style:normal; font-weight:900; }
.pg-move.selected i { color:#4b3800; background:#ffd64a; }
.pg-move-type { display:inline-flex; margin-bottom:7px; padding:2px 7px; border-radius:6px; color:#796000; background:#fff1b2; font-size:9px; font-weight:900; }
.pg-move-name { font-size:14px; font-weight:900; }
.pg-move-meta { margin-top:5px; color:#7b8698; font-size:10px; }
.pg-move-tooltip { display:none; position:absolute; z-index:60; pointer-events:none; text-align:left; border:1px solid rgba(255,225,127,.28); border-radius:10px; color:#eef2f7; background:rgba(19,27,40,.97); box-shadow:0 14px 32px rgba(12,20,32,.3); }
.pg-move-tooltip b,.pg-move-tooltip span,.pg-move-tooltip small { display:block; }
.pg-move-tooltip b { color:#ffd65c; font-size:9px; letter-spacing:.08em; }
.pg-move-tooltip span { margin-top:4px; color:#f1f4f8; font-size:9px; font-weight:600; line-height:1.45; }
.pg-move-tooltip small { margin-top:5px; padding-top:5px; border-top:1px solid rgba(255,255,255,.12); color:#aeb9c8; font-size:8px; line-height:1.4; }
.pg-move>.pg-move-tooltip { inset:7px; padding:9px 11px; overflow:auto; }
.pg-move:hover>.pg-move-tooltip,.pg-move:focus-visible>.pg-move-tooltip,.pg-command:hover>.pg-move-tooltip,.pg-command:focus-visible>.pg-move-tooltip { display:block; }
.pg-move:hover,.pg-move:focus-visible,.pg-command:hover,.pg-command:focus-visible { z-index:55; }
.pg-loadout-footer { margin-top:auto; padding-top:17px; display:flex; align-items:center; justify-content:space-between; gap:12px; }

.pg-battle-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
.pg-battle-top>div:first-child span,.pg-battle-top>div:first-child strong { display:block; }
.pg-battle-top>div:first-child span { color:#a47c00; font-size:9px; font-weight:900; letter-spacing:.13em; }
.pg-battle-top>div:first-child strong { margin-top:3px; font-size:18px; }
.pg-round { display:flex; align-items:center; gap:8px; color:#6d788b; }
.pg-round small { font-size:9px; font-weight:900; letter-spacing:.12em; }
.pg-round b { font-size:24px; color:#202b3d; }
.pg-team-overview { display:flex; justify-content:space-between; gap:15px; margin-bottom:10px; }
.pg-team-strip { min-width:0; display:flex; align-items:center; gap:9px; }
.pg-team-strip>span { color:#788397; font-size:9px; font-weight:900; }
.pg-team-strip>div { display:flex; flex-wrap:wrap; gap:5px; }
.pg-team-strip i { width:34px; height:34px; display:grid; place-items:center; overflow:hidden; border:2px solid #e2e7ed; border-radius:50%; color:#8a95a6; background:#fff; font-size:10px; font-style:normal; box-shadow:0 3px 8px rgba(37,48,66,.08); }
.pg-team-strip i.active { border-color:#e3ad0a; box-shadow:0 0 0 3px #fff0b6; }
.pg-team-strip i.fainted { filter:grayscale(1); opacity:.32; }
.pg-team-strip img { width:30px; height:30px; object-fit:contain; }
.pg-arena { height:490px; position:relative; overflow:hidden; border:1px solid #d7deea; border-radius:22px; background:linear-gradient(180deg,#bac9dc 0%,#dfe6ed 51%,#9da984 52%,#687354 100%); box-shadow:inset 0 0 70px rgba(26,38,57,.14),0 14px 30px rgba(34,44,60,.13); isolation:isolate; }
.pg-arena:before { content:""; position:absolute; z-index:-1; width:140%; height:340px; left:-20%; top:120px; background:linear-gradient(150deg,transparent 32%,rgba(72,79,69,.3) 32.5%,transparent 33%),linear-gradient(32deg,transparent 42%,rgba(72,79,69,.24) 42.5%,transparent 43%); }
.pg-arena-glow { position:absolute; z-index:-1; width:430px; height:250px; right:-80px; top:-80px; border-radius:50%; background:rgba(255,226,120,.4); filter:blur(22px); }
.pg-arena-grid { position:absolute; z-index:-1; inset:52% 0 0; opacity:.15; background-image:linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px); background-size:45px 45px; transform:perspective(320px) rotateX(55deg) scale(1.4); transform-origin:top; }
.pg-status-opponent,.pg-status-player { position:absolute; z-index:4; width:340px; }
.pg-status-opponent { left:25px; top:24px; }
.pg-status-player { right:25px; bottom:24px; }
.pg-fighter-status { padding:14px 16px; border:1px solid rgba(255,255,255,.86); border-radius:15px; background:rgba(255,255,255,.88); box-shadow:0 10px 28px rgba(25,36,51,.2); backdrop-filter:blur(9px); }
.pg-fighter-title { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.pg-fighter-title span,.pg-fighter-title strong { display:block; }
.pg-fighter-title span { color:#ad8100; font-size:8px; font-weight:900; letter-spacing:.13em; }
.pg-fighter-title strong { margin-top:2px; max-width:230px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:16px; }
.pg-fighter-title b { color:#69758a; font-size:11px; }
.pg-fighter-tags { display:flex; align-items:center; gap:7px; }
.pg-fighter-types { margin-top:5px; }
.pg-battle-ailment { margin-top:5px; padding:2px 7px; border-radius:99px; color:#fff; background:#667085; font-size:9px; font-style:normal; font-weight:900; }
.pg-battle-ailment.burn { background:#df5d37; }
.pg-battle-ailment.poison { background:#8851a5; }
.pg-battle-ailment.paralysis { color:#4e4000; background:#f4cf38; }
.pg-battle-ailment.sleep { background:#60748c; }
.pg-battle-ailment.freeze { background:#42a7bc; }
.pg-hp-label { margin-top:9px; display:flex; justify-content:space-between; color:#68758b; font-size:10px; }
.pg-hp-label strong { color:#344055; }
.pg-hp-battle { height:10px; margin-top:5px; overflow:hidden; border:2px solid rgba(29,40,56,.09); border-radius:99px; background:#d9dee6; }
.pg-hp-battle>span { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#15a87f,#42d2a5); transition:width .36s ease; }
.pg-hp-battle.dropping>span { animation:pg-hp-drop .2s ease-out both; }
.pg-arena-pokemon { position:absolute; z-index:2; width:310px; height:290px; }
.pg-arena-pokemon.opponent { right:42px; top:45px; }
.pg-arena-pokemon.player { left:48px; bottom:10px; }
.pg-battle-sprite { position:absolute; z-index:2; width:255px; height:255px; left:50%; bottom:26px; transform:translateX(-50%); object-fit:contain; filter:drop-shadow(0 24px 14px rgba(27,37,48,.28)); animation:pg-float 3s ease-in-out infinite; }
.pg-arena-pokemon.opponent .pg-battle-sprite { width:225px; height:225px; bottom:30px; animation-delay:-1.3s; }
.pg-platform { position:absolute; z-index:1; width:270px; height:70px; left:50%; bottom:20px; transform:translateX(-50%); border-radius:50%; background:radial-gradient(ellipse,rgba(28,38,47,.4),rgba(28,38,47,.08) 56%,transparent 68%); }
.pg-battle-console { display:grid; grid-template-columns:minmax(230px,.72fr) minmax(0,1.28fr); gap:12px; margin-top:12px; }
.pg-log,.pg-actions { min-height:196px; border:1px solid #e0e5ec; border-radius:17px; background:#fff; }
.pg-log { padding:14px; overflow:auto; color:#5d697e; font-size:11px; line-height:1.55; }
.pg-log-title { margin-bottom:8px; padding-bottom:8px; border-bottom:1px solid #edf0f4; color:#293449; font-weight:900; }
.pg-log-title span { margin-right:6px; padding:2px 5px; border-radius:5px; color:#fff; background:#e34f51; font-size:8px; }
.pg-log>div:not(.pg-log-title) { display:grid; grid-template-columns:25px 1fr; gap:6px; padding:3px 0; }
.pg-log>div:not(.pg-log-title)>span { color:#b3bbc8; font-family:monospace; }
.pg-log>div.latest { color:#202b3d; font-weight:800; }
.pg-actions { padding:14px; }
.pg-command-heading { display:flex; justify-content:space-between; gap:12px; align-items:flex-end; margin-bottom:10px; }
.pg-command-heading span,.pg-command-heading strong { display:block; }
.pg-command-heading span { color:#b18400; font-size:8px; font-weight:900; letter-spacing:.13em; }
.pg-command-heading strong { margin-top:2px; font-size:15px; }
.pg-command-heading small { color:#8993a4; font-size:9px; }
.pg-command-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.pg-command { min-height:66px; position:relative; padding:10px 44px 9px 11px; text-align:left; border:1px solid #e1e6ed; border-radius:11px; background:#f9fafc; color:#2a3548; cursor:pointer; transition:.14s ease; }
.pg-command:hover { border-color:#d9a80f; background:#fff9e8; transform:translateY(-1px); }
.pg-command-type { display:inline-block; min-width:34px; margin-right:6px; color:#a07a00; font-size:9px; font-weight:900; }
.pg-command strong { font-size:12px; }
.pg-command small { display:block; margin-top:4px; color:#818c9d; font-size:9px; }
.pg-command i { position:absolute; right:10px; top:50%; transform:translateY(-50%); color:#b08600; font-size:9px; font-style:normal; font-weight:900; }
.pg-command>.pg-move-tooltip { width:260px; left:50%; bottom:calc(100% + 7px); padding:9px 11px; transform:translateX(-50%); }
.pg-switch-panel { margin-top:12px; padding-top:11px; border-top:1px solid #edf0f4; }
.pg-switch-panel.forced { margin-top:0; padding:3px; border:0; }
.pg-switch-title { display:flex; align-items:baseline; gap:8px; margin-bottom:8px; }
.pg-switch-title span { color:#b18400; font-size:8px; font-weight:900; letter-spacing:.13em; }
.pg-switch-title strong { font-size:12px; }
.pg-switch-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; }
.pg-switch-choice { min-height:48px; display:flex; align-items:center; gap:7px; padding:6px 9px; text-align:left; border:1px solid #e1e6ed; border-radius:10px; color:#344055; background:#f8fafc; cursor:pointer; }
.pg-switch-choice:hover { border-color:#dbaa12; background:#fff9e8; }
.pg-switch-choice img { width:37px; height:37px; object-fit:contain; }
.pg-switch-choice>span { min-width:0; flex:1; }
.pg-switch-choice strong,.pg-switch-choice small { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pg-switch-choice strong { font-size:10px; }
.pg-switch-choice small { margin-top:2px; color:#8993a4; font-size:8px; }
.pg-switch-choice i { color:#ad8200; font-size:8px; font-style:normal; font-weight:900; }
.pg-battle-ended { min-height:166px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:13px; }
.pg-battle-ended>span { color:#8b95a6; font-size:11px; }
.pg-battle-playing { min-height:166px; display:flex; align-items:center; justify-content:center; gap:10px; color:#6e798c; }
.pg-battle-playing>span { width:16px; height:16px; border:2px solid #e5c45c; border-top-color:#8d6a00; border-radius:50%; animation:pg-spin .65s linear infinite; }
.pg-frame-withdraw.pg-frame-opponent .pg-arena-pokemon.opponent .pg-battle-sprite,
.pg-frame-withdraw.pg-frame-player .pg-arena-pokemon.player .pg-battle-sprite { animation:pg-recall .18s ease-in both; }
.pg-frame-send-out.pg-frame-opponent .pg-arena-pokemon.opponent .pg-battle-sprite,
.pg-frame-send-out.pg-frame-player .pg-arena-pokemon.player .pg-battle-sprite { animation:pg-send-out .2s ease-out both; }
.pg-frame-move.pg-frame-opponent .pg-arena-pokemon.opponent .pg-battle-sprite { animation:pg-lunge-left .16s ease-in-out; }
.pg-frame-move.pg-frame-player .pg-arena-pokemon.player .pg-battle-sprite { animation:pg-lunge-right .16s ease-in-out; }
.pg-frame-damage.pg-frame-player .pg-arena-pokemon.opponent .pg-battle-sprite,
.pg-frame-damage.pg-frame-opponent .pg-arena-pokemon.player .pg-battle-sprite { animation:pg-hit .2s ease-in-out; }
.pg-frame-faint.pg-frame-player .pg-arena-pokemon.opponent .pg-battle-sprite,
.pg-frame-faint.pg-frame-opponent .pg-arena-pokemon.player .pg-battle-sprite { animation:pg-faint .22s ease-in both; }

.pg-result { min-height:480px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:24px; border-radius:20px; background:radial-gradient(circle at 50% 20%,#fff8cf,transparent 35%),linear-gradient(150deg,#fff,#f2f5f9); }
.pg-result-score { font-size:78px; line-height:1; font-weight:950; color:#c99300; text-shadow:2px 3px 0 #ffe37a; }
.pg-result-title { margin-top:10px; color:#3c300e; font-size:25px; font-weight:900; }
.pg-result-grid { width:min(520px,100%); display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:24px 0; }
.pg-result-item { padding:13px; border:1px solid #e8dfba; border-radius:13px; background:rgba(255,255,255,.8); }
.pg-result-item strong,.pg-result-item span { display:block; }
.pg-result-item strong { font-size:19px; color:#47390f; }
.pg-result-item span { margin-top:3px; }

.pg-hub-nav { margin:-24px -26px 24px; padding:0 24px; min-height:58px; display:flex; align-items:center; justify-content:space-between; gap:16px; border-bottom:1px solid #e1e6ed; background:#fff; }
.pg-hub-nav>div { align-self:stretch; display:flex; gap:4px; }
.pg-hub-nav button { position:relative; padding:0 15px; border:0; background:transparent; color:#778296; cursor:pointer; font-size:12px; font-weight:800; }
.pg-hub-nav button:after { content:""; position:absolute; height:3px; left:14px; right:14px; bottom:0; border-radius:3px 3px 0 0; background:transparent; }
.pg-hub-nav button.active { color:#283449; }
.pg-hub-nav button.active:after { background:#e8b313; }
.pg-hub-nav>span { color:#8a94a6; font-size:10px; font-weight:800; }
.pg-difficulty-bar { margin:-12px 0 18px; padding:12px 14px; display:flex; align-items:center; justify-content:space-between; gap:16px; border:1px solid #e0e5ed; border-radius:14px; background:linear-gradient(135deg,#fff,#f6f8fb); }
.pg-difficulty-bar>div:first-child span,.pg-difficulty-bar>div:first-child small { display:block; }
.pg-difficulty-bar>div:first-child span { color:#344055; font-size:11px; font-weight:900; }
.pg-difficulty-bar>div:first-child small { margin-top:3px; color:#8993a4; font-size:8px; }
.pg-difficulty-bar>div:last-child { display:flex; gap:7px; }
.pg-difficulty-bar button { min-width:118px; padding:8px 10px; text-align:left; border:1px solid #dfe5ed; border-radius:10px; color:#566277; background:#fff; cursor:pointer; font-size:10px; font-weight:900; }
.pg-difficulty-bar button small { display:block; margin-top:3px; color:#929bab; font-size:7px; font-weight:600; }
.pg-difficulty-bar button.active { color:#684f00; border-color:#daa90f; background:#fff7d7; box-shadow:inset 0 0 0 1px #e3b522; }
.pg-difficulty-bar button:disabled { cursor:not-allowed; opacity:.72; }
.pg-level-preview { margin:12px 0 0; padding:11px 14px; border:1px solid #e2d495; border-radius:11px; color:#5c4809; background:#fffae8; }
.pg-level-preview strong,.pg-level-preview small { display:block; }
.pg-level-preview strong { font-size:11px; }.pg-level-preview small { margin-top:3px; color:#918253; font-size:8px; }
.pg-hub-hero { min-height:190px; padding:30px 34px; display:flex; align-items:center; justify-content:space-between; gap:24px; overflow:hidden; border-radius:20px; color:#fff; background:radial-gradient(circle at 80% 10%,rgba(255,215,72,.28),transparent 35%),linear-gradient(125deg,#202b41,#34435f 62%,#6b511b); box-shadow:0 14px 34px rgba(32,43,65,.14); }
.pg-hub-hero.adventure { background:radial-gradient(circle at 80% 10%,rgba(99,217,177,.25),transparent 35%),linear-gradient(125deg,#183b38,#2f5d54 62%,#4f6636); }
.pg-hub-hero.tournament { background:radial-gradient(circle at 80% 10%,rgba(255,102,120,.23),transparent 35%),linear-gradient(125deg,#30203e,#59375f 62%,#76462d); }
.pg-hub-hero span { color:#ffd64d; font-size:10px; font-weight:900; letter-spacing:.17em; }
.pg-hub-hero h2 { margin:7px 0 9px; font-size:29px; }
.pg-hub-hero p { max-width:610px; margin:0; color:#dce3ee; font-size:12px; line-height:1.7; }
.pg-hub-hero>b { flex:0 0 auto; min-width:118px; text-align:center; color:#ffd64d; font-size:58px; line-height:.9; }
.pg-hub-hero>b small { display:block; margin-top:10px; color:#d8e0ec; font-size:9px; letter-spacing:.1em; }
.pg-gym-road { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:16px; }
.pg-gym-card { min-height:150px; position:relative; overflow:hidden; display:flex; align-items:center; gap:13px; padding:16px; text-align:left; border:1px solid #dfe5ed; border-radius:16px; color:#283449; background:#fff; cursor:pointer; transition:.16s ease; }
.pg-gym-card:before { content:""; position:absolute; width:5px; inset:0 auto 0 0; background:var(--gym-accent); }
.pg-gym-card:hover:not(:disabled) { transform:translateY(-2px); border-color:var(--gym-accent); box-shadow:0 10px 23px rgba(38,48,65,.09); }
.pg-gym-card.locked { opacity:.48; filter:grayscale(.6); cursor:not-allowed; }
.pg-gym-card.cleared { background:linear-gradient(135deg,#fff,#fffcf1); }
.pg-gym-card>img { flex:0 0 auto; width:96px; height:96px; object-fit:contain; filter:drop-shadow(0 10px 8px rgba(36,45,59,.16)); }
.pg-gym-order { position:absolute; right:13px; top:8px; color:#edf0f4; font-size:38px; font-weight:950; }
.pg-gym-card-copy { min-width:0; position:relative; z-index:1; }
.pg-gym-card-copy span,.pg-gym-card-copy strong,.pg-gym-card-copy small { display:block; }
.pg-gym-card-copy span { color:var(--gym-accent); font-size:9px; font-weight:900; letter-spacing:.08em; }
.pg-gym-card-copy strong { margin-top:3px; font-size:17px; }
.pg-gym-card-copy small { margin-top:3px; color:#8993a4; font-size:9px; }
.pg-gym-card-copy p { margin:10px 0 0; color:#657186; font-size:10px; }
.pg-gym-card>i { margin-left:auto; align-self:flex-end; color:var(--gym-accent); font-style:normal; font-weight:900; }
.pg-gym-detail { min-height:390px; position:relative; overflow:hidden; display:flex; align-items:center; padding:38px; border-radius:20px; color:#fff; background:radial-gradient(circle at 76% 30%,color-mix(in srgb,var(--gym-accent) 45%,transparent),transparent 31%),linear-gradient(125deg,#202b41,#34435e 65%,var(--gym-accent)); }
.pg-gym-detail>div { position:relative; z-index:2; max-width:600px; }
.pg-gym-detail>div>span { color:#ffd64d; font-size:10px; font-weight:900; letter-spacing:.13em; }
.pg-gym-detail h2 { margin:7px 0; font-size:28px; }
.pg-gym-detail p { color:#d9e1ed; }
.pg-gym-detail>img { position:absolute; right:25px; bottom:8px; width:310px; height:310px; object-fit:contain; filter:drop-shadow(0 24px 16px rgba(0,0,0,.25)); }
.pg-gym-detail .pg-rule-options { position:relative; z-index:3; margin-top:24px; }
.pg-gym-detail .pg-rule { color:#344055; background:rgba(255,255,255,.92); }
.pg-locked-feature { min-height:480px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; border:1px dashed #d5dce6; border-radius:20px; background:linear-gradient(145deg,#fff,#eff3f8); }
.pg-locked-feature>span { color:#b28a11; font-size:10px; font-weight:900; letter-spacing:.16em; }
.pg-locked-feature h2 { margin:8px 0; font-size:27px; }
.pg-locked-feature p { max-width:520px; color:#7b8698; line-height:1.7; }
.pg-locked-feature b { margin-top:16px; padding:9px 13px; border-radius:10px; color:#664f08; background:#fff2bd; }
.pg-adventure-setup { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin:16px 0; }
.pg-adventure-setup>div { padding:16px; border:1px solid #dfe5ed; border-radius:15px; background:#fff; }
.pg-adventure-setup>div>span { display:block; margin-bottom:9px; color:#68748a; font-size:10px; font-weight:900; }
.pg-choice { width:100%; margin-top:6px; padding:10px 12px; text-align:left; border:1px solid #e0e5ed; border-radius:10px; color:#4a566b; background:#f9fafc; cursor:pointer; font-weight:800; }
.pg-choice.active { border-color:#d9a90f; color:#5c4600; background:#fff7d9; box-shadow:inset 0 0 0 1px #e1b116; }
.pg-run-summary { margin:12px 0; padding:13px 16px; display:flex; justify-content:space-between; border-radius:12px; background:#edf1f6; color:#647086; }
.pg-run-summary.completed,.pg-run-summary.champion { color:#20765d; background:#e9f9f3; }
.pg-run-summary.failed,.pg-run-summary.eliminated { color:#99454d; background:#fff0f1; }
.pg-large-action { width:100%; margin-top:5px; padding:14px; font-size:14px; }
.pg-archive { margin-top:18px; padding:14px; border:1px solid #e0e5ec; border-radius:14px; background:#fff; }
.pg-archive h4 { margin:0 0 8px; color:#344055; font-size:12px; }
.pg-archive-row { padding:8px 4px; display:flex; justify-content:space-between; gap:12px; border-top:1px solid #edf0f4; color:#7c8799; font-size:10px; }
.pg-archive-row strong { color:#3b475b; }
.pg-route-strip { display:grid; grid-template-columns:repeat(8,1fr); gap:6px; margin-bottom:14px; }
.pg-route-strip span { min-width:0; padding:8px; border:1px solid #e0e5ec; border-radius:9px; color:#919aa9; background:#fff; font-size:9px; font-weight:900; }
.pg-route-strip span b { display:block; overflow:hidden; margin-top:3px; text-overflow:ellipsis; white-space:nowrap; }
.pg-route-strip span.done { color:#27846a; border-color:#96d7c3; background:#ecfaf6; }
.pg-route-strip span.active { color:#685000; border-color:#dfae13; background:#fff6d2; }
.pg-adventure-roster { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }
.pg-adventure-fighter { min-height:78px; display:flex; align-items:center; gap:10px; padding:9px 12px; text-align:left; border:1px solid #e0e5ed; border-radius:13px; color:#334055; background:#fff; cursor:pointer; }
.pg-adventure-fighter.selected { border-color:#dfaa0d; background:#fff9e7; box-shadow:inset 0 0 0 1px #e6b51d; }
.pg-adventure-fighter.fainted { opacity:.35; filter:grayscale(1); cursor:not-allowed; }
.pg-adventure-fighter img { width:58px; height:58px; object-fit:contain; }
.pg-adventure-fighter>span { min-width:0; flex:1; }
.pg-adventure-fighter strong,.pg-adventure-fighter small { display:block; }
.pg-adventure-fighter small { margin-top:3px; color:#7c8798; font-size:9px; }
.pg-adventure-fighter .pg-hp { margin-top:6px; }
.pg-adventure-fighter>i { color:#a57e07; font-size:9px; font-style:normal; font-weight:900; }
.pg-bracket { min-height:480px; display:grid; grid-template-columns:repeat(4,minmax(145px,1fr)); gap:12px; overflow-x:auto; padding-bottom:8px; }
.pg-bracket section { display:flex; flex-direction:column; justify-content:space-around; gap:7px; min-width:145px; }
.pg-bracket h4 { margin:0 0 5px; color:#69758a; font-size:11px; text-align:center; }
.pg-bracket-match { overflow:hidden; border:1px solid #dfe5ec; border-radius:10px; background:#fff; box-shadow:0 3px 8px rgba(37,48,66,.04); }
.pg-bracket-match.player { border-color:#dca90e; box-shadow:0 0 0 2px #fff2bd; }
.pg-bracket-match span { display:block; overflow:hidden; padding:6px 8px; color:#707c90; font-size:9px; text-overflow:ellipsis; white-space:nowrap; }
.pg-bracket-match span+span { border-top:1px solid #edf0f4; }
.pg-bracket-match span.winner { color:#283449; background:#eef9f5; font-weight:900; }
.pg-bracket-match.pending { opacity:.42; }
.pg-stats-board { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
.pg-stats-board>div { padding:18px; text-align:center; border:1px solid #e0e5ec; border-radius:14px; background:#fff; }
.pg-stats-board strong,.pg-stats-board span { display:block; }
.pg-stats-board strong { color:#c18e00; font-size:30px; }
.pg-stats-board span { margin-top:4px; color:#8490a2; font-size:9px; }
.pg-history-list { display:flex; flex-direction:column; gap:7px; }
.pg-history-row { padding:10px 13px; display:flex; align-items:center; gap:11px; border:1px solid #e1e6ed; border-radius:11px; background:#fff; }
.pg-history-row>span { width:28px; height:28px; display:grid; place-items:center; border-radius:50%; color:#fff; font-size:10px; font-weight:900; }
.pg-history-row>span.win { background:#2bae83; }.pg-history-row>span.loss { background:#d65b65; }
.pg-history-row>div { min-width:0; flex:1; }.pg-history-row strong,.pg-history-row small { display:block; }
.pg-history-row small { margin-top:3px; color:#8a94a6; font-size:9px; }.pg-history-row>b { color:#b98900; font-size:18px; }

/* 0.6.0 alliance lobby */
.pg-sub-nav { min-height:52px; margin:-24px -26px 22px; padding:0 24px; display:flex; align-items:center; gap:14px; border-bottom:1px solid #e1e6ed; background:#fff; }
.pg-sub-nav button { padding:8px 11px; display:flex; align-items:center; gap:7px; border:1px solid #e1e6ed; border-radius:9px; color:#5d687b; background:#f8fafc; cursor:pointer; font-size:10px; font-weight:900; }
.pg-sub-nav button:hover { color:#604900; border-color:#dca90e; background:#fff8dc; }
.pg-sub-nav strong { color:#293449; font-size:12px; }.pg-sub-nav small { margin-left:auto; color:#8a94a6; font-size:9px; }
.pg-league-home { min-height:660px; position:relative; overflow:hidden; margin:-24px -26px -30px; color:#fff; background-image:var(--league-home); background-size:cover; background-position:center; isolation:isolate; }
.pg-home-shade { position:absolute; z-index:-1; inset:0; background:linear-gradient(90deg,rgba(10,20,34,.78) 0%,rgba(11,23,39,.38) 42%,rgba(10,19,33,.1) 68%),linear-gradient(0deg,rgba(8,17,30,.85),transparent 48%); }
.pg-home-copy { position:absolute; left:5%; top:10%; max-width:560px; text-shadow:0 3px 16px rgba(0,0,0,.45); }
.pg-home-copy>span { color:#ffdc66; font-size:10px; font-weight:950; letter-spacing:.2em; }
.pg-home-copy h2 { max-width:480px; margin:8px 0 11px; font-size:34px; line-height:1.14; }
.pg-home-copy p { max-width:500px; margin:0; color:#e2e9f2; font-size:12px; line-height:1.8; }
.pg-home-menu { position:absolute; z-index:2; left:4%; right:4%; bottom:5%; display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:9px; }
.pg-home-entry { min-height:105px; position:relative; display:flex; align-items:center; gap:10px; padding:13px; text-align:left; overflow:hidden; border:1px solid rgba(255,255,255,.28); border-radius:15px; color:#fff; background:rgba(16,29,47,.7); box-shadow:0 12px 28px rgba(3,11,22,.22); backdrop-filter:blur(12px); cursor:pointer; transition:.18s ease; }
.pg-home-entry:before { content:""; position:absolute; inset:auto 0 0; height:3px; background:#f3bf24; }
.pg-home-entry.adventure:before{background:#47c99a}.pg-home-entry.tournament:before{background:#dd7696}.pg-home-entry.training:before{background:#65d7c0}.pg-home-entry.difficulty:before{background:#8aa8df}.pg-home-entry.history:before{background:#aeb7c8}
.pg-home-entry:hover { transform:translateY(-5px); border-color:rgba(255,220,102,.75); background:rgba(20,35,56,.86); }
.pg-home-entry>i { flex:0 0 auto; width:37px; height:37px; display:grid; place-items:center; border:1px solid rgba(255,255,255,.18); border-radius:11px; color:#ffdc66; background:rgba(255,255,255,.08); font-size:17px; font-style:normal; font-weight:900; }
.pg-home-entry>span { min-width:0; flex:1; }.pg-home-entry strong,.pg-home-entry small { display:block; }
.pg-home-entry strong { font-size:13px; }.pg-home-entry small { overflow:hidden; margin-top:4px; color:#cbd5e3; font-size:8px; text-overflow:ellipsis; white-space:nowrap; }
.pg-home-entry>b { align-self:flex-end; color:#ffd964; font-size:8px; }
.pg-home-profile { position:absolute; right:4%; top:7%; padding:13px 16px; text-align:right; border:1px solid rgba(255,255,255,.2); border-radius:13px; background:rgba(16,28,45,.38); backdrop-filter:blur(9px); }
.pg-home-profile span,.pg-home-profile strong,.pg-home-profile small { display:block; }.pg-home-profile span { color:#ffd65a; font-size:8px; font-weight:900; }.pg-home-profile strong { margin-top:3px; font-size:15px; }.pg-home-profile small { margin-top:3px; color:#d5deea; font-size:8px; }

.pg-settings-hero { padding:28px 30px; border-radius:18px; color:#fff; background:radial-gradient(circle at 85% 20%,rgba(255,216,87,.22),transparent 30%),linear-gradient(125deg,#202c44,#3c4b68); }
.pg-settings-hero>span { color:#ffd65a; font-size:9px; font-weight:900; letter-spacing:.16em; }.pg-settings-hero h2 { margin:7px 0; font-size:25px; }.pg-settings-hero p { margin:0; color:#dce4ef; font-size:11px; }
.pg-settings-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-top:15px; }
.pg-settings-card { min-height:190px; position:relative; padding:20px; text-align:left; border:1px solid #dfe5ed; border-radius:16px; color:#344055; background:#fff; cursor:pointer; transition:.17s ease; }
.pg-settings-card:hover:not(:disabled) { transform:translateY(-3px); border-color:#dca90e; box-shadow:0 12px 25px rgba(37,47,63,.09); }
.pg-settings-card.active { border-color:#dda90b; background:linear-gradient(145deg,#fffdf5,#fff4c8); box-shadow:inset 0 0 0 1px #edc84d; }
.pg-settings-card:disabled { cursor:not-allowed; opacity:.64; }.pg-settings-card span,.pg-settings-card strong,.pg-settings-card b,.pg-settings-card small { display:block; }
.pg-settings-card span { color:#ad8200; font-size:8px; font-weight:900; letter-spacing:.1em; }.pg-settings-card strong { margin-top:14px; font-size:20px; }.pg-settings-card b { margin-top:7px; color:#5e6a7e; font-size:12px; }.pg-settings-card small { margin-top:14px; color:#8a94a5; font-size:10px; line-height:1.6; }
.pg-settings-card>i { position:absolute; right:18px; top:18px; color:#c39200; font-style:normal; font-weight:900; }

.pg-map-heading { margin-top:0; }.pg-map-shell { overflow:auto; padding-bottom:5px; }
.pg-map-scene { min-width:760px; aspect-ratio:16/9; position:relative; overflow:hidden; border:1px solid #d7dfe8; border-radius:21px; background-image:linear-gradient(rgba(15,27,43,.03),rgba(15,27,43,.08)),var(--gym-map); background-size:cover; background-position:center; box-shadow:0 16px 35px rgba(30,43,61,.14); }
.pg-map-route { position:absolute; z-index:1; inset:0; width:100%; height:100%; pointer-events:none; }.pg-map-route polyline { fill:none; stroke:rgba(255,245,184,.8); stroke-width:4; stroke-linecap:round; stroke-linejoin:round; stroke-dasharray:8 8; filter:drop-shadow(0 2px 2px rgba(38,45,48,.55)); }
.pg-map-node { position:absolute; z-index:3; left:var(--node-left); top:var(--node-top); min-width:42px; min-height:42px; padding:0; transform:translate(-50%,-50%); border:0; color:#263247; background:transparent; cursor:pointer; }
.pg-map-node>i { width:41px; height:41px; display:grid; place-items:center; margin:auto; border:3px solid #fff; border-radius:50%; color:#fff; background:var(--gym-accent); box-shadow:0 5px 14px rgba(16,28,43,.42); font-size:12px; font-style:normal; font-weight:950; transition:.16s ease; }
.pg-map-node>span { min-width:120px; position:absolute; left:50%; top:45px; padding:7px 9px; transform:translateX(-50%); border:1px solid rgba(255,255,255,.78); border-radius:9px; background:rgba(255,255,255,.9); box-shadow:0 6px 14px rgba(23,34,49,.2); backdrop-filter:blur(8px); }
.pg-map-node strong,.pg-map-node small { display:block; white-space:nowrap; }.pg-map-node strong { font-size:10px; }.pg-map-node small { margin-top:2px; color:#778397; font-size:7px; }
.pg-map-node:hover:not(:disabled)>i { transform:scale(1.18); box-shadow:0 0 0 7px color-mix(in srgb,var(--gym-accent) 25%,transparent),0 7px 18px rgba(16,28,43,.42); }
.pg-map-node.current>i { animation:pg-map-pulse 1.8s ease-in-out infinite; }.pg-map-node.cleared>i { color:#174d3d; background:#81dfbd; }.pg-map-node.locked { opacity:.62; filter:grayscale(.85); cursor:not-allowed; }.pg-map-node.locked>span { background:rgba(235,239,244,.9); }
.pg-map-legend { position:absolute; z-index:2; right:13px; bottom:13px; padding:8px 10px; display:flex; gap:10px; border:1px solid rgba(255,255,255,.65); border-radius:9px; color:#344055; background:rgba(255,255,255,.8); backdrop-filter:blur(8px); font-size:8px; font-weight:800; }
.pg-map-legend span { display:flex; align-items:center; gap:4px; }.pg-map-legend i { width:8px; height:8px; border-radius:50%; background:#8a94a5; }.pg-map-legend i.cleared{background:#45bd93}.pg-map-legend i.current{background:#e0ad12}.pg-map-legend i.locked{background:#929aa7}
.pg-map-fallback { display:none; }

.pg-bracket { overflow:visible; }.pg-bracket section { overflow:visible; }.pg-bracket-match { overflow:visible; position:relative; }
.pg-bracket-match>.pg-bracket-entrant { width:100%; min-height:38px; position:relative; display:flex; align-items:center; gap:6px; padding:5px 7px; text-align:left; border:0; color:#707c90; background:#fff; cursor:pointer; font-size:9px; }
.pg-bracket-match>.pg-bracket-entrant+.pg-bracket-entrant { border-top:1px solid #edf0f4; }.pg-bracket-match>.pg-bracket-entrant.winner { color:#283449; background:#eef9f5; font-weight:900; }
.pg-bracket-entrant>img,.pg-bracket-entrant>i { flex:0 0 auto; width:28px; height:28px; display:grid; place-items:center; border:2px solid var(--trainer-color,#d8ad2e); border-radius:50%; object-fit:contain; background:#f1f4f8; font-style:normal; font-weight:900; }
.pg-bracket-entrant>b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }.pg-bracket-entrant.player { cursor:default; }.pg-bracket-entrant.player>i { color:#5d4600; background:#ffdb60; }
.pg-team-preview { width:280px; position:absolute; z-index:20; left:calc(100% + 8px); top:50%; display:none; padding:10px; transform:translateY(-50%); border:1px solid #dbe2eb; border-radius:13px; color:#344055; background:#fff; box-shadow:0 16px 38px rgba(26,37,54,.25); }
.pg-bracket section:nth-child(n+3) .pg-team-preview { left:auto; right:calc(100% + 8px); }.pg-bracket-entrant:hover .pg-team-preview,.pg-bracket-entrant:focus .pg-team-preview,.pg-bracket-entrant:focus-within .pg-team-preview { display:block; }
.pg-team-preview header { margin-bottom:7px; display:flex; align-items:baseline; justify-content:space-between; }.pg-team-preview header span { padding:0; color:#b08400; font-size:7px; font-weight:900; }.pg-team-preview header strong { font-size:11px; }
.pg-team-preview>div { display:grid; grid-template-columns:repeat(2,1fr); gap:5px; }.pg-preview-pokemon { position:relative; display:flex; align-items:center; gap:5px; padding:4px; border:1px solid #edf0f4; border-radius:8px; }.pg-preview-pokemon.ace { border-color:#e2b42b; background:#fff9e4; }
.pg-preview-pokemon img { width:32px; height:32px; object-fit:contain; }.pg-preview-pokemon span { min-width:0; padding:0; }.pg-preview-pokemon strong,.pg-preview-pokemon small { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }.pg-preview-pokemon strong { font-size:8px; }.pg-preview-pokemon small { margin-top:1px; color:#9099a8; font-size:6px; }.pg-preview-pokemon>i { position:absolute; right:3px; top:2px; color:#b18400; font-size:5px; font-style:normal; font-weight:900; }

.pg-history-entry { overflow:hidden; border:1px solid #e1e6ed; border-radius:13px; background:#fff; }.pg-history-entry.expanded { border-color:#d8b44a; box-shadow:0 9px 24px rgba(38,48,64,.07); }
.pg-history-entry .pg-history-row { width:100%; border:0; border-radius:0; text-align:left; color:#344055; cursor:pointer; }.pg-history-row>i { color:#9a7a14; font-size:8px; font-style:normal; font-weight:900; }
.pg-history-detail { display:none; padding:15px; border-top:1px solid #edf0f4; }.pg-history-entry.expanded .pg-history-detail { display:block; }
.pg-history-detail-head { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:14px; border-radius:12px; color:#fff; background:linear-gradient(125deg,#202c43,#3c4c68); }.pg-history-detail-head>div>span,.pg-history-detail-head>div>strong,.pg-history-detail-head>div>small { display:block; }.pg-history-detail-head>div>span { color:#ffd65a; font-size:8px; font-weight:900; letter-spacing:.12em; }.pg-history-detail-head>div>strong { margin-top:3px; font-size:16px; }.pg-history-detail-head>div>small { margin-top:3px; color:#cbd5e3; font-size:8px; }.pg-history-detail-head>b { font-size:34px; color:#ffda58; }.pg-history-detail-head>b small { display:block; color:#d8e0eb; font-size:7px; text-align:center; }
.pg-history-score-breakdown { display:grid; grid-template-columns:repeat(5,1fr); gap:6px; margin:10px 0; }.pg-history-score-breakdown>span { padding:8px; border:1px solid #e4e8ee; border-radius:9px; background:#f9fafc; }.pg-history-score-breakdown b,.pg-history-score-breakdown small,.pg-history-score-breakdown strong { display:block; }.pg-history-score-breakdown b { font-size:8px; }.pg-history-score-breakdown small { margin-top:2px; color:#9099a8; font-size:6px; }.pg-history-score-breakdown strong { margin-top:4px; color:#b48600; font-size:15px; }.pg-history-legacy,.pg-history-empty { padding:14px; text-align:center; border:1px dashed #d8dee7; border-radius:10px; color:#8a94a5; background:#f9fafc; font-size:9px; }
.pg-history-detail section { margin-top:12px; }.pg-history-detail section h4 { margin:0 0 7px; color:#566176; font-size:10px; }
.pg-snapshot-team { display:grid; grid-template-columns:repeat(2,1fr); gap:7px; }.pg-snapshot-card { min-width:0; position:relative; display:flex; align-items:center; gap:8px; padding:8px; border:1px solid #e3e7ed; border-radius:11px; background:#fff; }.pg-snapshot-card.fainted { background:#f4f5f7; filter:grayscale(.55); opacity:.7; }
.pg-snapshot-card>img,.pg-snapshot-placeholder { flex:0 0 auto; width:58px; height:58px; object-fit:contain; }.pg-snapshot-placeholder { display:grid; place-items:center; border-radius:50%; background:#edf1f5; }.pg-snapshot-copy { min-width:0; flex:1; }.pg-snapshot-copy header { display:flex; align-items:flex-start; justify-content:space-between; gap:5px; }.pg-snapshot-copy header>span strong,.pg-snapshot-copy header>span small { display:block; }.pg-snapshot-copy header>span strong { overflow:hidden; max-width:120px; font-size:9px; text-overflow:ellipsis; white-space:nowrap; }.pg-snapshot-copy header>span small { color:#8a94a5; font-size:7px; }.pg-snapshot-copy .pg-types { margin-top:0; }.pg-snapshot-copy .pg-type { padding:2px 5px; font-size:6px; }.pg-snapshot-hp>span { display:block; margin-top:3px; color:#758095; font-size:7px; }.pg-snapshot-hp .pg-hp { height:4px; margin-top:3px; }
.pg-snapshot-moves { display:grid; grid-template-columns:repeat(2,1fr); gap:3px; margin-top:5px; }.pg-snapshot-moves>span { overflow:hidden; padding:3px 4px; border-radius:5px; color:#596579; background:#f1f4f7; font-size:6px; text-overflow:ellipsis; white-space:nowrap; }.pg-snapshot-moves i { float:right; color:#9b7a13; font-style:normal; }.pg-snapshot-card>b { position:absolute; right:6px; bottom:5px; color:#268266; font-size:6px; }.pg-snapshot-card.fainted>b { color:#9b5960; }

.pg-result-report { min-height:610px; overflow:hidden; border-radius:20px; color:#f4f1e7; background:radial-gradient(circle at 82% 10%,rgba(221,176,66,.16),transparent 32%),linear-gradient(145deg,#11141c,#201d24 64%,#17141a); box-shadow:0 18px 42px rgba(17,20,28,.24); }.pg-result-report>header { padding:28px 34px 20px; display:flex; align-items:center; justify-content:space-between; gap:20px; border-bottom:1px solid rgba(244,232,197,.22); }.pg-result-report>header span { color:#dabb60; font-size:9px; font-weight:900; letter-spacing:.18em; }.pg-result-report>header h2 { margin:6px 0; color:#fff9df; font:900 29px Georgia,"Microsoft YaHei",serif; }.pg-result-report>header p { max-width:620px; margin:0; color:#bdb8ad; font-size:10px; }.pg-result-seal { min-width:95px; text-align:center; }.pg-result-seal small,.pg-result-seal strong { display:block; }.pg-result-seal small { color:#bca65f; font-size:8px; letter-spacing:.15em; }.pg-result-seal strong { color:#f0dc99; font:900 58px/1 Georgia,serif; text-shadow:0 2px 14px rgba(237,199,82,.25); }
.pg-result-ledger { max-width:760px; margin:20px auto 0; padding:0 28px; }.pg-result-ledger-row { padding:8px 3px; display:flex; align-items:center; justify-content:space-between; gap:14px; border-bottom:1px solid rgba(238,225,188,.12); }.pg-result-ledger-row span strong,.pg-result-ledger-row span small { display:block; }.pg-result-ledger-row span strong { color:#ede6d3; font:800 15px Georgia,"Microsoft YaHei",serif; }.pg-result-ledger-row span small { margin-top:2px; color:#918d85; font-size:8px; }.pg-result-ledger-row>b { color:#e7d69c; font:800 24px Georgia,serif; }.pg-result-total { margin-top:9px; padding:13px 3px; display:flex; align-items:center; justify-content:space-between; border-top:3px solid #e4d7aa; }.pg-result-total span { font:900 20px Georgia,"Microsoft YaHei",serif; }.pg-result-total strong { color:#f3dfa0; font:900 38px Georgia,serif; }
.pg-achievement-awards { margin:14px 0; }.pg-achievement-awards>header { margin-bottom:7px; display:flex; align-items:center; justify-content:space-between; gap:12px; }.pg-achievement-awards>header span { color:#d8bd68; font-size:8px; font-weight:950; letter-spacing:.12em; }.pg-achievement-awards>header b { color:#eedc9f; font-size:8px; }.pg-achievement-awards>div { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; }.pg-achievement-awards article { min-width:0; padding:8px 9px; display:flex; align-items:center; gap:8px; border:1px solid rgba(236,214,147,.18); border-radius:9px; background:rgba(255,255,255,.045); }.pg-achievement-awards article>i { flex:0 0 auto; width:28px; height:28px; display:grid; place-items:center; border-radius:50%; color:#2b2516; background:linear-gradient(145deg,#f2d676,#b98a24); font-size:13px; font-style:normal; font-weight:950; box-shadow:0 3px 9px rgba(0,0,0,.22); }.pg-achievement-awards article>span { min-width:0; flex:1; }.pg-achievement-awards article strong,.pg-achievement-awards article small { display:block; }.pg-achievement-awards article strong { color:#f3ecd8; font-size:9px; }.pg-achievement-awards article small { overflow:hidden; margin-top:2px; color:#9e998e; font-size:7px; text-overflow:ellipsis; white-space:nowrap; }.pg-achievement-awards article>b { color:#efd579; font-size:13px; }
.pg-achievement-awards.history { margin:10px 0; }.pg-achievement-awards.history>header span { color:#9a7410; }.pg-achievement-awards.history>header b { color:#a98218; }.pg-achievement-awards.history article { border-color:#e5dfca; background:#fffaf0; }.pg-achievement-awards.history article strong { color:#3d4658; }.pg-achievement-awards.history article small { color:#8a93a2; }.pg-achievement-awards.history article>b { color:#a67900; }
.pg-result-teams { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin:4px 28px 20px; padding:12px; border:1px solid rgba(239,226,190,.12); border-radius:13px; background:rgba(255,255,255,.03); }.pg-result-lineup>span { display:block; margin-bottom:7px; color:#aaa59b; font-size:8px; font-weight:900; }.pg-result-lineup>div { display:flex; gap:5px; }.pg-result-lineup i { width:43px; height:43px; position:relative; display:grid; place-items:center; border:1px solid rgba(255,255,255,.15); border-radius:9px; background:rgba(255,255,255,.05); font-style:normal; }.pg-result-lineup i.fainted { opacity:.35; filter:grayscale(1); }.pg-result-lineup img { width:38px; height:38px; object-fit:contain; }.pg-result-lineup i>b { position:absolute; right:2px; bottom:1px; color:#dcd5c2; font-size:6px; }.pg-result-report>footer { padding:14px 28px; display:flex; align-items:center; justify-content:space-between; gap:14px; background:rgba(255,255,255,.04); }.pg-result-report>footer>span { color:#99958c; font-size:8px; }

.pg-nav-entry { cursor:pointer; }
.pg-nav-active { color:#d79f00!important; font-weight:900!important; }

/* training field */
.pg-training-hero { min-height:150px; padding:26px 30px; display:flex; align-items:center; justify-content:space-between; gap:24px; border-radius:18px; color:#fff; background:radial-gradient(circle at 82% 24%,rgba(100,224,198,.22),transparent 32%),linear-gradient(125deg,#172b3b,#285469); }
.pg-training-hero span { color:#8fe7d5; font-size:9px; font-weight:950; letter-spacing:.17em; }.pg-training-hero h2 { margin:7px 0; font-size:27px; }.pg-training-hero p { max-width:560px; margin:0; color:#d7e7eb; font-size:10px; line-height:1.7; }
.pg-training-hero>b { flex:0 0 auto; padding:13px 16px; text-align:center; border:1px solid rgba(143,231,213,.4); border-radius:13px; color:#93ead8; background:rgba(3,17,25,.22); font-size:16px; }.pg-training-hero>b small { display:block; margin-top:3px; color:#d8e8eb; font-size:7px; }
.pg-training-modes { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; margin-top:14px; }.pg-training-mode { min-height:145px; position:relative; padding:18px; text-align:left; border:1px solid #dde4eb; border-radius:15px; color:#344055; background:#fff; cursor:pointer; transition:.17s ease; }.pg-training-mode:hover,.pg-training-mode.active { transform:translateY(-2px); border-color:#39a989; box-shadow:0 10px 25px rgba(29,72,68,.1); }.pg-training-mode.active { background:linear-gradient(145deg,#fbfffe,#e5faf4); }.pg-training-mode span,.pg-training-mode strong,.pg-training-mode small { display:block; }.pg-training-mode span { color:#268e72; font-size:8px; font-weight:950; letter-spacing:.12em; }.pg-training-mode strong { margin-top:12px; font-size:19px; }.pg-training-mode small { max-width:390px; margin-top:7px; color:#7f8b9d; font-size:9px; line-height:1.6; }.pg-training-mode>i { position:absolute; right:16px; top:16px; color:#258d71; font-size:8px; font-style:normal; font-weight:900; }
.pg-training-size { margin:14px 0; padding:12px 14px; display:flex; align-items:center; gap:8px; border:1px solid #e0e6ed; border-radius:13px; background:#f8fafc; }.pg-training-size>span { margin-right:auto; color:#566176; font-size:10px; font-weight:900; }
.pg-training-search { margin-bottom:14px; padding:14px; display:grid; grid-template-columns:minmax(220px,1fr) 130px auto; align-items:end; gap:10px; border:1px solid #dfe6ed; border-radius:14px; background:#f8fafc; }.pg-training-search label span { display:block; margin-bottom:5px; color:#667287; font-size:8px; font-weight:900; }.pg-training-search input { width:100%; box-sizing:border-box; padding:10px 11px; border:1px solid #d8e0e8; border-radius:9px; color:#344055; background:#fff; outline:none; }.pg-training-search input:focus { border-color:#34a688; box-shadow:0 0 0 3px rgba(52,166,136,.12); }
.pg-training-enemy-list { display:flex; flex-direction:column; gap:10px; }.pg-training-enemy { position:relative; border:1px solid #dfe5ec; border-radius:14px; background:#fff; }.pg-training-enemy:hover,.pg-training-enemy:focus-within { z-index:20; }.pg-training-enemy>header { padding:10px 13px; display:flex; align-items:center; gap:10px; border-bottom:1px solid #edf1f4; border-radius:14px 14px 0 0; background:linear-gradient(90deg,#f6fbfa,#fff); }.pg-training-enemy>header>img,.pg-training-enemy>header>i { width:58px; height:58px; display:grid; place-items:center; object-fit:contain; border-radius:12px; background:#eef5f3; font-style:normal; }.pg-training-enemy>header>span { min-width:0; flex:1; }.pg-training-enemy>header strong,.pg-training-enemy>header small { display:block; }.pg-training-enemy>header strong { font-size:13px; }.pg-training-enemy>header small { margin:2px 0 4px; color:#8490a1; font-size:8px; }.pg-training-enemy>header>button { width:29px; height:29px; border:0; border-radius:50%; color:#a0585f; background:#fff0f1; cursor:pointer; }
.pg-training-enemy-moves { padding:10px; display:grid; grid-template-columns:repeat(4,1fr); gap:7px; }.pg-training-enemy-moves>button { min-width:0; position:relative; padding:8px; text-align:left; border:1px solid #e2e7ed; border-radius:9px; color:#4d596d; background:#fafbfd; cursor:pointer; }.pg-training-enemy-moves>button:hover,.pg-training-enemy-moves>button:focus-visible { z-index:25; border-color:#49b297; background:#f5fffc; }.pg-training-enemy-moves>button.selected { color:#246e5d; border-color:#49b297; background:#eaf9f5; box-shadow:inset 0 0 0 1px #7bcbb6; }.pg-training-enemy-moves>button>strong,.pg-training-enemy-moves>button>small { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }.pg-training-enemy-moves>button>strong { font-size:9px; }.pg-training-enemy-moves>button>strong em { margin-left:4px; padding:1px 3px; border-radius:4px; color:#966d00; background:#fff0b7; font-size:5px; font-style:normal; vertical-align:1px; }.pg-training-enemy-moves>button>small { margin-top:3px; color:#8792a3; font-size:7px; }.pg-training-enemy-moves>button>.pg-move-tooltip { width:260px; max-width:calc(100vw - 52px); left:50%; bottom:calc(100% + 7px); padding:9px 11px; box-sizing:border-box; transform:translateX(-50%); white-space:normal; }.pg-training-enemy-moves>button:hover>.pg-move-tooltip,.pg-training-enemy-moves>button:focus-visible>.pg-move-tooltip { display:block; }.pg-training-enemy>footer { padding:7px 12px; border-radius:0 0 14px 14px; color:#8490a1; background:#fafbfd; font-size:8px; }
.pg-player-move-card { margin-top:12px; }.pg-player-slot { padding:5px 8px; border-radius:8px; color:#267a65; background:#e3f7f1; font-size:8px; white-space:nowrap; }.pg-player-loadout-footer { display:flex; align-items:center; justify-content:space-between; gap:12px; }.pg-player-loadout-footer>span { font-weight:700; }
.pg-manual-back { margin-top:10px; }.pg-training-result-stats { max-width:760px; margin:16px auto; padding:0 28px; display:grid; grid-template-columns:repeat(6,1fr); gap:7px; }.pg-training-result-stats>span { padding:9px 5px; text-align:center; border:1px solid rgba(239,226,190,.14); border-radius:9px; background:rgba(255,255,255,.04); }.pg-training-result-stats b,.pg-training-result-stats small { display:block; }.pg-training-result-stats b { color:#eed890; font-size:19px; }.pg-training-result-stats small { margin-top:3px; color:#aaa69d; font-size:7px; }
.pg-manual-side { margin:0 2px; font-style:normal; font-weight:950; }.pg-manual-side.player { color:#dc3f4d; }.pg-manual-side.opponent { color:#287bd7; }
.pg-training-event-summary { max-width:704px; margin:0 auto 16px; padding:12px 14px; display:grid; grid-template-columns:repeat(2,1fr); gap:5px 12px; border:1px solid rgba(239,226,190,.13); border-radius:11px; background:rgba(255,255,255,.035); }.pg-training-event-summary>span { grid-column:1/-1; margin-bottom:3px; color:#d6bc69; font-size:8px; font-weight:900; letter-spacing:.12em; }.pg-training-event-summary p { margin:0; overflow:hidden; color:#aaa69f; font-size:7px; text-overflow:ellipsis; white-space:nowrap; }

@keyframes pg-page-in { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
@keyframes pg-spin { to { transform:rotate(360deg); } }
@keyframes pg-float { 0%,100% { transform:translateX(-50%) translateY(0); } 50% { transform:translateX(-50%) translateY(-7px); } }
@keyframes pg-hp-drop { from { width:var(--hp-before); } to { width:var(--hp-after); } }
@keyframes pg-recall { to { opacity:0; transform:translateX(-50%) scale(.12); filter:brightness(3) drop-shadow(0 0 14px #fff); } }
@keyframes pg-send-out { from { opacity:0; transform:translateX(-50%) scale(.15); filter:brightness(3); } to { opacity:1; transform:translateX(-50%) scale(1); } }
@keyframes pg-lunge-left { 50% { transform:translateX(-65%) translateY(8px) scale(1.06); } }
@keyframes pg-lunge-right { 50% { transform:translateX(-35%) translateY(-8px) scale(1.06); } }
@keyframes pg-hit { 0%,100% { transform:translateX(-50%); filter:drop-shadow(0 24px 14px rgba(27,37,48,.28)); } 25% { transform:translateX(-55%); filter:brightness(2) drop-shadow(0 0 16px #fff); } 75% { transform:translateX(-45%); } }
@keyframes pg-faint { to { opacity:0; transform:translateX(-50%) translateY(80px); filter:grayscale(1); } }
@keyframes pg-map-pulse { 0%,100% { box-shadow:0 5px 14px rgba(16,28,43,.42),0 0 0 0 rgba(255,220,82,.5); } 50% { box-shadow:0 5px 14px rgba(16,28,43,.42),0 0 0 11px rgba(255,220,82,0); } }
@media (max-width:800px) {
  .pg-body { padding:18px; }
  .pg-gym-intro { grid-template-columns:1fr; }
  .pg-gym-opponent { min-height:220px; }
  .pg-rule-picker { align-items:flex-start; flex-direction:column; }
  .pg-rule-options { width:100%; }
  .pg-rule { flex:1; min-width:0; }
  .pg-loadout { grid-template-columns:1fr; }
  .pg-loadout-pokemon { min-height:360px; }
  .pg-battle-console { grid-template-columns:1fr; }
  .pg-arena { height:540px; }
  .pg-status-opponent,.pg-status-player { width:calc(100% - 34px); left:17px; right:auto; }
  .pg-status-opponent { top:14px; }
  .pg-status-player { bottom:14px; }
  .pg-arena-pokemon.opponent { right:4px; top:100px; }
  .pg-arena-pokemon.player { left:0; bottom:76px; }
  .pg-battle-sprite { width:205px; height:205px; }
  .pg-hub-nav { margin:-18px -18px 18px; padding:0 12px; overflow-x:auto; }
  .pg-hub-nav>span { display:none; }
  .pg-difficulty-bar { align-items:stretch; flex-direction:column; }
  .pg-difficulty-bar>div:last-child { overflow-x:auto; }
  .pg-gym-road { grid-template-columns:1fr; }
  .pg-gym-detail>img { opacity:.35; }
  .pg-adventure-setup { grid-template-columns:1fr; }
  .pg-route-strip { grid-template-columns:repeat(4,1fr); }
  .pg-sub-nav { margin:-18px -18px 18px; padding:0 12px; }.pg-sub-nav small { display:none; }
  .pg-league-home { min-height:790px; margin:-18px -18px -30px; }.pg-home-copy { left:6%; top:7%; }.pg-home-profile { display:none; }.pg-home-menu { grid-template-columns:repeat(2,1fr); }
  .pg-settings-grid { grid-template-columns:1fr; }.pg-settings-card { min-height:140px; }
  .pg-history-score-breakdown { grid-template-columns:repeat(3,1fr); }.pg-snapshot-team { grid-template-columns:1fr; }
  .pg-result-teams { grid-template-columns:1fr; }.pg-result-lineup>div { flex-wrap:wrap; }
  .pg-achievement-awards>div { grid-template-columns:1fr; }
  .pg-training-enemy-moves { grid-template-columns:repeat(2,1fr); }.pg-training-result-stats { grid-template-columns:repeat(3,1fr); }
}
@media (max-width:540px) {
  .pg-header { padding:18px; }
  .pg-title { font-size:23px; }
  .pg-gym-copy { padding:26px 22px; }
  .pg-gym-copy h2 { font-size:27px; }
  .pg-moves,.pg-command-grid { grid-template-columns:1fr; }
  .pg-loadout-footer,.pg-section-heading,.pg-team-footer { align-items:flex-start; flex-direction:column; }
  .pg-rule-options { flex-direction:column; }
  .pg-rule { width:100%; }
  .pg-team-overview { align-items:flex-start; flex-direction:column; }
  .pg-team-strip.opponent { align-self:flex-end; }
  .pg-switch-grid { grid-template-columns:1fr; }
  .pg-arena-pokemon { width:230px; }
  .pg-arena-pokemon.opponent { right:-18px; }
  .pg-arena-pokemon.player { left:-18px; }
  .pg-result-grid { grid-template-columns:1fr; }
  .pg-hub-nav button { padding:0 9px; white-space:nowrap; }
  .pg-hub-hero { align-items:flex-start; flex-direction:column; padding:24px; }
  .pg-hub-hero>b { font-size:44px; text-align:left; }
  .pg-gym-card>img { width:72px; height:72px; }
  .pg-gym-detail { padding:25px; }
  .pg-gym-detail>img { width:230px; height:230px; }
  .pg-adventure-roster { grid-template-columns:1fr; }
  .pg-stats-board { grid-template-columns:repeat(2,1fr); }
  .pg-home-copy h2 { font-size:27px; }.pg-home-menu { left:5%; right:5%; grid-template-columns:1fr; }.pg-home-entry.history { grid-column:auto; }.pg-league-home { min-height:900px; background-position:44% center; }
  .pg-map-scene { min-width:700px; }.pg-map-fallback { display:grid; gap:6px; margin-top:12px; }.pg-map-fallback button { display:flex; align-items:center; gap:9px; padding:9px 11px; text-align:left; border:1px solid #e0e5ec; border-radius:10px; color:#344055; background:#fff; }.pg-map-fallback button:disabled { opacity:.45; }.pg-map-fallback button>b { color:#b48700; }.pg-map-fallback button>span { flex:1; }.pg-map-fallback strong,.pg-map-fallback small { display:block; }.pg-map-fallback small { margin-top:2px; color:#8b95a6; font-size:8px; }.pg-map-fallback button>i { font-style:normal; }
  .pg-history-score-breakdown { grid-template-columns:repeat(2,1fr); }.pg-history-row>i { display:none; }
  .pg-result-report>header,.pg-result-report>footer { align-items:flex-start; flex-direction:column; }.pg-result-seal { text-align:left; }.pg-result-ledger { padding:0 18px; }.pg-result-teams { margin:4px 18px 18px; }
  .pg-training-hero { align-items:flex-start; flex-direction:column; }.pg-training-modes { grid-template-columns:1fr; }.pg-training-search { grid-template-columns:1fr; }.pg-training-enemy-moves { grid-template-columns:1fr; }.pg-training-result-stats { padding:0 18px; grid-template-columns:repeat(2,1fr); }.pg-training-event-summary { margin:0 18px 16px; grid-template-columns:1fr; }.pg-training-event-summary>span { grid-column:auto; }
}

/* 0.7 light interface refresh */
#pg-root {
  --pg-primary:#3b82f6;
  --pg-primary-hover:#2563eb;
  --pg-primary-soft:#edf5ff;
  --pg-success:#27b88a;
  --pg-success-soft:#eafaf4;
  --pg-danger:#e65b65;
  --pg-danger-soft:#fff0f1;
  --pg-canvas:#f5f8fc;
  --pg-surface:#fff;
  --pg-border:#dfe7f0;
  --pg-text:#203047;
  --pg-muted:#7c8aa0;
  --pg-shadow:0 6px 18px rgba(38,74,117,.07);
  color:var(--pg-text);
}
.pg-panel { overflow:hidden; color:var(--pg-text); background:var(--pg-canvas); border-color:var(--pg-border); }
.pg-header { min-height:86px; padding:18px 26px; color:var(--pg-text); background:#fff; border-bottom:1px solid var(--pg-border); overflow:visible; }
.pg-header:after { display:none; }
.pg-eyebrow { color:var(--pg-primary); font-size:9px; }
.pg-title { margin-top:3px; font-size:24px; letter-spacing:.02em; }
.pg-subtitle { margin-top:5px; color:var(--pg-muted); }
.pg-close { color:#53647c; border-color:var(--pg-border); background:#f8fafc; backdrop-filter:none; box-shadow:none; }
.pg-close:hover { color:var(--pg-primary-hover); border-color:#b9d3fa; background:var(--pg-primary-soft); }
.pg-body { background:var(--pg-canvas); }
.pg-muted { color:var(--pg-muted); }
.pg-button { color:#44536a; border-color:var(--pg-border); background:#fff; box-shadow:none; }
.pg-button:hover { color:var(--pg-primary-hover); border-color:#a9caf9; background:var(--pg-primary-soft); }
.pg-button.primary { color:#fff; border-color:var(--pg-primary); background:var(--pg-primary); box-shadow:0 5px 13px rgba(59,130,246,.18); }
.pg-button.primary:hover { color:#fff; border-color:var(--pg-primary-hover); background:var(--pg-primary-hover); }
.pg-button:focus-visible,.pg-home-entry:focus-visible,.pg-map-node:focus-visible,.pg-rule:focus-visible,.pg-choice:focus-visible,.pg-card:focus-visible { outline:3px solid rgba(59,130,246,.25); outline-offset:2px; }
.pg-loading:before { border-color:#dce6f2; border-top-color:var(--pg-primary); }
.pg-section-heading span,.pg-battle-top>div:first-child span,.pg-command-heading span,.pg-switch-title span,.pg-nav-active { color:var(--pg-primary)!important; }
.pg-section-heading h3 { color:var(--pg-text); }
.pg-section-heading p { color:var(--pg-muted); line-height:1.6; }
.pg-sub-nav,.pg-hub-nav { border-color:var(--pg-border); background:#fff; }
.pg-sub-nav button { color:#5b6b82; border-color:var(--pg-border); background:#f8fafc; }
.pg-sub-nav button:hover { color:var(--pg-primary-hover); border-color:#b9d3fa; background:var(--pg-primary-soft); }
.pg-sub-nav strong { color:var(--pg-text); }
.pg-hub-nav button.active:after { background:var(--pg-primary); }

/* cards, selection states and shared light heroes */
.pg-card,.pg-rule-picker,.pg-team-footer,.pg-archive,.pg-adventure-fighter,.pg-bracket-match,.pg-stats-board>div,.pg-history-row,.pg-training-mode,.pg-training-enemy,.pg-settings-card { border-color:var(--pg-border); box-shadow:none; }
.pg-card:hover,.pg-card.selected,.pg-rule.active,.pg-choice.active,.pg-adventure-fighter.selected,.pg-settings-card.active,.pg-training-mode.active,.pg-training-enemy-moves>button.selected { color:var(--pg-text); border-color:#8dbbf8; background:var(--pg-primary-soft); box-shadow:inset 0 0 0 1px rgba(59,130,246,.12); }
.pg-card:hover,.pg-settings-card:hover:not(:disabled),.pg-training-mode:hover { transform:translateY(-2px); box-shadow:var(--pg-shadow); }
.pg-selection-order,.pg-move.selected i { color:#fff; background:var(--pg-primary); box-shadow:none; }
.pg-preparation-progress>span.active { color:var(--pg-primary-hover); border-color:#9fc5f8; background:var(--pg-primary-soft); }
.pg-preparation-progress>span.active b { color:var(--pg-text); }
.pg-preparation-progress>span.done { color:#168363; border-color:#92dac3; background:var(--pg-success-soft); }
.pg-move:hover,.pg-move.selected,.pg-command:hover,.pg-switch-choice:hover { border-color:#91bcf7; background:var(--pg-primary-soft); box-shadow:none; }
.pg-move-type,.pg-command-type { color:var(--pg-primary-hover); background:var(--pg-primary-soft); }
.pg-choice.active { color:var(--pg-primary-hover); }
.pg-bracket-match.player { border-color:#83b5f6; box-shadow:0 0 0 2px #e6f1ff; }
.pg-gym-intro,.pg-hub-hero,.pg-settings-hero,.pg-training-hero,.pg-gym-detail { color:var(--pg-text); border:1px solid var(--pg-border); background:var(--pg-primary-soft); box-shadow:none; }
.pg-hub-hero.adventure { background:#ecfaf6; }
.pg-hub-hero.tournament { background:#f5f0ff; }
.pg-training-hero { background:#ecfaf8; }
.pg-settings-hero { background:#f0f5ff; }
.pg-gym-intro p,.pg-hub-hero p,.pg-settings-hero p,.pg-training-hero p,.pg-gym-detail p,.pg-gym-opponent small { color:var(--pg-muted); }
.pg-kicker,.pg-hub-hero span,.pg-settings-hero>span,.pg-training-hero span,.pg-gym-detail>div>span { color:var(--pg-primary); }
.pg-hub-hero>b,.pg-settings-card>i { color:var(--pg-primary); }
.pg-hub-hero>b small { color:var(--pg-muted); }
.pg-gym-rules span,.pg-training-hero>b { color:#52657d; border-color:var(--pg-border); background:#fff; }
.pg-training-hero>b { color:#16836a; border-color:#b7e5d8; }
.pg-training-hero>b small { color:var(--pg-muted); }
.pg-settings-card span,.pg-team-preview header span,.pg-adventure-fighter>i { color:var(--pg-primary); }
.pg-difficulty-bar button.active,.pg-route-strip span.active { color:#fff; border-color:var(--pg-primary); background:var(--pg-primary); }
.pg-route-strip span.done { color:#14775c; border-color:#9ddbc9; background:#e8f8f2; }
.pg-gym-opponent { background:rgba(255,255,255,.56); }
.pg-gym-opponent>div:last-child { color:var(--pg-text); border-color:var(--pg-border); background:rgba(255,255,255,.92); backdrop-filter:none; }
.pg-gym-emblem { color:var(--pg-primary)!important; border-color:#bdd6fa!important; background:#fff!important; }
.pg-gym-detail { background:color-mix(in srgb,var(--gym-accent) 10%,#fff); }
.pg-gym-detail .pg-rule { background:#fff; }
.pg-locked-feature { background:#fff; }
.pg-stats-board strong { color:var(--pg-primary); }
.pg-run-summary.completed,.pg-run-summary.champion { color:#187b5e; background:var(--pg-success-soft); }

/* home: normal document flow, three main cards and three utility cards */
.pg-league-home { min-height:0; margin:0; padding:0; color:var(--pg-text); background:none; isolation:auto; overflow:visible; }
.pg-home-welcome { min-height:150px; padding:24px 26px; display:flex; align-items:center; justify-content:space-between; gap:24px; border:1px solid var(--pg-border); border-radius:18px; background:#fff; box-shadow:none; }
.pg-home-copy { position:static; max-width:520px; text-shadow:none; }
.pg-home-copy>span { color:var(--pg-primary); font-size:9px; }
.pg-home-copy h2 { margin:7px 0 8px; color:var(--pg-text); font-size:28px; }
.pg-home-copy p { margin:0; color:var(--pg-muted); font-size:11px; line-height:1.7; }
.pg-home-stats { flex:0 0 auto; display:grid; grid-template-columns:repeat(3,minmax(90px,1fr)); gap:8px; }
.pg-home-stats>span { min-width:95px; padding:12px; border:1px solid var(--pg-border); border-radius:12px; background:#f8fafc; }
.pg-home-stats small,.pg-home-stats strong { display:block; }
.pg-home-stats small { color:var(--pg-muted); font-size:7px; }
.pg-home-stats strong { overflow:hidden; margin-top:4px; color:var(--pg-text); font-size:13px; text-overflow:ellipsis; white-space:nowrap; }
.pg-home-section-title { margin:22px 2px 10px; display:flex; align-items:baseline; justify-content:space-between; }
.pg-home-section-title span { color:var(--pg-text); font-size:13px; font-weight:900; }
.pg-home-section-title small { color:var(--pg-muted); font-size:8px; }
.pg-home-section-title.tools { margin-top:17px; }
.pg-home-menu,.pg-home-tools { position:static; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }
.pg-home-entry { min-width:0; min-height:132px; padding:16px; display:grid; grid-template-columns:44px minmax(0,1fr); grid-template-rows:1fr auto; gap:9px 12px; color:var(--pg-text); border:1px solid var(--pg-border); border-radius:15px; background:#fff; box-shadow:none; backdrop-filter:none; overflow:visible; }
.pg-home-entry:before { width:4px; height:auto; inset:12px auto 12px 0; border-radius:0 4px 4px 0; background:var(--pg-primary); }
.pg-home-entry.adventure:before { background:var(--pg-success); }.pg-home-entry.tournament:before { background:#8b75d7; }.pg-home-entry.training:before { background:#38b7aa; }.pg-home-entry.difficulty:before { background:#6b9ce8; }.pg-home-entry.history:before { background:#8b98aa; }
.pg-home-entry:hover { transform:translateY(-2px); color:var(--pg-text); border-color:#a9caf9; background:#fff; box-shadow:var(--pg-shadow); }
.pg-home-entry>i { grid-row:1/3; width:44px; height:44px; color:var(--pg-primary); border:0; border-radius:12px; background:var(--pg-primary-soft); }
.pg-home-entry.adventure>i { color:#148361; background:var(--pg-success-soft); }.pg-home-entry.tournament>i { color:#765dc0; background:#f3efff; }
.pg-home-entry>span { align-self:center; }.pg-home-entry strong { font-size:14px; }.pg-home-entry small { margin-top:5px; color:var(--pg-muted); font-size:8px; white-space:normal; line-height:1.45; }
.pg-home-entry>b { grid-column:2; align-self:end; color:var(--pg-primary); font-size:8px; }.pg-home-entry>b span { margin-left:3px; }
.pg-home-entry.utility { min-height:84px; grid-template-columns:38px minmax(0,1fr) auto; grid-template-rows:1fr; align-items:center; }
.pg-home-entry.utility>i { grid-row:auto; width:38px; height:38px; font-size:14px; }.pg-home-entry.utility>b { grid-column:auto; align-self:center; }.pg-home-entry.utility>span { align-self:center; }

/* responsive map without horizontal overflow */
.pg-map-shell { width:100%; overflow:visible; }
.pg-map-scene { width:100%; min-width:0; aspect-ratio:1000/562; overflow:hidden; border-color:var(--pg-border); border-radius:16px; box-shadow:var(--pg-shadow); }
.pg-map-node { min-width:clamp(30px,4.5vw,42px); min-height:clamp(30px,4.5vw,42px); }
.pg-map-node>i { width:clamp(31px,4.6vw,41px); height:clamp(31px,4.6vw,41px); border-width:2px; }
.pg-map-node>span { min-width:clamp(86px,14vw,120px); top:clamp(35px,5vw,45px); padding:clamp(5px,.8vw,7px) clamp(6px,1vw,9px); }
.pg-map-node strong { font-size:clamp(7px,1.05vw,10px); }.pg-map-node small { font-size:clamp(5px,.8vw,7px); }
.pg-map-node.edge-right>span { left:auto; right:-14px; transform:none; }
.pg-map-node.edge-bottom>span { top:auto; bottom:clamp(35px,5vw,45px); }
.pg-map-node.current>i { background:var(--pg-primary); }.pg-map-node.cleared>i { color:#fff; background:var(--pg-success); }
.pg-map-legend { right:9px; bottom:8px; border-color:var(--pg-border); background:rgba(255,255,255,.94); backdrop-filter:none; }
.pg-map-legend i.current { background:var(--pg-primary); }.pg-map-legend i.cleared { background:var(--pg-success); }

/* light battle report */
.pg-result-report { min-height:0; color:var(--pg-text); border:1px solid var(--pg-border); border-radius:18px; background:#fff; box-shadow:var(--pg-shadow); }
.pg-result-report>header { padding:22px 26px; color:var(--pg-text); border-bottom:1px solid #dbe8f7; background:var(--pg-primary-soft); }
.pg-result-report.victory>header { border-left:5px solid var(--pg-success); }.pg-result-report.defeat>header { border-left:5px solid var(--pg-danger); background:var(--pg-danger-soft); }
.pg-result-report>header span { color:var(--pg-success); font-size:8px; }.pg-result-report.defeat>header span { color:var(--pg-danger); }
.pg-result-report>header h2 { margin:5px 0; color:var(--pg-text); font:900 25px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif; }
.pg-result-report>header p { color:var(--pg-muted); }
.pg-result-seal small { color:var(--pg-muted); }.pg-result-seal strong { color:var(--pg-primary); font:950 48px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; text-shadow:none; }
.pg-result-ledger { max-width:none; margin:0; padding:16px 26px; display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:8px; }
.pg-result-ledger-row { min-width:0; padding:11px; display:block; border:1px solid var(--pg-border); border-radius:11px; background:#f8fafc; }
.pg-result-ledger-row span strong { color:var(--pg-text); font:800 10px -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif; }.pg-result-ledger-row span small { overflow:hidden; color:var(--pg-muted); font-size:7px; text-overflow:ellipsis; white-space:nowrap; }
.pg-result-ledger-row>b { display:block; margin-top:8px; color:var(--pg-primary); font:900 20px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
.pg-achievement-awards { grid-column:1/-1; margin:5px 0 0; padding:12px; border:1px solid #cfe0f8; border-radius:12px; background:#f5f9ff; }
.pg-achievement-awards>header span { color:var(--pg-primary); }.pg-achievement-awards>header b { color:#58749b; }
.pg-achievement-awards article { border-color:#dce8f7; background:#fff; }.pg-achievement-awards article>i { color:#fff; background:var(--pg-primary); box-shadow:none; }.pg-achievement-awards article strong { color:var(--pg-text); }.pg-achievement-awards article small { color:var(--pg-muted); }.pg-achievement-awards article>b { color:var(--pg-primary); }
.pg-result-total { grid-column:1/-1; margin-top:4px; padding:12px 2px 4px; border-top:2px solid #cbdcf3; }
.pg-result-total span { color:var(--pg-text); font:900 17px -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif; }.pg-result-total span small { display:block; margin-top:3px; color:var(--pg-muted); font-size:8px; font-weight:500; }.pg-result-total strong { color:var(--pg-primary); font:950 32px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
.pg-result-teams { margin:0 26px 18px; border-color:var(--pg-border); background:#f8fafc; }.pg-result-lineup>span { color:#637188; }.pg-result-lineup i { border-color:var(--pg-border); background:#fff; }.pg-result-lineup i>b { color:#64748b; }
.pg-result-report>footer { padding:13px 26px; border-top:1px solid var(--pg-border); background:#fff; }.pg-result-report>footer>span { color:var(--pg-muted); }
.pg-training-result-stats { max-width:none; margin:0 26px 14px; padding:0; }.pg-training-result-stats>span { border-color:var(--pg-border); background:#f8fafc; }.pg-training-result-stats b { color:var(--pg-primary); }.pg-training-result-stats small { color:var(--pg-muted); }
.pg-training-event-summary { max-width:none; margin:0 26px 16px; border-color:var(--pg-border); background:#f8fafc; }.pg-training-event-summary>span { color:var(--pg-primary); }.pg-training-event-summary p { color:var(--pg-muted); }

/* light history detail */
.pg-history-entry.expanded { border-color:#a9caf9; box-shadow:var(--pg-shadow); }.pg-history-row>b { color:var(--pg-primary); }
.pg-history-detail-head { position:relative; padding:14px 16px; color:var(--pg-text); border:1px solid var(--pg-border); border-left:5px solid var(--pg-primary); background:#fff; }
.pg-history-detail-head.win { border-left-color:var(--pg-success); }.pg-history-detail-head.loss { border-left-color:var(--pg-danger); }
.pg-history-detail-head>div>span { color:var(--pg-success); }.pg-history-detail-head.loss>div>span { color:var(--pg-danger); }
.pg-history-detail-head>div>strong { color:var(--pg-text); }.pg-history-detail-head>div>small { color:var(--pg-muted); }.pg-history-detail-head>b { color:var(--pg-primary); }.pg-history-detail-head>b small { color:var(--pg-muted); }
.pg-history-score-breakdown>span { border-color:var(--pg-border); background:#f8fafc; }.pg-history-score-breakdown strong { color:var(--pg-primary); }
.pg-achievement-awards.history { border-color:#cfe0f8; background:#f5f9ff; }.pg-achievement-awards.history>header span,.pg-achievement-awards.history>header b,.pg-achievement-awards.history article>b { color:var(--pg-primary); }.pg-achievement-awards.history article { border-color:#dce8f7; background:#fff; }.pg-achievement-awards.history article>i { background:var(--pg-primary); }.pg-achievement-awards.history article strong { color:var(--pg-text); }

@media (max-width:800px) {
  .pg-home-welcome { align-items:flex-start; flex-direction:column; }
  .pg-home-stats { width:100%; }
  .pg-result-ledger { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .pg-result-ledger-row:nth-child(4),.pg-result-ledger-row:nth-child(5) { grid-column:auto; }
}
@media (max-width:720px) {
  .pg-home-menu,.pg-home-tools { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .pg-home-entry { min-height:112px; }
  .pg-map-legend { font-size:6px; }
}
@media (max-width:640px) {
  .pg-map-shell { display:none; }
  .pg-map-fallback { display:grid; gap:7px; margin-top:10px; }
  .pg-map-fallback button { display:flex; align-items:center; gap:9px; padding:10px 11px; text-align:left; color:var(--pg-text); border:1px solid var(--pg-border); border-radius:10px; background:#fff; }
  .pg-map-fallback button:disabled { opacity:.48; }.pg-map-fallback button>b { color:var(--pg-primary); }.pg-map-fallback button>span { flex:1; }.pg-map-fallback strong,.pg-map-fallback small { display:block; }.pg-map-fallback small { margin-top:2px; color:var(--pg-muted); font-size:8px; }.pg-map-fallback button>i { font-style:normal; }
  .pg-result-ledger { grid-template-columns:repeat(2,minmax(0,1fr)); padding:14px 18px; }.pg-achievement-awards,.pg-result-total { grid-column:1/-1; }
  .pg-result-teams,.pg-training-result-stats,.pg-training-event-summary { margin-left:18px; margin-right:18px; }
}
@media (max-width:540px) {
  .pg-header { min-height:78px; padding:15px 17px; }.pg-title { font-size:20px; }.pg-close { padding:8px 10px; }
  .pg-league-home { margin:0; min-height:0; }.pg-home-welcome { padding:18px; }.pg-home-copy h2 { font-size:24px; }
  .pg-home-stats { grid-template-columns:1fr; }.pg-home-stats>span { min-width:0; }
  .pg-home-menu,.pg-home-tools { grid-template-columns:1fr; }.pg-home-entry,.pg-home-entry.utility { min-height:82px; grid-template-columns:40px minmax(0,1fr) auto; grid-template-rows:1fr; align-items:center; }.pg-home-entry>i { grid-row:auto; width:40px; height:40px; }.pg-home-entry>b { grid-column:auto; align-self:center; }
  .pg-result-report>header,.pg-result-report>footer { align-items:center; flex-direction:row; }.pg-result-seal { text-align:right; }.pg-result-ledger { padding:12px; }.pg-result-teams,.pg-training-result-stats,.pg-training-event-summary { margin-left:12px; margin-right:12px; }.pg-result-report>footer { align-items:flex-start; flex-direction:column; }
  .pg-achievement-awards>div { grid-template-columns:1fr; }
}
`;
