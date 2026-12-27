// Desenha no Three.js o mesmo modelo exportado do renderizador em Go: texturas em canvas, sombra e contorno.
const SMOOTH = 3; // amostras por lado de cada pixel, como no Go
const TILE = 104; // unidades do mundo que uma textura cobre

function hash(a, b) {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Desenha a textura em cinza: a cor vem do material. */
function paintTexture(kind) {
  const size = 416;
  const zoom = size / TILE;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const cell = (x, y, w, h, tone) => {
    const shade = Math.round(255 * tone);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x * zoom, y * zoom, w * zoom, h * zoom);
  };
  ctx.fillStyle = "#555";
  ctx.fillRect(0, 0, size, size);
  const rows = { stone: [26, 13, 1.4], brick: [13, 6.5, 1], tile: [13, 13, 0.8], tileRound: [13, 13, 0.8], wood: [10.4, 104, 0.9] }[kind];
  if (rows) {
    const [w, h, gap] = rows;
    for (let row = 0; row < TILE / h; row++) for (let column = -1; column <= TILE / w; column++) {
      const x = column * w + (kind === "wood" ? 0 : (row % 2) * w / 2);
      const tone = 0.68 + 0.26 * hash((column + TILE / w) % (TILE / w), row + kind.length * 9);
      cell(x + gap / 2, row * h + gap / 2, w - gap, h - gap, tone);
      if (kind.startsWith("tile")) { // telha: mais clara na ponta de baixo
        const fade = ctx.createLinearGradient(0, row * h * zoom, 0, (row + 1) * h * zoom);
        fade.addColorStop(0, "#0008");
        fade.addColorStop(1, "#fff3");
        ctx.fillStyle = fade;
        ctx.fillRect(x * zoom, row * h * zoom, w * zoom, h * zoom);
      }
    }
  } else cell(0, 0, TILE, TILE, 0.85);
  const grain = kind === "wood" || kind === "beam";
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = hash(i, 1) > 0.5 ? "#ffffff12" : "#00000018";
    ctx.fillRect(hash(i, 2) * size, hash(i, 3) * size, grain ? 2 : 5, grain ? 60 : 5);
  }
  return canvas;
}

function convexFaces(planes, V) {
  const faces = planes.map(() => []);
  const near = (a, b) => a.distanceTo(b) < 1e-3;
  for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) for (let k = j + 1; k < planes.length; k++) {
    const [a, b, c] = [planes[i], planes[j], planes[k]];
    const bc = b.n.clone().cross(c.n);
    const det = a.n.dot(bc);
    if (Math.abs(det) < 1e-7) continue;
    const point = bc.multiplyScalar(a.d).add(c.n.clone().cross(a.n).multiplyScalar(b.d)).add(a.n.clone().cross(b.n).multiplyScalar(c.d)).divideScalar(det);
    if (planes.some((p) => p.n.dot(point) > p.d + 1e-3)) continue;
    for (const f of [i, j, k]) if (!faces[f].some((q) => near(q, point))) faces[f].push(point);
  }
  return faces.map((points, f) => {
    if (points.length < 3) return [];
    const n = planes[f].n;
    const center = points.reduce((sum, p) => sum.add(p), new V()).divideScalar(points.length);
    const u = points[0].clone().sub(center).normalize();
    const v = n.clone().cross(u);
    return points.sort((a, b) => Math.atan2(a.clone().sub(center).dot(v), a.clone().sub(center).dot(u)) - Math.atan2(b.clone().sub(center).dot(v), b.clone().sub(center).dot(u)));
  });
}

