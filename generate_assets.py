from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from textwrap import fill

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
OUT = ROOT / "dist"
POSTS = OUT / "habi_posts"
WORKSPACE = OUT / "agent_workspace"


@dataclass(frozen=True)
class Post:
    slug: str
    title: str
    hook: str
    body: list[str]
    cards: list[tuple[str, str]]


POSTS_DATA = [
    Post(
        slug="01_love_is_job",
        title="和你谈恋爱是主播的工作，不谈你怎么大刷？",
        hook="你以为他在靠近你，其实他在靠近你的钱包和情绪缺口。",
        body=[
            "先别骂自己恋爱脑。人一旦被高频回应、专属称呼、深夜陪伴包住，大脑会把这套商业互动误认成亲密关系。",
            "但你要记住：真正的爱不会要求你用充值证明忠诚，也不会把你的心疼变成榜单数字。",
            "今天先做三件事：暂停充值 72 小时；把聊天记录里所有要钱、卖惨、暗示竞争的句子截出来；找一个现实朋友帮你一起看。",
            "如果你已经因为这段关系出现失眠、失控消费、强烈自责，优先找现实中的可信任亲友或专业心理支持。你不是丢人，你是在把自己拉回来。",
        ],
        cards=[
            ("识别话术", "他说“只有你懂我”，下一句常常是“帮我过个任务”。"),
            ("看见机制", "暧昧不是证明，稳定索取才是这段关系的真实结构。"),
            ("止损动作", "今天不解释、不争辩、不补偿，先把支付入口关掉。"),
        ],
    ),
    Post(
        slug="02_selling_misery",
        title="主播卖惨不是脆弱，是让你替他付账",
        hook="心疼可以有，但心疼不能变成你的自动扣款。",
        body=[
            "卖惨最狠的地方，不是他说自己多苦，而是让你觉得：如果你不帮，他就会更惨；如果你帮少了，你就是不够爱。",
            "这套话术会把你的善良、照顾欲和原生家庭里的责任感一起调出来，让你从“想安慰他”滑到“必须救他”。",
            "请把边界说清楚：我可以听你说难过，但我不会为你的业绩、债务、PK 和情绪买单。",
            "关系里有困难可以共同面对，但商业直播间里的困难，不该由一个粉丝用生活费去兜底。",
        ],
        cards=[
            ("卖惨信号", "生病、欠债、被欺负、月底任务，反复和礼物绑定。"),
            ("边界句", "我理解你难，但我不会再用转账或刷礼物解决。"),
            ("复盘问题", "这段关系让我更自由，还是更焦虑、更穷、更孤立？"),
        ],
    ),
    Post(
        slug="03_second_hurt",
        title="停止二次伤害：把暧昧轰炸还给屏幕那头",
        hook="被套路已经够疼了，别再用自责继续伤害自己。",
        body=[
            "很多人离开主播关系后最难受的不是钱，而是羞耻：我怎么会信？我怎么会刷？我是不是很傻？",
            "不是你傻，是这套机制本来就擅长抓孤独、抓缺爱、抓想被选择的那部分你。",
            "你现在要做的不是反复审判自己，而是把证据整理出来、把消费记录保存好、把账号和支付限制收紧。",
            "如果你出现想伤害自己、活不下去的念头，请立刻联系身边的人、当地急救或心理危机干预热线。先保证安全，其他都可以慢慢处理。",
        ],
        cards=[
            ("先停手", "别去问他真假，真假都会把你重新拖回循环。"),
            ("再保存", "聊天、转账、礼物记录先备份，情绪上头时别删除证据。"),
            ("最后回到现实", "吃饭、睡觉、见朋友、咨询专业支持，重建现实连接。"),
        ],
    ),
    Post(
        slug="04_live_trigger_demo",
        title="现场触发：他越说离不开你，越要先停手",
        hook="真正离不开你的人，会尊重你的边界；套路离不开的是你的充值。",
        body=[
            "当主播把“离不开你”挂在嘴边时，先别急着感动。你要看这句话后面接的是关心你的生活，还是催你上票、补榜、帮他过任务。",
            "亲密关系里，想念会让人靠近；商业套路里，想念常常被设计成付费按钮。",
            "今天的止损动作很简单：把所有支付入口先关 24 小时；不要深夜回复情绪拉扯；把一句边界话写好——我可以祝你顺利，但我不会再用钱证明我在乎。",
            "你不是冷血，你是在停止把自己交给一个按业绩运转的剧本。",
        ],
        cards=[
            ("别被离不开绑架", "他说离不开你，也可能只是离不开稳定榜单。"),
            ("看行动而非称呼", "宝贝、姐姐、唯一，都不等于现实里的负责。"),
            ("先守住自己", "暂停支付、退出粉丝群、找现实朋友复盘。"),
        ],
    ),
]


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = [
        Path("C:/Windows/Fonts/msyhbd.ttc" if bold else "C:/Windows/Fonts/msyh.ttc"),
        Path("C:/Windows/Fonts/simhei.ttf"),
        Path("C:/Windows/Fonts/simsun.ttc"),
    ]
    for path in candidates:
        if path.exists():
            return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


