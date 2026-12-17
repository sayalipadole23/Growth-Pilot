import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outputDirectory = path.join(root, 'design');
const outputPath = path.join(outputDirectory, 'workspace-ai-wireframes.excalidraw');
const elements = [];
let sequence = 0;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const C = {
  ink: '#27334b',
  body: '#54627a',
  muted: '#8b94a5',
  faint: '#b5bcc8',
  border: '#c9ced8',
  line: '#d9dde5',
  purple: '#765cc9',
  purpleLight: '#eeeafa',
  blue: '#4c86bd',
  blueLight: '#eaf2fa',
  green: '#43896e',
  greenLight: '#eaf4ef',
  orange: '#b87843',
  orangeLight: '#fcf0e5',
  rose: '#b95f71',
  roseLight: '#f9edf0',
  grey: '#f5f6f8',
  white: '#ffffff',
};

function nextId() {
  sequence += 1;
  return `ws${sequence.toString(36).padStart(6, '0')}`;
}

function base(type, x, y, width, height, style = {}) {
  return {
    id: nextId(),
    type,
    x,
    y,
    width,
    height,
    angle: 0,
    strokeColor: style.stroke || C.border,
    backgroundColor: style.background || 'transparent',
    fillStyle: style.fillStyle || 'solid',
    strokeWidth: style.strokeWidth || 1.5,
    strokeStyle: style.strokeStyle || 'solid',
    roughness: style.roughness ?? 1,
    opacity: 100,
    groupIds: [],
    frameId: null,
    roundness: style.roundness === false ? null : { type: 3 },
    seed: sequence * 7919 + 17,
    version: 1,
    versionNonce: sequence * 104729 + 31,
    isDeleted: false,
    boundElements: null,
    link: null,
    locked: false,
  };
}

function rect(x, y, width, height, style = {}) {
  elements.push(base('rectangle', x, y, width, height, style));
}

function ellipse(x, y, width, height, style = {}) {
  elements.push(base('ellipse', x, y, width, height, style));
}

function label(x, y, value, size = 14, color = C.body, options = {}) {
  const lines = String(value).split('\n');
  const width = options.width || Math.max(...lines.map((line) => line.length), 1) * size * 0.62 + 4;
  const height = options.height || lines.length * size * 1.35;
  const element = base('text', x, y, width, height, { stroke: color, strokeWidth: 1, roughness: 0 });
  Object.assign(element, {
    text: String(value),
    originalText: String(value),
    fontSize: size,
    fontFamily: 1,
    textAlign: options.align || 'left',
    verticalAlign: options.verticalAlign || 'top',
    containerId: null,
    autoResize: true,
    lineHeight: 1.25,
    baseline: size,
    roundness: null,
  });
  elements.push(element);
}

function stroke(x1, y1, x2, y2, color = C.line, width = 1.4, style = 'solid') {
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const w = Math.max(Math.abs(x2 - x1), 0.01);
  const h = Math.max(Math.abs(y2 - y1), 0.01);
  const element = base('line', x, y, w, h, { stroke: color, strokeWidth: width, strokeStyle: style });
  element.points = [[x1 - x, y1 - y], [x2 - x, y2 - y]];
  element.lastCommittedPoint = null;
  element.startBinding = null;
  element.endBinding = null;
  element.startArrowhead = null;
  element.endArrowhead = null;
  elements.push(element);
}

function arrow(x1, y1, x2, y2, color = C.purple) {
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const element = base('arrow', x, y, Math.max(Math.abs(x2 - x1), 0.01), Math.max(Math.abs(y2 - y1), 0.01), { stroke: color, strokeWidth: 1.7 });
  element.points = [[x1 - x, y1 - y], [x2 - x, y2 - y]];
  element.lastCommittedPoint = null;
  element.startBinding = null;
  element.endBinding = null;
  element.startArrowhead = null;
  element.endArrowhead = 'arrow';
  element.elbowed = false;
  elements.push(element);
}

function chip(x, y, value, tone = 'purple', width) {
  const color = C[`${tone}Light`] || C.purpleLight;
  const ink = C[tone] || C.purple;
  const w = width || Math.max(54, value.length * 6.4 + 16);
  rect(x, y, w, 23, { stroke: color, background: color, strokeWidth: 1, roughness: 0.7 });
  label(x + 8, y + 5, value, 10, ink, { width: w - 12 });
}

function button(x, y, value, primary = false, width) {
  const w = width || Math.max(82, value.length * 7 + 24);
  rect(x, y, w, 30, { stroke: primary ? C.purple : C.border, background: primary ? C.purple : C.white, strokeWidth: 1.3, roughness: 1 });
  label(x + 10, y + 7, value, 11, primary ? C.white : C.body, { width: w - 12 });
}

