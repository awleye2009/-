/**
  Eco-Friendly Building Materials Lewis Dot & 3D Molecular Simulator
  Core Logic, Interactive Snapping Grid, Graph connectivity, VSEPR 3D Projection Engine
**/

// --- STATE MANAGEMENT ---
const state = {
  selectedMolecule: 'HCOOH', // HCOOH | CH3OH | C2H4
  gridSize: 5,
  grid: Array(25).fill(null), // Holds atom objects: { type: 'C'|'H'|'O', index } or null
  bonds: [], // Array of bond objects: { from: index1, to: index2, type: 1|2|3 }
  selectedAtomForBond: null, // First click atom index for bonding
  activeTool: 'C', // 'C' | 'H' | 'O' | 'BOND' | 'ERASE'
  
  // 3D rotation state
  rotX: -0.5,
  rotY: 0.6,
  isDragging3D: false,
  lastMouseX: 0,
  lastMouseY: 0,
  
  // Quiz and Hint status
  currentHintStep: 0,
  hintResolved: false
};

// Target molecule validation configurations
const TARGET_SPECS = {
  HCOOH: {
    name: '포름산 (HCOOH)',
    desc: '포름산은 천연 목재 바인더 성분입니다. C(탄소)를 중심으로 두고 한쪽 O와는 단일 결합(및 H 연결), 다른 O와는 이중 결합(=O)을 형성하며 C에 H가 단일 결합으로 직접 붙습니다. C는 결합 4개, O는 결합 2개, H는 결합 1개를 만족해야 합니다.',
    atomCounts: { C: 1, H: 2, O: 2 },
    // 3D local coords for rendering
    coords3d: [
      { type: 'C', x: 0, y: 0.2, z: 0 },
      { type: 'O', x: -1.0, y: 0.9, z: 0 }, // double bond O
      { type: 'O', x: 1.0, y: -0.6, z: 0 }, // single bond O
      { type: 'H', x: -0.9, y: -0.7, z: 0 }, // H attached to C
      { type: 'H', x: 1.9, y: -0.2, z: 0 }  // H attached to O
    ],
    bonds3d: [
      { from: 0, to: 1, type: 2 }, // C=O
      { from: 0, to: 2, type: 1 }, // C-O
      { from: 0, to: 3, type: 1 }, // C-H
      { from: 2, to: 4, type: 1 }  // O-H
    ],
    hintQuiz: {
      question: 'Q. 포름산의 중심 탄소(C)가 옥텟 규칙을 만족하여 비공유 전자쌍 없이 가장 안정한 루이스 구조식을 가지려면 탄소 주변에 총 몇 개의 결합선이 필요할까요?',
      options: [
        { text: 'A. 2개 - 탄소는 2가 원소이므로 단일 결합 2개면 충분하다.', correct: false, feedback: '오답입니다. 탄소의 원자가 전자는 4개이므로 결합선이 더 많이 필요합니다.' },
        { text: 'B. 4개 - 탄소는 원자가 전자가 4개이므로 4개의 결합선을 가져야 주변에 8개의 전자가 채워진다.', correct: true, feedback: '정답입니다! 탄소는 4개의 공유 전자쌍을 형성해야 옥텟 규칙을 만족합니다. 중심 탄소와 위쪽 산소 사이에 이중 결합(=)을 만들어 보세요.' },
        { text: 'C. 6개 - 옥텟 규칙을 넘어서 확장된 옥텟을 만족해야 하므로 6개이다.', correct: false, feedback: '오답입니다. 2주기 원소인 탄소는 최대 8개의 전자(결합선 4개)만 가질 수 있습니다.' }
      ]
    }
  },
  CH3OH: {
    name: '메탄올 (CH₃OH)',
    desc: '메탄올은 무독성 천연 접착용 용제 원료로 쓰입니다. C(탄소)를 중앙에 두고 3개의 H가 각각 단일 결합으로 연결되며, C에 O가 단일 결합으로 붙고, 그 O에 마지막 H가 단일 결합으로 붙습니다. 모든 원소가 단일 결합만 가집니다.',
    atomCounts: { C: 1, H: 4, O: 1 },
    coords3d: [
      { type: 'C', x: 0, y: 0, z: 0 },
      { type: 'O', x: 1.0, y: 0.8, z: 0 },
      { type: 'H', x: -0.5, y: -0.6, z: 0.8 },
      { type: 'H', x: -0.5, y: -0.6, z: -0.8 },
      { type: 'H', x: -0.8, y: 0.8, z: 0 },
      { type: 'H', x: 1.8, y: 0.3, z: 0 }
    ],
    bonds3d: [
      { from: 0, to: 1, type: 1 },
      { from: 0, to: 2, type: 1 },
      { from: 0, to: 3, type: 1 },
      { from: 0, to: 4, type: 1 },
      { from: 1, to: 5, type: 1 }
    ],
    hintQuiz: {
      question: 'Q. 메탄올(CH₃OH)의 산소(O) 주변에 존재하는 공유 전자쌍과 비공유 전자쌍의 개수로 알맞은 것은 무엇인가요?',
      options: [
        { text: 'A. 공유 전자쌍 2쌍, 비공유 전자쌍 2쌍', correct: true, feedback: '정답입니다! 산소는 수소 및 탄소와 공유 결합을 각각 1개씩(총 2쌍) 형성하고 비공유 전자쌍 2쌍을 가져 옥텟 규칙을 만족합니다.' },
        { text: 'B. 공유 전자쌍 1쌍, 비공유 전자쌍 3쌍', correct: false, feedback: '오답입니다. 산소는 양쪽(C와 H)과 결합하므로 2쌍의 공유 전자쌍이 필요합니다.' },
        { text: 'C. 공유 전자쌍 3쌍, 비공유 전자쌍 1쌍', correct: false, feedback: '오답입니다. 산소가 3쌍의 결합을 가지면 포멀 전하가 불안정해집니다.' }
      ]
    }
  },
  C2H4: {
    name: '에틸렌 (C₂H₄)',
    desc: '에틸렌은 친환경 수지 합성 단위체입니다. 두 C(탄소)가 이중 결합으로 연결되어야 하며, 각 탄소 원자에 2개씩의 H가 단일 결합으로 평면 상에 결합합니다. 탄소와 탄소 사이에 이중 결합이 위치합니다.',
    atomCounts: { C: 2, H: 4, O: 0 },
    coords3d: [
      { type: 'C', x: -0.7, y: 0, z: 0 },
      { type: 'C', x: 0.7, y: 0, z: 0 },
      { type: 'H', x: -1.3, y: 0.9, z: 0 },
      { type: 'H', x: -1.3, y: -0.9, z: 0 },
      { type: 'H', x: 1.3, y: 0.9, z: 0 },
      { type: 'H', x: 1.3, y: -0.9, z: 0 }
    ],
    bonds3d: [
      { from: 0, to: 1, type: 2 }, // C=C
      { from: 0, to: 2, type: 1 },
      { from: 0, to: 3, type: 1 },
      { from: 1, to: 4, type: 1 },
      { from: 1, to: 5, type: 1 }
    ],
    hintQuiz: {
      question: 'Q. 에틸렌(C₂H₄)의 두 탄소(C)가 각각 주변에 8개의 전자를 채워 옥텟 규칙을 안정하게 만족하기 위해서는 두 탄소 사이에 어떤 형태의 공유 결합이 결합되어야 할까요?',
      options: [
        { text: 'A. 단일 결합', correct: false, feedback: '오답입니다. 단일 결합일 경우 탄소의 최외각 전자가 6개에 머무르게 됩니다.' },
        { text: 'B. 이중 결합', correct: true, feedback: '정답입니다! 탄소-탄소 사이의 이중 결합(4개 전자 공유)이 있어야 각 탄소가 수소 2개와 단일결합 2개를 더해 총 8개의 옥텟을 완벽히 만족합니다.' },
        { text: 'C. 삼중 결합', correct: false, feedback: '오답입니다. 삼중 결합이면 탄소가 수소와 결합할 팔이 모자라거나 수소가 부족해집니다.' }
      ]
    }
  }
};

