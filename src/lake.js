import * as THREE from 'three'
import {grid,picture} from './architecture.js'
import {destination} from './motion.js'

const {smoothstep} = THREE.MathUtils
// Measurements of the inside edges of the two open windows in the master art.
const tall = {left:340, right:683, top:594, sill:970, center:789, scale:1.225}
const wide = {left:648, right:886, top:525, sill:752, center:619, scale:1.647}

function room(parent,c,art,eye) {
  const {lens,view,narrowRoom,aspect}=c
  const img=art.inside
  const r=narrowRoom?tall:wide
  const mat=new THREE.MeshBasicMaterial({map:picture(img),side:THREE.DoubleSide})
  // The casements, transom, mouldings and glass remain on the interior wall.
  // Leave the rectangular view beyond them open to the outdoor scene.
  mat.onBeforeCompile=shader=>{
    shader.uniforms.windowEdges={value:new THREE.Vector4(r.left,r.right,r.top,r.sill)}
    shader.uniforms.masterSize={value:new THREE.Vector2(img.width,img.height)}
    shader.fragmentShader='uniform vec4 windowEdges; uniform vec2 masterSize;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',
      `vec2 pixel=vec2(vMapUv.x,1.-vMapUv.y)*masterSize;
       float seat = masterSize.y>1200. ? smoothstep(939.,971.,pixel.y)*23. : 0.;
       if (pixel.x>windowEdges.x+seat && pixel.x<windowEdges.y-seat &&
           pixel.y>windowEdges.z && pixel.y<windowEdges.w) discard;
       #include <map_fragment>`)
  }
  const centerX=(r.left+r.right)*.5
  const extra=Math.max(0,aspect*1.2-r.scale*img.width/img.height)
  const reflect=v=>v<0 ? -.28*v : v>1 ? 1-.29*(v-1) : v
  // The photographed trim and window are coplanar. The ceiling, floor
  // and walls meet at the cornice, then extend toward the camera.
  grid(parent,mat,130,136,(i,j)=>{
    const u=i*1.18-.09, v=j*1.46-.23
    const px=u*img.width, py=v*img.height
    const side=Math.abs(u-.5)*2
    const ceiling=Math.max(0,1-v/(narrowRoom ? .21:.34))
    const floor=smoothstep(v,narrowRoom ? .639:.745,1)
    const outer=smoothstep(side,narrowRoom ? .53:.48,1)
    const depth=1.50/(1+Math.max(ceiling*.25,floor*.50,outer*.31))
    const offset=Math.sign(u-.5)*Math.max(0,(side-.38)/.62)
    const x=(px-centerX)/img.height*r.scale +.5*extra*offset*offset*offset
    const y=(r.center-py)/img.height*r.scale
    return [x*view*depth,eye+y*view*depth,-lens*depth,reflect(u),reflect(v)]
  })
  return mat
}

// The far mountains move more slowly than the stone railing. Set the dimensions
// from the final point of view, then project onto the distant slope and patio.
function terrace(parent,c,image,eye) {
  const {aspect,lens,view}=c
  const end=destination(aspect)
  const vertical=image.height>image.width
  const extent = c.narrowRoom ? .411 : .575
  const zBase = c.narrowRoom ? 2.36 : 1.965
  const widthAtEdges=aspect+Math.max(0,extent-(1.50-end)*aspect)/(zBase-.075-end)
  const w=Math.max(vertical ? .573 : 1.20,widthAtEdges*1.015)
  const h=c.narrowRoom ? .98 : 1.105
  const mat=new THREE.MeshBasicMaterial({map:picture(image),side:THREE.DoubleSide})
  grid(parent,mat,72,100,(u,v)=>{
    const z=zBase+.125*(1-smoothstep(v,.21,.45))-.075*smoothstep(v,.88,1)
    // Extend only the clear sky and stone underfoot beyond the opening.
    // This covers the full window during travel, even after rotation.
    const sky=Math.max(0,1-v/.09)**2
    const floor=Math.max(0,(v-.9)/.1)**2
    const x=(u-.5)*w*(1+.12*floor)
    const y=((c.narrowRoom ? .46 : .497)-v)*h
      +(c.narrowRoom ? .075 : .175)*sky-(c.narrowRoom ? .045 : .445)*floor
    return [x*(z-end)*view,eye+y*(z-end)*view,-z*lens,u,v]
  })
  return mat
}