function checkbox(x, y, text, checked = false) {
  rect(x, y, 13, 13, { stroke: checked ? C.purple : C.border, background: checked ? C.purpleLight : C.white, strokeWidth: 1.2, roughness: 0.8 });
  label(x + 20, y - 1, text, 10, C.body);
}

function avatar(x, y, initials, tone = 'purple') {
  ellipse(x, y, 27, 27, { stroke: C[`${tone}Light`] || C.purpleLight, background: C[`${tone}Light`] || C.purpleLight, strokeWidth: 1, roughness: 1 });
  label(x + 5, y + 7, initials, 9, C[tone] || C.purple, { width: 20 });
}

function field(x, y, width, title, placeholder = 'Type here…') {
  label(x, y, title, 10, C.body);
  rect(x, y + 17, width, 31, { stroke: C.border, background: C.white, strokeWidth: 1.1 });
  label(x + 9, y + 26, placeholder, 9, C.faint, { width: width - 18 });
}

function title(text, x = 70, y = 44) {
  label(x, y, text, 28, C.ink, { width: 1150 });
  label(x + 2, y + 39, 'WORKSPACE AI  /  LOW-FIDELITY WIREFRAME  /  editable Excalidraw source', 11, C.muted, { width: 900 });
  stroke(x, y + 62, x + 2240, y + 62, C.line, 1.2);
  chip(x + 1800, y + 5, 'ADMIN + USER FLOWS', 'purple', 170);
}

function shell(x, y, width, height, index, name, role = 'SHARED WORKSPACE') {
  label(x, y - 30, `${String(index).padStart(2, '0')}  ${name}`, 18, C.ink, { width: 490 });
  label(x + width - 160, y - 25, role, 9, C.muted, { width: 160, align: 'right' });
  rect(x, y, width, height, { stroke: '#afb7c5', background: C.white, strokeWidth: 1.7, roughness: 1.2 });
  stroke(x, y + 27, x + width, y + 27, C.line, 1);
  ellipse(x + 13, y + 10, 6, 6, { stroke: '#d8a09c', background: '#d8a09c', strokeWidth: 1, roughness: .5 });
  ellipse(x + 24, y + 10, 6, 6, { stroke: '#e3c587', background: '#e3c587', strokeWidth: 1, roughness: .5 });
  ellipse(x + 35, y + 10, 6, 6, { stroke: '#a5c9b0', background: '#a5c9b0', strokeWidth: 1, roughness: .5 });
  label(x + 52, y + 8, `workspace.ai / ${name.toLowerCase().replaceAll(' ', '-')}`, 9, C.muted, { width: 230 });
}

function sidebar(x, y, active, width = 132) {
  rect(x, y, width, 360, { stroke: '#eceef2', background: '#fbfbfd', strokeWidth: 1, roughness: .8 });
  rect(x + 12, y + 12, 21, 21, { stroke: C.purple, background: C.purple, strokeWidth: 1, roughness: .9 });
  label(x + 17, y + 17, 'W', 10, C.white);
  label(x + 39, y + 16, 'workspace.ai', 11, C.ink, { width: 88 });
  label(x + 13, y + 49, 'Workspace Studio  ⌄', 9, C.muted, { width: width - 22 });
  stroke(x + 10, y + 68, x + width - 10, y + 68, C.line, 1);
  const links = [
    ['Dashboard', '▦'], ['Team members', '♧'], ['Projects', '▤'],
    ['Clients', '♙'], ['Resource library', '▧'], ['Monthly workspace', '▦'],
    ['AI assistant', '✳'], ['Notifications', '◉'],
  ];
  links.forEach(([text, glyph], index) => {
    const yy = y + 81 + index * 31;
    if (text === active) rect(x + 8, yy - 3, width - 16, 25, { stroke: C.purpleLight, background: C.purpleLight, strokeWidth: .8, roughness: .8 });
    label(x + 16, yy + 2, glyph, 12, text === active ? C.purple : C.muted, { width: 14 });
    label(x + 37, yy + 4, text, 9, text === active ? C.purple : C.body, { width: width - 49 });
  });
  stroke(x + 10, y + 320, x + width - 10, y + 320, C.line, 1);
  avatar(x + 12, y + 329, 'OB', 'blue');
  label(x + 47, y + 332, 'Olivia Bennett', 9, C.ink, { width: width - 55 });
}

function pageHeading(x, y, heading, subheading, action) {
  label(x, y, heading, 18, C.ink, { width: 420 });
  label(x, y + 25, subheading, 9, C.muted, { width: 420 });
  if (action) button(x + 490, y + 2, action, true, 104);
}

const W = 740;
const H = 390;
const COLS = [70, 860, 1650];
const ROWS = [190, 650, 1110, 1570];

title('WorkSpace AI — project & client workspace', 70, 38);
label(70, 123, 'A practical, sketch-first design map. Clicks and controls are represented as editable drawing elements.', 12, C.body, { width: 990 });
chip(1690, 124, '01—12  /  ALL SCREENS + FLOWS', 'blue', 240);