let elements = {};
let ctx3D = null;

// --- INIT SYSTEM ---
function init() {
  elements = {
    btnStart: document.getElementById('btn-start-simulation'),
    startScreen: document.getElementById('start-screen'),
    btnHcooh: document.getElementById('btn-mol-hcooh'),
    btnCh3oh: document.getElementById('btn-mol-ch3oh'),
    btnC2h4: document.getElementById('btn-mol-c2h4'),
    gridBoard: document.getElementById('grid-board'),
    btnClear: document.getElementById('btn-clear-board'),
    btnSubmit: document.getElementById('btn-submit-molecule'),
    targetFormula: document.getElementById('target-mol-formula'),
    targetDesc: document.getElementById('target-mol-desc'),
    validAtomCount: document.getElementById('valid-atom-count'),
    validOctetC: document.getElementById('valid-octet-c'),
    validOctetO: document.getElementById('valid-octet-o'),
    validOctetH: document.getElementById('valid-octet-h'),
    quizHintBox: document.getElementById('quiz-hint-box'),
    quizHintQuestion: document.getElementById('quiz-hint-question'),
    quizHintOptions: document.getElementById('quiz-hint-options'),
    quizHintFeedback: document.getElementById('quiz-hint-feedback'),
    canvas3D: document.getElementById('threeDCanvas')
  };

  ctx3D = elements.canvas3D.getContext('2d');

  setupEventListeners();
  buildGridWorkspace();
  selectMolecule('HCOOH');
  run3DLoop();
}

