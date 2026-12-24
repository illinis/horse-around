// Local geometry is built once. Reuse the same triangle buffers for every pose.
const IDENTITY = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1])
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit = v => { const r=Math.hypot(...v)||1; return v.map(n=>n/r) }
const sub = (a,b) => a.map((v,i)=>v-b[i])
const TAU = 2*Math.PI

// Column-major affine transforms. Yaw, pitch and roll are local to the parent.
export function transform(m,a,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx) {
  const u=Math.cos(rx),v=Math.sin(rx),c=Math.cos(ry),s=Math.sin(ry)
  const p=Math.cos(rz),q=Math.sin(rz)
  for(let i=0;i<3;i++) {
    const right=a[i]*c-a[i+8]*s, depth=a[i]*s+a[i+8]*c
    const up=a[i+4]*u+depth*v
    m[12+i]=a[i]*x+a[4+i]*y+a[8+i]*z+a[i+12]
    m[i]=(right*p+up*q)*sx
    m[4+i]=(up*p-right*q)*sy
    m[8+i]=(depth*u-a[i+4]*v)*sz
  }
  return m
}
function point(m,x,y,z) {
  return [0,1,2].map(i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12])
}

const corners = [
  [-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],
  [-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]
]
const quads = [[3,2,1,0],[4,5,6,7],[0,4,7,3],[5,1,2,6],[7,6,2,3],[0,1,5,4]]

export class Mesh {
  constructor() {
    this.vertices=[]
  }
  polygon(hex,points,center) {
    let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])))
    const facing=center?sub(points[0],center):[0,1,0]
    if(normal[0]*facing[0]+normal[1]*facing[1]+normal[2]*facing[2]<0) normal=normal.map(x=>-x)
    const n=parseInt(hex.slice(1),16)
    const r=(n>>16)/255,g=((n>>8)&255)/255,b=(n&255)/255
    for(let i=2;i<points.length;i++) {
      for(const p of [points[0],points[i-1],points[i]]) this.vertices.push(...p,...normal,r,g,b)
    }
  }
  face(color,...points) { this.polygon(color,points) }
  box(x,y,z,w,h,d,hex,rx=0,ry=0,rz=0) {
    const m=transform(IDENTITY.slice(),IDENTITY,x,y,z,rx,ry,rz,w,h,d)
    const pts=corners.map(a=>point(m,...a))
    for(const face of quads) this.polygon(hex,face.map(i=>pts[i]),[x,y,z])
  }
  ball(x,y,z,rx,ry,rz,color,sides=7,rings=4) {
    const center=[x,y,z]
    let prior
    for(let j=0;j<=rings;j++) {
      const angle=j*Math.PI/rings, r=Math.sin(angle)
      const row=[]
      for(let i=0;i<sides;i++) {
        const a=TAU*i/sides
        row.push([x+rx*Math.sin(a)*r,y+ry*Math.cos(angle),z+rz*Math.cos(a)*r])
      }
      if(prior) for(let i=0;i<sides;i++) {
        const k=(i+1)%sides
        const points=j===1?[prior[i],row[i],row[k]]:j===rings?[prior[i],prior[k],row[i]]:[prior[i],prior[k],row[k],row[i]]
        this.polygon(color,points,center)
      }
      prior=row
    }
  }
  rod(x,y,z,bx,by,bz,r,s,color,sides=6) {
    const a=[x,y,z],b=[bx,by,bz], axis=unit(sub(b,a))
    const u=unit(cross(axis,Math.abs(axis[1])>.99?[1,0,0]:[0,1,0]))
    const v=cross(axis,u), mid=a.map((p,i)=>(p+b[i])/2)
    const ring=(o,r)=>Array.from({length:sides},(_,i)=>o.map((p,j)=>
      p+r*(Math.cos(TAU*i/sides)*u[j]+Math.sin(TAU*i/sides)*v[j])))
    const start=ring(a,r),end=ring(b,s)
    for(let i=0;i<sides;i++) {
      const k=(i+1)%sides
      this.polygon(color,!s?[start[i],start[k],b]:!r?[a,end[k],end[i]]:[start[i],start[k],end[k],end[i]],mid)
    }
    if(r) this.polygon(color,start,mid)
    if(s) this.polygon(color,end,mid)
  }
  // Bake repeated objects such as fence sections into one static batch.
  add(mesh,...args) {
    const m=transform(IDENTITY.slice(),IDENTITY,...args)
    const a=mesh.data
    for(let i=0;i<a.length;i+=9) {
      const p=point(m,a[i],a[i+1],a[i+2])
      const normal=unit([0,1,2].map(j=>m[j]*a[i+3]+m[4+j]*a[i+4]+m[8+j]*a[i+5]))
      this.vertices.push(...p,...normal,a[i+6],a[i+7],a[i+8])
    }
  }
  get data() {
    if(!this.buffer) { this.buffer=new Float32Array(this.vertices); this.vertices=null }
    return this.buffer
  }
}

