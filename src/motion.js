// Times in seconds from the tap. Hermite interpolation gives continuous velocity
// through the measured landmarks without spring overshoot at the threshold.
const clamp = x => Math.min(Math.max(x, 0), 1)
function track(keys) {
  const slopes = keys.map(([t,y], i) => {
    if (i === 0 || i === keys.length-1) return 0
    const [t0,y0] = keys[i-1], [t1,y1] = keys[i+1]
    const a = (y-y0)/(t-t0), b = (y1-y)/(t1-t)
    return a*b > 0 ? 2*a*b/(a+b) : 0
  })
  return t => {
    let i = 0
    while (i < keys.length-2 && t > keys[i+1][0]) i++
    const [t0,v0] = keys[i], [t1,v1] = keys[i+1]
    const dt = t1 - t0, s = clamp((t-t0)/dt)
    return v0 + (v1-v0)*s*s*(3-2*s)
      + dt*s*(1-s)*((1-s)*slopes[i] - s*slopes[i+1])
  }
}
export const duration = 9.05
const travel = track([[4.4,0],[4.85,.02],[5.15,.06],[5.55,.16],[6.05,.32],
  [6.55,.47],[7.15,.66],[7.65,.81],[8.1,.91],[8.55,.979],[duration,1]])
// The same frame always encloses the terrace at the end of the move.
export function destination(aspect) {
  if(aspect<.76) return 1.50-Math.min(.536,.376/aspect)
  return 1.50-Math.min(.475,.535/aspect)
}
const swing = track([[.67,0],[1,5],[1.42,15],[2,34],[2.5,49],[3,61],[3.5,73],[4,84],[4.55,89.2],[5,89.6]])
const portraitMove = track([[.08,1],[.93,.98],[1.5,.946],[2,.897],[2.5,.835],[3,.74],[3.5,.61],[4,.43],[4.4,.266],[4.85,.075],[5.15,-.018],[5.55,-.118],[6.05,-.26]])
const landscapeMove = track([[.08,1],[.93,.978],[1.5,.93],[2,.857],[2.5,.755],[3,.62],[3.5,.45],[4,.251],[4.4,.115],[4.85,.015],[5.15,-.044],[5.55,-.124],[6.05,-.26]])
const reframe = track([[0,1],[1.5,.94],[2,.84],[2.5,.67],[3,.42],[3.5,.2],[4.4,.035],[5.5,0]])
const lettering = track([[0,1],[2.15,.98],[2.8,.53],[3.31,0]])
export function shot(t, aspect) {
  const wide = clamp((aspect-.51)/1.2)
  const entry = portraitMove(t)*(1-wide)+landscapeMove(t)*wide
  const follow = -destination(aspect)*travel(t)
  const blend = clamp((t-4.5)/1.5)
  const distance = entry+(follow-entry)*blend*blend*(3-2*blend)
  return {
    distance,
    offset: reframe(t),
    right: swing(t+.075)*Math.PI/180,
    left: swing(t-.06)*Math.PI/180,
    ink: lettering(t),
  }
}