// --- BUILD GRID BOARD ---
function buildGridWorkspace() {
  elements.gridBoard.innerHTML = '';
  for (let i = 0; i < 25; i++) {
    const cell = document.createElement('div');
    cell.className = 'grid-cell';
    cell.dataset.index = i;
    cell.addEventListener('click', () => handleCellClick(i));
    elements.gridBoard.appendChild(cell);
  }
}

// --- SETUP EVENT LISTENERS ---
function setupEventListeners() {
  elements.btnStart.addEventListener('click', () => {
    elements.startScreen.classList.add('hidden');
  });

  // Molecule selector buttons
  elements.btnHcooh.addEventListener('click', () => selectMolecule('HCOOH'));
  elements.btnCh3oh.addEventListener('click', () => selectMolecule('CH3OH'));
  elements.btnC2h4.addEventListener('click', () => selectMolecule('C2H4'));

  // Tool buttons
  const toolButtons = document.querySelectorAll('.tool-btn');
  toolButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      toolButtons.forEach(b => b.classList.remove('active'));
      const target = e.currentTarget;
      target.classList.add('active');
      state.activeTool = target.dataset.tool;
      state.selectedAtomForBond = null; // Reset bond selection on tool change
      updateGridHighlights();
    });
  });

  elements.btnClear.addEventListener('click', clearBoard);
  elements.btnSubmit.addEventListener('click', checkMoleculeCorrectness);

  // 3D Canvas rotation controls
  elements.canvas3D.addEventListener('mousedown', (e) => {
    state.isDragging3D = true;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!state.isDragging3D) return;
    const deltaX = e.clientX - state.lastMouseX;
    const deltaY = e.clientY - state.lastMouseY;
    state.lastMouseX = e.clientX;
    state.lastMouseY = e.clientY;

    state.rotY += deltaX * 0.01;
    state.rotX += deltaY * 0.01;
  });

  window.addEventListener('mouseup', () => {
    state.isDragging3D = false;
  });
}

