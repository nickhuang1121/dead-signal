// Leave a URL empty to use the hand-built miniature. A replacement is
// centred on the ground plane, facing +Z. Paths are relative to this file.
export const models = {
  soldier: {url:'', height:2.9, yaw:0},
  penitent: {url:'', height:3.05, yaw:0}
}

export async function loadModel(config, fallback) {
  if (config.url) {
    try {
      const T=await import('../vendor/three.module.min.js')
      const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js')
      const gltf=await new GLTFLoader().loadAsync(new URL(config.url,import.meta.url).href)
      const asset=gltf.scene, root=new T.Group()
      asset.rotation.y+=config.yaw
      const bounds=new T.Box3().setFromObject(asset)
      if(bounds.isEmpty()) throw new Error('Empty model')
      const center=bounds.getCenter(new T.Vector3())
      asset.position.sub(center.setY(bounds.min.y))
      asset.traverse(o=>{ if(o.isMesh) o.castShadow=o.receiveShadow=true })
      const mount=new T.Group()
      mount.add(asset)
      mount.scale.setScalar(config.height/(bounds.max.y-bounds.min.y))
      root.add(mount)
      const mixer=new T.AnimationMixer(asset)
      const clip=gltf.animations.find(a=>/idle|breath/i.test(a.name))||gltf.animations[0]
      if(clip) mixer.clipAction(clip).play()
      return {root, update:t=>clip?mixer.setTime(t):mount.scale.y=(1+.004*Math.sin(t*1.7))*mount.scale.x}
    } catch(error) {
      console.warn('Using the procedural miniature for '+config.url, error)
    }
  }
  const {batch}=await import('./batch.js')
  const figure=fallback()
  batch(figure.root,true)
  return figure
}
