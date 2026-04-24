const MODES = {
    idea: {
        name: '스토리 아이디어',
        desc: '원하는 설정을 입력하면 AI가 창의적인 아이디어를 제안합니다',
        examples: [
            '회귀한 사내 직원이 전생의 기억으로 회사를 살리는 이야기',
            '마법을 못 쓰는 귀족 딸이 실은 최강 마법사라는 설정',
            '헌터 세계에서 S급 각성한 평범한 대학생',
        ]
    },
    character: {
        name: '캐릭터 설정',
        desc: '캐릭터 기본 정보를 입력하면 상세한 설정을 만들어드립니다',
        examples: [
            '냉혹한 재벌 2세, 나이 28, 로맨스 판타지 남주',
            '밝고 긍정적인 무녀 소녀, 나이 19, 판타지 여주',
            '과거에 상처받은 무림고수, 40대, 무협 남주',
        ]
    },
    plot: {
        name: '플롯 구성',
        desc: '스토리 설정을 입력하면 탄탄한 플롯을 구성해드립니다',
        examples: [
            '회귀 + 로맨스, 죽기 직전 10년 전으로 돌아간 여주가 자신을 죽인 남주와 재회',
            '이세계 + 성장물, 평범한 회사원이 게임 세계로 소환되어 최강이 되는 이야기',
            '현대 판타지 + 무협, 현대 서울에서 마교의 후계자로 각성한 고등학생',
        ]
    },
    chapter: {
        name: '챕터 집필',
        desc: '챕터 내용을 알려주시면 생동감 있는 장면을 집필해드립니다',
        examples: [
            '여주와 남주의 첫 만남, 남주는 냉담하고 여주는 실수로 남주에게 음료를 쏟는 장면',
            '주인공이 처음으로 마법에 각성하는 순간, 위기 상황에서 폭발적으로 능력이 나타나는 장면',
            '회귀한 주인공이 과거의 원수를 처음 마주치는 장면',
        ]
    },
    dialogue: {
        name: '대화문 작성',
        desc: '대화 상황을 설명하면 자연스러운 대화를 작성해드립니다',
        examples: [
            '냉정한 남주와 밝은 여주의 첫 대화, 여주가 남주에게 도움을 구하는 상황',
            '라이벌 관계인 두 주인공이 처음으로 협력하게 되는 순간',
            '비밀을 숨기고 있는 여주에게 남주가 진실을 추궁하는 장면',
        ]
    },
    edit: {
        name: '글 다듬기',
        desc: '작성한 글을 붙여넣으면 더욱 매력적으로 다듬어드립니다',
        examples: [
            '그는 그녀를 보았다. 그녀는 예뻤다. 그는 심장이 두근거렸다.',
            '검을 뽑았다. 빠르게 공격했다. 적이 쓰러졌다.',
        ]
    },
    worldbuilding: {
        name: '세계관 설정',
        desc: '키워드를 입력하면 독창적인 세계관을 구축해드립니다',
        examples: [
            '현대 + 마법 + 헌터 + 게이트 + 던전',
            '중세 유럽풍 + 마법 아카데미 + 귀족 사회',
            '동양 무협 + 문파 + 무공 + 정파와 사파',
        ]
    },
    synopsis: {
        name: '시놉시스 작성',
        desc: '스토리 정보를 입력하면 독자를 끌어당기는 시놉시스를 작성해드립니다',
        examples: [
            '회귀물 로맨스, 자신을 배신한 남자와 재혼하게 된 여주, 이번엔 그를 먼저 버리려 한다',
            '판타지 성장물, 재능 없음 판정받은 마법사 지망생이 숨겨진 최강 마법으로 세계를 구하는 이야기',
        ]
    }
};

let currentMode = 'idea';
let isGenerating = false;
let currentEventSource = null;

function init() {
    setupModeBtns();
    setupGenerateBtn();
    setupActionBtns();
    setupInputCounter();
    updateExamples();
}

function setupModeBtns() {
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.dataset.mode;
            if (mode === currentMode) return;

            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            currentMode = mode;
            const modeData = MODES[mode];
            document.getElementById('mode-title').textContent = modeData.name;
            document.getElementById('mode-desc').textContent = modeData.desc;

            document.getElementById('user-input').placeholder =
                mode === 'edit' ? '다듬을 텍스트를 붙여넣으세요...' : '여기에 내용을 입력하세요...';

            updateExamples();
            clearOutput();
        });
    });
}

function updateExamples() {
    const examples = MODES[currentMode]?.examples || [];
    const tagsEl = document.getElementById('example-tags');
    tagsEl.innerHTML = '';

    examples.forEach(ex => {
        const tag = document.createElement('button');
        tag.className = 'example-tag';
        tag.textContent = ex;
        tag.addEventListener('click', () => {
            document.getElementById('user-input').value = ex;
            updateCharCount();
        });
        tagsEl.appendChild(tag);
    });
}

function setupGenerateBtn() {
    document.getElementById('generate-btn').addEventListener('click', generate);
    document.getElementById('user-input').addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.ctrlKey) generate();
    });
}

function setupActionBtns() {
    document.getElementById('copy-btn').addEventListener('click', () => {
        const content = document.getElementById('output-content').innerText;
        const emptyEl = document.querySelector('.empty-state');
        if (emptyEl || !content.trim()) {
            showToast('복사할 내용이 없습니다');
            return;
        }
        navigator.clipboard.writeText(content).then(() => showToast('복사되었습니다!'));
    });

    document.getElementById('clear-btn').addEventListener('click', clearOutput);
}

function setupInputCounter() {
    const input = document.getElementById('user-input');
    input.addEventListener('input', updateCharCount);
}

function updateCharCount() {
    const len = document.getElementById('user-input').value.length;
    document.getElementById('char-count').textContent = `${len}자`;
}

function clearOutput() {
    document.getElementById('output-content').innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">✦</div>
            <p>AI가 생성한 내용이 여기에 표시됩니다</p>
        </div>
    `;
}

async function generate() {
    if (isGenerating) return;

    const input = document.getElementById('user-input').value.trim();
    if (!input) {
        showToast('내용을 입력해주세요');
        return;
    }

    const genre = document.getElementById('genre-select').value;
    const btn = document.getElementById('generate-btn');

    isGenerating = true;
    btn.disabled = true;
    btn.classList.add('loading');

    const outputEl = document.getElementById('output-content');
    outputEl.textContent = '';

    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    outputEl.appendChild(cursor);

    if (currentEventSource) {
        currentEventSource.abort();
    }

    try {
        const response = await fetch('/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: currentMode, input, genre }),
        });

        if (!response.ok) {
            throw new Error(`서버 오류: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();

            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                const data = line.slice(6);
                if (data === '[DONE]') break;

                try {
                    const parsed = JSON.parse(data);
                    if (parsed.text) {
                        cursor.remove();
                        outputEl.appendChild(document.createTextNode(parsed.text));
                        outputEl.appendChild(cursor);
                        outputEl.scrollTop = outputEl.scrollHeight;
                    }
                } catch {}
            }
        }
    } catch (err) {
        outputEl.textContent = `오류가 발생했습니다: ${err.message}`;
        console.error(err);
    } finally {
        cursor.remove();
        isGenerating = false;
        btn.disabled = false;
        btn.classList.remove('loading');
    }
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
}

document.addEventListener('DOMContentLoaded', init);