// --- SELECT MOLECULE TARGET ---
function selectMolecule(molKey) {
  state.selectedMolecule = molKey;
  
  // Highlight buttons
  [elements.btnHcooh, elements.btnCh3oh, elements.btnC2h4].forEach(btn => {
    if (btn.id.includes(molKey.toLowerCase())) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Load specs
  const spec = TARGET_SPECS[molKey];
  elements.targetFormula.textContent = spec.name;
  elements.targetDesc.textContent = spec.desc;

  const statusIndicator = document.getElementById('system-status-indicator');
  if (statusIndicator) {
    statusIndicator.textContent = 'DESIGNING ECO-BONDERS';
    statusIndicator.style.backgroundColor = 'rgba(99, 102, 241, 0.1)';
    statusIndicator.style.color = 'var(--tw-semantic-color-txt-brand)';
  }

  clearBoard();
  hideHintBox();
}

// --- CLEAR BOARD ---
function clearBoard() {
  state.grid = Array(25).fill(null);
  state.bonds = [];
  state.selectedAtomForBond = null;
  state.hintResolved = false;
  hideHintBox();
  renderWorkspace();
  validateLatticeRules();
}

// --- INTERACTIVE GRID ACTION ---
function handleCellClick(index) {
  const cellState = state.grid[index];
  const tool = state.activeTool;

  if (tool === 'C' || tool === 'H' || tool === 'O') {
    // Place atom
    state.grid[index] = { type: tool, index };
    // Remove existing bonds to this index
    state.bonds = state.bonds.filter(b => b.from !== index && b.to !== index);
  } else if (tool === 'ERASE') {
    // Delete atom and associated bonds
    state.grid[index] = null;
    state.bonds = state.bonds.filter(b => b.from !== index && b.to !== index);
  } else if (tool === 'BOND') {
    if (cellState === null) return; // Cannot bond empty cell
    
    if (state.selectedAtomForBond === null) {
      // First click
      state.selectedAtomForBond = index;
    } else {
      const firstIndex = state.selectedAtomForBond;
      state.selectedAtomForBond = null; // Reset

      if (firstIndex === index) return; // Cannot bond to self

      // Check adjacency (horizontal or vertical only)
      const x1 = firstIndex % 5;
      const y1 = Math.floor(firstIndex / 5);
      const x2 = index % 5;
      const y2 = Math.floor(index / 5);
      
      const distance = Math.abs(x1 - x2) + Math.abs(y1 - y2);
      if (distance !== 1) {
        alert('바로 인접한 원자들만 연결할 수 있습니다.');
        return;
      }

      // Check bond toggle (none -> single -> double -> triple -> none)
      const existingBondIdx = state.bonds.findIndex(b => 
        (b.from === firstIndex && b.to === index) || (b.from === index && b.to === firstIndex)
      );

      if (existingBondIdx === -1) {
        // Create new single bond
        state.bonds.push({ from: firstIndex, to: index, type: 1 });
      } else {
        const bond = state.bonds[existingBondIdx];
        if (bond.type === 1) {
          bond.type = 2; // Double
        } else if (bond.type === 2) {
          // Triples are chemically limited for O/H but let them cycle or restrict to H
          const hasHydrogen = state.grid[firstIndex].type === 'H' || state.grid[index].type === 'H';
          if (hasHydrogen) {
            // Hydrogen can only have single bonds
            state.bonds.splice(existingBondIdx, 1);
          } else {
            bond.type = 3; // Triple
          }
        } else {
          // Remove bond
          state.bonds.splice(existingBondIdx, 1);
        }
      }
    }
  }

  renderWorkspace();
  validateLatticeRules();
}

// --- DRAW AND RENDER WORKSPACE ---
function renderWorkspace() {
  const cells = elements.gridBoard.children;

  // Clear cells
  for (let i = 0; i < 25; i++) {
    cells[i].innerHTML = '';
  }

  // Draw atoms
  state.grid.forEach((atom, idx) => {
    if (atom === null) return;
    const atomDiv = document.createElement('div');
    atomDiv.className = `atom-node ${atom.type}`;
    atomDiv.textContent = atom.type;
    if (state.selectedAtomForBond === idx) {
      atomDiv.classList.add('selected');
    }
    
    // Draw non-bonding valence dot indicator (simple visualization)
    drawValenceElectronDots(atomDiv, atom);

    cells[idx].appendChild(atomDiv);
  });

  // Draw bonds using SVG lines
  drawBondLines();
}

// --- DRAW ELECTRON DOTS ---
function drawValenceElectronDots(atomDiv, atom) {
  // Simple layout of outer dots based on valence count and current bonds
  // For C (4 valence), O (6 valence), H (1 valence)
  const bondsCount = getBondsForAtom(atom.index).reduce((acc, curr) => acc + curr.type, 0);
  let lonePairs = 0;
  if (atom.type === 'O') lonePairs = 2; // O typically has 2 lone pairs
  if (atom.type === 'C') lonePairs = Math.max(0, 2 - Math.floor(bondsCount/2));

  // Render small dots inside the atom container
  for (let l = 0; l < lonePairs * 2; l++) {
    const dot = document.createElement('span');
    dot.className = 'valence-dot';
    // Offset dots slightly around edges
    const angle = (l * Math.PI) / 2;
    dot.style.top = `${17 + Math.sin(angle) * 12}px`;
    dot.style.left = `${17 + Math.cos(angle) * 12}px`;
    atomDiv.appendChild(dot);
  }
}

// --- DRAW BOND SVG LINES ---
function drawBondLines() {
  // Remove existing SVG
  const existingSvg = elements.gridBoard.querySelector('.bond-svg');
  if (existingSvg) existingSvg.remove();

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'bond-svg');

  state.bonds.forEach(bond => {
    const x1 = (bond.from % 5) * 56 + 28 + (bond.from % 5) * 4;
    const y1 = Math.floor(bond.from / 5) * 56 + 28 + Math.floor(bond.from / 5) * 4;
    const x2 = (bond.to % 5) * 56 + 28 + (bond.to % 5) * 4;
    const y2 = Math.floor(bond.to / 5) * 56 + 28 + Math.floor(bond.to / 5) * 4;

    if (bond.type === 1) {
      // Single bond
      createSvgLine(svg, x1, y1, x2, y2, '#f2f6ff', 3);
    } else if (bond.type === 2) {
      // Double bond (2 parallel lines)
      const dx = y2 - y1;
      const dy = x1 - x2;
      const len = Math.hypot(dx, dy);
      const ox = (dx / len) * 4;
      const oy = (dy / len) * 4;

      createSvgLine(svg, x1 + ox, y1 + oy, x2 + ox, y2 + oy, '#f2f6ff', 2);
      createSvgLine(svg, x1 - ox, y1 - oy, x2 - ox, y2 - oy, '#f2f6ff', 2);
    } else if (bond.type === 3) {
      // Triple bond (3 lines)
      const dx = y2 - y1;
      const dy = x1 - x2;
      const len = Math.hypot(dx, dy);
      const ox = (dx / len) * 6;
      const oy = (dy / len) * 6;

      createSvgLine(svg, x1 + ox, y1 + oy, x2 + ox, y2 + oy, '#f2f6ff', 2);
      createSvgLine(svg, x1, y1, x2, y2, '#f2f6ff', 2);
      createSvgLine(svg, x1 - ox, y1 - oy, x2 - ox, y2 - oy, '#f2f6ff', 2);
    }
  });

  elements.gridBoard.appendChild(svg);
}

function createSvgLine(svg, x1, y1, x2, y2, color, width) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', x1);
  line.setAttribute('y1', y1);
  line.setAttribute('x2', x2);
  line.setAttribute('y2', y2);
  line.setAttribute('stroke', color);
  line.setAttribute('stroke-width', width);
  svg.appendChild(line);
}