// 01 — two role-based sign-in states
{
  const [x, y] = [COLS[0], ROWS[0]];
  shell(x, y, W, H, 1, 'Role-based sign in', 'ADMIN  /  USER');
  rect(x + 14, y + 42, 331, 331, { stroke: '#e8e5f3', background: '#f8f7fc', strokeWidth: 1 });
  label(x + 35, y + 70, 'A calm place for', 23, C.ink);
  label(x + 35, y + 100, 'great work.', 25, C.purple);
  label(x + 35, y + 137, 'Projects, people and ideas—', 11, C.body);
  label(x + 35, y + 154, 'all moving in the same direction.', 11, C.body);
  rect(x + 35, y + 201, 280, 116, { stroke: C.border, background: C.white });
  label(x + 50, y + 215, 'YOUR WORKSPACE, AT A GLANCE', 8, C.muted);
  ['ACTIVE PROJECTS     12', 'ON-TIME DELIVERY     94%', 'HAPPY CLIENTS        18'].forEach((line, i) => label(x + 50, y + 239 + i * 19, line, 9, i === 1 ? C.green : C.body));
  label(x + 380, y + 63, 'WELCOME BACK', 9, C.purple);
  label(x + 380, y + 80, 'Sign in to your workspace', 17, C.ink);
  label(x + 380, y + 108, 'Choose a role to preview the experience.', 9, C.muted);
  button(x + 380, y + 135, 'Admin view', true, 145);
  button(x + 534, y + 135, 'User view', false, 145);
  field(x + 380, y + 183, 299, 'Work email', 'name@company.com');
  field(x + 380, y + 245, 299, 'Password', 'Enter any password');
  checkbox(x + 380, y + 306, 'Keep me signed in', true);
  label(x + 563, y + 306, 'Need a tour?', 9, C.purple);
  button(x + 380, y + 336, 'Continue as Admin  →', true, 299);
}

// 02 — Admin dashboard
{
  const [x, y] = [COLS[1], ROWS[0]];
  shell(x, y, W, H, 2, 'Admin dashboard', 'ADMIN');
  sidebar(x + 1, y + 28, 'Dashboard');
  const c = x + 148;
  pageHeading(c, y + 43, 'Good morning, Olivia', 'Here’s what’s happening across your workspace.', 'New project');
  const metrics = [['24', 'Total users', C.blue], ['38', 'Total projects', C.purple], ['12', 'Active', C.orange], ['26', 'Completed', C.green], ['18', 'Clients', C.blue]];
  metrics.forEach(([value, name, color], i) => {
    const xx = c + i * 110;
    rect(xx, y + 94, 103, 55, { stroke: C.line, background: C.white });
    label(xx + 9, y + 102, value, 18, color);
    label(xx + 9, y + 127, name, 8, C.muted);
  });
  rect(c, y + 162, 354, 150, { stroke: C.line, background: C.white });
  label(c + 12, y + 171, 'Project overview', 11, C.ink);
  label(c + 250, y + 172, 'View all →', 8, C.purple);
  ['Northstar brand refresh     72%   In progress', 'Spring campaign assets      46%   In progress', 'Product launch toolkit      100%  Complete'].forEach((line, i) => {
    const yy = y + 202 + i * 32;
    label(c + 13, yy, line, 8, C.body, { width: 325 });
    rect(c + 13, yy + 14, 177, 4, { stroke: C.line, background: '#eff0f4', strokeWidth: .7 });
    rect(c + 13, yy + 14, [127, 81, 177][i], 4, { stroke: C.purple, background: C.purple, strokeWidth: .5 });
  });
  rect(c + 365, y + 162, 211, 150, { stroke: C.line, background: C.white });
  label(c + 378, y + 171, 'Monthly analytics', 11, C.ink);
  stroke(c + 385, y + 278, c + 558, y + 278, C.line, 1);
  [42, 73, 52, 94, 65, 110, 82, 124].forEach((bar, i) => rect(c + 394 + i * 20, y + 274 - bar * .56, 10, bar * .56, { stroke: i === 5 ? C.purple : '#bfb4e8', background: i === 5 ? C.purple : '#bfb4e8', strokeWidth: 1 }));
  label(c + 389, y + 286, 'JAN      MAR      MAY       JUL', 7, C.muted, { width: 175 });
  label(c, y + 327, 'Recent activity  ·  Maya uploaded brand guidelines  ·  Client feedback received', 8, C.body, { width: 560 });
}

