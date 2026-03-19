const colors = [
    { id: 'red', hex: '#e53935', key: 'r', kr: '빨강', en: 'RED' },
    { id: 'blue', hex: '#1e88e5', key: 'b', kr: '파랑', en: 'BLUE' },
    { id: 'green', hex: '#43a047', key: 'g', kr: '초록', en: 'GREEN' },
    { id: 'yellow', hex: '#fbc02d', key: 'y', kr: '노랑', en: 'YELLOW' },
    { id: 'purple', hex: '#8e24aa', key: 'p', kr: '보라', en: 'PURPLE' },
    { id: 'black', hex: '#000000', key: 'k', kr: '검정', en: 'BLACK' },
    { id: 'white', hex: '#ffffff', key: 'w', kr: '하양', en: 'WHITE' }
];

let currentTrial = 0;
const totalPractice = 4;
const totalMain = 20;
let phase = 'start'; // 'start' or 'practice' or 'main' or 'done'
let currentStimulus = null;
let participantId = '';

// Main phase structured conditions
// 10 KR (5 Congruent, 5 Incongruent), 10 EN (5 Congruent, 5 Incongruent)
let mainTrialsSequence = [];

function generateMainTrials() {
    mainTrialsSequence = [];
    
    // Helper to get incongruent color
    const getIncongruent = (baseColorId) => {
        let options = colors.filter(c => c.id !== baseColorId);
        return options[Math.floor(Math.random() * options.length)];
    };
    
    // 5 KR Congruent
    for(let i=0; i<5; i++) {
        let c = colors[Math.floor(Math.random() * colors.length)];
        mainTrialsSequence.push({ isKorean: true, isCongruent: true, textObj: c, inkColorObj: c });
    }
    // 5 KR Incongruent
    for(let i=0; i<5; i++) {
        let textObj = colors[Math.floor(Math.random() * colors.length)];
        let inkColorObj = getIncongruent(textObj.id);
        mainTrialsSequence.push({ isKorean: true, isCongruent: false, textObj: textObj, inkColorObj: inkColorObj });
    }
    // 5 EN Congruent
    for(let i=0; i<5; i++) {
        let c = colors[Math.floor(Math.random() * colors.length)];
        mainTrialsSequence.push({ isKorean: false, isCongruent: true, textObj: c, inkColorObj: c });
    }
    // 5 EN Incongruent
    for(let i=0; i<5; i++) {
        let textObj = colors[Math.floor(Math.random() * colors.length)];
        let inkColorObj = getIncongruent(textObj.id);
        mainTrialsSequence.push({ isKorean: false, isCongruent: false, textObj: textObj, inkColorObj: inkColorObj });
    }
    
    // Shuffle the main trials sequence
    mainTrialsSequence.sort(() => Math.random() - 0.5);
}

// Metrics collection
let startTime = 0;
let resultsData = [];
let totalErrors = 0;

const phaseTitleEl = document.getElementById('phase-title');
const progressEl = document.getElementById('progress');
const stimulusWordEl = document.getElementById('stimulus-word');
const stimulusCardEl = document.querySelector('.stimulus-card');
const buttons = document.querySelectorAll('.pad-btn');
const startBtn = document.getElementById('start-btn');
const participantInput = document.getElementById('participant-id');
let acceptingInput = false;

function init() {
    startBtn.addEventListener('click', startExperiment);
    participantInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') startExperiment();
    });
}

function startExperiment() {
    participantId = participantInput.value.trim();
    if (!participantId) {
        alert("참가자 ID를 입력해주세요!");
        return;
    }
    
    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('task-screen').style.display = 'block';
    
    generateMainTrials();
    
    currentTrial = 0;
    phase = 'practice';
    document.addEventListener('keydown', handleKey);
    
    // Only bind pad buttons that have data-color (ignore start/reload buttons)
    buttons.forEach(btn => {
        if (btn.dataset.color) {
            btn.addEventListener('click', () => handleResponse(btn.dataset.color));
        }
    });
    
    // Start experiment
    nextTrial();
}

