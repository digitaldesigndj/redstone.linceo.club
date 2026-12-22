import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  FloorFilter,
  LightingMode,
  MansionBlueprint,
  MechanismId,
  MechanismSpec,
  Voxel,
} from '../mansion/types';
import { createMaterialLibrary } from '../mansion/materials';

export interface CameraTargetRequest {
  position: [number, number, number];
  target: [number, number, number];
  seq: number;
}

interface MansionViewportProps {
  blueprint: MansionBlueprint;
  floorFilter: FloorFilter;
  xrayMode: boolean;
  lightingMode: LightingMode;
  openMechanisms: Record<MechanismId, boolean>;
  cameraRequest: CameraTargetRequest | null;
}

// Module-scope reusable math objects to avoid GC pressure inside animation frames
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function isLayerVisible(layer: Voxel['layer'], filter: FloorFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'basement') return layer === 'basement';
  if (filter === 'ground') return layer === 'basement' || layer === 'ground' || layer === 'grounds';
  if (filter === 'second') return layer !== 'roof';
  return true;
}

interface AnimatedMechEntry {
  spec: MechanismSpec;
  group: THREE.Group;
  childMeshes: THREE.Mesh[];
  progress: number; // 0 = closed, 1 = open
  isOpen: boolean;
  center: THREE.Vector3;
  baseOffsets: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; isLeftSide: boolean }>;
}

interface StaticLayerBucket {
  mesh: THREE.InstancedMesh;
  layer: Voxel['layer'];
  visualKey: string;
  isRedstone: boolean;
  isStructural: boolean;
}

