export function Room({ index }: { index: number }) {
  const focus = [
    "picture",
    "window",
    "desk",
    "clock",
    "bag",
    "chair",
    "desk",
    "plant",
  ][index];
  const mark = (id: string) => (focus === id ? "selected" : "");
  return (
    <figure className="room-scene">
      <svg
        role="img"
        aria-label="Слева картина, посередине стол, справа окно и растение. Часы над столом, сумка под столом, стул перед столом."
        viewBox="0 0 350 170"
        stroke="#795678"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <rect width="350" height="170" fill="#fff2df" stroke="none" />
        <path fill="#ebd6cd" d="M0 131H350V170H0Z" stroke="none" />
        <ellipse
          cx="170"
          cy="149"
          rx="98"
          ry="15"
          fill="#d8beeb"
          stroke="none"
        />
        <g className={mark("picture")}>
          <rect x="21" y="39" width="69" height="56" rx="4" fill="#f8bd97" />
          <path fill="#d4ecfc" d="M27 45H84V89H27Z" />
          <circle cx="69" cy="58" r="7" fill="#ffd969" stroke="none" />
          <path d="M28 78L44 58L62 79L73 68L83 80V88H28Z" fill="#94cfbf" />
        </g>
        <g className={mark("window")}>
          <rect x="250" y="19" width="75" height="72" rx="4" fill="#fff" />
          <rect x="256" y="25" width="63" height="59" fill="#c1e6ff" />
          <path
            d="M257 71Q272 54 290 71T318 67V83H257Z"
            fill="#b1dec6"
            stroke="none"
          />
          <path d="M287 25V84M256 52H319M245 92H330" />
        </g>
        <g className={mark("clock")}>
          <circle cx="172" cy="36" r="21" fill="#ffaabe" />
          <circle cx="172" cy="36" r="16" fill="#fff" />
          <path d="M172 24V36L181 40" fill="none" />
        </g>
        <g className={mark("desk")} fill="#ecad81">
          <rect x="115" y="92" width="9" height="52" rx="2" />
          <rect x="221" y="92" width="9" height="52" rx="2" />
          <rect x="105" y="83" width="135" height="13" rx="4" fill="#ffce94" />
        </g>
        <g className={mark("bag")}>
          <path d="M189 120Q197 100 205 120" fill="none" />
          <rect x="181" y="116" width="32" height="27" rx="7" fill="#f698b2" />
          <rect x="187" y="126" width="20" height="11" rx="4" fill="#ffdbd6" />
        </g>
        <g className={mark("chair")} fill="#a7dacf">
          <path d="M133 109V157M169 109V157M134 136H169" strokeWidth="5" />
          <rect x="128" y="101" width="46" height="26" rx="8" />
          <rect x="128" y="131" width="46" height="9" rx="4" />
        </g>
        <g className={mark("plant")} fill="#8dcfb2">
          <path d="M309 117Q273 111 282 91Q306 94 309 117Q303 83 328 72Q340 99 309 117Z" />
          <path d="M291 115H327L322 144H297Z" fill="#f8ad80" />
        </g>
      </svg>
      <figcaption>
        Смотрим со своей стороны. Подсвечен предмет, который нужно описать.
      </figcaption>
    </figure>
  );
}
