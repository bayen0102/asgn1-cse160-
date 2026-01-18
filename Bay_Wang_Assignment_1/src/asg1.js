console.log('asg1.js loaded');

// ===== Shaders =====
const VSHADER_SOURCE = `
  attribute vec4 a_Position;
  uniform float u_Size;
  void main() {
    gl_Position = a_Position;
    gl_PointSize = u_Size;
  }
`;

const FSHADER_SOURCE = `
  precision mediump float;
  uniform vec4 u_FragColor;
  void main() {
    gl_FragColor = u_FragColor;
  }
`;

// ===== Global =====
let gl, canvas;
let a_Position, u_FragColor, u_Size;

let g_shapesList = [];
let g_selectedType = 'point';
let g_selectedColor = [1, 1, 1, 1];
let g_selectedSize = 10;
let g_selectedSegments = 10;

// ===== Shape Classes =====
class Point {
  constructor(x, y, color, size) {
    this.x = x; this.y = y;
    this.color = color;
    this.size = size;
  }
  render() {
    gl.vertexAttrib3f(a_Position, this.x, this.y, 0.0);
    gl.uniform4f(u_FragColor, ...this.color);
    gl.uniform1f(u_Size, this.size);
    gl.drawArrays(gl.POINTS, 0, 1);
  }
}

class Triangle {
  // vertices: [x1,y1, x2,y2, x3,y3]
  constructor(vertices, color, size) {
    this.vertices = vertices;
    this.color = color;
    this.size = size;
  }
  render() {
    gl.uniform4f(u_FragColor, ...this.color);
    gl.uniform1f(u_Size, this.size);

    const v = new Float32Array(this.vertices);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(a_Position);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

class Circle {
  constructor(x, y, color, size, segments) {
    this.x = x; this.y = y;
    this.color = color;
    this.size = size;
    this.segments = segments;
  }
  render() {
    gl.uniform4f(u_FragColor, ...this.color);
    gl.uniform1f(u_Size, this.size);

    const radius = this.size / 200.0; 
    const verts = [];
    for (let i = 0; i < this.segments; i++) {
      const a1 = (i / this.segments) * Math.PI * 2;
      const a2 = ((i + 1) / this.segments) * Math.PI * 2;
      verts.push(this.x, this.y);
      verts.push(this.x + Math.cos(a1) * radius, this.y + Math.sin(a1) * radius);
      verts.push(this.x + Math.cos(a2) * radius, this.y + Math.sin(a2) * radius);
    }

    const v = new Float32Array(verts);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(a_Position);

    gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2);
  }
}

// ===== Required Functions =====
function main() {
  setupWebGL();
  connectVariablesToGLSL();

  gl.viewport(0, 0, canvas.width, canvas.height);

  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  canvas.onclick = (ev) => handleClick(ev);
  canvas.onmousemove = (ev) => { if (ev.buttons === 1) handleClick(ev); };
}

function setupWebGL() {
  canvas = document.getElementById('webgl');
  gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
  if (!gl) console.log('Failed to get WebGL context');
}

function connectVariablesToGLSL() {
  if (!initShaders(gl, VSHADER_SOURCE, FSHADER_SOURCE)) {
    console.log('Failed to init shaders');
    return;
  }
  a_Position = gl.getAttribLocation(gl.program, 'a_Position');
  u_FragColor = gl.getUniformLocation(gl.program, 'u_FragColor');
  u_Size = gl.getUniformLocation(gl.program, 'u_Size');
}

function handleClick(ev) {
  // UI values
  g_selectedSize = Number(document.getElementById('size').value);
  g_selectedSegments = Number(document.getElementById('segments').value);

  const r = Number(document.getElementById('red').value) / 100;
  const g = Number(document.getElementById('green').value) / 100;
  const b = Number(document.getElementById('blue').value) / 100;
  g_selectedColor = [r, g, b, 1.0];

  // Convert mouse to WebGL coords
  let x = ev.clientX, y = ev.clientY;
  const rect = ev.target.getBoundingClientRect();
  x = ((x - rect.left) - canvas.width / 2) / (canvas.width / 2);
  y = (canvas.height / 2 - (y - rect.top)) / (canvas.height / 2);

  // Create shape
  if (g_selectedType === 'point') {
    g_shapesList.push(new Point(x, y, g_selectedColor, g_selectedSize));
  } else if (g_selectedType === 'triangle') {
    const d = 0.05; // triangle half-size in clip space
    g_shapesList.push(new Triangle(
      [x, y + d, x - d, y - d, x + d, y - d],
      g_selectedColor,
      g_selectedSize
    ));
  } else if (g_selectedType === 'circle') {
    g_shapesList.push(new Circle(x, y, g_selectedColor, g_selectedSize, g_selectedSegments));
  }

  renderAllShapes();
}

function renderAllShapes() {
  gl.clear(gl.COLOR_BUFFER_BIT);
  for (const s of g_shapesList) s.render();
}

// ===== Buttons =====
function clearCanvas() {
  g_shapesList = [];
  renderAllShapes();
}

function setPointMode() { g_selectedType = 'point'; }
function setTriangleMode() { g_selectedType = 'triangle'; }
function setCircleMode() { g_selectedType = 'circle'; }

// ===== Draw Picture (rubric #12) =====
function drawMyPicture() {
  g_shapesList = []; //clear canvas
  const heartColor = [1.0, 0.2, 0.5, 1.0];
  const cx = 0.0;   //  center x
  const cy = 0.05;  // center y
  const scale = 0.055; // sclar
  const segments = 120;
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;

    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([cx + x * scale, cy + y * scale]);
  }
  for (let i = 0; i < segments; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];

