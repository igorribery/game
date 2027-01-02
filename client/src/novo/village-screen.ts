// Tela da vila: desenha o mapa e recebe toque, clique e teclado. As regras de andar ficam em village.ts.
import { WAND_IDS, type ClassId, type WandId } from "../../../shared/catalog.js";
import { phaseOf } from "../../../shared/buildings.js";
import type { Ruler } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { currentHour, daylight } from "./daylight.js";
import { byId, onAction, paint } from "./dom.js";
import { art } from "./icons.js";
import { Painter, type SizeFor } from "./painter.js";
import { PLACES } from "./places.js";
import { cellOf, sceneFileOf, sheetOf } from "./sheets.js";
import { PLACE_IDS, samePhases, type Phases, type PlaceId, type Village } from "./village.js";
import { busyAt } from "./workshop.js";
import { COVERS, LIGHTS, MAP, NIGHT_LIGHTS, PLACE_SPOTS, SPARKLES, TRAINING_SPOTS, type Box } from "./village-data.js";

export interface VillageScreen {
  /** `still`: só o desenho parado do mapa, sem nenhum quadro de animação. */
  show(view: GameView, still: boolean): void;
  hide(): void;
}

export const phasesOf = ({ buildings }: Pick<GameView, "buildings">): Phases => Object.fromEntries(PLACE_IDS.map((id) => [id, phaseOf(buildings[id])])) as Phases;
const fileFor = (id: PlaceId, phase: number): string => `vila/predio-${id}-${phase}.webp`;

const PHONE = 700;
/** No computador a vila cabe inteira; no celular o mapa fica maior e a câmera segue o herói. Nunca mostra além da borda. */
/** Maior passo de um quadro e intervalo entre as olhadas para a porta mais perto, em segundos. */
const MAX_FRAME = 0.05;
const ENTRANCE_EVERY = 0.15;
const viewSize: SizeFor = (space, room) => {
  const zoom = Math.max(space / MAP.width, room / MAP.height, space < PHONE ? 0.75 : 0);
  return [Math.min(MAP.width, Math.ceil(space / zoom)), Math.min(MAP.height, Math.ceil(room / zoom))];
};
const KEYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};
const FOLDER = "vila/";
const WALK_FRAME = 2;
const WALK_FRAMES = 6;
/** Quadros da corrida por segundo: a volta inteira cobre uns 90 pontos, e o pé quase não escorrega. */
const WALK_FPS = 14;
/** Segundos entre dois golpes de quem treina, e quanto dura cada um. */
const DRILL = { every: 1.5, blow: 0.8 };
const HERO_SHADOW = 40;
const CAMERA_LIFT = 30;
/** Espaço mínimo entre a placa de um prédio e a borda da tela, em pixels. */
const SIGN_MARGIN = { x: 90, y: 46 };
/** Sombras de nuvem: posição, raio e velocidade. */
const CLOUDS = [[200, 260, 330, 13], [900, 620, 420, 9], [1500, 180, 300, 16]] as const;
const FIREFLIES = 26;
/** Lado de cada desenho em varinhas-maestrias.webp. */
const WAND_CELL = 64;
const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

