/* Animations of the classes renderPet marks. Inject once per document (Petto page, phone TGI Pulse). Transforms
   only, so they stay cheap; `.petto-still` on a container stops them (lists, photos). */
export const PET_CSS = `
.petto-svg { overflow: visible; }
.petto-body { transform-box: view-box; transform-origin: 100px 188px; animation: petto-breathe 2.8s ease-in-out infinite; }
.petto-eyes { transform-box: fill-box; transform-origin: center; animation: petto-blink 4.6s infinite; }
.petto-chew { transform-box: fill-box; transform-origin: center; animation: petto-chew .32s ease-in-out infinite alternate; }
.petto-z text { animation: petto-z 2.4s ease-in-out infinite; }
.petto-z text:nth-child(2) { animation-delay: 1.2s; }
.petto-stink path { animation: petto-stink 1.6s ease-in-out infinite alternate; }
.petto-bubbles circle { transform-box: fill-box; transform-origin: center; animation: petto-bubble 2.2s ease-in-out infinite; }
.petto-bubbles circle:nth-child(odd) { animation-delay: .7s; }
.petto-hearts path { transform-box: fill-box; transform-origin: center; animation: petto-heart 1.8s ease-in-out infinite; }
.petto-hearts path:nth-child(2) { animation-delay: .6s; }
.petto-tear { animation: petto-tear 2s ease-in infinite; }
.petto-twinkle { transform-box: fill-box; transform-origin: center; animation: petto-twinkle 1.6s ease-in-out infinite; }
.petto-wobble { transform-box: view-box; transform-origin: 100px 186px; animation: petto-wobble 1.4s ease-in-out infinite; }
.petto-still * { animation: none !important; }
@keyframes petto-flash { from { opacity: .9; } to { opacity: 0; } }
@keyframes petto-breathe { 0%,100% { transform: scale(1,1); } 50% { transform: scale(1.025,.975); } }
@keyframes petto-blink { 0%,92%,100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
@keyframes petto-chew { from { transform: scaleY(1); } to { transform: scaleY(.35); } }
@keyframes petto-z { 0% { opacity: 0; transform: translate(0,6px); } 30% { opacity: 1; } 100% { opacity: 0; transform: translate(6px,-10px); } }
@keyframes petto-stink { from { transform: translateY(0); opacity: .5; } to { transform: translateY(-4px); opacity: 1; } }
@keyframes petto-bubble { 0%,100% { transform: scale(1); } 50% { transform: scale(1.18); } }
@keyframes petto-heart { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-6px) scale(1.12); } }
@keyframes petto-tear { 0% { transform: translateY(0); opacity: 1; } 80% { opacity: 1; } 100% { transform: translateY(12px); opacity: 0; } }
@keyframes petto-twinkle { 0%,100% { transform: scale(.7); opacity: .6; } 50% { transform: scale(1.15); opacity: 1; } }
@keyframes petto-wobble { 0%,70%,100% { transform: rotate(0); } 78% { transform: rotate(-7deg); } 86% { transform: rotate(6deg); } 94% { transform: rotate(-3deg); } }
`;
