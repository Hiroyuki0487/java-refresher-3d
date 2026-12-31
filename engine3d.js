// Lightweight, zero-dependency WebGL 3D Engine for JVM Odyssey
// Supports Blinn-Phong + hemisphere lighting, fog, sky gradient, canvas-textured billboards,
// alpha/emissive objects, particle bursts, and ray-sphere picking.

export const Mat4 = {
  create() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  },
  identity(out) {
    out.fill(0);
    out[0] = out[5] = out[10] = out[15] = 1;
    return out;
  },
  perspective(out, fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy / 2);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    return out;
  },
  lookAt(out, eye, center, up) {
    let zx = eye[0] - center[0];
    let zy = eye[1] - center[1];
    let zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[4] = xy; out[8] = xz; out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[1] = yx; out[5] = yy; out[9] = yz; out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[2] = zx; out[6] = zy; out[10] = zz; out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[3] = 0;  out[7] = 0;  out[11] = 0;  out[15] = 1;
    return out;
  },
  multiply(out, a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    out.set(o);
    return out;
  },
  compose(out, pos, rot, scale) {
    const [x, y, z] = pos;
    const [rx, ry, rz] = rot;
    const [sx, sy, sz] = scale;

    const cx = Math.cos(rx), sinx = Math.sin(rx);
    const cy = Math.cos(ry), siny = Math.sin(ry);
    const cz = Math.cos(rz), sinz = Math.sin(rz);

    // YXZ Euler order
    const m00 = cy * cz + siny * sinx * sinz;
    const m01 = cz * siny * sinx - cy * sinz;
    const m02 = cx * siny;

    const m10 = cx * sinz;
    const m11 = cx * cz;
    const m12 = -sinx;

    const m20 = cy * sinx * sinz - cz * siny;
    const m21 = cy * cz * sinx + siny * sinz;
    const m22 = cx * cy;

    out[0] = m00 * sx; out[4] = m01 * sy; out[8]  = m02 * sz; out[12] = x;
    out[1] = m10 * sx; out[5] = m11 * sy; out[9]  = m12 * sz; out[13] = y;
    out[2] = m20 * sx; out[6] = m21 * sy; out[10] = m22 * sz; out[14] = z;
    out[3] = 0;        out[7] = 0;        out[11] = 0;        out[15] = 1;
    return out;
  },
  invert(out, m) {
    const inv = new Float32Array(16);
    inv[0] = m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
    inv[4] = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
    inv[8] = m[4]*m[9]*m[15] - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
    inv[12] = -m[4]*m[9]*m[14] + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
    inv[1] = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
    inv[5] = m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
    inv[9] = -m[0]*m[9]*m[15] + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
    inv[13] = m[0]*m[9]*m[14] - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
    inv[2] = m[1]*m[6]*m[15] - m[1]*m[7]*m[14] - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7] - m[13]*m[3]*m[6];
    inv[6] = -m[0]*m[6]*m[15] + m[0]*m[7]*m[14] + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7] + m[12]*m[3]*m[6];
    inv[10] = m[0]*m[5]*m[15] - m[0]*m[7]*m[13] - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7] - m[12]*m[3]*m[5];
    inv[14] = -m[0]*m[5]*m[14] + m[0]*m[6]*m[13] + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6] + m[12]*m[2]*m[5];
    inv[3] = -m[1]*m[6]*m[11] + m[1]*m[7]*m[10] + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7] + m[9]*m[3]*m[6];
    inv[7] = m[0]*m[6]*m[11] - m[0]*m[7]*m[10] - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7] - m[8]*m[3]*m[6];
    inv[11] = -m[0]*m[5]*m[11] + m[0]*m[7]*m[9] + m[4]*m[1]*m[11] - m[4]*m[3]*m[9] - m[8]*m[1]*m[7] + m[8]*m[3]*m[5];
    inv[15] = m[0]*m[5]*m[10] - m[0]*m[6]*m[9] - m[4]*m[1]*m[10] + m[4]*m[2]*m[9] + m[8]*m[1]*m[6] - m[8]*m[2]*m[5];

    let det = m[0]*inv[0] + m[1]*inv[4] + m[2]*inv[8] + m[3]*inv[12];
    if (!det) return null;
    det = 1.0 / det;
    for (let i = 0; i < 16; i++) out[i] = inv[i] * det;
    return out;
  },
  transformVec4(m, v) {
    return [
      m[0]*v[0] + m[4]*v[1] + m[8]*v[2]  + m[12]*v[3],
      m[1]*v[0] + m[5]*v[1] + m[9]*v[2]  + m[13]*v[3],
      m[2]*v[0] + m[6]*v[1] + m[10]*v[2] + m[14]*v[3],
      m[3]*v[0] + m[7]*v[1] + m[11]*v[2] + m[15]*v[3],
    ];
  }
};