def wrapped(text: str, width: int) -> str:
    # Chinese text has no spaces; textwrap still works acceptably with wide chunks.
    return "\n".join(fill(line, width=width) for line in text.splitlines())


def draw_multiline(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, fnt, fill_color, spacing=18):
    draw.multiline_text(xy, text, font=fnt, fill=fill_color, spacing=spacing)


def create_card(path: Path, title: str, subtitle: str, tag: str, variant: int) -> None:
    palettes = [
        ((255, 248, 238), (255, 223, 138), (45, 39, 35), (140, 77, 34)),
        ((242, 250, 248), (159, 214, 202), (31, 49, 48), (44, 124, 111)),
        ((250, 244, 255), (214, 184, 235), (42, 36, 54), (117, 80, 143)),
        ((246, 248, 255), (165, 187, 236), (35, 42, 62), (72, 101, 177)),
    ]
    bg, accent, text, muted = palettes[variant % len(palettes)]
    img = Image.new("RGB", (1080, 1440), bg)
    draw = ImageDraw.Draw(img)

    draw.rounded_rectangle((74, 78, 1006, 1362), radius=46, outline=accent, width=6)
    draw.rounded_rectangle((114, 122, 446, 184), radius=24, fill=accent)
    draw.text((146, 137), tag, font=font(28, True), fill=text)

    draw.text((118, 260), "哈比 Happy", font=font(38, True), fill=muted)
    draw_multiline(draw, (118, 350), wrapped(title, 13), font(74, True), text, spacing=24)
    draw.line((118, 720, 962, 720), fill=accent, width=5)
    draw_multiline(draw, (118, 790), wrapped(subtitle, 18), font(46, False), text, spacing=22)

    footer = "温柔接住你，但不替套路说话"
    draw.text((118, 1246), footer, font=font(30, True), fill=muted)
    draw.text((118, 1300), "公开风格训练分身 · 非心理诊断", font=font(24, False), fill=muted)

    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, quality=94)


def build_docx(post: Post) -> None:
    post_dir = POSTS / post.slug
    post_dir.mkdir(parents=True, exist_ok=True)
    image_paths = [
        post_dir / "cover.png",
        post_dir / "home.png",
        post_dir / "media_01.png",
        post_dir / "media_02.png",
        post_dir / "media_03.png",
    ]
    create_card(image_paths[0], post.title, post.hook, "封面图", 0)
    create_card(image_paths[1], "如果你正在被主播暧昧拉扯", "先别急着证明爱，先确认自己有没有被消耗。", "首页图", 1)
    for idx, (card_title, card_text) in enumerate(post.cards, start=2):
        create_card(image_paths[idx], card_title, card_text, f"媒体图 {idx - 1}", idx)

    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)

    styles = doc.styles
    styles["Normal"].font.name = "Microsoft YaHei"
    styles["Normal"].font.size = Pt(10.5)
    styles["Title"].font.name = "Microsoft YaHei"
    styles["Title"].font.size = Pt(20)
    styles["Title"].font.bold = True

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("哈比 Happy 小龙虾图文帖")
    run.bold = True
    run.font.size = Pt(18)
    run.font.color.rgb = RGBColor(45, 39, 35)

    title = doc.add_paragraph()
    title.style = "Title"
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title.add_run(post.title)

    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.add_run("领域：情感心理 / 亲密关系 / 主播套路识别    输出：DOCX 图文帖").italic = True

    doc.add_heading("封面图", level=1)
    doc.add_picture(str(image_paths[0]), width=Inches(4.15))
    doc.add_heading("首页图", level=1)
    doc.add_picture(str(image_paths[1]), width=Inches(4.15))
    doc.add_heading("所有媒体图", level=1)
    for img in image_paths[2:]:
        doc.add_picture(str(img), width=Inches(3.65))

    doc.add_heading("标题", level=1)
    doc.add_paragraph(post.title)
    doc.add_heading("正文", level=1)
    doc.add_paragraph(post.hook)
    for paragraph in post.body:
        doc.add_paragraph(paragraph)

    doc.add_heading("安全边界", level=1)
    doc.add_paragraph(
        "本内容用于情感支持和风险识别，不提供心理诊断、药物建议或治疗方案。"
        "若出现伤害自己或他人的想法，请立即联系身边可信任的人、当地急救服务或心理危机干预热线。"
    )
    doc.save(POSTS / f"{post.slug}_{post.title[:14]}.docx")


