/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface MusoJianpuTemplate {
  id: string;
  title: string;
  subtitle: string;
  key: string;
  content: string;
}

export const MUSOJIANPU_JASMINE_SAMPLE = `T:茉莉花
T:Jasmine Flower (江苏民歌 · 二胡独奏)
C:江苏民歌
Z:MusoJianpu 简谱编配
I:instrument erhu
I:strings 5-2
K:G
M:4/4
Q:"柔美抒情地 Moderato" 84

P:第一段 (Theme)
| !mp,out,1!v3 3/5/ (6/1'/) 1'/6/ | !out,3!v5 (5/6/) !3,vib!u5 - |
w: 好 一 朵 美 _ 丽 的 茉 莉 _ 花，
| !out,1!v3 3/5/ (6/1'/) 1'/6/ | !out,3!v5 (5/6/) !3,vib!u5 - |
w: 好 一 朵 美 _ 丽 的 茉 莉 _ 花，
| !mf,out,3!v5 !3!u5 !3!v5 (3/5/) | !4,vib!u6 !4!v6 !dim,3!u5 - |
w: 芬 芳 美 丽 _ 满 枝 桠，
| !out,1!v3 (2/3/) !3!u5 (3/2/) | !in,3,vib!v1 (1/2/) !3!u1 - |
w: 又 香 _ 又 白 _ 人 人 _ 夸。

P:第二段 (Refrain)
| (!mp,out,1!v3/!0!2/) (!in,3!u1/!out,1!3/) !0!v2. !1!u3/ | !3!v5 (u6/1'/) !3,vib!v5 - |
w: 让 _ 我 _ 来 将 你 摘 _ 下，
| !out,0!u2 (!1!v3/!3!5/) (!0!u2/!1!3/) (!in,3!v1/!1!6,/) | !0!u5, - !mp,1!v6, !3!u1 |
w: 送 给 _ 别 _ 人 _ 家， 茉 莉
| !out,0!v2. !1!u3/ (!in,3!v1/!out,0!2/) (!in,3!u1/!1!6,/) | !0,fermata!v5, - - - |]
w: 花 呀 茉 _ 莉 _ 花。

N:演奏提示：采用G调（5-2弦）定弦，音域从内空弦低音5到外弦高音1，运弓柔和连贯，展现江南民歌清丽婉转的韵味。`;

export const MUSOJIANPU_SONGBIE_SAMPLE = `T:送别
T:Farewell (长亭外，古道边)
C:John P. Ordway · 词：李叔同
Z:MusoJianpu 简谱编配
I:instrument erhu
I:strings 5-2
K:G
M:4/4
Q:"深情如歌地 Andante" 76

P:第一乐段 (Verse 1)
| !mp,out,3!v5 (3/5/) !3,vib!u1' - | !1!v6 !3!u1' !3,vib!v5 - | !3!u5 (!in!1/!out!2/) !1!v3 (2/!in!1/) | !out,0!u2 - - - |
w: 长 亭 _ 外， 古 道 边， 芳 草 _ 碧 连 _ 天。
| !out,3!v5 (3/5/) !3,vib!u1'. !2!7/ | !1!v6 !3!u1' !3,vib!v5 - | !3!u5 (2/3/) !out,2!v4. !in,2!7,/ | !3,vib!u1 - - - |
w: 晚 风 _ 拂 柳 笛 声 残， 夕 阳 _ 山 外 山。

P:第二乐段 (Verse 2)
| !mf,out,1!v6 !3!u1' !3,vib!v1' - | !2!u7 (6/7/) !3,vib!v1' - | (!1!u6/!2!7/) (!3!v1'/!1!6/) (u6/!3!5/) (!1!v3/!in,3!1/) | !out,0!u2 - - - |
w: 天 之 涯， 地 之 _ 角， 知 _ 交 _ 半 _ 零 _ 落。
| !mp,out,3!v5 (3/5/) !3,vib!u1'. !2!7/ | !1!v6 !3!u1' !3,vib!v5 - | !dim,3!u5 (2/3/) !rit,2!v4. !in,2!7,/ | !3,vib,fermata!u1 - - - |]
w: 一 壶 _ 浊 酒 尽 余 欢， 今 宵 _ 别 梦 寒。

N:演奏提示：G调（5-2弦）经典二胡抒情曲；注意附点节奏平稳，长音结合滚揉展现绵长深情。`;