// --- UTILITIES ---
function getBondsForAtom(index) {
  return state.bonds.filter(b => b.from === index || b.to === index);
}

function updateGridHighlights() {
  const cells = elements.gridBoard.children;
  for (let i = 0; i < 25; i++) {
    if (state.activeTool === 'BOND') {
      cells[i].style.cursor = 'crosshair';
    } else if (state.activeTool === 'ERASE') {
      cells[i].style.cursor = 'no-drop';
    } else {
      cells[i].style.cursor = 'pointer';
    }
  }
}

// --- FORMULA AND OCTET RULE VALIDATION ---
function validateLatticeRules() {
  const activeSpec = TARGET_SPECS[state.selectedMolecule];
  
  // 1. Check Atom Counts
  const counts = { C: 0, H: 0, O: 0 };
  state.grid.forEach(atom => {
    if (atom) counts[atom.type]++;
  });

  const exactAtoms = counts.C === activeSpec.atomCounts.C &&
                     counts.H === activeSpec.atomCounts.H &&
                     counts.O === activeSpec.atomCounts.O;

  updateValidationItem(elements.validAtomCount, exactAtoms, `원자 개수 만족 (C:${counts.C}/${activeSpec.atomCounts.C}, H:${counts.H}/${activeSpec.atomCounts.H}, O:${counts.O}/${activeSpec.atomCounts.O})`);

  // 2. Check Octet rules per element
  let octetCOk = true;
  let octetOOk = true;
  let duetHOk = true;

  let hasC = false;
  let hasO = false;
  let hasH = false;

  state.grid.forEach(atom => {
    if (!atom) return;
    
    // Sum the shared electrons from bonds (each bond type represents 2 shared electrons)
    const activeBonds = getBondsForAtom(atom.index);
    const bondsSum = activeBonds.reduce((acc, curr) => acc + curr.type, 0);

    if (atom.type === 'C') {
      hasC = true;
      // C needs 4 bonds (8 outer electrons) to meet octet
      if (bondsSum !== 4) octetCOk = false;
    } else if (atom.type === 'O') {
      hasO = true;
      // O needs 2 bonds (and has 2 lone pairs) to meet octet
      if (bondsSum !== 2) octetOOk = false;
    } else if (atom.type === 'H') {
      hasH = true;
      // H needs exactly 1 bond (2 outer electrons) to meet duet
      if (bondsSum !== 1) duetHOk = false;
    }
  });

  updateValidationItem(elements.validOctetC, hasC && octetCOk, '탄소(C)의 옥텟 규칙 만족 (원자가 결합 4개)');
  updateValidationItem(elements.validOctetO, (hasO && octetOOk) || (!hasO && activeSpec.atomCounts.O === 0), '산소(O)의 옥텟 규칙 만족 (원자가 결합 2개)');
  updateValidationItem(elements.validOctetH, hasH && duetHOk, '수소(H)의 듀엣 규칙 만족 (원자가 결합 1개)');

  return exactAtoms && octetCOk && octetOOk && duetHOk;
}

