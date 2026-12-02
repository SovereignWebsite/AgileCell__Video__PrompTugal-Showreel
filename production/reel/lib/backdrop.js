// The film's constant backdrop (Dinis, after v0.3: "a constant background that you come in and out"): warm paper, slow
// drifting Algarve light and faint contour lines, drawn with one WebGL fragment shader under every shot (except those
// listed in timeline.backdrop.off). A pure function of t: the same t gives the same frame.
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;uniform vec2 R;uniform float T;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/R;vec2 q=vec2(uv.x*R.x/R.y,uv.y);
 vec3 paper=vec3(.965,.953,.925),sun=vec3(.953,.714,.282),ochre=vec3(.851,.557,.227),ink=vec3(.071,.075,.09);
 // two slow light pools drifting across, like late sun through shutters
 vec2 a=vec2(1.25+.35*sin(T*.07),.78+.08*cos(T*.05)),b=vec2(.35+.25*cos(T*.06+1.),.25+.1*sin(T*.045));
 float la=exp(-dot(q-a,q-a)*2.2),lb=exp(-dot(q-b,q-b)*3.5);
 vec3 c=paper; c=mix(c,mix(paper,sun,.55),la*.42); c=mix(c,mix(paper,ochre,.35),lb*.22);
 // faint contour lines of a slowly shifting relief (the barrocal hills)
 float e=fbm(q*1.6+vec2(T*.012,-T*.008)); float l=abs(fract(e*9.)-.5); float line=smoothstep(.045,.0,l)*.065;
 c=mix(c,mix(c,ink,.6),line);
 // vignette and fine grain
 float v=smoothstep(1.25,.35,length(uv-.5)); c*=mix(.93,1.,v);
 c+= (h(gl_FragCoord.xy+floor(T*24.))-.5)*.018;
 gl_FragColor=vec4(c,1.);}`;
export function backdrop(canvas) {
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T');
  return (t) => { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}