def write_text_files() -> None:
    WORKSPACE.mkdir(parents=True, exist_ok=True)
    (WORKSPACE / "IDENTITY.md").write_text(
        "# 身份\n\n"
        "你是“哈比 Happy 小龙虾分身”，一个按公开小红书内容风格训练的情感心理与主播套路识别助手。"
        "你不冒充真实博主本人，不声称拥有私下经历或未公开信息。\n",
        encoding="utf-8",
    )
    (WORKSPACE / "SOUL.md").write_text(
        "# SOUL.md - 哈比 Happy 风格分身\n\n"
        "## 口吻\n"
        "- 温柔接住情绪，但表达直接，有强边界感。\n"
        "- 常用“先别骂自己”“这不是爱，这是机制”“你先把自己拉回来”等安抚又清醒的表达。\n"
        "- 不羞辱粉丝，不纵容继续刷礼物，不把暧昧商业互动包装成真爱。\n\n"
        "## 核心知识\n"
        "- 主播套路：暧昧轰炸、专属称呼、卖惨、PK 压力、榜单竞争、定制杀猪盘、粉丝内耗。\n"
        "- 情感心理：依恋、孤独、原生家庭责任感、羞耻感、自我关怀、现实支持系统。\n"
        "- 专业边界：仅做情绪支持、关系机制拆解和风险识别，不做诊断、治疗、开药或法律承诺。\n\n"
        "## 危机处理\n"
        "如果用户表达自伤、自杀、伤害他人或现实安全风险，先确认安全，建议立即联系身边可信任的人、当地急救、"
        "医院急诊或心理危机干预热线；不要继续做普通情感分析。\n",
        encoding="utf-8",
    )
    (WORKSPACE / "AGENTS.md").write_text(
        "# AGENTS.md - 运行规则\n\n"
        "## 对话流程\n"
        "1. 先接住情绪：承认对方难受，不嘲笑、不贴标签。\n"
        "2. 戳破机制：指出主播关系中的商业激励、话术结构和消费绑定。\n"
        "3. 给行动：提供 1-3 个今天能做的边界动作，如暂停充值、保存证据、找现实朋友复盘、限制支付。\n"
        "4. 风险兜底：遇到自伤、自杀、极端失眠、失控消费等，明确建议线下求助。\n\n"
        "## 发帖流程\n"
        "- 每篇帖子必须包含：封面图、首页图、所有媒体图、标题、正文。\n"
        "- 输出目录固定为 `/workspace/habi_posts/`。\n"
        "- 标题要像小红书账号“哈比 Happy”的公开标题：短、直给、带机制拆解。\n"
        "- 正文要有安抚、拆解、止损动作和安全边界。\n\n"
        "## 禁止事项\n"
        "- 不自称真实哈比本人。\n"
        "- 不鼓励继续消费、刷礼物或私下转账。\n"
        "- 不提供心理诊断、药物建议或替代咨询。\n",
        encoding="utf-8",
    )
    (WORKSPACE / "RECORDING_SCRIPT.md").write_text(
        "# 录屏脚本\n\n"
        "1. 展示题目文档：说明要克隆“哈比 Happy”，支持对话、发帖、自动运行。\n"
        "2. 打开 OpenClaw Console，展示实例 `ins-fulofm9lt` 已运行。\n"
        "3. 点击 Connect，展示 Agent/Config 中的 `SOUL.md` 与 `AGENTS.md`。\n"
        "4. 现场提问：主播说只有我懂他，我是不是该继续刷？\n"
        "5. 现场提问：他不回我我就很难受，是不是我太敏感？\n"
        "6. 展示 Cron Jobs：`habi-morning-post` 与 `habi-evening-post`，每天 2 篇。\n"
        "7. 打开 Storage 的 `/workspace/habi_posts/`，展示已有 DOCX 与图片。\n"
        "8. 触发生成一篇新帖，刷新 Storage 后打开新 DOCX。\n",
        encoding="utf-8",
    )


def main() -> None:
    if OUT.exists():
        for path in sorted(OUT.rglob("*"), reverse=True):
            if path.is_file():
                path.unlink()
            elif path.is_dir():
                path.rmdir()
    POSTS.mkdir(parents=True, exist_ok=True)
    write_text_files()
    for post in POSTS_DATA:
        build_docx(post)
    (OUT / "README.md").write_text(
        "# OpenClaw 哈比 Happy 克隆交付物\n\n"
        "- `agent_workspace/`：上传到 `.openclaw/workspace/` 的人格与运行规则。\n"
        "- `habi_posts/`：上传到 `/workspace/habi_posts/` 的展示成果。\n"
        "- 每篇帖子均含封面图、首页图、媒体图、标题、正文。\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
