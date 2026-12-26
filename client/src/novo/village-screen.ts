// Tela da vila: desenha o mapa e recebe toque, clique e teclado. As regras de andar ficam em village.ts.
import type { ClassId } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { byId } from "./dom.js";
import { Painter, SCALE, type SizeFor } from "./painter.js";
import { PLACES } from "./places.js";
import { artOf, PLACE_IDS, type PlaceId, type Village } from "./village.js";
import { ART, MAP, PLACE_SPOTS, PROPS } from "./village-data.js";

export interface VillageScreen {
  show(view: GameView): void;
  hide(): void;
}

interface Thing { art: string; x: number; y: number; place: PlaceId | null }

const viewSize: SizeFor = (space) => (space < 620 ? [250, 290] : space < 900 ? [480, 320] : [640, 300]);
const KEYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};
const FOLDER = "vila/";
const WALK_FRAME = 2;
const WALK_FRAMES = 6;
const ATTACK_FRAMES = [0, 0, 8, 9] as const;
const HERO_SHADOW = 28;
const CAMERA_LIFT = 30;
/** Onde treina quem não está caçando: boneco de palha, alvo e pátio. */
const TRAINING_SPOTS = [[866, 452, false], [1100, 470, false], [960, 486, true]] as const;

const THINGS: Thing[] = [
  ...PLACE_IDS.map((id) => ({ art: artOf(id), x: PLACE_SPOTS[id][0], y: PLACE_SPOTS[id][1], place: id })),
  ...PROPS.map(([art, x, y]) => ({ art, x, y, place: null })),
].sort((a, b) => a.y - b.y);

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