// 03 — User dashboard
{
  const [x, y] = [COLS[2], ROWS[0]];
  shell(x, y, W, H, 3, 'User dashboard', 'USER');
  sidebar(x + 1, y + 28, 'Dashboard');
  const c = x + 148;
  pageHeading(c, y + 43, 'Good morning, Alex', 'Your week is in motion. Here’s where to focus.', 'Ask AI');
  [['4', 'My projects'], ['8', 'Assigned tasks'], ['12', 'Recent files'], ['26.5', 'Hours this week']].forEach(([value, text], i) => {
    const xx = c + i * 138;
    rect(xx, y + 94, 129, 50, { stroke: C.line, background: C.white });
    label(xx + 10, y + 99, value, 17, i === 0 ? C.purple : C.ink);
    label(xx + 10, y + 123, text, 8, C.muted);
  });
  rect(c, y + 157, 326, 158, { stroke: C.line, background: C.white });
  label(c + 12, y + 168, 'My projects', 11, C.ink);
  ['Northstar brand refresh', 'Spring campaign assets', 'Product launch toolkit'].forEach((item, i) => {
    const yy = y + 196 + i * 36;
    label(c + 13, yy, item, 9, C.body, { width: 190 });
    label(c + 265, yy, `${[72, 46, 100][i]}%`, 8, C.muted);
    rect(c + 13, yy + 15, 278, 4, { stroke: C.line, background: '#eff0f4', strokeWidth: .7 });
    rect(c + 13, yy + 15, [200, 128, 278][i], 4, { stroke: C.purple, background: C.purple, strokeWidth: .5 });
  });
  rect(c + 337, y + 157, 239, 158, { stroke: C.line, background: C.white });
  label(c + 350, y + 168, 'Assigned tasks', 11, C.ink);
  checkbox(c + 350, y + 195, 'Review brand concepts', true);
  checkbox(c + 350, y + 227, 'Prepare content calendar');
  checkbox(c + 350, y + 259, 'Share final mockups');
  rect(c, y + 327, 576, 38, { stroke: '#e5e0f6', background: '#f7f5fc' });
  label(c + 13, y + 339, '✳  A creative block? Brainstorm with your AI assistant.', 9, C.purple);
}

// 04 — project repository
{
  const [x, y] = [COLS[0], ROWS[1]];
  shell(x, y, W, H, 4, 'Project repository', 'ADMIN + USER');
  sidebar(x + 1, y + 28, 'Projects');
  const c = x + 148;
  pageHeading(c, y + 43, 'Project repository', 'A shared home for documents, creative files and deliverables.', 'Upload files');
  button(c + 455, y + 77, '+ Create folder', false, 112);
  rect(c, y + 96, 142, 264, { stroke: C.line, background: C.white });
  label(c + 11, y + 105, 'PROJECT FOLDERS', 8, C.muted);
  ['All files', 'Documentation', 'Source code', 'Screenshots', 'Reports', 'Research'].forEach((name, i) => {
    const yy = y + 128 + i * 31;
    if (i === 0) rect(c + 7, yy - 4, 127, 24, { stroke: C.purpleLight, background: C.purpleLight });
    label(c + 15, yy, `▤  ${name}`, 9, i === 0 ? C.purple : C.body, { width: 112 });
  });
  const r = c + 153;
  ['Documentation', 'Source code', 'Screenshots', 'Reports'].forEach((name, i) => {
    const xx = r + i * 103;
    rect(xx, y + 97, 96, 49, { stroke: C.line, background: C.white });
    label(xx + 8, y + 106, ['▧', '</>', '▣', '▤'][i], 11, [C.rose, C.blue, C.purple, C.green][i]);
    label(xx + 8, y + 124, name, 7.5, C.body, { width: 85 });
  });
  label(r, y + 160, 'RECENT FILES', 8, C.muted);
  label(r + 298, y + 159, 'Search…   ⌕', 8, C.muted);
  stroke(r, y + 177, x + 718, y + 177, C.line, 1);
  ['Brand guidelines v2.pdf  ·  Documentation  ·  Maya Chen', 'Campaign source files.zip  ·  Source code  ·  Alex Morgan', 'Moodboard-final.png  ·  Screenshots  ·  Maya Chen', 'Monthly performance.xlsx  ·  Reports  ·  Jordan Lee'].forEach((item, i) => {
    const yy = y + 193 + i * 35;
    label(r + 3, yy, ['▧', '▤', '▣', '▧'][i], 12, [C.rose, C.blue, C.purple, C.green][i]);
    label(r + 24, yy + 1, item, 8.2, C.body, { width: 410 });
    stroke(r, yy + 25, x + 718, yy + 25, '#eceef2', .8);
  });
  label(c + 10, y + 367, 'Search and filter  ·  Open folders  ·  Upload files  ·  Preview a document', 8, C.muted, { width: 545 });
}

