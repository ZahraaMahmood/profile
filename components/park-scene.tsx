"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { attractions, type AttractionId } from "@/lib/park";
import { buildPark, spawn } from "./park-model";
import { createCanvasRenderer } from "./park-canvas-renderer";

type Point = readonly [number, number];
type Props = {
  destination: { id: AttractionId | "entrance"; request: number } | null;
  paused: boolean;
  active: boolean;
  onNearby: (id: AttractionId | null) => void;
  onReady: (available: boolean) => void;
  onInteract: () => void;
};

const directions: Record<string, Point> = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};

const obstacles = [
  { x: -7.2, z: -3.6, width: 2.6, depth: 2.0 },
  { x: 6.2, z: -4.4, width: 2.35, depth: 1.9 },
  { x: 6.5, z: 4.8, width: 2.3, depth: 2.0 },
  { x: -0.6, z: 0.25, width: 1.66, depth: 1.66 },
];

const stops: Record<AttractionId | "entrance", Point> = {
  entrance: [spawn.x, spawn.z],
  backend: attractions[0].stop,
  cloud: attractions[1].stop,
  ai: attractions[2].stop,
};

const junctions: Point[] = [[-4.1, -1.8], [1.4, -1.8], [2, 2.3], [-3.1, 2.3]];

function canDrive(x: number, z: number) {
  return (x / 11.7) ** 2 + (z / 7.65) ** 2 <= 1
    && obstacles.every((item) => Math.abs(x - item.x) >= item.width || Math.abs(z - item.z) >= item.depth);
}

function clearRoute(from: Point, to: Point) {
  const samples = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.16);
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    if (!canDrive(THREE.MathUtils.lerp(from[0], to[0], t), THREE.MathUtils.lerp(from[1], to[1], t))) return false;
  }
  return true;
}

function routeTo(from: Point, to: Point) {
  const points = [from, to, ...junctions];
  const distances = points.map(() => Infinity);
  const previous = points.map(() => -1);
  const pending = new Set(points.map((_, i) => i));
  distances[0] = 0;

  while (pending.size) {
    const current = [...pending].sort((a, b) => distances[a] - distances[b])[0];
    if (current === 1 || !Number.isFinite(distances[current])) break;
    pending.delete(current);
    for (const next of pending) {
      const a = points[current];
      const b = points[next];
      const distance = distances[current] + Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (distance < distances[next] && clearRoute(a, b)) {
        previous[next] = current;
        distances[next] = distance;
      }
    }
  }

  const route: Point[] = [];
  for (let index = 1; previous[index] !== -1; index = previous[index]) route.unshift(points[index]);
  return route;
}