/** `calm` respeita quem pede menos movimento: sem fumaça, sem luz tremendo e câmera direta. */
export function createVillageScreen(village: Village, calm: boolean, open: (place: PlaceId) => void): VillageScreen {
  const canvas = byId<HTMLCanvasElement>("village-map");
  const enter = byId<HTMLButtonElement>("enter");
  const painter = new Painter(canvas, viewSize, FOLDER);
  const held = new Set<string>();
  const camera = { x: MAP.start[0], y: MAP.start[1] };
  let listening: AbortController | null = null;
  let me: ClassId = "warrior";
  let training: ClassId[] = [];
  let now = 0;
  let near: PlaceId | null = null;
  let target: { x: number; y: number } | null = null;

  // ---------- desenho ----------
  function moveCamera(seconds: number): void {
    const { width, height } = painter;
    const goalX = clamp(village.walker.x - width / 2, 0, MAP.width - width);
    const goalY = clamp(village.walker.y - CAMERA_LIFT - height / 2, 0, MAP.height - height);
    const part = calm || !seconds ? 1 : 1 - Math.exp(-7 * seconds);
    camera.x += (goalX - camera.x) * part;
    camera.y += (goalY - camera.y) * part;
  }

  function drawThing({ art, x, y }: Thing, left: number, top: number): void {
    const image = painter.ready(`${FOLDER}${art}.png`);
    if (!image) return;
    const { foot, smoke } = ART[art];
    const cornerX = x - foot[0] - left;
    const cornerY = y - foot[1] - top;
    if (cornerX > painter.width || cornerY > painter.height || cornerX + image.naturalWidth < 0 || cornerY + image.naturalHeight < 0) return;
    painter.low.drawImage(image, cornerX, cornerY);
    if (!calm) for (const [smokeX, smokeY] of smoke) drawSmoke(cornerX + smokeX, cornerY + smokeY);
  }

  function drawSmoke(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      const age = (now / 3.5 + i / 5) % 1;
      painter.low.globalAlpha = 0.42 * (1 - age);
      painter.disc(Math.round(x + Math.sin(age * 5 + i) * 5 + age * 12), Math.round(y - age * 46), 3 + age * 7, "#d8d4e0");
    }
    painter.low.globalAlpha = 1;
  }

  function drawFlame(x: number, y: number): void {
    const { low } = painter;
    for (const [color, width, height] of [["#d8371a", 9, 15], ["#ff9a2b", 6, 11], ["#fff3b0", 3, 6]] as const) {
      const sway = calm ? 0 : Math.sin(now * 11 + x) * 2;
      const tall = height + (calm ? 0 : Math.sin(now * 17 + x * 2) * 2);
      low.fillStyle = color;
      low.beginPath();
      low.moveTo(x - width / 2, y + 5);
      low.quadraticCurveTo(x - width / 2, y - tall / 3, x + sway, y + 5 - tall);
      low.quadraticCurveTo(x + width / 2, y - tall / 3, x + width / 2, y + 5);
      low.fill();
    }
  }

  function drawLights(left: number, top: number): void {
    for (const { art, x, y } of THINGS) {
      const { foot, lights } = ART[art];
      for (const [lightX, lightY, radius, color, fire] of lights) {
        const px = x - foot[0] + lightX - left;
        const py = y - foot[1] + lightY - top;
        if (px < -radius || py < -radius || px > painter.width + radius || py > painter.height + radius) continue;
        if (fire) drawFlame(px, py);
        const flicker = calm ? 0 : Math.sin(now * 6 + x + lightX) * 0.05;
        painter.glow(px, py, radius, color, 0.62 + flicker);
      }
    }
  }

  function drawHero(cls: ClassId, frame: number, x: number, y: number, flip: boolean): void {
    painter.sprite(`heroi-${cls}`, frame, x, y, { flip, shadow: HERO_SHADOW });
  }

  function drawMe(left: number, top: number): void {
    const { x, y, facing, moving } = village.walker;
    const frame = moving ? WALK_FRAME + (Math.floor(now * 10) % WALK_FRAMES) : !calm && now % 1.2 > 0.6 ? 1 : 0;
    drawHero(me, frame, Math.round(x - left), Math.round(y - top), facing < 0);
  }

  function drawPeople(left: number, top: number, above: number, below: number): void {
    training.forEach((cls, i) => {
      const [x, y, flip] = TRAINING_SPOTS[i];
      if (y <= above || y > below) return;
      drawHero(cls, calm ? 0 : ATTACK_FRAMES[Math.floor(now * 3 + i) % ATTACK_FRAMES.length], x - left, y - top, flip);
    });
    if (village.walker.y > above && village.walker.y <= below) drawMe(left, top);
  }

  function drawTarget(left: number, top: number): void {
    if (!target || !village.walker.moving) return;
    const { low } = painter;
    const size = 9 + (calm ? 0 : Math.sin(now * 8) * 2);
    low.strokeStyle = "#fff3b0";
    low.lineWidth = 2;
    low.beginPath();
    low.ellipse(target.x - left, target.y - top, size, size * 0.45, 0, 0, 7);
    low.stroke();
  }

  function drawNames(left: number, top: number): void {
    for (const id of PLACE_IDS) {
      const [x, y] = PLACE_SPOTS[id];
      const labelY = Math.max(22, (y - ART[artOf(id)].foot[1] - 6 - top) * SCALE);
      if (y < top || y - top > painter.height + 150) continue;
      painter.text(PLACES[id].name, (x - left) * SCALE, labelY, id === near ? 34 : 28, id === near ? "#ffe27a" : "#fff");
    }
  }

  function draw(): void {
    const left = Math.round(camera.x);
    const top = Math.round(camera.y);
    const ground = painter.ready(`${FOLDER}chao.png`);
    if (ground) painter.low.drawImage(ground, -left, -top);
    drawTarget(left, top);
    let above = -Infinity;
    for (const thing of THINGS) {
      drawPeople(left, top, above, thing.y);
      drawThing(thing, left, top);
      above = thing.y;
    }
    drawPeople(left, top, above, Infinity);
    drawLights(left, top);
    painter.present(0, 0);
    drawNames(left, top);
  }

  // ---------- entrada ----------
  function showEntrance(): void {
    const next = village.near();
    if (next === near) return;
    near = next;
    enter.hidden = !near;
    if (near) enter.textContent = `Entrar: ${PLACES[near].name}`;
  }

  function worldOf(event: MouseEvent): { x: number; y: number } {
    const box = canvas.getBoundingClientRect();
    return {
      x: camera.x + ((event.clientX - box.left) / box.width) * painter.width,
      y: camera.y + ((event.clientY - box.top) / box.height) * painter.height,
    };
  }

  /** Prédio debaixo do ponto. O mais à frente ganha. */
  function placeAt({ x, y }: { x: number; y: number }): PlaceId | null {
    for (const thing of [...THINGS].reverse()) {
      const image = thing.place && painter.ready(`${FOLDER}${thing.art}.png`);
      if (!image) continue;
      const cornerX = thing.x - ART[thing.art].foot[0];
      const cornerY = thing.y - ART[thing.art].foot[1];
      if (x >= cornerX && x < cornerX + image.naturalWidth && y >= cornerY && y < cornerY + image.naturalHeight) return thing.place;
    }
    return null;
  }

  function click(event: MouseEvent): void {
    const point = worldOf(event);
    const place = placeAt(point);
    target = place ? null : point;
    if (place) village.goTo(place);
    else village.walkTo(point.x, point.y);
  }

  function steer(): void {
    let dx = 0;
    let dy = 0;
    for (const key of held) {
      dx += KEYS[key][0];
      dy += KEYS[key][1];
    }
    village.steer(dx, dy);
  }

  function keyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;
    const onButton = document.activeElement instanceof HTMLButtonElement;
    if (near && !event.repeat && (event.code === "KeyE" || (event.code === "Enter" && !onButton))) {
      event.preventDefault();
      return open(near);
    }
    if (!KEYS[event.code]) return;
    event.preventDefault();
    held.add(event.code);
    steer();
  }

  function release(): void {
    held.clear();
    steer();
  }

  function listen(): void {
    listening = new AbortController();
    const { signal } = listening;
    canvas.addEventListener("click", click, { signal });
    canvas.addEventListener("pointermove", (event) => { canvas.style.cursor = placeAt(worldOf(event)) ? "pointer" : "default"; }, { signal });
    enter.addEventListener("click", () => near && open(near), { signal });
    addEventListener("keydown", keyDown, { signal });
    addEventListener("keyup", (event) => { if (held.delete(event.code)) steer(); }, { signal });
    addEventListener("blur", release, { signal });
    addEventListener("resize", () => { if (painter.fit()) moveCamera(0); }, { signal });
  }

  // ---------- ciclo ----------
  function play(session: AbortController, last: number): void {
    requestAnimationFrame((time) => {
      if (session !== listening) return;
      const seconds = Math.min(0.1, Math.max(0, (time - last) / 1000));
      now += seconds;
      const arrived = village.tick(seconds);
      if (arrived) return open(arrived);
      moveCamera(seconds);
      showEntrance();
      draw();
      play(session, time);
    });
  }

  return {
    show({ heroes, team }) {
      me = heroes[0].cls;
      training = heroes.filter(({ cls }) => cls !== me && !team.includes(cls)).map(({ cls }) => cls);
      if (listening) return;
      painter.fit();
      moveCamera(0);
      listen();
      play(listening!, performance.now());
    },
    hide() {
      release();
      listening?.abort();
      listening = null;
    },
  };
}