// 05 — Client management
{
  const [x, y] = [COLS[1], ROWS[1]];
  shell(x, y, W, H, 5, 'Client management', 'ADMIN + USER');
  sidebar(x + 1, y + 28, 'Clients');
  const c = x + 148;
  pageHeading(c, y + 43, 'Client management', 'Contacts, requirements and delivery dates—together.', '+ Add client');
  rect(c, y + 94, 190, 266, { stroke: C.line, background: C.white });
  label(c + 12, y + 104, 'ALL CLIENTS  ·  18', 8, C.muted);
  ['Northstar Studio  ·  Active', 'Bloom & Co.  ·  Active', 'Arc & Oak  ·  Onboarding', 'Kindred Goods  ·  Review'].forEach((name, i) => {
    const yy = y + 131 + i * 47;
    if (i === 0) rect(c + 7, yy - 7, 176, 38, { stroke: C.purpleLight, background: '#faf9fe' });
    avatar(c + 12, yy, ['NS', 'BC', 'AO', 'KG'][i], ['purple', 'green', 'blue', 'orange'][i]);
    label(c + 48, yy + 2, name.split('  ·  ')[0], 8.4, C.ink, { width: 126 });
    label(c + 48, yy + 17, name.split('  ·  ')[1], 7.5, i === 2 ? C.blue : C.green);
  });
  const r = c + 204;
  rect(r, y + 94, 372, 266, { stroke: C.line, background: C.white });
  avatar(r + 13, y + 108, 'NS', 'purple');
  label(r + 50, y + 110, 'Northstar Studio', 13, C.ink);
  label(r + 50, y + 131, 'Olivia Bennett  ·  olivia@northstar.studio', 8, C.muted, { width: 255 });
  chip(r + 291, y + 111, 'ACTIVE', 'green', 65);
  stroke(r + 12, y + 149, r + 360, y + 149, C.line, 1);
  label(r + 15, y + 161, 'BUDGET', 8, C.muted);
  label(r + 15, y + 179, '$24,000', 12, C.ink);
  label(r + 130, y + 161, 'DEADLINE', 8, C.muted);
  label(r + 130, y + 179, 'May 28, 2025', 10, C.ink);
  label(r + 258, y + 161, 'PROJECTS', 8, C.muted);
  label(r + 258, y + 179, '3 active', 10, C.ink);
  label(r + 14, y + 211, 'PROJECT ASSIGNMENT', 8, C.muted);
  label(r + 14, y + 230, 'Brand refresh  ·  72% complete', 9, C.body);
  rect(r + 14, y + 250, 214, 4, { stroke: C.line, background: '#f0eff4', strokeWidth: .7 });
  rect(r + 14, y + 250, 154, 4, { stroke: C.purple, background: C.purple, strokeWidth: .5 });
  label(r + 14, y + 273, 'REQUIREMENTS', 8, C.muted);
  label(r + 14, y + 292, '✓  Brand guidelines   ✓  Three campaign concepts', 8, C.body, { width: 330 });
  label(r + 14, y + 322, 'Status tracking  ·  Contact notes  ·  Add client', 8, C.purple);
}

// 06 — AI assistant
{
  const [x, y] = [COLS[2], ROWS[1]];
  shell(x, y, W, H, 6, 'AI creative assistant', 'ADMIN + USER');
  sidebar(x + 1, y + 28, 'AI assistant');
  const c = x + 148;
  pageHeading(c, y + 43, 'AI assistant', 'Explore topics, shape ideas and find the right words.', null);
  button(c, y + 83, 'Content studio', true, 121);
  button(c + 128, y + 83, 'Chat assistant', false, 115);
  rect(c, y + 125, 267, 234, { stroke: C.line, background: C.white });
  label(c + 13, y + 137, 'START WITH AN IDEA', 9, C.purple);
  field(c + 13, y + 162, 239, 'Topic or campaign brief', 'A joyful launch for a new skincare line');
  field(c + 13, y + 222, 239, 'YouTube URL (optional)', 'Paste a video link to explore themes');
  button(c + 13, y + 285, 'Generate keywords', true, 117);
  button(c + 139, y + 285, 'Generate ideas', false, 112);
  label(c + 15, y + 330, '✳  Try: “A summer launch, slow Sunday morning”', 8, C.muted, { width: 232 });
  rect(c + 280, y + 125, 296, 234, { stroke: C.line, background: C.white });
  label(c + 294, y + 137, 'YOUR CREATIVE STARTER KIT', 9, C.ink);
  label(c + 294, y + 164, 'KEYWORD IDEAS', 8, C.muted);
  [['#thoughtfulskincare', 118], ['#slowbeauty', 80], ['#softglow', 70], ['#dailyritual', 78]].forEach(([text, width], i) => chip(c + 294 + (i % 2) * 126, y + 183 + Math.floor(i / 2) * 30, text, 'purple', width));
  label(c + 294, y + 250, 'CREATIVE DIRECTIONS', 8, C.muted);
  label(c + 294, y + 270, '•  A small ritual, a lovely difference\n•  Warm morning routine, tactile details\n•  Pair customer notes with close-ups', 8.5, C.body, { width: 265, height: 55 });
  button(c + 294, y + 327, 'Save results to project', false, 155);
}

