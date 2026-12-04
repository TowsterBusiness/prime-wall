import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// "RobotExpressive" by Tomás Laulhé, modified by Don McCurdy. CC0 1.0.
const MODEL_URL = `${import.meta.env.BASE_URL}models/RobotExpressive.glb`
const HEIGHT = 2.9
const FADE = 0.12

type Clip = 'Idle' | 'Walking' | 'Punch' | 'Death'

/** The animated character that stands at the wall. */
export class Runner {
  readonly group = new THREE.Group()
  private mixer: THREE.AnimationMixer | null = null
  private actions = new Map<Clip, THREE.AnimationAction>()
  private current: Clip = 'Idle'
  private walking = false
  private disposed = false

  async load() {
    const gltf = await new GLTFLoader().loadAsync(MODEL_URL)
    const model = gltf.scene
    if (this.disposed) return disposeModel(model)

    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.castShadow = true
      // Animated limbs can leave the bounds computed from the rest pose.
      object.frustumCulled = false
      if (object.material.name === 'Main') object.material.color.set(0x8d9097)
    })
    const bounds = new THREE.Box3().setFromObject(model)
    model.scale.setScalar(HEIGHT / (bounds.max.y - bounds.min.y))
    this.group.add(model)

    this.mixer = new THREE.AnimationMixer(model)
    for (const name of ['Idle', 'Walking', 'Punch', 'Death'] as const) {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name)
      if (!clip) throw new Error(`Model has no "${name}" animation`)
      const action = this.mixer.clipAction(clip)
      if (name === 'Punch' || name === 'Death') {
        action.setLoop(THREE.LoopOnce, 1)
        action.clampWhenFinished = true
      }
      this.actions.set(name, action)
    }
    this.actions.get('Punch')!.timeScale = 1.8
    this.mixer.addEventListener('finished', () => {
      if (this.current === 'Punch') this.play(this.walking ? 'Walking' : 'Idle')
    })
    this.actions.get(this.current)!.play()
  }

  strike() {
    this.play('Punch')
  }

  fall() {
    this.play('Death')
  }

  reset() {
    if (this.current === 'Death') this.play('Idle')
  }

  update(dt: number, walking: boolean) {
    this.walking = walking
    if (walking && this.current === 'Idle') this.play('Walking')
    if (!walking && this.current === 'Walking') this.play('Idle')
    this.mixer?.update(dt)
  }

  dispose() {
    this.disposed = true
    this.mixer?.stopAllAction()
    disposeModel(this.group)
  }

  private play(name: Clip) {
    const previous = this.actions.get(this.current)
    this.current = name
    const next = this.actions.get(name)
    if (!next) return
    if (previous !== next) previous?.fadeOut(FADE)
    next.reset().fadeIn(FADE).play()
  }
}

function disposeModel(model: THREE.Object3D) {
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    object.material.dispose()
  })
}
