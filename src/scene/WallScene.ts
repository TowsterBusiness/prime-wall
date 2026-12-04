import * as THREE from 'three'
import { Runner } from './Runner'

const COLUMNS = 5
const ROWS = 12
const BRICK_W = 1
const BRICK_H = 0.55
const WALL_H = ROWS * BRICK_H
const BACKGROUND = 0xdcdcda
const SIGN_FONT = '700 220px "Barlow Condensed"'
const BRICK_COLORS = [0xb5482f, 0xa23f2a, 0xc2573a, 0x933a27]
const GRAVITY = 14
const APPROACH_FROM = -16
/** Angles the wall so that its right end is nearer the camera. */
const WALL_TURN = -0.4
const BREAK_SECONDS = 1.6

interface Brick {
  mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>
  width: number
  velocity: THREE.Vector3
  spin: THREE.Vector3
}

interface Wall {
  group: THREE.Group
  bricks: Brick[]
  sign: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  brokenFor: number | null
}

export class WallScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  private brickGeometry = new THREE.BoxGeometry(BRICK_W * 0.96, BRICK_H * 0.92, 0.5)
  private walls: Wall[] = []
  private runner = new Runner()
  private ground: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>
  private observer: ResizeObserver
  private lastTime = 0
  private shake = 0

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(this.renderer.domElement)

    this.renderer.shadowMap.enabled = true
    this.scene.background = new THREE.Color(BACKGROUND)
    this.scene.fog = new THREE.Fog(BACKGROUND, 16, 34)
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x77736c, 1.9))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
    sun.position.set(-3, 9, 7)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -6 })
    this.scene.add(sun)

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0xc4c3bf }),
    )
    this.ground.rotation.x = -Math.PI / 2
    this.ground.position.y = -0.02
    this.ground.receiveShadow = true
    this.scene.add(this.ground)

    this.runner.group.position.set(-1.85, 0, 0.9)
    // The model faces +z; turn it to face the wall, angled to the right.
    this.runner.group.rotation.y = Math.PI - 0.65
    this.scene.add(this.runner.group)

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(container)
    this.resize()
    this.renderer.setAnimationLoop((time) => this.frame(time))
  }

  /** Resolves once the character and the number font are ready to draw. */
  async load() {
    await Promise.all([this.runner.load(), document.fonts.load(SIGN_FONT)])
  }

  /** Brings in a fresh wall showing `label`. */
  showWall(label: string) {
    // Walls still standing are replaced; broken ones finish falling.
    this.walls.filter((w) => w.brokenFor === null).forEach((w) => this.remove(w))
    const wall = this.buildWall(label)
    wall.group.position.z = APPROACH_FROM
    this.walls.push(wall)
    this.shake = 0
    this.runner.reset()
  }

  /** A correct pick: the runner punches the wall. */
  strike() {
    this.runner.strike()
  }

  breakWall() {
    const wall = this.walls.find((w) => w.brokenFor === null)
    if (!wall) return
    this.runner.strike()
    wall.brokenFor = 0
    wall.group.position.z = 0
    wall.sign.visible = false
    for (const brick of wall.bricks) {
      const { x, y } = brick.mesh.position
      brick.velocity.set(
        x * 1.6 + (Math.random() - 0.5) * 3,
        (y - WALL_H / 3) * 1.5 + Math.random() * 4,
        -4 - Math.random() * 8 + Math.abs(x),
      )
      brick.spin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(12)
    }
  }

  /** Game over: the wall flashes red and shudders. */
  rejectWall() {
    const wall = this.walls.find((w) => w.brokenFor === null)
    wall?.bricks.forEach((b) => b.mesh.material.emissive.setHex(0x660000))
    this.shake = 0.6
    this.runner.fall()
  }

  dispose() {
    this.renderer.setAnimationLoop(null)
    this.observer.disconnect()
    ;[...this.walls].forEach((w) => this.remove(w))
    this.brickGeometry.dispose()
    this.runner.dispose()
    this.ground.geometry.dispose()
    this.ground.material.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private buildWall(label: string): Wall {
    const group = new THREE.Group()
    const bricks: Brick[] = []
    const halfWidth = (COLUMNS * BRICK_W) / 2

    for (let row = 0; row < ROWS; row++) {
      // Every other row is offset by half a brick, with half bricks at both ends.
      const widths = row % 2 ? [0.5, ...Array(COLUMNS - 1).fill(1), 0.5] : Array(COLUMNS).fill(1)
      let left = -halfWidth
      for (const width of widths as number[]) {
        const material = new THREE.MeshStandardMaterial({
          color: BRICK_COLORS[Math.floor(Math.random() * BRICK_COLORS.length)],
          roughness: 0.9,
        })
        const mesh = new THREE.Mesh(this.brickGeometry, material)
        mesh.scale.x = width
        mesh.castShadow = true
        mesh.position.set(left + (width * BRICK_W) / 2, row * BRICK_H + BRICK_H / 2, 0)
        left += width * BRICK_W
        group.add(mesh)
        bricks.push({ mesh, width, velocity: new THREE.Vector3(), spin: new THREE.Vector3() })
      }
    }

    const sign = this.buildSign(label)
    sign.position.set(0.15, WALL_H * 0.57, 0.3)
    group.add(sign)
    group.rotation.y = WALL_TURN
    this.scene.add(group)
    return { group, bricks, sign, brokenFor: null }
  }

  private buildSign(label: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = SIGN_FONT
    ctx.lineJoin = 'round'
    ctx.lineWidth = 22
    ctx.strokeStyle = '#1c0f0b'
    ctx.strokeText(label, 256, 138, 470)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(label, 256, 138, 470)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.3),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
    )
  }

  private remove(wall: Wall) {
    this.scene.remove(wall.group)
    wall.bricks.forEach((b) => b.mesh.material.dispose())
    wall.sign.geometry.dispose()
    wall.sign.material.map?.dispose()
    wall.sign.material.dispose()
    this.walls.splice(this.walls.indexOf(wall), 1)
  }

  private resize() {
    const width = this.container.clientWidth || 1
    const height = this.container.clientHeight || 1
    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private frame(time: number) {
    const dt = Math.min((time - this.lastTime) / 1000, 0.05)
    this.lastTime = time

    for (const wall of [...this.walls]) {
      if (wall.brokenFor === null) {
        wall.group.position.z *= Math.exp(-9 * dt)
        continue
      }
      wall.brokenFor += dt
      for (const { mesh, width, velocity, spin } of wall.bricks) {
        velocity.y -= GRAVITY * dt
        mesh.position.addScaledVector(velocity, dt)
        mesh.rotation.x += spin.x * dt
        mesh.rotation.y += spin.y * dt
        mesh.rotation.z += spin.z * dt
        if (mesh.position.y < 0.2) {
          mesh.position.y = 0.2
          velocity.set(velocity.x * 0.6, Math.abs(velocity.y) * 0.3, velocity.z * 0.6)
          spin.multiplyScalar(0.7)
        }
        // Shrink away evenly before the wall is removed.
        const size = THREE.MathUtils.clamp((BREAK_SECONDS - wall.brokenFor) * 2, 0, 1)
        mesh.scale.set(width * size, size, size)
      }
      if (wall.brokenFor > BREAK_SECONDS) this.remove(wall)
    }

    const current = this.walls.find((w) => w.brokenFor === null)
    this.runner.update(dt, !!current && current.group.position.z < -0.4)

    // Pull the camera back far enough to fit the wall and runner in either direction.
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    const distance = Math.max(3.9 / tan, 3.1 / (tan * this.camera.aspect)) + 1
    this.shake = Math.max(0, this.shake - dt)
    const jitter = Math.sin(time * 0.07) * this.shake * 0.4
    this.camera.position.set(jitter - 0.2, 2.4, distance)
    this.camera.lookAt(jitter - 0.2, 3.3, 0)

    const fog = this.scene.fog as THREE.Fog
    fog.near = distance + 8
    fog.far = distance + 26

    this.renderer.render(this.scene, this.camera)
  }
}
