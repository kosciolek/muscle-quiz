import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { VIEWS } from '@/data/views'

export type Backend = 'webgpu' | 'webgl'

const WEBGL_FALLBACK_KEY = 'muscle-quiz:webgl-fallback'

const COLORS = {
  dark: {
    muscle: 0xb7726a,
    context: 0x8c5d57,
    bone: 0xd8d0bf,
    highlight: 0xff7a1a,
    selected: 0x22d3ee,
  },
  light: {
    muscle: 0xc98a82,
    context: 0xa57069,
    bone: 0xe8e1d2,
    highlight: 0xff6a00,
    selected: 0x0891b2,
  },
}

interface Focus {
  target: THREE.Vector3
  position: THREE.Vector3
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3)

export class Viewer {
  canvas: HTMLCanvasElement
  backend: Backend = 'webgl'
  private renderer!: THREE.WebGPURenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(35, 1, 0.01, 20)
  private controls!: OrbitControls
  private keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
  private muscles = new Map<string, THREE.Mesh>()
  private context?: THREE.Mesh
  private bones?: THREE.Mesh
  private highlightId: string | null = null
  private highlightStyle: 'highlight' | 'selected' = 'highlight'
  private ghost = false
  private theme: 'dark' | 'light' = 'dark'
  private dirty = true
  private tween?: { from: Focus; to: Focus; start: number; dur: number }
  private lastFocus?: Focus
  private bottomInset = 0
  private ro?: ResizeObserver
  private idleSpin = false
  private pickHandler?: (id: string | null) => void
  private disposed = false
  private focusedId: string | null = null
  private userMoved = false
  private lastTick = 0
  private lastRender = 0

  private container: HTMLElement

  constructor(container: HTMLElement) {
    this.container = container
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'block size-full touch-none outline-none'
    container.appendChild(this.canvas)
  }