function nextTrial() {
    if (phase === 'practice' && currentTrial >= totalPractice) {
        phase = 'main';
        currentTrial = 0;
        alert("연습이 끝났습니다. 본 실험을 시작합니다!");
    } else if (phase === 'main' && currentTrial >= totalMain) {
        phase = 'done';
        showResults();
        return;
    }
    
    currentTrial++;
    updateUI();
    
    let inkColor, textObj, isKorean, isCongruent;
    
    if (phase === 'main') {
        const trialConfig = mainTrialsSequence[currentTrial - 1];
        inkColor = trialConfig.inkColorObj;
        textObj = trialConfig.textObj;
        isKorean = trialConfig.isKorean;
        isCongruent = trialConfig.isCongruent;
    } else {
        // Random for practice
        inkColor = colors[Math.floor(Math.random() * colors.length)];
        textObj = colors[Math.floor(Math.random() * colors.length)];
        isKorean = Math.random() < 0.5;
        isCongruent = (inkColor.id === textObj.id);
    }
    
    currentStimulus = {
        inkColor: inkColor.id,
        wordKr: textObj.kr,
        wordEn: textObj.en,
        isKorean: isKorean,
        isCongruent: isCongruent,
        correctKey: inkColor.key
    };
    
    // Update display
    stimulusWordEl.textContent = isKorean ? textObj.kr : textObj.en;
    stimulusWordEl.style.color = inkColor.hex;
    
    if (inkColor.id === 'white') {
        // Outline text so it's visible on white background
        stimulusWordEl.style.textShadow = "-1px -1px 0 #999, 1px -1px 0 #999, -1px 1px 0 #999, 1px 1px 0 #999";
    } else {
        stimulusWordEl.style.textShadow = "none";
    }
    
    acceptingInput = true;
    startTime = performance.now();
}

function updateUI() {
    const title = phase === 'practice' ? '연습' : '본 실험';
    const total = phase === 'practice' ? totalPractice : totalMain;
    phaseTitleEl.textContent = title;
    progressEl.textContent = `${title} ${currentTrial} / ${total}`;
}

function handleKey(e) {
    if (!acceptingInput || phase === 'done') return;
    const key = e.key.toLowerCase();
    const colorObj = colors.find(c => c.key === key);
    if (colorObj) {
        handleResponse(colorObj.id);
    }
}

function handleResponse(colorId) {
    if (!acceptingInput || phase === 'done' || phase === 'start') return;
    
    const rt = Math.round(performance.now() - startTime);
    acceptingInput = false; // Prevent double inputs
    
    const isCorrect = (colorId === currentStimulus.inkColor);
    
    // Record data for both practice and main
    if (phase === 'main' || phase === 'practice') {
        if (phase === 'main' && !isCorrect) totalErrors++;
        resultsData.push({ 
            participant: participantId,
            phase: phase,
            trial: currentTrial, 
            wordKr: currentStimulus.wordKr,
            wordEn: currentStimulus.wordEn,
            isKorean: currentStimulus.isKorean,
            isCongruent: currentStimulus.isCongruent,
            inkColor: currentStimulus.inkColor,
            responseColor: colorId,
            rt: rt, 
            error: !isCorrect
        });
    }
    
    if (isCorrect) {
        // Correct response
        setTimeout(nextTrial, 200);
    } else {
        // Incorrect response
        // Flash red, but proceed to next trial anyway
        stimulusCardEl.classList.add('error');
        setTimeout(() => {
            stimulusCardEl.classList.remove('error');
            setTimeout(nextTrial, 100);
        }, 300);
    }
}