export default (name) => async function build(THREE, { width, height, renderer }) {
  const data = await (await fetch(`/cenas/comparacao/${name}.json`)).json();
  const { Vector3 } = THREE;
  const vec = ({ X, Y, Z }) => new Vector3(X, Y, Z);
  const flip = (v) => new Vector3(-v.x, v.y, v.z); // o Go usa o eixo x espelhado
  const textures = {};
  const textureOf = (kind) => (textures[kind] ??= (() => {
    const t = new THREE.CanvasTexture(paintTexture(kind));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  })());

  const triangles = (prim) => {
    const list = [];
    const S = vec(prim.S);
    const uvOf = (p, n) => {
      if (prim.K === 2 && Math.abs(n.z) < 0.7) return [Math.atan2(p.y, p.x) * S.x, p.z];
      const [a, b, c] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      return c >= a && c >= b ? [p.x, p.y] : b >= a ? [p.x, p.z] : [p.y, p.z];
    };
    const push = (points, normals) => list.push(points.map((p, i) => ({ p, n: normals[i], uv: uvOf(p, normals[i]) })));
    if (prim.K === 0) {
      const planes = prim.Clip.map((c) => ({ n: vec(c.N), d: c.D }));
      convexFaces(planes, Vector3).forEach((face, f) => {
        for (let i = 1; i + 1 < face.length; i++) push([face[0], face[i], face[i + 1]], [planes[f].n, planes[f].n, planes[f].n]);
      });
      return list;
    }
    const base = prim.K === 1 ? new THREE.SphereGeometry(1, 24, 16) : new THREE.CylinderGeometry(prim.R1, 1, 1, 40).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    const flat = base.toNonIndexed();
    const at = flat.getAttribute("position");
    const normal = flat.getAttribute("normal");
    for (let i = 0; i < at.count; i += 3) {
      const three = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(at, i + k).multiply(S));
      push(three, [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(normal, i + k).divide(S).normalize()));
    }
    return list;
  };

  const scene = new THREE.Scene();
  const ids = new THREE.Scene();
  renderer.localClippingEnabled = true;
  for (const prim of data.prims) {
    const [o, a, b, c] = prim.F.map(vec);
    const turn = (v) => a.clone().multiplyScalar(v.x).addScaledVector(b, v.y).addScaledVector(c, v.z);
    const handed = Math.sign(a.clone().cross(b).dot(c));
    const [position, normals, uv] = [[], [], []];
    for (const corners of triangles(prim)) {
      const [p, q, r] = corners.map((corner) => corner.p);
      // Espelhar x inverte o lado da frente: a ordem certa é a que fica contrária à normal antes de espelhar.
      if (q.clone().sub(p).cross(r.clone().sub(p)).dot(corners[0].n) * handed > 0) corners.reverse();
      for (const corner of corners) {
      position.push(...flip(turn(corner.p).add(o)));
      normals.push(...flip(turn(corner.n)));
      uv.push(corner.uv[0] / TILE, 1 - corner.uv[1] / TILE);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const color = new THREE.Color().setRGB(prim.Col.X, prim.Col.Y, prim.Col.Z);
    const glowing = prim.Em.X + prim.Em.Y + prim.Em.Z > 0.05;
    const texture = glowing ? null : textureOf(prim.Mat || "plain");
    if (texture) color.multiplyScalar(1.6); // a textura cinza escurece a cor média
    const clippingPlanes = prim.K === 0 ? [] : (prim.Clip ?? []).map((plane) => {
      const n = turn(vec(plane.N));
      return new THREE.Plane(flip(n).negate(), plane.D + n.dot(o));
    });
    const metal = prim.Mat === "metal";
    const material = new THREE.MeshStandardMaterial({
      color, map: texture, bumpMap: texture, bumpScale: 2, side: THREE.DoubleSide, clippingPlanes,
      roughness: metal ? 0.4 : 0.9, metalness: metal ? 0.35 : 0,
      emissive: glowing ? new THREE.Color().setRGB(prim.Em.X, prim.Em.Y, prim.Em.Z) : 0,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = !glowing;
    scene.add(mesh);
    const tag = (prim.ID * 73) % 251;
    ids.add(new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { tag: { value: (tag + 2) / 255 } },
      vertexShader: "varying float d;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);d=gl_Position.z*.5+.5;}",
      fragmentShader: "uniform float tag;varying float d;void main(){gl_FragColor=vec4(tag,d,0.,1.);}",
    })));
  }

  // mesma câmera do Go
  const el = data.el * Math.PI / 180;
  const [halfW, halfH] = [width / 2 / data.scale, height / 2 / data.scale];
  const camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 3000);
  const target = new Vector3(-(data.ox + halfW), (data.oy + halfH) / Math.sin(el), 0);
  camera.up.set(0, 0, 1);
  camera.position.copy(target).add(new Vector3(0, Math.cos(el), Math.sin(el)).multiplyScalar(1500));
  camera.lookAt(target);

  const sun = new THREE.DirectionalLight(new THREE.Color().setRGB(1.32, 1.2, 0.98), 3.1);
  sun.position.copy(flip(vec(data.sun)).multiplyScalar(900));
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 10, far: 2000 });
  const sky = new THREE.HemisphereLight("#b8c4dc", "#6a5a40", 1.5);
  sky.position.set(0, 0, 1);
  scene.add(sun, sky);
  for (const lamp of data.lights) {
    const light = new THREE.PointLight(new THREE.Color().setRGB(lamp.Col.X, lamp.Col.Y, lamp.Col.Z), 5, lamp.R, 0.6);
    light.position.copy(flip(vec(lamp.P)));
    scene.add(light);
  }

  function draw() {
    const colors = new THREE.WebGLRenderTarget(width * SMOOTH, height * SMOOTH, { type: THREE.HalfFloatType, samples: 4 });
    const tags = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(colors);
    renderer.render(scene, camera);
    renderer.setRenderTarget(tags);
    renderer.render(ids, camera);
    renderer.setRenderTarget(null);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { colors: { value: colors.texture }, tags: { value: tags.texture }, size: { value: new THREE.Vector2(width, height) } },
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `uniform sampler2D colors,tags;uniform vec2 size;
        void main(){
          vec4 c=vec4(0.);
          for(int i=0;i<9;i++)c+=texture2D(colors,(floor(gl_FragCoord.xy)+(vec2(mod(float(i),3.),floor(float(i)/3.))+.5)/3.)/size)/9.;
          vec4 me=texture2D(tags,gl_FragCoord.xy/size);float line=0.;
          for(int i=0;i<4;i++){
            vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
            vec4 it=texture2D(tags,(gl_FragCoord.xy+o)/size);
            if(it.a<.5||it.g-me.g>.0023)line=1.;
            else if(abs(it.r-me.r)>.002&&it.g-me.g>-.0002)line=max(line,.75);
          }
          c.rgb/=max(c.a,.001);
          if(me.a>.5)c.rgb=mix(c.rgb,vec3(.002,.003,.005),line*.8);
          c.rgb=sqrt(max(c.rgb,0.));
          gl_FragColor=vec4(c.rgb*c.a,c.a);
        }`,
    }));
    renderer.render(new THREE.Scene().add(quad), new THREE.Camera());
  }
  return { scene, camera, draw };
};
