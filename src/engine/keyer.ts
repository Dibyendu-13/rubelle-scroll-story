/**
 * WebGL chroma-green keyer. One full-screen quad, two RGB textures holding the two
 * frames around the current scroll time, cross-faded by `m` so the scrub stays smooth.
 */

const VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";

const FS = [
  "precision mediump float;varying vec2 v;uniform sampler2D A,B;uniform float m,ds;",
  "void main(){",
  " vec3 c=mix(texture2D(A,v).rgb,texture2D(B,v).rgb,m);",
  " float mx=max(c.r,c.b);",
  " float d=c.g-mx;",
  " float a=1.-smoothstep(.10,.38,d);",
  // grey-green haze in the backdrop: greener than red with as much blue as red
  " a*=1.-smoothstep(0.,.05,c.g-c.r)*smoothstep(-.06,0.,c.b-c.r);",
  // un-mix the green
  " if(a<.999){c=clamp((c-(1.-a)*vec3(.05,.97,.08))/max(a,.25),0.,1.);}",
  // spill clamp
  " c.g=min(c.g,max(c.r,c.b)*.96);",
  // extra despill (video 2): motion-blurred crumbs carry green the plain clamp leaves olive
  " c.g=mix(c.g,min(c.g,(c.r+c.b)*.5+.02),ds);",
  // lift the coulis toward ruby
  " float red=clamp((c.r-max(c.g,c.b))*2.2,0.,1.);",
  " c=mix(c,c*vec3(1.08,1.1,1.0)+vec3(0.,0.,.05)*c.r,red);",
  " gl_FragColor=vec4(c*a,a);",
  "}",
].join("\n");

export type FrameSource = TexImageSource;

export class Keyer {
  private gl: WebGLRenderingContext;
  private texA: WebGLTexture;
  private texB: WebGLTexture;
  private keyA: string | null = null;
  private keyB: string | null = null;
  private uMix: WebGLUniformLocation | null;
  private uDs: WebGLUniformLocation | null;

  private constructor(
    private canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    prog: WebGLProgram,
  ) {
    this.gl = gl;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const mk = (unit: number) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 255, 0, 255]));
      return t;
    };
    this.texA = mk(0);
    this.texB = mk(1);
    gl.uniform1i(gl.getUniformLocation(prog, "A"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "B"), 1);
    this.uMix = gl.getUniformLocation(prog, "m");
    this.uDs = gl.getUniformLocation(prog, "ds");
  }

  static create(canvas: HTMLCanvasElement): Keyer | null {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!gl) return null;
    const sh = (type: number, src: string) => {
      const o = gl.createShader(type)!;
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    return new Keyer(canvas, gl, prog);
  }

  /** Forget what the textures hold (after the canvas is resized). */
  invalidate() {
    this.keyA = this.keyB = null;
  }

  private upload(unit: number, tex: WebGLTexture, src: FrameSource) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
  }

  render(srcA: FrameSource, kA: string, srcB: FrameSource, kB: string, mix: number, despill: number) {
    const gl = this.gl;
    if (kA !== this.keyA) {
      if (kA === this.keyB) {
        // The frame we need is already in the other texture: swap roles instead of uploading.
        [this.texA, this.texB] = [this.texB, this.texA];
        [this.keyA, this.keyB] = [this.keyB, this.keyA];
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texA);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.texB);
      } else {
        this.upload(0, this.texA, srcA);
        this.keyA = kA;
      }
    }
    if (kB !== this.keyB) {
      this.upload(1, this.texB, srcB);
      this.keyB = kB;
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(this.uMix, mix);
    gl.uniform1f(this.uDs, despill);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