// 07 — Admin resource uploads
{
  const [x, y] = [COLS[0], ROWS[2]];
  shell(x, y, W, H, 7, 'Admin resource library', 'ADMIN');
  sidebar(x + 1, y + 28, 'Resource library');
  const c = x + 148;
  pageHeading(c, y + 43, 'Resource library', 'A shared collection of templates, references and team assets.', 'Upload resource');
  rect(c, y + 94, 576, 54, { stroke: '#e7e2f5', background: '#f8f7fc' });
  label(c + 13, y + 104, 'Give your team a head start', 10, C.ink);
  label(c + 13, y + 123, 'PDF  ·  DOCX  ·  Excel  ·  Images  ·  Videos', 8.5, C.muted);
  button(c + 435, y + 106, 'Choose files', false, 112);
  label(c, y + 165, 'CATEGORIES', 8, C.muted);
  ['All resources', 'Brand assets', 'Templates', 'Project files', 'Reports'].forEach((tab, i) => {
    const xx = c + i * 110;
    if (i === 0) rect(xx - 4, y + 180, 103, 26, { stroke: C.purpleLight, background: C.purpleLight });
    label(xx + 5, y + 188, tab, 8, i === 0 ? C.purple : C.body, { width: 95 });
  });
  label(c + 414, y + 188, 'May 2025  ⌄', 8, C.muted);
  rect(c, y + 216, 576, 131, { stroke: C.line, background: C.white });
  label(c + 12, y + 224, 'UPLOAD HISTORY  ·  MAY', 8, C.muted);
  ['Brand guidelines v2.pdf    Brand assets      Maya Chen      Today', 'Spring campaign brief.docx  Project files     Alex Morgan     May 22', 'Monthly performance.xlsx    Reports           Jordan Lee     May 20'].forEach((line, i) => label(c + 14, y + 250 + i * 27, `▧  ${line}`, 8, C.body, { width: 540 }));
  label(c, y + 364, 'Filter by type  ·  Month-wise folders  ·  Shared resource history', 8, C.muted, { width: 550 });
}

// 08 — monthly workspace
{
  const [x, y] = [COLS[1], ROWS[2]];
  shell(x, y, W, H, 8, 'Monthly workspace', 'ADMIN + USER');
  sidebar(x + 1, y + 28, 'Monthly workspace');
  const c = x + 148;
  pageHeading(c, y + 43, 'Monthly workspace', 'A year of project records, client activity and shared files.', '2025  ⌄');
  MONTHS.forEach((month, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const xx = c + col * 97;
    const yy = y + 93 + row * 57;
    const selected = month === 'May';
    rect(xx, yy, 89, 49, { stroke: selected ? C.purple : C.line, background: selected ? '#f8f6fe' : C.white, strokeWidth: selected ? 1.6 : 1 });
    label(xx + 8, yy + 8, month, 9, selected ? C.purple : C.ink);
    label(xx + 8, yy + 27, selected ? '8 projects' : `${(i % 5) + 2} projects`, 7.5, C.muted);
  });
  rect(c, y + 216, 576, 136, { stroke: C.line, background: C.white });
  label(c + 12, y + 226, 'MAY 2025  ·  RECORDS', 9, C.ink);
  label(c + 12, y + 250, '8 projects', 12, C.purple);
  label(c + 154, y + 250, '12 client activities', 10, C.blue);
  label(c + 344, y + 250, '34 files & reports', 10, C.green);
  stroke(c + 12, y + 275, c + 560, y + 275, C.line, 1);
  ['May 26  ·  Brand refresh review  ·  Northstar Studio', 'May 22  ·  Campaign assets uploaded  ·  Bloom & Co.', 'May 18  ·  Product toolkit completed  ·  Arc & Oak'].forEach((line, i) => label(c + 15, y + 286 + i * 19, line, 8, C.body, { width: 520 }));
}

// 09 — notifications
{
  const [x, y] = [COLS[2], ROWS[2]];
  shell(x, y, W, H, 9, 'Notifications', 'ADMIN + USER');
  sidebar(x + 1, y + 28, 'Notifications');
  const c = x + 148;
  pageHeading(c, y + 43, 'Notifications', 'Project moments, messages and milestones that need your attention.', 'Mark all read');
  button(c, y + 85, 'All updates  ·  4', true, 107);
  button(c + 114, y + 85, 'Unread  ·  3', false, 88);
  rect(c, y + 125, 576, 234, { stroke: C.line, background: C.white });
  label(c + 13, y + 136, 'TODAY & RECENTLY', 8, C.muted);
  const updates = [
    ['▣', 'Olivia shared feedback on Brand refresh', 'Northstar Studio  ·  12 minutes ago', 'violet'],
    ['▧', 'A new file was added to your project', 'Brand guidelines v2.pdf  ·  1 hour ago', 'blue'],
    ['◷', 'Your task is due tomorrow', 'Review campaign concepts  ·  3 hours ago', 'orange'],
    ['✓', 'Product launch toolkit completed', 'Arc & Oak  ·  Yesterday', 'green'],
  ];
  updates.forEach(([glyph, headline, detail, tone], i) => {
    const yy = y + 162 + i * 46;
    ellipse(c + 14, yy, 25, 25, { stroke: C[`${tone}Light`], background: C[`${tone}Light`], strokeWidth: 1 });
    label(c + 21, yy + 6, glyph, 10, C[tone]);
    label(c + 50, yy + 1, headline, 9, C.ink, { width: 460 });
    label(c + 50, yy + 17, detail, 8, C.muted, { width: 400 });
    if (i < 3) ellipse(c + 551, yy + 9, 6, 6, { stroke: C.purple, background: C.purple, strokeWidth: .5 });
    if (i < updates.length - 1) stroke(c + 50, yy + 37, c + 563, yy + 37, '#eceef2', .8);
  });
}

