// WebGL2 renderer written for this game: shadow map, lit pass, ink outlines, effects, bloom, auto quality.
'use strict';

const QUALITY_LEVELS = [
  { name: 'high', scale: 1, lights: 24, samples: 4, shadow: 2048, bloom: 5 },
  { name: 'medium', scale: 0.85, lights: 14, samples: 2, shadow: 1536, bloom: 4 },
  { name: 'low', scale: 0.66, lights: 9, samples: 0, shadow: 1024, bloom: 3 },
  { name: 'minimal', scale: 0.5, lights: 6, samples: 0, shadow: 512, bloom: 2 },
];

class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This game needs WebGL 2, which this browser has switched off.');
    this.gl = gl; this.canvas = canvas;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    this.quality = 0; this.frameTimes = []; this.settle = 0;
    this.programs = {
      model: this.compile(VS_MODEL, FS_LIT), room: this.compile(VS_ROOM, FS_LIT),
      ink: this.compile(VS_MODEL, FS_OUTLINE), modelDepth: this.compile(VS_MODEL, FS_DEPTH), roomDepth: this.compile(VS_ROOM, FS_DEPTH),
      sprite: this.compile(VS_SPRITE, FS_SPRITE), decal: this.compile(VS_DECAL, FS_DECAL), beam: this.compile(VS_BEAM, FS_BEAM),
      abyss: this.compile(VS_SCREEN, FS_ABYSS), down: this.compile(VS_SCREEN, FS_BLOOM_DOWN), up: this.compile(VS_SCREEN, FS_BLOOM_UP),
      composite: this.compile(VS_SCREEN, FS_COMPOSITE),
    };
    this.corner = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const library = buildMeshLibrary();
    this.meshes = {};
    for (const name in library) this.meshes[name] = this.uploadMesh(library[name]);
    // Two pens: one for solid things, one for clear ones, which are laid over the finished solids.
    this.pen = new ModelPen(Object.keys(library)); this.glassPen = new ModelPen(Object.keys(library));
    this.quads = { sprite: this.quadBatch([4, 4, 4]), decal: this.quadBatch([4, 4, 4, 4]), beam: this.quadBatch([4, 4, 4]) };
    this.screenVao = this.quadBatch([]).vao;
    this.lightPos = new Float32Array(MAX_LIGHTS * 4); this.lightColor = new Float32Array(MAX_LIGHTS * 4);
    this.setQuality(0);
  }

  compile(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`shader: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`program: ${gl.getProgramInfoLog(p)}`);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  attributes(buffer, sizes, first, divisor) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = sizes.reduce((a, b) => a + b, 0) * 4;
    let at = 0;
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(first + i);
      gl.vertexAttribPointer(first + i, n, gl.FLOAT, false, stride, at);
      gl.vertexAttribDivisor(first + i, divisor);
      at += n * 4;
    });
  }
  uploadMesh(mesh) {
    const gl = this.gl, vao = gl.createVertexArray(), vbo = gl.createBuffer(), instances = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
    this.attributes(vbo, [3, 3, 3], 0, 0);
    this.attributes(instances, [4, 4, 4, 4, 4], 3, 1);
    gl.bindVertexArray(null);
    return { vao, instances, count: mesh.count };
  }
  // Static geometry of one room: position, normal, colour and material per vertex.
  uploadRoom(floats) {
    const gl = this.gl, vao = gl.createVertexArray(), vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, floats, gl.STATIC_DRAW);
    this.attributes(vbo, [3, 3, 4], 0, 0);
    gl.bindVertexArray(null);
    return { vao, vbo, count: floats.length / 10 };
  }
  freeRoom(mesh) { this.gl.deleteBuffer(mesh.vbo); this.gl.deleteVertexArray(mesh.vao); }
  quadBatch(sizes) {
    const gl = this.gl, vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    this.attributes(this.corner, [2], 0, 0);
    if (sizes.length) this.attributes(buffer, sizes, 1, 1);
    gl.bindVertexArray(null);
    return { vao, buffer, floats: sizes.reduce((a, b) => a + b, 0) };
  }

  setQuality(level) {
    this.quality = clamp(level, 0, QUALITY_LEVELS.length - 1);
    this.level = QUALITY_LEVELS[this.quality];
    this.settle = 40; this.frameTimes.length = 0;
    this.buildShadowTarget();
    this.width = 0;
  }
  // Drops one quality level when a second of frames runs slow, so the pace holds on weak GPUs.
  watchFrameRate(ms) {
    if (this.locked || this.settle-- > 0) return;
    this.frameTimes.push(ms);
    if (this.frameTimes.length < 50) return;
    const sorted = this.frameTimes.sort((a, b) => a - b), median = sorted[25];
    this.frameTimes = [];
    if (median > 23 && this.quality < QUALITY_LEVELS.length - 1) this.setQuality(this.quality + 1);
  }

  texture(w, h, internal, format, type, filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  colorTarget(w, h) {
    const gl = this.gl;
    const tex = this.hdr ? this.texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : this.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  buildShadowTarget() {
    const gl = this.gl, s = this.level.shadow;
    if (this.shadow) { gl.deleteTexture(this.shadow.tex); gl.deleteFramebuffer(this.shadow.fbo); }
    const tex = this.texture(s, s, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    this.shadow = { tex, fbo, size: s };
  }
  // Scene, resolve and bloom targets follow the window size and the quality level.
  fitTargets() {
    const gl = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 1.5) * this.level.scale;
    const w = Math.max(2, Math.round(this.canvas.clientWidth * dpr)), h = Math.max(2, Math.round(this.canvas.clientHeight * dpr));
    if (w === this.width && h === this.height) return;
    this.width = w; this.height = h; this.canvas.width = w; this.canvas.height = h;
    if (this.scene) {
      for (const t of [this.scene, ...this.blooms]) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
      gl.deleteRenderbuffer(this.msColor); gl.deleteRenderbuffer(this.msDepth); gl.deleteFramebuffer(this.msFbo);
    }
    this.scene = this.colorTarget(w, h);
    this.blooms = [];
    for (let i = 0, bw = w >> 1, bh = h >> 1; i < this.level.bloom && bw > 8 && bh > 8; i++, bw >>= 1, bh >>= 1) this.blooms.push(this.colorTarget(bw, bh));
    const format = this.hdr ? gl.RGBA16F : gl.RGBA8;
    const allowed = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
    const samples = Math.min(this.level.samples, allowed && allowed.length ? allowed[0] : 0);
    this.msFbo = gl.createFramebuffer(); this.msColor = gl.createRenderbuffer(); this.msDepth = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msFbo);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.msColor);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msColor);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.msDepth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.msDepth);
  }

  // Keeps the lights that matter most to what the camera looks at.
  pickLights(lights, camera) {
    const f = camera.focus;
    for (const l of lights) l.rank = Math.hypot(l.x - f[0], l.z - f[2]) - l.radius * 0.7 - (l.priority || 0);
    lights.sort((a, b) => a.rank - b.rank);
    const n = Math.min(lights.length, this.level.lights);
    for (let i = 0; i < n; i++) {
      const l = lights[i], o = i * 4;
      this.lightPos[o] = l.x; this.lightPos[o + 1] = l.y; this.lightPos[o + 2] = l.z; this.lightPos[o + 3] = l.radius;
      this.lightColor[o] = l.color[0] * l.power; this.lightColor[o + 1] = l.color[1] * l.power; this.lightColor[o + 2] = l.color[2] * l.power;
    }
    return n;
  }
  uploadModels(pen) {
    const gl = this.gl;
    for (const name in this.meshes) {
      const b = pen.batches[name];
      if (b.count === 0) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.meshes[name].instances);
      gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.count * PEN_FLOATS), gl.DYNAMIC_DRAW);
    }
  }
  drawModels(program, pen = this.pen) {
    const gl = this.gl;
    gl.useProgram(program.p);
    for (const name in this.meshes) {
      const n = pen.batches[name].count;
      if (n === 0) continue;
      gl.bindVertexArray(this.meshes[name].vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, this.meshes[name].count, n);
    }
  }
  drawQuads(program, batch, data, count) {
    if (count === 0) return;
    const gl = this.gl;
    gl.bindVertexArray(batch.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, batch.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * batch.floats), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  }
  drawScreen(program, target, setup) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
    gl.viewport(0, 0, target ? target.w : this.width, target ? target.h : this.height);
    gl.useProgram(program.p); setup(program.u);
    gl.bindVertexArray(this.screenVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // One frame. `view` carries the camera, the rooms in sight, the lights, the theme and the effects.
  render(view) {
    const gl = this.gl, { camera, rooms, theme, effects, time } = view, P = this.programs;
    this.fitTargets();
    this.uploadModels(this.pen);
    // Shadow map around the focus, snapped to texels so shadows do not crawl.
    const half = camera.shadowHalf, snap = (half * 2) / this.shadow.size, f = camera.focus;
    const cx = Math.round(f[0] / snap) * snap, cz = Math.round(f[2] / snap) * snap, sun = theme.sunDir;
    const shadowMat = matMultiply(matOrtho(half, 1, 70), matLookAt([cx + sun[0] * 35, sun[1] * 35, cz + sun[2] * 35], [cx, 0, cz], [0, 0, -1]));
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.fbo);
    gl.viewport(0, 0, this.shadow.size, this.shadow.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(P.roomDepth.p); gl.uniformMatrix4fv(P.roomDepth.u.uView, false, shadowMat);
    for (const r of rooms) { gl.bindVertexArray(r.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, r.mesh.count); }
    gl.useProgram(P.modelDepth.p); gl.uniformMatrix4fv(P.modelDepth.u.uView, false, shadowMat); gl.uniform1f(P.modelDepth.u.uOutline, 0);
    this.drawModels(P.modelDepth);

    // Lit pass.
    const lightCount = this.pickLights(view.lights, camera);
    this.drawScreen(P.abyss, { fbo: this.msFbo, w: this.width, h: this.height }, (u) => {
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.uTime, time); gl.uniform2f(u.uScroll, f[0], -f[2]); gl.uniform3fv(u.uAbyssA, theme.abyss[0]); gl.uniform3fv(u.uAbyssB, theme.abyss[1]); gl.uniform3fv(u.uGlassA, theme.glass[0]);
    });
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadow.tex);
    for (const program of [P.room, P.model]) {
      const u = program.u;
      gl.useProgram(program.p);
      gl.uniformMatrix4fv(u.uView, false, camera.matrix); gl.uniformMatrix4fv(u.uShadowMat, false, shadowMat);
      gl.uniform3fv(u.uEye, camera.eye); gl.uniform3fv(u.uSunDir, sun); gl.uniform3fv(u.uSunColor, theme.sun);
      gl.uniform3fv(u.uSky, theme.sky); gl.uniform3fv(u.uBounce, theme.bounce); gl.uniform3fv(u.uStoneA, theme.stone[0]); gl.uniform3fv(u.uStoneB, theme.stone[1]);
      gl.uniform3fv(u.uMoss, theme.moss); gl.uniform3fv(u.uGlassA, theme.glass[0]); gl.uniform3fv(u.uGlassB, theme.glass[1]); gl.uniform3fv(u.uGlassC, theme.glass[2]);
      gl.uniform1i(u.uShadow, 0); gl.uniform1f(u.uShadowTexel, 1 / this.shadow.size); gl.uniform1f(u.uTime, time);
      gl.uniform1i(u.uLightCount, lightCount); gl.uniform4fv(u.uLightPos, this.lightPos); gl.uniform4fv(u.uLightColor, this.lightColor);
      if (u.uOutline !== undefined) gl.uniform1f(u.uOutline, 0);
      gl.uniform1i(u.uStyle, theme.style); gl.uniform1f(u.uCover, theme.cover); gl.uniform1f(u.uReveal, 1); gl.uniform1f(u.uClear, 0);
    }
    gl.useProgram(P.room.p);
    for (const r of rooms) {
      gl.uniform4fv(P.room.u.uRoomRect, r.rect); gl.uniform4fv(P.room.u.uRosette, r.rosette); gl.uniform3fv(P.room.u.uBrook, r.brook); gl.uniform1f(P.room.u.uReveal, r.reveal);
      gl.bindVertexArray(r.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, r.mesh.count);
    }
    this.drawModels(P.model);
    // Ink: the same models, swollen along their hulls and seen from the inside.
    gl.cullFace(gl.FRONT);
    gl.useProgram(P.ink.p); gl.uniformMatrix4fv(P.ink.u.uView, false, camera.matrix); gl.uniform1f(P.ink.u.uOutline, 1);
    this.drawModels(P.ink);
    gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE);

    // Effects: premultiplied, so glows add and smoke covers in one blend state.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    this.uploadModels(this.glassPen); gl.useProgram(P.model.p); gl.uniform1f(P.model.u.uClear, 1);
    this.drawModels(P.model, this.glassPen);
    gl.useProgram(P.decal.p); gl.uniformMatrix4fv(P.decal.u.uView, false, camera.matrix); gl.uniform1f(P.decal.u.uTime, time);
    this.drawQuads(P.decal, this.quads.decal, effects.decals.data, effects.decals.count);
    gl.useProgram(P.beam.p); gl.uniformMatrix4fv(P.beam.u.uView, false, camera.matrix); gl.uniform3fv(P.beam.u.uEye, camera.eye); gl.uniform1f(P.beam.u.uTime, time);
    this.drawQuads(P.beam, this.quads.beam, effects.beams.data, effects.beams.count);
    gl.useProgram(P.sprite.p); gl.uniformMatrix4fv(P.sprite.u.uView, false, camera.matrix); gl.uniform3fv(P.sprite.u.uRight, camera.right); gl.uniform3fv(P.sprite.u.uUp, camera.up);
    this.drawQuads(P.sprite, this.quads.sprite, effects.sprites.data, effects.sprites.count);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);

    // Resolve, bloom and grade.
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.fbo);
    gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    this.bloomChain();
    this.drawScreen(P.composite, null, (u) => {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.blooms[0].tex);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.scene.tex);
      gl.uniform1i(u.uScene, 0); gl.uniform1i(u.uBloom, 1); gl.uniform1f(u.uBloomGain, theme.bloom); gl.uniform1f(u.uExposure, theme.exposure);
      gl.uniform1f(u.uHurt, view.hurt); gl.uniform1f(u.uFlash, view.flash); gl.uniform3fv(u.uTint, theme.tint);
    });
  }
  bloomChain() {
    const gl = this.gl, P = this.programs, chain = [this.scene, ...this.blooms];
    gl.activeTexture(gl.TEXTURE0);
    for (let i = 1; i < chain.length; i++) this.drawScreen(P.down, chain[i], (u) => {
      gl.bindTexture(gl.TEXTURE_2D, chain[i - 1].tex); gl.uniform1i(u.uTex, 0);
      gl.uniform2f(u.uTexel, 1 / chain[i - 1].w, 1 / chain[i - 1].h); gl.uniform1f(u.uFirst, i === 1 ? 1 : 0);
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = chain.length - 1; i > 1; i--) this.drawScreen(P.up, chain[i - 1], (u) => {
      gl.bindTexture(gl.TEXTURE_2D, chain[i].tex); gl.uniform1i(u.uTex, 0);
      gl.uniform2f(u.uTexel, 1 / chain[i].w, 1 / chain[i].h); gl.uniform1f(u.uGain, 0.85);
    });
    gl.disable(gl.BLEND);
  }
}
