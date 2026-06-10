/**
 * ScheduLogic - Core Logic Script
 * Data Isolation: Handled by 'state' object.
 * Formulas: 
 * TAT = CT - AT
 * WT = TAT - BT
 */

let currentAlgo = '';

// State management for independent data isolation per algorithm
const state = {
    fcfs: { count: 0, processes: [], tq: 0 },
    sjf: { count: 0, processes: [], tq: 0 },
    priority: { count: 0, processes: [], tq: 0 },
    rr: { count: 0, processes: [], tq: 0 }
};

// Navigation Logic
function showSection(algo) {
    currentAlgo = algo;
    
    // Toggle visibility
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('menuInstruction').classList.add('hidden');
    document.getElementById('featuresSection').classList.add('hidden');
    document.getElementById('overviewCard').classList.add('hidden');
    document.getElementById('algoSection').classList.remove('hidden');
    document.querySelector('footer').classList.add('hidden');
    
    // Refresh View based on existing state for this algo
    if (state[algo].count > 0) {
        document.getElementById('processCount').value = state[algo].count;
        if (algo === 'rr') document.getElementById('timeQuantum').value = state[algo].tq;
        generateTable(true); // reload existing data
    } else {
        resetUI();
    }

    const algoInfo = {
        'fcfs': {
            abbr: 'FCFS',
            full: 'First Come First Serve',
            type: 'NON-PREEMPTIVE',
            desc: 'Processes are executed in the order they arrive in the ready queue.',
            formula: 'TAT = CT - AT | WT = TAT - BT'
        },
        'sjf': {
            abbr: 'SJF',
            full: 'Shortest Job First',
            type: 'NON-PREEMPTIVE',
            desc: 'The process with the shortest burst time is executed first.',
            formula: 'TAT = CT - AT | WT = TAT - BT'
        },
        'priority': {
            abbr: 'PS',
            full: 'Priority Scheduling',
            type: 'PREEMPTIVE',
            desc: 'Processes with higher priority are executed before lower-priority processes.',
            formula: 'TAT = CT - AT | WT = TAT - BT'
        },
        'rr': {
            abbr: 'RR',
            full: 'Round Robin',
            type: 'NON-PREEMPTIVE',
            desc: 'CPU time is allocated using a specified time quantum.',
            formula: 'TAT = CT - AT | WT = TAT - BT'
        }
    };
    document.getElementById('algoTitle').innerText = algoInfo[algo].full;
    document.getElementById('algoType').innerText = `[ ${algoInfo[algo].type} ]`;
    document.getElementById('algoFormula').innerText = algoInfo[algo].formula;

    // Show/Hide RR specific input
    document.getElementById('rrInput').classList.toggle('hidden', algo !== 'rr');
}

function resetUI() {
    document.getElementById('processCount').value = '';
    document.getElementById('timeQuantum').value = '';
    document.getElementById('tableContainer').classList.add('hidden');
    document.getElementById('resultsArea').classList.add('hidden');
}

function hideSection() {
    document.getElementById('mainMenu').classList.remove('hidden');
    document.getElementById('menuInstruction').classList.remove('hidden');
    document.getElementById('featuresSection').classList.remove('hidden');
    document.getElementById('overviewCard').classList.remove('hidden');
    document.getElementById('algoSection').classList.add('hidden');
    document.querySelector('footer').classList.remove('hidden');
}

// Table Generation Logic
function generateTable(isReload = false) {
    const countInput = document.getElementById('processCount');
    const count = parseInt(countInput.value);
    
    if (!isReload && (!count || count <= 0 || count > 100)) {
        return alert("Please enter a valid number of processes (1-100).");
    }

    // Update state
    state[currentAlgo].count = count;
    if (currentAlgo === 'rr') state[currentAlgo].tq = parseInt(document.getElementById('timeQuantum').value) || 0;

    const container = document.getElementById('tableContainer');
    const header = document.getElementById('tableHeader');
    const body = document.getElementById('tableBody');
    document.getElementById('resultsArea').classList.add('hidden');
    
    let headHtml = '<th>Process</th><th>Arrival Time</th><th>Burst Time</th>';
    if (currentAlgo === 'priority') headHtml += '<th>Priority</th>';
    header.innerHTML = headHtml;

    let bodyHtml = '';
    const savedData = state[currentAlgo].processes;
    for (let i = 1; i <= count; i++) {
        const p = savedData[i-1] || { at: 0, bt: 1, priority: 1 };
        bodyHtml += `
            <tr>
                <td>P${i}</td>
                <td><input type="number" class="at" value="${p.at}" min="0"></td>
                <td><input type="number" class="bt" value="${p.bt}" min="1"></td>
                ${currentAlgo === 'priority' ? `<td><input type="number" class="priority" value="${p.priority}" min="1"></td>` : ''}
            </tr>`;
    }
    body.innerHTML = bodyHtml;
    container.classList.remove('hidden');
}

