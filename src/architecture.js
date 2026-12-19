import * as THREE from 'three'

export function picture(image, anisotropy = 4) {
  const map = new THREE.Texture(image)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = anisotropy
  map.needsUpdate = true
  return map
}

export function surface(parent, geo, material) {
  const object = new THREE.Mesh(geo, material)
  parent.add(object)
  return object
}

// A strip of triangles with individually registered texture coordinates.
export function grid(parent, material, nx, ny, vertex) {
  const positions=[], uv=[], indices=[]
  for (let y=0;y<=ny;y++) {
    for (let x=0;x<=nx;x++) {
      const [px,py,pz,u,v] = vertex(x/nx,y/ny,x,y)
      positions.push(px,py,pz)
      uv.push(u,1-v)
      if (x===nx || y===ny) continue
      const a=y*(nx+1)+x, b=a+nx+1
      indices.push(a,b,a+1,b,b+1,a+1)
    }
  }
  const geo=new THREE.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  return surface(parent,geo,material)
}

export function buildFacade(scene,c,image) {
  const {cx,base,H,rise,R,width,height,stretch}=c
  const map=picture(image, 8)
  const lime = new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide})
  // Extend only the sides on ultrawide displays. The opening stays circular.
  const margin=R*1.53
  const edge=(c.wallWidth-width*stretch)/2
  for (const side of [-1,1]) {
    const length = (side===1 ? width-cx : cx)*stretch
    grid(scene,lime,28,1,(u,v)=>{
      const x=margin+u*(length-margin)
      return [side*(x+u*u*edge),base-v*height,0,(cx+side*x/stretch)/width,v]
    })
  }

  // Front elevation with a genuine arched opening.
  const wall = new THREE.Shape()
  wall.moveTo(-margin,base-height)
  wall.lineTo(margin,base-height)
  wall.lineTo(margin,base)
  wall.lineTo(-margin,base)
  wall.closePath()
  const aperture=new THREE.Path()
  aperture.moveTo(-R,0)
  aperture.lineTo(-R,H-rise)
  aperture.absellipse(0,H-rise,R,rise,Math.PI,0,true)
  aperture.lineTo(R,0)
  aperture.closePath()
  wall.holes.push(aperture)
  const geo=new THREE.ShapeGeometry(wall,64)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
    uv.setXY(i,(cx+position.getX(i)/stretch)/width,1-(base-position.getY(i))/height)
  }
  surface(scene,geo,lime)

  // Sample the actual sandstone from beside the opening. Use close-set
  // sections for the bevels, with soft contact shading inside the reveals.
  const stone = new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,vertexColors:true})
  const blue = new THREE.MeshBasicMaterial({color:0x309ec0,side:THREE.DoubleSide,vertexColors:true})
  function line(t,offset) {
    if(t<.3) return [-(R+offset),t/.3*(H-rise)]
    if(t>.7) return [R+offset,(1-t)/.3*(H-rise)]
    const a = (t-.3)*Math.PI/.4
    return [-(R+offset)*Math.cos(a), H-rise+(rise+offset)*Math.sin(a)]
  }
  function colour(mesh,lookup){
    const count=mesh.geometry.attributes.position.count, cols=[]
    for(let i=0;i<count;i++) cols.push(...lookup(i))
    mesh.geometry.setAttribute('color',new THREE.Float32BufferAttribute(cols,3))
  }
  const trim=[ [0,0,.24],[.018,0,.19],[.023,.002,.54],[.032,.006,.4],
    [.049,.006,.24],[.055,.017,.4],[.063,.02,.6],[.07,.02,.35] ]
  const plaster=[[.07,.02,.35],[.081,.02,.44],[.094,.02,.59],[.16,.02,.84],
    [.174,.022,.93],[.182,.027,1.02],[.185,.033,.65]]
  for(const section of [trim,plaster]){
    const mesh=grid(scene,section===trim?blue:stone,160,section.length-1,(u,v,i,j)=>{
      const [depth,offset]=section[j]
      const [x,y]=line(u,offset*R)
      const [sx,sy]=line(u,(.095+.19*v)*R)
      return [x,y,-R*depth,(cx+sx/stretch)/width,(base-sy)/height]
    })
    colour(mesh,index=>{
      const factor=section[Math.floor(index/161)][2]
      return [factor*.92,factor*.98,factor]
    })
  }
  const sill=grid(scene,stone,40,24,(u,v)=>[
    (u*2-1)*R,.01,-v*R*.62,(cx+(u*2-1)*R/stretch)/width,(base+3+v*(c.mobile?29:15))/height
  ])
  colour(sill,index=>{
    const x=(index%41)/40,z=Math.floor(index/41)/24
    const light=(.65-.41*THREE.MathUtils.smoothstep(z,0,.86))*(.5+.5*Math.sin(x*Math.PI))
    return [.84*light,.92*light,light]
  })
}