// 10 — user profile
{
  const [x, y] = [COLS[0], ROWS[3]];
  shell(x, y, W, H, 10, 'User profile & preferences', 'ADMIN + USER');
  sidebar(x + 1, y + 28, 'Dashboard');
  const c = x + 148;
  pageHeading(c, y + 43, 'My profile', 'Your personal details and workspace preferences.', 'Edit profile');
  rect(c, y + 96, 279, 254, { stroke: C.line, background: C.white });
  avatar(c + 15, y + 110, 'AM', 'blue');
  label(c + 53, y + 115, 'Alex Morgan', 12, C.ink);
  label(c + 53, y + 136, 'Creative project manager', 8.5, C.muted);
  chip(c + 211, y + 116, 'ACTIVE', 'green', 56);
  stroke(c + 13, y + 151, c + 266, y + 151, C.line, 1);
  [['✉', 'EMAIL ADDRESS', 'alex@workspace.ai'], ['▣', 'WORKSPACE', 'Workspace Creative Studio'], ['◷', 'MEMBER SINCE', 'January 2024']].forEach(([glyph, key, value], i) => {
    const yy = y + 166 + i * 53;
    label(c + 15, yy + 6, glyph, 12, C.purple);
    label(c + 40, yy, key, 7.5, C.muted);
    label(c + 40, yy + 16, value, 9, C.body);
    if (i < 2) stroke(c + 15, yy + 41, c + 264, yy + 41, '#eceef2', .8);
  });
  rect(c + 294, y + 96, 282, 254, { stroke: C.line, background: C.white });
  label(c + 308, y + 110, 'WORKSPACE PREFERENCES', 9, C.ink);
  checkbox(c + 309, y + 144, 'Email notifications', true);
  label(c + 329, y + 162, 'Mentions and project changes', 8, C.muted);
  checkbox(c + 309, y + 194, 'Weekly project summary', true);
  label(c + 329, y + 212, 'Monday morning overview', 8, C.muted);
  checkbox(c + 309, y + 244, 'Product tips', false);
  label(c + 329, y + 262, 'Occasional ideas for your team', 8, C.muted);
  button(c + 308, y + 302, 'Save preferences', true, 130);
}

// 11 — navigation map and role journeys
{
  const [x, y] = [COLS[1], ROWS[3]];
  shell(x, y, W, H, 11, 'Navigation & user journeys', 'CLICKABLE FLOW MAP');
  label(x + 18, y + 45, 'ROLE ENTRY', 8, C.muted);
  rect(x + 18, y + 66, 156, 47, { stroke: C.purple, background: C.purpleLight, strokeWidth: 1.3 });
  label(x + 33, y + 81, 'Choose Admin or User', 10, C.purple, { width: 125 });
  arrow(x + 174, y + 90, x + 223, y + 90);
  rect(x + 227, y + 61, 209, 58, { stroke: C.border, background: C.white, strokeWidth: 1.2 });
  label(x + 240, y + 71, 'ROLE-AWARE DASHBOARD', 8, C.ink);
  label(x + 240, y + 89, 'Separate menus & permissions', 8, C.muted);
  arrow(x + 436, y + 90, x + 480, y + 90);
  rect(x + 484, y + 66, 235, 47, { stroke: C.green, background: C.greenLight, strokeWidth: 1.2 });
  label(x + 500, y + 81, 'Explore linked workspace screens', 9, C.green, { width: 200 });
  stroke(x + 17, y + 133, x + 721, y + 133, C.line, 1);
  label(x + 20, y + 146, 'ADMIN JOURNEY', 9, C.purple);
  label(x + 20, y + 165, 'Review dashboard  →  Assign projects & clients  →  Share resources  →  Check monthly performance', 9, C.body, { width: 695 });
  chip(x + 20, y + 189, 'Dashboard', 'purple', 87);
  chip(x + 121, y + 189, 'Team + projects', 'blue', 111);
  chip(x + 246, y + 189, 'Clients + uploads', 'green', 114);
  chip(x + 374, y + 189, 'Monthly workspace', 'orange', 126);
  label(x + 20, y + 231, 'USER JOURNEY', 9, C.blue);
  label(x + 20, y + 250, 'View assigned work  →  Find project files  →  Collaborate with clients  →  Generate ideas  →  Track updates', 9, C.body, { width: 695 });
  chip(x + 20, y + 274, 'Dashboard + tasks', 'blue', 118);
  chip(x + 151, y + 274, 'Repository', 'purple', 88);
  chip(x + 250, y + 274, 'Client details', 'green', 101);
  chip(x + 362, y + 274, 'AI assistant', 'orange', 92);
  chip(x + 465, y + 274, 'Notifications', 'rose', 105);
  label(x + 20, y + 324, 'Click a sidebar item or “Prototype tour” in the UI preview. Role switching is available from the profile menu.', 8, C.muted, { width: 680 });
}