// Scheduling Algorithms
function calculate() {
    const rows = document.querySelectorAll('#tableBody tr');
    let processes = [];
    
    // Validation and Data Collection
    let isValid = true;
    rows.forEach((row, index) => {
        const at = row.querySelector('.at').value;
        const bt = row.querySelector('.bt').value;
        const prio = currentAlgo === 'priority' ? row.querySelector('.priority').value : 0;

        if (at === "" || bt === "" || (currentAlgo === 'priority' && prio === "")) {
            isValid = false; return;
        }
        if (parseInt(bt) <= 0) { isValid = false; return; }

        processes.push({
            id: `P${index + 1}`,
            at: parseInt(at),
            bt: parseInt(bt),
            priority: parseInt(prio),
            originalBt: parseInt(bt)
        });
    });

    if (!isValid) return alert("Validation Error: Check all fields. Burst time must be > 0.");
    if (currentAlgo === 'rr') {
        const tq = parseInt(document.getElementById('timeQuantum').value);
        if (!tq || tq <= 0) return alert("Please enter a valid Time Quantum (> 0).");
    }

    state[currentAlgo].processes = JSON.parse(JSON.stringify(processes)); // Save state

    let result = [];
    let gantt = [];

    if (currentAlgo === 'fcfs') result = solveFCFS(processes, gantt);
    else if (currentAlgo === 'sjf') result = solveSJF(processes, gantt);
    else if (currentAlgo === 'priority') result = solvePriorityPreemptive(processes, gantt);
    else if (currentAlgo === 'rr') result = solveRR(processes, gantt);

    displayResults(result, gantt);
}

// 1. FCFS Logic
function solveFCFS(procs, gantt) {
    procs.sort((a, b) => a.at - b.at);
    let time = 0;
    procs.forEach(p => {
        if (time < p.at) time = p.at;
        let start = time;
        time += p.bt;
        p.ct = time;
        p.tat = p.ct - p.at;
        p.wt = p.tat - p.bt;
        gantt.push({ id: p.id, start, end: time });
    });
    return procs;
}

// 2. SJF (Non-Preemptive)
function solveSJF(procs, gantt) {
    let time = 0;
    let completed = [];
    let n = procs.length;

    while (completed.length < n) {
        let available = procs.filter(p => p.at <= time && !completed.includes(p));
        if (available.length === 0) {
            time = Math.min(...procs.filter(p => !completed.includes(p)).map(p => p.at));
            continue;
        }
        available.sort((a, b) => a.bt - b.bt || a.at - b.at);
        let p = available[0];
        let start = time;
        time += p.bt;
        p.ct = time;
        p.tat = p.ct - p.at;
        p.wt = p.tat - p.bt;
        gantt.push({ id: p.id, start, end: time });
        completed.push(p);
    }
    return procs;
}

// 3. Priority Preemptive
function solvePriorityPreemptive(procs, gantt) {
    let time = 0, finished = 0, n = procs.length;
    let lastP = null;

    while (finished < n) {
        let available = procs.filter(p => p.at <= time && p.bt > 0);
        if (available.length === 0) {
            time++; continue;
        }
        available.sort((a, b) => a.priority - b.priority || a.at - b.at);
        let curr = available[0];
        
        if (lastP && lastP.id === curr.id) {
            gantt[gantt.length - 1].end++;
        } else {
            gantt.push({ id: curr.id, start: time, end: time + 1 });
        }
        
        curr.bt--;
        time++;
        lastP = curr;

        if (curr.bt === 0) {
            curr.ct = time;
            curr.tat = curr.ct - curr.at;
            curr.wt = curr.tat - curr.originalBt;
            finished++;
        }
    }
    return procs;
}

// 4. Round Robin
function solveRR(procs, gantt) {
    let tq = parseInt(document.getElementById('timeQuantum').value) || 2;
    let time = 0, finished = 0, n = procs.length;
    let queue = [];
    let visited = new Array(n).fill(false);

    // Initial check for arrivals at time 0
    procs.sort((a, b) => a.at - b.at);
    
    const addToQueue = (t) => {
        procs.forEach((p, i) => {
            if (!visited[i] && p.at <= t) {
                queue.push(p);
                visited[i] = true;
            }
        });
    };

    addToQueue(time);
    if(queue.length === 0 && procs.length > 0) {
        time = procs[0].at;
        addToQueue(time);
    }

    while (finished < n) {
        if (queue.length === 0) {
            time++;
            addToQueue(time);
            continue;
        }
        let p = queue.shift();
        let execute = Math.min(p.bt, tq);
        gantt.push({ id: p.id, start: time, end: time + execute });
        time += execute;
        p.bt -= execute;

        addToQueue(time); // New arrivals during execution get priority in queue

        if (p.bt > 0) queue.push(p);
        else {
            p.ct = time;
            p.tat = p.ct - p.at;
            p.wt = p.tat - p.originalBt;
            finished++;
        }
    }
    return procs;
}

// Reset current algo
function resetCurrentAlgo() {
    state[currentAlgo] = { count: 0, processes: [], tq: 0 };
    resetUI();
    document.getElementById('tableBody').innerHTML = '';
    document.getElementById('tableContainer').classList.add('hidden');
}

// Display results in UI
function displayResults(procs, gantt) {
    document.getElementById('resultsArea').classList.remove('hidden');
    const tbody = document.getElementById('resultBody');
    tbody.innerHTML = procs.map(p => `
        <tr>
            <td>${p.id}</td>
            <td>${p.ct}</td>
            <td>${p.tat}</td>
            <td>${p.wt}</td>
        </tr>
    `).join('');

    // Average stats
    let totalTat = procs.reduce((s, p) => s + p.tat, 0);
    let totalWt = procs.reduce((s, p) => s + p.wt, 0);
    document.getElementById('awt').innerText = (totalWt / procs.length).toFixed(2);
    document.getElementById('att').innerText = (totalTat / procs.length).toFixed(2);

    // Gantt Chart
    const ganttDiv = document.getElementById('ganttChart');
    ganttDiv.innerHTML = gantt.map(g => `
        <div class="gantt-block" style="width: ${Math.max(45, (g.end - g.start) * 20)}px">
            ${g.id}
            <span>${g.start}</span>
            ${g === gantt[gantt.length-1] ? `<span style="left: auto; right: 0;">${g.end}</span>` : ''}
        </div>
    `).join('');
}