export default function ParkScene(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const current = useRef(props);

  useEffect(() => { current.current = props; }, [props]);

  useEffect(() => {
    const stage = container.current?.parentElement;
    const holder = container.current;
    if (!holder || !stage) return;

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight("#fff9ff", "#a9aacb", 1.65));
    const sun = new THREE.DirectionalLight("#fff1db", 2.25);
    sun.position.set(-10, 22, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -17;
    sun.shadow.camera.right = 17;
    sun.shadow.camera.top = 15;
    sun.shadow.camera.bottom = -15;
    sun.shadow.normalBias = 0.055;
    sun.shadow.bias = -0.00015;
    scene.add(sun);

    const model = buildPark(scene);
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    let webgl: THREE.WebGLRenderer | undefined;
    if (gl) {
      try {
        webgl = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
        webgl.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        webgl.shadowMap.enabled = true;
        webgl.shadowMap.type = THREE.PCFShadowMap;
        webgl.outputColorSpace = THREE.SRGBColorSpace;
      } catch {
        // A fresh canvas allows a 2D context if WebGL initialization fails.
      }
    }
    const selectedRenderer = webgl ?? createCanvasRenderer(gl ? document.createElement("canvas") : canvas, model.tram);
    if (!selectedRenderer) {
      current.current.onReady(false);
      return;
    }
    const renderer = selectedRenderer;
    holder.appendChild(renderer.domElement);

    const camera = new THREE.OrthographicCamera(-16, 16, 11, -11, 0.1, 140);
    camera.position.set(10.4, 22.7, 28);
    camera.lookAt(0, 0.8, 0);
    camera.updateMatrixWorld();

    const markers = attractions.map((attraction) => ({
      element: stage.querySelector<HTMLElement>(`[data-map-pin="${attraction.id}"]`),
      point: new THREE.Vector3(attraction.x, attraction.id === "cloud" ? 6.3 : 4.45, attraction.z),
    }));
    const tramPin = stage.querySelector<HTMLElement>("[data-tram-pin]");
    const projected = new THREE.Vector3();
    let width = 1;
    let height = 1;
    let dirty = true;

    function placeMarker(element: HTMLElement | null, point: THREE.Vector3) {
      if (!element) return;
      projected.copy(point).project(camera);
      element.style.setProperty("--pin-x", `${(projected.x + 1) * width / 2}px`);
      element.style.setProperty("--pin-y", `${(1 - projected.y) * height / 2}px`);
    }

    const resize = new ResizeObserver(([entry]) => {
      width = Math.max(1, entry.contentRect.width);
      height = Math.max(1, entry.contentRect.height);
      const aspect = width / height;
      const horizontal = Math.max(14.7, 10.1 * aspect);
      camera.left = -horizontal;
      camera.right = horizontal;
      camera.top = horizontal / aspect;
      camera.bottom = -horizontal / aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      markers.forEach(({ element, point }) => placeMarker(element, point));
      dirty = true;
    });
    resize.observe(holder);

    const pressed = new Set<string>();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const resetKeys = () => pressed.clear();

    function keydown(event: KeyboardEvent) {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !current.current.active || !stage?.contains(document.activeElement)) return;
      if (key === "Enter" && document.activeElement === stage) {
        event.preventDefault();
        current.current.onInteract();
      }
      if (!directions[key]) return;
      event.preventDefault();
      pressed.add(key);
    }

    function keyup(event: KeyboardEvent) {
      pressed.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    }

    const driveButtons = Array.from(stage.querySelectorAll<HTMLButtonElement>("[data-drive]"));
    function pointerdown(event: PointerEvent) {
      event.preventDefault();
      stage?.focus({ preventScroll: true });
      const button = event.currentTarget as HTMLButtonElement;
      button.setPointerCapture(event.pointerId);
      pressed.add(button.dataset.drive!);
    }
    function pointerup(event: PointerEvent) {
      pressed.delete((event.currentTarget as HTMLButtonElement).dataset.drive!);
    }

    for (const button of driveButtons) {
      button.addEventListener("pointerdown", pointerdown);
      button.addEventListener("lostpointercapture", pointerup);
    }
    stage.addEventListener("keydown", keydown);
    stage.addEventListener("focusout", resetKeys);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", resetKeys);

    let request = 0;
    let nearby: AttractionId | null = null;
    let route: Point[] = [];
    const direction = new THREE.Vector2();
    const position = model.tram.position;
    let frame = 0;
    let last = performance.now();
    let loss = false;
    function contextLost(event: Event) {
      event.preventDefault();
      loss = true;
      current.current.onReady(false);
    }
    function contextRestored() {
      loss = false;
      dirty = true;
      current.current.onReady(true);
    }
    renderer.domElement.addEventListener("webglcontextlost", contextLost);
    renderer.domElement.addEventListener("webglcontextrestored", contextRestored);

    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      const dt = Math.min((now - last) / 1000, 0.045);
      last = now;
      if (loss || document.hidden) return;
      const { active, paused, destination } = current.current;
      if (destination && destination.request !== request) {
        request = destination.request;
        const target = stops[destination.id];
        if (destination.id === "entrance" || motion.matches) {
          position.x = target[0];
          position.z = target[1];
          model.tram.rotation.y = -0.58;
          route = [];
          dirty = true;
        } else {
          route = routeTo([position.x, position.z], target);
        }
      }

      direction.set(0, 0);
      if (active) {
        for (const key of pressed) {
          const [x, z] = directions[key];
          direction.x += x;
          direction.y += z;
        }
      }
      let step = dt * 6.6;
      if (direction.lengthSq()) {
        route = [];
      } else if (active && route.length) {
        const [x, z] = route[0];
        direction.set(x - position.x, z - position.z);
        if (direction.length() <= step) {
          step = direction.length();
          route.shift();
        }
      }
      if (direction.lengthSq()) {
        direction.normalize();
        const x = position.x + direction.x * step;
        const z = position.z + direction.y * step;
        if (canDrive(x, position.z)) position.x = x;
        if (canDrive(position.x, z)) position.z = z;
        const heading = Math.atan2(-direction.y, direction.x);
        const angle = heading - model.tram.rotation.y;
        model.tram.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 13);
        dirty = true;
      }

      const stop = attractions.find(({ stop: [x, z] }) => Math.hypot(position.x - x, position.z - z) < 1.7)?.id ?? null;
      if (stop !== nearby) {
        nearby = stop;
        current.current.onNearby(stop);
      }

      if (webgl && !paused && !motion.matches && active) {
        model.wheel.rotation.z += dt * 0.185;
        model.pods.forEach((pod) => { pod.rotation.z = -model.wheel.rotation.z; });
        model.gear.rotation.z -= dt * 0.35;
        dirty = true;
      }

      if (dirty) {
        placeMarker(tramPin, new THREE.Vector3(position.x, 1.62, position.z));
        renderer.render(scene, camera);
        dirty = false;
      }
    }

    holder.dataset.renderer = webgl ? "webgl" : "canvas";
    current.current.onReady(true);
    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      stage.removeEventListener("keydown", keydown);
      stage.removeEventListener("focusout", resetKeys);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", resetKeys);
      for (const button of driveButtons) {
        button.removeEventListener("pointerdown", pointerdown);
        button.removeEventListener("lostpointercapture", pointerup);
      }
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry);
          materials.add(object.material);
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      sun.shadow.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="park-canvas" ref={container} aria-hidden="true" />;
}