function updateValidationItem(el, isValid, text) {
  if (isValid) {
    el.textContent = `✅ ${text}`;
    el.style.color = '#10b981';
  } else {
    el.textContent = `❌ ${text}`;
    el.style.color = '#dc2e47';
  }
}

// --- GRAPH DISSOCIATION & ISOMORPHISM VERIFIER ---
function checkMoleculeCorrectness() {
  const isFormulasValid = validateLatticeRules();

  if (!isFormulasValid) {
    showHintBox();
    alert('제출 실패: 분자 원자의 총 개수가 일치하지 않거나 옥텟 규칙을 충족하지 않는 원소가 있습니다. 힌트 퀴즈를 확인해 보세요.');
    return;
  }

  // Check connectivity (DFS to guarantee it's a single connected component)
  const placedIndices = [];
  state.grid.forEach((atom, idx) => {
    if (atom) placedIndices.push(idx);
  });

  if (placedIndices.length === 0) return;

  const visited = new Set();
  function dfs(idx) {
    visited.add(idx);
    const bonds = getBondsForAtom(idx);
    bonds.forEach(bond => {
      const neighbor = bond.from === idx ? bond.to : bond.from;
      if (!visited.has(neighbor)) {
        dfs(neighbor);
      }
    });
  }

  dfs(placedIndices[0]);

  if (visited.size !== placedIndices.length) {
    alert('제출 실패: 분자가 하나로 연결되어 있지 않고 분리되어 있습니다.');
    return;
  }

  // Perfect Assembly!
  alert('축하합니다! 루이스 구조식을 정확히 조립하였습니다. 친환경 건축 자재 화학 원리 통과!');
  state.hintResolved = true;
  hideHintBox();

  // Unlock next steps or congratulate
  setTimeout(() => {
    const statusIndicator = document.getElementById('system-status-indicator');
    if (statusIndicator) {
      statusIndicator.textContent = 'COMPLETED: ' + state.selectedMolecule;
      statusIndicator.style.backgroundColor = 'rgba(16, 185, 129, 0.2)';
      statusIndicator.style.color = '#10b981';
    }
  }, 800);
}

// --- INTERACTIVE MULTIPLE CHOICE HINT BOARD ---
function showHintBox() {
  const spec = TARGET_SPECS[state.selectedMolecule];
  elements.quizHintBox.classList.remove('hidden');
  elements.quizHintQuestion.textContent = spec.hintQuiz.question;
  elements.quizHintFeedback.textContent = '';
  
  elements.quizHintOptions.innerHTML = '';
  spec.hintQuiz.options.forEach((opt, idx) => {
    const optBtn = document.createElement('button');
    optBtn.className = 'hint-opt-btn';
    optBtn.textContent = opt.text;
    optBtn.addEventListener('click', () => {
      if (opt.correct) {
        elements.quizHintFeedback.textContent = opt.feedback;
        elements.quizHintFeedback.style.color = '#10b981';
      } else {
        elements.quizHintFeedback.textContent = opt.feedback;
        elements.quizHintFeedback.style.color = '#dc2e47';
      }
    });
    elements.quizHintOptions.appendChild(optBtn);
  });
}