function showResults() {
    stimulusWordEl.textContent = "수고하셨습니다";
    stimulusWordEl.style.color = "#333";
    stimulusWordEl.style.textShadow = "none";
    phaseTitleEl.textContent = "종료";
    progressEl.textContent = "-";
    
    // Hide UI elements
    document.querySelector('.keys-card').style.display = 'none';
    document.querySelector('.pad-card').style.display = 'none';
    document.querySelector('.instruction').style.display = 'none';
    
    // Calculate stats
    const mainTrialsOnly = resultsData.filter(d => d.phase === 'main');
    const avgRt = mainTrialsOnly.reduce((sum, data) => sum + data.rt, 0) / mainTrialsOnly.length;
    const errorRate = (totalErrors / totalMain) * 100;
    
    document.getElementById('avg-rt').textContent = Math.round(avgRt);
    document.getElementById('error-rate').textContent = errorRate.toFixed(1);
    
    // Filter data by language
    const krTrials = mainTrialsOnly.filter(d => d.isKorean);
    const enTrials = mainTrialsOnly.filter(d => !d.isKorean);
    
    const krAvgRt = krTrials.length > 0 ? krTrials.reduce((sum, d) => sum + d.rt, 0) / krTrials.length : 0;
    const enAvgRt = enTrials.length > 0 ? enTrials.reduce((sum, d) => sum + d.rt, 0) / enTrials.length : 0;
    
    const krErrorRate = krTrials.length > 0 ? (krTrials.filter(d => d.error).length / krTrials.length) * 100 : 0;
    const enErrorRate = enTrials.length > 0 ? (enTrials.filter(d => d.error).length / enTrials.length) * 100 : 0;
    
    // Congruency Accuracy Logic
    const krCongruentTrials = krTrials.filter(d => d.isCongruent);
    const enCongruentTrials = enTrials.filter(d => d.isCongruent);
    
    const krCongruentAcc = krCongruentTrials.length > 0 ? (krCongruentTrials.filter(d => !d.error).length / krCongruentTrials.length) * 100 : 0;
    const enCongruentAcc = enCongruentTrials.length > 0 ? (enCongruentTrials.filter(d => !d.error).length / enCongruentTrials.length) * 100 : 0;
    
    document.getElementById('kr-cong-acc').textContent = krCongruentAcc.toFixed(1);
    document.getElementById('en-cong-acc').textContent = enCongruentAcc.toFixed(1);
    
    // Show results section
    document.getElementById('results-container').style.display = 'block';
    
    // Chart 1: Line chart for all RTs
    const ctxRt = document.getElementById('rtChart').getContext('2d');
    new Chart(ctxRt, {
        type: 'line',
        data: {
            labels: mainTrialsOnly.map(d => d.trial),
            datasets: [{
                label: '반응시간 (ms)',
                data: mainTrialsOnly.map(d => d.rt),
                borderColor: '#1e88e5',
                backgroundColor: 'rgba(30, 136, 229, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: mainTrialsOnly.map(d => d.isKorean ? '#1e88e5' : '#43a047'), // Blue for KO, Green for EN
                pointBorderColor: mainTrialsOnly.map(d => d.error ? '#e53935' : (d.isKorean ? '#1e88e5' : '#43a047')), // Red border for errors
                pointBorderWidth: mainTrialsOnly.map(d => d.error ? 3 : 1),
                pointRadius: mainTrialsOnly.map(d => d.error ? 6 : 4),
                fill: true,
                tension: 0.2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, title: { display: true, text: '반응시간 (ms)' } },
                x: { title: { display: true, text: '시행횟수 (Trial)' } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const data = mainTrialsOnly[context.dataIndex];
                            return `RT: ${data.rt}ms [${data.isKorean ? '한글' : '영어'}] ${data.error ? '(오답)' : ''}`;
                        }
                    }
                }
            }
        }
    });

    // Chart 2: Bar chart comparing KR/EN
    const ctxCompare = document.getElementById('compareChart').getContext('2d');
    new Chart(ctxCompare, {
        type: 'bar',
        data: {
            labels: ['한글', '영어'],
            datasets: [
                {
                    label: '평균 반응시간 (ms)',
                    data: [krAvgRt, enAvgRt],
                    backgroundColor: 'rgba(30, 136, 229, 0.7)',
                    borderColor: '#1e88e5',
                    borderWidth: 1,
                    yAxisID: 'y'
                },
                {
                    label: '정확도 (%)',
                    data: [100 - krErrorRate, 100 - enErrorRate],
                    backgroundColor: 'rgba(67, 160, 71, 0.7)',
                    borderColor: '#43a047',
                    borderWidth: 1,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: { display: true, text: '시간 (ms)' },
                    beginAtZero: true
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: { display: true, text: '정확도 (%)' },
                    min: 0,
                    max: 100,
                    grid: { drawOnChartArea: false }
                }
            }
        }
    });
}

function downloadCSV() {
    if (resultsData.length === 0) {
        alert("저장할 데이터가 없습니다.");
        return;
    }
    
    // Create CSV header
    let csvContent = "\uFEFF"; // Add BOM for UTF-8 Excel compatibility
    csvContent += "Participant,Phase,Trial,Word(KR),Word(EN),Language,Congruency,Ink_Color,Response_Color,Correct,RT(ms)\n";
    
    // Add rows
    resultsData.forEach(row => {
        const lang = row.isKorean ? "Korean" : "English";
        const congStr = row.isCongruent ? "Congruent" : "Incongruent";
        const correctStr = !row.error ? "1" : "0";
        csvContent += `${row.participant},${row.phase},${row.trial},${row.wordKr},${row.wordEn},${lang},${congStr},${row.inkColor},${row.responseColor},${correctStr},${row.rt}\n`;
    });
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    
    const today = new Date();
    const dateStr = `${today.getFullYear()}${(today.getMonth()+1).toString().padStart(2,'0')}${today.getDate().toString().padStart(2,'0')}`;
    link.setAttribute("download", `Stroop_${participantId}_${dateStr}.csv`);
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Ensure the page is ready
window.onload = init;