function computeFlatNormals(positions, indices) {
  // Expand to non-indexed flat shading for crisp low-poly architectural aesthetic
  const outPos = [];
  const outNorm = [];
  const count = indices ? indices.length : positions.length / 3;
  for (let i = 0; i < count; i += 3) {
    const ia = indices ? indices[i] : i;
    const ib = indices ? indices[i + 1] : i + 1;
    const ic = indices ? indices[i + 2] : i + 2;
    const ax = positions[ia*3], ay = positions[ia*3+1], az = positions[ia*3+2];
    const bx = positions[ib*3], by = positions[ib*3+1], bz = positions[ib*3+2];
    const cx = positions[ic*3], cy = positions[ic*3+1], cz = positions[ic*3+2];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    outPos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    outNorm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  }
  return { positions: new Float32Array(outPos), normals: new Float32Array(outNorm) };
}

export const Geometry = {
  box(w = 1, h = 1, d = 1) {
    const x = w / 2, y = h / 2, z = d / 2;
    const p = [
      // Front
      -x,-y,z, x,-y,z, x,y,z, -x,-y,z, x,y,z, -x,y,z,
      // Back
      x,-y,-z, -x,-y,-z, -x,y,-z, x,-y,-z, -x,y,-z, x,y,-z,
      // Top
      -x,y,z, x,y,z, x,y,-z, -x,y,z, x,y,-z, -x,y,-z,
      // Bottom
      -x,-y,-z, x,-y,-z, x,-y,z, -x,-y,-z, x,-y,z, -x,-y,z,
      // Right
      x,-y,z, x,-y,-z, x,y,-z, x,-y,z, x,y,-z, x,y,z,
      // Left
      -x,-y,-z, -x,-y,z, -x,y,z, -x,-y,-z, -x,y,z, -x,y,-z,
    ];
    return computeFlatNormals(p);
  },

  cylinder(rTop = 0.5, rBot = 0.5, h = 1, segs = 12, smooth = false) {
    const pos = [];
    const norm = [];
    const hh = h / 2;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Side quad
      pos.push(
        c0*rBot, -hh, s0*rBot,
        c0*rTop,  hh, s0*rTop,
        c1*rTop,  hh, s1*rTop,
        c0*rBot, -hh, s0*rBot,
        c1*rTop,  hh, s1*rTop,
        c1*rBot, -hh, s1*rBot
      );
      if (smooth) {
        norm.push(c0,0,s0, c0,0,s0, c1,0,s1, c0,0,s0, c1,0,s1, c1,0,s1);
      }
      // Top cap
      if (rTop > 0.001) {
        pos.push(0, hh, 0, c1*rTop, hh, s1*rTop, c0*rTop, hh, s0*rTop);
        if (smooth) norm.push(0,1,0, 0,1,0, 0,1,0);
      }
      // Bottom cap
      if (rBot > 0.001) {
        pos.push(0, -hh, 0, c0*rBot, -hh, s0*rBot, c1*rBot, -hh, s1*rBot);
        if (smooth) norm.push(0,-1,0, 0,-1,0, 0,-1,0);
      }
    }
    if (smooth) return { positions: new Float32Array(pos), normals: new Float32Array(norm) };
    return computeFlatNormals(pos);
  },

  sphere(r = 0.5, lat = 10, lon = 14, flat = false) {
    const pos = [];
    const norm = [];
    const pt = (i, j) => {
      const theta = (i / lat) * Math.PI;
      const phi = (j / lon) * Math.PI * 2;
      const nx = Math.sin(theta) * Math.cos(phi);
      const ny = Math.cos(theta);
      const nz = Math.sin(theta) * Math.sin(phi);
      return [nx * r, ny * r, nz * r, nx, ny, nz];
    };
    for (let i = 0; i < lat; i++) {
      for (let j = 0; j < lon; j++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
        pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
        pos.push(a[0],a[1],a[2], c[0],c[1],c[2], d[0],d[1],d[2]);
        norm.push(a[3],a[4],a[5], b[3],b[4],b[5], c[3],c[4],c[5]);
        norm.push(a[3],a[4],a[5], c[3],c[4],c[5], d[3],d[4],d[5]);
      }
    }
    if (flat) return computeFlatNormals(pos);
    return { positions: new Float32Array(pos), normals: new Float32Array(norm) };
  },

  octahedron(r = 0.6) {
    const v = [
      [0, r, 0], [r, 0, 0], [0, 0, r],
      [-r, 0, 0], [0, 0, -r], [0, -r, 0]
    ];
    const f = [
      0,1,2, 0,2,3, 0,3,4, 0,4,1,
      5,2,1, 5,3,2, 5,4,3, 5,1,4
    ];
    const p = [];
    for (const i of f) p.push(...v[i]);
    return computeFlatNormals(p);
  },

  torus(R = 1, r = 0.12, segs = 28, tubeSegs = 8) {
    const pos = [];
    const norm = [];
    const pt = (i, j) => {
      const u = (i / segs) * Math.PI * 2;
      const v = (j / tubeSegs) * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      const cv = Math.cos(v), sv = Math.sin(v);
      const x = (R + r * cv) * cu;
      const y = r * sv;
      const z = (R + r * cv) * su;
      return [x, y, z, cv * cu, sv, cv * su];
    };
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < tubeSegs; j++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
        pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
        pos.push(a[0],a[1],a[2], c[0],c[1],c[2], d[0],d[1],d[2]);
        norm.push(a[3],a[4],a[5], b[3],b[4],b[5], c[3],c[4],c[5]);
        norm.push(a[3],a[4],a[5], c[3],c[4],c[5], d[3],d[4],d[5]);
      }
    }
    return { positions: new Float32Array(pos), normals: new Float32Array(norm) };
  },

  ring(rInner = 0.8, rOuter = 1.0, segs = 32) {
    const pos = [];
    const norm = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      pos.push(
        c0*rInner, 0, s0*rInner, c1*rOuter, 0, s1*rOuter, c0*rOuter, 0, s0*rOuter,
        c0*rInner, 0, s0*rInner, c1*rInner, 0, s1*rInner, c1*rOuter, 0, s1*rOuter
      );
      for (let k = 0; k < 6; k++) norm.push(0, 1, 0);
    }
    return { positions: new Float32Array(pos), normals: new Float32Array(norm) };
  },

  disc(r = 1, segs = 24) {
    const pos = [];
    const norm = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      pos.push(0, 0, 0, Math.cos(a1)*r, 0, Math.sin(a1)*r, Math.cos(a0)*r, 0, Math.sin(a0)*r);
      norm.push(0,1,0, 0,1,0, 0,1,0);
    }
    return { positions: new Float32Array(pos), normals: new Float32Array(norm) };
  }
};

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s));
  }
  return s;
}

function linkProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p));
  }
  return p;
}

export class Engine3D {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) {
      throw new Error('WebGL is not supported in this browser.');
    }
    this.gl = gl;
    this.meshes = [];
    this.billboards = [];
    this.particles = [];
    this.geoCache = new Map();

    // Camera state
    this.camPos = [0, 12, 24];
    this.camTarget = [0, 1, 0];
    this.fov = 52 * Math.PI / 180;
    this.near = 0.25;
    this.far = 420;
    this.viewMat = Mat4.create();
    this.projMat = Mat4.create();
    this.vpMat = Mat4.create();
    this.invVpMat = Mat4.create();
    this.time = 0;

    this._initShaders();
    this._initStaticBuffers();
    this.resize();
  }

  _initShaders() {
    const gl = this.gl;

    // 1. Sky gradient shader
    this.skyProg = linkProgram(gl,
      `attribute vec2 aPos;
       varying vec2 vUv;
       void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.999, 1.0); }`,
      `precision mediump float;
       varying vec2 vUv;
       uniform float uTime;
       void main() {
         vec3 zenith = vec3(0.055, 0.082, 0.175);
         vec3 mid = vec3(0.11, 0.17, 0.30);
         vec3 horizon = vec3(0.24, 0.22, 0.34);
         vec3 warmGlow = vec3(0.95, 0.62, 0.32);
         float h = smoothstep(0.0, 0.45, vUv.y);
         vec3 col = mix(horizon, mid, h);
         col = mix(col, zenith, smoothstep(0.35, 0.98, vUv.y));
         // Subtle warm sun halo on horizon
         vec2 sunPos = vec2(0.72, 0.40 + sin(uTime * 0.08) * 0.01);
         float d = length((vUv - sunPos) * vec2(1.45, 1.0));
         col += warmGlow * exp(-d * 4.5) * 0.38;
         col += vec3(1.0, 0.90, 0.72) * exp(-d * 22.0) * 0.55;
         // Subtle stars near zenith
         float grid = fract(sin(dot(floor(vUv * vec2(260.0, 150.0)), vec2(12.9898, 78.233))) * 43758.5453);
         float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + grid * 40.0);
         float star = step(0.9965, grid) * smoothstep(0.45, 0.85, vUv.y) * twinkle;
         col += vec3(0.85, 0.92, 1.0) * star * 0.75;
         gl_FragColor = vec4(col, 1.0);
       }`
    );

    // 2. Main lit 3D shader (Blinn-Phong + Hemisphere + Rim + Fog + Unlit/Emissive support)
    this.litProg = linkProgram(gl,
      `attribute vec3 aPos;
       attribute vec3 aNorm;
       uniform mat4 uModel;
       uniform mat4 uVP;
       varying vec3 vWorldPos;
       varying vec3 vWorldNorm;
       void main() {
         vec4 wp = uModel * vec4(aPos, 1.0);
         vWorldPos = wp.xyz;
         // Safe normal transform for uniform or mildly scaled meshes
         mat3 nMat = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz);
         vWorldNorm = normalize(nMat * aNorm);
         gl_Position = uVP * wp;
       }`,
      `precision mediump float;
       varying vec3 vWorldPos;
       varying vec3 vWorldNorm;
       uniform vec3 uColor;
       uniform vec3 uEmissive;
       uniform float uAlpha;
       uniform float uShininess;
       uniform vec3 uCamPos;
       uniform vec3 uFogColor;
       uniform float uFogDensity;
       uniform float uRim;
       uniform float uIsSea;
       uniform float uTime;
       void main() {
         vec3 N = normalize(vWorldNorm);
         vec3 V = normalize(uCamPos - vWorldPos);

         vec3 baseCol = uColor;
         vec3 emis = uEmissive;

         // Procedural glowing memory grid on the sea plane
         if (uIsSea > 0.5) {
           vec2 g = abs(fract(vWorldPos.xz * 0.12 - 0.5) - 0.5) / 0.04;
           float line = 1.0 - min(min(g.x, g.y), 1.0);
           float pulse = 0.5 + 0.5 * sin(vWorldPos.x * 0.09 + uTime * 0.9) * cos(vWorldPos.z * 0.09 - uTime * 0.7);
           vec2 gMajor = abs(fract(vWorldPos.xz * 0.03 - 0.5) - 0.5) / 0.02;
           float major = 1.0 - min(min(gMajor.x, gMajor.y), 1.0);
           emis += vec3(0.10, 0.52, 0.72) * line * (0.20 + 0.16 * pulse);
           emis += vec3(0.32, 0.65, 0.95) * major * 0.25;
           baseCol *= 0.75 + 0.25 * pulse;
         }

         // Key sun light (warm amber)
         vec3 L1 = normalize(vec3(0.55, 0.72, 0.42));
         float d1 = max(dot(N, L1), 0.0);
         vec3 H1 = normalize(L1 + V);
         float spec1 = pow(max(dot(N, H1), 0.0), max(uShininess, 2.0)) * (uShininess > 1.0 ? 0.42 : 0.0);

         // Cool fill light from opposite side
         vec3 L2 = normalize(vec3(-0.65, 0.35, -0.55));
         float d2 = max(dot(N, L2), 0.0);

         // Hemisphere ambient (sky blue-white vs indigo ground bounce)
         float hemi = N.y * 0.5 + 0.5;
         vec3 ambient = mix(vec3(0.16, 0.19, 0.33), vec3(0.52, 0.60, 0.76), hemi);

         // Rim glow
         float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
         vec3 rimCol = vec3(0.45, 0.80, 1.0) * fresnel * uRim;

         vec3 col = baseCol * (ambient * 0.68 + d1 * vec3(1.05, 0.94, 0.78) * 0.92 + d2 * vec3(0.35, 0.55, 0.85) * 0.48)
                    + vec3(1.0, 0.96, 0.88) * spec1
                    + rimCol
                    + emis;

         // Distance fog
         float dist = length(uCamPos - vWorldPos);
         float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
         col = mix(col, uFogColor, clamp(fog, 0.0, 0.96));

         gl_FragColor = vec4(col, uAlpha);
       }`
    );

    // 3. Textured billboard shader (for floating 3D signs / monolith tags)
    this.billProg = linkProgram(gl,
      `attribute vec2 aCorner;
       uniform mat4 uVP;
       uniform vec3 uPos;
       uniform vec2 uSize;
       uniform vec3 uCamRight;
       uniform vec3 uCamUp;
       varying vec2 vUv;
       void main() {
         vUv = vec2(aCorner.x + 0.5, 0.5 - aCorner.y);
         vec3 wp = uPos + uCamRight * (aCorner.x * uSize.x) + uCamUp * (aCorner.y * uSize.y);
         gl_Position = uVP * vec4(wp, 1.0);
       }`,
      `precision mediump float;
       varying vec2 vUv;
       uniform sampler2D uTex;
       uniform float uAlpha;
       void main() {
         vec4 t = texture2D(uTex, vUv);
         if (t.a < 0.05) discard;
         gl_FragColor = vec4(t.rgb, t.a * uAlpha);
       }`
    );

    // 4. Point particle shader (soft glowing orbs)
    this.partProg = linkProgram(gl,
      `attribute vec3 aPos;
       attribute vec3 aColor;
       attribute float aSize;
       uniform mat4 uVP;
       uniform float uPixelRatio;
       varying vec3 vColor;
       void main() {
         vColor = aColor;
         vec4 clip = uVP * vec4(aPos, 1.0);
         gl_Position = clip;
         gl_PointSize = clamp((aSize * 460.0 * uPixelRatio) / max(clip.w, 1.0), 2.0, 48.0);
       }`,
      `precision mediump float;
       varying vec3 vColor;
       void main() {
         vec2 d = gl_PointCoord - 0.5;
         float r = length(d) * 2.0;
         if (r > 1.0) discard;
         float glow = pow(1.0 - r, 1.8);
         gl_FragColor = vec4(vColor, glow * 0.92);
       }`
    );
  }

  _initStaticBuffers() {
    const gl = this.gl;
    // Fullscreen quad for sky
    this.skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);

    // Billboard quad
    this.billBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.billBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -0.5,-0.5, 0.5,-0.5, 0.5,0.5,
      -0.5,-0.5, 0.5,0.5, -0.5,0.5
    ]), gl.STATIC_DRAW);

    // Dynamic particle buffers
    this.maxParticles = 600;
    this.partPosData = new Float32Array(this.maxParticles * 3);
    this.partColData = new Float32Array(this.maxParticles * 3);
    this.partSizeData = new Float32Array(this.maxParticles);
    this.partPosBuf = gl.createBuffer();
    this.partColBuf = gl.createBuffer();
    this.partSizeBuf = gl.createBuffer();
  }

  getGeometry(key, builder) {
    if (this.geoCache.has(key)) return this.geoCache.get(key);
    const gl = this.gl;
    const data = builder();
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.positions, gl.STATIC_DRAW);
    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.normals, gl.STATIC_DRAW);
    const geo = { posBuf, normBuf, count: data.positions.length / 3 };
    this.geoCache.set(key, geo);
    return geo;
  }

  addMesh({ geo, pos = [0,0,0], rot = [0,0,0], scale = [1,1,1], color = [1,1,1], emissive = [0,0,0], alpha = 1, shininess = 24, rim = 0.25, isSea = false, tag = null }) {
    const mesh = {
      geo,
      pos: [...pos],
      rot: [...rot],
      scale: [...scale],
      color: [...color],
      emissive: [...emissive],
      alpha,
      shininess,
      rim,
      isSea,
      visible: true,
      modelMat: Mat4.create(),
      tag,
    };
    this.meshes.push(mesh);
    return mesh;
  }

  createLabelTexture(text, subtext = '', accent = '#38bdf8') {
    const gl = this.gl;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = subtext ? 128 : 96;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);

    // Glass pill background
    const pad = 12;
    const r = 24;
    const w = c.width - pad * 2;
    const h = c.height - pad * 2;
    ctx.fillStyle = 'rgba(12, 18, 34, 0.86)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.arcTo(pad + w, pad, pad + w, pad + h, r);
    ctx.arcTo(pad + w, pad + h, pad, pad + h, r);
    ctx.arcTo(pad, pad + h, pad, pad, r);
    ctx.arcTo(pad, pad, pad + w, pad, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px "Inter", system-ui, -apple-system, sans-serif';
    ctx.fillText(text, c.width / 2, subtext ? c.height / 2 - 17 : c.height / 2 + 1, w - 34);
    if (subtext) {
      ctx.fillStyle = accent;
      ctx.font = '600 23px "JetBrains Mono", "Fira Code", monospace';
      ctx.fillText(subtext, c.width / 2, c.height / 2 + 24, w - 34);
    }

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  addBillboard({ pos, size = [4.8, 1.2], text, subtext = '', accent = '#38bdf8', alpha = 1 }) {
    const tex = this.createLabelTexture(text, subtext, accent);
    const b = { pos: [...pos], size: [...size], tex, alpha, visible: true, baseY: pos[1] };
    this.billboards.push(b);
    return b;
  }

  updateBillboardText(b, text, subtext = '', accent = '#38bdf8') {
    if (b.tex) this.gl.deleteTexture(b.tex);
    b.tex = this.createLabelTexture(text, subtext, accent);
  }

  spawnBurst(pos, color = [1, 0.85, 0.35], count = 24, speed = 6.5, size = 0.55) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) this.particles.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.85;
      const sp = (0.35 + Math.random() * 0.9) * speed;
      this.particles.push({
        x: pos[0], y: pos[1], z: pos[2],
        vx: Math.sin(phi) * Math.cos(theta) * sp,
        vy: Math.abs(Math.cos(phi)) * sp + 1.8,
        vz: Math.sin(phi) * Math.sin(theta) * sp,
        r: color[0], g: color[1], b: color[2],
        size: size * (0.6 + Math.random() * 0.8),
        life: 0,
        maxLife: 0.75 + Math.random() * 0.65,
        gravity: 9.0,
      });
    }
  }

  spawnMote(pos, vel, color, size = 0.3, maxLife = 1.2, gravity = -0.3) {
    if (this.particles.length >= this.maxParticles) this.particles.shift();
    this.particles.push({
      x: pos[0], y: pos[1], z: pos[2],
      vx: vel[0], vy: vel[1], vz: vel[2],
      r: color[0], g: color[1], b: color[2],
      size, life: 0, maxLife, gravity
    });
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(this.canvas.clientWidth * dpr);
    const h = Math.floor(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.pixelRatio = dpr;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.aspect = this.canvas.width / Math.max(1, this.canvas.height);
  }

  screenToRay(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
    Mat4.perspective(this.projMat, this.fov, this.aspect, this.near, this.far);
    Mat4.lookAt(this.viewMat, this.camPos, this.camTarget, [0, 1, 0]);
    Mat4.multiply(this.vpMat, this.projMat, this.viewMat);
    if (!Mat4.invert(this.invVpMat, this.vpMat)) return null;

    const pNear = Mat4.transformVec4(this.invVpMat, [nx, ny, -1, 1]);
    const pFar = Mat4.transformVec4(this.invVpMat, [nx, ny, 1, 1]);
    const ox = pNear[0] / pNear[3], oy = pNear[1] / pNear[3], oz = pNear[2] / pNear[3];
    const fx = pFar[0] / pFar[3], fy = pFar[1] / pFar[3], fz = pFar[2] / pFar[3];
    let dx = fx - ox, dy = fy - oy, dz = fz - oz;
    const len = Math.hypot(dx, dy, dz) || 1;
    return { origin: [ox, oy, oz], dir: [dx / len, dy / len, dz / len] };
  }

  render(dt) {
    this.time += dt;
    this.updateParticles(dt);

    const gl = this.gl;
    gl.clearColor(0.06, 0.09, 0.19, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 1. Sky gradient (depth write off)
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.useProgram(this.skyProg);
    const skyPos = gl.getAttribLocation(this.skyProg, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.enableVertexAttribArray(skyPos);
    gl.vertexAttribPointer(skyPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(this.skyProg, 'uTime'), this.time);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);

    // Prepare matrices
    Mat4.perspective(this.projMat, this.fov, this.aspect, this.near, this.far);
    Mat4.lookAt(this.viewMat, this.camPos, this.camTarget, [0, 1, 0]);
    Mat4.multiply(this.vpMat, this.projMat, this.viewMat);

    // 2. Lit 3D meshes (opaque first, then transparent)
    gl.useProgram(this.litProg);
    const locPos = gl.getAttribLocation(this.litProg, 'aPos');
    const locNorm = gl.getAttribLocation(this.litProg, 'aNorm');
    const uModel = gl.getUniformLocation(this.litProg, 'uModel');
    const uVP = gl.getUniformLocation(this.litProg, 'uVP');
    const uColor = gl.getUniformLocation(this.litProg, 'uColor');
    const uEmissive = gl.getUniformLocation(this.litProg, 'uEmissive');
    const uAlpha = gl.getUniformLocation(this.litProg, 'uAlpha');
    const uShininess = gl.getUniformLocation(this.litProg, 'uShininess');
    const uCamPos = gl.getUniformLocation(this.litProg, 'uCamPos');
    const uFogColor = gl.getUniformLocation(this.litProg, 'uFogColor');
    const uFogDensity = gl.getUniformLocation(this.litProg, 'uFogDensity');
    const uRim = gl.getUniformLocation(this.litProg, 'uRim');
    const uIsSea = gl.getUniformLocation(this.litProg, 'uIsSea');
    const uTime = gl.getUniformLocation(this.litProg, 'uTime');

    gl.uniformMatrix4fv(uVP, false, this.vpMat);
    gl.uniform3fv(uCamPos, this.camPos);
    gl.uniform3fv(uFogColor, [0.16, 0.19, 0.30]);
    gl.uniform1f(uFogDensity, 0.0085);
    gl.uniform1f(uTime, this.time);

    const drawMesh = (m) => {
      if (!m.visible) return;
      Mat4.compose(m.modelMat, m.pos, m.rot, m.scale);
      gl.uniformMatrix4fv(uModel, false, m.modelMat);
      gl.uniform3fv(uColor, m.color);
      gl.uniform3fv(uEmissive, m.emissive);
      gl.uniform1f(uAlpha, m.alpha);
      gl.uniform1f(uShininess, m.shininess);
      gl.uniform1f(uRim, m.rim);
      gl.uniform1f(uIsSea, m.isSea ? 1.0 : 0.0);

      gl.bindBuffer(gl.ARRAY_BUFFER, m.geo.posBuf);
      gl.enableVertexAttribArray(locPos);
      gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, m.geo.normBuf);
      gl.enableVertexAttribArray(locNorm);
      gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, m.geo.count);
    };

    gl.disable(gl.BLEND);
    const transparent = [];
    for (const m of this.meshes) {
      if (m.alpha < 0.999) transparent.push(m);
      else drawMesh(m);
    }

    if (transparent.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      // Sort far-to-near
      transparent.sort((a, b) => {
        const da = (a.pos[0]-this.camPos[0])**2 + (a.pos[1]-this.camPos[1])**2 + (a.pos[2]-this.camPos[2])**2;
        const db = (b.pos[0]-this.camPos[0])**2 + (b.pos[1]-this.camPos[1])**2 + (b.pos[2]-this.camPos[2])**2;
        return db - da;
      });
      for (const m of transparent) drawMesh(m);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
    }

    // 3. Particles (additive glow)
    if (this.particles.length) {
      const n = this.particles.length;
      for (let i = 0; i < n; i++) {
        const p = this.particles[i];
        const fade = 1 - p.life / p.maxLife;
        this.partPosData[i*3] = p.x;
        this.partPosData[i*3+1] = p.y;
        this.partPosData[i*3+2] = p.z;
        this.partColData[i*3] = p.r * fade;
        this.partColData[i*3+1] = p.g * fade;
        this.partColData[i*3+2] = p.b * fade;
        this.partSizeData[i] = p.size * (0.4 + 0.6 * fade);
      }
      gl.useProgram(this.partProg);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.partProg, 'uVP'), false, this.vpMat);
      gl.uniform1f(gl.getUniformLocation(this.partProg, 'uPixelRatio'), this.pixelRatio);

      const pPos = gl.getAttribLocation(this.partProg, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.partPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.partPosData.subarray(0, n*3), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(pPos);
      gl.vertexAttribPointer(pPos, 3, gl.FLOAT, false, 0, 0);

      const pCol = gl.getAttribLocation(this.partProg, 'aColor');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.partColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.partColData.subarray(0, n*3), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(pCol);
      gl.vertexAttribPointer(pCol, 3, gl.FLOAT, false, 0, 0);

      const pSize = gl.getAttribLocation(this.partProg, 'aSize');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.partSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.partSizeData.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(pSize);
      gl.vertexAttribPointer(pSize, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, n);
      gl.depthMask(true);
    }

    // 4. Floating 3D label billboards (screen-aligned)
    gl.useProgram(this.billProg);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);

    const camRight = [this.viewMat[0], this.viewMat[4], this.viewMat[8]];
    const camUp = [this.viewMat[1], this.viewMat[5], this.viewMat[9]];
    gl.uniformMatrix4fv(gl.getUniformLocation(this.billProg, 'uVP'), false, this.vpMat);
    gl.uniform3fv(gl.getUniformLocation(this.billProg, 'uCamRight'), camRight);
    gl.uniform3fv(gl.getUniformLocation(this.billProg, 'uCamUp'), camUp);

    const bCorner = gl.getAttribLocation(this.billProg, 'aCorner');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.billBuf);
    gl.enableVertexAttribArray(bCorner);
    gl.vertexAttribPointer(bCorner, 2, gl.FLOAT, false, 0, 0);
    const uBillPos = gl.getUniformLocation(this.billProg, 'uPos');
    const uBillSize = gl.getUniformLocation(this.billProg, 'uSize');
    const uBillAlpha = gl.getUniformLocation(this.billProg, 'uAlpha');
    const uBillTex = gl.getUniformLocation(this.billProg, 'uTex');
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(uBillTex, 0);

    for (const b of this.billboards) {
      if (!b.visible) continue;
      // Distance fade so distant island labels stay subtle and tidy
      const dist = Math.hypot(b.pos[0]-this.camPos[0], b.pos[1]-this.camPos[1], b.pos[2]-this.camPos[2]);
      const distAlpha = dist < 55 ? 1 : Math.max(0, 1 - (dist - 55) / 55);
      if (distAlpha * b.alpha < 0.04) continue;
      gl.uniform3fv(uBillPos, b.pos);
      gl.uniform2fv(uBillSize, b.size);
      gl.uniform1f(uBillAlpha, b.alpha * distAlpha);
      gl.bindTexture(gl.TEXTURE_2D, b.tex);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
  }
}
