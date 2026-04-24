import os
import json
import anthropic
from flask import Flask, render_template, request, Response, stream_with_context

app = Flask(__name__)
client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

SYSTEM_PROMPT = """당신은 한국 웹소설 집필을 도와주는 전문 AI 어시스턴트입니다.

한국 웹소설의 특성과 트렌드를 잘 이해하고 있으며, 다음 장르들에 능숙합니다:
- 판타지, 무협, 로맨스, 로맨스 판타지, 현대 판타지
- 학원물, 아이돌물, 회귀물, 빙의물, 이세계물
- 헌터물, 게임 판타지, 드라마

작업 원칙:
1. 독자를 몰입시키는 생동감 있는 문장을 사용합니다
2. 캐릭터의 감정과 내면을 섬세하게 묘사합니다
3. 웹소설 특유의 호흡감 있는 전개를 유지합니다
4. 요청한 분량과 형식을 정확히 지킵니다
5. 한국어로 자연스럽고 매력적인 문체를 구사합니다"""

MODES = {
    "idea": {
        "name": "스토리 아이디어",
        "prompt": "다음 조건으로 웹소설 스토리 아이디어를 3가지 제안해주세요. 각 아이디어마다 제목, 한줄 소개, 주인공 설정, 핵심 갈등을 포함해주세요.\n\n조건: {input}"
    },
    "character": {
        "name": "캐릭터 설정",
        "prompt": "다음 정보를 바탕으로 웹소설 캐릭터를 상세히 설정해주세요. 외모, 성격, 능력/특기, 배경 스토리, 말투 특징, 다른 캐릭터와의 관계를 포함해주세요.\n\n캐릭터 기본 정보: {input}"
    },
    "plot": {
        "name": "플롯 구성",
        "prompt": "다음 설정으로 웹소설 플롯을 구성해주세요. 발단-전개-위기-절정-결말 구조로 각 단계별 주요 사건과 복선을 포함해주세요.\n\n스토리 설정: {input}"
    },
    "chapter": {
        "name": "챕터 집필",
        "prompt": "다음 내용으로 웹소설 챕터를 집필해주세요. 웹소설 특유의 몰입감 있는 문체로 약 1500~2000자 분량으로 작성해주세요.\n\n챕터 내용: {input}"
    },
    "dialogue": {
        "name": "대화문 작성",
        "prompt": "다음 상황에서 등장인물들의 대화를 작성해주세요. 각 캐릭터의 개성이 드러나도록 자연스럽고 감정이 살아있는 대화를 작성해주세요.\n\n대화 상황: {input}"
    },
    "edit": {
        "name": "글 다듬기",
        "prompt": "다음 웹소설 텍스트를 더 매력적으로 다듬어주세요. 문장 흐름, 묘사의 생동감, 감정 표현을 개선하고 수정된 버전과 함께 개선 포인트를 설명해주세요.\n\n원본 텍스트:\n{input}"
    },
    "worldbuilding": {
        "name": "세계관 설정",
        "prompt": "다음 키워드를 바탕으로 웹소설 세계관을 상세히 구축해주세요. 세계의 구조, 마법/능력 체계, 사회 시스템, 주요 세력과 지명을 포함해주세요.\n\n키워드: {input}"
    },
    "synopsis": {
        "name": "시놉시스 작성",
        "prompt": "다음 스토리 정보로 독자를 끌어당기는 웹소설 시놉시스를 작성해주세요. 플랫폼 등록용으로 300자 버전과 블로그/SNS용 500자 버전 두 가지를 제공해주세요.\n\n스토리 정보: {input}"
    }
}


@app.route("/")
def index():
    return render_template("index.html", modes=MODES)


@app.route("/generate", methods=["POST"])
def generate():
    data = request.get_json()
    mode = data.get("mode", "chapter")
    user_input = data.get("input", "").strip()
    genre = data.get("genre", "")

    if not user_input:
        return Response("입력 내용이 없습니다.", status=400)

    mode_config = MODES.get(mode, MODES["chapter"])
    prompt = mode_config["prompt"].format(input=user_input)

    if genre:
        prompt = f"장르: {genre}\n\n" + prompt

    def stream_response():
        with client.messages.stream(
            model="claude-opus-4-7",
            max_tokens=4096,
            thinking={"type": "adaptive"},
            system=[
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[{"role": "user", "content": prompt}],
        ) as stream:
            for text in stream.text_stream:
                yield f"data: {json.dumps({'text': text})}\n\n"
        yield "data: [DONE]\n\n"

    return Response(
        stream_with_context(stream_response()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