  async init(): Promise<Backend> {
    const params = new URLSearchParams(location.search)
    let forceWebGL =
      params.has('webgl') || !('gpu' in navigator) || (!params.has('webgpu') && localStorage.getItem(WEBGL_FALLBACK_KEY) === '1')
    try {
      await this.createRenderer(forceWebGL)
    } catch (e) {
      if (forceWebGL) throw e
      // WebGPU adapter/device unavailable → fall back to WebGL 2 on a fresh canvas.
      console.warn('WebGPU init failed, falling back to WebGL', e)
      try {
        this.renderer?.dispose()
      } catch {
        // ignore
      }
      this.replaceCanvas()
      forceWebGL = true
      await this.createRenderer(true)
    }
    if (this.disposed) {
      this.renderer.dispose()
      return 'webgl'
    }
    // three exposes the active backend; WebGPUBackend has `isWebGPUBackend`
    const b = (this.renderer as unknown as { backend: { isWebGPUBackend?: boolean } }).backend
    this.backend = b?.isWebGPUBackend ? 'webgpu' : 'webgl'

    this.scene.add(new THREE.HemisphereLight(0xfff4ec, 0x3a2a30, 1.4))
    this.camera.add(this.keyLight)
    this.keyLight.position.set(0.6, 0.8, 0.3)
    this.scene.add(this.camera)

    this.controls = new OrbitControls(this.camera, this.canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.12
    this.controls.minDistance = 0.25
    this.controls.maxDistance = 5
    this.controls.zoomSpeed = 1.1
    this.controls.rotateSpeed = 0.8
    this.controls.addEventListener('start', () => {
      this.tween = undefined
      this.idleSpin = false
      this.userMoved = true
    })
    this.controls.addEventListener('change', () => (this.dirty = true))

    this.camera.position.set(0, 1.0, 3.6)
    this.controls.target.set(0, 0.95, 0)

    this.setupPicking()
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(this.container)
    this.resize()
    this.renderer.setAnimationLoop((t) => this.tick(t))
    return this.backend
  }

  async load(url: string, onProgress?: (p: number) => void) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const gltf = await loader.loadAsync(url, (e) => {
      if (e.total) onProgress?.(e.loaded / e.total)
    })
    if (this.disposed) return
    const root = gltf.scene
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const name = mesh.name || mesh.parent?.name || ''
      mesh.material = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.0 })
      if (name === '__context') this.context = mesh
      else if (name === '__bones') this.bones = mesh
      else this.muscles.set(name, mesh)
      mesh.geometry.computeBoundingBox()
      mesh.geometry.computeBoundingSphere()
    })
    this.scene.add(root)
    root.updateMatrixWorld(true)
    this.applyMaterials()
    this.dirty = true
  }

  get muscleIds() {
    return [...this.muscles.keys()]
  }

  setTheme(theme: 'dark' | 'light') {
    this.theme = theme
    this.applyMaterials()
  }

  setHighlight(id: string | null, opts: { ghost?: boolean; style?: 'highlight' | 'selected' } = {}) {
    this.highlightId = id
    this.ghost = !!opts.ghost
    this.highlightStyle = opts.style ?? 'highlight'
    this.applyMaterials()
  }

  setGhost(ghost: boolean) {
    this.ghost = ghost
    this.applyMaterials()
  }

  onPick(cb: (id: string | null) => void) {
    this.pickHandler = cb
  }

  setIdleSpin(on: boolean) {
    this.idleSpin = on
    this.dirty = true
  }

  /** Reserve space at the bottom (overlay panel) so the focus point stays visible. */
  setBottomInset(px: number) {
    if (Math.abs(px - this.bottomInset) < 1) return
    this.bottomInset = px
    this.resize()
    // Re-frame the focused muscle for the new visible area, unless the user
    // has taken over the camera since.
    if (this.focusedId && !this.userMoved) this.focus(this.focusedId)
  }

  focus(id: string, { instant = false } = {}) {
    const mesh = this.muscles.get(id)
    if (!mesh) return
    const hint = VIEWS[id] ?? { az: 0 }
    const box = this.boxFor(mesh, !hint.whole)
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const az = THREE.MathUtils.degToRad(hint.az)
    const el = THREE.MathUtils.degToRad(hint.el ?? 0)
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    const w = this.container.clientWidth || 1
    const h = this.container.clientHeight || 1
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)
    // Half-angle tangents of the part of the view that is not covered by the panel.
    const tanH = (tanHalf * w) / h
    const tanV = (tanHalf * Math.max(1, h - this.bottomInset)) / h
    const fit = sphere.radius / Math.sin(Math.atan(Math.min(tanH, tanV)))
    const dist = THREE.MathUtils.clamp(fit * 1.1 * (hint.zoom ?? 1), 0.4, 3.2)
    this.focusedId = id
    this.userMoved = false
    this.goTo({ target: sphere.center.clone(), position: sphere.center.clone().addScaledVector(dir, dist) }, instant)
  }

  /** Forget the auto-framed muscle (e.g. after the user picks something by tapping). */
  clearFocus() {
    this.focusedId = null
  }

  refocus() {
    if (this.lastFocus) this.goTo(this.lastFocus, false)
  }

  resetView(instant = false) {
    this.focusedId = null
    this.goTo({ target: new THREE.Vector3(0, 0.92, 0), position: new THREE.Vector3(0, 1.05, 3.7) }, instant)
  }

  dispose() {
    this.disposed = true
    this.ro?.disconnect()
    this.controls?.dispose()
    this.renderer?.setAnimationLoop(null)
    this.renderer?.dispose()
    this.canvas.remove()
  }

  // ───────── internals ─────────

  private async createRenderer(forceWebGL: boolean) {
    this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: true, alpha: true, forceWebGL })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    // If the GPU device is lost at runtime (driver reset, memory pressure),
    // remember to use WebGL and reload once.
    this.renderer.onDeviceLost = (info) => {
      console.error('GPU device lost', info)
      if (this.disposed || forceWebGL) return
      localStorage.setItem(WEBGL_FALLBACK_KEY, '1')
      location.reload()
    }
    await this.renderer.init()
  }

  private replaceCanvas() {
    const next = document.createElement('canvas')
    next.className = this.canvas.className
    this.canvas.replaceWith(next)
    this.canvas = next
  }

  private goTo(f: Focus, instant: boolean) {
    this.lastFocus = { target: f.target.clone(), position: f.position.clone() }
    if (instant) {
      this.tween = undefined
      this.camera.position.copy(f.position)
      this.controls.target.copy(f.target)
      this.controls.update()
      this.dirty = true
      return
    }
    this.tween = {
      from: { target: this.controls.target.clone(), position: this.camera.position.clone() },
      to: f,
      start: performance.now(),
      dur: 650,
    }
  }

  /** Bounding box of a muscle; `oneSide` keeps only the body's left (+X) copy. */
  private boxFor(mesh: THREE.Mesh, oneSide: boolean) {
    const full = new THREE.Box3().setFromObject(mesh)
    if (!oneSide || full.max.x - full.min.x < 0.2) return full
    const pos = mesh.geometry.getAttribute('position')
    const v = new THREE.Vector3()
    const box = new THREE.Box3()
    for (let i = 0; i < pos.count; i += 2) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      if (v.x > 0.005) box.expandByPoint(v)
    }
    return box.isEmpty() ? full : box
  }

  private applyMaterials() {
    const c = COLORS[this.theme]
    const set = (mesh: THREE.Mesh | undefined, color: number, opts: { ghost?: boolean; glow?: boolean } = {}) => {
      if (!mesh) return
      const m = mesh.material as THREE.MeshStandardMaterial
      m.color.setHex(color)
      m.emissive.setHex(opts.glow ? color : 0x000000)
      m.emissiveIntensity = opts.glow ? 0.45 : 0
      const transparent = !!opts.ghost
      if (m.transparent !== transparent) {
        m.transparent = transparent
        m.depthWrite = !transparent
        m.needsUpdate = true
      }
      m.opacity = transparent ? 0.12 : 1
      mesh.renderOrder = transparent ? 2 : 0
    }
    const hl = this.highlightId
    for (const [id, mesh] of this.muscles) {
      if (id === hl) set(mesh, this.highlightStyle === 'selected' ? c.selected : c.highlight, { glow: true })
      else set(mesh, c.muscle, { ghost: this.ghost && !!hl })
    }
    set(this.context, c.context, { ghost: this.ghost && !!hl })
    set(this.bones, c.bone, { ghost: this.ghost && !!hl })
    if (this.bones && this.ghost && hl) (this.bones.material as THREE.MeshStandardMaterial).opacity = 0.08
    this.dirty = true
  }

  private resize() {
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // Shift the projection up so the orbit target sits in the middle of the
    // area that is not covered by the bottom panel.
    if (this.bottomInset > 0) this.camera.setViewOffset(w, h, 0, this.bottomInset / 2, w, h)
    else this.camera.clearViewOffset()
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }

  private tick(now: number) {
    const dt = Math.min(0.1, this.lastTick ? (now - this.lastTick) / 1000 : 0)
    this.lastTick = now
    if (this.tween) {
      const { from, to, start, dur } = this.tween
      const t = Math.min(1, (now - start) / dur)
      const k = ease(t)
      this.camera.position.lerpVectors(from.position, to.position, k)
      this.controls.target.lerpVectors(from.target, to.target, k)
      if (t >= 1) this.tween = undefined
      this.dirty = true
    }
    let idleOnly = false
    if (this.idleSpin && !this.tween) {
      idleOnly = true
      // slow orbit around the vertical axis
      const off = this.camera.position.clone().sub(this.controls.target)
      off.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.12 * dt) // ~0.12 rad/s
      this.camera.position.copy(this.controls.target).add(off)
      this.dirty = true
    }
    if (this.controls.update()) {
      idleOnly = false
      this.dirty = true
    }
    if (this.dirty) {
      // the idle turntable does not need 60–120 fps: cap it at ~30 to save battery
      if (idleOnly && now - this.lastRender < 33) return
      this.lastRender = now
      this.dirty = false
      this.renderer.render(this.scene, this.camera)
    }
  }

  private setupPicking() {
    const ray = new THREE.Raycaster()
    let down: { x: number; y: number; t: number; id: number } | null = null
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.isPrimary) down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }
      else down = null // multi-touch gesture → not a tap
    })
    this.canvas.addEventListener('pointerup', (e) => {
      if (!down || e.pointerId !== down.id) return
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      const quick = performance.now() - down.t < 500
      down = null
      if (moved > 8 || !quick || !this.pickHandler) return
      const rect = this.canvas.getBoundingClientRect()
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      ray.setFromCamera(ndc, this.camera)
      const ghosted = this.ghost && !!this.highlightId
      const targets: THREE.Object3D[] = [...this.muscles.values()]
      if (!ghosted) {
        if (this.context) targets.push(this.context)
        if (this.bones) targets.push(this.bones)
      }
      const hits = ray.intersectObjects(targets, false)
      // In x-ray mode the ghosted muscles in front are see-through: prefer the
      // highlighted (visible) muscle if the ray passes through it.
      const highlighted = this.highlightId ? this.muscles.get(this.highlightId) : undefined
      const hit = (ghosted && hits.find((h) => h.object === highlighted)) || hits[0]
      const name = hit?.object.name || hit?.object.parent?.name
      this.pickHandler(name && this.muscles.has(name) ? name : null)
    })
  }
}
