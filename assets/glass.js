// The MH logo as a real 3D crystal. Written for MH DIGITAL, no outside library.
// It bends the purple crystals behind it (#crystal), tilts to the cursor and turns with a drag or a finger.
(() => {
  const cv = document.getElementById('glass'); if (!cv) return;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, back = document.getElementById('crystal');
  const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  const flat = () => cv.parentNode.classList.add('flat');            // very old phones: a still picture
  if (!gl) return flat();

  // 1. Shape: the two pieces of the logo, cut like crystal (front, bevel, side, bevel, back)
  const M = [[0, 0], [11, 0], [431, 397.5], [851, 0], [862, 0], [862, 559], [723, 559], [723, 255], [431, 551], [138, 255], [138, 559], [0, 559]];
  const H = [[157, 274], [272, 390], [272, 576], [590, 576], [590, 390], [705, 274], [705, 985], [590, 985], [590, 686], [272, 686], [272, 985], [157, 985]];
  const K = 1 / 492.5, cut = 23 * K, deep = 50 * K, data = [], tips = [];
  const inset = p => p.map((v, i) => {                               // move every edge inwards by the width of the cut
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    const n1 = nrm(a, v), n2 = nrm(v, b), k = cut / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [v[0] - (n1[0] + n2[0]) * k, v[1] - (n1[1] + n2[1]) * k];
  });
  const nrm = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [y / l, -x / l]; };   // outwards, points go anticlockwise
  const put = (a, b, c, n, k) => { for (const q of [a, b, c]) data.push(...q, ...n, k); };
  const quad = (a, b, c, d, n, k) => { put(a, b, c, n, k); put(a, c, d, n, k); };
  const ears = p => {                                                // split the face into triangles
    const id = p.map((_, i) => i), out = [], X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let guard = 999;
    while (id.length > 3 && guard--) for (let i = 0; i < id.length; i++) {
      const a = p[id[(i + id.length - 1) % id.length]], b = p[id[i]], c = p[id[(i + 1) % id.length]];
      if (X(a, b, c) <= 1e-9) continue;
      if (id.some(j => { const q = p[j]; return q !== a && q !== b && q !== c && X(a, b, q) > -1e-9 && X(b, c, q) > -1e-9 && X(c, a, q) > -1e-9; })) continue;
      out.push([a, b, c]); id.splice(i, 1); break;
    }
    if (id.length === 3) out.push(id.map(i => p[i])); return out;
  };
  for (const raw of [M, H]) {
    const P = raw.map(([x, y]) => [(x - 431) * K, (492.5 - y) * K]).reverse();
    // the two tiny flat tips of the M share one inner corner
    const same = P.map((v, i) => Math.hypot(v[0] - P[(i + 1) % P.length][0], v[1] - P[(i + 1) % P.length][1]) < 20 * K);
    const Q = [], at = []; P.forEach((v, i) => { const j = (i + P.length - 1) % P.length; if (same[j]) { at[i] = at[j] ?? Q.length - 1; return; } at[i] = Q.length; Q.push(same[i] ? [(v[0] + P[(i + 1) % P.length][0]) / 2, v[1] + 4 * K] : v); });
    if (same[P.length - 1]) at[0] = at[P.length - 1];
    const I = inset(Q), z = deep, y = deep - cut * .9;
    for (const t of ears(I)) { put([...t[0], z], [...t[1], z], [...t[2], z], [0, 0, 1], 0); put([...t[0], -z], [...t[2], -z], [...t[1], -z], [0, 0, -1], 0); }
    P.forEach((a, i) => {
      const j = (i + 1) % P.length, b = P[j], n = nrm(a, b), s = Math.SQRT1_2, A = I[at[i]], B = I[at[j]];
      quad([...a, y], [...b, y], [...B, z], [...A, z], [n[0] * s, n[1] * s, s], 1);
      quad([...b, -y], [...a, -y], [...A, -z], [...B, -z], [n[0] * s, n[1] * s, -s], 1);
      quad([...a, -y], [...b, -y], [...b, y], [...a, y], [n[0], n[1], 0], 2);
    });
    I.forEach(v => tips.push(...v, z));
  }
  const count = data.length / 7;

  // 2. Light: what the glass reflects, and how it bends the picture behind it
  const head = 'precision highp float;', room = `
    vec3 room(vec3 d){
      float u=d.y*.5+.5; vec3 c=mix(vec3(.05,.01,.10),vec3(.36,.20,.62),u*u);
      float a=d.x*.86+d.y*.5; c+=vec3(1.15,1.15,1.2)*smoothstep(.34,.40,a)*smoothstep(.74,.66,a);
      float b=d.x*.8-d.y*.6; c+=vec3(.55,.66,1.0)*smoothstep(-.80,-.74,b)*smoothstep(-.46,-.52,b);
      c+=vec3(1.1)*smoothstep(.80,.90,d.y)+vec3(.45,.2,.7)*smoothstep(-.60,-.86,d.y);
      c+=vec3(.7)*smoothstep(.965,1.,sin(d.x*15.+d.y*9.+d.z*4.)); return c; }`;
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const space = `uniform mat3 R; uniform vec3 S; const float C=4.6; vec4 see(vec3 q){ float w=C-q.z; return vec4(q.xy*S.xy,(w-3.)/3.6*2.*w-w,w); }`;
  let glass, paper, star;
  try {
    glass = make(`attribute vec3 p; attribute vec3 n; attribute float k; varying vec3 N,Q; varying float T; ${space}
      void main(){ N=R*n; Q=R*p; Q.y+=S.z; T=k; gl_Position=see(Q); }`, `${head} varying vec3 N,Q; varying float T; uniform sampler2D B; uniform vec2 Z; uniform float F; ${room}
      void main(){
        vec3 n=normalize(N)*F, v=normalize(vec3(0.,0.,4.6)-Q); float g=clamp(dot(n,v),0.,1.); vec2 uv=gl_FragCoord.xy/Z;
        float cut=step(.5,T), side=step(1.5,T); vec2 o=-n.xy*(.028+.085*cut+.05*side)*(1.15-g*.3); float w=.07+.11*cut;
        vec3 c=vec3(texture2D(B,uv+o*(1.-w)).r,texture2D(B,uv+o).g,texture2D(B,uv+o*(1.+w)).b);
        c=c*mix(1.05,1.02,cut)+vec3(.016,.012,.03);
        vec3 r=reflect(-v,normalize(n+vec3(Q.xy*.16,0.))); float f=pow(1.-g,3.);
        vec3 e=room(r), e2=room(normalize(refract(-v,n,.66)+vec3(Q.xy*.35,.1)));
        c+=e*(.035+.44*cut*(1.-side)+.05*side+.42*f)+e2*cut*(1.-side)*.13*vec3(.92,.98,1.12)+e2*side*.05;
        float band=smoothstep(.16,.0,abs(Q.x*.8+Q.y*.55-r.x*2.2)); c+=vec3(.10,.09,.13)*band*(1.-cut);
        c=min(c,vec3(.72))+.28*(1.-exp(-max(c-.72,0.)*1.7)); gl_FragColor=vec4(c,1.); }`);
    paper = make('attribute vec2 p; varying vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }', `${head} varying vec2 u; uniform sampler2D B; void main(){ gl_FragColor=vec4(texture2D(B,u).rgb,1.); }`);
    star = make(`attribute vec3 p; attribute float i; varying float A; uniform float t,z; ${space} void main(){ vec3 q=R*p; q.y+=S.z; float a=sin(q.x*7.+q.y*5.+t*1.1+i*2.4); A=pow(max(a,0.),14.)*step(-.1,q.z); gl_Position=see(q); gl_PointSize=z*(.35+.65*A); }`,
      `${head} varying float A; void main(){ vec2 d=abs(gl_PointCoord-.5)*2.; float s=max(0.,1.-length(d)); float x=.012/(d.x*d.y+.012)*s*s+pow(s,7.); gl_FragColor=vec4(vec3(1.,.97,1.)*x*A,x*A); }`);
  } catch (e) { console.warn(e); return flat(); }
  const buf = (a) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); return b; };
  const mesh = buf(data), page = buf([-1, -1, 1, -1, -1, 1, 1, 1]), pins = buf(Array.from({ length: tips.length / 3 }, (_, i) => [tips[i * 3], tips[i * 3 + 1], tips[i * 3 + 2], i]).flat());
  const use = (pr, b, parts, size) => { gl.useProgram(pr.p); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; for (const [n, c] of parts) { const l = gl.getAttribLocation(pr.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, size * 4, o * 4); o += c; } };
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  const behind = tex(), inner = tex(), frame = gl.createFramebuffer(), depth = gl.createRenderbuffer(), copy = document.createElement('canvas'), cx = copy.getContext('2d');
  let W = 0, HH = 0;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || (w === W && h === HH)) return;
    W = cv.width = w; HH = cv.height = h; copy.width = Math.min(760, w); copy.height = Math.round(copy.width * h / w);
    gl.bindTexture(gl.TEXTURE_2D, inner); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, HH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, HH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, inner, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  // 3. Movement
  let ry = still ? -.42 : -6.6, rx = .06, vy = 0, turn = 0, mx = 0, my = 0, drag = null, last = 0, on = true, raf = 0, begun = 0;
  const draw = t => {
    size(); if (!W) return;
    const cy = Math.cos(ry), sy = Math.sin(ry), c = Math.cos(rx), s = Math.sin(rx), R = new Float32Array([cy, sy * s, -sy * c, 0, c, s, sy, -cy * s, cy * c]);
    const asp = W / HH, zoom = Math.min(4, asp * 4), S = [zoom / asp, zoom, still ? 0 : Math.sin(t / 1500) * .025];
    if (back && back.width) { const b = cv.getBoundingClientRect(), k = back.width / innerWidth; cx.fillStyle = '#150220'; cx.fillRect(0, 0, copy.width, copy.height); cx.drawImage(back, b.left * k, b.top * k, b.width * k, b.height * k, 0, 0, copy.width, copy.height); }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, behind); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
    gl.viewport(0, 0, W, HH); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.disable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); use(paper, page, [['p', 2]], 2); gl.uniform1i(paper.u.B, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    use(glass, mesh, [['p', 3], ['n', 3], ['k', 1]], 7); gl.uniformMatrix3fv(glass.u.R, false, R); gl.uniform3f(glass.u.S, ...S); gl.uniform2f(glass.u.Z, W, HH); gl.uniform1i(glass.u.B, 0);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(glass.u.F, -1); gl.drawArrays(gl.TRIANGLES, 0, count);          // far walls, seen through the glass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, inner); gl.cullFace(gl.BACK); gl.uniform1f(glass.u.F, 1); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(star, pins, [['p', 3], ['i', 1]], 4); gl.uniformMatrix3fv(star.u.R, false, R); gl.uniform3f(star.u.S, ...S); gl.uniform1f(star.u.t, still ? 2 : t / 1000); gl.uniform1f(star.u.z, HH * .17); gl.drawArrays(gl.POINTS, 0, tips.length / 3);
  };
  if (still) { const once = () => draw(0); once(); addEventListener('resize', once); setTimeout(once, 300); return; }
  const step = t => {
    raf = 0; const d = Math.min(50, t - (last || t)); last = t;
    if (!document.documentElement.classList.contains('load')) {
      begun += d; if (!drag) { turn += vy * d; vy *= Math.pow(.94, d / 16); }
      if (!drag && Math.abs(vy) < .0004) turn += (Math.round(turn / Math.PI) * Math.PI - turn) * Math.min(1, d / 700);        // comes back to face the visitor
      const sway = Math.sin(t / 2600) * .34, ty = turn + sway + mx * .5, tx = .05 + Math.sin(t / 3300) * .05 + my * .32;
      ry += (ty - ry) * Math.min(1, d / (drag ? 45 : 330)); rx += (tx - rx) * Math.min(1, d / 260);
    }
    draw(t); if (on && !document.hidden) raf = requestAnimationFrame(step);
  };
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };
  addEventListener('pointermove', e => {
    if (drag) { const x = e.clientX - drag.x; drag.x = e.clientX; turn += x * .0105; vy = x * .0105 / Math.max(8, e.timeStamp - drag.t); drag.t = e.timeStamp; }
    else if (e.pointerType !== 'touch') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }
  }, { passive: true });
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, t: e.timeStamp }; vy = 0; cv.classList.add('held'); });
  const drop = () => { drag = null; cv.classList.remove('held'); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { vy = k * .009; e.preventDefault(); } });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); on = false; flat(); });
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) go(); }).observe(cv); document.addEventListener('visibilitychange', go); go();
})();
