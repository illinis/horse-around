import { transform } from './mesh.js'

// Same mesh format, camera and lighting as WebGL. Only browsers without WebGL
// download this scanline renderer. Reciprocal depth is linear in screen space.
const NEAR = .09
const FOG = 1024
const identity = () => new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])

export class SoftwareScene {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.stack = Array.from({length:10},identity)
    this.depth = 0
    this.matrix = new Float64Array(12)
    this.vertex = new Float64Array(9)
    this.screen = new Float64Array(12)
    this.haze = new Float32Array(FOG)
  }

  resize(w,h) {
    this.width=w
    this.height=h
    const density=Math.min(1,Math.sqrt(600000/(w*h)))
    const width=this.canvas.width=Math.max(1,Math.round(w*density))
    const height=this.canvas.height=Math.max(1,Math.round(h*density))
    this.image=this.ctx.createImageData(width,height)
    this.pixels=new Uint32Array(this.image.data.buffer)
    this.zbuffer=new Float32Array(width*height)
  }

  camera(eye,aim,span,ax=.5,ay=.5,fogStart=24,fogEnd=90) {
    this.eye=eye
    const [x,y,z]=aim.map((a,i)=>a-eye[i])
    const d=Math.hypot(x,y,z), r=Math.hypot(x,z)||1
    const s=this.image.height*d/span
    this.right=[-s*z/r,0,s*x/r]
    this.down=[s*x*y/(r*d),-s*r/d,s*z*y/(r*d)]
    this.forward=[x/d,y/d,z/d]
    this.ox=ax*this.image.width
    this.oy=ay*this.image.height
    if(this.start!==fogStart || this.end!==fogEnd) {
      this.start=fogStart
      this.end=fogEnd
      for(let i=0;i<FOG;i++) {
        const f=Math.min(1,Math.max(0,(fogStart*FOG/(i+.5)-fogStart)/(fogEnd-fogStart)))
        this.haze[i]=f*f*(3-2*f)
      }
    }
    this.depth=0
    this.pixels.fill(0)
    this.zbuffer.fill(0)
  }

  push(x=0,y=0,z=0,...angles) {
    const i=this.depth++
    transform(this.stack[i+1],this.stack[i],x,y,z,...angles)
  }
  pop() { this.depth-- }

  draw(mesh,x=0,y=0,z=0,...angles) {
    const m=transform(this.stack[this.depth+1],this.stack[this.depth],x,y,z,...angles)
    const mat=this.matrix, a=mesh.data, v=this.vertex, p=this.screen
    const {right,down,forward,eye,ox,oy}=this
    // Fold the view transform into the object matrix once per draw.
    for(let i=0;i<4;i++) {
      const X=m[i*4]-(i===3?eye[0]:0)
      const Y=m[i*4+1]-(i===3?eye[1]:0)
      const Z=m[i*4+2]-(i===3?eye[2]:0)
      mat[i]=right[0]*X+right[2]*Z
      mat[i+4]=down[0]*X+down[1]*Y+down[2]*Z
      mat[i+8]=forward[0]*X+forward[1]*Y+forward[2]*Z
    }
    for(let i=0;i<a.length;i+=27) {
      for(let j=0;j<9;j+=3) {
        const k=i+j*3, X=a[k], Y=a[k+1], Z=a[k+2]
        v[j]=mat[0]*X+mat[1]*Y+mat[2]*Z+mat[3]
        v[j+1]=mat[4]*X+mat[5]*Y+mat[6]*Z+mat[7]
        v[j+2]=mat[8]*X+mat[9]*Y+mat[10]*Z+mat[11]
      }
      // A road or hillside crossing the camera plane can become a quad.
      let count=0
      for(let j=0,k=6;j<9;k=j,j+=3) {
        const z0=v[k+2], z1=v[j+2]
        if((z0<NEAR)!==(z1<NEAR)) {
          const t=(NEAR-z0)/(z1-z0)
          p[count++]=ox+(v[k]+(v[j]-v[k])*t)/NEAR
          p[count++]=oy+(v[k+1]+(v[j+1]-v[k+1])*t)/NEAR
          p[count++]=1/NEAR
        }
        if(z1>=NEAR) {
          p[count++]=ox+v[j]/z1
          p[count++]=oy+v[j+1]/z1
          p[count++]=1/z1
        }
      }
      if(!count) continue
      const nx=m[0]*a[i+3]+m[4]*a[i+4]+m[8]*a[i+5]
      const ny=m[1]*a[i+3]+m[5]*a[i+4]+m[9]*a[i+5]
      const nz=m[2]*a[i+3]+m[6]*a[i+4]+m[10]*a[i+5]
      const norm=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
      const sun=Math.max(0,(-.51*nx+.78*ny+.36*nz)*norm), bounce=.1*ny*norm
      const red=Math.min(255,255*a[i+6]*(.79+.30*sun+bounce))
      const green=Math.min(255,255*a[i+7]*(.755+.315*sun+bounce))
      const blue=Math.min(255,255*a[i+8]*(.8+.26*sun+bounce))
      this.triangle(0,3,6,red,green,blue)
      if(count===12) this.triangle(0,6,9,red,green,blue)
    }
  }

  triangle(a,b,c,r,g,blue) {
    const p=this.screen, width=this.image.width
    if(Math.min(p[a],p[b],p[c])>=width || Math.max(p[a],p[b],p[c])<0) return
    // Sort by height so each scanline crosses one long edge and one short edge.
    if(p[a+1]>p[b+1]) { const t=a; a=b; b=t }
    if(p[b+1]>p[c+1]) { const t=c; c=b; b=t }
    if(p[a+1]>p[b+1]) { const t=a; a=b; b=t }
    const x0=p[a], y0=p[a+1], w0=p[a+2]
    const x1=p[b], y1=p[b+1], w1=p[b+2]
    const x2=p[c], y2=p[c+1], w2=p[c+2]
    const top=Math.max(0,Math.ceil(y0-.5))
    const bottom=Math.min(this.image.height,Math.ceil(y2-.5))
    if(top>=bottom) return
    const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
    if(!area) return
    const dx=((w1-w0)*(y2-y0)-(w2-w0)*(y1-y0))/area
    const dy=((w2-w0)*(x1-x0)-(w1-w0)*(x2-x0))/area
    const ac=(x2-x0)/(y2-y0), ab=(x1-x0)/(y1-y0), bc=(x2-x1)/(y2-y1)
    const color=0xff000000|(blue<<16)|(g<<8)|r
    const pixels=this.pixels, depth=this.zbuffer, fogScale=this.start*FOG
    for(let y=top;y<bottom;y++) {
      const h=y+.5
      const l=x0+ac*(h-y0), m=h<y1 ? x0+ab*(h-y0) : x1+bc*(h-y1)
      const left=Math.max(0,Math.ceil(Math.min(l,m)-.5))
      const right=Math.min(width,Math.ceil(Math.max(l,m)-.5))
      let w=w0+dx*(left+.5-x0)+dy*(h-y0)
      const end=y*width+right
      for(let j=y*width+left;j<end;j++,w+=dx) {
        if(w<=depth[j]) continue
        depth[j]=w
        if(w*fogScale>=FOG) pixels[j]=color
        else {
          const f=this.haze[w*fogScale|0]
          pixels[j]=0xff000000|((blue+(252-blue)*f)<<16)|((g+(241-g)*f)<<8)|(r+(212-r)*f)
        }
      }
    }
  }

  flush() { this.ctx.putImageData(this.image,0,0) }
}