export const MUSOJIANPU_AULD_LANG_SYNE_SAMPLE = `T:友谊地久天长
T:Auld Lang Syne (二胡独奏)
C:苏格兰民歌
Z:MusoJianpu 简谱编配
I:instrument erhu
I:strings 5-2
K:G
M:4/4
Q:"温暖深情地 Moderato" 80

P:主歌 (Verse)
| 0 0 0 !mp,in,0!v5, | !3,vib!u1. !3!1/ !3!v1 !out,1!u3 | !0!v2. !in,3!1/ !out,0!u2 !1!v3 | !in,3!u1. !3!1/ !out,1!v3 !3!u5 | !4,vib!v6 - - !4!u6 |
| !3!v5. !1!3/ !1!u3 !in,3!v1 | !out,0!u2. !in,3!1/ !out,0!v2 !1!u3 | !in,3!v1. !1!6,/ !1!u6, !0!v5, | !3,vib!u1 - - !mf,out,4!v6 |

P:副歌 (Chorus)
| !3!u5. !1!3/ !1!v3 !in,3!u1 | !out,0!v2. !in,3!1/ !out,0!u2 !4!v6 | !3!u5. !1!3/ !1!v3 !3!u5 | !4,vib!v6 - - !4!u6 |
| !3!v5. !1!3/ !1!u3 !in,3!v1 | !out,0!u2. !in,3!1/ !out,0!v2 !1!u3 | !in,3!v1. !1!6,/ !1!u6, !0!v5, | !3,vib,fermata!u1 - - 0 |]

N:演奏提示：弱起小节由内空弦轻柔入弓，附点四分音符与八分音符交替自然流畅。`;

export const MUSOJIANPU_ODE_TO_JOY_SAMPLE = `T:欢乐颂
T:Ode to Joy (二胡G调练习曲)
C:L. van Beethoven
Z:MusoJianpu 简谱编配
I:instrument erhu
I:strings 5-2
K:G
M:4/4
Q:"庄严明朗地 Allegro moderato" 104

P:主旋律 (Main Theme)
| !mf,out,1!v3 !1!u3 !2!v4 !3!u5 | !3!v5 !2!u4 !1!v3 !0!u2 | !in,3!v1 !3!u1 !out,0!v2 !1!u3 | !1,vib!v3. !0!2/ !0!u2 - |
| !out,1!v3 !1!u3 !2!v4 !3!u5 | !3!v5 !2!u4 !1!v3 !0!u2 | !in,3!v1 !3!u1 !out,0!v2 !1!u3 | !0!v2. !in,3!1/ !3!u1 - |
| !mp,out,0!v2 !0!u2 !1!v3 !in,3!u1 | !out,0!v2 (3/4/) !1!u3 !in,3!v1 | !out,0!u2 (3/4/) !1!v3 !0!u2 | (!in,3!v1 !out,0!2) !in,0!u5, !f,out,1!v3~ |
| 3 !1!u3 !2!v4 !3!u5 | !3!v5 !2!u4 !1!v3 !0!u2 | !in,3!v1 !3!u1 !out,0!v2 !1!u3 | !0!v2. !in,3!1/ !3,fermata!u1 - |]

N:演奏提示：G调（5-2弦）换弦与分弓练习；注意3与4（半音）的指距紧密靠拢。`;

