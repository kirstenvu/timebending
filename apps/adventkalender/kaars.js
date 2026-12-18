/* Het verjaardagskaarsje van dag 22. Gebruikt in de kalender (app.js) en op de pagina van de brief (brief.html). */
window.Kaars = (function () {
const FS=`precision highp float;uniform float t,wy,lit,lean,rk;uniform vec2 r;
float h(vec2 v){v=mod(v,289.);return fract(sin(dot(v,vec2(12.99,78.23)))*43758.5);}
float n(vec2 v){vec2 i=floor(v),u=fract(v);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fb(vec2 v){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(v);v=v*2.03+7.1;a*=.5;}return s;}
void main(){float H=r.y/r.x;vec2 p=vec2(gl_FragCoord.x/r.x-.5,gl_FragCoord.y/r.x-H*(1.-wy));
 float fl=.5*n(vec2(t*1.7,3.))+.3*n(vec2(t*4.1,8.))+.2*n(vec2(t*8.,1.));
 float L=lit*(.84+.3*fl);
 vec3 c=mix(vec3(.045,.014,.042),vec3(.095,.032,.1),clamp((p.y+.6)/1.6,0.,1.));
 float af=length((p-vec2(0.,.1))*vec2(1.,.82));
 c+=L*(vec3(.95,.4,.11)*exp(-af*af*15.)*.36+vec3(.5,.15,.2)*exp(-af*3.)*.42);
 for(int i=0;i<12;i++){float j=float(i);vec2 q=vec2(h(vec2(j,1.))-.5,h(vec2(j,4.))*1.5-.6);q.y+=.02*sin(t*.2+j);
  float R=.022+.04*h(vec2(j,7.)),d=length(p-q);
  c+=vec3(.95,.6,.28)*smoothstep(R,R*.8,d)*(.6+.4*smoothstep(R*.6,R,d))*(.018+.05*lit)*(.5+.5*sin(t*.5+j*2.));}
 // kaarsje met gouden spiraal
 float R=.029,y=-p.y-.035,x=p.x/R;
 float rand=.006*x*x-.002;
 if(abs(x)<1.&&y>rand){float nz=sqrt(1.-x*x),hk=asin(x);
  float s=fract((y*9.)+hk/6.2832);float g=smoothstep(0.,.04,s)*smoothstep(.36,.32,s);
  vec3 was=mix(vec3(.62,.42,.66),vec3(.98,.9,.82),.55),go=vec3(.95,.68,.26);
  vec3 m=mix(was,go,g);float sp=pow(max(0.,1.-abs(x+.38)*1.9),4.);
  float dal=exp(-y*5.2);
  vec3 k=m*(.12+.24*nz)+m*L*(.22+.78*nz)*dal*.95;
  k+=vec3(1.,.55,.2)*L*exp(-y*17.)*.75*(.5+.5*nz)*(1.-.5*g);
  k+=vec3(1.,.9,.7)*sp*(.05+.4*L*dal)*(.5+g);
  c=mix(c,k,smoothstep(1.,.93,abs(x))*smoothstep(.62,.2,y));}
 float kz=length(vec2(p.x/R,(p.y+.035)/.0075));
 c=mix(c,vec3(.2,.13,.17)+vec3(1.,.68,.34)*L*(1.05-.35*kz),smoothstep(1.,.9,kz));
 // lont
 float ly=p.y+.037,lx=p.x-.05*ly*sin(ly*30.);
 float lo=smoothstep(.0042,.0026,abs(lx))*step(0.,ly)*smoothstep(.051,.047,ly);
 float gloei=smoothstep(.026,.05,ly)*(.35*lit+exp(-rk*.9)*step(rk,20.));
 // vlam
 float fh=.27*lit*(.94+.1*fl);vec3 V=vec3(0.);float A=0.;
 if(lit>.02){float q=(p.y+.017)/fh;if(q>0.&&q<1.){
  float ww=p.x-lean*q*q*.16-(n(vec2(q*2.2-t*2.1,t*.5))-.5)*.034*q*q;
  float w=.098*pow(q,.48)*pow(1.-q,.8)*(.55+.45*lit);float d=abs(ww)/max(w,.0005);
  A=smoothstep(1.05,.55,d);float ker=smoothstep(.95,.1,d);
  vec3 hot=mix(vec3(1.,.5,.1),vec3(1.,.87,.5),ker);hot=mix(hot,vec3(1.,.97,.84),ker*smoothstep(.16,.5,q)*smoothstep(1.,.62,q));
  float voet=smoothstep(.24,.02,q);
  V=mix(hot*1.12,vec3(.16,.2,.72)*(.35+.65*smoothstep(.2,1.,d)),voet*.85);
  A*=mix(1.,.5,voet)*smoothstep(0.,.05,q);}
  vec2 e=vec2(p.x-lean*.04,p.y-.085);c+=vec3(1.,.56,.2)*lit*exp(-dot(e*vec2(1.5,.95),e*vec2(1.5,.95))*75.)*.5*(.8+.4*fl);}
 c=mix(c,V,A);
 c=mix(c,mix(vec3(.03,.015,.02),vec3(1.,.38,.08),clamp(gloei,0.,1.)),lo*(1.-.35*A));
 // rook
 if(rk<14.&&p.y>0.){float hg=p.y/max(.001,rk*.2);if(hg<1.){float k=p.y;
  float zw=(fb(vec2(k*4.-t*.55,t*.13))-.47)*.5*smoothstep(0.,.5,k);
  float br=.006+.075*k;float d=(p.x-zw)/br;float s=exp(-d*d*1.6)*(.35+.9*fb(vec2(d*1.3,k*9.-t*1.4)));
  c+=vec3(.62,.5,.55)*s*smoothstep(1.,.6,hg)*smoothstep(13.,5.,rk)*exp(-k*1.5)*.46;}}
 c*=1.-.35*smoothstep(.35,.75,abs(p.x));c+=(h(gl_FragCoord.xy+t)-.5)*.012;
 gl_FragColor=vec4(c,1.);}`;
return function (cv, o) {
  const rust = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const b = { y: o.y, doelY: o.y, lit: o.lit || 0, aan: o.lit || 0, lean: 0, kick: 0, rook: 99, bij: null };
  const g = cv.getContext('webgl', { alpha: false }); let U = null, raf = 0, vorig = performance.now(), klok = 0;
  if (g) try {
    const mk = (k, s) => { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw g.getShaderInfoLog(x); return x; }, P = g.createProgram();
    g.attachShader(P, mk(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); g.attachShader(P, mk(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    U = {}; for (const k of ['t', 'wy', 'lit', 'lean', 'rk', 'r']) U[k] = g.getUniformLocation(P, k);
  } catch (e) { console.error(e); U = null; }
  const lus = ms => {
    raf = requestAnimationFrame(lus);
    const dt = Math.min(.1, Math.max(0, (ms - vorig) / 1000)); vorig = ms; klok += dt;
    b.y += (b.doelY - b.y) * Math.min(1, dt * (rust ? 99 : 1.7)); b.lit += (b.aan - b.lit) * Math.min(1, dt * (b.aan > b.lit ? 1.5 : 11)); if (b.lit < .004) b.lit = 0;
    b.lean += (Math.max(-1.5, Math.min(1.5, b.kick)) - b.lean) * Math.min(1, dt * 14); b.kick *= Math.exp(-dt * 4); b.rook += dt;
    if (b.bij) b.bij(dt);
    const w = cv.clientWidth; if (!U || !w) return;
    const D = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * D), H = Math.round(cv.clientHeight * D);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; g.viewport(0, 0, W, H); }
    const q = cv.getBoundingClientRect(); if (q.bottom < 0 || q.top > innerHeight) return;
    g.uniform1f(U.t, rust ? 4 : klok % 900); g.uniform1f(U.wy, b.y); g.uniform1f(U.lit, b.lit); g.uniform1f(U.lean, b.lean); g.uniform1f(U.rk, rust ? 99 : b.rook); g.uniform2f(U.r, W, H);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
  raf = requestAnimationFrame(lus);
  b.stop = () => { cancelAnimationFrame(raf); const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  return b;
};
})();