/** `calm` respeita quem pede menos movimento: sem fumaça, sem luz tremendo e câmera direta. */
export function createVillageScreen(village: Village, calm: boolean, open: (place: PlaceId) => void): VillageScreen {
  const canvas = byId<HTMLCanvasElement>("village-map");
  const enter = byId<HTMLButtonElement>("enter");
  const signs = byId("signs");
  const stage = canvas.parentElement!;
  paint(signs, PLACE_IDS.map((id) => `<button class="sign" data-key="sign-${id}" data-do="walk" data-place="${id}">${art(PLACES[id].icon)}${PLACES[id].name} <b data-level></b></button>`).join(""));
  const signOf = Object.fromEntries(PLACE_IDS.map((id, i) => [id, signs.children[i]])) as Record<PlaceId, HTMLElement>;
  /** Pixels da página para cada ponto do mapa. */
  let zoom = 1;
  let checkedAt = -9;
  const painter = new Painter(canvas, viewSize, FOLDER, 1);
  const held = new Set<string>();
  const camera = { x: MAP.start[0], y: MAP.start[1] };
  let listening: AbortController | null = null;
  let still = false;
  let phases: Phases = {} as Phases;
  /** O chão com os prédios, e o que cobre o boneco. Montados uma vez por mudança de fase. */
  let layers: { ground: ImageBitmap; front: ImageBitmap } | null = null;
  /** Falta montar de novo. O desenho antigo fica na tela até as imagens novas chegarem. */
  let stale = true;
  let me: Ruler["look"] = "king";
  let training: { cls: ClassId; wand: WandId | null }[] = [];
  let now = 0;
  /** Quando a corrida em andamento começou. */
  let runningSince: number | null = null;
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

  const spotOf = (id: PlaceId) => PLACE_SPOTS[id].phases[phases[id]];

  /** Junta o mapa e os seis prédios. Nulo enquanto falta alguma imagem. */
  function buildLayers(): typeof layers {
    const base = painter.ready(`${FOLDER}mapa.jpg`), cover = painter.ready(`${FOLDER}frente.webp`);
    const buildings = PLACE_IDS.map((id) => ({ image: painter.ready(fileFor(id, phases[id])), at: spotOf(id).at }));
    if (!base || !cover || buildings.some(({ image }) => !image)) return null;
    const layer = (below: CanvasImageSource, mode: GlobalCompositeOperation): ImageBitmap => {
      const sheet = new OffscreenCanvas(MAP.width, MAP.height);
      const paper = sheet.getContext("2d")!;
      paper.drawImage(below, 0, 0);
      paper.globalCompositeOperation = mode;
      for (const { image, at } of buildings) paper.drawImage(image!, at[0], at[1]);
      return sheet.transferToImageBitmap(); // imagem fixa: a tela não a copia de novo a cada parte desenhada
    };
    // Na frente, o prédio só tapa a parte da árvore que está atrás dele.
    return { ground: layer(base, "source-over"), front: layer(cover, "source-atop") };
  }

  /** Redesenha por cima do boneco o que está à frente dele. */
  function drawCover([x, y, right, bottom]: Box, left: number, top: number): void {
    const image = layers?.front;
    if (image) painter.low.drawImage(image, x, y, right - x, bottom - y, x - left, y - top, right - x, bottom - y);
  }

  function drawSmoke(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const age = (now / 4 + i / 6) % 1;
      painter.low.globalAlpha = 0.34 * (1 - age);
      painter.disc(x + Math.sin(age * 5 + i) * 7 + age * 30, y - age * 74, 4 + age * 12, "#e4e2ea");
    }
    painter.low.globalAlpha = 1;
  }

  function drawSparkle(x: number, y: number, phase: number): void {
    const strength = Math.sin(now * 1.7 + phase * 2.1);
    if (strength <= 0) return;
    const { low } = painter;
    const size = 5 * strength;
    low.globalAlpha = strength * 0.9;
    low.fillStyle = "#e8fbff";
    low.fillRect(x - size, y - 0.75, size * 2, 1.5);
    low.fillRect(x - 0.75, y - size, 1.5, size * 2);
    low.globalAlpha = 1;
  }

  function drawClouds(left: number, top: number, night: number): void {
    const span = MAP.width + 1000;
    for (const [x, y, radius, speed] of CLOUDS) {
      painter.shade(((x + (calm ? 0 : now * speed)) % span) - 500 - left, y - top, radius, "#0a1430", 0.26 * (1 - night));
    }
  }

  function drawFireflies(left: number, top: number, night: number): void {
    for (let i = 0; i < FIREFLIES; i++) {
      const x = ((i * 397) % MAP.width) + Math.sin(now * 0.5 + i) * 34;
      const y = 190 + ((i * 211) % 720) + Math.cos(now * 0.7 + i * 2) * 22;
      const strength = night * Math.max(0, Math.sin(now * 1.3 + i * 1.7));
      painter.glow(x - left, y - top, 13, "#fff08a", strength);
      if (strength > 0.3) painter.disc(x - left, y - top, 1.3, "#fffbd0");
    }
  }

  function glowAll(lights: typeof LIGHTS, strength: number, left: number, top: number): void {
    lights.forEach(([x, y, radius, color], i) => {
      const flicker = calm ? 0 : Math.sin(now * 5 + i * 1.9) * 0.08;
      painter.glow(x - left, y - top, radius, color, strength * (1 + flicker));
    });
  }

  function drawLights(left: number, top: number, night: number): void {
    const spots = PLACE_IDS.map(spotOf);
    for (const lights of [LIGHTS, ...spots.map((spot) => spot.lights)]) glowAll(lights, 0.4 + 0.5 * night, left, top);
    if (night) {
      for (const lights of [NIGHT_LIGHTS, ...spots.map((spot) => spot.nightLights)]) glowAll(lights, night, left, top);
      painter.glow(village.walker.x - left, village.walker.y - 34 - top, 80, "#ffd9a0", night * 0.4); // lanterna do rei
    }
    if (calm) return;
    for (const { smoke } of spots) smoke.forEach(([x, y]) => drawSmoke(x - left, y - top));
    SPARKLES.forEach(([x, y], i) => drawSparkle(x - left, y - top, i));
    if (night) drawFireflies(left, top, night);
  }

  function drawHero(cls: Ruler["look"], frame: number, x: number, y: number, flip: boolean): void {
    painter.sprite(`heroi-${cls}`, frame, x, y, { flip, shadow: HERO_SHADOW });
  }

  /** A arma de treino flutua sobre quem treina com ela, soltando faíscas. */
  function drawWand(id: WandId, x: number, y: number, i: number): void {
    const sheet = painter.ready("varinhas-maestrias.webp");
    const lift = calm ? 0 : Math.sin(now * 2.4 + i) * 3;
    painter.glow(x, y - 62 - lift, 26, "#ffe08a", 0.7);
    if (sheet) painter.low.drawImage(sheet, WAND_CELL, WAND_IDS.indexOf(id) * WAND_CELL, WAND_CELL, WAND_CELL, x - 12, y - 74 - lift, 24, 24);
    if (calm) return;
    for (let k = 0; k < 4; k++) {
      const age = (now * 0.8 + k / 4 + i * 0.13) % 1;
      painter.disc(x + Math.sin(k * 2.4 + i) * 14, y - 50 + age * 34, 1.2 * (1 - age) + 0.4, "#fff0b0");
    }
  }

  /** Por cima de tudo: senão o telhado do campo de treino esconde as armas. */
  function drawWands(left: number, top: number): void {
    training.forEach(({ wand }, i) => {
      const [x, y] = TRAINING_SPOTS[phases.training][i];
      if (wand) drawWand(wand, x - left, y - top, i);
    });
  }

  /** Parado, de frente. Andando, corre de lado para o último lado que virou, também quando sobe ou desce. */
  function drawMe(left: number, top: number): void {
    const { x, y, facing, moving } = village.walker;
    runningSince = moving ? (runningSince ?? now) : null;
    const step = runningSince === null ? 0 : Math.floor((now - runningSince) * WALK_FPS) % WALK_FRAMES;
    const frame = moving ? WALK_FRAME + step : !calm && now % 1.2 > 0.6 ? 1 : 0;
    drawHero(me, frame, Math.round(x - left), Math.round(y - top), facing < 0);
  }

  function drawTrainee(cls: ClassId, x: number, y: number, turn: number, flip: boolean): void {
    const time = (now + turn * 0.37) % DRILL.every;
    const pose = calm ? cellOf("idle", 0) : time < DRILL.blow ? cellOf("blow", time / DRILL.blow) : cellOf("idle", time);
    painter.cel(sceneFileOf(cls), sheetOf(cls), pose, x, y, { flip, shadow: HERO_SHADOW });
  }

  function drawPeople(left: number, top: number, above: number, below: number): void {
    training.forEach(({ cls }, i) => {
      const [x, y, flip] = TRAINING_SPOTS[phases.training][i];
      if (y <= above || y > below) return;
      drawTrainee(cls, x - left, y - top, i, flip);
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

  /** As placas são botões da página, presas ao telhado de cada prédio. Em telas grandes, a de um prédio fora da vista fica na borda. */
  function placeSigns(): void {
    const { width, height } = painter;
    const everything = width * zoom >= PHONE;
    for (const id of PLACE_IDS) {
      const [left, top, right, bottom] = spotOf(id).area;
      const sign = signOf[id];
      const visible = everything || (right > camera.x && left < camera.x + width && bottom > camera.y && top < camera.y + height);
      sign.hidden = !visible;
      if (!visible) continue;
      const x = clamp(((left + right) / 2 - camera.x) * zoom, SIGN_MARGIN.x, width * zoom - SIGN_MARGIN.x);
      const y = clamp((top - 4 - camera.y) * zoom, SIGN_MARGIN.y, height * zoom - 4);
      sign.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
    }
  }

  function draw(): void {
    const left = Math.round(camera.x);
    const top = Math.round(camera.y);
    const fresh = stale ? buildLayers() : null;
    if (fresh) {
      layers?.ground.close();
      layers?.front.close();
      [layers, stale] = [fresh, false];
    }
    if (layers) painter.low.drawImage(layers.ground, -left, -top);
    drawTarget(left, top);
    let above = -Infinity;
    for (const cover of COVERS) {
      drawPeople(left, top, above, cover[3]);
      drawCover(cover, left, top);
      above = cover[3];
    }
    drawPeople(left, top, above, Infinity);
    const { tint, night } = daylight(currentHour());
    if (night < 1) drawClouds(left, top, night);
    if (night) painter.tint(`rgb(${tint})`);
    drawLights(left, top, night);
    drawWands(left, top);
    painter.present(0, 0);
    placeSigns();
  }

  // ---------- entrada ----------
  function showEntrance(): void {
    if (!listening) return;
    const next = village.near();
    if (next === near) return;
    near = next;
    enter.hidden = !near;
    if (near) enter.textContent = `Entrar: ${PLACES[near].name}`;
    for (const id of PLACE_IDS) signOf[id].classList.toggle("near", id === near);
  }

  function worldOf(event: MouseEvent): { x: number; y: number } {
    const box = canvas.getBoundingClientRect();
    return {
      x: camera.x + ((event.clientX - box.left) / box.width) * painter.width,
      y: camera.y + ((event.clientY - box.top) / box.height) * painter.height,
    };
  }

  const placeAt = ({ x, y }: { x: number; y: number }): PlaceId | null =>
    PLACE_IDS.find((id) => {
      const [left, top, right, bottom] = spotOf(id).area;
      return x >= left && x < right && y >= top && y < bottom;
    }) ?? null;

  onAction(signs, (_action, { place }) => {
    if (still) return open(place as PlaceId);
    target = null;
    village.goTo(place as PlaceId);
  });

  function fit(): void {
    if (painter.fit()) moveCamera(0);
    zoom = canvas.clientWidth / painter.width;
    if (still) drawStill();
  }

  /** O mapa e os prédios como imagens de fundo, no mesmo lugar em que o desenho ficaria. */
  function drawStill(): void {
    const images = [...PLACE_IDS.map((id) => ({ file: fileFor(id, phases[id]), at: spotOf(id).at, width: spotOf(id).width })), { file: "vila/mapa.jpg", at: [0, 0], width: MAP.width }];
    stage.style.backgroundImage = images.map(({ file }) => `url(/assets/novo/${file})`).join(",");
    stage.style.backgroundSize = images.map(({ width }) => `${width * zoom}px`).join(",");
    stage.style.backgroundPosition = images.map(({ at }) => `${(at[0] - camera.x) * zoom}px ${(at[1] - camera.y) * zoom}px`).join(",");
    placeSigns();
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
    addEventListener("resize", fit, { signal });
    if (still) return;
    canvas.addEventListener("click", click, { signal });
    canvas.addEventListener("pointermove", (event) => { canvas.style.cursor = placeAt(worldOf(event)) ? "pointer" : "default"; }, { signal });
    enter.addEventListener("click", () => near && open(near), { signal });
    addEventListener("keydown", keyDown, { signal });
    addEventListener("keyup", (event) => { if (held.delete(event.code)) steer(); }, { signal });
    addEventListener("blur", release, { signal });
  }

  // ---------- ciclo ----------
  function play(session: AbortController, last: number): void {
    requestAnimationFrame((time) => {
      if (session !== listening) return;
      const seconds = Math.min(MAX_FRAME, Math.max(0, (time - last) / 1000));
      now += seconds;
      const arrived = village.tick(seconds);
      if (arrived) return open(arrived);
      moveCamera(seconds);
      if (now - checkedAt > ENTRANCE_EVERY) {
        checkedAt = now;
        setTimeout(showEntrance); // a página muda fora do quadro da animação
      }
      draw();
      play(session, time);
    });
  }

  function hide(): void {
    release();
    listening?.abort();
    listening = null;
  }

  return {
    show(view, nextStill) {
      const { ruler, heroes, team, activity } = view;
      const workplace = busyAt(view);
      for (const id of PLACE_IDS) {
        signOf[id].classList.toggle("working", id === workplace);
        signOf[id].querySelector("[data-level]")!.textContent = String(view.buildings[id]);
        signOf[id].setAttribute("aria-label", `${PLACES[id].name}, nível ${view.buildings[id]}`);
      }
      const next = phasesOf(view);
      if (!samePhases(phases, next)) {
        stale = true;
        phases = next;
        village.setPhases(next);
      }
      me = ruler!.look;
      training = heroes.filter(({ cls }) => activity !== "idle" && (activity === "training" || !team.includes(cls))).map(({ cls, wand }) => ({ cls, wand }));
      if (still !== nextStill) hide();
      still = nextStill;
      stage.classList.toggle("still", still);
      if (!still) stage.style.backgroundImage = "";
      if (listening) return still ? drawStill() : undefined;
      near = null;
      enter.hidden = true;
      painter.fit();
      moveCamera(0);
      fit();
      listen();
      if (!still) play(listening!, performance.now());
    },
    hide,
  };
}