export const MUSOJIANPU_PIPA_SAMPLE = `T:琵琶技巧练习曲 (示例)
T:Pipa Technique Etude · 弹挑、扫拂、轮指与和弦
C:MusoJianpu 示范谱
I:instrument pipa
I:strings A-d-e-a
K:D
M:2/4
Q:"清新明快地 Allegretto" 100

P:示范段落 (弹挑、扫拂和弦、轮指与嵌套连线)
|: !f,sao![151'] (!s1,tan!5/ !tiao!6/) | ((!tan!1'/ !tiao!2'/) (!tan!1'/ !tiao!6/)) | !mf,fen![5,5] (!s2,tan!3/ !tiao!5/) | !vib,lun!6 - |
| !sao![135] !fu![256] | (!tan!5/ !tiao!3/ !tan!2/ !tiao!1/) | [1. !banlun!2 (!tan!3/ !tiao!5/) :| [2. !fermata,sao![1,5,1] - |]

N:示范说明：本曲为原创琵琶记谱示例（非古曲原谱），采用标准定弦 A-d-e-a，演示和弦扫拂、弹挑、半轮/轮指与嵌套连音线。`;

export const MUSOJIANPU_GUZHENG_SAMPLE = `T:古筝技巧练习曲 (示例)
T:Guzheng Technique Etude · 大撮、琶音、刮奏与摇指
C:MusoJianpu 示范谱
I:instrument guzheng
K:D
M:4/4
Q:"悠然恬静地 Andante espressivo" 68

P:示范段落 (撮弦、琶音、刮奏与摇指)
| !mp,cuo![5,5] (!mo!6/ !tuo!5/) !arp![33'] !mo,an!2 | ((!gou!1/ !mo!2/) (!tuo!3/ !tuo!5/)) !mf,yao!6 - |
| !arp,gua![1351'] !vib,mo!6 !cuo![55'] (!mo!3/ !tuo!2/) | !dim,arp,guadown![1,5,1] !fermata,tuo!1 - - |]

N:示范说明：本曲为原创古筝记谱示例（非古曲原谱），采用 D 调五声音阶定弦，演示大撮、托抹勾、琶音、上下刮奏与摇指。`;

export const MUSOJIANPU_DIZI_SAMPLE = `T:笛子技巧练习曲 (示例)
T:Dizi Technique Etude · 叠音、打音、历音与花舌
C:MusoJianpu 示范谱
I:instrument dizi
I:flute 曲笛 C调
I:fingering 筒音作5
K:C
M:4/4
Q:"宁静优美地 Andante cantabile" 72

P:示范段落 (曲笛叠音、打音、历音、吐音与花舌)
| (!mp,die!5/6//5//) (!da!3/2/) !vib,zeng!1 !breath!2 | ((!li!3/ 5/) (6/ 1'/)) !mf,qizhen!6 - |
| (!tu!5//!dtu!6//!tu!5//!da!3//) (!die!2/3/) !f,huashe!5 - | (!lidown!6//5//!bo!3//2//) !fermata,qizhen!1 - - |]

N:示范说明：本曲为原创笛子记谱示例（非古曲原谱）；C 调曲笛筒音作 5 即为 1=C，演示叠音（又）、打音（丁）、历音、单双吐、波音与花舌（※）。`;

export const MUSOJIANPU_XIAO_SAMPLE = `T:洞箫技巧练习曲 (示例)
T:Xiao Technique Etude · 气震音、叠音、赠音与气口
C:MusoJianpu 示范谱
I:instrument xiao
I:flute G调洞箫
I:fingering 筒音作5
K:G
M:4/4
Q:"婉转深沉地 Lento espressivo" 60

P:示范段落 (洞箫气震音、叠音、打音、赠音与滑音)
| !p,qizhen!5, - (!die!1 !da!2/ 3/) | (!mp,su!5 3/ 2/) !qizhen,zeng,breath!1 - |
| ((!die!6,/1/) (2/3/)) (!sd!2/1/) !mp,qizhen!6, | (5,/!da!6,/ !bo!1/2/) !dim,fermata,qizhen!5, - |]

N:示范说明：本曲为原创洞箫记谱示例（非古曲原谱）；G 调洞箫筒音作 5 即为 1=G，演示气震音、叠音（又）、打音（丁）、赠音、波音与气口（V）。`;

