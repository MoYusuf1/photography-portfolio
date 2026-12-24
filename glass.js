// A piece of glass that bends what passes behind it. No library.
// It paints what lies behind the element into a small picture, then a WebGL2 shader bends that picture
// the way a slab with a rounded edge would. A second, very small picture holds the light around the glass:
// street lamps, sky and snow. The edge is lit by that and nothing else.
// Without WebGL2, the plain frosted bar in styles.css stays.
(() => {
  const EDGE = 40; // extra room in the picture around the glass, in px, because the edge looks past itself
  const SMALL = 480; // width of the photo copies the glass looks at
  const REACH = 300; // how far around the glass light can come from, in px
  const DOT = 8; // one dot of the light picture stands for this many px
  const LAMP = 10; // how much brighter than white paper the lamps in a photo are
  const WORD = 0.3; // words are lit, they do not shine
  const GONE = 80; // light fades out this many px past the edge of the screen

  const VERTEX = `#version 300 es
    in vec2 at;
    void main() { gl_Position = vec4(at, 0., 1.); }`;

  const FRAGMENT = `#version 300 es
    precision highp float;
    uniform sampler2D behind; // the picture that is bent
    uniform sampler2D around; // the light
    uniform vec2 size;        // the glass, in px
    uniform float dpr;
    out vec4 color;

    const float EDGE = ${EDGE}., REACH = ${REACH}., DOT = ${DOT}., LAMP = ${LAMP}., BEVEL = 21., THICK = 30., BASE = 20., ZOOM = .92, RICH = 1.15;

    // Distance to the edge. Below zero is inside.
    float shape(vec2 p) {
      vec2 q = abs(p) - size * .5 + size.y * .5;
      return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - size.y * .5;
    }

    // What lies behind a point, slightly frosted.
    vec3 look(vec2 p, float frost) {
      vec2 room = size + 2. * EDGE;
      vec3 sum = vec3(0.);
      for (int i = 0; i < 12; i++) {
        float turn = float(i) * 2.39996, far = sqrt((float(i) + .5) / 12.) * frost;
        sum += textureLod(behind, (p + room * .5 + far * vec2(cos(turn), sin(turn))) / room, log2(max(frost * dpr * .5, 1.))).rgb;
      }
      return sum / 12.;
    }

    // The light that reaches a point from one side: five directions, near to far.
    vec3 light(vec2 p, vec2 side) {
      vec2 room = size + 2. * REACH;
      vec3 sum = vec3(0.);
      for (int i = 0; i < 5; i++) {
        float turn = (float(i) - 2.) * .55;
        vec2 way = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * side;
        for (int j = 0; j < 6; j++) {
          float far = 8. * exp2(float(j));
          vec3 c = textureLod(around, (p + way * far + room * .5) / room, log2(max(far * .55 / DOT, 1.))).rgb;
          sum += c * c * LAMP * cos(turn) / (1. + far / 170.);
        }
      }
      // Keep the colour, and level off near a lamp.
      float most = max(sum.r, max(sum.g, sum.b)) + 1e-4;
      vec3 rich = max(mix(vec3(dot(sum, vec3(.2126, .7152, .0722))), sum, RICH), 0.);
      return rich / most * (1. - exp(-.42 * most));
    }

    void main() {
      vec2 p = gl_FragCoord.xy / dpr - size * .5;
      float d = shape(p);
      float cover = clamp(.5 - d * dpr, 0., 1.);
      if (cover == 0.) { color = vec4(0.); return; }

      // The way the edge leans, and how far light shifts there (Snell's law, glass = 1.5).
      vec2 lean = normalize(vec2(shape(p + vec2(.5, 0.)) - shape(p - vec2(.5, 0.)), shape(p + vec2(0., .5)) - shape(p - vec2(0., .5))) + 1e-5);
      float k = 1. - clamp(-d / BEVEL, .004, 1.), k4 = k * k * k * k;
      float tilt = atan(k * k * k / pow(1. - k4, .75) * THICK / BEVEL);
      float shift = (pow(1. - k4, .25) * THICK + BASE) * tan(tilt - asin(sin(tilt) / 1.5));

      // The middle enlarges a little. The three colours bend by slightly different amounts.
      float frost = mix(2.6, .6, k);
      vec2 from = p * ZOOM;
      vec3 c = vec3(
        look(from + lean * shift * .95, frost).r,
        look(from + lean * shift, frost).g,
        look(from + lean * shift * 1.05, frost).b);
      // Bright parts are held back, so the words on the glass stay easy to read.
      c = c / (1. + 1.7 * max(c.r, max(c.g, c.b))) + .03;

      // The edge catches the light that comes from its own side. In the dark only a faint line is left.
      // Light adds up in real light values, so square first and take the root after.
      if (k > .02) {
        float line = smoothstep(1.5, .2, abs(d + .75));
        c = sqrt(c * c + (line + k * k * k * .2) * light(p, lean) + line * .014);
      }
      color = vec4(c * cover, cover);
    }`;

  // Two copies of each photo, made once: a clear one, and a tiny one of its light.
  // The tiny one is stored as a square root, so faint sky and bright lamps both fit.
  const copies = new Map();
  function copiesOf(img, photo) {
    const wide = img.naturalWidth || img.width;
    const high = img.naturalHeight || img.height;
    if (img.complete === false || !wide) return null;
    const key = img.src || img;
    if (!copies.has(key)) {
      const shrink = (from, w, h) => {
        const copy = document.createElement("canvas");
        copy.width = Math.max(1, Math.round(w));
        copy.height = Math.max(1, Math.round(h));
        const pen = copy.getContext("2d");
        pen.imageSmoothingQuality = "high";
        pen.drawImage(from, 0, 0, copy.width, copy.height);
        return copy;
      };
      const clear = wide > SMALL && img.src ? shrink(img, SMALL, (SMALL * high) / wide) : img;
      let tiny = clear;
      for (let w = SMALL / 2; w >= 60; w /= 2) tiny = shrink(tiny, w, (w * high) / wide);
      const pen = tiny.getContext("2d");
      const dots = pen.getImageData(0, 0, tiny.width, tiny.height);
      for (let i = 0; i < dots.data.length; i += 4) {
        const rgb = [0, 1, 2].map((n) => (dots.data[i + n] / 255) ** 2.2);
        const more = photo ? 1 + (LAMP - 1) * Math.max(...rgb) ** 2.5 : WORD;
        rgb.forEach((v, n) => (dots.data[i + n] = 255 * Math.sqrt((v * more) / LAMP)));
      }
      pen.putImageData(dots, 0, 0);
      copies.set(key, { clear, tiny });
    }
    return copies.get(key);
  }

  // host: the element that becomes glass.
  // behind(near): what lies under it, back to front: { img, box, clip, alpha, photo } or { fill, alpha }.
  // near(box) tells if a box on the screen is close enough to show in the glass.
  window.makeGlass = (host, behind) => {
    const solid = matchMedia("(prefers-reduced-transparency: reduce)");
    const canvas = document.createElement("canvas");
    const gl = !solid.matches && canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
    if (!gl) return { wake() {} };

    canvas.className = "glass";
    canvas.setAttribute("aria-hidden", "true");
    host.prepend(canvas);
    const scene = document.createElement("canvas").getContext("2d");
    const glow = document.createElement("canvas").getContext("2d");
    const place = {};
    let last = "";
    let awake = 0;
    let running = false;

    function setup() {
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(program, "at");
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      ["behind", "around"].forEach((name, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(program, name), unit);
      });
      for (const name of ["size", "dpr"]) place[name] = gl.getUniformLocation(program, name);
      last = "";
      return true;
    }

    // Paints the layers around the glass and hands the picture to the shader.
    function paint(pen, unit, at, room, scale, kind, layers) {
      const wide = at.width + 2 * room;
      const high = at.height + 2 * room;
      pen.canvas.width = Math.round(wide * scale);
      pen.canvas.height = Math.round(high * scale);
      pen.setTransform(pen.canvas.width / wide, 0, 0, pen.canvas.height / high, 0, 0);
      pen.translate(room - at.left, room - at.top);
      const cover = (fill) => {
        pen.fillStyle = fill;
        pen.fillRect(at.left - room, at.top - room, wide, high);
      };
      cover(kind === "tiny" ? "#000" : "#0e0e0e");
      for (const { img, box, clip = box, alpha = 1, photo, fill } of layers) {
        pen.globalAlpha = alpha;
        if (fill) {
          cover(kind === "tiny" ? "#000" : fill);
          continue;
        }
        const copy = copiesOf(img, photo);
        if (!copy) {
          last = ""; // not loaded yet: try again on the next frame
          continue;
        }
        pen.save();
        pen.beginPath();
        pen.rect(clip.left, clip.top, clip.width, clip.height);
        pen.clip();
        pen.drawImage(copy[kind], box.left, box.top, box.width, box.height);
        pen.restore();
      }
      pen.globalAlpha = 1;
      if (kind === "tiny") {
        for (const [edge, way] of [[0, -1], [innerHeight, 1]]) {
          const dark = pen.createLinearGradient(0, edge, 0, edge + way * GONE);
          dark.addColorStop(0, "transparent");
          dark.addColorStop(1, "#000");
          pen.fillStyle = dark;
          pen.fillRect(at.left - room, edge, wide, way * (high + innerHeight));
        }
      }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    function draw() {
      const at = host.getBoundingClientRect();
      if (!at.width || at.bottom < 0 || at.top > innerHeight) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const layers = behind(
        (box) => box.left < at.right + REACH && box.right > at.left - REACH && box.top < at.bottom + REACH && box.bottom > at.top - REACH
      );

      // Nothing moved since the last frame: keep the picture.
      const now = [at.width, at.height, dpr]
        .concat(layers.flatMap(({ img, box, clip, alpha }) => [img?.src, alpha, ...[box, clip].flatMap((b) => (b ? [b.left - at.left, b.top - at.top, b.width, b.height] : []))]))
        .map((n) => (typeof n === "number" ? n.toFixed(2) : n))
        .join();
      if (now === last) return;
      last = now;

      paint(scene, 0, at, EDGE, dpr, "clear", layers);
      paint(glow, 1, at, REACH, 1 / DOT, "tiny", layers);
      const w = Math.round(at.width * dpr);
      const h = Math.round(at.height * dpr);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(place.size, at.width, at.height);
      gl.uniform1f(place.dpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      host.classList.add("is-glass"); // only now does the frosted look go away
    }

    function frame(time) {
      if (!gl.isContextLost()) draw();
      running = time < awake;
      if (running) requestAnimationFrame(frame);
    }

    // Draws for a while, then rests until something moves again.
    function wake(ms = 700) {
      awake = Math.max(awake, performance.now() + ms);
      if (running) return;
      running = true;
      requestAnimationFrame(frame);
    }

    if (!setup()) {
      canvas.remove();
      return { wake() {} };
    }
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      host.classList.remove("is-glass");
    });
    canvas.addEventListener("webglcontextrestored", () => {
      if (setup()) wake();
    });

    for (const event of ["scroll", "resize", "pageshow"]) addEventListener(event, () => wake(), { passive: true });
    for (const event of ["transitionrun", "animationstart"]) document.addEventListener(event, () => wake(1300));
    document.addEventListener("load", () => wake(200), true); // photos that finish loading
    wake(1500);
    return { wake };
  };
})();