function furniture(parent,c,art,eye) {
  const {view,lens}=c
  // Each subject has its own physical placement. The vase and cushion
  // edges mask the furniture further back as the camera passes above them.
  function piece(img,z,drop,width,height,profile) {
    const mat=new THREE.MeshBasicMaterial({
      map:picture(img,4),side:THREE.DoubleSide,alphaTest:.46,alphaToCoverage:true
    })
    const mesh=grid(parent,mat,64,48,(u,v)=>{
      const depth=z+profile(u,v)
      const x=(u-.5)*width*depth/z
      const y=(drop+v*height)*depth/z
      return [x*view,eye-y*view,-depth*lens,u,v]
    })
    return {mesh,mat}
  }
  // Soft occlusion directly below the feet with a broader pool underneath.
  function shadow(z,below,dx,span,depth,opacity) {
    const shade=new THREE.MeshBasicMaterial({
      color:0x201829,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,
    })
    shade.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 local;\n'+shader.vertexShader.replace(
        '#include <uv_vertex>', '#include <uv_vertex>\n local=uv*2.-1.;')
      shader.fragmentShader='varying vec2 local;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.a*=1.-smoothstep(.0,1.,length(local));')
    }
    return grid(parent,shade,1,1,(u,v)=>{
      const x=dx+(u-.5)*span
      return [view*x,eye-(below+(v-.5)*depth)*view,-lens*z,u,v]
    })
  }
  const feetY=(.156+.192*.976)*(.738/.797)
  const pool=[shadow(.751,feetY-.007,0,.509,.105,.43)]
  for (const side of [-1,1]) pool.push(shadow(.739,feetY,side*.134,.101,.025,.61))
  const sofaShadow=shadow(.465,.406,0,1.05,.123,.45)
  const roses=piece(art.roses,.797,.156,.384,.192,(u,v)=>{
    const table=smoothstep(v,.57,.82)
    const bouquet=(1-smoothstep(v,.4,.65))*(1-smoothstep(Math.abs(u-.5),.12,.28))
    return .036-.095*table-.069*bouquet
  })
  const seat=piece(art.sofa,.453,.191,.775,.221,(u,v)=>{
    return .055*(1-smoothstep(v,.1,.30))+.012*Math.pow(2*u-1,2)
  })
  return (distance,daylight)=>{
    seat.mesh.visible=distance>-.218
    roses.mesh.visible=distance>-.515
    sofaShadow.visible=seat.mesh.visible
    for(const contact of pool) contact.visible=roses.mesh.visible
    seat.mat.color.setRGB(.67+.19*daylight,.72+.17*daylight,.85+.1*daylight)
    roses.mat.color.setRGB(.73+.22*daylight,.7+.23*daylight,.82+.15*daylight)
  }
}

export function buildSalon(scene,c,art,eye) {
  const inside=room(scene,c,art,eye)
  const outside=terrace(scene,c,art.lake,eye)
  const foreground=furniture(scene,c,art,eye)
  return (state,t)=>{
    const light=smoothstep(t,2.97,5.12)
    const reveal=smoothstep(t,5.08,6.15)
    inside.color.setRGB(.77+.22*light-.27*reveal,.82+.17*light-.21*reveal,.9+.1*light-.11*reveal)
    outside.color.setRGB(.88-.17*reveal,.94-.095*reveal,1)
    foreground(state.distance,light)
  }
}