export const MUSOJIANPU_GUQIN_SAMPLE = `T:古琴减字谱示例 · 散按泛合
T:Guqin Jianzipu Etude · 正调 (双行简谱+减字谱 / 支持纯减字竖排切换)
C:MusoJianpu 示范谱
I:instrument guqin
I:strings 正调 5-6-1-2-3-5-6
K:F
M:4/4
Q:"静谧清远地 Lento tranquillo" 56

P:一、散音起调与撮弦 (Open Strings & Cuo Pinch)
| !mp!5, 6, 1 2 | 3 5 [5,5] - |
q: 散勾一 散挑二 散勾三 散挑四 | 散抹五 散挑六 散撮一六

P:二、按音绰注与吟猱 (Stopped Strings, Slides & Vibrato)
| 6 1' 2' 3' | 2' 5 !mp![6,6] - |
q: 名十勾五,绰,吟 名十挑六,注 名九挑六,吟 大九挑七,上七六 | 大十抹七,猱 名九勾三,吟 散撮二七

P:三、泛音清响 (Harmonic Bell Tones)
| !p!5 1' 2' 5' | 6' 2' !fermata!5 - |]
q: 泛七挑一,泛起 泛七抹三 泛七挑四 泛七挑六 | 泛七挑七 泛九抹一 泛七勾一,泛止

N:示范说明：本曲为原创古琴正调（1=F，七弦定音 5-6-1-2-3-5-6）减字谱示例，所有徽位与简谱音高均严格对应真实十三徽声学位置；点击工具栏可在「双行对照 / 纯减字横排 / 纯减字竖排」间切换。`;

export const MUSOJIANPU_GUQIN_PURE_SAMPLE = `T:纯减字谱示例 · 清微淡远
T:Pure Guqin Jianzipu Scroll · 无需简谱数字，按徽位自动计算音高
C:MusoJianpu 示范谱
I:instrument guqin
I:strings 正调 5-6-1-2-3-5-6
K:F
M:4/4
Q:"散板从容 Freely" 52

P:散按泛纯减字谱 (可直接播放并切换竖排乌丝栏)
| x x x x | x x x - |
q: 散勾一 散挑三 名九勾三,绰,吟 名十挑六,注 | 大九挑七,吟 散撮一六 散撮二七
| x x x x | x x !fermata!x - |]
q: 泛七挑一,泛起 泛七抹三 泛七挑六 泛七挑七 | 泛九抹一 泛七勾一,泛止 散勾三

N:纯减字谱语法：音符写作 x，再在下一行 q: 里写 散勾一、名九勾六,绰,吟、泛七挑五 等减字，音高会自动算出，无需填写简谱数字。`;

export const MUSOJIANPU_SHAKUHACHI_HONKYOKU_SAMPLE = `T:空谷吹禅 · 本曲習作
T:Shakuhachi Honkyoku Etude · 散拍自由律 · 神如道風傍注 (Kinko / Tozan / Dual)
C:MusoJianpu 示范谱 (神如道風記譜)
I:instrument shakuhachi
I:flute 1.8尺 (D)
I:school kinko
K:F
M:none
Q:"散拍・静寂に Freely, contemplative" 46

P:一、一音成仏 (Opening Breath · Ro & Meri Bloom)
| "^静かに息を澄ませて"!p!x- - "^ムラ息から次第に澄む"x x !mp!x- x !breath!x |
q: ロ,萎し ロ,ムラ息,コミ ツ中メ,スリ上 ツ,ユリ レ,当り ツ,メリ込み
| "^風のように"x- "^深くメリ込む"x "^次第に弱く消えるように"x- 0 |
q: レ,萎し ウ,ユリ ツ,落とし

P:二、甲音遠響 (Upper Kan Resonance & Korokoro)
| "^澄んだ響きで"!mf!x x- x "^遠く響かせる"x- x !breath!x |
q: 甲ロ,当り ツ,ユリ レ,反り チ レ,擦り下げ ツ,メリ込み
| !mp!x x- "^柔らかく転がす"x x !dim!x "^余韻を聴く"!p!x-- |]
q: 乙チ,当り リ,ユリ チ,コロコロ レ,擦り下げ ツ,ユリ ロ,メリ込み

N:记谱说明：散拍（M:none），音符写作 x，音高由 q: 行的运指算出。ロ=D4（1.8尺管）。`;

