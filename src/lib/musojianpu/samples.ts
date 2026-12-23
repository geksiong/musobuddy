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
| !mp,out,1!v3 3/5/ (6/1'/) (1'/6/) | !out,3!v5 (5/6/) !3,vib!u5 - |
w: 好 一 朵 美 丽 的 _ 茉 莉 _ 花，
| !out,1!v3 3/5/ (6/1'/) (1'/6/) | !out,3!v5 (5/6/) !3,vib!u5 - |
w: 好 一 朵 美 丽 的 _ 茉 莉 _ 花，
| !mf,out,3!v5 !3!u5 !3!v5 (3/5/) | !4,vib!u6 !4!v6 !dim,3!u5 - |
w: 芬 芳 美 丽 _ 满 枝 桠，
| !out,1!v3 (2/3/) !3!u5 (3/2/) | !in,3,vib!v1 (1/2/) !3!u1 - |
w: 又 香 _ 又 白 _ 人 人 _ 夸。

P:第二段 (Refrain)
| !mp,out,1!v3 !0!u2 !in,3!v1 !out,1!u3 | (2/3/) (5/6/) !3,vib!v5 - |
w: 让 我 来 将 你 _ 摘 _ 下，
| !out,0!u2 (3/5/) (2/3/) (1/6,/) | !in,0,vib!v5, - - - |
w: 送 给 _ 别 _ 人 _ 家，
| !mp,in,3!u1 (6,/1/) !out,0!v2 (3/5/) | (3/2/) (1/6,/) !in,0,vib,fermata!u5, - |]
w: 茉 莉 _ 花 呀 _ 茉 _ 莉 _ 花。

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
| !mp,out,3!v5 (3/5/) !3,vib!u1' - | !1!v6 !3!u1' !3,vib!v5 - | !3!u5 (1/2/) !1!v3 (2/1/) | !0,vib!u2 - - - |
w: 长 亭 _ 外， 古 道 边， 芳 草 _ 碧 连 _ 天。
| !out,3!v5 (3/5/) !3,vib!u1'. !2!7/ | !1!v6 !3!u1' !3,vib!v5 - | !3!u5 (2/3/) !out,2!v4. !in,2!7,/ | !3,vib!u1 - - - |
w: 晚 风 _ 拂 柳 笛 声 残， 夕 阳 _ 山 外 山。

P:第二乐段 (Verse 2)
| !mf,1!v6 !3!u1' !3,vib!v1' - | !2!u7 (6/7/) !3,vib!v1' - | !1!u6 (1'/6/) !3!v5 (3/1/) | !0,vib!u2 - - - |
w: 天 之 涯， 地 之 _ 角， 知 交 _ 半 零 _ 落。
| !mp,3!v5 (3/5/) !3,vib!u1'. !2!7/ | !1!v6 !3!u1' !3,vib!v5 - | !dim,3!u5 (2/3/) !rit,2!v4. !in,2!7,/ | !3,vib,fermata!u1 - - - |]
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