    g_shapesList.push(new Triangle(
      [cx, cy, p1[0], p1[1], p2[0], p2[1]],
      heartColor,
      1
    ));
  }
  const shineColor = [1.0, 0.8, 0.9, 1.0];
  const sx = -0.18, sy = 0.30;
  const ds = 0.08;
  g_shapesList.push(new Triangle([sx, sy+ds, sx-ds, sy, sx, sy-ds], shineColor, 1));
  g_shapesList.push(new Triangle([sx, sy+ds, sx, sy-ds, sx+ds, sy], shineColor, 1));
  g_shapesList.push(new Triangle([sx+ds*0.6, sy+ds*0.2, sx+ds*0.1, sy+ds*0.6, sx+ds*0.2, sy-ds*0.1], shineColor, 1));
  g_shapesList.push(new Triangle([sx+ds*0.6, sy+ds*0.2, sx+ds*0.2, sy-ds*0.1, sx+ds*0.75, sy-ds*0.2], shineColor, 1));

// ===== Initials: BW (made of triangles) =====
const initColor = [1.0, 1.0, 1.0, 1.0]; // white
const z = 1;

// initial size
const baseX =0.22;//go right->larger
const baseY = -0.72; // go up->larger
const s = 0.07; // size

// --- Letter B ---
g_shapesList.push(new Triangle(
  [baseX, baseY + s*2, baseX, baseY, baseX + s*0.4, baseY + s*2],
  initColor, z
));
g_shapesList.push(new Triangle(
  [baseX, baseY, baseX + s*0.4, baseY, baseX + s*0.4, baseY + s*2],
  initColor, z
));
// upper curve
g_shapesList.push(new Triangle(
  [baseX + s*0.4, baseY + s*2, baseX + s, baseY + s*1.5, baseX + s*0.4, baseY + s],
  initColor, z
));
// lower curve
g_shapesList.push(new Triangle(
  [baseX + s*0.4, baseY + s, baseX + s, baseY + s*0.5, baseX + s*0.4, baseY],
  initColor, z
));

// --- Letter W ---
const wx = baseX + s*1.4;
g_shapesList.push(new Triangle(
  [wx, baseY + s*2, wx + s*0.3, baseY, wx + s*0.6, baseY + s*2],
  initColor, z
));
g_shapesList.push(new Triangle(
  [wx + s*0.6, baseY + s*2, wx + s*0.9, baseY, wx + s*1.2, baseY + s*2],
  initColor, z
));
  renderAllShapes();
}

