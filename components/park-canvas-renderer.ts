import * as THREE from "three";

const light = new THREE.Vector3(-10, 22, 12).normalize();
const normal = new THREE.Vector3();
const shadeColor = new THREE.Color();
const colors = new Map<string, readonly [number, number, number]>();

function shaded(color: THREE.Color, direction: THREE.Vector3) {
  const brightness = Math.round((0.68 + Math.max(0, direction.dot(light)) * 0.36 + (direction.y + 1) * 0.065) * 40) / 40;
  const key = `${color.getHex()}/${brightness}`;
  let value = colors.get(key);
  if (!value) {
    const hex = shadeColor.copy(color).multiplyScalar(brightness).getHex();
    value = [hex >> 16, (hex >> 8) & 255, hex & 255];
    colors.set(key, value);
  }
  return value;
}

type Surface = { image: ImageData; depth: Float32Array };

function rasterize(
  surface: Surface,
  points: Float32Array,
  a: number,
  b: number,
  c: number,
  color: THREE.Color,
  direction: THREE.Vector3,
) {
  const { image: { data, width, height }, depth } = surface;
  const ax = points[a];
  const ay = points[a + 1];
  const bx = points[b];
  const by = points[b + 1];
  const cx = points[c];
  const cy = points[c + 1];
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (area >= -0.002) return;
  const xMin = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
  const xMax = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
  const yMin = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
  const yMax = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
  if (xMin > xMax || yMin > yMax) return;

  const dzB = points[b + 2] - points[a + 2];
  const dzC = points[c + 2] - points[a + 2];
  const [r, g, blue] = shaded(color, direction);
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const dx = x + 0.5 - ax;
      const dy = y + 0.5 - ay;
      const wb = (dx * (cy - ay) - dy * (cx - ax)) / area;
      const wc = ((bx - ax) * dy - (by - ay) * dx) / area;
      if (wb < -1e-5 || wc < -1e-5 || wb + wc > 1.00001) continue;
      const distance = points[a + 2] + wb * dzB + wc * dzC;
      const index = y * width + x;
      if (distance >= depth[index]) continue;
      depth[index] = distance;
      const offset = index * 4;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = blue;
      data[offset + 3] = 255;
    }
  }
}

function renderMeshes(
  root: THREE.Object3D,
  camera: THREE.OrthographicCamera,
  surface: Surface,
  exclude?: THREE.Object3D,
) {
  const { width, height } = surface.image;
  const vertex = new THREE.Vector3();
  const view = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const transform = new THREE.Matrix4();
  const worldToNormal = new THREE.Matrix3();
  root.updateWorldMatrix(true, true);
  root.traverseVisible((object) => {
    if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.MeshStandardMaterial)) return;
    for (let ancestor: THREE.Object3D | null = object; ancestor; ancestor = ancestor.parent) {
      if (ancestor === exclude) return;
    }
    const { geometry, material, matrixWorld } = object;
    const position = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");
    const points = new Float32Array(position.count * 3);
    transform.multiplyMatrices(view, matrixWorld);
    worldToNormal.getNormalMatrix(matrixWorld);
    for (let index = 0; index < position.count; index++) {
      vertex.fromBufferAttribute(position, index).applyMatrix4(transform);
      points[index * 3] = (vertex.x + 1) * width / 2;
      points[index * 3 + 1] = (1 - vertex.y) * height / 2;
      points[index * 3 + 2] = vertex.z;
    }

    const indices = geometry.getIndex();
    const count = indices?.count ?? position.count;
    for (let index = 0; index < count; index += 3) {
      const a = indices ? indices.getX(index) : index;
      const b = indices ? indices.getX(index + 1) : index + 1;
      const c = indices ? indices.getX(index + 2) : index + 2;
      normal.set(
        normals.getX(a) + normals.getX(b) + normals.getX(c),
        normals.getY(a) + normals.getY(b) + normals.getY(c),
        normals.getZ(a) + normals.getZ(b) + normals.getZ(c),
      ).applyNormalMatrix(worldToNormal);
      rasterize(surface, points, a * 3, b * 3, c * 3, material.color, normal);
    }
  });
}

export function createCanvasRenderer(canvas: HTMLCanvasElement, tram: THREE.Group) {
  const context = canvas.getContext("2d");
  if (!context) return null;

  // Supersampling smooths edges when the canvas scales to CSS pixels.
  const ratio = 1.5;
  let backdrop: Surface | null = null;
  let frame: Surface | null = null;

  function makeSurface(width: number, height: number): Surface {
    return { image: new ImageData(width, height), depth: new Float32Array(width * height).fill(Infinity) };
  }

  return {
    domElement: canvas,
    setSize(width: number, height: number) {
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(height * ratio);
      backdrop = null;
      frame = null;
    },
    render(scene: THREE.Scene, camera: THREE.OrthographicCamera) {
      if (!backdrop || !frame) {
        backdrop = makeSurface(canvas.width, canvas.height);
        frame = makeSurface(canvas.width, canvas.height);
        renderMeshes(scene, camera, backdrop, tram);
      }
      frame.image.data.set(backdrop.image.data);
      frame.depth.set(backdrop.depth);
      renderMeshes(tram, camera, frame);
      context.putImageData(frame.image, 0, 0);
    },
    dispose() {
      backdrop = null;
      frame = null;
    },
  };
}