// 12 — reusable component set
{
  const [x, y] = [COLS[2], ROWS[3]];
  shell(x, y, W, H, 12, 'Reusable UI components', 'DESIGN SYSTEM STARTER');
  label(x + 20, y + 48, 'BUTTONS', 8, C.muted);
  button(x + 20, y + 69, 'Primary action', true, 125);
  button(x + 156, y + 69, 'Secondary', false, 112);
  label(x + 300, y + 77, '+ Add  ·  Upload  ·  Save  ·  Cancel', 9, C.body, { width: 280 });
  stroke(x + 18, y + 112, x + 720, y + 112, C.line, 1);
  label(x + 20, y + 127, 'STATUS + PROGRESS', 8, C.muted);
  chip(x + 20, y + 149, 'IN PROGRESS', 'purple', 92);
  chip(x + 123, y + 149, 'COMPLETE', 'green', 77);
  chip(x + 211, y + 149, 'AT RISK', 'orange', 66);
  rect(x + 299, y + 158, 177, 5, { stroke: C.line, background: C.line, strokeWidth: .5 });
  rect(x + 299, y + 158, 123, 5, { stroke: C.purple, background: C.purple, strokeWidth: .5 });
  label(x + 487, y + 153, '68%', 9, C.body);
  stroke(x + 18, y + 183, x + 720, y + 183, C.line, 1);
  label(x + 20, y + 197, 'CARDS + INTERACTIONS', 8, C.muted);
  rect(x + 20, y + 220, 184, 91, { stroke: C.line, background: C.white });
  label(x + 32, y + 231, 'Metric card', 9, C.ink);
  label(x + 32, y + 251, '38', 19, C.purple);
  label(x + 70, y + 259, 'Total projects', 8, C.muted);
  label(x + 32, y + 288, '+6 this month', 8, C.green);
  rect(x + 218, y + 220, 204, 91, { stroke: C.line, background: C.white });
  avatar(x + 230, y + 231, 'NS', 'purple');
  label(x + 267, y + 233, 'Client row', 9, C.ink);
  label(x + 267, y + 252, 'Contact · status · budget', 8, C.muted);
  chip(x + 230, y + 276, 'ACTIVE', 'green', 62);
  rect(x + 437, y + 220, 282, 91, { stroke: C.line, background: C.white });
  label(x + 449, y + 231, 'File row + utility actions', 9, C.ink);
  label(x + 449, y + 253, 'PDF icon  ·  file name  ·  owner  ·  date', 8, C.body, { width: 260 });
  button(x + 449, y + 274, 'Open preview', false, 103);
  label(x + 20, y + 333, 'Reusable patterns: sidebar  ·  table rows  ·  modal forms  ·  filters  ·  notification items  ·  chat bubbles', 8, C.muted, { width: 690 });
}

const drawing = {
  type: 'excalidraw',
  version: 2,
  source: 'https://excalidraw.com',
  elements,
  appState: {
    theme: 'light',
    viewBackgroundColor: '#ffffff',
    currentItemStrokeColor: C.ink,
    currentItemBackgroundColor: 'transparent',
    currentItemFillStyle: 'solid',
    currentItemStrokeWidth: 1.5,
    currentItemStrokeStyle: 'solid',
    currentItemRoughness: 1,
    currentItemOpacity: 100,
    currentItemFontFamily: 1,
    currentItemRoundness: 'round',
    gridSize: null,
    zoom: { value: 0.48 },
    scrollX: 0,
    scrollY: 0,
    openMenu: null,
    zenModeEnabled: false,
    gridModeEnabled: false,
    objectsSnapModeEnabled: false,
    activeTool: { type: 'selection', customType: null, locked: false, lastActiveTool: 'selection' },
  },
  files: {},
};

await mkdir(outputDirectory, { recursive: true });
await writeFile(outputPath, `${JSON.stringify(drawing, null, 2)}\n`, 'utf8');
console.log(`Created ${outputPath} with ${elements.length} editable elements.`);