export const MUSOJIANPU_SHAKUHACHI_MODERN_SAMPLE = `T:竹林清風 · 現代尺八小品
T:Bamboo Grove Breeze · 現代尺八拍子譜 (4/4 Metrical · Tozan / Kinko / Jianpu)
C:MusoJianpu 示范谱
I:instrument shakuhachi
I:flute 1.8尺 (D)
I:school tozan
K:F
M:4/4
Q:"清らかに Andante espressivo" 72

P:主題 (Metrical Theme · Otsu & Kan)
| !mp!6, - 1 (2/ 3/) | !mf!5. 3/ 2 - |
q: ロ,萎し ツ,当り レ チ | ハ,ユリ チ レ,擦り下げ
| 1 (2/ 1/) 6, (1/ 2/) | 3 - !breath!2 0 |
q: ツ レ,当り ツ ロ,ユリ ツ レ | チ,コロコロ レ

P:展開 (Upper Kan Register & Chromatic Meri)
| !mf!6 (1'/ 2'/) 3' (2'/ 1'/) | !mp!7 (6/ 5/) 3 - |
q: 甲ロ ツ,当り レ チ,ユリ レ ツ | 甲ツメ ロ 乙ハ チ,ユリ
| 2 (1/ 7,/) !mp!6, (1/ 2/) | !dim!1. 6,/ !p,fermata!6, - |]
q: レ ツ ツ中メ ロ,ムラ息 ツ レ | ツ ロ ロ,メリ込み

N:记谱说明：q: 行写运指，音区记号 甲／乙 一直有效，直到下一个记号。都山流 ツ、ハ 的 メ 降半音，半 降全音。`;

export const MUSOJIANPU_BLANK_TEMPLATE = `T:未命名二胡曲
T:Untitled Erhu Piece
C:作曲
I:instrument erhu
I:strings 1-5
K:D
M:4/4
Q:"中板 Moderato" 80

P:主旋律
| !mf,in,0!v1 !1!u2 !2!v3 !out,0!u5 | (!1,vib!v6 !0!u5) !in,2!v3 - | 2/3/ 5/6/ !out,3,su!v1' 6/5/ | !0,vib!u5 - - - |]`;

export const MUSOJIANPU_DUET_SAMPLE = `T:小二重奏
Z:示例
I:instrument erhu
K:G
M:2/4
Q:"柔美" 1/4=72
V:1 name="二胡"
V:2 name="扬琴"
P:第一段
[V:1] !mp!3 3/5/ | (6/1'/) 1'/6/ | 5 5/6/ | 5 - |
[V:2] 1/5/ 3/5/ | 6,/3/ 1/3/ | [135] 0 | 5,//1//3//5// 1' ||
N:慢一点
P:第二段
[V:1] |: 5 5 | (3:5/6/5/ 3 | [K:D] 2. 3/ | [1. 2 - :| [2. 1 - |]
[V:2] |: [135] - | 1/3/ 5/3/ | [K:D] 5,/2/ 4/2/ | [1. 5, - :| [2. 1/3/ 5 |]`;

