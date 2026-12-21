import * as T from '../vendor/three.module.min.js'
import { group, M, rng, V } from './kit.js'

// Bake a single prototype, including the finish of each metal band and pin.
// Its copies use one instance matrix each, irrespective of the rivet count.
function bake(parts, mapped) {
  let count = 0
  for (const {geometry:g} of parts) count += g.index?.count ?? g.attributes.position.count
  const xyz = new Float32Array(count*3), normals = new Float32Array(count*3)
  const uv = new Float32Array(count*2), colors = new Uint8Array(count*3)
  const finish = new Float32Array(count*3)
  const n = new V(), a = new V(), b = new V(), c = new V(), normal = new T.Matrix3()
  let k=0
  for (const part of parts) {
    const mat=part.material, g=part.geometry, att=g.attributes
    const matrix=part.matrixWorld
    normal.getNormalMatrix(matrix)
    const emissive = mat.emissiveIntensity || 1
    const light = mat.emissive?.getHex() ? (mat===M.flame ? -emissive : emissive) : 0
    const color = light ? mat.emissive : mat.color
    const total=g.index?.count ?? att.position.count
    for (let i=0;i<total;i+=3) {
      const v0=g.index ? g.index.getX(i) : i
      const v1=g.index ? g.index.getX(i+1) : i+1
      const v2=g.index ? g.index.getX(i+2) : i+2
      a.fromBufferAttribute(att.position,v0).applyMatrix4(matrix)
      b.fromBufferAttribute(att.position,v1).applyMatrix4(matrix)
      c.fromBufferAttribute(att.position,v2).applyMatrix4(matrix)
      n.crossVectors(b.sub(a),c.sub(a))
      b.add(a); c.add(a)
      const x=Math.abs(n.x), y=Math.abs(n.y), z=Math.abs(n.z)
      const top=y>x && y>z, side=x>y && x>z
      for (let j=0;j<3;j++,k++) {
        const index=j===0?v0:j===1?v1:v2
        const p=j===0?a:j===1?b:c
        p.toArray(xyz,3*k)
        n.fromBufferAttribute(att.normal,index).applyNormalMatrix(normal).toArray(normals,3*k)
        uv[2*k]=mapped ? att.uv.getX(index) : (side?p.z:p.x)*1.03
        uv[2*k+1]=mapped ? att.uv.getY(index) : (top?p.z:p.y)*1.03
        colors[3*k]=Math.round(color.r*255)
        colors[3*k+1]=Math.round(color.g*255)
        colors[3*k+2]=Math.round(color.b*255)
        finish[3*k]=mat.metalness ?? 0
        finish[3*k+1]=mat.roughness ?? 1
        finish[3*k+2]=light
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setAttribute('color',new T.BufferAttribute(colors,3,true))
  geo.setAttribute('alloy',new T.BufferAttribute(finish,3))
  return geo
}

// Localized pools of reflected light are sampled in the vertex shader. This
// keeps the cost independent of the number of lamps in distant compartments.
function finishMaterial(base, atlas) {
  const mat=base.clone()
  mat.color.setHex(0xffffff)
  mat.metalness=mat.roughness=1
  mat.vertexColors=true
  mat.onBeforeCompile=shader=>{
    shader.uniforms.deckLight={value:atlas.texture}
    shader.uniforms.deckTransform={value:atlas.transform}
    shader.uniforms.oscillation=atlas.oscillation
    shader.vertexShader=`
      attribute vec3 alloy;
      attribute vec2 survey;
      uniform sampler2D deckLight;
      uniform vec4 deckTransform;
      varying vec3 vAlloy;
      varying vec2 vSurvey;
      varying vec4 vRadiosity;
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 cabin=(instanceMatrix * vec4(transformed,1.)).xyz;
      vAlloy=alloy;
      vSurvey=survey;
      vRadiosity=texture2D(deckLight,cabin.xz*deckTransform.xy+deckTransform.zw);
      vRadiosity.g *= clamp(1.-cabin.y*1.32,0.,1.);
    `)
    shader.fragmentShader=`
      varying vec3 vAlloy;
      varying vec2 vSurvey;
      varying vec4 vRadiosity;
      uniform vec2 oscillation;
    `+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor *= vAlloy.y;
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor *= vAlloy.x;
      `)
      .replace('#include <opaque_fragment>',`
        float live=vSurvey.y;
        float votive=vRadiosity.a*oscillation.x;
        vec3 amber=vec3(1.0,.38,.098)*(.51*vRadiosity.r*live+.42*votive);
        vec3 red=vec3(1.,.048,.019)*vRadiosity.b*oscillation.y*.91;
        vec3 bounce=amber+red;
        outgoingLight=outgoingLight*mix(.36,.931,live)+bounce*(diffuseColor.rgb*1.01+.009);
        outgoingLight*=1.-vRadiosity.g*.84;
        float emission=vAlloy.z;
        float pulse=emission<0. ? oscillation.x : (vColor.g<.06 ? oscillation.y : 1.0)*live;
        outgoingLight+=vColor.rgb*(abs(emission)*pulse);
        float remembered=1.-vSurvey.x;
        vec3 ghost=vec3(.67,.81,.94)*dot(outgoingLight,vec3(.23,.62,.15));
        outgoingLight=mix(outgoingLight,ghost,remembered)*vSurvey.x;
        #include <opaque_fragment>
      `)
  }
  return mat
}

export function buildBatches(root, sites, assemble, atlas) {
  const byKind=new Map(), materials=new Map()
  const batches=[]
  for (const site of sites) {
    if (!byKind.has(site.kind)) byKind.set(site.kind,[])
    byKind.get(site.kind).push(site)
  }
  for (const [kind,copies] of byKind) {
    const model=group(null)
    const d={lamps:[],alerts:[],candles:[],random:rng(722+kind.length)}
    assemble(kind,model,d)
    model.updateMatrixWorld(true)
    const sets=new Map()
    model.traverse(part=>{
      if (!part.isMesh) return
      const key=part.material.alphaTest>0 ? part.material : M.iron
      if (!sets.has(key)) sets.set(key,[])
      sets.get(key).push(part)
    })
    const parts=[]
    for (const [base,list] of sets) {
      if (!materials.has(base)) materials.set(base,finishMaterial(base,atlas))
      const geometry=bake(list,base!==M.iron)
      const survey=new T.InstancedBufferAttribute(new Float32Array(copies.length*2),2)
      survey.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('survey',survey)
      const draw=new T.InstancedMesh(geometry,materials.get(base),copies.length)
      draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
      draw.name=kind
      draw.frustumCulled=false // CPU filters by individual instance, not the aggregate box.
      draw.receiveShadow=true
      draw.castShadow=false
      root.add(draw)
      parts.push(draw)
    }
    for(const site of copies) {
      for(const family of ['lamps','alerts','candles']) {
        for(const local of d[family]) {
          atlas.lamp(site,family,local.clone().applyMatrix4(site.matrix))
        }
      }
    }
    batches.push({copies,parts})
  }
  return {
    submit() {
      for (const {copies,parts} of batches) {
        let count=0
        for (const site of copies) {
          if (!site.visible) continue
          for (const draw of parts) {
            draw.setMatrixAt(count,site.matrix)
            draw.geometry.attributes.survey.setXY(count,site.tile.sight,site.brightness)
          }
          count++
        }
        for (const draw of parts) {
          draw.visible=count!==0
          draw.count=count
          if(count) {
            draw.instanceMatrix.needsUpdate=true
            draw.geometry.attributes.survey.needsUpdate=true
          }
        }
      }
    },
    dispose() {
      for(const {parts} of batches) for(const mesh of parts) {
        mesh.geometry.dispose()
        mesh.dispose()
      }
      for(const mat of materials.values()) mat.dispose()
    }
  }
}
