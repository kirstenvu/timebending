/* De jurk in 3D. Van opzij een jurk, van boven een kompasroos: het is steeds dezelfde rok. */
const Rok = (() => {
  const cv = document.getElementById('gl'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  const S = { wijd: 0, roos: 0, spin: Math.PI, lag: 0, kijk: .12, zoom: 1, cy: 0, kies: -1, gloed: 0, t: 0, zij: 0 };
  if (!gl) return { S, ok: false, maat() { }, teken() { }, zijde() { }, film() { }, midden: () => [cv.clientWidth / 2, cv.clientHeight / 2 * (1 - S.cy)], straal: () => S.zoom * cv.clientHeight / 2 };
  const V = `attribute vec2 a;uniform float wijd,roos,spin,lag,kijk,zoom,cy,asp,t,deel;varying vec3 n,w;varying vec2 q;varying float th;
  float pr(float v){return v<.12?mix(.15,.145,v/.12):v<.36?mix(.145,.235,smoothstep(.12,.36,v)):v<.52?mix(.235,.25,smoothstep(.36,.52,v)):v<.62?mix(.25,.075,smoothstep(.52,.62,v)):v<.8?.07:v<.84?mix(.07,.085,(v-.8)/.04):v<.87?.085:v<.9?.025:.052*sqrt(max(0.,1.-pow((v-.95)/.05,2.)));}
  vec3 P(float a0,float v){
    if(deel>.5){float r=pr(v);float A=a0+spin;return vec3(sin(A)*r,v*.69*(1.-.6*roos),cos(A)*r*mix(.8,1.,roos));}
    float A=a0+spin-lag*v*v;
    float r0=.145+.77*pow(v,.82),y0=-1.74*v+.03*v*v;
    float r1=.10+1.0*v,y1=-.16*v;
    float r=mix(r0,r1,wijd),y=mix(y0,y1,wijd);
    float c=abs(cos(4.*a0)),p=pow(c,1.6);
    r*=1.+(1.-roos)*v*(.042*cos(13.*a0+v*2.4)+.03*cos(7.*a0-t)+.018*cos(29.*a0));float ff=abs(fract(a0*8./6.2831853+.5)-.5)*2.;ff=sqrt(ff*ff+.002);float R=mix(.88,1.22,step(0.,cos(4.*a0)));r*=mix(1.,1./mix(1./R,1./.52,ff),roos*v*v);
    y+=v*((1.-roos)*wijd*(.09*cos(6.*a0+t*2.)+.05*cos(11.*a0-t*1.3))+roos*.07*(p-.4)+.012*sin(t*1.7+a0*3.));
    return vec3(sin(A)*r,y,cos(A)*r);}
  void main(){float a0=a.x*6.2831853;vec3 p=P(a0,a.y);vec3 d1=P(a0+.012,a.y)-P(a0-.012,a.y),d2=P(a0,min(1.,a.y+.012))-P(a0,max(0.,a.y-.012));
    vec3 m=normalize(cross(d2,d1)+vec3(0.,1e-6,0.));float s=sin(kijk),c=cos(kijk);
    w=vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);n=vec3(m.x,m.y*c-m.z*s,m.z*c+m.y*s);q=a;th=a0;
    float D=5.4,k=D-w.z;gl_Position=vec4(w.x*zoom*D/asp,w.y*zoom*D+cy*k,(k-5.4)/3.6*k,k);}`;
  const F = `precision highp float;varying vec3 n,w;varying vec2 q;varying float th;uniform float roos,deel,kies,gloed,t,lag,kijk;uniform sampler2D zij,tak;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){vec3 N=normalize(n);if(N.z<0.)N=-N;float vl=q.y;vec2 zu=vec2(th*.95493-vl*.5,vl*.62+.1);float lu=dot(texture2D(zij,zu).rgb,vec3(.3,.5,.2))*.62+dot(texture2D(zij,zu*vec2(2.,1.3)+.37).rgb,vec3(.3,.5,.2))*.38;lu=smoothstep(.10,.66,lu);vec3 L=normalize(vec3(-.45,.65,.75)),H=normalize(L+vec3(0.,0.,1.));
    float d=max(0.,dot(N,L)),sp=pow(max(0.,dot(N,H)),26.),fr=pow(1.-N.z,2.2);
    float li=clamp(lu*.60+d*d*d*.62-.24,0.,1.);/* begint in het pruimpaars van de echte jurk en verkleurt tijdens het draaien naar het paars van het kompas */float kl2=smoothstep(.10,1.5,kijk);vec3 pd=mix(vec3(.085,.012,.045),vec3(.075,.012,.10),kl2),pm=mix(vec3(.34,.085,.19),vec3(.36,.085,.44),kl2),ph=mix(vec3(.66,.30,.47),vec3(.74,.46,.84),kl2);vec3 paars=mix(pd,pm,smoothstep(0.,.58,li));paars=mix(paars,ph,smoothstep(.55,1.,li)*.8);vec3 goud=mix(vec3(.42,.25,.07),vec3(1.,.86,.52),d)+sp*.7;
    vec3 c;float v=q.y;
    if(deel>.5){if(v<.40){c=paars*(.85+.15*sin(v*70.+th*3.))+sp*mix(vec3(.72,.46,.58),vec3(.75,.5,.9),kl2)+fr*mix(vec3(.30,.10,.20),vec3(.35,.15,.45),kl2);c=mix(c,goud,smoothstep(.385,.395,v)+smoothstep(.03,.02,v));}
      else if(v<.80){c=vec3(.93,.84,.72)*(.35+.75*d);c=mix(c,vec3(.30,.09,.42)*(.4+.8*d)+sp*.4,max(roos,smoothstep(.62,1.25,kijk)));c=mix(c,goud,roos*smoothstep(.54,.52,v));}else c=goud;gl_FragColor=vec4(c,1.);return;}
    float u=th*8./6.2831853,f=fract(u+.5)-.5;float id=mod(floor(u+.5),8.);
    vec3 licht=mix(vec3(.42,.15,.57),vec3(.81,.57,.92),d),donker=mix(vec3(.12,.02,.17),vec3(.32,.07,.40),d);
    vec3 rz=f>0.?licht:donker;if(mod(id,2.)>.5)rz=mix(rz,f>0.?vec3(.97,.82,.52)*(.4+d*.62):vec3(.50,.31,.10)*(.45+d*.6),1.);
    c=mix(paars,rz,roos*smoothstep(.12,.22,v));c*=mix(1.,.62+.62*lu,roos);c+=sp*mix(vec3(.66,.38,.50),vec3(.62,.36,.66),kl2)*(.06+.34*lu)+fr*vec3(.10,.03,.12)*(1.-roos*.6);{vec2 k=vec2(fract(th*12./6.2831853+.5),0.);float vv=(v-.50)/.46;k.x=mix(k.x,1.-k.x,step(.5,fract(th*6./6.2831853+.25)));if(vv>0.&&vv<1.&&roos<.99){vec4 tk=texture2D(tak,vec2((k.x-.5)*1.5+.5,vv));float in1=step(0.,(k.x-.5)*1.5+.5)*step((k.x-.5)*1.5+.5,1.);c=mix(c,tk.rgb/max(tk.a,.05)*(.35+.95*d)+sp*.5,smoothstep(.25,.7,tk.a)*in1*(1.-roos));}}
    float g=0.;
    g=max(g,smoothstep(mix(.982,.966,roos),mix(.988,.974,roos),v));
    g=max(g,roos*smoothstep(.12,.2,v)*(smoothstep(.02/(v+.2),.008/(v+.2),abs(f))));
    g=max(g,roos*smoothstep(.485,.493,abs(f)));
    c=mix(c,goud,g);
    float tw=h(floor(vec2(th*38.,v*46.)));float k=step(.965,tw)*pow(.5+.5*sin(t*3.+tw*900.),6.);vec2 z=fract(vec2(th*38.,v*46.))-.5;c+=(1.-roos)*k*smoothstep(.32,.0,length(z))*vec3(1.,.88,.6);
    if(kies>-.5){float bij=step(abs(id-kies),.5);c*=mix(1.,bij>.5?1.28:.62,gloed);c+=bij*gloed*vec3(.20,.13,.04);}
    gl_FragColor=vec4(c,1.);}`;
  const VZ = 'attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a*2.-1.,.9,1.);}';
  const FZ = `precision highp float;varying vec2 u;uniform sampler2D b,b2;uniform float t,alf,ap,opn,vh,mx;uniform vec3 vg;
  void main(){vec2 p=u;p.x=(p.x-.5)*ap+.5;p=(p-.5)*.9+.5;float a=sin(p.y*5.+t*.7+sin(p.x*4.+t*.5)*1.4),e=cos(p.x*6.-t*.55+a);p+=vec2(a,e)*.007;
  vec2 d=(u-vg.xy)*vec2(1.,vh);float l=length(d),g=exp(-l*7.)*vg.z;p-=d/max(l,.02)*g*.075*(1.+.5*sin(l*34.-t*7.));
  vec3 c=mix(texture2D(b2,vec2(p.x,1.-p.y)).rgb,texture2D(b,vec2(p.x,1.-p.y)).rgb,mx);c*=1.+g*.55;
  vec2 k=vec2(.5+.34*sin(t*.55),.62+.10*cos(t*.8));float lamp=exp(-pow(length((u-k)*vec2(1.,vh))*3.1,2.));
  c*=mix(lamp*.62,1.,opn);c*=1.-.80*smoothstep(.60,.02,u.y);gl_FragColor=vec4(c*alf,alf);}`;
  /* De foto zelf, om de as van de jurk gelegd. Bij draai 0 is dit exact de foto. */
  const VP = `attribute vec2 a;attribute vec2 b;attribute vec4 kb;attribute vec2 kr;uniform float spin,kijk,zoom,cy,asp,diep,roos;varying float th,yy,nz;varying vec2 rnd,L,Lb,Ll,Lr;
  void main(){L=b/1080.;Lb=kb.xy/1080.;Ll=kb.zw/1080.;Lr=kr/1080.;th=(a.x-.5)*6.2831853;yy=a.y;float A=th+spin,hw=(b.y-b.x)*.5/556.,c=((b.y+b.x)*.5-540.)/556.*(1.-diep);
    float h=step(.0,.2407-a.y);float y=(390.-a.y*1620.)/556.;y*=mix(1.,1.-.6*roos,h);float dz=mix(.97,.72,h);
    vec3 p=vec3(c+sin(A)*hw,y,cos(A)*hw*dz*diep);float s=sin(kijk),k=cos(kijk);vec3 w=vec3(p.x,p.y*k-p.z*s,p.z*k+p.y*s);nz=cos(A)*k+.3*s;rnd=vec2(a.x*60.,a.y*70.);
    float D=5.4,q=D-w.z;gl_Position=vec4(w.x*zoom*D/asp,w.y*zoom*D+cy*q,(q-5.4-.03*(1.-diep))/3.6*q,q);}`;
  const FP = `precision highp float;varying float th,yy,nz;varying vec2 rnd,L,Lb,Ll,Lr;uniform sampler2D f,g,fl,fr;uniform float diep,op,vel,rand,t;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){if(nz<-.02&&diep<.5)discard;vec3 c=vec3(0.);
    for(int i=-3;i<4;i++){float a=th+float(i)*vel*.0036;float s=sin(a),l=asin(clamp(s,-1.,1.))*.63662;float u=mix(s,l,diep*.85);float k=mix(.494,yy<.25?.44:.488,diep);vec3 vo=texture2D(f,vec2(mix(L.x,L.y,.5+k*u),yy)).rgb;
      /* rondom vier foto's van de jurk: voor, de zijkant met de strik, achter en de andere zijkant. Elke kant neemt het over als hij naar je toe draait */
      float z=smoothstep(.3,.9,diep),sl=sin(a-1.5707963),sr=sin(a+1.5707963);
      float ul=mix(sl,asin(clamp(sl,-1.,1.))*.63662,diep*.85),ur=mix(sr,asin(clamp(sr,-1.,1.))*.63662,diep*.85);
      vec4 tl=texture2D(fl,vec2(mix(Ll.x,Ll.y,.5+.494*ul),yy)),tr=texture2D(fr,vec2(mix(Lr.x,Lr.y,.5+.494*ur),yy));
      float cf=cos(a),wf=pow(max(cf,0.),4.),wb=pow(max(-cf,0.),4.)*z,wl=pow(max(sin(a),0.),4.)*z*tl.a,wr=pow(max(-sin(a),0.),4.)*z*tr.a;
      if(wb+wl+wr<.001){c+=vo;}else{vec3 vb=texture2D(g,vec2(mix(Lb.x,Lb.y,.5-.494*u),yy)).rgb;
        if(wf+wb<.001){wf=step(0.,cf);wb=1.-wf;}c+=(vo*wf+vb*wb+tl.rgb*wl+tr.rgb*wr)/(wf+wb+wl+wr);}}c/=7.;
    c*=mix(1.,.42+.66*max(0.,nz),diep);
    float n=no(rnd*.7)*.5+no(rnd*2.1)*.5;float gr=op*1.75-.35+(yy-.6)*.35;float e=n-gr;if(yy>.245||op>1.){if(e<0.)discard;c=mix(c,vec3(1.,.83,.45)*1.5,smoothstep(.10,.0,e)*step(.001,op));}
    float m=clamp(yy/.16,0.,1.)*clamp((1.-yy)/.12,0.,1.);m=mix(m,1.,rand);gl_FragColor=vec4(c*m,m);}`;
  function prog(v, f) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b'); gl.bindAttribLocation(p, 2, 'kb'); gl.bindAttribLocation(p, 3, 'kr'); gl.linkProgram(p); return p; }
  const p1 = prog(V, F), p2 = prog(VZ, FZ), p3 = prog(VP, FP), U = {}, U3 = {}, UT = {}; ['wijd', 'roos', 'spin', 'lag', 'kijk', 'zoom', 'cy', 'asp', 't', 'deel', 'kies', 'gloed'].forEach(k => U[k] = gl.getUniformLocation(p1, k));
  const A = 256, R = 56, pts = [], idx = [];
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) pts.push(i / A, j / R);
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); }
  const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; };
  const B = buf(pts), Q = buf([0, 0, 1, 0, 0, 1, 1, 1]), I = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const PR = PROFIEL.y.length - 1, PA = 160, pp = [], pb = [], pk = [], pkr = [], pi = [];
  for (let j = 0; j <= PR; j++) for (let i = 0; i <= PA; i++) { pp.push(i / PA, PROFIEL.y[j] / 1620); pb.push(PROFIEL.lo[j], PROFIEL.hi[j]); const K = typeof PROFIEL_KANT != 'undefined' ? PROFIEL_KANT : { achter: PROFIEL, links: PROFIEL, rechts: PROFIEL }; pk.push(K.achter.lo[j], K.achter.hi[j], K.links.lo[j], K.links.hi[j]); pkr.push(K.rechts.lo[j], K.rechts.hi[j]); }
  for (let j = 0; j < PR; j++) for (let i = 0; i < PA; i++) { const k = j * (PA + 1) + i; pi.push(k, k + 1, k + PA + 1, k + 1, k + PA + 2, k + PA + 1); }
  const BP = buf(pp), BB = buf(pb), BK = buf(pk), BKR = buf(pkr), IP = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, IP); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(pi), gl.STATIC_DRAW);
  ['spin', 'kijk', 'zoom', 'cy', 'asp', 'diep', 'roos', 'op', 'vel', 'rand', 't', 'f', 'g', 'fl', 'fr'].forEach(k => U3[k] = gl.getUniformLocation(p3, k)); ['zij', 'tak'].forEach(k => UT[k] = gl.getUniformLocation(p1, k));
  const TX = {};
  function plaatje(naam, src, b, h, rep) { return new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = b; c.height = h; c.getContext('2d').drawImage(im, 0, 0, b, h); const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, rep ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE)); TX[naam] = x; ok(); }; im.onerror = ok; im.src = src; }); }
  plaatje('foto', 'img/jurk-los.jpg', 1024, 2048); plaatje('achter', 'img/jurk-achter.jpg', 1024, 2048); plaatje('links', 'img/jurk-links.webp', 1024, 2048); plaatje('rechts', 'img/jurk-rechts.webp', 1024, 2048); plaatje('zij', 'img/satijn.jpg', 512, 1024, true); plaatje('tak', 'img/takje.png', 256, 512);
  const zet = (slot, x, u) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, x || null); gl.uniform1i(u, slot); };
  gl.enableVertexAttribArray(0); gl.enable(gl.DEPTH_TEST);
  let W = 1, H = 1, tex = null, ta = 1, film = null, ftex = null, klaar = false, otex = null, mx = 1, vt = 0, vn = 0; /* het filmpje begint steeds opnieuw: het laatste beeld vloeit over in het eerste */
  function maat(w, h, dd) { const d = dd || Math.min(2, devicePixelRatio || 1); W = w; H = h; cv.width = w * d; cv.height = h * d; gl.viewport(0, 0, cv.width, cv.height); }
  function zijde(src) { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024); ta = im.height / im.width; tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }; im.src = src; }
  function teken(jurk) {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (S.zij > .003 && tex) { gl.useProgram(p2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, Q); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform1f(gl.getUniformLocation(p2, 't'), S.t); gl.uniform1f(gl.getUniformLocation(p2, 'alf'), S.zij); gl.uniform1f(gl.getUniformLocation(p2, 'opn'), S.opn || 0); gl.uniform1f(gl.getUniformLocation(p2, 'vh'), H / W); gl.uniform3f(gl.getUniformLocation(p2, 'vg'), S.vx || 0, S.vy || 0, S.vz || 0); { const n = performance.now(); mx = Math.min(1, mx + Math.min(.1, (n - vn) / 1000) / 1.5); vn = n; } if (film && film.readyState > 1 && !film.paused) { if (klaar && film.currentTime < vt - .5) { const h = otex; otex = ftex; ftex = h; mx = 0; } else if (!klaar) mx = 0; vt = film.currentTime; if (!ftex) { ftex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ftex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)); } gl.bindTexture(gl.TEXTURE_2D, ftex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, film); ta = film.videoHeight / film.videoWidth; klaar = true; } catch (e) { } } if (klaar) gl.bindTexture(gl.TEXTURE_2D, ftex); gl.uniform1f(gl.getUniformLocation(p2, 'mx'), klaar ? mx * mx * (3 - 2 * mx) : 1); gl.uniform1i(gl.getUniformLocation(p2, 'b2'), 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, klaar && mx < 1 && otex ? otex : tex); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(gl.getUniformLocation(p2, 'ap'), Math.min(1, W / H * ta)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (!jurk) return;
    if (S.foto && TX.foto) { gl.useProgram(p3); zet(0, TX.foto, U3.f); zet(1, TX.achter || TX.foto, U3.g); zet(2, TX.links || TX.foto, U3.fl); zet(3, TX.rechts || TX.foto, U3.fr); gl.bindBuffer(gl.ARRAY_BUFFER, BP); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, BB); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(2); gl.bindBuffer(gl.ARRAY_BUFFER, BK); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(3); gl.bindBuffer(gl.ARRAY_BUFFER, BKR); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, IP);
      ['kijk', 'zoom', 'cy', 'diep', 'roos', 'op', 'vel', 'rand', 't'].forEach(k => gl.uniform1f(U3[k], S[k] || 0)); gl.uniform1f(U3.spin, S.spin - Math.PI); gl.uniform1f(U3.asp, W / H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, pi.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); if (!S.op) return; }
    gl.useProgram(p1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I); zet(0, TX.zij, UT.zij); zet(1, TX.tak, UT.tak); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ['wijd', 'roos', 'spin', 'lag', 'kijk', 'zoom', 'cy', 't', 'kies', 'gloed'].forEach(k => gl.uniform1f(U[k], S[k])); gl.uniform1f(U.asp, W / H);
    for (const d of S.foto && S.roos < .05 ? [0] : [0, 1]) { gl.uniform1f(U.deel, d); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
  }
  return { S, ok: true, cv, maat, teken, zijde, film(v) { if (film && film !== v) film.pause(); film = v; klaar = false; otex = null; vt = 0; }, midden: () => [W / 2, H / 2 * (1 - S.cy)], straal: () => S.zoom * H / 2 };
})();