export function model(build) {
  const mesh = new Mesh()
  build(mesh)
  return mesh
}

const vertex = `
attribute vec3 position, normal, color;
uniform mat4 model;
uniform vec3 eye, right, up, forward;
uniform vec4 projection;
uniform vec2 haze;
varying vec3 tint;
void main(){
  vec3 d=(model*vec4(position,1.)).xyz-eye;
  float z=dot(d,forward);
  vec2 pos=vec2(dot(d,right),dot(d,up))*projection.xy+projection.zw*z;
  gl_Position=vec4(pos,z*1.001-.18,z);
  vec3 n=normalize(mat3(model)*normal);
  float sun=dot(n,vec3(-.51,.78,.36));
  vec3 light=vec3(.79,.755,.80)+max(sun,0.)*vec3(.30,.315,.26)+.10*n.y;
  float fog=smoothstep(haze.x,haze.y,z);
  tint=mix(color*light,vec3(.83,.946,.99),fog);
}`
const fragment = `
precision mediump float;
varying vec3 tint;
void main(){gl_FragColor=vec4(tint,1.);}`

export class Scene {
  constructor(canvas) {
    this.canvas=canvas
    this.stack=Array.from({length:10},()=>IDENTITY.slice())
    this.depth=0
    this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'})
    if (!this.gl) throw new Error('This browser needs WebGL to draw the 3D race.')
    this.init()
    canvas.addEventListener('webglcontextlost',event=>event.preventDefault())
    canvas.addEventListener('webglcontextrestored',()=>{ this.init(); dispatchEvent(new Event('resize')) })
  }
  init() {
    const gl=this.gl
    this.buffers=new WeakMap()
    const program=gl.createProgram()
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    this.uniform={}
    for(const name of ['eye','right','up','forward','projection','model','haze'])
      this.uniform[name]=gl.getUniformLocation(program,name)
    this.attributes=['position','normal','color'].map(name=>gl.getAttribLocation(program,name))
    for (const attr of this.attributes) gl.enableVertexAttribArray(attr)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0,0,0,0)
  }
  resize(w,h) {
    this.width=w
    this.height=h
    const density=Math.min(devicePixelRatio,2,Math.sqrt(2300000/(w*h)))
    this.canvas.width=Math.round(w*density)
    this.canvas.height=Math.round(h*density)
    this.gl.viewport(0,0,this.canvas.width,this.canvas.height)
  }
  camera(eye,aim,span,ax=.5,ay=.5,fogStart=24,fogEnd=90) {
    // span is the vertical field of view in world units at the target.
    const gl=this.gl,u=this.uniform
    const d=sub(aim,eye),forward=unit(d),right=unit(cross(forward,[0,1,0])),up=cross(right,forward)
    const scale=2*Math.hypot(...d)/span
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform3fv(u.eye,eye)
    gl.uniform3fv(u.forward,forward)
    gl.uniform3fv(u.right,right)
    gl.uniform3fv(u.up,up)
    gl.uniform4f(u.projection,scale*this.height/this.width,scale,ax*2-1,1-ay*2)
    gl.uniform2f(u.haze,fogStart,fogEnd)
    this.depth=0
  }
  push(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx) {
    const i=this.depth++
    transform(this.stack[i+1],this.stack[i],x,y,z,rx,ry,rz,sx,sy,sz)
  }
  pop() { this.depth-- }
  draw(mesh,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx) {
    const gl=this.gl
    let buffer=this.buffers.get(mesh)
    if (!buffer) {
      buffer=gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW)
      this.buffers.set(mesh,buffer)
    }
    if(this.bound!==buffer) {
      this.bound=buffer
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      for(let i=0;i<3;i++) gl.vertexAttribPointer(this.attributes[i],3,gl.FLOAT,false,36,12*i)
    }
    const matrix=transform(this.stack[this.depth+1],this.stack[this.depth],x,y,z,rx,ry,rz,sx,sy,sz)
    gl.uniformMatrix4fv(this.uniform.model,false,matrix)
    gl.drawArrays(gl.TRIANGLES,0,mesh.data.length/9)
  }
}