export const MUSOJIANPU_TEMPLATES: MusoJianpuTemplate[] = [
  {
    id: 'jasmine',
    title: '茉莉花 (带歌词)',
    subtitle: 'Jasmine Flower · 二胡 1=G (5-2弦)',
    key: 'G',
    content: MUSOJIANPU_JASMINE_SAMPLE
  },
  {
    id: 'songbie',
    title: '送别 (带歌词)',
    subtitle: 'Farewell (长亭外) · 二胡 1=G (5-2弦)',
    key: 'G',
    content: MUSOJIANPU_SONGBIE_SAMPLE
  },
  {
    id: 'guqin-dual',
    title: '古琴减字谱示例 (双行/竖排)',
    subtitle: 'Guqin Jianzipu · 正调 散/按/泛/撮 声学对照',
    key: 'F',
    content: MUSOJIANPU_GUQIN_SAMPLE
  },
  {
    id: 'guqin-pure',
    title: '古琴纯减字谱 (竖排卷轴)',
    subtitle: 'Pure Guqin Jianzipu · 无简谱数字，按徽位发声',
    key: 'F',
    content: MUSOJIANPU_GUQIN_PURE_SAMPLE
  },
  {
    id: 'shakuhachi-honkyoku',
    title: '尺八本曲 · 散拍神如道風 (縦譜)',
    subtitle: 'Shakuhachi Honkyoku · Free Rhythm · Kinko / Tozan / Jin Nyodo',
    key: 'F',
    content: MUSOJIANPU_SHAKUHACHI_HONKYOKU_SAMPLE
  },
  {
    id: 'shakuhachi-modern',
    title: '尺八現代曲 · 拍子譜 (4/4 双行/縦譜)',
    subtitle: 'Shakuhachi Metrical · 1.8尺 · Jianpu + Tozan / Kinko',
    key: 'F',
    content: MUSOJIANPU_SHAKUHACHI_MODERN_SAMPLE
  },
  {
    id: 'dizi-etude',
    title: '笛子技巧示例 (Etude)',
    subtitle: 'Dizi Notation Demo · C调曲笛 筒音作5 (1=C)',
    key: 'C',
    content: MUSOJIANPU_DIZI_SAMPLE
  },
  {
    id: 'xiao-etude',
    title: '洞箫技巧示例 (Etude)',
    subtitle: 'Xiao Notation Demo · G调洞箫 筒音作5 (1=G)',
    key: 'G',
    content: MUSOJIANPU_XIAO_SAMPLE
  },
  {
    id: 'pipa-etude',
    title: '琵琶技巧示例 (Etude)',
    subtitle: 'Pipa Notation Demo · 和弦 / 扫拂 / 轮指 / 嵌套连线',
    key: 'D',
    content: MUSOJIANPU_PIPA_SAMPLE
  },
  {
    id: 'guzheng-etude',
    title: '古筝技巧示例 (Etude)',
    subtitle: 'Guzheng Notation Demo · 大撮 / 琶音 / 刮奏 / 摇指',
    key: 'D',
    content: MUSOJIANPU_GUZHENG_SAMPLE
  },
  {
    id: 'auld-lang-syne',
    title: '友谊地久天长',
    subtitle: 'Auld Lang Syne · 二胡 1=G (5-2弦)',
    key: 'G',
    content: MUSOJIANPU_AULD_LANG_SYNE_SAMPLE
  },
  {
    id: 'ode-to-joy',
    title: '欢乐颂 (练习曲)',
    subtitle: 'Ode to Joy · 二胡 1=G (5-2弦)',
    key: 'G',
    content: MUSOJIANPU_ODE_TO_JOY_SAMPLE
  },
  {
    id: 'duet',
    title: '小二重奏 (示例)',
    subtitle: 'Two Voices · 二胡 + 扬琴 1=G',
    key: 'G',
    content: MUSOJIANPU_DUET_SAMPLE
  },
  {
    id: 'blank',
    title: '空白二胡简谱',
    subtitle: 'Blank Erhu Template · 1=D (1-5弦)',
    key: 'D',
    content: MUSOJIANPU_BLANK_TEMPLATE
  }
];