export const MansionViewport: React.FC<MansionViewportProps> = ({
  blueprint,
  floorFilter,
  xrayMode,
  lightingMode,
  openMechanisms,
  cameraRequest,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced with latest React props so Three.js scene stays mounted without teardown
  const stateRef = useRef({
    floorFilter,
    xrayMode,
    lightingMode,
    openMechanisms,
  });
  stateRef.current = { floorFilter, xrayMode, lightingMode, openMechanisms };

  const sceneApiRef = useRef<{
    rebuildVoxels: (bp: MansionBlueprint) => void;
    applyFilters: () => void;
    applyLighting: () => void;
    focusCamera: (pos: [number, number, number], target: [number, number, number]) => void;
    wake: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131720');
    scene.fog = new THREE.FogExp2('#131720', 0.0085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      260
    );
    camera.position.set(28, 22, 34);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 5.5, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxDistance = 110;
    controls.minDistance = 8;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    // Balanced 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xb9d0f2, 0x3a2e28, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(30, 46, 28);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -28;
      keyLight.shadow.camera.right = 28;
      keyLight.shadow.camera.top = 28;
      keyLight.shadow.camera.bottom = -28;
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 110;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7ca2d6, 0.85);
    rimLight.position.set(-28, 24, -26);
    scene.add(rimLight);

    // Subtle redstone hearth interior bounce light
    const interiorLight = new THREE.PointLight(0xff4d3b, 18, 28, 1.5);
    interiorLight.position.set(0, 5, 0);
    scene.add(interiorLight);

    // Extended subtle terrain disc so the mansion sits grounded in an open atmospheric world
    const groundGeo = new THREE.CircleGeometry(140, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#19202b',
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundPlane = new THREE.Mesh(groundGeo, groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -1.52;
    groundPlane.receiveShadow = !isSoftwareGl;
    scene.add(groundPlane);

    // Subtle architectural coordinate grid on the ground apron
    const grid = new THREE.GridHelper(110, 55, 0x3b4456, 0x222834);
    grid.position.y = -1.5;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.35;
    scene.add(grid);

    // Mansion voxel container
    const mansionRoot = new THREE.Group();
    scene.add(mansionRoot);

    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const matLib = createMaterialLibrary(renderer.capabilities.getMaxAnisotropy());

    let staticBuckets: StaticLayerBucket[] = [];
    let mechEntries: AnimatedMechEntry[] = [];
    let camTransitionActive = false;

    const clearMansion = () => {
      for (const b of staticBuckets) {
        mansionRoot.remove(b.mesh);
        b.mesh.dispose();
      }
      staticBuckets = [];

      for (const m of mechEntries) {
        mansionRoot.remove(m.group);
      }
      mechEntries = [];
    };

    const applyLighting = () => {
      const mode = stateRef.current.lightingMode;
      if (mode === 'day') {
        scene.background = new THREE.Color('#1c2432');
        (scene.fog as THREE.FogExp2).color.set('#1c2432');
        (scene.fog as THREE.FogExp2).density = 0.0075;
        groundMat.color.set('#232c3b');
        hemiLight.color.set(0xd9e8ff);
        hemiLight.groundColor.set(0x473a32);
        hemiLight.intensity = 1.15;
        keyLight.color.set(0xfff4e0);
        keyLight.intensity = 2.4;
        rimLight.intensity = 0.9;
        interiorLight.intensity = 14;
        renderer.toneMappingExposure = 1.12;
      } else {
        scene.background = new THREE.Color('#0c0f15');
        (scene.fog as THREE.FogExp2).color.set('#0c0f15');
        (scene.fog as THREE.FogExp2).density = 0.011;
        groundMat.color.set('#11161f');
        hemiLight.color.set(0x4f6894);
        hemiLight.groundColor.set(0x21181c);
        hemiLight.intensity = 0.55;
        keyLight.color.set(0xd6a47c);
        keyLight.intensity = 1.15;
        rimLight.intensity = 0.65;
        interiorLight.intensity = 34;
        renderer.toneMappingExposure = 1.02;
      }
    };

    const applyFilters = () => {
      const { floorFilter: filter, xrayMode: xray } = stateRef.current;
      // Show subtle ground disc except when isolating basement
      groundPlane.visible = filter !== 'basement';
      grid.visible = filter !== 'basement';

      for (const b of staticBuckets) {
        const visible = isLayerVisible(b.layer, filter);
        b.mesh.visible = visible;
        if (!visible) continue;

        const bundle = matLib.getBundle(b.visualKey);
        if (xray && !b.isRedstone && b.isStructural) {
          b.mesh.material = bundle.xrayStructural;
          b.mesh.castShadow = false;
        } else {
          b.mesh.material = bundle.normal;
          b.mesh.castShadow = !isSoftwareGl && !bundle.isGlass;
        }
      }

      for (const m of mechEntries) {
        m.group.visible = isLayerVisible(m.spec.floor, filter);
      }
    };

    const rebuildVoxels = (bp: MansionBlueprint) => {
      clearMansion();

      // Group static voxels by (layer + visualKey) for minimal draw calls via InstancedMesh
      const buckets = new Map<string, { layer: Voxel['layer']; visualKey: string; isRedstone: boolean; isStructural: boolean; items: Voxel[] }>();
      const mechVoxels = new Map<MechanismId, Voxel[]>();

      for (const v of bp.voxels) {
        if (v.mechanismId) {
          let list = mechVoxels.get(v.mechanismId);
          if (!list) {
            list = [];
            mechVoxels.set(v.mechanismId, list);
          }
          list.push(v);
          continue;
        }

        const key = `${v.layer}|${v.visualKey}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = {
            layer: v.layer,
            visualKey: v.visualKey,
            isRedstone: Boolean(v.isRedstone),
            isStructural: Boolean(v.isStructural),
            items: [],
          };
          buckets.set(key, bucket);
        }
        bucket.items.push(v);
      }

      buckets.forEach((b) => {
        const bundle = matLib.getBundle(b.visualKey);
        const mesh = new THREE.InstancedMesh(unitBoxGeo, bundle.normal, b.items.length);
        mesh.receiveShadow = !isSoftwareGl;
        mesh.castShadow = !isSoftwareGl && !bundle.isGlass;

        for (let i = 0; i < b.items.length; i++) {
          const v = b.items[i];
          const ox = v.offset ? v.offset[0] : 0;
          const oy = v.offset ? v.offset[1] : 0;
          const oz = v.offset ? v.offset[2] : 0;
          const sx = v.scale ? v.scale[0] : 1;
          const sy = v.scale ? v.scale[1] : 1;
          const sz = v.scale ? v.scale[2] : 1;

          _vec3.set(v.x + ox, v.y + oy, v.z + oz);
          _scale.set(sx, sy, sz);
          _mat4.compose(_vec3, _quat, _scale);
          mesh.setMatrixAt(i, _mat4);
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();

        mansionRoot.add(mesh);
        staticBuckets.push({
          mesh,
          layer: b.layer,
          visualKey: b.visualKey,
          isRedstone: b.isRedstone,
          isStructural: b.isStructural,
        });
      });

      // Build animated mechanism groups
      for (const spec of bp.mechanisms) {
        const list = mechVoxels.get(spec.id) ?? [];
        const group = new THREE.Group();
        const centerX = (spec.region.x1 + spec.region.x2) / 2;
        const centerY = (spec.region.y1 + spec.region.y2) / 2;
        const centerZ = (spec.region.z1 + spec.region.z2) / 2;

        const baseOffsets: AnimatedMechEntry['baseOffsets'] = [];
        const childMeshes: THREE.Mesh[] = [];

        for (const v of list) {
          const bundle = matLib.getBundle(v.visualKey);
          const m = new THREE.Mesh(unitBoxGeo, bundle.normal);
          const ox = v.offset ? v.offset[0] : 0;
          const oy = v.offset ? v.offset[1] : 0;
          const oz = v.offset ? v.offset[2] : 0;
          const sx = v.scale ? v.scale[0] : 1;
          const sy = v.scale ? v.scale[1] : 1;
          const sz = v.scale ? v.scale[2] : 1;

          m.position.set(v.x + ox, v.y + oy, v.z + oz);
          m.scale.set(sx, sy, sz);
          m.castShadow = !isSoftwareGl;
          m.receiveShadow = !isSoftwareGl;
          group.add(m);
          childMeshes.push(m);
          baseOffsets.push({
            mesh: m,
            baseX: v.x + ox,
            baseY: v.y + oy,
            baseZ: v.z + oz,
            isLeftSide: v.x < centerX,
          });
        }

        mansionRoot.add(group);
        const isOpen = Boolean(stateRef.current.openMechanisms[spec.id]);
        mechEntries.push({
          spec,
          group,
          childMeshes,
          progress: isOpen ? 1 : 0,
          isOpen,
          center: new THREE.Vector3(centerX, centerY, centerZ),
          baseOffsets,
        });
      }

      applyFilters();
      applyMechanismTransforms(1);
    };

    const applyMechanismTransforms = (dt: number): boolean => {
      let anyAnimating = false;
      for (const entry of mechEntries) {
        const target = stateRef.current.openMechanisms[entry.spec.id] ? 1 : 0;
        const diff = Math.abs(entry.progress - target);
        if (diff > 0.004) {
          entry.progress = isSoftwareGl
            ? target
            : THREE.MathUtils.damp(entry.progress, target, 8.5, dt);
          if (Math.abs(entry.progress - target) > 0.004) {
            anyAnimating = true;
          } else {
            entry.progress = target;
          }
        } else {
          entry.progress = target;
        }

        const p = entry.progress;
        const [ax, ay, az] = entry.spec.animationOffset;

        for (const item of entry.baseOffsets) {
          if (entry.spec.animationType === 'split_x') {
            const dir = item.isLeftSide ? -1 : 1;
            item.mesh.position.set(item.baseX + dir * ax * p, item.baseY, item.baseZ);
            item.mesh.rotation.set(0, 0, 0);
          } else if (entry.spec.animationType === 'trapdoor_drop') {
            // Hinge down vertically along edge
            item.mesh.rotation.set(p * (Math.PI * 0.48), 0, 0);
            item.mesh.position.set(item.baseX, item.baseY - p * 0.42, item.baseZ - p * 0.42);
          } else {
            item.mesh.position.set(item.baseX + ax * p, item.baseY + ay * p, item.baseZ + az * p);
            item.mesh.rotation.set(0, 0, 0);
          }
        }
      }
      return anyAnimating;
    };

    // On-demand coalesced rendering loop (software WebGL safe via fenceSync)
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const mechMoving = applyMechanismTransforms(dt);
        let camMoving = false;
        if (camTransitionActive) {
          camera.position.lerp(_camGoalPos, isSoftwareGl ? 1 : 1 - Math.exp(-6.5 * dt));
          controls.target.lerp(_camGoalTarget, isSoftwareGl ? 1 : 1 - Math.exp(-6.5 * dt));
          if (
            camera.position.distanceTo(_camGoalPos) < 0.12 &&
            controls.target.distanceTo(_camGoalTarget) < 0.12
          ) {
            camera.position.copy(_camGoalPos);
            controls.target.copy(_camGoalTarget);
            camTransitionActive = false;
          } else {
            camMoving = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || mechMoving || camMoving) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const cancelTransition = () => {
      camTransitionActive = false;
    };
    controls.addEventListener('start', cancelTransition);
    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    // Build initial scene
    applyLighting();
    rebuildVoxels(blueprint);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    sceneApiRef.current = {
      rebuildVoxels: (bp) => {
        rebuildVoxels(bp);
        requestRender();
      },
      applyFilters: () => {
        applyFilters();
        requestRender();
      },
      applyLighting: () => {
        applyLighting();
        requestRender();
      },
      focusCamera: (pos, target) => {
        _camGoalPos.set(pos[0], pos[1], pos[2]);
        _camGoalTarget.set(target[0], target[1], target[2]);
        camTransitionActive = true;
        requestRender();
      },
      wake: () => {
        requestRender();
      },
    };

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelTransition);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      clearMansion();
      unitBoxGeo.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      matLib.disposeAll();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
    // Intentionally run once on mount; prop updates sync via sceneApiRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // React prop synchronizations without tearing down the WebGL canvas
  useEffect(() => {
    sceneApiRef.current?.rebuildVoxels(blueprint);
  }, [blueprint]);

  useEffect(() => {
    sceneApiRef.current?.applyFilters();
  }, [floorFilter, xrayMode]);

  useEffect(() => {
    sceneApiRef.current?.applyLighting();
  }, [lightingMode]);

  useEffect(() => {
    sceneApiRef.current?.wake();
  }, [openMechanisms]);

  useEffect(() => {
    if (cameraRequest) {
      sceneApiRef.current?.focusCamera(cameraRequest.position, cameraRequest.target);
    }
  }, [cameraRequest]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#101216]">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#101216]/90 text-center p-6">
          <div>
            <p className="font-display text-lg font-semibold text-white">3D Viewport Paused</p>
            <p className="text-sm text-gray-400 mt-1">WebGL context was interrupted. Reloading automatically when restored.</p>
          </div>
        </div>
      )}
    </div>
  );
};