function hideHintBox() {
  elements.quizHintBox.classList.add('hidden');
}

// --- 3D ROTATION RENDERING COMPONENT (VSEPR Drawing Engine) ---
function run3DLoop() {
  function render() {
    draw3D();
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

function draw3D() {
  const width = elements.canvas3D.width;
  const height = elements.canvas3D.height;
  
  ctx3D.fillStyle = '#101013';
  ctx3D.fillRect(0, 0, width, height);

  // Draw title indicating status
  ctx3D.fillStyle = 'rgba(242, 246, 255, 0.4)';
  ctx3D.font = '600 11px sans-serif';
  ctx3D.textAlign = 'left';
  ctx3D.fillText(`${state.selectedMolecule} 3D VSEPR 분자 구조식`, 15, 25);

  const spec = TARGET_SPECS[state.selectedMolecule];
  const atoms = spec.coords3d;
  const bonds = spec.bonds3d;

  // Projection matrix variables based on rotX, rotY
  const cosY = Math.cos(state.rotY);
  const sinY = Math.sin(state.rotY);
  const cosX = Math.cos(state.rotX);
  const sinX = Math.sin(state.rotX);

  const scale = 50;
  const cx = width / 2;
  const cy = height / 2;

  // Project vertices
  const projected = atoms.map(atom => {
    // Rotate Y
    let x1 = atom.x * cosY - atom.z * sinY;
    let z1 = atom.x * sinY + atom.z * cosY;
    // Rotate X
    let y2 = atom.y * cosX - z1 * sinX;
    let z2 = atom.y * sinX + z1 * cosX;

    // Apply scale & perspective translation
    const screenX = cx + x1 * scale;
    const screenY = cy + y2 * scale;
    
    return {
      type: atom.type,
      x: screenX,
      y: screenY,
      z: z2
    };
  });

  // Draw bond cylinders (draw bonds first so atoms sit on top)
  bonds.forEach(bond => {
    const p1 = projected[bond.from];
    const p2 = projected[bond.to];

    ctx3D.beginPath();
    ctx3D.moveTo(p1.x, p1.y);
    ctx3D.lineTo(p2.x, p2.y);
    
    if (bond.type === 2) {
      // Double bond double stroke
      ctx3D.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx3D.lineWidth = 8;
      ctx3D.stroke();
      
      ctx3D.strokeStyle = '#202025';
      ctx3D.lineWidth = 2;
      ctx3D.stroke();
    } else {
      ctx3D.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx3D.lineWidth = 4;
      ctx3D.stroke();
    }
  });

  // Sort atoms by Z depth (Painters algorithm) for correct overlay drawing
  const sortedIndices = Array.from(Array(projected.length).keys());
  sortedIndices.sort((a, b) => projected[a].z - projected[b].z);

  // Draw atom spheres
  sortedIndices.forEach(idx => {
    const p = projected[idx];
    const baseRadius = p.type === 'C' ? 16 : p.type === 'O' ? 14 : 10;
    
    // Depth shading factor
    const depthScale = (p.z + 3.0) / 6.0; // clamp/scale to [0.5, 1.5]
    const r = baseRadius * (0.8 + depthScale * 0.4);

    // Radial gradient for sphere lighting effect
    const grad = ctx3D.createRadialGradient(p.x - r/3, p.y - r/3, r/8, p.x, p.y, r);
    
    if (p.type === 'C') {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#3c3c4b');
    } else if (p.type === 'O') {
      grad.addColorStop(0, '#ff7187');
      grad.addColorStop(1, '#dc2e47');
    } else if (p.type === 'H') {
      grad.addColorStop(0, '#a5b4fc');
      grad.addColorStop(1, '#6366f1');
    }

    ctx3D.beginPath();
    ctx3D.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx3D.fillStyle = grad;
    ctx3D.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx3D.shadowBlur = 6;
    ctx3D.fill();
    ctx3D.shadowBlur = 0; // Reset
  });
}

// Start simulator on load
window.onload = init;