P:主题 (Theme)
| 0 0 0 !mp,in,0!v5, | !3,vib!u1. !3!1/ !3!v1 !out,1!u3 | !0,vib!v2. !in,3!1/ !out,0!u2 (3/2/) | !in,3!v1. !3!1/ !out,1!u3 !3!v5 | !4,vib!u6 - - !4!v6 |
| !mf,3!u5. !1!3/ !1!v3 !in,3!u1 | !out,0,vib!v2. !in,3!1/ !out,0!u2 (3/2/) | !in,3!v1. !1!6,/ !1!u6, !0!v5, | !3,vib,fermata!u1 - - 0 |]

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
| !out,1!v3 !1!u3 !2!v4 !3!u5 | !3!v5 !2!u4 !1!v3 !0!u2 | !in,3!v1 !3!u1 !out,0!v2 !1!u3 | !0,vib!v2. !in,3!1/ !3!u1 - |
| !mp,out,0!v2 !0!u2 !1!v3 !in,3!u1 | !out,0!v2 (3/4/) !1!u3 !in,3!v1 | !out,0!u2 (3/4/) !1!v3 !0!u2 | !in,3!v1 !out,0!u2 !in,0,vib!v5, - |
| !f,out,1!v3 !1!u3 !2!v4 !3!u5 | !3!v5 !2!u4 !1!v3 !0!u2 | !in,3!v1 !3!u1 !out,0!v2 !1!u3 | !0,vib!v2. !in,3!1/ !3,fermata!u1 - |]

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
| !s1,sao![135] !fu![256] | (!tan!5/ !tiao!3/ !tan!2/ !tiao!1/) | [1. !banlun!2 (!tan!3/ !tiao!5/) :| [2. !fermata,sao![1,5,1] - |]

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
| (!mp,die!5 6/ 5/) (!da!3 2/) !vib,zeng!1 !breath!2 | ((!li!3/ 5/) (6/ 1'/)) !mf,qizhen!6 - |
| (!tu!5/ !dtu!6/ !tu!5/ !da!3/) (!die!2/ 3/) !f,huashe!5 - | (!lidown!6/ 5/ !bo!3/ 2/) !fermata,qizhen!1 - - |]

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
| ((!die!6, 1/) (2/ 3/)) (!sd!2 1/) !mp,qizhen!6, - | (!da!5, 6,/ !bo!1/ 2/) !dim,fermata,qizhen!5, - - |]

N:示范说明：本曲为原创洞箫记谱示例（非古曲原谱）；G 调洞箫筒音作 5 即为 1=G，演示气震音、叠音（又）、打音（丁）、赠音、波音与气口（V）。`;

export const MUSOJIANPU_GUQIN_SAMPLE = `@title: 古琴减字谱示例 · 散按泛合
@subtitle: Guqin Jianzipu Etude · 正调 (双行简谱+减字谱 / 支持纯减字竖排切换)
@composer: MusoJianpu 示范谱
@instrument: guqin
@key: 1=F
@strings: 正调 5-6-1-2-3-5-6
@time: 4/4
@tempo: 56
@expression: 静谧清远地 Lento tranquillo

S: 一、散音起调与撮弦 (Open Strings & Cuo Pinch)
| 5,{散勾一,mp} 6,{散挑二} 1{散勾三} 2{散挑四} | 3{散抹五} 5{散挑六} <5, 5>{散撮一六} - |

S: 二、按音绰注与吟猱 (Stopped Strings, Slides & Vibrato)
| 6{名十勾五,绰,吟} 1'{名十挑六,注} 2'{名九挑六,吟} 3'{大九挑七,上七六} | 6{大十抹七,猱} 5{名九勾三,吟} <6, 6>{散撮二七,mp} - |

S: 三、泛音清响 (Harmonic Bell Tones)
| 5{泛七挑一,泛起,p} 1'{泛七抹三} 2'{泛七挑四} 5'{泛七挑六} | 6'{泛七挑七} 2'{泛九抹一} 5{泛七勾一,泛止,fermata} - |]

T: 示范说明：本曲为原创古琴正调（1=F，七弦定音 5-6-1-2-3-5-6）减字谱示例，所有徽位与简谱音高均严格对应真实十三徽声学位置；点击工具栏可在「双行对照 / 纯减字横排 / 纯减字竖排」间切换。`;

export const MUSOJIANPU_GUQIN_PURE_SAMPLE = `@title: 纯减字谱示例 · 清微淡远
@subtitle: Pure Guqin Jianzipu Scroll · 无需简谱数字，按徽位自动计算音高
@composer: MusoJianpu 示范谱
@instrument: guqin
@key: 1=F
@strings: 正调 5-6-1-2-3-5-6
@time: 4/4
@tempo: 52
@expression: 散板从容 Freely

S: 散按泛纯减字谱 (可直接播放并切换竖排乌丝栏)
| {散勾一} {散挑三} {名九勾三,绰,吟} {名十挑六,注} | {大九挑七,吟} {散撮一六} {散撮二七} - |
| {泛七挑一,泛起} {泛七抹三} {泛七挑六} {泛七挑七} | {泛九抹一} {泛七勾一,泛止} {散勾三,fermata} |]

