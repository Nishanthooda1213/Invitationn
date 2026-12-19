import * as THREE from 'three'
import {grid,picture,surface} from './architecture.js'
import {makeLettering} from './art.js'

const {smoothstep}=THREE.MathUtils
const both = THREE.DoubleSide

function pull(parent,c,direction) {
  // A cast brass pull with turned backplates and a slightly bowed grip.
  const metal = new THREE.MeshPhongMaterial({color:0x895627,specular:0xffdda1,shininess:42})
  const dark = new THREE.MeshPhongMaterial({color:0x644329,specular:0xffcb88,shininess:18})
  const group = new THREE.Group()
  parent.add(group)
  group.position.set(-direction*c.R*.88,c.H*.349,0)
  group.scale.setScalar(c.R)
  function mount(y) {
    const section = [[0,0],[.04,0],[.043,.007],[.038,.013],[.031,.016],[.033,.02],
      [.029,.026],[.023,.03],[.021,.048],[.025,.052],[.022,.056],[.02,.067],[0,.068]]
    const plate = surface(group,new THREE.LatheGeometry(section.map(([a,b])=>new THREE.Vector2(a,b)),32),metal)
    plate.rotation.x=Math.PI/2
    plate.position.y=y
    const band=surface(group,new THREE.TorusGeometry(.039,.004,8,24),dark)
    band.position.set(0,y,.01)
    const cap=surface(group,new THREE.SphereGeometry(.024,18,12),metal)
    cap.position.set(0,y,.08)
  }
  mount(-.161)
  mount(.161)
  const grip = new THREE.CatmullRomCurve3([
    [0,-.161,.053],[0,-.14,.09],[0,0,.114],[0,.14,.09],[0,.161,.053]
  ].map(p=>new THREE.Vector3(...p)))
  surface(group,new THREE.TubeGeometry(grip,26,.017,12,false),metal)
  const shadow = new THREE.MeshBasicMaterial({color:0x012c44,transparent:true,opacity:.25,depthWrite:false})
  const contact = surface(group,new THREE.CircleGeometry(1,24),shadow)
  contact.position.set(.028,-.027,.008)
  contact.scale.set(.024,.195,1)
  contact.rotation.z=.025
  for (const y of [-.161,.161]) {
    const spot=surface(group,new THREE.CircleGeometry(.045,24),shadow)
    spot.position.set(.014,y-.014,.006)
  }
}

function leaf(scene,c,sign,wood,ink) {
  const {R,H,rise}=c
  const pivot = new THREE.Group()
  const hinge = .964
  pivot.position.set(sign*R*hinge,0,-R*.023)
  scene.add(pivot)
  const d = R*.081
  const edge = new THREE.MeshPhongMaterial({color:0x188cae,shininess:19,side:both})
  const front = new THREE.MeshPhongMaterial({
    map:wood,color:0xbceaff,specular:0x071419,shininess:20,side:both,
  })
  // Project each moving point back to the entrance plane along the sun ray.
  // Crossing the lip of the arch introduces a soft, cool band of shade.
  front.onBeforeCompile = shader => {
    shader.uniforms.aperture = {value:new THREE.Vector3(R,H-rise,rise)}
    shader.vertexShader = 'varying vec3 surfacePoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n surfacePoint = (modelMatrix * vec4(transformed,1.)).xyz;'
    )
    shader.fragmentShader = 'varying vec3 surfacePoint; uniform vec3 aperture;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float travel = max(0., -surfacePoint.z);
       vec2 hit = surfacePoint.xy + travel * vec2(-0.70, 1.34);
       vec2 arch = vec2(hit.x/aperture.x, max(0.,hit.y-aperture.y)/aperture.z);
       float shade = smoothstep(.94,1.08,length(arch))*smoothstep(.02,.37,travel/aperture.x);
       diffuseColor.rgb *= mix(vec3(1.),vec3(.41,.61,.79),shade);`
    )
  }
  const back = new THREE.MeshPhongMaterial({map:wood,color:0x77bdd2,side:both})
  const print = new THREE.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false,side:both})
  const xAt=u=>sign*(u-hinge)*R
  const arc=u=>rise*(1-Math.sqrt(Math.max(0,1-u*u)))
  const yAt=(u,v)=>(H-arc(u))*(1-v)

  // Carved rails stand proud of the two recessed fields. The upper bead
  // follows the curved top of the leaf rather than forming a straight inset.
  function relief(u,q) {
    const curve = .04+.185*(1-Math.sqrt(Math.max(0,1-(u/.867)**2)))
    const north = Math.min(q-curve,.571-q)
    const south = Math.min(q-.618,.942-q)
    const inset = Math.min(u-.142,.871-u,Math.max(north,south)*H/R)
    const bead = smoothstep(inset,-.023,.004)-smoothstep(inset,.004,.032)
    return R*(.009*bead-.017*smoothstep(inset,.001,.046)+.008*(1-smoothstep(u,.019,.035)))
  }
  function vertex(u,v,isBack,letters) {
    const x=xAt(u), y=yAt(u,v), q=1-y/H
    const z=isBack ? -d : relief(u,q)
    const screenU=(1+sign*u)/2
    // Match the measured rise of the arch on each photographic master.
    const top = (1-Math.sqrt(Math.max(0,1-u*u)))*.196
    const imageY=top+v*(1-top)
    return [x,y,z+(letters ? .0032*R : 0),
      letters ? screenU : (24+screenU*836)/887,
      letters ? q : (29+imageY*1736)/1774]
  }
  grid(pivot,front,96,176,(u,v)=>vertex(u,v,false,false))
  grid(pivot,back,60,1,(u,v)=>vertex(u,v,true,false))
  const script=grid(pivot,print,96,96,(u,v)=>vertex(u,v,false,true))
  script.renderOrder=4
  for(const i of [0,1]){
    grid(pivot,edge,1,8,(u,v)=>[xAt(i),yAt(i,v),-u*d,i,v])
    grid(pivot,edge,96,1,(u,v)=>[xAt(u),yAt(u,i),-v*d,u,v])
  }
  pull(pivot,c,sign)
  return {pivot,print,front,script}
}

export function buildDoors(scene,c,art) {
  const wood=picture(art.wood,8)
  const letters=picture(makeLettering(c),8)
  const left=leaf(scene,c,-1,wood,letters)
  const right=leaf(scene,c,1,wood,letters)
  return (state,t) => {
    left.pivot.rotation.y=state.left
    right.pivot.rotation.y=-state.right
    left.print.opacity=right.print.opacity=state.ink
    left.script.visible=right.script.visible=state.ink>.001
    const lit=1+.081*Math.sin(Math.PI*Math.min(1,t/.73))
    for (const door of [left,right]) {
      const angle = Math.abs(door.pivot.rotation.y)
      const shade=THREE.MathUtils.smoothstep(angle,.23,1.4)
      door.front.color.set(0xbceaff).multiplyScalar(lit*(1-.126*shade))
    }
  }
}