T: 纯减字谱语法：直接输入 {散勾一} {名九勾六,绰,吟} {泛七挑五} 等减字记号即可独立排版与发声，无需填写简谱音符。`;

export const MUSOJIANPU_SHAKUHACHI_HONKYOKU_SAMPLE = `@title: 空谷吹禅 · 本曲習作
@subtitle: Shakuhachi Honkyoku Etude · 散拍自由律 · 神如道風傍注 (Kinko / Tozan / Dual)
@composer: MusoJianpu 示范谱 (神如道風記譜)
@instrument: shakuhachi
@flute: 1.8尺 (D)
@school: kinko
@key: 1=F
@time: free
@tempo: 46
@expression: 散拍・静寂に Freely, contemplative

S: 一、一音成仏 (Opening Breath · Ro & Meri Bloom)
| {ロ,萎し,長,p,"静かに息を澄ませて"} - {ロ,ムラ息,コミ,"ムラ息から次第に澄む"} {ツ中メ,スリ上} {ツ,ユリ,長,mp} {レ,当り} {ツ,メリ込み,息} |
| {レ,萎し,長,"風のように"} {ウ,ユリ,"深くメリ込む"} {ツ,落とし,長,"次第に弱く消えるように"} {間} |

S: 二、甲音遠響 (Upper Kan Resonance & Korokoro)
| {甲ロ,当り,mf,"澄んだ響きで"} {甲ツ,ユリ,長} {甲レ,反り} {甲チ,長,"遠く響かせる"} {甲レ,擦り下げ} {甲ツ,メリ込み,息} |
| {チ,当り,mp} {リ,ユリ,長} {チ,コロコロ,"柔らかく転がす"} {レ,擦り下げ} {ツ,ユリ,dim} {ロ,メリ込み,長長,p,"余韻を聴く"} |]

T: 本曲記譜说明：采用散拍（@time: free）与一尺八寸管（1.8尺，筒音ロ=D4，1=F 对应 ロ=6, ツ=1 レ=2 チ=3 リ/ハ=5）；可在顶部工具栏一键切换「双行 Jianpu+指法 / 琴古流縦譜 / 都山流縦譜」，支持神如道式傍注（"..." 或 jin:...）、萎し、ムラ息、ユリ、コロコロ与メリ込み。`;

export const MUSOJIANPU_SHAKUHACHI_MODERN_SAMPLE = `@title: 竹林清風 · 現代尺八小品
@subtitle: Bamboo Grove Breeze · 現代尺八拍子譜 (4/4 Metrical · Tozan / Kinko / Jianpu)
@composer: MusoJianpu 示范谱
@instrument: shakuhachi
@flute: 1.8尺 (D)
@school: tozan
@key: 1=F
@time: 4/4
@tempo: 72
@expression: 清らかに Andante espressivo

S: 主題 (Metrical Theme · Otsu & Kan)
| 6,{ロ,萎し,mp} - 1{ツ,当り} (2/{レ} 3/{チ}) | 5.{ハ,ユリ,mf} 3/{チ} 2{レ,擦り下げ} - |
| 1{ツ} (2/{レ,当り} 1/{ツ}) 6,{ロ,ユリ} (1/{ツ} 2/{レ}) | 3{チ,コロコロ} - 2{レ,息} 0 |

S: 展開 (Upper Kan Register & Chromatic Meri)
| 6{甲ロ,mf} (1'/{甲ツ,当り} 2'/{甲レ}) 3'{甲チ,ユリ} (2'/{甲レ} 1'/{甲ツ}) | 7{ハメ,mp} (6/{甲ロ} 5/{ハ}) 3{チ,ユリ} - |
| 2{レ} (1/{ツ} 7,/{ツ中メ}) 6,{ロ,ムラ息,mp} (1/{ツ} 2/{レ}) | 1.{ツ,dim} 6,/{ロ} 6,{ロ,メリ込み,fermata,p} - |]

T: 現代曲記譜说明：采用明确拍号（@time: 4/4）与简谱+尺八指法双行记谱；切换至「都山流縦譜」自动渲染都山拍子线与ハ字谱，切换至「琴古流縦譜」自动转换为琴古流拍点（●/○）与リ字谱。`;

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
    id: 'blank',
    title: '空白二胡简谱',
    subtitle: 'Blank Erhu Template · 1=D (1-5弦)',
    key: 'D',
    content: MUSOJIANPU_BLANK_TEMPLATE
  }
];
