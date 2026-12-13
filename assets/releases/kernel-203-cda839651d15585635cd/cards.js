window.__CARD_DATA__ = {
   "meta": {
      "game": "入局者",
      "version": "v3_含馈赠卡与乐谱卡",
      "last_updated": "2026-12-13",
      "total_cards": 166,
      "notes": "基于用户提供的所有卡牌图片逐张读取确认。属性颜色：无序=灰/黑，热忱=红，理智=蓝，混沌=紫。\"拦路者\"已加入。碰碰冰茶文件名为老大.png。"
   },
   "rules": {
      "deck": "8道具卡 + 4角色携带卡(攻击/技能)",
      "permanent_limit": 2,
      "chaos_weakness": "混沌攻击无克制加成(打混沌除外)，受所有属性攻击多1伤害",
      "attack_power_divide_2": "攻击力数值÷2向下取整才是实际伤害加成（每2点攻击力+1伤害，不足2点不增加）",
      "tile_range_include_self": "前方/前后N格内等范围均包含使用者自己所在的这一格（同格目标视为在范围内；但“其他玩家”类描述仍排除使用者本人）",
      "sacrifice": "每回合1次，送1卡入墓回2音韵",
      "team": "队长提供【被动+SP】，队员仅提供【SP】（需卡面写明'作为队员编组也生效'，队员SP通常有冲突）",
      "crit": "初始暴击率0，默认爆伤150%，超频加爆伤不加暴击率",
      "multi_hit": "多段判定每段单独算，每段吃增伤",
      "control_dice_no_calibration": "判定伤害最多可适用20%控骰能力（骰子点数±1）",
      "max_cost": 12,
      "default_refill": 5,
      "hand_limit": 5,
      "initial_hand": 4,
      "max_movement": "单次位移量超过20格的按照20格计算"
   },
   "characters": [
      {
         "name": "现实间冬马",
         "avatar_url": "assets/avatars/av_7.jpg?v=1",
         "attribute": "无序",
         "passive": "分析大师的游刃有余：自己的回合的主要阶段可以发动一次，声明一种属性（颜色）然后选择一名玩家的一张暗置的卡公开，如果那张卡的属性（颜色）与自己声明的属性（颜色）：相同，其选择①将那张卡放回持有者牌组的最下方②受到你造成的4点无序属性伤害；不同，那张卡的持有者必须使用那张卡，不能使用的场合将那张卡弃舍。",
         "sp": "当有玩家的卡不因使用而离开其原本所在的区域时可以发动，对其造成2点无序属性伤害，如果自己因此受到伤害则适用效果：回复自身2点音韵值，如果自己墓地的无序属性卡最多还能再抽一张。",
         "score": 7.2,
         "grade": "B+",
         "archetypes": [
            "控场队",
            "破局队"
         ],
         "recommended_with": [
            "露璐缇雅·爱德华",
            "莉莉·缇雅菲洛",
            "拿手好戏",
            "设计师的直尺",
            "智能手机"
         ],
         "combo_notes": "冬马被动声明属性后翻一张暗置卡：猜中二选一送回牌组最下方或造成4点无序伤害，猜错则持有者必须使用，不能用就弃舍。SP在有卡不因使用离区时打2点无序；自己因此受伤则回2音韵，墓地无序卡最多还能抽1。配露璐缇雅、拿手好戏拆卡，设计师的直尺、智能手机补位与资源。",
         "roles": [
            "输出",
            "位移"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_dongma.webp?v=13",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 6.5,
            "synergy": 7.5,
            "stable": 6,
            "tempo": 7.5,
            "impact": 7.7
         },
         "growth": 0.3,
         "brief": "翻暗置卡猜属性：猜中送回牌组底或打4点无序，猜错逼其使用或弃舍；SP靠离区打2并回音抽牌。",
         "rating_version": "v3"
      },
      {
         "name": "入间枫",
         "avatar_url": "assets/avatars/av_11.jpg",
         "attribute": "混沌",
         "passive": "敏锐洞察：每次使用[战术]或[增益]标签的卡后可于结算完毕后可以抽取一张[馈赠卡]。那之后可以抽取1张卡并展示，若为同色卡则保留，异色卡则送入墓地并回复2点音韵值。",
         "sp": "游戏开始时队伍从以下效果中选择两项适用：①回复1点音韵值并抽1张卡②获得1点引导核心③每回合献祭次数+1。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "木原光太郎",
            "松山惠",
            "黑色卡片",
            "镌刻的艺术",
            "拿手好戏"
         ],
         "combo_notes": "枫每次使用战术或增益卡后抽1张馈赠卡，再抽1并展示：同色保留，异色送墓并回2音韵。开局SP从①回1音韵并抽1②获得1引导核心③每回合献祭次数+1中选两项。配光太郎、松山惠的献祭与回音，黑色卡片、拿手好戏都能多滤一次手。",
         "roles": [
            "位移",
            "控制"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_oAjMFutXGf.webp?v=12",
         "sync": 6,
         "_category": "characters",
         "type": "术士/增幅者/位移手",
         "sync_value": 6,
         "dims": {
            "sync": 9,
            "flex": 7,
            "synergy": 7.5,
            "stable": 7,
            "tempo": 9,
            "impact": 8.2
         },
         "growth": 0.1,
         "brief": "战术/增益后抽馈赠再抽1，同色留、异色送墓回2音韵；开局SP三选二，资源循环核心。",
         "rating_version": "v3"
      },
      {
         "name": "木原光太郎",
         "avatar_url": "assets/avatars/av_6.jpg",
         "attribute": "无序",
         "passive": "千金之势：初始手牌+1，每回合的首次献祭可以额外回复1点音韵值。此外，光太郎献祭的卡牌视为因卡的效果送入墓地（这个效果一回合只能触发一次）。",
         "sp": "队伍每回合首次完成献祭后可以从以下效果中选择一项执行：①获得700金币②增加1点队伍攻击力③对一名其他玩家造成1点无序属性伤害。这个效果即使作为队员编组也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 7.9,
         "grade": "A+",
         "archetypes": [
            "资源运转队",
            "破局队"
         ],
         "recommended_with": [
            "入间枫",
            "松山惠",
            "黑色卡片",
            "镌刻的艺术",
            "谢幕"
         ],
         "combo_notes": "光太郎被动初始手牌+1，每回合首次献祭额外回1音韵，且献祭的卡视为因效果送墓（每回合一次）。SP在每回合首次献祭后三选一：700金币、全队攻击+1或对一名其他玩家造成1点无序伤害。松山惠的乐曲δ可再加献祭次数，多次献祭反复吃三选一。",
         "roles": [
            "资源"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_qLeSrXDAwN.webp?v=11",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 8,
            "synergy": 7,
            "stable": 8.5,
            "tempo": 7.5,
            "impact": 8.8
         },
         "growth": 0.2,
         "brief": "开局手牌+1、首次献祭额外回1音韵；SP首次献祭选700金币/攻击+1/1点无序。",
         "rating_version": "v3"
      },
      {
         "name": "松山惠",
         "avatar_url": "assets/avatars/av_9.jpg?v=3",
         "attribute": "理智",
         "passive": "音律感应：编排旋律以触发效果：当你使用3张牌后，若这些牌所需的音韵值为依次递增则执行[乐曲α]，依次递减则执行[乐曲β]；数字相同则执行[乐曲δ]；若为特殊音韵值[3，2，5]则执行[乐曲γ]。那之后保留最后一张牌的音韵值并重新编排旋律。",
         "sp": "以下为目前已有的乐曲：①乐曲α，回复4点音韵值并抽1张②乐曲β，执行一次献祭动作，且那次献祭回复的音韵值+2③乐曲γ，回复6点同步值并抽取一张[馈赠卡]④乐曲δ，本回合献祭次数+1，那之后对一名其他玩家造成4点理智属性伤害。",
         "score": 7.5,
         "grade": "A",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "入间枫",
            "木原光太郎",
            "镌刻的艺术",
            "黑色卡片",
            "智能手机"
         ],
         "combo_notes": "惠连续使用3张牌，按所需音韵值数列触发：递增乐曲α回4音韵并抽1；递减乐曲β执行一次献祭且回音+2；相同乐曲δ本回合献祭次数+1并打4点理智；特殊数列[3,2,5]触发乐曲γ回6同步并抽1张馈赠。之后保留最后一张牌的音韵值重新起算，配减费与调整手牌把数列排顺。",
         "roles": [
            "位移",
            "防御"
         ],
         "sync": 6,
         "sp_member": false,
         "image_url": "assets/images/ui2/card_face_songshanhui.webp?v=12",
         "_category": "characters",
         "type": "术士/调度者/增益者",
         "sync_value": 6,
         "dims": {
            "sync": 9,
            "flex": 5.5,
            "synergy": 7.5,
            "stable": 5.5,
            "tempo": 9,
            "impact": 8.6
         },
         "growth": 0.2,
         "brief": "按音韵值数列触发α/β/δ/γ：回费、献祭、回同步或加献祭次数并打4点理智。",
         "rating_version": "v3"
      },
      {
         "name": "小野结衣",
         "avatar_url": "assets/avatars/av_17.jpg",
         "attribute": "热忱",
         "passive": "小野一刀流：使用攻击卡、[侵略]标签的道具卡或者热忱属性的卡指定唯一目标后可以将其手卡或区域内的一张卡直到本回合结束前移出游戏。自己对一名玩家造成伤害时，每满足以下条件中的一项都会让本次造成的最终伤害+1：①目标的手卡数小于自己②目标区域内的卡数量小于自己③目标移出游戏的卡的数量大于自己④目标墓地中卡的数量小于自己。",
         "sp": "使用热忱属性的卡造成最终伤害+1，并且可以无视目标1点防御值。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "快攻侵略队",
            "控场队"
         ],
         "recommended_with": [
            "小野葵",
            "宫樱子",
            "横扫之刃",
            "妖刀五月雨",
            "惊吓礼盒"
         ],
         "combo_notes": "结衣用攻击卡、侵略道具或热忱卡指定唯一目标后，可把其手卡或区域内一张卡直到回合结束移出。被动按目标手卡、区域、移出区、墓地四项与自己比较，每满足一项最终伤害+1；SP让热忱卡最终伤害+1并无视1点防御。先用妖刀五月雨、惊吓礼盒拆空对手，再让横扫之刃多段结算吃满加成。",
         "roles": [
            "输出",
            "控制",
            "防御"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_Gyx7WO51lv.webp?v=11",
         "sync": 6,
         "_category": "characters",
         "sync_value": 6,
         "dims": {
            "sync": 9,
            "flex": 5,
            "synergy": 7,
            "stable": 7.5,
            "tempo": 9,
            "impact": 8.6
         },
         "brief": "攻击/侵略/热忱卡指单一目标即移出对手一卡；按四项资源差叠最终伤害。",
         "rating_version": "v3"
      },
      {
         "name": "小野葵",
         "avatar_url": "assets/avatars/av_21.jpg",
         "attribute": "无序",
         "passive": "福音雅颂：一轮内每名玩家限一次，当有玩家在同一个回合进行了第二次投掷后可以发动，其可以选择自己墓地的一张单次种类的卡加入手卡（以此法加入的那张卡使用后放回牌组最下方）那之后自身与其各回复2点音韵值。",
         "sp": "初始手牌+1，暴击伤害+1；游戏开始时队伍携带的所有卡在首次使用时所需要的音韵值-1。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 6.9,
         "grade": "B+",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "现实间里绪",
            "入间枫",
            "松山惠",
            "黑色卡片",
            "镌刻的艺术"
         ],
         "combo_notes": "葵开局让全队携带卡首次使用所需音韵-1，初始手牌+1、暴击伤害+1。被动福音雅颂一轮每名玩家一次：有人在同回合第二次投掷后，可从墓地选一张单次卡加入手卡，使用后回牌组最下方，那之后自身与其各回2音韵。牌组要多装单次道具，靠额外投掷与重投反复捞回。",
         "roles": [
            "输出",
            "防御",
            "辅助"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_xiaoyekui.webp?v=11",
         "sync": 4,
         "_category": "characters",
         "sync_value": 4,
         "dims": {
            "sync": 6,
            "flex": 7,
            "synergy": 6.5,
            "stable": 7,
            "tempo": 6,
            "impact": 7.7
         },
         "brief": "携带卡首次使用-1费、初始手牌+1、暴伤+1；二次投掷可捞墓地单次卡。",
         "rating_version": "v3"
      },
      {
         "name": "里尔亚斯·斯塔芙莉娅斯特",
         "avatar_url": "assets/avatars/av_1.jpg",
         "attribute": "混沌",
         "passive": "Huginn&Muninn:阿尔祗给予里尔亚斯的权能：①可以在任意时刻查询下一张事件卡的内容（无须发动）②初始音韵值和音韵值上限+2③每个自己回合内首张被使用的卡造成的最终伤害+1；此外，每个自己回合可以发动一次：选一张手卡送入墓地，然后抽一张。如果因此送入混沌属性的卡还能对一名玩家造成2点混沌属性伤害。",
         "sp": "队伍每回合献祭次数+1，每次献祭后适用效果：下一次使用的技能卡所需要的音韵值-1（新获得的减费效果会替换已有的减费效果）。这个效果即使作为队员编组也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 7.7,
         "grade": "A",
         "archetypes": [
            "资源运转队",
            "控场队"
         ],
         "recommended_with": [
            "莉莉·缇雅菲洛",
            "小沙香琉璃",
            "鸣奏之\"圣音\"",
            "Huginn&Muninn",
            "智能手机"
         ],
         "combo_notes": "里尔亚斯可随时查看下一张事件卡；初始音韵与上限+2，每回合首张使用的卡最终伤害+1。每回合可弃1张手卡再抽1，若弃的是混沌卡则对一名玩家造成2点混沌伤害。SP让每回合献祭次数+1，并在每次献祭后让下一张技能卡所需音韵-1（新减费替换旧减费）。",
         "roles": [
            "防御"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_RTunmQRx7X.webp?v=9",
         "sync": 4,
         "_category": "characters",
         "sync_value": 4,
         "dims": {
            "sync": 6,
            "flex": 9,
            "synergy": 6.5,
            "stable": 8.5,
            "tempo": 6,
            "impact": 8.8
         },
         "growth": 0.2,
         "brief": "可看下一张事件卡、初始音韵/上限+2、首卡伤害+1；弃混沌卡还能打2点。",
         "rating_version": "v3"
      },
      {
         "name": "现实间里绪",
         "avatar_url": "assets/avatars/av_22.jpg",
         "attribute": "热忱",
         "passive": "不用羡慕人家哦！：在你需要时可以使用2枚六面骰替换原本使用的骰子进行投掷（不可用于判定伤害的伤害判定）；此外里绪在单回合内每累计移动7格后可以支付1点音韵值来对一名其他玩家造成一次四面骰判定伤害（发动时可以改为支付2点音韵值来改为造成六面骰判定伤害）。",
         "sp": "全队造成的判定伤害+1。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 8.1,
         "grade": "A+",
         "archetypes": [
            "位移队",
            "判定伤害队"
         ],
         "recommended_with": [
            "予(水着)",
            "星奈(水着)",
            "设计师的直尺",
            "清凉时间！",
            "狡黠之跃"
         ],
         "combo_notes": "里绪可用2枚六面骰替换原本投掷（不能用于判定伤害的伤害判定）；单回合累计移动7格后，可支付1音韵对一名其他玩家造成一次四面骰判定伤害，改付2音韵则改为六面骰。SP让全队判定伤害+1（队员位也生效）。配予(水着)、星奈(水着)与位移道具把7格凑满。",
         "roles": [
            "近卫",
            "位移手"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_mxWESMi7kU.webp?v=11",
         "sync": 6,
         "_category": "characters",
         "type": "近卫/位移手",
         "sync_value": 6,
         "dims": {
            "sync": 9,
            "flex": 7,
            "synergy": 8,
            "stable": 7.5,
            "tempo": 9,
            "impact": 8.5
         },
         "growth": 0.2,
         "brief": "双六面骰替换投掷；单回合累计移动7格可付1音韵打四面骰判定，付2改六面骰。",
         "rating_version": "v3"
      },
      {
         "name": "莉莉·缇雅菲洛",
         "avatar_url": "assets/avatars/av_20.jpg",
         "attribute": "无序",
         "passive": "“逝者之眼”：每次投掷结果出现前，可以在原本投掷点数与其对立面点数中选择一项作为最终结果。莉莉每次抽卡前可以观看牌组最下方的一张卡然后选择在牌组最上方或最下方抽卡。",
         "sp": "莉莉不会被经过类效果影响；此外每个自己回合可以发动一次：把墓地最下方的一张卡放回牌组最下方。如果放回的卡是单次种类的卡并且当前墓地最下方的卡不为单次种类的卡则适用效果：视为使用一次放回牌组的那张卡并回复1点音韵值。",
         "score": 8.2,
         "grade": "A+",
         "archetypes": [
            "资源运转队",
            "控场队"
         ],
         "recommended_with": [
            "小野葵",
            "绿宝之杖·择",
            "特制手套",
            "Twice",
            "再来一次招待券"
         ],
         "combo_notes": "莉莉在每次投掷结果出现前，可在原点数与对立面点数中选一个作为最终结果；每次抽卡前可看牌组最下方，再决定从顶或底抽。SP每回合把墓地最下方一张卡放回牌组最下方，若它是单次卡且当前墓地最下方不是单次卡，则视为再使用一次并回1音韵。牌组多装单次道具，配小野葵回收。",
         "roles": [
            "资源"
         ],
         "sp_member": false,
         "image_url": "assets/images/ui2/img_vv28zwy3db.webp?v=9",
         "sync": 6,
         "_category": "characters",
         "sync_value": 6,
         "type": "术士/位移手",
         "dims": {
            "sync": 9,
            "flex": 7.5,
            "synergy": 7.5,
            "stable": 8.5,
            "tempo": 9,
            "impact": 8.3
         },
         "growth": 0.1,
         "brief": "投掷前在原点数与对立面间二选一；抽卡前看牌组底；SP回收墓地底单次卡。",
         "rating_version": "v3"
      },
      {
         "name": "小沙香琉璃",
         "avatar_url": "assets/avatars/av_14.jpg",
         "attribute": "混沌",
         "passive": "与子同行：每次造成判定伤害后可以回复自身1点音韵值。这个效果累计触发4/7/11/14次后可以发动：抽一张卡，那之后全队造成的判定伤害+1。",
         "sp": "造成判定伤害且适用最大伤害后可以抽一张卡并回复2点音韵值。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 7.4,
         "grade": "A",
         "archetypes": [
            "判定伤害队"
         ],
         "recommended_with": [
            "入间予",
            "人格修正拳！",
            "秘技！摸头杀",
            "钢笔",
            "蓝宝之杖·命"
         ],
         "combo_notes": "琉璃每次造成判定伤害后回1音韵；累计触发4/7/11/14次后可抽1张，并让全队造成的判定伤害+1。SP在判定伤害取到最大值后抽1并回2音韵（队员位也生效）。要把判定次数与上限一起堆：钢笔、蓝宝之杖·命、人格修正拳！、秘技！摸头杀都是可反复开的判定源。",
         "roles": [
            "猎手",
            "圣女",
            "增益者"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_QOINVelwDg.webp?v=11",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 6,
            "synergy": 8,
            "stable": 6.5,
            "tempo": 7.5,
            "impact": 8
         },
         "growth": 0.2,
         "brief": "每次判定伤害回1音韵；累计4/7/11/14次后抽1并全队判定伤害+1。",
         "rating_version": "v3"
      },
      {
         "name": "琉璃(水着)",
         "avatar_url": "assets/avatars/av_16.jpg?v=2",
         "attribute": "热忱",
         "passive": "为君绽放的微笑：使用热忱属性的角色携带卡（攻击卡和技能卡）后可以适用效果：对一名其他玩家造成1点热忱属性伤害并回复自身1点同步值。使用攻击卡和技能卡之后立刻抽一张并让下次造成的热忱属性的最终伤害+1（这个效果一回合只能触发一次）。",
         "sp": "队伍初始攻击力+1，三名都是热忱属性角色还会额外+1。队伍造成热忱属性伤害后回复1点音韵值（这个效果一回合只能触发一次）。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "比翼恋理",
            "夏日海滩踢击",
            "打起精神来！",
            "放轻松些",
            "祓禊"
         ],
         "combo_notes": "琉璃水着使用热忱属性的角色携带卡后，对一名其他玩家造成1点热忱伤害并回自身1同步；使用攻击卡或技能卡后立刻抽1，并让下次热忱最终伤害+1（每回合一次）。SP给全队初始攻击+1，三名热忱角色再+1；队伍造成热忱伤害后回1音韵（每回合一次）。多备热忱攻击卡，配祓禊、比翼恋理反复开火。",
         "roles": [
            "猎手",
            "增益者",
            "增幅者"
         ],
         "sync": 4,
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_liuli_shuizhuo.webp?v=10",
         "image": "assets/images/ui2/card_face_liuli_shuizhuo.webp?v=10",
         "sync_value": 4,
         "tags": "猎手/增益者/增幅者",
         "_category": "characters",
         "dims": {
            "sync": 6,
            "flex": 6.5,
            "synergy": 8.5,
            "stable": 8,
            "tempo": 6,
            "impact": 9.3
         },
         "brief": "热忱角色携带卡后追加1点热忱并回1同步；攻击/技能后抽1并让下次热忱终伤+1。",
         "rating_version": "v3"
      },
      {
         "name": "露璐缇雅·爱德华",
         "avatar_url": "assets/avatars/av_27.jpg",
         "attribute": "理智",
         "passive": "别眨眼！：自己回合内使用的卡的费用与上一张卡相同时可以提升自身1点攻击力（直到本回合结束）并回复1点音韵值。这个效果单回合内每触发4次，还可以破坏一名玩家的一张手卡。",
         "sp": "这张卡编组时会作为2名[破坏者]角色计数；队伍中的[破坏者]角色合计在三名以上时每个自己回合都可以发动一次：破坏一名玩家区域内的一张卡，然后其回复4点音韵值。",
         "score": 7.5,
         "grade": "A",
         "archetypes": [
            "控场队",
            "破局队"
         ],
         "recommended_with": [
            "入间枫",
            "底牌",
            "20面骰",
            "能量饮料",
            "镌刻的艺术"
         ],
         "combo_notes": "露璐缇雅每回合使用的卡费用与上一张相同时，提升自身1点攻击（直到回合结束）并回1音韵；单回合每触发4次，还可破坏一名玩家一张手卡。SP把她按2名破坏者计数，队伍破坏者合计3名以上时，每回合可破坏一名玩家区域一张卡，然后其回4音韵。用减费与回收维持同费链。",
         "roles": [
            "控制"
         ],
         "sp_member": false,
         "image_url": "assets/images/ui2/img_IvJzfVxSP3.webp?v=9",
         "image": "assets/images/ui2/img_IvJzfVxSP3.webp?v=9",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "type": "术士/破坏者",
         "dims": {
            "sync": 7.5,
            "flex": 5.5,
            "synergy": 8,
            "stable": 6.5,
            "tempo": 7.5,
            "impact": 8.6
         },
         "growth": 0.1,
         "brief": "同费连打叠攻击并回音；每4次破坏一张手卡；SP按2名破坏者计数。",
         "rating_version": "v3"
      },
      {
         "name": "霜烬",
         "avatar_url": "assets/avatars/av_25.jpg",
         "attribute": "热忱",
         "passive": "黎明灰烬：霜烬的同步值高于26则适用效果：全队不会受到来自其他玩家以任何形式施加的负面效果;霜烬的同步值低于14则适用效果：每回合自然回复的音韵值+4,攻击力+4。",
         "sp": "霜烬不会为队伍提供攻击卡和技能卡，但队伍每回合自然回复的音韵值+1，初始手牌+1；这个效果即使作为队员编组也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 6.6,
         "grade": "B",
         "archetypes": [
            "资源运转队",
            "控场队"
         ],
         "recommended_with": [
            "入间枫",
            "木原光太郎",
            "黑色卡片",
            "镌刻的艺术",
            "智能手机"
         ],
         "combo_notes": "霜烬不提供攻击卡与技能卡，但让全队每回合自然回复音韵+1、初始手牌+1。被动按同步值切换：高于26时全队不受其他玩家施加的负面效果；低于14时每回合自然回音+4、攻击力+4。要把同步值当开关，配入间枫、光太郎这类额外抽卡/回音队友放大收益。",
         "roles": [
            "防御",
            "资源"
         ],
         "sync": 5,
         "sp_member": true,
         "image_url": "assets/images/ui2/img_MXyCY33zoe.webp?v=11",
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 4.5,
            "synergy": 7,
            "stable": 6,
            "tempo": 7.5,
            "impact": 7.2
         },
         "brief": "同步>26全队免负面；同步<14自然回音+4、攻击+4；不提供携带卡但全队回音+1。",
         "type": "近卫/掩护者",
         "rating_version": "v3"
      },
      {
         "name": "小仓霞",
         "avatar_url": "assets/avatars/av_26.jpg",
         "attribute": "热忱",
         "passive": "整肃：每个自己的回合可以发动一次。选至多2张手卡和1张区域内的卡放回牌组洗切，然后抽取相同数量的卡，放回3张卡的场合自己回复3点音韵值。",
         "sp": "到达公共站/地铁的场合可以直接移动至那条线路或转乘线路的下车点，无需进行判定和支付相应费用。这个效果即使作为队员编组也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "资源运转队",
            "位移队"
         ],
         "recommended_with": [
            "入间枫",
            "松山惠",
            "设计师的直尺",
            "逃脱",
            "案件还原"
         ],
         "combo_notes": "霞SP到达公共站或地铁后可直移动至本线或转乘线的下车点，无需判定也不付车费。被动整肃每回合一次：选至多2张手卡和1张区域卡放回牌组洗切，再抽等量；放回3张时回3音韵。用设计师的直尺、逃脱、案件还原制造上下车点，再配抽卡/回费队友。",
         "roles": [
            "位移"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_4VvmbV3Vt4.webp?v=11",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 7,
            "synergy": 6,
            "stable": 8,
            "tempo": 7.5,
            "impact": 7.3
         },
         "brief": "SP到公交/地铁可免判定免费转乘；被动每回合洗切手卡/区域卡并抽等量。",
         "rating_version": "v3"
      },
      {
         "name": "椎名小春",
         "avatar_url": "assets/avatars/av_8.jpg",
         "attribute": "热忱",
         "passive": "侦探直觉：自己的回合内每累计位移4格或者经过其他玩家可以获得1点[先机]。此外，每使用1张[移动]标签的道具卡后也可以获得1点先机，先机上限储存6点。",
         "sp": "[先机]：自己的回合内可以消耗1/2/3点先机来让自己追加一个掷骰阶段（每回合首次消耗1点之后每次使用+1，最多消耗3点）。小春每消耗1点先机可以回复1点音韵值。",
         "score": 7.3,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "判定伤害队"
         ],
         "recommended_with": [
            "现实间里绪",
            "现实间冬马",
            "设计师的直尺",
            "清凉时间！",
            "能量饮料"
         ],
         "combo_notes": "小春每累计移动4格或经过其他玩家获得1点先机，每使用1张移动道具也获得1点，上限6点。SP可消耗1/2/3点先机追加一个掷骰阶段（每回合首次消耗1点，之后递增，最多3点），每消耗1点回1音韵。牌组塞移动道具，配里绪的位移判定与冬马的移动触发。",
         "roles": [
            "位移"
         ],
         "sp_member": false,
         "image_url": "assets/images/ui2/img_qc47HgvVbP.webp?v=11",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 5.5,
            "synergy": 8,
            "stable": 7,
            "tempo": 7.5,
            "impact": 7.8
         },
         "growth": 0.2,
         "brief": "累计移动4格或经过玩家得先机；移动道具也给；先机可换额外掷骰并回音。",
         "type": "近卫/位移手",
         "rating_version": "v3"
      },
      {
         "name": "小野伊织",
         "avatar_url": "assets/avatars/av_5.jpg",
         "attribute": "理智",
         "passive": "恩典：抽取[馈赠卡]时不会抽到[500$]；每次投掷结果出现时可以在其和2中选择一项作为最终结果。此外，一次性抽取两张卡的场合可以发动，抽一张并回复自身1点音韵值。",
         "sp": "到达[神社]后可以回复自身5点音韵值并抽取一张[馈赠卡]。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 8.1,
         "grade": "A+",
         "archetypes": [
            "破局队",
            "资源运转队"
         ],
         "recommended_with": [
            "里绪(水着)",
            "共鸣者",
            "特制手套",
            "遥控骰子",
            "结晶碎弧"
         ],
         "combo_notes": "伊织抽馈赠卡不会抽到500$；每次投掷结果出现时可在原点数与2之间二选一；一次抽2张的场合可改为抽1并回1音韵。SP到达神社后回5音韵并抽1张馈赠（队员位也生效）。配共鸣者过滤200$、里绪(水着)锁定和声/大吉，奖池更干净。",
         "roles": [
            "功能型"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_xiaoyeyizhi.webp?v=11",
         "sync": 6,
         "_category": "characters",
         "sync_value": 6,
         "dims": {
            "sync": 9,
            "flex": 7,
            "synergy": 7.5,
            "stable": 8.5,
            "tempo": 9,
            "impact": 8.3
         },
         "brief": "抽馈赠过滤500$；投掷可在原点数与2间二选一；到神社回5并抽馈赠。",
         "rating_version": "v3"
      },
      {
         "name": "XHZD",
         "avatar_url": "assets/avatars/av_2.jpg",
         "attribute": "无序",
         "passive": "“这是我的招式”：在游戏开始前可以额外选择一名其他角色的攻击卡加入手卡，自己使用的攻击卡造成的最终伤害+1。此外，那张攻击卡造成伤害时不适用属性克制关系。",
         "sp": "在投掷阶段可以选择使用8面骰，6面骰或4面骰中的一个进行投掷。此外，队伍可以在每名玩家的回合结束阶段支付音律值来回复等同于支付数值2倍的同步值。这个效果即使作为队员编组也会生效。这个效果会与其他队员编组类效果冲突。",
         "roles": [
            "近卫",
            "调度者"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_xhzd.webp?v=11",
         "sync": 6,
         "_category": "characters",
         "sync_value": 6,
         "dims": {
            "sync": 9,
            "flex": 6.5,
            "synergy": 6.5,
            "stable": 8.5,
            "tempo": 9,
            "impact": 8.8
         },
         "score": 7.9,
         "grade": "A+",
         "brief": "开局拿别人攻击卡并让攻击卡终伤+1；投掷自选4/6/8面骰；可音韵换双倍同步。",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "钢筋铁肘",
            "该结束了！",
            "善意面具",
            "遥控骰子",
            "四叶草发卡"
         ],
         "combo_notes": "XHZD开局额外选一名其他角色的攻击卡加入手卡，自己使用的攻击卡最终伤害+1，且那张卡不适用属性克制。SP在投掷阶段可选4/6/8面骰；队伍可在每名玩家回合结束支付音韵，回复等同支付数值2倍的同步（队员位也生效）。配遥控骰子、四叶草发卡控落点。",
         "rating_version": "v3"
      },
      {
         "name": "羽奈(往昔)",
         "avatar_url": "assets/avatars/av_19.jpg?v=1",
         "attribute": "理智",
         "passive": "憧憬的正义：一回合一次，可以在自己或其他玩家回合的主要阶段1来发动以下效果中的一个：①有卡不因使用而被送入墓地时可以发动，调整自己墓地至多两张卡的位置。那之后如果自己墓地有单次种类的卡且那些卡不相邻可以对一名其他玩家造成2点理智属性伤害。②将自己墓地最下方的一张卡以正面朝上的形式放置在牌组最上方。",
         "sp": "自己每有一张公开的卡片都会让全队造成的最终伤害+1。这个效果即使作为队员编组时也会生效。这个效果会与其他队员编组类效果冲突。",
         "roles": [
            "近卫",
            "调度者"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_yunai_wangxi_v2.webp?v=7",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 6.5,
            "synergy": 7.5,
            "stable": 6.5,
            "tempo": 7.5,
            "impact": 8.9
         },
         "score": 7.6,
         "grade": "A",
         "brief": "双方主要阶段1每回合二选一，调整墓地并有条件造成2点理智伤害，或将墓底牌公开置顶。",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "先哲之\"馈赠\"",
            "永奏进行曲",
            "莉莉·缇雅菲洛",
            "怪怪幽灵吊坠"
         ],
         "combo_notes": "双方非使用送墓都可触发调整。自己墓地须至少有一张单次卡且没有两张单次卡相邻才能造成伤害。与正面置顶共用次数。",
         "rating_version": "v3"
      },
      {
         "name": "琉璃(万圣祭)",
         "avatar_url": "assets/avatars/av_15.jpg",
         "attribute": "混沌",
         "passive": "来点喜欢的：琉璃使用费用小于等于3的卡造成的最终伤害+1，如果产生属性克制关系则那次属性克制伤害+1。此外，琉璃可以支付3点同步值来回收自己效果处理区的永续种类的卡。",
         "sp": "一回合一次，当有玩家的卡不因使用而离开其原本所在的区域时可以发动，自己抽一张卡。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "roles": [
            "猎手",
            "破坏者",
            "调度者"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_liuli_wansheng.webp?v=10",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 6.5,
            "synergy": 8,
            "stable": 8.5,
            "tempo": 7.5,
            "impact": 9
         },
         "score": 8,
         "grade": "A+",
         "brief": "≤3费卡终伤+1、属性克制再+1；付3同步回收效果区永续；对手卡离区抽1。",
         "archetypes": [
            "控场队",
            "资源运转队"
         ],
         "recommended_with": [
            "妖刀五月雨",
            "制裁之刃",
            "拿手好戏",
            "镌刻的艺术",
            "惊吓礼盒"
         ],
         "combo_notes": "琉璃使用费用≤3的卡造成最终伤害+1，若产生属性克制则那次克制伤害再+1；还可支付3同步回收自己效果处理区一张永续卡。SP每回合一次，在有玩家的卡不因使用离区时抽1（队员位也生效）。低费混沌攻击卡是主力，配妖刀五月雨、制裁之刃拆场补牌。",
         "rating_version": "v3"
      },
      {
         "name": "宫樱子",
         "avatar_url": "assets/avatars/av_13.jpg",
         "attribute": "混沌",
         "passive": "真是没办法了呢：消耗次数来让下次使用的卡不消耗音韵值（初始获得1次），队伍的同步值降低至20/15/10/5时各获取1次（上限储存2次）。",
         "sp": "队伍属性克制伤害+1，造成大于3点的伤害后回复1点同步值。这个效果即使作为队员编组时也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "妖刀五月雨",
            "Huginn&Muninn",
            "神乐铃",
            "杂鱼！杂鱼！",
            "善意面具"
         ],
         "combo_notes": "樱子开局有1次免费出牌，队伍同步降至20/15/10/5时各再获得1次（最多存2次）。SP让队伍属性克制伤害+1，造成大于3点的伤害后回1同步（队员位也生效）。免费次数留给高费关键卡，先用低费削防/铺场，再用克制伤害收尾。",
         "roles": [
            "输出",
            "辅助"
         ],
         "sync": 5,
         "sp_member": true,
         "image_url": "assets/images/ui2/card_yingzi.webp?v=11",
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 8,
            "synergy": 7,
            "stable": 7,
            "tempo": 7.5,
            "impact": 8.2
         },
         "brief": "免费出牌次数随队伍同步下降获得；SP克制伤害+1，造成>3伤害回1同步。",
         "rating_version": "v3"
      },
      {
         "name": "入间予",
         "avatar_url": "assets/avatars/av_3.jpg",
         "attribute": "无序",
         "passive": "解构与求索：每进行3次投掷后回复自身1点音韵值；予在自己回合的准备阶段结束时可以发动，公开自己的所有手卡，根据数量最多的那种属性（颜色）执行对应效果：1.无序（灰）：本回合的投掷阶段可以额外投掷2次；2.热忱（红）：本回合造成属性伤害后再对相同的目标造成1点判定伤害；3.理智（蓝）：本回合自己使用单次种类的卡后抽一张，然后选手卡或区域内一张卡送入墓地；4.混沌（紫）：回复自己3点音韵值，那之后增加1点队伍攻击力。",
         "sp": "全队造成的判定伤害+1，队伍中每有1名无序属性的成员都会让全队自然回复的音韵值+1。",
         "score": 7.2,
         "grade": "B+",
         "archetypes": [
            "判定伤害队",
            "资源运转队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "钢笔",
            "破损电子设备",
            "秘技！摸头杀",
            "XHZD"
         ],
         "combo_notes": "予的SP在队长位让全队判定伤害+1，并按队伍无序属性成员数增加自然回复音韵。准备阶段结束可公开所有手卡，按数量最多的属性执行：无序额外投掷2次；热忱属性伤害后追1点判定；理智使用单次卡后抽1再弃1；混沌回3音韵并加1队伍攻击。配琉璃、钢笔铺判定源。",
         "roles": [
            "输出",
            "防御",
            "辅助"
         ],
         "sp_member": false,
         "image_url": "assets/images/ui2/card_face_yujianyu.webp?v=12",
         "sync": 4,
         "_category": "characters",
         "sync_value": 4,
         "dims": {
            "sync": 6,
            "flex": 5,
            "synergy": 8.5,
            "stable": 6.5,
            "tempo": 6,
            "impact": 8.5
         },
         "growth": 0.3,
         "brief": "队长位全队判定伤害+1；按无序成员数回音；准备阶段公开手牌决定本回合形态。",
         "rating_version": "v3"
      },
      {
         "name": "予(水着)",
         "avatar_url": "assets/avatars/av_4.jpg",
         "attribute": "理智",
         "passive": "归纳演绎法：队伍使用的无序属性以外的[战术]或[移动]标签的道具卡可以视为理智属性的[移动]标签的道具卡，队伍每使用一张理智属性的卡可以回复1点音韵值；队伍造成的伤害均变为理智属性伤害。",
         "sp": "全队造成的理智属性伤害+1，使用理智属性的[移动]标签的道具卡后可以对一名其他玩家造成一次硬币判定伤害：正面的场合造成2点判定伤害，背面则不造成伤害。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 7.5,
         "grade": "A",
         "archetypes": [
            "位移队",
            "判定伤害队"
         ],
         "recommended_with": [
            "枫(水着)",
            "夏日畅饮时间！",
            "设计师的直尺",
            "能量饮料",
            "侦探放大镜"
         ],
         "combo_notes": "予水着让队伍使用的非无序战术/移动道具视为理智属性移动卡，每使用一张理智卡回1音韵，队伍造成的伤害变为理智属性。SP让全队理智伤害+1；使用理智移动道具后可对一名其他玩家进行一次硬币判定：正面2点判定伤害，背面0（队员位也生效）。配夏日畅饮时间、直尺、能量饮料。",
         "roles": [
            "输出",
            "位移手",
            "辅助"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_ynGbhERmQy.webp?v=10",
         "sync": 4,
         "_category": "characters",
         "sync_value": 4,
         "dims": {
            "sync": 6,
            "flex": 6.5,
            "synergy": 9,
            "stable": 6,
            "tempo": 6,
            "impact": 8.8
         },
         "brief": "非无序战术/移动道具视为理智移动卡；理智卡回1音韵；SP追硬币判定。",
         "rating_version": "v3"
      },
      {
         "name": "雨宫羽奈",
         "avatar_url": "assets/avatars/av_18.jpg",
         "attribute": "理智",
         "passive": "风纪委委员的手段：使用[侵略]标签的道具卡造成伤害时可以追加一段1点的理智属性伤害。使用[移动]标签的道具卡后可以对一名其他玩家造成1点理智属性伤害(这个效果一次行动内只能触发一次)。",
         "sp": "使用[侵略]标签的道具卡造成的最终伤害增加1点。这个效果即使作为队员编组时也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "位移队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "神乐铃",
            "破损电子设备",
            "设计师的直尺",
            "能量饮料",
            "侦探放大镜"
         ],
         "combo_notes": "羽奈使用侵略道具造成伤害时可追加1点理智伤害；使用移动道具后可对一名其他玩家造成1点理智伤害（一次行动一次）。SP让侵略道具最终伤害+1（队员位也生效）。道具位同时铺侵略与移动标签，神乐铃、破损电子设备、直尺、能量饮料都能双线触发。",
         "roles": [
            "输出",
            "位移",
            "辅助"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_WqKZD5V99F.webp?v=11",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 7.5,
            "synergy": 6.5,
            "stable": 9,
            "tempo": 7.5,
            "impact": 8.8
         },
         "brief": "侵略道具造伤追1点理智；移动道具后追1点理智（每行动一次）；SP侵略终伤+1。",
         "rating_version": "v3"
      },
      {
         "name": "宁雨清",
         "avatar_url": "assets/avatars/av_24.jpg",
         "attribute": "理智",
         "passive": "图书管理员的矜持：游戏开始时抽7张卡，从中选5张卡作为初始手卡，那之后将剩余的卡送入墓地；雨清每次抽卡后都会回复自身1点音韵值，每次用效果来把卡加入手卡时可以扣除一名其他玩家1点同步值。",
         "sp": "队伍使用因效果加入手卡的卡时所需要的音韵值-1。这个效果即使作为队员编组时也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 8.2,
         "grade": "A+",
         "archetypes": [
            "资源运转队",
            "控场队"
         ],
         "recommended_with": [
            "查阅",
            "特制手套",
            "魔法清点名单",
            "镌刻的艺术",
            "黑色卡片"
         ],
         "combo_notes": "雨清开局抽7张选5张作初始手卡，其余送墓；每次抽卡回1音韵。每次用效果把卡加入手卡时，可扣一名其他玩家1点同步。SP让队伍使用因效果加入手卡的卡所需音韵-1（队员位也生效）。配特制手套、魔法清点名单、查阅反复检索，形成减费与扣同步。",
         "roles": [
            "资源",
            "控制"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/img_KKuE94JDue.webp?v=12",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "type": "术士/调度者/增益者",
         "dims": {
            "sync": 7.5,
            "flex": 7,
            "synergy": 8.5,
            "stable": 8,
            "tempo": 7.5,
            "impact": 9.2
         },
         "growth": 0.1,
         "brief": "开局抽7选5；每次抽卡回1音韵；效果加手卡扣对手1同步；SP加手卡费用-1。",
         "rating_version": "v3"
      },
      {
         "name": "枫(水着)",
         "avatar_url": "assets/avatars/av_12.jpg?v=2",
         "attribute": "理智",
         "passive": "少女的连续攻势：使用理智属性的卡造成伤害后追加1段1点理智属性伤害，那之后可以前进1-3格。此外，单回合内累计移动了8格的场合可以回收墓地一张[移动]或[战术]标签的道具卡。",
         "sp": "小队中每名成员自然回复的音韵值增加50%（向下），造成的理智属性伤害+1。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 7.2,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "夏日泳圈攻击！",
            "能量饮料",
            "侦探放大镜",
            "设计师的直尺",
            "柔软枕头"
         ],
         "combo_notes": "枫水着使用理智属性卡造成伤害后追加1段1点理智伤害，那之后可前进1-3格；单回合累计移动8格时，可回收墓地一张移动或战术道具。SP让每名队员自然回复音韵+50%（向下），理智伤害+1（队员位也生效）。配夏日泳圈攻击、能量饮料、侦探放大镜刷位移。",
         "roles": [
            "术士",
            "增益者",
            "增幅者"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_feng_shuizhuo.webp?v=10",
         "sync": 4,
         "_category": "characters",
         "sync_value": 4,
         "dims": {
            "sync": 6,
            "flex": 6.5,
            "synergy": 7.5,
            "stable": 7.5,
            "tempo": 6,
            "impact": 8.1
         },
         "brief": "理智卡造伤追1点并前进1-3格；单回合累计8格可回收墓地移动/战术道具。",
         "rating_version": "v3"
      },
      {
         "name": "星奈(水着)",
         "avatar_url": "assets/avatars/av_10.jpg?v=2",
         "attribute": "理智",
         "passive": "戏水：单次移动的位移量大于5格的场合可以对一名其他玩家造成2段1点理智属性伤害。此外，星奈使用的[移动]标签的道具卡因为结算而进入墓地后可以支付4点同步值将其重新加入手卡。",
         "sp": "造成多段伤害时每命中一段可以前进1格，然后回复自身1点音韵值。这个效果即使作为队员编组时也会生效。这个效果会与其他队员编组类效果冲突。",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "能量饮料",
            "清凉时间！",
            "四叶草发卡",
            "设计师的直尺",
            "侦探放大镜"
         ],
         "combo_notes": "星奈单次移动位移>5格时，可对一名其他玩家造成2段1点理智伤害；她使用的移动道具因结算进墓后，可支付4同步将其加入手卡。SP造成多段伤害时每命中一段前进1格并回1音韵（队员位也生效）。能量饮料、四叶草发卡是最稳的开门手段，清凉时间！自带多段。",
         "roles": [
            "猎手",
            "位移手",
            "突破手"
         ],
         "sync": 5,
         "sp_member": true,
         "image_url": "assets/images/ui2/card_xingnai_shuizhuo_v2.webp?v=10",
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 5.5,
            "synergy": 8.5,
            "stable": 6.5,
            "tempo": 7.5,
            "impact": 8.7
         },
         "brief": "单次移动>5格造2段1点理智；移动道具进墓可付4同步回手；SP多段命中前移回音。",
         "rating_version": "v3"
      },
      {
         "name": "里绪(水着)",
         "avatar_url": "assets/avatars/av_23.jpg?v=3",
         "attribute": "热忱",
         "passive": "令人羡慕的运气！：首次抽取[馈赠卡]时必定抽中[和声]，首次到达[神社]时必定抽中[大吉]（这两个效果只会生效其中1个）。此外，里绪在抽取[馈赠卡]时可以随机剔除奖池中的2张卡。",
         "sp": "首次投掷后可以回复与骰子点数相同的音韵值；首次移动后还能再抽2张卡。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "破局队",
            "资源运转队"
         ],
         "recommended_with": [
            "小野伊织",
            "共鸣者",
            "遥控骰子",
            "特制手套",
            "狩猎之少女"
         ],
         "combo_notes": "里绪水着首次抽馈赠必中和声、首次到神社必中大吉，两者只生效一条；抽馈赠时可随机剔除奖池2张。SP首次投掷后回与骰点相同的音韵，首次移动后再抽2张（队员位也生效）。配小野伊织过滤500$、共鸣者过滤200$，奖池更干净；狩猎之少女位移>6格也能抽馈赠。",
         "roles": [
            "近卫",
            "调度者",
            "增益者"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_lixu_shuizhuo.webp?v=11",
         "sync": 5,
         "_category": "characters",
         "sync_value": 5,
         "dims": {
            "sync": 7.5,
            "flex": 8,
            "synergy": 7,
            "stable": 8,
            "tempo": 7.5,
            "impact": 8.4
         },
         "brief": "首次馈赠必中和声/首次神社必中大吉（只生效一条）；馈赠奖池随机剔除2张。",
         "rating_version": "v3"
      },
      {
         "name": "里绪（万圣祭）",
         "avatar_url": "assets/avatars/av_28.jpg",
         "attribute": "热忱",
         "passive": "·不给糖就捣蛋！：①一回合一次，自己的手卡因为献祭而被送入墓地时可以发动，对一名玩家造成1点热忱属性伤害。②一轮可以发动一次，在其他玩家回合也能发动，选一名玩家强制进行一次献祭动作（没有手卡无法进行献祭时可以改为选效果处理区的一张卡献祭，否则受到1点热忱属性伤害）。③一局游戏只能发动一次，自己回合的主要阶段1才能发动，选自己队伍的两张角色卡交换位置。",
         "sp": "每回合首次献祭后可以发动，把牌组最上方一张卡送入墓地。这个效果即使作为队员编组也会生效。这个效果会与其他队员的编组类效果冲突。",
         "roles": [
            "近卫",
            "调遣者",
            "增益者"
         ],
         "sp_member": true,
         "image_url": "assets/images/ui2/card_face_lixu_wansheng.webp?v=4",
         "sync": 4,
         "_category": "characters",
         "sync_value": 4,
         "brief": "献祭联动：己方献祭打1热忱、对手回合强制献祭、首次献祭后磨牌；一局一次换位。",
         "combo_notes": "里绪万圣祭每回合一次，自己手卡因献祭送墓时可对一名玩家造成1点热忱伤害；一轮一次，在其他玩家回合也能强制一名玩家献祭（无手卡则献祭效果区卡，否则受1点热忱）；一局一次，自己主要阶段1可交换队伍两张角色卡位置。SP每回合首次献祭后把牌组顶一张送墓（队员位也生效）。"
      }
   ],
   "attack_cards": [
      {
         "name": "闲暇时光",
         "character": "冬马",
         "cost": 4,
         "attribute": "无序",
         "type": "疗愈",
         "effect": "立即回复自身4点同步值并抽一张，之后每回合回复2点同步值（持续3回合）。",
         "sp": "自身同步值低于3的场合使用回复量提升50%（向下）。",
         "score": 6.9,
         "grade": "B+",
         "baseDamage": 0,
         "segments": 0,
         "damageType": "特殊",
         "scaling": "立即回4同步，之后每回合回2同步(3回合)",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "镌刻的艺术",
            "妖刀五月雨",
            "血之佑戒·红泪拉克莎",
            "琉璃(万圣祭)",
            "黑色卡片"
         ],
         "combo_notes": "冬马的同步加油站：4费回4同步抽1、之后3回合每回合回2，SP在同步低于3时回复量再+50%，它不打伤害，价值全在喂同步消耗件。镌刻的艺术每回合支付4同步换2音韵并给队伍+1攻击，妖刀五月雨吃3同步换破坏或抽卡，开销全由它填回。队员配琉璃(万圣祭)与黑色卡片补手牌。",
         "image_url": "assets/images/ui2/img_iUyI2lzUe6.webp?v=12",
         "character_full": "现实间冬马",
         "attack_range": "无（治疗卡）",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 7,
            "flex": 6.5,
            "synergy": 6,
            "stable": 8,
            "tempo": 7,
            "impact": 7.3
         },
         "brief": "续航极稳的同步加油站，B级但专用性强",
         "rating_version": "v3"
      },
      {
         "name": "得分！",
         "character": "枫",
         "cost": 3,
         "attribute": "混沌",
         "type": "侵略",
         "effect": "是妹妹的专属特权哦！\n提升自身2点防御值(持续2次行动)，然后对自身前后3格内的一名其他玩家造成1点混沌属性伤害。那之后对手除非将一张混沌属性的卡送入墓地（视为一次献祭），否则将再次受到2点混沌属性伤害。",
         "score": 7.3,
         "grade": "B+",
         "baseDamage": 2,
         "segments": 1,
         "damageType": "普通",
         "scaling": "对手不献祭则追加2点混沌伤害",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "鼓舞",
            "巧匠之手",
            "黑色卡片",
            "木原光太郎",
            "宫樱子"
         ],
         "combo_notes": "先打鼓舞（混沌[增益]，用后费用-1）触发枫的队长被动：抽1馈赠再抽1，异色送墓当一次献祭并回2音韵，再打得分！对手要么交一张混沌卡进墓，要么先吃1点、再吃2点混沌。木原光太郎给献祭次数+1，宫樱子编组SP队伍攻击+2让两段各+1。",
         "image_url": "assets/images/ui2/img_lYL7RgQUOC.webp?v=13",
         "character_full": "入间枫",
         "attack_range": "前后4格内一名玩家",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 7,
            "flex": 6.5,
            "synergy": 7,
            "stable": 7.5,
            "tempo": 7,
            "impact": 8
         },
         "brief": "3费最多3点混沌伤害（1点+献祭否则2点），献祭体系侵略件。",
         "rating_version": "v3"
      },
      {
         "name": "对弈",
         "character": "光太郎",
         "cost": 2,
         "attribute": "无序",
         "type": "侵略",
         "effect": "对同一行内的一名其他玩家发起一次[决斗]。",
         "sp": "决斗双方各出示一张卡，根据卡片属性（颜色）决定胜负（适用属性克制关系），胜者对败者造成3点伤害，伤害属性与胜出的卡属性一致。分出胜负后，双方将出示的卡送入墓地。",
         "score": 6.6,
         "grade": "B",
         "baseDamage": 3,
         "segments": 1,
         "damageType": "特殊",
         "scaling": "决斗机制，双方轮流攻击直到一方同步≤0",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "集中",
            "黑色卡片",
            "现实间冬马",
            "琉璃(万圣祭)",
            "羽奈(往昔)"
         ],
         "combo_notes": "2费发起决斗：双方各亮一张卡比属性克制（无序克理智、理智克热忱、混沌被所有属性克），胜方打3点，两张卡一起进墓——这是不因使用入墓，冬马当队长时SP会因此对卡的持有者补4点无序伤害。光太郎当队长则靠千金之势把丢掉的卡补回来（初始手牌+1、每回合多抽1）。",
         "image_url": "assets/images/ui2/img_2b1PUt19RN.webp?v=12",
         "character_full": "木原光太郎",
         "attack_range": "同一行内一名玩家",
         "range_adjustment": 0.15,
         "_category": "attack_cards",
         "dims": {
            "cost": 5.8,
            "flex": 7.5,
            "synergy": 6.5,
            "stable": 5.5,
            "tempo": 5.8,
            "impact": 7.2
         },
         "brief": "2费赌属性克制的决斗卡，波动大但送墓可做文章",
         "rating_version": "v3"
      },
      {
         "name": "放轻松些",
         "character": "惠",
         "cost": 1,
         "attribute": "理智",
         "type": "侵略",
         "effect": "对自身前后3格内的一名其他玩家造成2点理智属性伤害，那之后自己回复1点音韵值。",
         "sp": "造成的伤害和回复的音韵值将在Lv4/LV7/LV10(Max)提升至2,2/3,2/4,3。",
         "score": 7.8,
         "grade": "A",
         "baseDamage": 2,
         "segments": 1,
         "damageType": "普通",
         "scaling": "造成伤害后回自身1音韵",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "侦探放大镜",
            "20面骰",
            "音叉",
            "共鸣",
            "特制手套"
         ],
         "combo_notes": "1费打2点理智再回1音韵，Lv10是1费4点伤害回3音韵，是惠音韵值序列发动机里最便宜的一环。被动要连用3张牌看音韵值增减：放轻松些(1)→音叉(2)→特制手套(3)递增触发乐曲α（回4音韵抽1），三张同费（加侦探放大镜、20面骰）则触发乐曲δ（献祭次数+1并补4点理智伤害）。",
         "image_url": "assets/images/ui2/card_fang_qingsongxie.webp?v=12",
         "character_full": "松山惠",
         "attack_range": "前后3格内一名玩家",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 8.5,
            "flex": 7,
            "synergy": 6.5,
            "stable": 8.5,
            "tempo": 8.5,
            "impact": 8.4
         },
         "growth": 0.2,
         "brief": "1费高效poke，成长后回本，乐曲序列最低价",
         "rating_version": "v3"
      },
      {
         "name": "横扫之刃",
         "character": "结衣",
         "cost": 3,
         "attribute": "热忱",
         "type": "侵略",
         "effect": "对最远距离自身3格的一名其他玩家造成1点热忱属性伤害，然后身后2格以内的玩家造成1点热忱属性伤害。",
         "sp": "目标离自己越近伤害越高（每靠近1格伤害+1）。",
         "score": 7.1,
         "grade": "B+",
         "baseDamage": 1,
         "segments": 2,
         "damageType": "普通",
         "scaling": "两段独立伤害，目标越近每段伤害+1",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "能量饮料",
            "柔软枕头",
            "小仓霞",
            "琉璃(水着)",
            "宫樱子"
         ],
         "combo_notes": "结衣的编组SP给每段热忱伤害+1并无视1点防御，这张卡还按距离加伤、每靠近1格再+1，用法就是贴脸打。先用柔软枕头（回3同步+前进3格）或能量饮料（位移×2）挪进人堆，再连打最远3格与身后2格，三人局一回合白赚三段。队员琉璃(水着)、宫樱子抬队伍攻击，小仓霞的编组SP免判定挪位。",
         "image_url": "assets/images/ui2/img_TCWVHjtq0i.webp?v=12",
         "character_full": "小野结衣",
         "attack_range": "前方最远3格+身后2格",
         "range_adjustment": -0.1,
         "_category": "attack_cards",
         "dims": {
            "cost": 6.5,
            "flex": 7,
            "synergy": 6,
            "stable": 8.5,
            "tempo": 6.5,
            "impact": 7.9
         },
         "brief": "3费多段热忱poke，越贴脸越痛，稳定但吃站位",
         "rating_version": "v3"
      },
      {
         "name": "休息时间！",
         "character": "葵",
         "cost": 2,
         "attribute": "无序",
         "type": "投掷",
         "effect": "对同一行内的一名其他玩家使用，其扣除2点同步值并获得[神醉]。[神醉]：下一次投掷的点数减半。",
         "sp": "对入间予使用时双方都可以获得1点引导核心。",
         "score": 7,
         "grade": "B+",
         "baseDamage": 0,
         "segments": 0,
         "damageType": "特殊",
         "scaling": "扣2同步并施加神醉(下次投掷点数减半)",
         "archetypes": [
            "控场队"
         ],
         "recommended_with": [
            "打起精神来！",
            "入间予",
            "碰碰冰茶",
            "20面骰",
            "遥控骰子"
         ],
         "combo_notes": "2费扣对手2点同步再挂[神醉]（下次投掷点数减半），废掉他一轮的位移与判定伤害。配合打起精神来！给自己追加掷骰阶段，一回合投第二次时触发葵的队长被动福音雅颂，从墓地捡回一张单次道具并回2音韵，目标换成入间予则双方各拿1点引导核心。队员再带碰碰冰茶与20面骰补投掷控制。",
         "image_url": "assets/images/ui2/img_8j1QiILJvu.webp?v=12",
         "character_full": "小野葵",
         "attack_range": "同一行内一名玩家",
         "range_adjustment": 0.15,
         "_category": "attack_cards",
         "dims": {
            "cost": 6.5,
            "flex": 6.5,
            "synergy": 7,
            "stable": 7.5,
            "tempo": 6.5,
            "impact": 7.6
         },
         "brief": "2费扣同步+削骰控制，投掷型控场件",
         "rating_version": "v3"
      },
      {
         "name": "最佳化",
         "character": "里尔亚斯",
         "cost": 3,
         "attribute": "混沌",
         "type": "增益",
         "effect": "里尔亚斯调用攻击权限，提升自身攻击力。这张卡在规则上也当作[侵略]标签的卡使用。扣除自身4点同步值发动，直到当前阶段结束前提升自身100%的攻击力(不可叠加)。",
         "tags": [
            "侵略"
         ],
         "sp": "把墓地的这张卡移出游戏才能发动，提升自身1点攻击力，那之后可以对1名玩家造成1点混沌属性伤害。",
         "score": 7.9,
         "grade": "A+",
         "baseDamage": 0,
         "segments": 1,
         "damageType": "无",
         "scaling": "仅提升自身攻击力（卡面已去掉造伤段）",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "Huginn&Muninn",
            "镌刻的艺术",
            "宫樱子",
            "超频",
            "狼牙鹰爪"
         ],
         "combo_notes": "扣4点同步换100%攻击力提升（攻击力每2点才+1伤害，专喂多段卡），规则上还算[侵略]卡，Huginn&Muninn、镌刻的艺术、狼牙鹰爪都能从墓地把它捡回来再开一次。宫樱子当队员给队伍攻击+2并让你造成伤害后回1同步，正好补这4点开销，超频再扣1同步补50%暴伤。",
         "image_url": "assets/images/ui2/card_a_lieriyasi.webp?v=11",
         "character_full": "里尔亚斯·斯塔芙莉娅斯特",
         "attack_range": "前后4格内一名玩家",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 7.5,
            "flex": 6,
            "synergy": 8.6,
            "stable": 6.5,
            "tempo": 7.5,
            "impact": 9.2
         },
         "brief": "扣同步换100%攻击的侵略增伤件，协同高、稳定性一般",
         "rating_version": "v3"
      },
      {
         "name": "钢筋铁肘",
         "character": "里绪",
         "cost": 3,
         "attribute": "热忱",
         "type": "侵略",
         "effect": "向前方快速移动5格，之后可以对自身前后3格以内的一名其他玩家造成3点热忱属性伤害，此攻击具有贯穿效果。贯穿：成功破盾后仍旧给予其多出的伤害。",
         "sp": "造成的伤害将在角色等级达到Lv4/Lv7/Lv10(Max)时变为3/4/5点。",
         "score": 7.5,
         "grade": "A",
         "baseDamage": 3,
         "segments": 1,
         "damageType": "普通",
         "scaling": "向前移动5格后攻击，具有贯穿(破盾后多余伤害生效)",
         "archetypes": [
            "位移队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "认真起来了！",
            "设计师的直尺",
            "能量饮料",
            "小野结衣"
         ],
         "combo_notes": "快速移动5格再打3点热忱，贯穿让破盾溢出伤害照给，Lv10升到5点。钩子是里绪的位移计数：单回合累计移动7格就能付1音韵补一次四面骰判定伤害，钢筋铁肘(5格)接认真起来了！(3格)刚好过门槛。队员小野结衣给这段热忱+1并无视1点防御，能量饮料把位移翻倍。",
         "image_url": "assets/images/ui2/img_uVrQLrUbyb.webp?v=12",
         "character_full": "现实间里绪",
         "attack_range": "前移5格后前后3格内一名玩家",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 7.5,
            "flex": 7,
            "synergy": 7,
            "stable": 7,
            "tempo": 7.5,
            "impact": 8.2
         },
         "growth": 0.3,
         "brief": "3费位移+贯穿重击，凑满8格还能触发里绪判定",
         "rating_version": "v3"
      },
      {
         "name": "安静些",
         "character": "莉莉",
         "cost": 3,
         "attribute": "无序",
         "type": "侵略",
         "effect": "对全图范围内的一名其他玩家使用，对其造成2点无序属性伤害。那之后检查其手牌，若其中有攻击卡的场合则将那张攻击卡送入墓地并对其施加1轮的[缴械]。",
         "sp": "[缴械]：持续期间内不可打出带有[侵略]标签的卡。",
         "score": 7.4,
         "grade": "A",
         "baseDamage": 2,
         "segments": 1,
         "damageType": "普通",
         "scaling": "全图范围，命中后若目标手牌有攻击卡则送墓并缴械1轮",
         "archetypes": [
            "控场队"
         ],
         "recommended_with": [
            "搜查令",
            "惊吓礼盒",
            "永奏进行曲",
            "妖刀五月雨",
            "制裁之刃"
         ],
         "combo_notes": "全图不限站位打2点无序，然后翻对手手牌把一张攻击卡送墓并挂1轮[缴械]（期间他所有[侵略]卡都打不出）。一套卡组只有4张攻击/技能卡，等于砍掉他四分之一输出，之后接搜查令与惊吓礼盒（破坏手卡并按移出数补无序伤害）就是完整控手链。对手进墓的卡还能喂永奏进行曲。",
         "image_url": "assets/images/ui2/img_yDHF6JTmH5.webp?v=10",
         "character_full": "莉莉·缇雅菲洛",
         "attack_range": "全图范围内一名玩家",
         "range_adjustment": 0.3,
         "_category": "attack_cards",
         "dims": {
            "cost": 7.2,
            "flex": 7.5,
            "synergy": 7,
            "stable": 7,
            "tempo": 7.2,
            "impact": 7.9
         },
         "brief": "全图打点兼拔攻击卡+缴械，控场队核心件",
         "rating_version": "v3"
      },
      {
         "name": "人格修正拳！",
         "character": "琉璃",
         "cost": 3,
         "attribute": "混沌",
         "type": "侵略",
         "effect": "（可以向前移动3格）对自身前后4格范围内的一名其他玩家造成一次四面骰判定伤害，命中且造成4点以上伤害时可以随机打落其一张手卡。打落：受击者将被打落的卡送入墓地并且失去2点音韵值。",
         "sp": "自己受到伤害时可以将墓地的这张卡移出游戏来抵消那次伤害。",
         "score": 7.3,
         "grade": "B+",
         "baseDamage": 2.5,
         "segments": 1,
         "damageType": "判定",
         "scaling": "4面骰判定伤害，造4点以上伤害时打落1张手卡",
         "archetypes": [
            "判定伤害队"
         ],
         "recommended_with": [
            "破损电子设备",
            "蓝宝之杖·命",
            "钢笔",
            "现实间里绪",
            "极夜君王之冕"
         ],
         "combo_notes": "3费可先前进3格，再对前后4格内一名玩家打一次四面骰判定，4点以上就打落其一张手卡并让他丢2点音韵。所以要堆判定加成：队员现实间里绪的编组SP给全队判定+1，把四面骰抬成2-5，打落命中率翻倍。破损电子设备与钢笔（判定+1、费用-1）拼出低费判定连打，墓地这张卡还能顶一次伤害。",
         "image_url": "assets/images/ui2/img_rytBHz0SiP.webp?v=13",
         "character_full": "小沙香琉璃",
         "attack_range": "前后4格内一名玩家",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 7,
            "flex": 7,
            "synergy": 6.8,
            "stable": 5.5,
            "tempo": 7,
            "impact": 8.7
         },
         "brief": "四面骰判定+打落手卡，攻防一体但吃骰运",
         "rating_version": "v3"
      },
      {
         "name": "夏日海滩踢击",
         "character": "琉璃(水着)",
         "cost": 3,
         "attribute": "热忱",
         "type": "移动",
         "effect": "对自身前方6格范围内的所有其他玩家造成一次四面骰判定伤害，那之后可以前进3格。",
         "sp": "命中且累计造成了4点以上伤害的场合后可以回复2点音韵值。",
         "score": 7.1,
         "grade": "B+",
         "baseDamage": 2.5,
         "segments": 1,
         "damageType": "判定",
         "scaling": "4面骰判定伤害，前方6格全体，之后前进3格",
         "archetypes": [
            "判定伤害队",
            "位移队"
         ],
         "recommended_with": [
            "比翼恋理",
            "现实间里绪",
            "小沙香琉璃",
            "蓝宝之杖·命",
            "破损电子设备"
         ],
         "combo_notes": "前方6格全体吃一次四面骰判定，再前进3格贴进人堆，累计4点以上回2音韵。核心是先堆判定伤害：队员现实间里绪给全队判定+1，小沙香琉璃在打出最大判定后让你抽1回2音韵，钢笔再加1，四面骰成2-5的AOE。队长琉璃(水着)用比翼恋理铺前后4格领域（判定+2）再踩进去开这一脚。",
         "image_url": "assets/images/ui2/img_9FUfMuUIbJ.webp?v=11",
         "character_full": "琉璃(水着)",
         "attack_range": "前方6格内所有玩家(AOE)",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 7.5,
            "flex": 5.8,
            "synergy": 6.5,
            "stable": 6,
            "tempo": 7.5,
            "impact": 8.2
         },
         "brief": "3费AOE判定伤害+前进3格，判定队清场件",
         "rating_version": "v3"
      },
      {
         "name": "谢幕",
         "character": "露璐缇雅",
         "cost": 2,
         "attribute": "理智",
         "type": "移动",
         "effect": "后退4格，那之后驱散自身所有负面效果（在受到负面效果时也能发动）。",
         "sp": "如果在后退过程中触碰到其他玩家的场合还能对其造成1次四面骰判定伤害，如果目标正好与自己位于同一个格子上则改为造成1次六面骰判定伤害。",
         "score": 7,
         "grade": "B+",
         "baseDamage": 2.5,
         "segments": 1,
         "damageType": "判定",
         "scaling": "后退4格并驱散自身所有负面效果",
         "archetypes": [
            "位移队",
            "判定伤害队"
         ],
         "recommended_with": [
            "镇定药片",
            "遥控骰子",
            "四叶草发卡",
            "破损电子设备",
            "侦探放大镜"
         ],
         "combo_notes": "2费后退4格并驱散自身所有负面与附加效果（挨打时也能从手牌发动），是最便宜的解控兼走位。它和队长被动别眨眼共用一条2费曲线：先打镇定药片或遥控骰子，再打谢幕时费用与上一张相同，攻击+1并回1音韵，触发三次还能拆对手一张手卡。配四叶草发卡（追加3格）更容易落到对手同格吃六面骰判定。",
         "image_url": "assets/images/ui2/img_P9z9TVKULK.webp?v=9",
         "character_full": "露璐缇雅·爱德华",
         "attack_range": "后退4格过程中触碰玩家",
         "range_adjustment": -0.05,
         "_category": "attack_cards",
         "dims": {
            "cost": 6.5,
            "flex": 7.8,
            "synergy": 6,
            "stable": 7.5,
            "tempo": 6.5,
            "impact": 7.5
         },
         "brief": "2费位移+全驱散，还能接六面骰判定的低价解",
         "rating_version": "v3"
      },
      {
         "name": "该结束了！",
         "character": "霞",
         "cost": 5,
         "attribute": "热忱",
         "type": "侵略",
         "effect": "对同一行的一名其他玩家使用，对其造成足以击碎其当前护盾的伤害。",
         "sp": "对没有护盾的单位固定造成5点伤害。",
         "score": 6.8,
         "grade": "B",
         "baseDamage": 5,
         "segments": 1,
         "damageType": "普通",
         "scaling": "伤害=目标当前护盾值(足以击碎护盾)",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "小野结衣",
            "红宝之杖·运",
            "杂鱼！杂鱼！",
            "宫樱子",
            "琉璃(水着)"
         ],
         "combo_notes": "打没护盾的目标固定5点，所以用法是先剥盾再补刀：宫樱子当队员给队伍攻击+2、克制+1，小野结衣再给热忱卡+1伤害并无视1点防御，落下来就是6-7点。对有护盾的目标则专门拆盾，拆完接红宝之杖·运（付多少音韵就打多少热忱伤害）；杂鱼！杂鱼！先降3点防御。",
         "image_url": "assets/images/ui2/img_rVfi2yisPj.webp?v=13",
         "character_full": "小仓霞",
         "attack_range": "同一行内一名玩家",
         "range_adjustment": 0.15,
         "_category": "attack_cards",
         "dims": {
            "cost": 6.2,
            "flex": 5.5,
            "synergy": 6.5,
            "stable": 6.5,
            "tempo": 6.2,
            "impact": 8.3
         },
         "brief": "5费破盾或固定5点热忱重击，费用效率偏慢",
         "rating_version": "v3"
      },
      {
         "name": "案件还原",
         "character": "小春",
         "cost": 3,
         "attribute": "热忱",
         "type": "丰沛",
         "effect": "回收上一张使用的卡牌。",
         "sp": "如果被回收的卡标签为[侵略]还能对一名其他玩家造成2点热忱属性伤害。",
         "score": 7.7,
         "grade": "A",
         "baseDamage": 2,
         "segments": 1,
         "damageType": "普通",
         "scaling": "回收上一张使用的卡牌",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "神乐铃",
            "红宝之杖·运",
            "柔软枕头",
            "这不是逃跑！",
            "侦探放大镜"
         ],
         "combo_notes": "3费把上一张用过的卡整张捡回手，若回收的是[侵略]卡还多打2点热忱，所以前一手得刻意下侵略牌。最顺手的是神乐铃（1费热忱侵略，每进一次墓下次伤害+1）：打神乐铃→案件还原捡回它并补2点热忱→再打神乐铃。红宝之杖·运付7音韵以上让下次伤害+20%，反复回收叠加后第6次直接秒杀。",
         "image_url": "assets/images/ui2/img_RhBCWqW0x2.webp?v=13",
         "character_full": "椎名小春",
         "attack_range": "SP：一名玩家（无距离限制）",
         "range_adjustment": 0.1,
         "_category": "attack_cards",
         "dims": {
            "cost": 7,
            "flex": 7,
            "synergy": 8.5,
            "stable": 6.5,
            "tempo": 7,
            "impact": 8.4
         },
         "brief": "3费回收上一张，侵略回收还附2点伤害",
         "rating_version": "v3"
      },
      {
         "name": "祛祟",
         "character": "伊织",
         "cost": 1,
         "attribute": "理智",
         "type": "驱散",
         "effect": "驱散一名玩家的所有负面效果以及附加的效果（在受到负面效果时也能发动）并选一名其他玩家适用效果：失去1点同步值。",
         "sp": "",
         "score": 7.6,
         "grade": "A",
         "baseDamage": 0,
         "segments": 0,
         "damageType": "特殊",
         "scaling": "驱散自身负面，选一名玩家失去1同步",
         "archetypes": [
            "控场队",
            "破局队"
         ],
         "recommended_with": [
            "结晶碎弧",
            "搜查令",
            "遥控骰子",
            "特制手套",
            "里绪(水着)"
         ],
         "combo_notes": "1费驱散一名玩家的所有负面与附加效果，并让另一名玩家失去1点同步值：既解自家的[神醉]、[缴械]，也能扒掉对手的弱点分析、鼓舞这类附加效果，是少见的双向解法。同步压制接结晶碎弧（伤害前扣目标5点同步）与搜查令，里绪(水着)当队员时首次移动抽2张正好触发伊织的恩典。",
         "image_url": "assets/images/ui2/img_CEYwyNKafJ.webp?v=13",
         "character_full": "小野伊织",
         "attack_range": "无（驱散卡）",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 8,
            "flex": 7.5,
            "synergy": 7,
            "stable": 8,
            "tempo": 8,
            "impact": 7.5
         },
         "brief": "1费双向驱散+扣同步，费用效率极高的解法卡",
         "rating_version": "v3"
      },
      {
         "name": "杂鱼！杂鱼！",
         "character": "樱子",
         "cost": 2,
         "attribute": "混沌",
         "type": "侵略",
         "effect": "对全图范围内的一名其他玩家使用，降低其1点防御值（直到本回合结束）。",
         "sp": "只要这张卡在墓地，防御值为负数的玩家受到的最终伤害+1。",
         "score": 7.8,
         "grade": "A",
         "baseDamage": 0,
         "segments": 0,
         "damageType": "特殊",
         "scaling": "全图范围降低目标1点防御(直到回合结束)",
         "archetypes": [
            "快攻侵略队",
            "判定伤害队"
         ],
         "recommended_with": [
            "宫樱子",
            "夏日泳圈攻击！",
            "清凉时间！",
            "水枪攻击！",
            "神乐铃"
         ],
         "combo_notes": "樱子的专属携带卡，2费全图降1防。防御一旦被打成负数，墓地里这张卡的SP就让后续每一段伤害都+1，所以它必须先手、多段卡后手：夏日泳圈攻击！每次穿透2伤变3伤，清凉时间！的判定段与理智段各+1，水枪攻击！同行AOE段段加码，神乐铃这种1点小伤害直接被顶成2点。",
         "image_url": "assets/images/ui2/img_c56HyLkQLO.webp?v=13",
         "character_full": "宫樱子",
         "attack_range": "全图范围内一名玩家",
         "range_adjustment": 0.3,
         "_category": "attack_cards",
         "dims": {
            "cost": 7.5,
            "flex": 7.8,
            "synergy": 7.5,
            "stable": 7.8,
            "tempo": 7.5,
            "impact": 8.4
         },
         "brief": "两费全图降1防，负防后每段伤害+1，侵略队开线破防件。",
         "rating_version": "v3"
      },
      {
         "name": "秘技！摸头杀",
         "character": "予",
         "cost": 2,
         "attribute": "无序",
         "type": "侵略",
         "effect": "对同一行内的一名其他玩家造成1点无序属性伤害，并且附加一次4面骰判定伤害。",
         "sp": "若目标包含枫则基础伤害提升至2点。",
         "score": 7.6,
         "grade": "A",
         "baseDamage": 3.5,
         "segments": 1,
         "damageType": "判定",
         "scaling": "1点无序伤害+4面骰判定伤害(平均2.5)",
         "archetypes": [
            "判定伤害队"
         ],
         "recommended_with": [
            "入间予",
            "现实间里绪",
            "小沙香琉璃",
            "钢笔",
            "蓝宝之杖·命",
            "破损电子设备"
         ],
         "combo_notes": "予的专属携带卡，2费1点无序加一次4面骰判定。判定那段吃增伤：予当队长时SP全队判定+1，现实间里绪判定+1（队员位也生效），小沙香琉璃每段判定回1音韵、累计后全队判定再+1。再配钢笔（判定+1、攻击卡减费），蓝宝之杖·命与破损电子设备各补一段判定；目标是枫时基础才变2点。",
         "image_url": "assets/images/ui2/img_5EzxBXInfH.webp?v=12",
         "character_full": "入间予",
         "attack_range": "同一行内一名玩家",
         "range_adjustment": 0.15,
         "_category": "attack_cards",
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 7.5,
            "stable": 6.5,
            "tempo": 8,
            "impact": 8
         },
         "brief": "两费1点无序加4面骰判定，判定增伤吃满，稳定性看骰子。",
         "rating_version": "v3"
      },
      {
         "name": "水枪攻击！",
         "character": "予(水着)",
         "cost": 2,
         "attribute": "理智",
         "type": "侵略",
         "effect": "对同一行的所有玩家造成2点理智属性伤害。（这张卡可以额外消耗音韵值打出，每额外消耗1点音韵值来增加1点理智属性伤害，最多额外消耗3点）",
         "sp": "受到伤害的玩家下一次使用的卡所需要的音韵值+1。",
         "score": 8.1,
         "grade": "A+",
         "baseDamage": 2,
         "segments": 1,
         "damageType": "普通",
         "scaling": "可额外消耗音韵+1伤害(最多+3)",
         "archetypes": [
            "快攻侵略队",
            "控场队"
         ],
         "recommended_with": [
            "予(水着)",
            "枫(水着)",
            "松山惠",
            "露璐缇雅·爱德华",
            "血之佑戒·红泪拉克莎"
         ],
         "combo_notes": "予(水着)的专属携带卡，2费扫同行全体2点理智，多掏3音韵顶到5点。供费靠予(水着)每张理智卡回1音韵、枫(水着)自然回复+50%、血之佑戒·红泪拉克莎上限+2；夹在两张2费卡间触发露璐缇雅同费回音韵。松山惠把2费当递增旋律起点触发乐曲α。中招者下一张卡多付1音韵。",
         "image_url": "assets/images/ui2/img_d3Z599tJ4l.webp?v=11",
         "character_full": "予(水着)",
         "attack_range": "同一行所有玩家(AOE)",
         "range_adjustment": 0.25,
         "_category": "attack_cards",
         "dims": {
            "cost": 7.8,
            "flex": 7,
            "synergy": 8.5,
            "stable": 7.5,
            "tempo": 7.8,
            "impact": 8.9
         },
         "brief": "两费同行AOE可加音韵砸到5点，顺手卡对手下一张费用。",
         "rating_version": "v3"
      },
      {
         "name": "正义风纪委员飞踢",
         "character": "羽奈",
         "cost": 3,
         "attribute": "理智",
         "type": "移动",
         "effect": "前进/后退3-6格，那之后可以对和自身处于同一个格子上的其他玩家造成2点理智属性伤害并将其击退4格。",
         "sp": "[击退]：因击退而到达的格子无法触发其效果。",
         "score": 6.7,
         "grade": "B",
         "baseDamage": 2,
         "segments": 1,
         "damageType": "普通",
         "scaling": "前进/后退3-6格，同格造2伤害并击退4格",
         "archetypes": [
            "位移队",
            "控场队"
         ],
         "recommended_with": [
            "予(水着)",
            "枫(水着)",
            "拦路者",
            "猎手爪链",
            "侦探放大镜"
         ],
         "combo_notes": "雨宫羽奈专属卡，3费移3-6格，与同格对手贴脸打2点理智再击退4格，落点不触发格子效果。想贴到人得先控位：拦路者把路障丢在对手必经格，强行把其终点改成路障格；猎手爪链打断对方移动后自己再前压3格，侦探放大镜调±2格把距离卡进3-6。伤害端吃予(水着)、枫(水着)各+1理智。",
         "image_url": "assets/images/ui2/img_6u1ljvBnvy.webp?v=12",
         "character_full": "雨宫羽奈",
         "attack_range": "同格玩家",
         "range_adjustment": -0.25,
         "_category": "attack_cards",
         "dims": {
            "cost": 6,
            "flex": 6,
            "synergy": 6.5,
            "stable": 6.8,
            "tempo": 6,
            "impact": 7.6
         },
         "brief": "三费移3-6格同格踢2点并击退4格，性能中规中矩。",
         "rating_version": "v3"
      },
      {
         "name": "你呀你呀",
         "character": "雨清",
         "cost": 2,
         "attribute": "理智",
         "type": "增益",
         "effect": "对一名玩家使用，其提升1点防御值并且下一次的攻击无视3点护盾。",
         "sp": "队伍中的[增益者][增幅者]角色合计为2名以上时提升的防御值改为2点。",
         "score": 7.1,
         "grade": "B+",
         "baseDamage": 0,
         "segments": 0,
         "damageType": "特殊",
         "scaling": "目标+1防御且下次攻击无视3护盾",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "宁雨清",
            "松山惠",
            "入间枫",
            "琉璃(水着)",
            "红宝之杖·运",
            "钢筋铁肘"
         ],
         "combo_notes": "宁雨清专属卡，2费给一名玩家+1防御，并让其下次攻击无视3点护盾。SP只数队内标签：增益者宁雨清、松山惠加增幅者入间枫，或琉璃(水着)一人兼两标签，凑够2名防御就变+2。把这层破盾垫给红宝之杖·运、钢筋铁肘这类一击，3点护盾白给，伤害直接落血；不吃骰子，随时上手都能先垫一刀。",
         "image_url": "assets/images/ui2/img_e6yk5jnQa0.webp?v=12",
         "character_full": "宁雨清",
         "attack_range": "无（增益卡）",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 6.8,
            "flex": 5.8,
            "synergy": 6.5,
            "stable": 8,
            "tempo": 6.8,
            "impact": 8
         },
         "brief": "两费加防并让下一击无视3护盾，不吃骰的破盾垫刀件。",
         "rating_version": "v3"
      },
      {
         "name": "狩猎之少女",
         "character": "里绪(水着)",
         "cost": 2,
         "attribute": "热忱",
         "type": "移动",
         "effect": "立即移动到与自身所处同一行的一名其他玩家所在的格子。",
         "sp": "本次移动超过6格的场合可以抽取一张[馈赠卡]。",
         "score": 6.8,
         "grade": "B",
         "baseDamage": 0,
         "segments": 0,
         "damageType": "特殊",
         "scaling": "立即移动到同一行一名其他玩家所在格子",
         "archetypes": [
            "破局队",
            "位移队"
         ],
         "recommended_with": [
            "里绪(水着)",
            "小野伊织",
            "共鸣者",
            "结晶碎弧"
         ],
         "combo_notes": "里绪(水着)专属卡，2费跳到同行对手所在格，移动超过6格白拿一张馈赠卡。破局队冲的就是这份馈赠：里绪(水着)首次抽馈赠必中和声降2入迷、首次移动再抽2张；共鸣者剔掉200$、小野伊织让馈赠不出500$，结晶碎弧是唯一的直接降入迷手段。超不过6格就白搭，很吃站位。",
         "image_url": "assets/images/ui2/img_76lHT2rq0d.webp?v=11",
         "character_full": "里绪(水着)",
         "attack_range": "移动到同一行目标格",
         "range_adjustment": -0.05,
         "_category": "attack_cards",
         "dims": {
            "cost": 7,
            "flex": 6,
            "synergy": 8,
            "stable": 5,
            "tempo": 7,
            "impact": 6.8
         },
         "brief": "两费瞬移贴同行玩家格，超6格白拿馈赠，协同高但吃站位。",
         "rating_version": "v3"
      },
      {
         "name": "清凉时间！",
         "character": "星奈(水着)",
         "cost": 3,
         "attribute": "理智",
         "type": "侵略",
         "effect": "星奈向前移动3格，然后对自身前方2格范围内的所有玩家造成2段伤害：1点判定伤害和1点理智属性伤害。",
         "sp": "本次攻击会无视目标2点防御值。",
         "score": 7.5,
         "grade": "A",
         "baseDamage": 2,
         "segments": 2,
         "damageType": "判定",
         "scaling": "2段伤害：1点判定+1点理智",
         "archetypes": [
            "位移队",
            "判定伤害队"
         ],
         "recommended_with": [
            "星奈(水着)",
            "予(水着)",
            "枫(水着)",
            "钢笔",
            "极夜君王之冕",
            "杂鱼！杂鱼！"
         ],
         "combo_notes": "星奈(水着)专属卡，3费前移3格，对前方2格内全体打2段：1点判定伤害加1点理智。两段分开吃加成：星奈(水着)SP每命中一段前进1格回1音韵，予(水着)、枫(水着)各给理智+1，判定那段靠钢笔+1，极夜君王之冕再追一次同等判定伤害。开打前先垫杂鱼！杂鱼！把防御压负，两段各+1。",
         "image_url": "assets/images/ui2/img_9YPerM1CwR.webp?v=11",
         "character_full": "星奈(水着)",
         "attack_range": "前方2格内所有玩家(AOE)",
         "range_adjustment": -0.05,
         "_category": "attack_cards",
         "dims": {
            "cost": 7,
            "flex": 6.8,
            "synergy": 7.5,
            "stable": 7,
            "tempo": 7,
            "impact": 8.3
         },
         "brief": "三费前移3格打2段AOE，判定与理智各自吃增伤。",
         "rating_version": "v3"
      },
      {
         "name": "夏日泳圈攻击！",
         "character": "枫(水着)",
         "cost": 3,
         "attribute": "理智",
         "type": "破甲",
         "effect": "枫向自身前方或后方方向飞掷一个泳圈飞行物，泳圈在不触碰到玩家的场合最远可以飞行4格。泳圈在命中其他玩家单位后会对其造成2点理智属性伤害并降低其1点防御值。随后继续沿着当前方向继续飞行，这次飞行命中玩家后会造成同等伤害和破甲效果。泳圈会在飞行至最远距离并且没有触碰到玩家后立即销毁，否则会保持飞行状态。",
         "sp": "",
         "score": 7.6,
         "grade": "A",
         "baseDamage": 2,
         "segments": 1,
         "damageType": "普通",
         "scaling": "可连续命中多个目标",
         "archetypes": [
            "快攻侵略队",
            "控场队"
         ],
         "recommended_with": [
            "枫(水着)",
            "予(水着)",
            "杂鱼！杂鱼！",
            "一刀两断！打西瓜！",
            "拦路者"
         ],
         "combo_notes": "枫(水着)专属卡，3费直线飞4格，命中谁就2点理智并降1防，穿多人可连续破甲。关键是每段吃理智加成：予(水着)把全队伤害转成理智，她和枫(水着)的SP各再+1，一段4点；先垫杂鱼！杂鱼！或一刀两断！打西瓜！压成负防更疼。命中过的泳圈不销毁、留场上，拦路者把路障摆在轨道上逼人撞。",
         "image_url": "assets/images/ui2/img_AzVyk90HGB.webp?v=12",
         "character_full": "枫(水着)",
         "attack_range": "前/后方飞行物最远4格，命中后继续飞行(穿透)",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 8.5,
            "flex": 7,
            "synergy": 7,
            "stable": 6.5,
            "tempo": 8.5,
            "impact": 7.8
         },
         "brief": "三费直线穿透每段2伤并破1防，留场逼位，费用效率高。",
         "rating_version": "v3"
      },
      {
         "name": "邪恶南瓜攻击！",
         "character": "琉璃(万圣祭)",
         "character_full": "琉璃(万圣祭)",
         "cost": 3,
         "attribute": "混沌",
         "type": "侵略",
         "effect": "（可以向后移动3格）对身后4格范围内的一名其他玩家造成（目标已损失同步值15%+1）点混沌属性伤害，并对目标施加恫吓。恫吓：受击者必须将效果处理区的一张盖卡或者永续卡放回手卡，否则将受到1点混沌属性伤害并失去2点音韵值。",
         "score": 6.5,
         "grade": "B",
         "baseDamage": 2,
         "damageType": "混沌",
         "scaling": "目标已损失同步值15%+1，身后4格内单体，附带恫吓（不交盖卡/永续就再吃1混沌并失2音韵）",
         "archetypes": [
            "混沌伤害队",
            "控制队"
         ],
         "recommended_with": [
            "琉璃(万圣祭)",
            "小沙香琉璃",
            "妖刀五月雨",
            "最佳化",
            "破损电子设备"
         ],
         "combo_notes": "这张的伤害是\"按对方已经掉掉的同步值算\"，所以它是**收尾牌**而不是开场牌：先用妖刀五月雨、最佳化这类先把对手同步压下去，再打这一张，15%+1 才会变成实打实的数字。恫吓是它的第二个价值——逼对手把效果处理区的一张盖卡或永续卡收回手，不交就再吃 1 点混沌并掉 2 音韵；对手场面越厚，这一下越疼。开局可先向后移动 3 格脱离接触，等同步压下去再回头打。",
         "image_url": "assets/images/ui2/img_pumpkinAtk1.webp?v=11",
         "attack_range": "同行的一名其他玩家(单体)",
         "range_adjustment": 0,
         "_category": "attack_cards",
         "dims": {
            "cost": 6.5,
            "flex": 5.5,
            "synergy": 7,
            "stable": 6,
            "tempo": 6.5,
            "impact": 6.8
         },
         "brief": "3费身后4格单体混沌伤害（按目标已损失同步值15%+1）+ 恫吓逼迫交牌",
         "rating_version": "v3"
      },
      {
         "name": "小小的正义伙伴",
         "character": "羽奈(往昔)",
         "character_full": "羽奈(往昔)",
         "cost": 3,
         "attribute": "理智",
         "type": "掩护",
         "_category": "attack_cards",
         "effect": "COST：（Lv1/2/4，3/2/1）\n自己或其他玩家的回合，有玩家即将受到伤害时可以发动，抵消那次伤害。那之后选自己手卡或区域内的一张卡送入墓地。",
         "sp": "这张卡被移出游戏时可以发动，抽2张卡。",
         "baseDamage": 0,
         "segments": 0,
         "scaling": "Lv1/2/4，费用3/2/1",
         "brief": "抵消一名玩家即将受到的伤害，再从自己手牌或效果处理区选一张卡送墓。",
         "combo_notes": "在双方回合都可以保护任意玩家。被移出游戏时可抽2张。",
         "image_url": "assets/images/ui2/card_chisana_seigi.webp?v=1"
      }
   ],
   "skill_cards": [
      {
         "name": "小恶魔的投喂",
         "character": "琉璃(万圣祭)",
         "cost": "2",
         "attribute": "混沌",
         "type": "疗愈",
         "effect": "选择一名玩家使用，其回复2点同步值并在3次行动内造成的最终伤害+25%（可叠加）。\nSP：把墓地的这张卡移出游戏来发动，从牌组选一张永续种类的卡加入手卡。那之后自己失去2点同步值。",
         "sp": "把墓地的这张卡移出游戏来发动，从牌组选一张永续种类的卡加入手卡。那之后自己失去2点同步值。",
         "lv": "COST：2",
         "image_url": "assets/images/ui2/img_sk_liuli_halloween.webp?v=4",
         "character_full": "琉璃(万圣祭)",
         "_category": "skill_cards",
         "score": 6.9,
         "grade": "B+",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "琉璃(万圣祭)",
            "人格修正拳！",
            "夏日海滩踢击",
            "小沙香琉璃"
         ],
         "combo_notes": "2 费给一名玩家回 2 点同步 + 3 次行动内最终伤害 +25%（可叠加）⇒ 叠给同一个输出位收益最高，配合多段/判定输出卡在三次行动里连打。SP 把墓地这张卡移出游戏，从牌组拿一张永续卡入手（自付 2 点同步）⇒ 缺效果处理区组件时用它补牌，注意错开需要同步值的回合。",
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 5.5,
            "stable": 5.5,
            "tempo": 8,
            "impact": 7.4
         },
         "rating_version": "v3",
         "brief": "2费回2同步+3次行动终伤+25%；SP移出此卡检索一张永续。"
      },
      {
         "name": "弱点分析",
         "character": "冬马",
         "cost": 3,
         "attribute": "无序",
         "type": "增益",
         "effect": "选择一名玩家才能使用。其在一次行动内获得以下效果：获得25%的暴击率，造成的暴击伤害增加50%。",
         "sp": "",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "超频",
            "集中",
            "黑色卡片",
            "镌刻的艺术",
            "好孩子的奖励"
         ],
         "combo_notes": "一次行动内才给25%暴击率和+50%暴击伤害，等于把一击的期望往上抬，所以要先铺好费再打：超频或好孩子的奖励负责让这一击付得出音韵。最好接在集中给的那1点攻击后面，攻击基数高了暴击收益才明显。",
         "image_url": "assets/images/ui2/img_OU0nirkKeu.webp?v=10",
         "character_full": "现实间冬马",
         "_category": "skill_cards",
         "dims": {
            "cost": 7,
            "flex": 7.2,
            "synergy": 7.8,
            "stable": 8,
            "tempo": 7,
            "impact": 7.9
         },
         "brief": "暴击一击增幅，费用效率高，爆发队组件。",
         "rating_version": "v3"
      },
      {
         "name": "鼓舞",
         "character": "枫",
         "cost": 3,
         "attribute": "混沌",
         "type": "增益",
         "effect": "选择一名玩家，其一次行动内：①+20%控骰 ②期间内一次位移x2。",
         "sp": "每次使用后费用-1，最多降至1点(入间予在场可降至0)",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "位移队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "狡黠之跃",
            "认真起来了！",
            "入间予",
            "超频"
         ],
         "combo_notes": "给的是位移x2，所以要先把一次移动的基数做大：小沙香琉璃或狡黠之跃把位移垫高，再挂鼓舞翻倍，20%控骰保证这一掷不低。每次使用后自身费用-1、最低1点，入间予在场可降到0，同回合能连开；接超频则把剩余的位移窗口转成一次带暴击加成的输出。",
         "image_url": "assets/images/ui2/img_mUgBpdwDZR.webp?v=10",
         "character_full": "入间枫",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.5,
            "flex": 7,
            "synergy": 7.4,
            "stable": 8,
            "tempo": 7.5,
            "impact": 8
         },
         "brief": "位移翻倍+控骰，费用效率高，位移队组件。",
         "rating_version": "v3"
      },
      {
         "name": "集中",
         "character": "光太郎",
         "cost": 2,
         "attribute": "无序",
         "type": "增益",
         "effect": "自己回合选一名玩家，其+1攻击并获得500金币。",
         "sp": "",
         "lv": "Lv1/7: 2/1",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "镌刻的艺术",
            "木原光太郎",
            "松山惠",
            "入间枫"
         ],
         "combo_notes": "2费同时给+1攻击和500金币，等于一次动作拿两样资源。500金币交给镌刻的艺术，每回合消耗金币可少花1000，正好被这张卡喂饱；搭配木原光太郎（献祭回音韵）和松山惠（抽馈赠）时还能把献祭与过牌接起来。2费换2资源的效率本来就高，所以它适合当铺场的第一拍，先垫攻击再上攻击卡。",
         "image_url": "assets/images/ui2/img_qhKTTGtFmB.webp?v=11",
         "character_full": "木原光太郎",
         "_category": "skill_cards",
         "dims": {
            "cost": 8,
            "flex": 7.4,
            "synergy": 7.2,
            "stable": 8.5,
            "tempo": 8,
            "impact": 7.9
         },
         "brief": "2费攻击+500金币，费用效率高，资源队组件。",
         "rating_version": "v3"
      },
      {
         "name": "共鸣",
         "character": "惠",
         "cost": 4,
         "attribute": "理智",
         "type": "丰沛",
         "effect": "自己回合选一名玩家，其抽1张馈赠卡。",
         "sp": "此卡进墓地后可花2音韵回收，被回收后使用放回牌组最下方",
         "lv": "Lv1/7: 4/3",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "破局队",
            "资源运转队"
         ],
         "recommended_with": [
            "小野伊织",
            "里绪(水着)",
            "共鸣者",
            "再来一次招待券",
            "钢笔"
         ],
         "combo_notes": "直接让一名玩家抽1张馈赠卡，但馈赠池是要先做肥的：先用共鸣者把200$剔除、再让小野伊织和里绪(水着)压缩奖池，共鸣抽到的才是高价值馈赠。它进墓地后可花2音韵回收、回收后再用会回到牌组最下方，所以配钢笔这类音韵循环，每轮都能稳定抽一张馈赠并循环利用。",
         "image_url": "assets/images/ui2/img_81V0l2An2A.webp?v=10",
         "character_full": "松山惠",
         "_category": "skill_cards",
         "dims": {
            "cost": 6,
            "flex": 6,
            "synergy": 7.3,
            "stable": 7.5,
            "tempo": 6,
            "impact": 8.3
         },
         "brief": "定向抽馈赠卡，费用效率偏低，破局队组件。",
         "rating_version": "v3"
      },
      {
         "name": "祓禊",
         "character": "结衣",
         "cost": 3,
         "attribute": "热忱",
         "type": "侵略",
         "effect": "自己回合选一名其他玩家，对其造1热忱伤害，之后从墓地回收1张[侵略]标签的卡。",
         "sp": "",
         "score": 7.3,
         "grade": "B+",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "小野结衣",
            "超频",
            "破损电子设备",
            "制裁之刃",
            "搜查令"
         ],
         "combo_notes": "先埋侵略卡再打祓禊：破损电子设备、制裁之刃、搜查令这些侵略卡打出后进墓地，祓禊就一边造1点热忱伤害一边把它们捞回手，形成低费反复利用。结衣在场时，热忱卡指定唯一目标的被动会顺手把对手一张卡移出游戏，给后续伤害加码。最后用超频挂上暴击伤害，让循环的一击吃掉全部收益。",
         "image_url": "assets/images/ui2/img_SjMpZy96gh.webp?v=10",
         "character_full": "小野结衣",
         "_category": "skill_cards",
         "dims": {
            "cost": 6.5,
            "flex": 6.6,
            "synergy": 7.6,
            "stable": 8,
            "tempo": 6.5,
            "impact": 7.8
         },
         "brief": "打1伤回收侵略卡，稳定性高，快攻侵略队组件。",
         "rating_version": "v3"
      },
      {
         "name": "打起精神来！",
         "character": "葵",
         "cost": 3,
         "attribute": "无序",
         "type": "投掷",
         "effect": "为一名玩家追加一个掷骰阶段。Lv4追加：使用后让自己抽一张。Lv7追加：使用后让目标抽一张。",
         "sp": "",
         "lv": "Lv1/4: 3/2",
         "score": 7,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "小野葵",
            "入间予",
            "遥控骰子",
            "20面骰",
            "现实间里绪"
         ],
         "combo_notes": "追加一个掷骰阶段，关键价值是凑出同回合的第二次投掷：小野葵的被动正靠这个条件回收一张单次卡并回2音韵。入间予每完成一次投掷就回1音韵，追加投掷等于多一份资源；遥控骰子把这次额外投掷改稳，稳定转成位移。再让里绪把多出来的位移累计到7格，就能付音韵打出一发判定伤害。",
         "image_url": "assets/images/ui2/img_DESkelBkoU.webp?v=10",
         "character_full": "小野葵",
         "_category": "skill_cards",
         "dims": {
            "cost": 7,
            "flex": 7.5,
            "synergy": 7,
            "stable": 6.5,
            "tempo": 7,
            "impact": 6.8
         },
         "growth": 0.3,
         "brief": "追加掷骰阶段，协同性强，位移队组件。",
         "rating_version": "v3"
      },
      {
         "name": "超频",
         "character": "里尔亚斯",
         "cost": 3,
         "attribute": "混沌",
         "type": "增益",
         "effect": "选择一名玩家才能发动，扣除其1点同步值然后赋予其持续2次行动的[超频]和50%的暴击伤害加成。",
         "sp": "[超频]持续期间内可以额外消耗最多5点音韵值，超出持有的音韵值的那部分将作为负数扣除。Lv7追加：额外消耗的音韵值提升至7点，但会扣除目标3点同步值。",
         "score": 8.1,
         "grade": "A+",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "好孩子的奖励",
            "弱点分析",
            "集中",
            "入间枫"
         ],
         "combo_notes": "先扣1点同步，再给2次行动的超频和50%暴击伤害加成，所以要在同步值吃紧前动手：好孩子的奖励回3同步且让下一次用卡减1费，正好抵掉这次的同步开销。弱点分析补上25%暴击率，两者叠在同一击上收益相乘。集中提前垫1点攻击，让暴击有更大的基数，按超频→弱点分析→攻击卡的顺序收尾。",
         "image_url": "assets/images/ui2/img_MSmVvAVVOv.webp?v=10",
         "character_full": "里尔亚斯·斯塔芙莉娅斯特",
         "_category": "skill_cards",
         "dims": {
            "cost": 8.3,
            "flex": 7.5,
            "synergy": 8,
            "stable": 8,
            "tempo": 8.3,
            "impact": 8.3
         },
         "growth": 0.3,
         "brief": "2次行动暴击增伤，费用效率高，快攻侵略队核心。",
         "rating_version": "v3"
      },
      {
         "name": "认真起来了！",
         "character": "里绪",
         "cost": 2,
         "attribute": "热忱",
         "type": "移动",
         "effect": "自己回合发动，前进3格。",
         "sp": "此卡进墓地后可花1音韵回收，被回收后使用放回牌组最下方",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "位移队"
         ],
         "recommended_with": [
            "现实间里绪",
            "设计师的直尺",
            "能量饮料",
            "小仓霞",
            "20面骰"
         ],
         "combo_notes": "只前进3格，但进墓后可花1音韵回收，回收后再用会回到牌组底部，1音韵换3格是这个循环的底气。多打几次就能把里绪单回合7格的判定伤害门槛踩满。设计师的直尺负责把位移继续堆高，能量饮料给一次位移翻倍，20面骰保证这3格不会被低点数吞掉。",
         "image_url": "assets/images/ui2/img_rJAMoFKD8h.webp?v=11",
         "character_full": "现实间里绪",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.5,
            "flex": 7.2,
            "synergy": 7,
            "stable": 8.5,
            "tempo": 7.5,
            "impact": 8.1
         },
         "brief": "1音韵回收的3格位移，费用效率高，位移队组件。",
         "rating_version": "v3"
      },
      {
         "name": "狡黠之跃",
         "character": "莉莉",
         "cost": 3,
         "attribute": "无序",
         "type": "移动",
         "effect": "莉莉跃向对行相同位置的格子。Lv4追加：发动后可以在本回合结束前跳跃回此技能发动前所在的位置，但这次移动不会触发格子效果。",
         "sp": "",
         "lv": "Lv1/7: 3/2",
         "score": 6.6,
         "grade": "B",
         "archetypes": [
            "位移队"
         ],
         "recommended_with": [
            "设计师的直尺",
            "能量饮料",
            "巧匠之手",
            "小沙香琉璃",
            "雨宫羽奈"
         ],
         "combo_notes": "跳到对行同列，Lv4后还能在本回合结束前跳回原位置（这次移动不触发格子效果），等于能安全试探对行的交互格。它是移动类，可被巧匠之手检索、被直尺和能量饮料继续拉长位移，把一次跳跃接成整条机动线。",
         "image_url": "assets/images/ui2/img_VUvv4VTU9X.webp?v=10",
         "character_full": "莉莉·缇雅菲洛",
         "_category": "skill_cards",
         "dims": {
            "cost": 6.2,
            "flex": 5.2,
            "synergy": 6.4,
            "stable": 8,
            "tempo": 6.2,
            "impact": 7.2
         },
         "growth": 0.2,
         "brief": "对行跳跃可回跳，稳定性高，位移队组件。",
         "rating_version": "v3"
      },
      {
         "name": "比翼恋理",
         "character": "琉璃(水着)",
         "cost": 5,
         "attribute": "热忱",
         "type": "领域",
         "effect": "琉璃展开范围为自身前后4格的领域，持续3次行动。所有在领域范围内的友方单位获得以下效果：①热忱属性的克制伤害增加100%，攻击力增加50%，造成的判定伤害+1。②每回合自然回复的音韵值+1③每回合首次音韵抽卡的消耗音韵值-1（新获得的领域效果会覆盖原有的领域效果）",
         "sp": "",
         "lv": "COST：Lv1/4/7/10(Max)，5/4/3/2",
         "score": 8.1,
         "grade": "A+",
         "archetypes": [
            "快攻侵略队",
            "判定伤害队"
         ],
         "recommended_with": [
            "琉璃(水着)",
            "夏日海滩踢击",
            "人格修正拳！",
            "秘技！摸头杀",
            "小沙香琉璃"
         ],
         "combo_notes": "领域只覆盖琉璃前后4格，全队得跟着琉璃站位：热忱克制伤害+100%、攻击力+50%、判定伤害+1都只给范围内的热忱输出。夏日海滩踢击、人格修正拳！这些热忱攻击卡在领域里打出，判定伤害+1会落在每次判定上。琉璃每动一步都要把领域往前带，别让输出位脱出范围。",
         "image_url": "assets/images/ui2/card_biyi_lianli.webp?v=12",
         "character_full": "琉璃(水着)",
         "_category": "skill_cards",
         "dims": {
            "cost": 8.4,
            "flex": 6,
            "synergy": 9.2,
            "stable": 7,
            "tempo": 8.4,
            "impact": 8.5
         },
         "brief": "热忱领域全队增伤，协同性极高，快攻侵略队组件。",
         "rating_version": "v3"
      },
      {
         "name": "好孩子的奖励",
         "character": "琉璃",
         "cost": 2,
         "attribute": "混沌",
         "type": "疗愈",
         "effect": "选择一名玩家，其回3同步，之后自己和其下一次使用卡费用-1(新减费替换旧减费)。",
         "sp": "Lv4/7/10时回复同步变为4/6/8点",
         "score": 8,
         "grade": "A+",
         "archetypes": [
            "判定伤害队",
            "资源运转队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "入间予",
            "超频",
            "人格修正拳！",
            "幸运护符"
         ],
         "combo_notes": "回3同步并让双方的下一次用卡各减1费，等于用2费把双方节奏都往前推一拍。用来抵超频扣掉的1点同步最顺手，减费还能让下一张卡提前落地；接人格修正拳！时，琉璃判定后回音韵的被动能在同回合把费用补回来，入间予的全队判定伤害+1则让这次减费买到的卡打得更重。",
         "image_url": "assets/images/ui2/img_XLQKhlAY5H.webp?v=11",
         "character_full": "小沙香琉璃",
         "_category": "skill_cards",
         "dims": {
            "cost": 8,
            "flex": 7.5,
            "synergy": 7.5,
            "stable": 8.5,
            "tempo": 8,
            "impact": 8.3
         },
         "growth": 0.2,
         "brief": "回同步+双方减费，稳定性高，判定队核心。",
         "rating_version": "v3"
      },
      {
         "name": "拿手好戏",
         "character": "露璐缇雅",
         "cost": 4,
         "attribute": "理智",
         "type": "破坏",
         "effect": "自己的回合选择一名其他玩家才能发动，破坏其区域内的一张卡。Lv4追加：根据被破坏卡的属性还可以适用效果：①无序(灰)，将被破坏的卡片移出游戏。那之后此技能卡销毁，自己失去3点音韵值。②热忱(红)，给予其3点热忱属性伤害③理智(蓝)回复3点音韵值④混沌(紫)，回复3点同步值。",
         "sp": "",
         "score": 7.5,
         "grade": "A",
         "archetypes": [
            "控场队",
            "资源运转队"
         ],
         "recommended_with": [
            "露璐缇雅·爱德华",
            "宁雨清",
            "谢幕",
            "超频",
            "制裁之刃"
         ],
         "combo_notes": "破坏对手区域内一张卡，Lv4后按被破坏卡的属性分支出移出游戏、3点热忱伤害、回3音韵或回3同步，所以要先看对方区域里的卡色再决定打不打。露璐缇雅同费卡回音韵的被动可把这张4费接成减费链，回收的音韵再交给超频当暴击燃料。",
         "image_url": "assets/images/ui2/img_vfIGnYFOBC.webp?v=10",
         "character_full": "露璐缇雅·爱德华",
         "_category": "skill_cards",
         "dims": {
            "cost": 8,
            "flex": 6,
            "synergy": 6.6,
            "stable": 7.2,
            "tempo": 8,
            "impact": 8.4
         },
         "growth": 0.2,
         "brief": "破坏区域卡并按属性获益，费用效率高，控场队组件。",
         "rating_version": "v3"
      },
      {
         "name": "逃脱",
         "character": "霞",
         "cost": 3,
         "attribute": "热忱",
         "type": "移动",
         "effect": "立即移动至当前回合玩家所在行的任意交互格，或者任意公交站/地铁格的前后1格以内的格子。Lv4追加：移动完成后的下一次投掷点数可以增减1点。",
         "sp": "Lv4追加：移动完成后的下一次投掷点数可以增减1点。",
         "lv": "Lv1/4: 3/2",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "位移队"
         ],
         "recommended_with": [
            "小仓霞",
            "幸运护符",
            "现实间里绪",
            "20面骰",
            "认真起来了！"
         ],
         "combo_notes": "直接落到当前回合玩家所在行的交互格，或公交站地铁格前后1格，抢交互格基本不会扑空。小仓霞在场时这张卡费用回2，可以更放手地用；Lv4后下一次投掷能增减1点，配20面骰就能把落点修到想要的格子上。幸运护符抵消一次伤害并前进2格，让贴上去的位移不至于白给。",
         "image_url": "assets/images/ui2/img_rUvawLYCzy.webp?v=10",
         "character_full": "小仓霞",
         "_category": "skill_cards",
         "dims": {
            "cost": 7,
            "flex": 6.5,
            "synergy": 6.4,
            "stable": 8,
            "tempo": 7,
            "impact": 7.5
         },
         "growth": 0.2,
         "brief": "直达交互格，稳定性高，位移队组件。",
         "rating_version": "v3"
      },
      {
         "name": "这不是逃跑！",
         "character": "小春",
         "cost": 2,
         "attribute": "热忱",
         "type": "移动",
         "effect": "自己回合发动，后退3格。",
         "sp": "如果在后退过程中经过了其他玩家可以发动，此卡结算后不进入墓地而是返回手卡。这个效果一回合只能发动一次。",
         "lv": "Lv1/7: 2/1",
         "score": 6.6,
         "grade": "B",
         "archetypes": [
            "位移队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "小野结衣",
            "宫樱子",
            "20面骰",
            "怪怪幽灵吊坠",
            "幸运护符"
         ],
         "combo_notes": "后退3格，只有退的路上经过其他玩家才回手、不进墓地，所以先把对手引到自己身后，再反复退过去吃回手。小野结衣用热忱卡指定唯一目标时会把对手一张卡移出游戏，正好把每次后退变成一次拆卡；宫樱子给全队攻击+2，让被引到身前的对手吃点伤害。20面骰保证这3格不被1点掷骰吞掉。",
         "image_url": "assets/images/ui2/img_SmAkxElXYP.webp?v=10",
         "character_full": "椎名小春",
         "_category": "skill_cards",
         "dims": {
            "cost": 5.5,
            "flex": 5,
            "synergy": 7,
            "stable": 7.5,
            "tempo": 5.5,
            "impact": 7.6
         },
         "brief": "后退3格可回手，费用效率偏低，位移队组件。",
         "rating_version": "v3"
      },
      {
         "name": "掌握",
         "character": "伊织",
         "cost": 3,
         "attribute": "理智",
         "type": "丰沛",
         "effect": "自己的回合选择一名玩家才能发动，其抽二张卡，然后选一张卡送入墓地。",
         "sp": "",
         "lv": "Lv1/7: 3/2",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "小野伊织",
            "鸣奏之\"圣音\"",
            "超频",
            "黑色卡片",
            "镌刻的艺术"
         ],
         "combo_notes": "抽二再送一张进墓地，是标准的滤牌：送给鸣奏之\"圣音\"时它能从墓地回2音韵，等于抽二丢一还换回2音韵。配小野伊织能把这类战术与增益卡的使用转成馈赠卡抽取，把弃牌变成资源；黑色卡片与镌刻的艺术都需要墓地里的卡，掌握送墓正好是给它们的燃料。",
         "image_url": "assets/images/ui2/img_dD5sVjOACw.webp?v=11",
         "character_full": "小野伊织",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.5,
            "flex": 7.2,
            "synergy": 7.6,
            "stable": 8.5,
            "tempo": 7.5,
            "impact": 8.1
         },
         "brief": "抽二送墓滤牌，稳定性高，资源运转队组件。",
         "rating_version": "v3"
      },
      {
         "name": "交给我就好了",
         "character": "樱子",
         "cost": 2,
         "attribute": "混沌",
         "type": "疗愈",
         "effect": "自己回合选一名玩家，其前进2格并回2同步。",
         "sp": "Lv4/7/10时回复同步变为3/4/6点",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "宫樱子",
            "设计师的直尺",
            "椎名小春",
            "枫(水着)"
         ],
         "combo_notes": "2费让任意一名角色前进2格并回2同步，升级后回同步涨到3/4/6。宫樱子队长位最赚，她被动的免音韵次数能把这2费抹成0。位移收益端接设计师的直尺（走满8格打2点理智伤害）或椎名小春（累计位移4格攒先机），枫(水着)单回合累计8格还能回收墓地[移动]道具卡，这2格正好补进度。",
         "image_url": "assets/images/ui2/img_fUm4ElXvzh.webp?v=10",
         "character_full": "宫樱子",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.8,
            "flex": 7.5,
            "synergy": 7,
            "stable": 8.5,
            "tempo": 7.8,
            "impact": 8.1
         },
         "growth": 0.2,
         "brief": "费用效率高又稳：2费给位移再回同步，宫樱子的位移起搏器。",
         "rating_version": "v3"
      },
      {
         "name": "剖析",
         "character": "予",
         "cost": 2,
         "attribute": "无序",
         "type": "移动",
         "effect": "自己回合发动，前进/后退1格。可额外消耗音韵发动，每额外耗1音韵+1格位移。",
         "sp": "",
         "lv": "Lv1/4: 2/1",
         "score": 7,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "判定伤害队"
         ],
         "recommended_with": [
            "入间予",
            "设计师的直尺",
            "星奈(水着)",
            "枫(水着)"
         ],
         "combo_notes": "2费（Lv4后1费）可前可后1格，关键是能按音韵加码：每多付1点音韵就多走1格。入间予队长位把音韵循环补齐，每投掷回1音韵、无序成员再加自然回复。堆到6格以上点亮星奈(水着)单次移动超5格的2段理智伤害，走满8格再触发设计师的直尺，枫(水着)也跟着回收墓地[移动]道具卡。",
         "image_url": "assets/images/ui2/img_bqofyINGAU.webp?v=10",
         "character_full": "入间予",
         "_category": "skill_cards",
         "dims": {
            "cost": 6,
            "flex": 7.5,
            "synergy": 6.4,
            "stable": 8.5,
            "tempo": 6,
            "impact": 7.5
         },
         "brief": "2费前后1格还能按音韵加码，灵活的位移调节阀。",
         "rating_version": "v3"
      },
      {
         "name": "夏日畅饮时间！",
         "character": "予(水着)",
         "cost": 3,
         "attribute": "理智",
         "type": "增益",
         "effect": "所有友方获得：①立即从牌组加入无序以外的[战术]或[移动]道具卡(无法加入则不处理) ②下一次造伤害附带硬币判定伤害(正面2点，背面0)。",
         "sp": "此卡使用时视为[移动]标签道具卡",
         "lv": "Lv1/7: 3/2",
         "score": 8.2,
         "grade": "A+",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "予(水着)",
            "雨宫羽奈",
            "椎名小春",
            "枫(水着)"
         ],
         "combo_notes": "3费（Lv7后2费）给全队各捞一张无序以外的[战术]或[移动]道具卡，附带一次硬币判定追伤。它自身视为[移动]标签道具卡，能连着触发羽奈[移动]道具卡后的1点理智、小春每张[移动]道具卡1点先机。予(水着)会把捞来的卡统一变成理智[移动]道具卡，枫(水着)再给理智伤害+1。",
         "image_url": "assets/images/ui2/img_8xf7XNWneb.webp?v=9",
         "character_full": "予(水着)",
         "_category": "skill_cards",
         "dims": {
            "cost": 8.6,
            "flex": 6.6,
            "synergy": 8.8,
            "stable": 7.2,
            "tempo": 8.6,
            "impact": 8.7
         },
         "brief": "费用效率与协同俱佳，一张[移动]卡串起全队检索与追伤。",
         "rating_version": "v3"
      },
      {
         "name": "风纪委员的手段",
         "character": "羽奈",
         "cost": 4,
         "attribute": "理智",
         "type": "移动",
         "effect": "自己的回合才能使用。向前方快速移动3格，如果终点处有其他玩家还可以破坏其一张卡。Lv7追加：现在羽奈可以破坏快速移动路径上的其他玩家的卡，但每次移动仅能破坏一张卡。",
         "sp": "",
         "lv": "Lv1/4: 4/3",
         "score": 6.9,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "控场队"
         ],
         "recommended_with": [
            "现实间冬马",
            "琉璃(万圣祭)",
            "设计师的直尺",
            "四叶草发卡"
         ],
         "combo_notes": "4费（Lv4后3费）向前快移3格，终点有人就顺手拆他一张；Lv7改成穿谁拆谁，每次移动仍限一张。拆卡属于卡不因使用离开区域，正好点亮现实间冬马的4点无序伤害和琉璃(万圣祭)的每回合抽一张。位移段配设计师的直尺（连同发动时4格，付1音韵凑满8格打2点理智）或四叶草发卡追加3格。",
         "image_url": "assets/images/ui2/img_9dEk7BbeP3.webp?v=10",
         "character_full": "雨宫羽奈",
         "_category": "skill_cards",
         "dims": {
            "cost": 7,
            "flex": 5.4,
            "synergy": 6.6,
            "stable": 7.2,
            "tempo": 7,
            "impact": 7.5
         },
         "growth": 0.3,
         "brief": "4费走3格顺带拆卡，泛用性偏低，Lv7穿人拆迁才成型。",
         "rating_version": "v3"
      },
      {
         "name": "查阅",
         "character": "雨清",
         "cost": 4,
         "attribute": "理智",
         "type": "丰沛",
         "effect": "自己的回合才能发动，从牌组、墓地、移出游戏的卡中将一张标签为[丰沛]、[投掷]、[侵略]或[声乐]的卡加入手卡。",
         "sp": "雨清使用此技能加入的卡时所消耗的音韵值-1。",
         "lv": "Lv1/7: 4/3",
         "score": 8.5,
         "grade": "S",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "宁雨清",
            "钢笔",
            "打起精神来！",
            "共鸣者"
         ],
         "combo_notes": "4费（Lv7后3费）从牌组/墓地/除外区指名拿一张[丰沛][投掷][侵略][声乐]卡，配宁雨清队长『因效果加入手卡的卡音韵-1』。和钢笔互搜：查阅捞回钢笔，钢笔发动时再拿回查阅，每次加手借雨清被动扣对手1同步。拿[投掷]点打起精神来！追掷骰阶段，[声乐]端点共鸣者。",
         "image_url": "assets/images/ui2/img_PDuiTSUGUV.webp?v=10",
         "character_full": "宁雨清",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.8,
            "flex": 7,
            "synergy": 8,
            "stable": 9,
            "tempo": 7.8,
            "impact": 10
         },
         "brief": "三区指名检索的S级引擎，稳定性极高、协同性强。",
         "rating_version": "v3"
      },
      {
         "name": "一刀两断！打西瓜！",
         "character": "枫(水着)",
         "cost": 3,
         "attribute": "理智",
         "type": "侵略",
         "effect": "对一名其他玩家造成2点理智伤害，然后降低其1点防御值（持续1次行动）。",
         "sp": "这张卡在墓地存在自己可以把一张卡送入墓地来发动，墓地的这张卡加入手卡。以此法加入手卡的这张卡使用后放回牌组最下方。",
         "lv": "Lv1/4: 3/2",
         "score": 8.3,
         "grade": "A+",
         "archetypes": [
            "快攻侵略队",
            "控场队"
         ],
         "recommended_with": [
            "枫(水着)",
            "予(水着)",
            "杂鱼！杂鱼！",
            "永奏进行曲"
         ],
         "combo_notes": "3费打2点理智伤害并压1点防御（持续1次行动）。枫(水着)队长追加1段1点理智伤害，予(水着)再给全队理智伤害+1。破甲链先铺杂鱼！杂鱼！降1点防御，再用这张压成负数，负防目标最终伤害再+1。墓地SP送一张卡即可回手，每回合白送一次送墓，配永奏进行曲每次进墓打3点无序伤害。",
         "image_url": "assets/images/ui2/img_uZjl4gBK6Y.webp?v=11",
         "character_full": "枫(水着)",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.5,
            "flex": 7.2,
            "synergy": 7.5,
            "stable": 8.5,
            "tempo": 7.5,
            "impact": 9.9
         },
         "brief": "3费打2压1防还能自墓地回手，稳定的破甲起手件。",
         "rating_version": "v3"
      },
      {
         "name": "小试身手！堆沙堡",
         "character": "里绪(水着)",
         "cost": 3,
         "attribute": "热忱",
         "type": "移动",
         "effect": "自己的回合才能发动，前进1格。那之后开始一次堆沙堡。堆沙堡：执行玩家亮出牌组最上方的一张卡，然后选自己手卡中与那张卡颜色（属性）或卡面所需费用一致的一张卡亮出称为一次配对，将完成配对的卡暂时放在一旁，然后再次执行此流程直到无法配对为止。配对结束后将完成配对的卡放回牌组洗切，然后根据已配对的次数按顺序执行对应效果：1次以上，回复自身3点同步值；2次以上，回复自身6点音韵值；3次以上，与一名玩家各抽一张卡；4次以上，抽卡直到6张为止；5次以上，自身每回合自然回复的音韵值+1；7次以上，全队造成的最终伤害+1。",
         "tags": [
            "丰沛"
         ],
         "lv": "Lv1/7: 3/1",
         "image_url": "assets/images/ui2/card_sk_lixu_shuizhuo.webp?v=9",
         "character_full": "里绪(水着)",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.5,
            "flex": 6,
            "synergy": 8,
            "stable": 5.5,
            "tempo": 7.5,
            "impact": 7.2
         },
         "score": 7.1,
         "grade": "B+",
         "brief": "配对上限极高但吃手牌质量，滚雪球型、稳定性偏低的B级。",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "里绪(水着)",
            "掌握",
            "音叉",
            "底牌"
         ],
         "combo_notes": "3费前进1格后连点配对：亮牌组顶，用手卡里同色或同费的卡接，收益越往后越肥——3次起换抽卡，5次起每回合自然回音韵+1，7次起全队最终伤害+1。里绪(水着)队长首次移动抽2张要在前进1格时先吃，再开始配对。配掌握抽二送一、音叉直接抽2堆同色同费，底牌的全同色手牌更是次次必中。",
         "rating_version": "v3"
      },
      {
         "name": "水枪攻击！爱之连携",
         "character": "星奈(水着)",
         "cost": 2,
         "attribute": "理智",
         "type": "攻击",
         "effect": "对一名其他玩家造成1点理智伤害",
         "sp": "自己的墓地中每有一张理智属性的卡都会让这张卡在结算时额外造成一段1点理智属性伤害（上限追加5段）。",
         "tags": [
            "侵略"
         ],
         "image_url": "assets/images/ui2/card_sk_xingnai_shuizhuo.webp?v=9",
         "character_full": "星奈(水着)",
         "_category": "skill_cards",
         "dims": {
            "cost": 7.8,
            "flex": 6.8,
            "synergy": 8,
            "stable": 8,
            "tempo": 7.8,
            "impact": 8.6
         },
         "score": 7.9,
         "grade": "A+",
         "brief": "2费最多6段，墓地理智卡越多越痛，廉价多段终结技。",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "星奈(水着)",
            "枫(水着)",
            "清凉时间！",
            "镇定药片",
            "掌握"
         ],
         "combo_notes": "2费只打1点理智，但自己墓地每有一张理智卡就多追1段，最多6段。星奈(水着)队长位每命中一段让它前进1格回1音韵，6段即前进6格回6音韵。先用清凉时间！这类多段理智卡铺墓地，枫(水着)队长再给理智伤害+1并追加一段；用掌握、镇定药片把理智卡送进墓地，镇定药片送墓还额外+2伤害。",
         "rating_version": "v3"
      }
   ],
   "item_permanent": [
      {
         "name": "风纪委员臂章",
         "cost": 4,
         "attribute": "理智",
         "type": "侵略",
         "effect": "发动时作为效果处理：给予一名其他玩家3点理智属性伤害。\n只要此卡以正面形式存在于区域内则使用者获得效果：造成的理智属性伤害+1，在0-13格范围内拥有20%的控骰能力。",
         "score": 8,
         "grade": "A+",
         "archetypes": [
            "判定伤害队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "蓝宝之杖·命",
            "钢笔",
            "小沙香琉璃",
            "现实间里绪",
            "予(水着)",
            "破损电子设备"
         ],
         "combo_notes": "臂章落场对一名对手打3点理智，此后全队理智最终伤害+1，0-13格内常驻20%控骰，正压判定段。配蓝宝之杖·命时，它的d6判定与硬币判定每段都吃这+1；小沙香琉璃判定后回1音韵、累计4次再给全队判定+1，燃料就续上了。予(水着)把队伍伤害转成理智后，破损电子设备这类d4也被推高。",
         "image_url": "assets/images/ui2/img_WRw1FlKIMG.webp?v=10",
         "_category": "item_permanent",
         "dims": {
            "cost": 8,
            "flex": 7.2,
            "synergy": 7,
            "stable": 8.5,
            "tempo": 8,
            "impact": 9
         },
         "brief": "强势，费用效率高、稳定性高，理智增伤与判定控骰件。",
         "rating_version": "v3"
      },
      {
         "name": "Huginn&Muninn",
         "cost": 7,
         "attribute": "混沌",
         "type": "永续",
         "effect": "一红一蓝，一明一暗。\n发动时作为效果处理：自身攻击力+3。\n使用[侵略]标签的卡所需要的音韵值-1。\n一局游戏只能使用一次：支付3点音韵值发动，从墓地或移出游戏的卡中选一张[侵略]标签的卡加入手卡。那之后提升自身50%的攻击力。",
         "score": 8.5,
         "grade": "S",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "镌刻的艺术",
            "狼牙鹰爪",
            "祓禊",
            "神乐铃",
            "宫樱子"
         ],
         "combo_notes": "本局可支付3点音韵回收一次侵略卡。成功后按当时攻击力的50%增加攻击力，增加值向下取整。",
         "image_url": "assets/images/ui2/img_d6WbOr2gL9.webp?v=11",
         "_category": "item_permanent",
         "card_type": "道具/永续",
         "tags": [
            "战术"
         ],
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 8.2,
            "stable": 8.2,
            "tempo": 8,
            "impact": 10
         },
         "brief": "攻击力+3，侵略卡少付1点音韵。回收成功后提升攻击力。",
         "rating_version": "v3"
      },
      {
         "name": "钢笔",
         "cost": 7,
         "attribute": "理智",
         "type": "战术",
         "effect": "发动时作为效果处理：从牌组、墓地或者移出游戏的卡中将一张攻击卡或技能卡加入手卡。那之后可以选一张手卡送入墓地然后抽一张。\n使用攻击卡和技能卡所需要的音韵值-1。\n造成的判定伤害+1。\nSP：一回合一次，有技能卡或攻击卡被送入墓地后可以发动，抽一张。",
         "score": 9.1,
         "grade": "S+",
         "archetypes": [
            "判定伤害队",
            "资源运转队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "入间予",
            "蓝宝之杖·命",
            "人格修正拳！",
            "破损电子设备",
            "宁雨清"
         ],
         "combo_notes": "7费落地先检索一张攻击卡或技能卡，顺手丢1抽1，此后攻击卡技能卡永久-1费、判定伤害+1。检索首选人格修正拳！或破损电子设备这类判定卡，配小沙香琉璃判定回1音韵、累计4次给全队判定+1，段数越多回费越多。宁雨清让检索进手的卡再-1费，还扣对手1同步。",
         "image_url": "assets/images/ui2/img_v3L1fg9il2.webp?v=13",
         "_category": "item_permanent",
         "dims": {
            "cost": 8.5,
            "flex": 8.5,
            "synergy": 9.2,
            "stable": 8.5,
            "tempo": 8.5,
            "impact": 10
         },
         "brief": "核心级，费用效率高、协同性高，判定伤害队检索减费引擎。",
         "rating_version": "v3"
      },
      {
         "name": "共鸣者",
         "cost": 5,
         "attribute": "热忱",
         "type": "声乐",
         "effect": "发动时作为效果处理：抽取一张馈赠卡。只要此卡以正面形式存在区域内则使用者获得效果：持有者抽到[Noise]和[和声]的概率增加（持有者在抽取馈赠卡时，馈赠卡卡池中不会出现[200$]，其余卡数量不变）。",
         "score": 5.9,
         "grade": "C",
         "archetypes": [
            "破局队"
         ],
         "recommended_with": [
            "里绪(水着)",
            "小野伊织",
            "再来一次招待券",
            "共鸣",
            "结晶碎弧"
         ],
         "combo_notes": "落场抽一张馈赠卡，站住后抽馈赠时池子里不再出现200$，Noise与和声的密度被抬了一档。里绪(水着)首次馈赠必中和声，直接把它兑现成降入迷；小野伊织剔掉500$，到神社还能回5音韵并补抽馈赠，两人把馈赠量做上去，这套池子修正才开赚。再来一次招待券、共鸣都是补抽件。",
         "image_url": "assets/images/ui2/img_JFnk4AwmUZ.webp?v=9",
         "_category": "item_permanent",
         "dims": {
            "cost": 5.5,
            "flex": 5,
            "synergy": 5.5,
            "stable": 7,
            "tempo": 5.5,
            "impact": 6.6
         },
         "brief": "合格可用，稳定性尚可、泛用性偏低，破局队馈赠池修正件。",
         "rating_version": "v3"
      },
      {
         "name": "黑色卡片",
         "cost": 6,
         "attribute": "无序",
         "type": "丰沛",
         "effect": "发动时作为效果处理：从牌组选一张道具卡加入手卡，那之后获得那张卡所需要的音韵值×500的金币。\n每个自己回合开始时额外抽取1张卡。\n每个自己回合的首次献祭额外回复1点音韵值。",
         "score": 8.4,
         "grade": "S",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "智能手机",
            "善意面具",
            "巧匠之手",
            "木原光太郎",
            "入间枫"
         ],
         "combo_notes": "黑卡管三条线：回合开始多抽一张、首次献祭额外回1音韵、消耗金币时每次少花1000。它最放大智能手机——等价交换扣700金币，减掉1000后等于白送一次丢手卡打3点理智；善意面具每500金币换1点最终伤害也变成零成本。再叠巧匠之手每回合献祭+1，献祭回音韵与抽牌就转成净赚循环。",
         "image_url": "assets/images/ui2/img_uDJ22RFVA7.webp?v=10",
         "_category": "item_permanent",
         "dims": {
            "cost": 8.5,
            "flex": 9,
            "synergy": 7,
            "stable": 9,
            "tempo": 8.5,
            "impact": 8.9
         },
         "brief": "核心级，泛用性高、稳定性高，抽牌金币献祭三线资源引擎。",
         "rating_version": "v3"
      },
      {
         "name": "蓝宝之杖·命",
         "cost": 4,
         "attribute": "理智",
         "type": "侵略",
         "effect": "发动时作为效果处理：对一名其他玩家造成一次6面骰判定伤害。每个自己回合的主要阶段可以发动，对一名玩家造成一次硬币判定伤害：正面的场合造成2点判定伤害，背面则不造成伤害。",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "判定伤害队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "钢笔",
            "风纪委员臂章",
            "小沙香琉璃",
            "入间予",
            "现实间里绪"
         ],
         "combo_notes": "杖是每回合稳定的两段判定：落场d6，此后主要阶段硬币正面再补2点判定伤害。段数就是它的上限——钢笔的判定+1与攻击技能卡减费、风纪委员臂章的理智最终伤害+1，每段都吃；小沙香琉璃判定后回1音韵、累计4次再给全队判定+1，把它从单发火力变成能自养的循环。硬币背面空过，稳定性是短板。",
         "image_url": "assets/images/ui2/img_aGVPDZCwUr.webp?v=10",
         "_category": "item_permanent",
         "dims": {
            "cost": 7.5,
            "flex": 7,
            "synergy": 8,
            "stable": 6,
            "tempo": 7.5,
            "impact": 8.3
         },
         "brief": "优秀，费用效率高、协同性高，每回合两段判定，稳定性偏低。",
         "rating_version": "v3"
      },
      {
         "name": "善意面具",
         "cost": 5,
         "attribute": "无序",
         "type": "侵略",
         "effect": "发动时：若手中有攻击卡可不耗音韵且无视距离打出，那次最终伤害+1。使用攻击卡造伤害时可付金币增伤(每500金币+1最终伤害)。SP：攻击卡最终伤害+1",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "快攻侵略队"
         ],
         "recommended_with": [
            "智能手机",
            "黑色卡片",
            "小野结衣",
            "横扫之刃",
            "该结束了！",
            "宫樱子"
         ],
         "combo_notes": "面具把金币换成伤害：攻击卡造伤害时每付500金币+1最终伤害，SP再给1点，落场还能让一张攻击卡不耗音韵、无视距离打出。智能手机落场给2000金币，等于四发弹药；黑色卡片每笔金币消费减1000，500金币那档直接免单。输出用小仓霞的该结束了！，配宫樱子队伍攻击+2可叠多层终伤。",
         "image_url": "assets/images/ui2/img_m6djAaFjGZ.webp?v=8",
         "sp": "使用攻击卡造成的最终伤害+1。",
         "_category": "item_permanent",
         "dims": {
            "cost": 7.8,
            "flex": 7,
            "synergy": 7.5,
            "stable": 6.5,
            "tempo": 7.8,
            "impact": 8
         },
         "brief": "优秀，费用效率高，金币转终伤，快攻侵略队爆发件。",
         "rating_version": "v3"
      },
      {
         "name": "智能手机",
         "cost": 4,
         "attribute": "理智",
         "type": "永续",
         "effect": "掘弃按键后将拥有超大屏幕的手机，你会喜欢上它所提供的付费功能的。发动时作为效果处理：获得2000金币。等价交换：每个自己的回合可以发动一次（可以扣除500金币来增加发动次数），扣除700金币从以下效果中选择一项适用：①上升1点攻击力②选一张手卡送入墓地，对一名玩家造成3点理智属性伤害。",
         "score": 8.3,
         "grade": "A+",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "黑色卡片",
            "善意面具",
            "永奏进行曲",
            "来自地狱的盒子",
            "巧匠之手"
         ],
         "combo_notes": "手机落场给2000金币，此后每回合花700金币二选一：+1攻击力，或丢一张手卡对一名对手打3点理智伤害。第二条是送墓件——永奏进行曲每有3张卡进墓就打3点无序伤害，等于免费喂它进度；来自地狱的盒子再从墓地捞两张回来，送墓回收转得起来。黑色卡片减到0后，金币全留给善意面具换终伤。",
         "image_url": "assets/images/ui2/img_1oUPlAbKu4.webp?v=8",
         "_category": "item_permanent",
         "card_type": "道具/永续",
         "tags": [
            "丰沛"
         ],
         "dims": {
            "cost": 8,
            "flex": 8,
            "synergy": 7.5,
            "stable": 8,
            "tempo": 8,
            "impact": 9.4
         },
         "brief": "强势，费用效率高、泛用性高，金币与送墓双线资源引擎。",
         "rating_version": "v3"
      },
      {
         "name": "血之佑戒·红泪拉克莎",
         "cost": 8,
         "attribute": "热忱",
         "type": "丰沛",
         "effect": "发动时作为效果处理：立即回复3点音韵值。每回合自然回复的音韵值+2，音韵值上限+2。一回合一次，造成伤害时可以支付2点同步值来让最终伤害+1。",
         "score": 8.2,
         "grade": "A+",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "镌刻的艺术",
            "妖刀五月雨",
            "钢笔",
            "蓝宝之杖·命",
            "永奏进行曲"
         ],
         "combo_notes": "血戒落场回3音韵，此后每回合自然回复+2、上限+2，把高费回合的底盘抬起来；一回合一次还能付2同步给一次伤害+1最终伤害。这2点同步不白花：镌刻的艺术每失去4同步全队攻击力+1，妖刀五月雨每发动一次失3同步，两家开销都被血戒换成攻击力。多出的每回合2音韵正好留给钢笔这类7费件。",
         "image_url": "assets/images/ui2/card_xuejie.webp?v=10",
         "_category": "item_permanent",
         "dims": {
            "cost": 7.5,
            "flex": 8,
            "synergy": 7.5,
            "stable": 8.5,
            "tempo": 7.5,
            "impact": 9.3
         },
         "brief": "强势，泛用性高、稳定性高，永久回费兼终伤加码件。",
         "rating_version": "v3"
      },
      {
         "name": "妖刀五月雨",
         "cost": 5,
         "attribute": "混沌",
         "type": "战术",
         "effect": "发动时：破坏场上1张卡，之后对一名玩家造5混沌伤害，自己失3同步。每回合一次：单次造5点以上伤害时可选：①破坏场上1张卡，自己失3同步 ②抽1张卡，自己失3同步",
         "score": 8.1,
         "grade": "A+",
         "archetypes": [
            "控场队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "镌刻的艺术",
            "红宝之杖·运",
            "该结束了！",
            "善意面具",
            "狼牙鹰爪",
            "永奏进行曲"
         ],
         "combo_notes": "妖刀落场就破坏场上一张卡并打5点混沌伤害，代价是自己失3同步；此后每回合只要出现一次单次5点以上的伤害，就能再拆一张卡或抽一张。它的开关是单次5伤：红宝之杖·运付5音韵正好打5点，小仓霞的该结束了！对无盾目标固定5点；善意面具SP与狼牙鹰爪的终伤+1把4伤攻击卡顶上门槛。",
         "image_url": "assets/images/ui2/img_dCb0XRv5vc.webp?v=8",
         "_category": "item_permanent",
         "dims": {
            "cost": 8,
            "flex": 6.5,
            "synergy": 7,
            "stable": 7.2,
            "tempo": 8,
            "impact": 10
         },
         "brief": "优秀，费用效率高、协同性尚可，以同步为燃料的拆卡输出件。",
         "rating_version": "v3"
      },
      {
         "name": "设计师的直尺",
         "cost": 6,
         "attribute": "理智",
         "type": "永续",
         "effect": "直尺，仅此。\n发动时作为效果处理：前进4格。\n每个自己回合可以发动一次，支付音韵值来前进，每支付1点音韵值来前进1格。",
         "score": 8.2,
         "grade": "A+",
         "archetypes": [
            "位移队"
         ],
         "recommended_with": [
            "现实间里绪",
            "予(水着)",
            "星奈(水着)",
            "能量饮料",
            "枫(水着)",
            "椎名小春"
         ],
         "combo_notes": "直尺把移动格数换成伤害：落场前进4格，此后每付1音韵走1格，单回合每凑满6格就对一名对手打2点理智伤害，队伍里有两个[位移手]时这段伤害升到3点。现实间里绪既是位移手，又有同款每7格一次的判定伤害，两人共用同一份位移；能量饮料把一次移动翻倍（最多+6格），是踩过7格线的主力。",
         "image_url": "assets/images/ui2/img_R5ZTbMb8Vi.webp?v=10",
         "sp": "单回合内每移动6格后适用效果：对一名其他玩家造成2点理智属性伤害。（队伍中有两名以上[位移手]角色时造成的基础理智属性伤害提升至3点）",
         "_category": "item_permanent",
         "card_type": "道具/永续",
         "tags": [
            "移动"
         ],
         "dims": {
            "cost": 7.5,
            "flex": 6.5,
            "synergy": 8.5,
            "stable": 8,
            "tempo": 7.5,
            "impact": 9.5
         },
         "brief": "强势，协同性高、稳定性高，位移造伤队的格数转伤害核心。",
         "rating_version": "v3"
      },
      {
         "name": "永奏进行曲",
         "cost": 6,
         "attribute": "无序",
         "type": "声乐",
         "effect": "永远无法停下……\n发动时作为效果处理：立即抽2张卡，然后选一张手卡或区域内的卡送入墓地。\n自己的回合内每有3张卡进入墓地的场合可以发动，对一名玩家造成3点无序属性伤害。\nSP：可以支付4点同步值并把墓地的这张卡移出游戏来发动，自己抽1张卡。",
         "sp": "可以支付4点同步值并把墓地的这张卡移出游戏来发动，自己抽1张卡。",
         "flavor": "永远无法停下......",
         "grade": "S",
         "score": 8.4,
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "image_url": "assets/images/ui2/img_LPcsEHSUna.webp?v=14",
         "recommended_with": [
            "智能手机",
            "黑色卡片",
            "掌握",
            "来自地狱的盒子",
            "妖刀五月雨"
         ],
         "combo_notes": "发动时抽2再送1入墓，此后自己回合里每有3张卡进墓造成3点无序伤害。配智能手机/黑色卡片/掌握/来自地狱的盒子反复送墓，把每3张的计数顶起来。",
         "_category": "item_permanent",
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 8,
            "stable": 7,
            "tempo": 8,
            "impact": 10
         },
         "brief": "强势，抽2送1后每3张进墓打3点无序，资源与伤害一体的永续引擎。",
         "rating_version": "v3"
      },
      {
         "name": "狼牙鹰爪",
         "cost": 7,
         "attribute": "热忱",
         "type": "永续",
         "card_type": "道具/永续",
         "image_url": "assets/images/ui2/card_langya_yingzhua.webp?v=9",
         "effect": "传说中的欺诈之神洛基曾使用的匕首。发动时作为效果处理：从墓地中选一张[侵略]标签的卡加入手卡，然后可以选一张卡送入墓地并抽一张。一回合一次，选墓地一张[侵略]标签的单次种类的卡发动，支付那张卡使用时所需要的音韵值+1点音韵值来适用那张卡的效果。受到的最终伤害+1，造成的最终伤害+1。",
         "tags": [
            "侵略"
         ],
         "score": 7.9,
         "grade": "A+",
         "dims": {
            "cost": 7.5,
            "flex": 6.5,
            "synergy": 8,
            "stable": 7.5,
            "tempo": 7.5,
            "impact": 9.1
         },
         "brief": "优秀，协同性高、稳定性尚可，侵略单次卡墓地复读件。",
         "_category": "item_permanent",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "制裁之刃",
            "神乐铃",
            "掌握",
            "永奏进行曲",
            "搜查令"
         ],
         "combo_notes": "鹰爪从墓地捞[侵略]卡，一回合还能付原费+1把墓地里的[侵略]单次道具再打一遍，代价是自己受的最终伤害+1。复读靶子首选制裁之刃：它发动后不进墓，要先靠掌握或永奏进行曲送进墓地，之后每回合付6音韵就能重放一次破坏移出、按移出数加伤。神乐铃每进墓一次下次伤害+1，自己就能堆大。",
         "rating_version": "v3"
      },
      {
         "name": "巧匠之手",
         "cost": 5,
         "attribute": "混沌",
         "type": "永续",
         "card_type": "道具/永续",
         "image_url": "assets/images/ui2/img_iYccn3axZ6.webp?v=9",
         "effect": "锻造！锻造！锻造！发动时作为效果处理：立即进行一次献祭动作，那次献祭完成后可以抽一张。每回合的献祭次数+1。一局游戏只能发动一次：选一张手卡献祭，被献祭的那张卡不去墓地而是移出游戏。那之后可以选那张卡以外的自己被移出游戏的卡加入手卡。",
         "tags": [
            "战术"
         ],
         "score": 8.2,
         "grade": "A+",
         "dims": {
            "cost": 8,
            "flex": 6.5,
            "synergy": 8,
            "stable": 8,
            "tempo": 8,
            "impact": 9.5
         },
         "brief": "强势，费用效率高、稳定性高，献祭扩产与移出区回收件。",
         "_category": "item_permanent",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "鸣奏之\"圣音\"",
            "黑色卡片",
            "木原光太郎",
            "入间枫",
            "镌刻的艺术",
            "Huginn&Muninn"
         ],
         "combo_notes": "巧匠把献祭做成抽牌回收：落场立即献祭一次并抽一张，此后每回合献祭次数+1，让鸣奏之\"圣音\"这种被献祭回2音韵的卡当燃料白赚。它一局一次还能把手卡献祭后移出游戏而非进墓，正好喂饱镌刻的艺术与Huginn&Muninn，两者都能从移出区捞回[侵略]卡。配木原光太郎的编组献祭+1。",
         "rating_version": "v3"
      },
      {
         "name": "核心的供给者",
         "cost": 4,
         "attribute": "混沌",
         "type": "永续",
         "card_type": "道具/永续",
         "image_url": "assets/images/ui2/img_iTclHZs9kb.webp?v=11",
         "effect": "振聋发聩的轰鸣声是为了迎接神的到来。发动时作为效果处理：获取1点引导核心。每个自己回合可以发动一次：获得3点激励点数。每次提升等级后可以从以下效果中选择一项适用：①队伍攻击力+1②选移出游戏的一张卡加入手卡（限一次）③对一名玩家造成一次四面骰判定伤害。",
         "tags": [
            "丰沛"
         ],
         "score": 7.7,
         "grade": "A",
         "dims": {
            "cost": 7.5,
            "flex": 6.5,
            "synergy": 7.5,
            "stable": 6.5,
            "tempo": 7.5,
            "impact": 8.9
         },
         "brief": "费用效率与协同性高，靠激励与引导核心滚等级，稳定性中等。",
         "_category": "item_permanent",
         "archetypes": [
            "资源运转队",
            "判定伤害队"
         ],
         "recommended_with": [
            "里尔亚斯·斯塔芙莉娅斯特",
            "乐谱碎片·谢幕",
            "钢笔",
            "现实间里绪",
            "搜查令",
            "制裁之刃"
         ],
         "combo_notes": "队长位放里尔亚斯，被动让每回合3点激励变4点，Lv6后每级7点也压得住，升级越快三选一触发越多。乐谱碎片·谢幕的7点激励直接推等级，它三选一里还能挑引导核心，核心再把激励条填满连升。走③配钢笔和队员位里绪垫高判定伤害；走②先用搜查令、制裁之刃移出对手的卡，升级时再收进手卡。",
         "rating_version": "v3"
      },
      {
         "name": "极夜君王之冕",
         "cost": 5,
         "attribute": "混沌",
         "type": "永续",
         "card_type": "道具/永续",
         "image_url": "assets/images/ui2/card_jiye.webp?v=11",
         "effect": "发动时作为效果处理：对一名玩家造成一次四面骰判定伤害。一回合一次，造成判定伤害后可以从以下效果中选择一项发动：①随机将自己的一张手卡移出游戏，然后再造成一次同等数值的判定伤害。②选移出游戏的一张卡以正面朝上的形式放置在持有者牌组的最上方，然后自己下次造成的判定伤害+1（可叠加）。",
         "tags": [
            "丰沛"
         ],
         "_category": "item_permanent",
         "dims": {
            "cost": 6,
            "flex": 5.5,
            "synergy": 7,
            "stable": 5.5,
            "tempo": 6,
            "impact": 7.6
         },
         "score": 6.6,
         "grade": "B",
         "brief": "判定伤害队的硬币与判定连锁组件，吃手卡、看骰运，稳定性偏低。",
         "archetypes": [
            "判定伤害队",
            "资源运转队"
         ],
         "recommended_with": [
            "破损电子设备",
            "钢笔",
            "遥控骰子",
            "Twice",
            "现实间里绪",
            "小沙香琉璃"
         ],
         "combo_notes": "先用破损电子设备这类2费4面骰打出“每回合首次判定伤害”的时点，再用①随机移出手卡复制一次同等数值。硬币翻空就用遥控骰子改点、Twice重投，别浪费每回合唯一的触发机会。②把①移出的卡放回牌组顶，回收手卡并给下次判定叠+1，钢笔、里绪队员SP的判定+1都算进这一层。",
         "rating_version": "v3"
      },
      {
         "name": "死灵令牌",
         "cost": 6,
         "attribute": "混沌",
         "type": "增益",
         "effect": "来自地狱邪神的令牌，可以作为通行证使用。\n发动时作为效果处理：抽一张卡然后选一张手卡公开。\n每有一张公开的卡都会让自己在回合开始时额外抽取1张卡（最多额外抽取3张）。",
         "sp": "一回合一次，造成伤害时可以舍弃一张手卡来让最终伤害+1。",
         "score": 8,
         "grade": "A+",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "现实间冬马",
            "宁雨清",
            "来自地狱的盒子",
            "永奏进行曲"
         ],
         "combo_notes": "先抽一张并公开一张手卡。每回合一次，可以舍弃一张手卡让本次最终伤害+1。",
         "image_url": "assets/images/ui2/card_siling_lingpai.webp?v=6",
         "_category": "item_permanent",
         "card_type": "道具/永续",
         "tags": [
            "增益"
         ],
         "dims": {
            "cost": 6.5,
            "flex": 7.5,
            "synergy": 8.5,
            "stable": 7,
            "tempo": 6.5,
            "impact": 9.4
         },
         "brief": "6费永续，按公开卡数量在回合开始时额外抽至多3张。",
         "rating_version": "v3"
      },
      {
         "name": "雷閃",
         "cost": 9,
         "attribute": "神圣",
         "type": "侵略",
         "effect": "雷鸣之声，肝胆俱裂。\n发动时作为效果处理：对一名玩家造成3点神圣属性伤害。\n一回合一次，自己或其他玩家的回合可以发动。把自己牌组最上方的卡送入墓地，对一名玩家造成2点神圣属性伤害。",
         "sp": "这张卡因为效果而被送入墓地的场合可以发动，对一名玩家造成3点神圣属性伤害。那之后这张卡在自己场上盖伏（自己的下个回合的主要阶段1才能使用盖伏的这张卡）。",
         "score": 7.4,
         "grade": "A",
         "archetypes": [
            "快攻侵略队",
            "控场队"
         ],
         "recommended_with": [
            "木原光太郎",
            "小野结衣"
         ],
         "combo_notes": "每回合一次，结算时成功送墓才造成2点伤害。因效果送墓时可发动SP，造成3点神圣伤害后盖伏。",
         "image_url": "assets/images/ui2/card_leishan.webp?v=5",
         "_category": "item_permanent",
         "card_type": "道具/永续",
         "tags": [
            "侵略"
         ],
         "dims": {
            "cost": 6,
            "flex": 6.5,
            "synergy": 7.5,
            "stable": 7.5,
            "tempo": 6,
            "impact": 9
         },
         "brief": "进场造成3点神圣伤害，双方回合可送牌顶造成2点神圣伤害。",
         "rating_version": "v3"
      }
   ],
   "item_single": [
      {
         "name": "20面骰",
         "cost": 1,
         "attribute": "无序",
         "type": "投掷",
         "effect": "自己回合选一名玩家，其下次投掷改为20面骰(因此次投掷造成的判定伤害-8)",
         "score": 6.4,
         "grade": "B",
         "archetypes": [
            "位移队"
         ],
         "recommended_with": [
            "现实间里绪",
            "椎名小春",
            "设计师的直尺",
            "星奈(水着)",
            "能量饮料"
         ],
         "combo_notes": "1费把指定玩家下一次投掷换成20面骰，平均位移从3.5格跳到10.5格，专门用来踩位移阈值。先让里绪掷出大位移，再结算她单回合累计7格的那段判定伤害；给小春则每4格换1先机。位移端接星奈(水着)吃超5格的两段伤害，接直尺凑每回合6格造伤。该次投掷的判定伤害-8，判定伤害队别带。",
         "image_url": "assets/images/ui2/img_fdt8Wq6uSJ.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 6.5,
            "flex": 5.5,
            "synergy": 6,
            "stable": 7,
            "tempo": 6.5,
            "impact": 6.9
         },
         "brief": "1费把投掷升到20面骰，踩位移阈值好用，判定伤害-8、泛用性窄。",
         "rating_version": "v3"
      },
      {
         "name": "Twice",
         "cost": 2,
         "attribute": "热忱",
         "type": "战术",
         "effect": "自己回合使用：为一名玩家追加一个掷骰阶段，或让一名玩家重新进行一次判定。可盖伏在其他玩家回合使用",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "位移队",
            "判定伤害队"
         ],
         "recommended_with": [
            "小野葵",
            "现实间里绪",
            "星奈(水着)",
            "设计师的直尺",
            "枫(水着)"
         ],
         "combo_notes": "2费给任意玩家追加一个掷骰阶段或重掷一次判定，可盖伏在别人回合开。位移端等于多走一程，接星奈(水着)与直尺更容易过5格／6格阈值。最妙的是小野葵：她被动要求同一回合出现第二次投掷，Twice 正好递上触发点。枫(水着)累计8格回收[战术]道具，能把它捡回来再用。",
         "image_url": "assets/images/ui2/img_QvvGQo3W4L.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8.8,
            "flex": 8,
            "synergy": 6.5,
            "stable": 7.5,
            "tempo": 8.8,
            "impact": 7
         },
         "brief": "2费追加掷骰阶段或重掷判定，可盖伏，费用效率高、位移与判定两用。",
         "rating_version": "v3"
      },
      {
         "name": "底牌",
         "cost": 4,
         "attribute": "理智",
         "type": "丰沛",
         "effect": "自己回合，手卡只有这张或全同色才能发动。抽2卡回10音韵(全同色方式只回6)，之后将墓地和移出游戏的卡全部放回牌组洗切。发动后直接销毁不进墓",
         "score": 6.1,
         "grade": "C",
         "archetypes": [
            "资源运转队",
            "控场队"
         ],
         "recommended_with": [
            "入间枫",
            "入间予",
            "宁雨清",
            "松山惠"
         ],
         "combo_notes": "4费抽2回10音韵，代价是要么空手、要么整副手卡同色，而且墓地和移出区会被一起洗回牌组。入间枫是最好的铺路人：用[战术]或[增益]卡后能滤抽并把异色卡送墓，把手卡越刷越纯。纯色手卡还能让入间予准备阶段吃满属性效果，宁雨清补回音韵。洗切会清空墓地，别和来自地狱的盒子同队。",
         "image_url": "assets/images/ui2/img_IgHm5zNViX.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8.5,
            "flex": 4.5,
            "synergy": 5,
            "stable": 5.5,
            "tempo": 8.5,
            "impact": 5.9
         },
         "brief": "4费抽2回10音韵，但要空手或全同色手卡，条件苛刻、泛用性低。",
         "rating_version": "v3"
      },
      {
         "name": "颠倒骰子",
         "cost": 2,
         "attribute": "热忱",
         "type": "战术",
         "effect": "自己回合使用，改变一名玩家下一次移动的方向。对自己使用可根据方向执行对应效果。可盖伏在其他玩家回合使用",
         "sp": "默认方向：移动完成后再进行一段相同移动；相反方向：取消移动并回到起点",
         "score": 7,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "控场队"
         ],
         "recommended_with": [
            "星奈(水着)",
            "设计师的直尺",
            "现实间里绪",
            "椎名小春",
            "20面骰"
         ],
         "combo_notes": "2费改方向：默认方向让这次移动完成后原样再走一遍，相反方向取消移动退回起点，可盖伏到对手回合用。位移端配星奈(水着)顶过5格吃两段伤害，接直尺推满每回合6格；自己先打20面骰掷出大点再翻倍最舒服。防守端盖给正要靠位移造伤的对手，取消他的移动等于废掉一次输出。",
         "image_url": "assets/images/ui2/img_j1iLJkDcgD.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 7,
            "flex": 7.5,
            "synergy": 6,
            "stable": 7.5,
            "tempo": 7,
            "impact": 7.1
         },
         "brief": "2费让移动再来一遍或直接取消，位移队与反位移都能用，稳定性好。",
         "rating_version": "v3"
      },
      {
         "name": "怪怪幽灵吊坠",
         "cost": "1+",
         "attribute": "热忱",
         "type": "战术",
         "effect": "其他玩家回合也能从手卡发动，抵消一次即将受到的伤害，之后回1音韵",
         "sp": "费用随使用次数增加，每用一次+1",
         "score": 8.5,
         "grade": "S",
         "archetypes": [
            "控场队"
         ],
         "recommended_with": [
            "幸运护符",
            "经文",
            "崩塌之乌托邦",
            "里绪(水着)"
         ],
         "combo_notes": "其他玩家回合也能从手卡发动，抵消一次即将受到的伤害并回1音韵，等于把对手的爆发回合按成空过。和幸运护符叠成双保险，对手得先拆两层防御；配经文补同步与2护盾，抵消完仍有余量。破局体系的里绪(水着)靠这套才敢去神社与做校准，配崩塌之乌托邦还能连对手的检索一起无效。",
         "image_url": "assets/images/ui2/img_A9zAXt2zav.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 8.8,
            "flex": 8.5,
            "synergy": 7.5,
            "stable": 9,
            "tempo": 8.8,
            "impact": 8.6
         },
         "brief": "手卡跨回合抵消一次伤害还回1音韵，S级稳定性的保命组件。",
         "rating_version": "v3"
      },
      {
         "name": "四叶草发卡",
         "cost": 2,
         "attribute": "热忱",
         "type": "战术",
         "effect": "自己回合使用，下一次移动完成后追加3格移动",
         "sp": "因卡效果加入手卡时立即前进/后退1-5格；在其他玩家回合触发时还能对一名其他玩家造3热忱伤害",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "位移队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "夏日畅饮时间！",
            "魔法清点名单",
            "枫(水着)",
            "椎名小春",
            "设计师的直尺"
         ],
         "combo_notes": "2费给下一次移动追加3格，本体是位移队的阈值垫脚石，真正价值在SP：被效果加入手卡时立刻免费走1-5格。夏日畅饮时间！按[战术]道具把它从牌组抓出来，魔法清点名单按≤2费检索，抓到就开始位移。枫(水着)累计8格回收[战术]卡再触发一次，位移端接小春每4格换1先机。",
         "image_url": "assets/images/ui2/img_vGIf8rucmy.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 7.5,
            "flex": 7.5,
            "synergy": 6.5,
            "stable": 8,
            "tempo": 7.5,
            "impact": 8.2
         },
         "brief": "2费追加3格，被检索入手还能免费位移，位移队低费垫脚石。",
         "rating_version": "v3"
      },
      {
         "name": "侦探放大镜",
         "cost": 1,
         "attribute": "理智",
         "type": "移动",
         "effect": "让一次移动动作的位移量增减2格。可盖伏在其他玩家回合使用",
         "sp": "队伍中有位移手时增减效果提升至4格",
         "score": 7.3,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "控场队"
         ],
         "recommended_with": [
            "现实间里绪",
            "椎名小春",
            "设计师的直尺",
            "星奈(水着)",
            "莉莉·缇雅菲洛"
         ],
         "combo_notes": "1费给任意一次移动±2格，盖伏到对手回合就是砍掉他2格；队里有位移手时涨到4格。带现实间里绪或椎名小春就能吃满SP：里绪多4格更容易推满单回合7格造判定伤害，小春每4格换1先机也翻倍。进攻端配设计师的直尺，队伍两名以上位移手时它每6格的伤害由2涨到3。",
         "image_url": "assets/images/ui2/img_MSJ42tn2pr.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 8,
            "flex": 7.5,
            "synergy": 6,
            "stable": 8,
            "tempo": 8,
            "impact": 7.3
         },
         "brief": "1费±2格、有位移手时±4格，攻守两用的位移微调件。",
         "rating_version": "v3"
      },
      {
         "name": "来自地狱的盒子",
         "cost": 3,
         "attribute": "无序",
         "type": "丰沛",
         "effect": "自己回合使用，选墓地2张卡加入手卡",
         "sp": "这张卡因为卡的效果而被送入墓地的场合可以以下效果中选择一项发动：①4面骰判定，按点数回同数值音韵 ②对一名玩家造一次4面骰判定伤害",
         "score": 8.4,
         "grade": "S",
         "archetypes": [
            "资源运转队",
            "判定伤害队"
         ],
         "recommended_with": [
            "木原光太郎",
            "宁雨清",
            "小沙香琉璃",
            "极夜君王之冕",
            "神乐铃"
         ],
         "combo_notes": "3费把墓地任意两张卡捞回手卡，SP再给一条被效果送墓时的保险——4面骰要么回等量音韵，要么当判定伤害打出去。搭木原光太郎最顺：他的献祭视为因卡的效果送墓，献祭盒子就吃SP；搭宁雨清则每次捞卡都扣对手1同步。判定端接小沙香琉璃与极夜君王之冕，也能顺手捞回神乐铃叠层。",
         "image_url": "assets/images/ui2/img_ZXkWqiqmEt.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8.7,
            "flex": 7.5,
            "synergy": 8,
            "stable": 7.5,
            "tempo": 8.7,
            "impact": 9.1
         },
         "brief": "3费捞回墓地任意2张，被效果送墓还能换音韵或打判定伤害。",
         "rating_version": "v3"
      },
      {
         "name": "红宝之杖·运",
         "cost": "1-10",
         "attribute": "热忱",
         "type": "侵略",
         "effect": "自己回合付1-10音韵发动，对一名其他玩家造与支付音韵相同数值的热忱伤害",
         "sp": "每次付7以上音韵打出后，下一次使用伤害+20%。叠加5次后从第6次开始直接秒杀目标",
         "score": 6.5,
         "grade": "B",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "松山惠",
            "血之佑戒·红泪拉克莎",
            "小野结衣",
            "御神签·中吉"
         ],
         "combo_notes": "付多少打多少，1费起步10费封顶，每次付7以上还给下一次+20%伤害，攒满5次后第6发直接秒杀。秒杀线吃长期音韵，配松山惠乐曲α（回4音韵抽1）、血之佑戒·红泪拉克莎（回复+2、上限+2）与御神签·中吉堆音韵。小野结衣的SP让每次热忱伤害+1并无视1点防御，10费一发就是11点。",
         "image_url": "assets/images/ui2/img_O8SSYi9PkE.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 6.5,
            "flex": 7,
            "synergy": 6,
            "stable": 6.5,
            "tempo": 6.5,
            "impact": 6.6
         },
         "brief": "付1-10费打等量热忱，7费以上叠伤、5次后第6发秒杀，吃音韵引擎。",
         "rating_version": "v3"
      },
      {
         "name": "幸运护符",
         "cost": "2+",
         "attribute": "热忱",
         "type": "战术",
         "effect": "自己回合使用，抵消一次即将受到的伤害及附加效果，然后前进2格。可盖伏在其他玩家回合使用",
         "sp": "费用随使用次数增加，每用一次+1",
         "score": 8.2,
         "grade": "A+",
         "archetypes": [
            "控场队",
            "位移队"
         ],
         "recommended_with": [
            "怪怪幽灵吊坠",
            "经文",
            "星奈(水着)",
            "设计师的直尺"
         ],
         "combo_notes": "2费起（每用一次+1）从手卡抵消一次伤害，连附加效果一起抹掉，还白送前进2格，是防爆发的顶配。和怪怪幽灵吊坠叠起来几乎免疫两次突袭，配经文再补同步与护盾，抵消完仍有血量继续打。那2格也别浪费：推给星奈(水着)或直尺凑5格／6格阈值，防守顺便推进位移进度。",
         "image_url": "assets/images/ui2/img_ybMFzHObZj.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 8.5,
            "flex": 8.5,
            "synergy": 7,
            "stable": 9,
            "tempo": 8.5,
            "impact": 8.3
         },
         "brief": "抵消伤害与附加效果还前进2格，费用效率高，防守端最稳的一张。",
         "rating_version": "v3"
      },
      {
         "name": "经文",
         "cost": 2,
         "attribute": "热忱",
         "type": "疗愈",
         "effect": "据说在黑色的箱子中有几率发现被藏匿的真主谏言。自己的回合才能使用。回复自身1点同步值，获得2点护盾。（可以将这张卡盖伏来在其他玩家回合使用）",
         "sp": "队伍中每有一名[圣女]角色回复量提升100%。",
         "score": 7.4,
         "grade": "A",
         "archetypes": [
            "控场队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "幸运护符",
            "怪怪幽灵吊坠",
            "里绪(水着)"
         ],
         "combo_notes": "2费回自身1同步、获得2护盾，能盖伏到其他玩家回合再开，是保命三件套里最便宜的一张。队里带小沙香琉璃——唯一的圣女词条——回复量直接翻倍，1同步变2、2护盾变4。它和幸运护符、怪怪幽灵吊坠叠用：先吃护盾再抵消，破局体系的里绪(水着)靠这套才敢做校准。",
         "image_url": "assets/images/ui2/img_VFLLB04nAP.webp?v=11",
         "_category": "item_single",
         "dims": {
            "cost": 6.5,
            "flex": 7.5,
            "synergy": 7,
            "stable": 8.5,
            "tempo": 6.5,
            "impact": 8.1
         },
         "brief": "2费回1同步得2护盾、可盖伏，有圣女在场时回复量翻倍。",
         "rating_version": "v3"
      },
      {
         "name": "魔法蓝图",
         "cost": 2,
         "attribute": "无序",
         "type": "战术",
         "effect": "自己回合选手卡或墓地中一张单次种类的卡发动，此卡直到使用结算完毕前视为与那张卡相同",
         "sp": "使用蓝图复制的卡所消耗的音韵值-1。",
         "score": 8.7,
         "grade": "S",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "神乐铃",
            "惊吓礼盒",
            "幸运护符",
            "绿宝之杖·择"
         ],
         "combo_notes": "2费把自己当成手卡或墓地里任意一张单次道具再打一次，复制来的那张还减1费，等于给卡组装了第二份关键单次。神乐铃、惊吓礼盒这类消耗品用完就躺在墓地，蓝图直接捡回来再打一遍；防御回合则能从墓地再演幸运护符，把抵消次数翻倍。配绿宝之杖·择，等于任意回合都能重选一次它的三选一。",
         "image_url": "assets/images/ui2/img_oPYSlc1pF5.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 9,
            "flex": 8.5,
            "synergy": 8.5,
            "stable": 8.5,
            "tempo": 9,
            "impact": 8.8
         },
         "brief": "2费重演任意单次道具且减1费，协同与泛用俱佳的S级万金油。",
         "rating_version": "v3"
      },
      {
         "name": "惊吓礼盒",
         "cost": 4,
         "attribute": "无序",
         "type": "侵略",
         "effect": "自己回合选一名其他玩家，破坏其1张手卡，扣其2同步，之后根据其被移出游戏的卡数量造相同数值的无序伤害",
         "score": 7.3,
         "grade": "B+",
         "archetypes": [
            "控场队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "搜查令",
            "制裁之刃",
            "小野结衣",
            "拿手好戏"
         ],
         "combo_notes": "4费拆对手1张手卡、扣2同步，再按他移出区的数量打无序伤害，越厚越疼。先用搜查令把关键卡移出，或用制裁之刃破坏并移出区域卡，礼盒接上就是2点起步。配小野结衣，她当回合移出目标手卡或区域卡，给礼盒垫计数，也满足她「目标移出数大于自己」的加伤条件；拿手好戏走无序模式也能补一次移出。",
         "image_url": "assets/images/ui2/img_qAx9XRp4iw.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 7.8,
            "flex": 7,
            "synergy": 6.5,
            "stable": 7.5,
            "tempo": 7.8,
            "impact": 7.6
         },
         "brief": "4费拆手卡扣同步，按对手移出区数量补刀，控场进攻件。",
         "rating_version": "v3"
      },
      {
         "name": "神乐铃",
         "cost": 1,
         "attribute": "热忱",
         "type": "侵略",
         "effect": "自己回合使用，对一名其他玩家造1热忱伤害",
         "sp": "每进入墓地一次，下次使用最终伤害+1(可叠加，上限9次)",
         "score": 8,
         "grade": "A+",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "来自地狱的盒子",
            "案件还原",
            "魔法蓝图",
            "小野结衣",
            "血之佑戒·红泪拉克莎"
         ],
         "combo_notes": "1费打1点热忱，本体便宜到可以随便扔；杀招在SP——每进墓一次下次伤害+1、最多叠9层，攒满后每次1费打10。前提是能反复捞回手卡：来自地狱的盒子3费直接捞2张，案件还原回收上一张使用的卡，魔法蓝图还能从墓地再演一次。伤害端接小野结衣与血之佑戒·红泪拉克莎，每发都在给终局加码。",
         "image_url": "assets/images/ui2/img_oG0h5KxjBT.webp?v=10",
         "_category": "item_single",
         "dims": {
            "cost": 9.3,
            "flex": 8,
            "synergy": 6.5,
            "stable": 8,
            "tempo": 9.3,
            "impact": 8
         },
         "brief": "1费1伤，每进墓一次+1叠至9层，越循环越疼的S级侵略件。",
         "rating_version": "v3"
      },
      {
         "name": "绿宝之杖·择",
         "cost": 3,
         "attribute": "无序",
         "type": "战术",
         "effect": "自己的回合才能从以下效果中选择一项发动：①选一名玩家抽一张卡，然后自己后退2格②选自己区域内的一张卡送入墓地，然后自己前进3格③选墓地中的一张卡加入手卡，然后选一张手卡送入墓地。那两张卡同色或同费的场合自己可以回复1点音韵值。（可以将这张卡盖伏来在其他玩家回合使用）",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "资源运转队",
            "位移队"
         ],
         "recommended_with": [
            "来自地狱的盒子",
            "永奏进行曲",
            "入间枫",
            "枫(水着)",
            "宁雨清"
         ],
         "combo_notes": "3费三选一：让某人抽牌再后退2格、送自己区域卡后前进3格、或墓地捞卡换手卡，同色或同费还回1音韵。模式①喂宁雨清，她抽到手卡就回1音韵；模式②能把来自地狱的盒子送墓，直接吃它的SP，配永奏进行曲还能往它每3张进墓的计数里添一张。模式③给入间枫用[战术]抽馈赠，也能让枫(水着)累计8格后回收它。",
         "image_url": "assets/images/ui2/img_YH4uedK3SX.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8,
            "flex": 8,
            "synergy": 7,
            "stable": 7,
            "tempo": 8,
            "impact": 7.6
         },
         "brief": "3费三选一，位移、送墓、回收都沾，灵活度极高的战术件。",
         "rating_version": "v3"
      },
      {
         "name": "破损电子设备",
         "cost": 2,
         "attribute": "混沌",
         "type": "侵略",
         "effect": "扣除自身1点同步值并对一名其他玩家造成一次4面骰判定伤害。",
         "sp": "这张卡进入墓地后可以花费1点音韵值将其回收，被回收后的此卡使用后放回牌组最下方。",
         "score": 7.7,
         "grade": "A",
         "archetypes": [
            "判定伤害队",
            "资源运转队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "钢笔",
            "极夜君王之冕",
            "秘技！摸头杀",
            "蓝宝之杖·命"
         ],
         "combo_notes": "判定伤害队最便宜的起爆：2费打一次4面骰判定伤害，配钢笔（判定伤害+1）或极夜君王之冕（首次判定后再补一段）垫稳骰点，小沙香琉璃每段判定后回1音韵、累计4次给全队判定+1。SP能花1音韵把它从墓地收回手，被回收的这张用完回牌组最下方，自带复用线；代价是每次使用先扣自身1点同步。",
         "image_url": "assets/images/ui2/img_5oo6fhAIO6.webp?v=11",
         "_category": "item_single",
         "dims": {
            "cost": 8,
            "flex": 7.5,
            "synergy": 7.5,
            "stable": 7,
            "tempo": 8,
            "impact": 8
         },
         "brief": "强势，费用效率高，判定伤害队最便宜的起爆点。",
         "rating_version": "v3"
      },
      {
         "name": "魔法清点名单",
         "cost": 2,
         "attribute": "无序",
         "type": "战术",
         "effect": "老魔女留下来的物品。自己的回合才能发动，从牌组，墓地，被移出游戏的卡中选一张费用不大于2的卡加入手卡。（可以将这张卡盖伏来在其他玩家回合使用）",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "资源运转队",
            "控场队"
         ],
         "recommended_with": [
            "露璐缇雅·爱德华",
            "绿宝之杖·择",
            "魔法蓝图",
            "巧匠之手",
            "极夜君王之冕"
         ],
         "combo_notes": "2费从牌组、墓地、移出游戏三处捞一张≤2费的卡回手，也能盖伏用。最吃它的是露璐缇雅·爱德华：名单固定找2费卡，与上一张同费连打就触发她的同费被动（+1攻击、回1音韵，累计4次拆对手一张手卡）。魔法蓝图复制手里的它等于双检索；巧匠之手、极夜君王之冕移出的卡也只有它能捡回。",
         "image_url": "assets/images/ui2/img_HQjja6r4wF.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8.5,
            "flex": 7.5,
            "synergy": 6.5,
            "stable": 7.5,
            "tempo": 8.5,
            "impact": 8.2
         },
         "brief": "强势，费用效率高、稳定性高，跨三区的低费检索。",
         "rating_version": "v3"
      },
      {
         "name": "某女士爱用球棒",
         "cost": 4,
         "attribute": "无序",
         "type": "侵略",
         "effect": "“姐姐曾经说过，对于执迷不悟者物理比真理实用。”自己的回合才能使用，对一名其他玩家造成一次6面骰判定伤害。那之后进行一次移动，位移量为本次附加的伤害值。",
         "sp": "队伍中每有一名[突破手]角色造成的最终伤害便+1。",
         "score": 6.9,
         "grade": "B+",
         "archetypes": [
            "判定伤害队",
            "位移队"
         ],
         "recommended_with": [
            "钢笔",
            "小沙香琉璃",
            "设计师的直尺",
            "星奈(水着)",
            "能量饮料"
         ],
         "combo_notes": "4费打6面骰判定伤害，再按伤害数值位移，增伤即距离：钢笔（判定伤害+1）和小沙香琉璃（每段判定回1音韵、累计4次全队判定+1）都在抬高落点。落点交给设计师的直尺（每6格2点理智伤害）、星奈(水着)（单次移动>5格2段伤害）变现，叠能量饮料翻倍还能吃到SP的3~5点热忱伤害。",
         "image_url": "assets/images/ui2/img_KiBcNRVHYZ.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 6.5,
            "flex": 6.5,
            "synergy": 7,
            "stable": 6.5,
            "tempo": 6.5,
            "impact": 7.5
         },
         "brief": "合格可用，判定转位移，需堆[突破手]才够看。",
         "rating_version": "v3"
      },
      {
         "name": "制裁之刃",
         "cost": 5,
         "attribute": "无序",
         "type": "侵略",
         "effect": "自己回合发动，选一名角色区域内1张卡破坏并移出游戏，之后根据其被移出游戏的卡数量造相同数值+5点无序伤害。可盖伏在其他玩家回合使用。发动后直接销毁不进墓",
         "score": 8.5,
         "grade": "S",
         "archetypes": [
            "控场队",
            "破局队"
         ],
         "recommended_with": [
            "搜查令",
            "惊吓礼盒",
            "小野结衣",
            "拿手好戏",
            "魔法蓝图"
         ],
         "combo_notes": "伤害按目标被移出游戏的卡数+5结算，所以要先拆再打：搜查令移出手卡、惊吓礼盒破坏手卡、小野结衣指定唯一目标后移出对手的卡，都在替它垫计数，再落制裁之刃就是一段远超基础值的无序伤害。它也是拆永续和领域的硬解；盖伏后在别人回合落刀同样成立，但发动后直接销毁，别指望案件还原捡回。",
         "image_url": "assets/images/ui2/img_o0uUfCC7h2.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 8,
            "stable": 8.5,
            "tempo": 8,
            "impact": 10
         },
         "brief": "强势，稳定性高、协同性高，拆卡硬解兼移出增伤。",
         "rating_version": "v3"
      },
      {
         "name": "鸣奏之\"圣音\"",
         "cost": 1,
         "attribute": "热忱",
         "type": "声乐",
         "effect": "自己的回合才能使用。回复自身2点同步值，（可以将这张卡盖伏来在其他玩家回合使用）",
         "sp": "这张卡被献祭或是因卡的效果而送入墓地时可以回复自身2点音韵值。",
         "score": 8.3,
         "grade": "A+",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "松山惠",
            "巧匠之手",
            "木原光太郎",
            "黑色卡片",
            "镌刻的艺术"
         ],
         "combo_notes": "1费回2点同步还能盖伏，真正值钱的是SP：它被献祭或因效果送墓时回2音韵，一次献祭等于白赚2音韵。配巧匠之手（每回合献祭次数+1）、木原光太郎（首次献祭额外回1音韵，且他献祭的卡视为因效果送墓，正好触发SP），黑色卡片再补首次献祭的1音韵。它也是松山惠旋律里最好用的1费踏板。",
         "image_url": "assets/images/ui2/img_nxCZJc5gDO.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8.5,
            "flex": 8,
            "synergy": 7.5,
            "stable": 9,
            "tempo": 8.5,
            "impact": 8.6
         },
         "brief": "核心级，1费回同步，献祭送墓即回2音韵。",
         "rating_version": "v3"
      },
      {
         "name": "特制手套",
         "cost": 3,
         "attribute": "理智",
         "type": "战术",
         "effect": "自己回合从手卡发动，三选一：①从牌组选1张卡加入手卡 ②修改一次掷骰结果 ③选对手墓地1张卡放回其牌组。可盖伏在其他玩家回合使用",
         "score": 8.5,
         "grade": "S",
         "archetypes": [
            "资源运转队",
            "判定伤害队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "入间予",
            "钢笔",
            "遥控骰子",
            "魔法蓝图"
         ],
         "combo_notes": "3费三选一：①从牌组抓任意一张卡，什么组合都能用；②改一次掷骰结果，配小沙香琉璃（每段判定回1音韵、累计4次全队判定+1）和钢笔（判定伤害+1）把骰点往上顶，与遥控骰子叠成双重控骰；③把对手墓地的卡洗回牌组，专治来自地狱的盒子这种回收。入间予在场时这发单次卡结算后还能抽1丢1。",
         "image_url": "assets/images/ui2/img_IqtKa1PoPL.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 8.3,
            "flex": 8.8,
            "synergy": 7.5,
            "stable": 9,
            "tempo": 8.3,
            "impact": 8.9
         },
         "brief": "核心级，泛用性极高，检索改骰洗墓三选一。",
         "rating_version": "v3"
      },
      {
         "name": "搜查令",
         "cost": 3,
         "attribute": "理智",
         "type": "侵略",
         "effect": "自己回合使用，查看一名其他玩家当前手牌，选其中1张在3次行动内移出游戏，之后根据其被移出游戏的卡数量造相同数值+1点理智伤害。可盖伏在其他玩家回合使用",
         "score": 7.7,
         "grade": "A",
         "archetypes": [
            "控场队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "雨宫羽奈",
            "惊吓礼盒",
            "制裁之刃",
            "小野结衣",
            "拿手好戏"
         ],
         "combo_notes": "3费先看光对手手牌，再挑一张移出游戏3次行动，伤害按对方被移出游戏的卡数+1结算，所以移出得越多打得越疼：惊吓礼盒、制裁之刃、小野结衣指定唯一目标后的移出都在替它垫计数。它是[侵略]道具，雨宫羽奈在场时每段再追加1点理智伤害；盖伏形态用来拆掉对手刚攒好的连招组件。",
         "image_url": "assets/images/ui2/img_sxdAPzKsvO.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 7.5,
            "stable": 7,
            "tempo": 8,
            "impact": 8.2
         },
         "brief": "优秀，费用效率高，看手牌兼移出打点的控场卡。",
         "rating_version": "v3"
      },
      {
         "name": "结晶碎弧",
         "cost": 7,
         "attribute": "理智",
         "type": "战术",
         "effect": "自己的回合可以从以下效果中选择一项发动：①前进4格。那之后进行一次六面骰判定，若那次点数大于4则降低自身2点入迷值②下次造成伤害前先扣除目标5点同步值。",
         "score": 6.8,
         "grade": "B",
         "archetypes": [
            "位移队",
            "破局队"
         ],
         "recommended_with": [
            "能量饮料",
            "设计师的直尺",
            "星奈(水着)",
            "现实间里绪",
            "遥控骰子"
         ],
         "combo_notes": "①前进4格再赌6面骰过4降2入迷，遥控骰子改点数就稳吃收益；接能量饮料翻倍到8格，正好踩中设计师的直尺（每6格2点理智伤害）、星奈(水着)（单次移动>5格2段伤害）和现实间里绪（累计7格打4面骰判定）。②先削目标5点同步再落大伤害，是给下一发清路；7费偏贵，只在拔对手续航时选。",
         "image_url": "assets/images/ui2/img_BDREHzsWvA.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 5.8,
            "flex": 7.5,
            "synergy": 7,
            "stable": 6.5,
            "tempo": 5.8,
            "impact": 7.4
         },
         "brief": "合格可用，7费偏贵，位移与削同步二选一。",
         "rating_version": "v3"
      },
      {
         "name": "遥控骰子",
         "cost": 2,
         "attribute": "理智",
         "type": "投掷",
         "effect": "修改一次投掷动作中的所有点数。其他玩家回合也能从手卡发动",
         "score": 8.1,
         "grade": "A+",
         "archetypes": [
            "判定伤害队",
            "控场队"
         ],
         "recommended_with": [
            "破损电子设备",
            "某女士爱用球棒",
            "音叉",
            "小沙香琉璃",
            "魔法蓝图"
         ],
         "combo_notes": "2费改掉一次投掷的全部点数，是判定伤害队的保险丝：破损电子设备的4面骰、某女士爱用球棒的6面骰都能改成满值，球棒的位移量也涨；音叉的20面骰改成不小于10，稳拿1音韵。小沙香琉璃每段判定后回1音韵、累计4次全队判定+1，改骰把循环拉满。它在别人回合也能从手卡发动，搅黄对手的骰。",
         "image_url": "assets/images/ui2/img_hVKZnAy85U.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8.8,
            "flex": 9,
            "synergy": 6.5,
            "stable": 9,
            "tempo": 8.8,
            "impact": 7.8
         },
         "brief": "核心级，泛用性极高，任意回合改骰的万能工具。",
         "rating_version": "v3"
      },
      {
         "name": "镇定药片",
         "cost": 2,
         "attribute": "理智",
         "type": "疗愈",
         "effect": "回/扣自身2同步，扣同步的场合此卡不耗音韵。其他玩家回合也能从手卡发动",
         "sp": "造伤害时可从手卡把此卡送墓让最终伤害+2",
         "score": 8,
         "grade": "A+",
         "archetypes": [
            "快攻侵略队",
            "资源运转队"
         ],
         "recommended_with": [
            "搜查令",
            "制裁之刃",
            "永奏进行曲",
            "血之佑戒·红泪拉克莎",
            "柔软枕头"
         ],
         "combo_notes": "缺音韵时扣自身2点同步当0费卡打出，反过来也能花2音韵回2同步；值钱的是SP：造成伤害时从手卡送墓让那段最终伤害+2，最适合挂在搜查令、制裁之刃这类一次性高伤害上，配血之佑戒·红泪拉克莎（付2同步再+1）能把单段堆到+3。它的送墓也算卡进墓，配永奏进行曲还能往它每3张进墓的计数里添一张。",
         "image_url": "assets/images/ui2/img_i0K2c1ud3K.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 7.8,
            "flex": 8,
            "synergy": 7,
            "stable": 8.5,
            "tempo": 7.8,
            "impact": 8.5
         },
         "brief": "强势，稳定性高，扣同步可0费，兼+2增伤。",
         "rating_version": "v3"
      },
      {
         "name": "音叉",
         "cost": 2,
         "attribute": "无序",
         "type": "丰沛",
         "effect": "自己的回合才能发动，立即抽2张卡。然后进行一次判定（使用一枚20面骰，点数不小于10则成功）判定成功还能再回复1点音韵值。",
         "score": 7.8,
         "grade": "A",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "宁雨清",
            "入间予",
            "遥控骰子",
            "露璐缇雅·爱德华",
            "案件还原"
         ],
         "combo_notes": "2费抽2是全卡池最实在的费用效率，判定成功还能回1音韵。宁雨清在场时每次抽卡后回1音韵，音叉抽2直接回2，加判定就是2费抽2回3；入间予的被动每3次投掷回1音韵，那枚20面骰无论成败都能帮她攒计数。想稳吃判定就用遥控骰子把点数改到10以上；案件还原能把刚进墓的音叉回收再抽一轮。",
         "image_url": "assets/images/ui2/img_FqchbTcRFp.webp?v=10",
         "_category": "item_single",
         "dims": {
            "cost": 9,
            "flex": 7.5,
            "synergy": 6.5,
            "stable": 8,
            "tempo": 9,
            "impact": 7.9
         },
         "brief": "强势，费用效率极高，2费抽2还可能回音韵。",
         "rating_version": "v3"
      },
      {
         "name": "能量饮料",
         "cost": 3,
         "attribute": "热忱",
         "type": "移动",
         "effect": "鬼屋能量公司最新产品……怪爪饮料！\n自己的回合才能使用，让一次移动动作的位移量x2（最多增加6格）。（可以将这张卡盖伏来在其他玩家回合使用）\nSP：下次移动的位移量大于7的场合可以对一名其他玩家造成3点热忱属性伤害，大于14的场合将造成的伤害量改为5点。",
         "sp": "",
         "score": 7.7,
         "grade": "A",
         "archetypes": [
            "位移队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "设计师的直尺",
            "星奈(水着)",
            "现实间里绪",
            "钢筋铁肘",
            "正义风纪委员飞踢"
         ],
         "combo_notes": "3费把一次移动翻倍（最多+6格），要挑跑得远的那步：接设计师的直尺（每6格2点理智伤害）、现实间里绪（累计7格打4面骰判定）、星奈(水着)（单次移动>5格2段伤害），位移直接变伤害。过7格吃SP的3点热忱伤害，过14格升到5点。它是[移动]道具，星奈能花4同步把它收回手。",
         "image_url": "assets/images/ui2/img_veg0bIdJ43.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 7.5,
            "flex": 7,
            "synergy": 7.8,
            "stable": 7,
            "tempo": 7.5,
            "impact": 8.3
         },
         "brief": "优秀，协同性高，位移翻倍并附带热忱伤害。",
         "rating_version": "v3"
      },
      {
         "name": "再来一次招待券",
         "cost": 2,
         "attribute": "热忱",
         "type": "声乐",
         "effect": "会赢的……应该吧。都市「强买强卖」商店推出的特惠礼包,是个替换功能卡的好机会。\n自己的回合才能使用，抽取1张馈赠卡。",
         "sp": "队伍中的[增益者][增幅者]角色合计为三名时改为抽取2张馈赠卡。",
         "score": 6.3,
         "grade": "C",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "共鸣者",
            "里绪(水着)",
            "小野伊织",
            "松山惠",
            "宫樱子"
         ],
         "combo_notes": "2费只换1张馈赠卡，效率一般，得先改造奖池：共鸣者在场时卡池不出200$、抽到[Noise][和声]的概率上升，里绪(水着)首次抽馈赠卡必出[和声]还能先剔除奖池2张，小野伊织则不会抽到500$。翻倍靠SP：队伍里[增益者][增幅者]凑满3名就改抽2张，构筑前要先数标签。",
         "image_url": "assets/images/ui2/img_1CBBfStonz.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 6,
            "flex": 5.2,
            "synergy": 6.3,
            "stable": 6,
            "tempo": 6,
            "impact": 7.1
         },
         "brief": "合格可用，2费抽1馈赠卡，需改奖池或凑标签。",
         "rating_version": "v3"
      },
      {
         "name": "猎手爪链",
         "cost": 3,
         "attribute": "混沌",
         "type": "移动",
         "effect": "打断一名玩家的移动动作，之后自己向其方向前进3格。可盖伏在其他玩家回合使用",
         "sp": "每有1/2/3名猎手，使用时还对目标造2/3/4点混沌伤害",
         "score": 7.7,
         "grade": "A",
         "archetypes": [
            "位移队",
            "控场队"
         ],
         "recommended_with": [
            "雨宫羽奈",
            "予(水着)",
            "星奈(水着)",
            "椎名小春"
         ],
         "combo_notes": "3费打断对手正在进行的移动，再向他的方向前进3格，盖伏着打就是干净的位移反制——对手快踩到交互格时直接掐断。它是混沌[移动]道具，在予(水着)队里视为理智[移动]道具，每次使用回1音韵、往后打的伤害也变理智；雨宫羽奈在场时每用它一次追加1点理智伤害，椎名小春则白拿1点先机。",
         "image_url": "assets/images/ui2/img_MNhUyBOigo.webp?v=8",
         "_category": "item_single",
         "dims": {
            "cost": 7.8,
            "flex": 6.8,
            "synergy": 7.8,
            "stable": 6.2,
            "tempo": 7.8,
            "impact": 8.5
         },
         "brief": "优秀，协同性高，打断移动反推3格，猎手越多越疼。",
         "rating_version": "v3"
      },
      {
         "name": "柔软枕头",
         "cost": 2,
         "attribute": "热忱",
         "type": "移动",
         "effect": "自己回合使用，回自身3同步并前进3格",
         "sp": "把墓地的此卡移出游戏发动：前进3-6格",
         "score": 8,
         "grade": "A+",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "魔法清点名单",
            "魔法蓝图",
            "设计师的直尺",
            "现实间里绪",
            "能量饮料"
         ],
         "combo_notes": "2费回3同步再前进3格，本身就是位移队最顺的续航；更狠的是SP——把墓地的它移出游戏还能再前进3到6格。真正的闭环在魔法清点名单：枕头只要2费，名单能从被移出游戏的卡里把它捞回手，于是“枕头前进、进墓移出、名单捞回”可以反复跑，位移再配设计师的直尺（每6格2点理智伤害）变现。",
         "image_url": "assets/images/ui2/img_UAmTOmSfVB.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8.5,
            "flex": 7.8,
            "synergy": 6.5,
            "stable": 8.5,
            "tempo": 8.5,
            "impact": 8.4
         },
         "brief": "强势，费用效率高、稳定性高，位移回同步可循环。",
         "rating_version": "v3"
      },
      {
         "name": "执勤证明",
         "cost": 3,
         "attribute": "混沌",
         "type": "移动",
         "effect": "打断自己正在进行的移动，之后立即前往地图任意一格。适用后自己下一次移动位移量固定为1(不可驱散)",
         "sp": "队伍中每有一名[位移手]都会让这张卡的使用时消耗的音韵值-1",
         "score": 7.5,
         "grade": "A",
         "archetypes": [
            "位移队",
            "控场队"
         ],
         "recommended_with": [
            "现实间里绪",
            "予(水着)",
            "星奈(水着)",
            "设计师的直尺",
            "猎手爪链",
            "小仓霞"
         ],
         "combo_notes": "凑满现实间里绪、予(水着)、星奈(水着)这三名[位移手]就能把3费减到0费，等于白拿一次全图瞬移。它是移动类卡，先完成当前一段位移再用它跳走，就能避开后续追击与路障。跳完那一次位移被锁成1格不可驱散，所以别接设计师的直尺或能量饮料，靠小仓霞、星奈(水着)的到达效果收尾更稳。",
         "image_url": "assets/images/ui2/img_xnIcNjn6LF.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 7.8,
            "flex": 7,
            "synergy": 7.3,
            "stable": 7.5,
            "tempo": 7.8,
            "impact": 7.7
         },
         "brief": "3费全图瞬移；3名位移手可减到0费，之后1格位移是硬代价。",
         "rating_version": "v3"
      },
      {
         "name": "碰碰冰茶",
         "cost": 1,
         "attribute": "无序",
         "type": "投掷",
         "effect": "自己回合选一名玩家，其下次投掷改为2枚6面骰(因此次投掷造成的判定伤害-4)",
         "sp": "完成投掷后回2同步",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "判定伤害队",
            "控场队"
         ],
         "recommended_with": [
            "20面骰",
            "颠倒骰子",
            "遥控骰子",
            "再来一次招待券",
            "小沙香琉璃",
            "入间予"
         ],
         "combo_notes": "它是把对手下次投掷改成2枚6面骰，判定伤害直接-4，纯削弱，别给自己人用。要减伤就叠20面骰，-8再-4，能把对手一次判定压到近0。想反过来吃收益就跟小沙香琉璃、入间予组队，全队判定伤害+1，再拿再来一次招待券、遥控骰子多刷几轮投掷，把2同步回手成循环。",
         "image_url": "assets/images/ui2/img_vYloMrqWFL.webp?v=9",
         "_category": "item_single",
         "dims": {
            "cost": 8,
            "flex": 7.5,
            "synergy": 7.2,
            "stable": 6.8,
            "tempo": 8,
            "impact": 7.7
         },
         "brief": "1费把对手投掷改成2d6并-4判定伤害，回2同步，是判定队的反向压制件。",
         "rating_version": "v3"
      },
      {
         "name": "拦路者",
         "cost": 1,
         "attribute": "无序",
         "type": "移动",
         "effect": "\"Stop!此路不通！\" 自己的回合选择地图上的一个格子才能发动，在那个格子上放置路障。路障放置期间如果有玩家的移动路径经过路障且终点不为路障所在格则强制改为前往路障所在格；除非有玩家被路障阻止了一次移动，否则路障不会消失。（可以将这张卡盖伏来在其他玩家回合使用）",
         "sp": "路障成功阻止玩家移动后自己可以前进3格。",
         "score": 6.7,
         "grade": "B",
         "archetypes": [
            "控场队",
            "位移队"
         ],
         "recommended_with": [
            "侦探放大镜",
            "狡黠之跃",
            "风纪委员的手段",
            "小仓霞",
            "雨宫羽奈",
            "绿宝之杖·择"
         ],
         "combo_notes": "提前盖伏，等对手移动路径穿过路障那一格再翻，把它的终点强制改成路障格，直接废掉一次大位移或撤离。拦停成功自己就能前进3格，所以先放好路障再用侦探放大镜、风纪委员的手段铺路。雨宫羽奈用[移动]道具后能追加1理智伤害，小仓霞可借新位置换手牌，把这次拦停变成一次节奏回收入口。",
         "image_url": "assets/images/ui2/img_0ke1FyYmtn.webp?v=10",
         "_category": "item_single",
         "dims": {
            "cost": 7.3,
            "flex": 6.8,
            "synergy": 6.5,
            "stable": 5.8,
            "tempo": 7.3,
            "impact": 6.5
         },
         "brief": "可盖伏的路障，强制改对手移动终点，拦停后自己前进3格。",
         "rating_version": "v3"
      },
      {
         "name": "崩塌之乌托邦",
         "cost": 1,
         "attribute": "混沌",
         "type": "单次",
         "card_type": "道具/单次",
         "image_url": "assets/images/ui2/img_rkxp2U3sUX.webp?v=10",
         "effect": "终究是黄粱一梦罢了。自己或其他玩家的回合，有玩家发动了包含把卡（道具卡、事件卡、馈赠卡、乐谱卡）加入手卡或送入墓地的效果时可以把这张卡送入墓地来发动，那个效果无效。",
         "tags": [
            "反制"
         ],
         "score": 7.3,
         "grade": "B+",
         "dims": {
            "cost": 8.5,
            "flex": 8,
            "synergy": 6.5,
            "stable": 6.2,
            "tempo": 8.5,
            "impact": 7
         },
         "brief": "1费的入墓反制，专否加手与送墓效果，控场反击件。",
         "_category": "item_single",
         "archetypes": [
            "控场队",
            "资源运转队"
         ],
         "recommended_with": [
            "露璐缇雅·爱德华",
            "宁雨清",
            "小野伊织",
            "搜查令",
            "黑色卡片",
            "巧匠之手"
         ],
         "combo_notes": "费用1，捏在手里或直接送墓都能发，对手只要用抽卡、回收、送墓类效果把卡加手或入墓就整个抹掉，对靠抽卡起节奏的队伍最致命，一次否掉攒资源的那个回合。己方纯亏费，所以配露璐缇雅·爱德华、黑色卡片这类能自给资源的运转卡，把反制位空出来而不影响自己滚雪球。",
         "rating_version": "v3"
      },
      {
         "name": "先哲之\"馈赠\"",
         "cost": 1,
         "attribute": "热忱",
         "type": "单次",
         "card_type": "道具/单次",
         "image_url": "assets/images/ui2/img_Wk4wr3SIRr.webp?v=11",
         "effect": "一位先哲的密藏，上面详尽记述了她伟大的思想以及……体术。自己的回合才能使用。抽一张卡然后选自己的手卡或区域内的至多两张卡送入墓地。SP：把墓地的这张卡移出游戏可以发动，对一名其他玩家造成2点热忱属性伤害。",
         "tags": [
            "侵略"
         ],
         "score": 8.8,
         "grade": "S+",
         "dims": {
            "cost": 8.8,
            "flex": 8.5,
            "synergy": 8.3,
            "stable": 7.8,
            "tempo": 8.8,
            "impact": 9.6
         },
         "brief": "1费抽一弃二，墓地SP移出打2热忱，筛选兼送墓引擎。",
         "_category": "item_single",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "小沙香琉璃",
            "小野结衣",
            "黑色卡片",
            "永奏进行曲",
            "来自地狱的盒子",
            "狼牙鹰爪"
         ],
         "combo_notes": "1费先抽一，再把手卡或区域最多两张送墓，是干净的手牌筛选与主动送墓口。配永奏进行曲，两次送墓正好往它每3张进墓的计数里添两张；配小野结衣，对手墓地被你压少还能吃她的增伤条件。它自己进墓后移出游戏就能打2点热忱伤害，配狼牙鹰爪或来自地狱的盒子把它捞回反复利用最赚。",
         "sp": "把墓地的这张卡移出游戏可以发动，对一名其他玩家造成2点热忱属性伤害。",
         "rating_version": "v3"
      },
      {
         "name": "贪欲者的烙印",
         "cost": 2,
         "attribute": "混沌",
         "type": "单次",
         "card_type": "道具/单次",
         "image_url": "assets/images/ui2/card_tanyu_v2.webp?v=10",
         "effect": "贪婪之徒，永不满足。对自己造成5点混沌属性伤害，那之后抽一张。SP：这张卡每次进入墓地都会为自己积累一个贪欲烙印(上限积累7个)。贪欲烙印：每持有一个贪欲烙印会获得效果：每次获取音韵值时，那个量+1；每次受到伤害时，那次最终伤害+1，这个效果可以叠加。",
         "tags": [
            "丰沛"
         ],
         "_category": "item_single",
         "dims": {
            "cost": 5.5,
            "flex": 7,
            "synergy": 8,
            "stable": 7.5,
            "tempo": 5.5,
            "impact": 9.7
         },
         "score": 7.7,
         "grade": "A",
         "brief": "2费自伤5抽1；入墓叠烙印，音韵获取与承受伤害双加。",
         "archetypes": [
            "资源运转队",
            "判定伤害队"
         ],
         "recommended_with": [
            "黑色卡片",
            "巧匠之手",
            "核心的供给者",
            "小野结衣",
            "永奏进行曲",
            "来自地狱的盒子"
         ],
         "combo_notes": "2费先自伤5点混沌再抽1，主动往墓地送；每次进墓就攒一个烙印，最多7个。烙印让每次获得的音韵+1、每次受到的最终伤害+1，靠巧匠之手（献祭次数+1）每回合多次献祭送墓，几个回合就能把印记堆满。配合永奏进行曲，送墓正好推进它每3张进墓的计数；也可拿来自地狱的盒子把它反复捞回再送墓叠印记。",
         "rating_version": "v3"
      },
      {
         "name": "镌刻的艺术",
         "cost": 0,
         "attribute": "混沌",
         "rule_attr": "无序",
         "type": "单次",
         "effect": "这份思念是否过于沉重？这张卡在规则上还能当作无序属性的卡使用。这张卡需要支付7点同步值才能使用，从牌组把一张混沌属性的卡加入手卡。",
         "sp": "把墓地的这张卡移出游戏才能发动，选这张卡以外的自己被移出游戏的一张卡放回墓地，如果放回的是混沌属性的卡还能改为把那张卡加入手卡。",
         "score": 7.6,
         "grade": "A",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "血之佑戒·红泪拉克莎",
            "妖刀五月雨",
            "永奏进行曲",
            "星奈(水着)",
            "Huginn&Muninn"
         ],
         "combo_notes": "镌刻真正花的是同步值：支付7点同步，从牌组换一张混沌属性的卡到手——等于把一次抽卡变成「精确取用」，越早开越容易拿到队伍的key牌。它本身费用是0，所以节奏只受同步值限制，适合与血之佑戒·红泪拉克莎、妖刀五月雨这类同样吃同步值的卡错开回合使用（同步是共同的燃料池，别在同一回合抢）。规则上它还当作无序属性，能补卡组的无序道具位。SP 能从移出区把一张卡捞回墓地、混沌卡还能直接拿回手，和永奏进行曲、Huginn&Muninn 这类会大量移出/送墓的卡形成回收闭环。",
         "image_url": "assets/images/ui2/img_VK0GAj3BqV.webp?v=12",
         "_category": "item_single",
         "card_type": "道具/单次",
         "tags": [
            "战术"
         ],
         "dims": {
            "cost": 7,
            "flex": 6,
            "synergy": 7.5,
            "stable": 7,
            "tempo": 7,
            "impact": 9.1
         },
         "brief": "合格可用，协同性尚可、泛用性偏低，用7点同步换精准检索。",
         "rating_version": "v3"
      },
      {
         "name": "典籍之残页",
         "cost": 1,
         "attribute": "无序",
         "type": "丰沛",
         "effect": "可别因为是残页就小看它了。\n自己的回合才能使用，从牌组把一张角色携带卡（攻击卡或技能卡）加入手卡。",
         "sp": "这张卡因为卡的效果而被送入墓地的场合可以从以下效果中选择一项发动：①选墓地或移出游戏一张角色携带卡加入手卡，然后自己失去2点同步值。②选手卡一张角色携带卡送入墓地，然后自己回复3点音韵值。",
         "score": 8.5,
         "grade": "S",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "宁雨清",
            "入间予",
            "永奏进行曲",
            "来自地狱的盒子",
            "音叉"
         ],
         "combo_notes": "1费从牌组精确取一张角色携带卡（攻击卡或技能卡），是\"把牌组当工具箱\"的检索位：越早开越容易摸到队伍的关键携带卡，且只花1费，节奏极轻。SP 走墓地路线——被效果送墓时可以再选一张携带卡入手（自己失去2点同步值），或把手卡一张携带卡送墓换回3点音韵值；前者是二次检索、后者是把手里的多余携带卡换成音韵。和宁雨清、入间予这类\"抽卡回音韵／每3次投掷回音韵\"的角色同队时，检索带来的额外抽卡还能再转成资源。",
         "image_url": "assets/images/ui2/card_dianji_canye.webp?v=5",
         "_category": "item_single",
         "card_type": "道具/单次",
         "tags": [
            "丰沛"
         ],
         "dims": {
            "cost": 9,
            "flex": 6.5,
            "synergy": 8,
            "stable": 8,
            "tempo": 9,
            "impact": 9.5
         },
         "brief": "强势，1费精确检索角色携带卡；入墓还能再换一次。",
         "rating_version": "v3"
      },
      {
         "name": "荷鲁斯之眼",
         "cost": 2,
         "attribute": "无序",
         "type": "反制",
         "effect": "凝视深渊，或者被深渊所凝视。\n自己或其他玩家的回合把这张卡送入墓地才能发动，直到本回合结束前自己每次受到伤害后回复1点音韵值。",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "控场队",
            "判定伤害队"
         ],
         "recommended_with": [
            "现实间冬马",
            "小野葵",
            "风纪委员臂章"
         ],
         "combo_notes": "它不是\"打出\"而是\"送墓\"才发动：只要本回合内被送进墓地，就能在本回合结束前每次受伤后回1点音韵值。所以它是**抗压件**——自己回合主动弃掉、配合弃卡类效果送墓即可开启；对方回合被破坏送墓也同样生效，等于把一次被打变成持续回血。定位是反打/续航，适合与需要吃伤害换收益的卡（如风纪委员臂章那类以血换效果）搭配，把\"被打\"量化成资源。",
         "image_url": "assets/images/ui2/card_helusi_zhiyan.webp?v=4",
         "_category": "item_single",
         "card_type": "道具/单次",
         "tags": [
            "反制"
         ],
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 7,
            "stable": 6.5,
            "tempo": 8,
            "impact": 6.8
         },
         "brief": "合格，入墓换\"受伤即回音韵\"，防反打时很稳。",
         "rating_version": "v3"
      },
      {
         "name": "金刚镯",
         "cost": 2,
         "attribute": "理智",
         "type": "增益",
         "effect": "东方僧侣的伴身之物，具有增强气力削弱对手的能力。\n对自己造成一次6面骰判定伤害，那之后增加自身1点攻击力。",
         "sp": "自己受到来自攻击力小于自身的玩家的伤害时可以将墓地的此卡移出游戏来发动，抵消那次伤害。",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "快攻侵略队",
            "判定伤害队"
         ],
         "recommended_with": [
            "木原光太郎",
            "热忱攻击卡"
         ],
         "combo_notes": "2费对自己造成一次6面骰判定伤害（1~6，自己担着），之后**永久**攻击力+1：属于\"用当前同步值买长期输出\"的卡，越早开收益越长。风险是自己那一下是真伤，适合同步值余量充足、或本队有回复/护盾手段的时候开。SP 是防守面——当承受来自攻击力比自身低的玩家的伤害时，可以把墓地的它移出游戏来直接抵消那次伤害，等于给低攻对手留了一手保险。",
         "image_url": "assets/images/ui2/card_jingangzhuo.webp?v=4",
         "_category": "item_single",
         "card_type": "道具/单次",
         "tags": [
            "增益"
         ],
         "dims": {
            "cost": 7.5,
            "flex": 6.5,
            "synergy": 6.5,
            "stable": 6.5,
            "tempo": 7.5,
            "impact": 7.8
         },
         "brief": "合格，自伤换永久攻击力+1，SP能抵消一次伤害。",
         "rating_version": "v3"
      },
      {
         "name": "无首刺虫",
         "cost": 1,
         "attribute": "无序",
         "type": "反制",
         "effect": "来自遥远古国的奇妙生物。\n自己或其他玩家的回合有玩家造成伤害时可以舍弃此卡来发动，那次最终伤害-75%。那之后自己失去3点同步值。",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "控场队",
            "判定伤害队"
         ],
         "recommended_with": [
            "松山惠",
            "小野葵"
         ],
         "combo_notes": "1费的反制件，时机是\"任意玩家回合内有玩家造成伤害时\"，舍弃它就能把**那次最终伤害-75%**——对高伤（尤其10点以上）的一击几乎等于免除，代价是自己失去3点同步值。判断点是\"这次伤害是否值得用3点同步去换\"：对方大伤害/连锁爆发时非常值，小伤害就别用。它是纯粹的防守反击组件，适合同步值宽裕、且需要顶住对手爆发轮次的控场队。",
         "image_url": "assets/images/ui2/card_wushou_cichong.webp?v=4",
         "_category": "item_single",
         "card_type": "道具/单次",
         "tags": [
            "反制"
         ],
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 6.5,
            "stable": 6.5,
            "tempo": 8,
            "impact": 6.9
         },
         "brief": "合格，1费把一次最终伤害砍掉75%，代价3点同步。",
         "rating_version": "v3"
      },
      {
         "name": "永眠之棺",
         "cost": 2,
         "attribute": "混沌",
         "type": "反制",
         "effect": "据说在棺材内住着一只粘人的恶魔。\n自己或其他玩家的回合内，选场上一张卡为对象发动，那张卡直到本回合结束前效果无效。",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "控场队"
         ],
         "recommended_with": [
            "露璐缇雅·爱德华",
            "妖刀五月雨"
         ],
         "combo_notes": "2费、任意回合可用：选场上**一张卡**为对象发动，那张卡直到本回合结束前**效果无效**——是\"这一回合先把你那张卡按住\"的即时解，用来打断对手的关键效果链或压住对方永续/领域的收益。因为它选的是\"场上一张卡\"，所以既能压制对方，也能在自己回合做出取舍（例如让某张卡的负面效果本回合不生效）。配合需要抢先手的快攻轮次，能有效削掉对手一回合的收益。",
         "image_url": "assets/images/ui2/card_yongmian_zhiguan.webp?v=5",
         "_category": "item_single",
         "card_type": "道具/单次",
         "tags": [
            "反制"
         ],
         "dims": {
            "cost": 8,
            "flex": 7,
            "synergy": 7,
            "stable": 6.5,
            "tempo": 8,
            "impact": 6.8
         },
         "brief": "合格，2费让场上一张卡直到回合结束效果无效。",
         "rating_version": "v3"
      }
   ],
   "gift_cards": [
      {
         "name": "200$",
         "number": 1,
         "type": "金币",
         "effect": "获得200金币",
         "flavor": "少量金币，眨眼的功夫就会花完，但积少成多总是有用的不是吗。",
         "image_url": "assets/images/img_gBJhY1CYEC.webp?v=1",
         "score": 6.7,
         "grade": "B",
         "inspire": 2,
         "_category": "gift_cards",
         "dims": {
            "cost": 8.5,
            "flex": 6,
            "synergy": 4,
            "stable": 9,
            "tempo": 8.5,
            "impact": 6.5
         },
         "brief": "稳定性高但协同性最低，200 金币仅够补零头凑门槛。",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "集中",
            "木原光太郎",
            "智能手机",
            "善意面具",
            "黑色卡片"
         ],
         "combo_notes": "馈赠里最薄的一张，价值全在补零头：专属携带卡『集中』给 500、木原光太郎 SP 首次献祭直接给 700，加上这 200 都能凑过智能手机一次等价交换的 700（+1 攻击或 3 点理智伤害）。凑满 500 时善意面具能换成 1 点最终伤害。它自己买不起任何门槛，只剩替神社 2000 补零头。",
         "rating_version": "v3"
      },
      {
         "name": "500$",
         "number": 2,
         "type": "金币",
         "effect": "获得500金币",
         "flavor": "不少的金币，携带在身上会有一定安全感。",
         "image_url": "assets/images/img_RyIra6KCxm.webp?v=1",
         "score": 7,
         "grade": "B+",
         "inspire": 3,
         "_category": "gift_cards",
         "dims": {
            "cost": 9,
            "flex": 6.5,
            "synergy": 4,
            "stable": 9.5,
            "tempo": 9,
            "impact": 6.8
         },
         "brief": "稳定性最高的一档，500 金币正好踩中多道门槛价。",
         "archetypes": [
            "资源运转队",
            "快攻侵略队"
         ],
         "recommended_with": [
            "赌徒游戏",
            "智能手机",
            "善意面具",
            "黑色卡片",
            "共鸣者"
         ],
         "combo_notes": "500 正好踩中几道门槛价：刚好付得起赌徒游戏，木原家族可多投一枚 6 面骰；也刚好抵智能手机加一次等价交换的 500，或善意面具 1 点增伤。神社抽签一次要 2000 金币，四张 500$ 才够一次。别和小野伊织同队，他被动把 500$ 剔出馈赠池；共鸣者剔 200$ 才算帮它抬概率。",
         "rating_version": "v3"
      },
      {
         "name": "Noise(>10)",
         "number": 2,
         "type": "校准",
         "effect": "进行Noise级别的校准：使用1枚20面骰进行1次投掷，结果大于10则成功。成功完成校准后降低自身1点入迷值。",
         "success_rate": "50%",
         "image_url": "assets/images/img_g9AH2dwzNl.webp?v=1",
         "score": 6.3,
         "grade": "C",
         "archetypes": [
            "破局队"
         ],
         "inspire": 2,
         "_category": "gift_cards",
         "dims": {
            "cost": 8.5,
            "flex": 6.5,
            "synergy": 5.5,
            "stable": 5,
            "tempo": 8.5,
            "impact": 5.3
         },
         "brief": "费用效率高、稳定性偏低，命中全看这一次 20 面骰。",
         "recommended_with": [
            "遥控骰子",
            "特制手套",
            "共鸣者",
            "小野伊织",
            "里绪(水着)"
         ],
         "combo_notes": "和声的廉价版：一半概率降 1 入迷，命中率靠改骰兜底：遥控骰子或特制手套把点数改成 11 以上就能必成。共鸣者上场后池子剔掉 200$，由 6 张压成 5 张，Noise 与和声合计占比升到 60%。伊织与里绪(水着)只负责把校准卡捞上来，他的改点在这个版本帮不上（选 2 必败）。",
         "rating_version": "v3"
      },
      {
         "name": "Noise(≤10)",
         "number": 2,
         "type": "校准",
         "effect": "进行Noise级别的校准：使用1枚20面骰进行1次投掷，结果小于等于10则成功。成功完成校准后降低自身1点入迷值。",
         "success_rate": "50%",
         "image_url": "assets/images/img_tpECuBlVSb.webp?v=1",
         "score": 6.3,
         "grade": "C",
         "archetypes": [
            "破局队"
         ],
         "inspire": 2,
         "_category": "gift_cards",
         "dims": {
            "cost": 8.5,
            "flex": 6.5,
            "synergy": 5.5,
            "stable": 5,
            "tempo": 8.5,
            "impact": 5.3
         },
         "brief": "同价位下唯一能被伊织被动锁成必成的降入迷件。",
         "recommended_with": [
            "小野伊织",
            "遥控骰子",
            "共鸣者",
            "特制手套",
            "乐谱碎片·序幕"
         ],
         "combo_notes": "被伊织被动锁死的一张：他的『投掷结果可在其和 2 中选一项』直接选 2，2≤10 必成，等于稳定降 1 入迷。手里没有伊织，就用遥控骰子或特制手套改点。共鸣者剔掉 200$ 后池子只剩 5 张，三张校准卡合计占比从 50% 涨到 60%；乐谱碎片·序幕的三选一还能多抽一张馈赠来碰它。",
         "rating_version": "v3"
      },
      {
         "name": "和声",
         "number": 3,
         "type": "校准",
         "effect": "进行和声级别的校准：使用1枚20面骰进行1次投掷，结果大于等于14则成功。成功完成校准后降低自身2点入迷值。",
         "success_rate": "35%",
         "image_url": "assets/images/img_WaE5tlQ25w.webp?v=1",
         "score": 6.6,
         "grade": "B",
         "archetypes": [
            "破局队"
         ],
         "inspire": 3,
         "_category": "gift_cards",
         "dims": {
            "cost": 8.5,
            "flex": 6.5,
            "synergy": 6.5,
            "stable": 4.8,
            "tempo": 8.5,
            "impact": 5.7
         },
         "brief": "协同性略高、稳定性最差，35% 命中换 2 点入迷。",
         "recommended_with": [
            "里绪(水着)",
            "遥控骰子",
            "特制手套",
            "共鸣者",
            "小野伊织"
         ],
         "combo_notes": "六张馈赠里单张收益最高的：≥14 只有 35% 命中，成功一次却降 2 点入迷，配遥控骰子或特制手套改点可以直接锁定。获取端最稳的是里绪(水着)，她首次抽馈赠必定拿到和声，等于白送一次双降。共鸣者与伊织分别剔掉 200$ 和 500$，两张同时在时馈赠池只剩 4 张，和声占比从 1/6 抬到 1/4。",
         "rating_version": "v3"
      },
      {
         "name": "1000$",
         "number": 4,
         "type": "金币",
         "effect": "获得1000金币",
         "flavor": "大量的金币，其数量之多就连予也会为之动容。",
         "image_url": "assets/images/img_EUcoM94UDI.webp?v=1",
         "score": 7.2,
         "grade": "B+",
         "inspire": 4,
         "_category": "gift_cards",
         "dims": {
            "cost": 9.5,
            "flex": 6.5,
            "synergy": 4,
            "stable": 9.8,
            "tempo": 9.5,
            "impact": 6.9
         },
         "brief": "产出最高的馈赠，费用效率极高、稳定性满档。",
         "archetypes": [
            "资源运转队",
            "破局队"
         ],
         "recommended_with": [
            "黑色卡片",
            "智能手机",
            "善意面具",
            "御神签·大吉",
            "赌徒游戏"
         ],
         "combo_notes": "馈赠池产出最高的一张：1000 金币正好是神社抽签 2000 的一半，两张 1000$ 就能抽一次御神签，抽到大吉就再降 2 入迷、回 3 音韵。日常喂智能手机的 700 等价交换（+1 攻击或 3 点理智伤害），或当善意面具的 2 点增伤燃料（每 500 金币 +1）。赌徒游戏入场花 500 还剩 500，可再赌一轮。",
         "rating_version": "v3"
      }
   ],
   "music_cards": [
      {
         "name": "乐谱碎片·序幕",
         "number": 2,
         "inspiration_gain": 2,
         "note": "获得时立即给予2点激励点数",
         "options": [
            "获得1点引导核心",
            "抽取1张馈赠卡",
            "进入过载状态，持续3次行动"
         ],
         "image_url": "assets/images/img_IdcxSaltiv.webp?v=1",
         "score": 8.2,
         "grade": "A+",
         "inspire": 2,
         "effect": "获得时立即给予2点激励点数。三选一：获得1点引导核心；抽取1张馈赠卡；进入过载状态，持续3次行动。过载：持续期间内每因使用而让卡进入墓地的场合抽1张。每以此法抽一张牌时，过载剩余时间减少一次行动。",
         "_category": "music_cards",
         "dims": {
            "cost": 8.5,
            "flex": 7.8,
            "synergy": 7,
            "stable": 9,
            "tempo": 8.5,
            "impact": 8.6
         },
         "brief": "免费拿2点激励加三选一，稳定性满分；过载只够3次行动，S级补件。",
         "archetypes": [
            "资源运转队",
            "破局队"
         ],
         "recommended_with": [
            "核心的供给者",
            "共鸣者",
            "小野伊织",
            "黑色卡片"
         ],
         "combo_notes": "2点激励是全场最低档，值钱的全在三选一：先摆好核心的供给者再选引导核心，能立刻吃一次它升级后的加攻/回收/四面骰奖励；要手牌就改抽馈赠，共鸣者剔掉200$、小野伊织剔掉500$后，更容易摸到Noise和声清入迷。过载只够3次行动，留给黑色卡片这种每回合额外抽1张的回合用。",
         "rating_version": "v3"
      },
      {
         "name": "乐谱碎片·渐起",
         "number": 3,
         "inspiration_gain": 3,
         "note": "获得时立即给予3点激励点数",
         "options": [
            "获得1点引导核心",
            "抽取1张馈赠卡",
            "前进/后退2格"
         ],
         "image_url": "assets/images/img_VCzoMObTzi.webp?v=1",
         "score": 8.3,
         "grade": "A+",
         "inspire": 3,
         "effect": "获得时立即给予3点激励点数。三选一：获得1点引导核心；抽取1张馈赠卡；前进/后退2格。",
         "_category": "music_cards",
         "dims": {
            "cost": 8.7,
            "flex": 8,
            "synergy": 7.2,
            "stable": 9,
            "tempo": 8.7,
            "impact": 8.7
         },
         "brief": "免费3激励＋2格位移，稳定S级；引导核心可直送 Lv4 破点。",
         "archetypes": [
            "资源运转队",
            "位移队",
            "破局队"
         ],
         "recommended_with": [
            "核心的供给者",
            "钢筋铁肘",
            "现实间里绪",
            "共鸣者"
         ],
         "combo_notes": "3点激励刚好把 Lv1 顶到 Lv3，再拿引导核心直接上 Lv4，里绪带钢筋铁肘时这一档正是伤害从3涨到4的破点，越早吃越赚。2格位移用来补最后一脚踩公交站或灵感格刚好。缺牌时改抽馈赠，共鸣者把200$剔出奖池，和声和Noise更好出。",
         "rating_version": "v3"
      },
      {
         "name": "乐谱碎片·回响",
         "number": 4,
         "inspiration_gain": 4,
         "note": "获得时立即给予4点激励点数",
         "options": [
            "获得1点引导核心",
            "抽取1张馈赠卡",
            "前进/后退3格"
         ],
         "image_url": "assets/images/img_qje6aeAIwP.webp?v=1",
         "score": 8.5,
         "grade": "S",
         "inspire": 4,
         "effect": "获得时立即给予4点激励点数。三选一：获得1点引导核心；抽取1张馈赠卡；前进/后退3格。",
         "_category": "music_cards",
         "dims": {
            "cost": 8.9,
            "flex": 8.2,
            "synergy": 7.5,
            "stable": 9,
            "tempo": 8.9,
            "impact": 8.9
         },
         "brief": "免费4激励＋3格位移，费用与泛用再上一档的S级万能补件。",
         "archetypes": [
            "资源运转队",
            "位移队",
            "破局队"
         ],
         "recommended_with": [
            "核心的供给者",
            "设计师的直尺",
            "现实间里绪",
            "共鸣者"
         ],
         "combo_notes": "4点激励从 Lv1 上到 Lv3 还剩1点，再拿1点引导核心就能直送 Lv4，所以先铺核心的供给者再选核心，升级奖励连吃两次。3格位移单看不多，和设计师的直尺的前进4格叠在同一回合，就能把里绪每累计7格换一次判定伤害的进度冲满。缺牌就抽馈赠。",
         "rating_version": "v3"
      },
      {
         "name": "乐谱碎片·高涨",
         "number": 5,
         "inspiration_gain": 5,
         "note": "获得时立即给予5点激励点数",
         "options": [
            "获得1点引导核心",
            "抽取1张馈赠卡",
            "前进/后退4格"
         ],
         "image_url": "assets/images/img_YbvDbFDiqJ.webp?v=1",
         "score": 8.7,
         "grade": "S",
         "inspire": 5,
         "effect": "获得时立即给予5点激励点数。三选一：获得1点引导核心；抽取1张馈赠卡；前进/后退4格。",
         "_category": "music_cards",
         "dims": {
            "cost": 9,
            "flex": 8.4,
            "synergy": 7.8,
            "stable": 9,
            "tempo": 9,
            "impact": 9
         },
         "brief": "免费5激励＋4格位移，位移档终于够用，S级位移队补件。",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "能量饮料",
            "设计师的直尺",
            "狩猎之少女",
            "核心的供给者"
         ],
         "combo_notes": "4格位移是这批乐谱里第一个真正好用的位移档：盖一张能量饮料把这次移动翻倍到8格，一回合就够设计师的直尺吃到每6格2点理智伤害，也刚好越过狩猎之少女“移动超过6格抽1张馈赠卡”的SP线。等级方向照旧先摆核心的供给者，再选引导核心连吃升级奖励。",
         "rating_version": "v3"
      },
      {
         "name": "乐谱碎片·尾声",
         "number": 6,
         "inspiration_gain": 6,
         "note": "获得时立即给予6点激励点数",
         "options": [
            "获得1点引导核心",
            "抽取1张馈赠卡",
            "前进/后退5格"
         ],
         "image_url": "assets/images/img_TXaVuOWff7.webp?v=1",
         "score": 8.9,
         "grade": "S+",
         "inspire": 6,
         "effect": "获得时立即给予6点激励点数。三选一：获得1点引导核心；抽取1张馈赠卡；前进/后退5格。",
         "_category": "music_cards",
         "dims": {
            "cost": 9.2,
            "flex": 8.5,
            "synergy": 8.2,
            "stable": 9,
            "tempo": 9.2,
            "impact": 9.2
         },
         "brief": "免费6激励＋5格位移，数值与协同接近顶格的S级。",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "谢幕",
            "钢筋铁肘",
            "核心的供给者",
            "现实间里绪"
         ],
         "combo_notes": "尾声给6点，接上谢幕的7点，两段共13点，够从 Lv5 推到 Lv7，钢筋铁肘正好在这档从3点变成4点伤害。5格位移配里绪每累计7格换判定伤害的节奏，比小档乐谱更容易凑够格数。等级方向仍然先摆核心的供给者，再用引导核心白拿一级。",
         "rating_version": "v3"
      },
      {
         "name": "乐谱碎片·谢幕",
         "number": 7,
         "inspiration_gain": 7,
         "note": "获得时立即给予7点激励点数",
         "options": [
            "获得1点引导核心",
            "抽取1张馈赠卡",
            "进入过载状态，直到本场游戏结束"
         ],
         "image_url": "assets/images/img_nnUdIaSfOk.webp?v=1",
         "score": 9.1,
         "grade": "S+",
         "inspire": 7,
         "effect": "获得时立即给予7点激励点数。三选一：获得1点引导核心；抽取1张馈赠卡；进入过载状态，直到本场游戏结束。过载：持续期间内每因使用而让卡进入墓地的场合抽1张。",
         "_category": "music_cards",
         "dims": {
            "cost": 9.4,
            "flex": 8.6,
            "synergy": 8.5,
            "stable": 9,
            "tempo": 9.4,
            "impact": 9.4
         },
         "brief": "免费7激励＋全程过载，本批效率与协同最高的S级核心。",
         "archetypes": [
            "资源运转队"
         ],
         "recommended_with": [
            "永奏进行曲",
            "黑色卡片",
            "木原光太郎",
            "核心的供给者"
         ],
         "combo_notes": "过载挂到游戏结束，之后每次因使用而送墓都补1张手牌：配黑色卡片每回合的额外抽卡，手牌越滚越多，用掉的卡全变成永奏进行曲的无序伤害。7点激励在 Lv6 之后正好是一整级，出场前先铺核心的供给者，选引导核心能连吃两次升级奖励。",
         "rating_version": "v3"
      }
   ],
   "event_cards": [
      {
         "name": "交互冲动",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "触发者立即瞬移至最近的交互格，那之后获得500$。交互格：商城、公交/地铁站、配电室和标明可交互的格子。[入间枫]总是被各种甜品吸引，其触发时改为前往任意一个交互格且获得1000$，若[入间予]也在场则改为获得[入间予]2000$。",
         "image": "assets/images/img_KlpWEtQ3do.webp?v=1",
         "image_url": "assets/images/img_KlpWEtQ3do.webp?v=1",
         "score": 7.1,
         "grade": "B+",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 9,
            "flex": 6.5,
            "synergy": 6,
            "stable": 7,
            "tempo": 9,
            "impact": 6.5
         },
         "brief": "零费定向跳点加现金，吃入间枫入间予联动收益翻倍",
         "recommended_with": [
            "入间枫",
            "入间予",
            "小仓霞",
            "智能手机",
            "逃脱"
         ],
         "combo_notes": "只有入间枫触发时才升级成任选交互格并拿1000$，入间予在场再抬到2000$，带这对姐妹就是把随机事件变成定向跳点加现金。瞬移落点多在公交或地铁站，小仓霞的编组让她到达公共站后免判定直接换乘，落点立刻变成二次位移。拿到的钱喂给智能手机的等价交换换攻击力。",
         "rating_version": "v3"
      },
      {
         "name": "即兴演出",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "弹奏者投掷2枚6面骰，根据结果执行对应效果：1.<8，可以回复3点音韵值；2.=8，可以回复1名玩家1点入迷值；3.>8，可以降低自身1点入迷值。[松山惠]触发时可以使用3枚6面骰并且立即回复3点音韵值。",
         "image": "assets/images/img_d96Q2Pq2Vu.webp?v=1",
         "image_url": "assets/images/img_d96Q2Pq2Vu.webp?v=1",
         "score": 6.8,
         "grade": "B",
         "archetypes": [
            "资源运转队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 8.5,
            "flex": 7,
            "synergy": 6.5,
            "stable": 5.5,
            "tempo": 8.5,
            "impact": 6
         },
         "brief": "零费回音韵并压入迷，稳定性偏低，靠松山惠抬上限",
         "recommended_with": [
            "松山惠",
            "入间予",
            "里尔亚斯·斯塔芙莉娅斯特",
            "共鸣者"
         ],
         "combo_notes": "低于8回3音韵、高于8压自身1点入迷；松山惠触发时改用三枚骰还白送3音韵。入间予每3次投掷回1音韵，这张卡轮到她就多赚一笔；共鸣者拉高馈赠卡里Noise与和声的概率，同压入迷。里尔亚斯·斯塔芙莉娅斯特能随时查询下一张事件卡，提前把人排到事件格上，别让对手吃走这次回音韵。",
         "rating_version": "v3"
      },
      {
         "name": "命运之回声",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "触发者选场上一张功能卡破坏，那之后将被破坏的卡移出本局游戏。[露璐缇雅·爱德华]在进行破坏后可以将一张移出游戏的卡加入手卡。",
         "image": "assets/images/img_GUKoeQAYIx.webp?v=1",
         "image_url": "assets/images/img_GUKoeQAYIx.webp?v=1",
         "score": 7.5,
         "grade": "A",
         "archetypes": [
            "破局队",
            "控场队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 9,
            "flex": 7,
            "synergy": 6.5,
            "stable": 6,
            "tempo": 9,
            "impact": 7.5
         },
         "brief": "零费定向破坏并永久移出，越配移出收益卡越强",
         "recommended_with": [
            "露璐缇雅·爱德华",
            "制裁之刃",
            "搜查令",
            "妖刀五月雨",
            "惊吓礼盒"
         ],
         "combo_notes": "关键不是拆一张卡，而是“移出本局游戏”这个动作：制裁之刃、搜查令、惊吓礼盒都按对手被移出的卡数结算伤害，先用它清掉一张，后续伤害卡的基数就抬起来。露璐缇雅·爱德华触发时还能把一张移出游戏的卡收回手卡，等于白赚一张；妖刀五月雨再补一个破坏点。",
         "rating_version": "v3"
      },
      {
         "name": "圆桌会议",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "所有玩家降低1点入迷值，之后降低了入迷值的玩家依次移动至「Game」格。",
         "image": "assets/images/img_8AnE4XfvvN.webp?v=1",
         "image_url": "assets/images/img_8AnE4XfvvN.webp?v=1",
         "score": 7.5,
         "grade": "A",
         "archetypes": [
            "控场队",
            "位移队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 8.6,
            "flex": 8,
            "synergy": 6,
            "stable": 8,
            "tempo": 8.6,
            "impact": 7
         },
         "brief": "全场降入迷并拉到同格，泛用性高的群伤铺垫卡",
         "recommended_with": [
            "水枪攻击！",
            "正义风纪委员飞踢",
            "谢幕",
            "夏日海滩踢击"
         ],
         "combo_notes": "全场先降1点入迷值，降下来的玩家被依次拽到「Game」格，这一步等于把所有人钉在同一格子上。水枪攻击！打同一行所有玩家、正义风纪委员飞踢对同格玩家造成2点并击退4格、谢幕同格时改判六面骰，全部一次满足条件。先让圆桌会议结算完站好位，再依次打出这些攻击卡。",
         "rating_version": "v3"
      },
      {
         "name": "大风",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "终止所有的移动动作。触发后，所有玩家下次执行的位移效果-2。[现实间里绪]与[木原光太郎]不受此事件影响。",
         "image": "assets/images/img_vd2h3iGpbb.webp?v=1",
         "image_url": "assets/images/img_vd2h3iGpbb.webp?v=1",
         "score": 6.5,
         "grade": "B",
         "archetypes": [
            "控场队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 8.5,
            "flex": 5,
            "synergy": 5,
            "stable": 7.5,
            "tempo": 8.5,
            "impact": 6.3
         },
         "brief": "全场位移减2的窄用控场，只服务里绪与木原的免疫流",
         "recommended_with": [
            "现实间里绪",
            "木原光太郎",
            "钢筋铁肘",
            "拦路者"
         ],
         "combo_notes": "这是一张全场位移税：所有玩家下次位移-2，只有现实间里绪和木原光太郎免疫，带这两人上桌，你的五格位移在对手身上只剩三格。里绪的钢筋铁肘本就是先走5格再打3点贯穿，惩罚落不到她头上。再让拦路者提前埋路障，对手被强制改道还要多吃一次-2。",
         "rating_version": "v3"
      },
      {
         "name": "独奏",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "触发者进行一次掷骰动作（使用一枚20面骰）根据点数执行满足条件的效果：1.偶数，回复2点音韵值；2.个位数字为4的正整数倍数，降低自身1点入迷值；3.为4的正整数倍数，回复2点音韵值；4.≥16，降低自身1点入迷值。[松山惠]触发此事件时立即降低自身1点入迷值。",
         "image": "assets/images/img_dA4qry3waW.webp?v=1",
         "image_url": "assets/images/img_dA4qry3waW.webp?v=1",
         "score": 6.4,
         "grade": "B",
         "archetypes": [
            "资源运转队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 8.5,
            "flex": 7,
            "synergy": 5.5,
            "stable": 5,
            "tempo": 8.5,
            "impact": 5.3
         },
         "brief": "零费大骰音韵引擎，方差偏大，需改骰角色兜底",
         "recommended_with": [
            "松山惠",
            "莉莉·缇雅菲洛",
            "小野伊织",
            "入间予"
         ],
         "combo_notes": "收益全压在那一枚20面骰上：偶数回2音韵，4/14/16/20再顺手压入迷，所以队里要带改骰人。莉莉·缇雅菲洛的逝者之眼能在原点数与对立面之间二选一，能把烂投翻成16；小野伊织更直接，把结果锁成2就稳定回音韵。松山惠触发白送1点入迷下降，入间予每3次投掷回音韵，垫住方差。",
         "rating_version": "v3"
      },
      {
         "name": "王车易位",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "触发者可以交换地图上两个格子的效果，持续两轮。",
         "image": "assets/images/img_HiBI3ULlfv.webp?v=1",
         "image_url": "assets/images/img_HiBI3ULlfv.webp?v=1",
         "score": 7,
         "grade": "B+",
         "archetypes": [
            "控场队",
            "资源运转队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 8.8,
            "flex": 6.5,
            "synergy": 6,
            "stable": 7,
            "tempo": 8.8,
            "impact": 6.5
         },
         "brief": "零费对调两格效果两轮，给自己铺顺路地产线",
         "recommended_with": [
            "小野伊织",
            "逃脱",
            "交互冲动",
            "智能手机",
            "小仓霞"
         ],
         "combo_notes": "交换两格效果持续两轮，本质是给自己铺一条顺路的地产线：把[神社]格挪到小野伊织身前，她每次踩上去就是5点音韵加一张馈赠卡。也可以把商城或交互格拖到自己的行进线上，再接逃脱、交互冲动直接落点。先看清对手路线再换，别把好格送到对面脚下。",
         "rating_version": "v3"
      },
      {
         "name": "赌徒游戏",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "触发者支付500金币，投掷3枚6面骰，若结果：①有两个数字相同，获得2000金币；②有三个数字相同，获得3000金币；③没有数字相同，后退一步。[木原]家族成员在进行该游戏时，可以投掷4枚6面骰。",
         "image": "assets/images/img_oflxrBF4j3.webp?v=1",
         "image_url": "assets/images/img_oflxrBF4j3.webp?v=1",
         "score": 5.5,
         "grade": "D",
         "archetypes": [
            "资源运转队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 7,
            "flex": 6,
            "synergy": 5,
            "stable": 4.5,
            "tempo": 7,
            "impact": 4.8
         },
         "brief": "零费正期望赌局，入场费 500 金币，协同面窄",
         "recommended_with": [
            "木原光太郎",
            "黑色卡片",
            "智能手机",
            "善意面具"
         ],
         "combo_notes": "付500金币投三枚骰，出对子回2000、三条回3000，没有对子才退一格，本身是正期望。入场费 500 金币可以从光太郎 SP 的 700 里出（还剩 200）；木原光太郎在场还能投 4 枚骰，出对子概率明显更高。赢来的钱交给智能手机或善意面具换成攻击力。",
         "rating_version": "v3"
      },
      {
         "name": "躁动之心",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "触发者进行3次校准（成功点数标明在括号内）：第一次使用12面骰（点数≥6），第二次使用8面骰（点数≥6），第三次使用6面骰（点数≥6）。根据校准成功次数执行效果：1次，降低自身1点入迷值；2次，降低自身1点入迷值；3次，降低自身1点入迷值。[入间予]每进行一次校准都会回复1点音韵值。",
         "image": "assets/images/img_McCy379mIF.webp?v=1",
         "image_url": "assets/images/img_McCy379mIF.webp?v=1",
         "score": 7,
         "grade": "B+",
         "archetypes": [
            "资源运转队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 8.5,
            "flex": 7,
            "synergy": 5.5,
            "stable": 7.5,
            "tempo": 8.5,
            "impact": 6.5
         },
         "brief": "三次校准稳定压入迷，协同面窄，入间予在场赚音韵",
         "recommended_with": [
            "入间予",
            "圆桌会议",
            "共鸣者",
            "和声"
         ],
         "combo_notes": "三次校准（12/8/6面骰各一次）约八成概率至少成功一次，稳定换1点入迷下降，但成功1次和3次结果完全一样，不值得堆运气。它真正的价值在入间予：她每进行一次校准回1点音韵，一次触发就灌回3点音韵。想把这套入迷压制做厚，再挂圆桌会议与共鸣者。",
         "rating_version": "v3"
      },
      {
         "name": "闲庭信步",
         "type": "事件卡",
         "category": "event_cards",
         "attribute": "无序",
         "cost": 0,
         "effect": "触发者从以下效果选择一项适用：1.前进/后退一格，获得2点音韵值；2.原地跳跃一次。[现实间里绪]触发此事件时可以先后执行两项。",
         "image": "assets/images/img_FRVcQa2fbd.webp?v=1",
         "image_url": "assets/images/img_FRVcQa2fbd.webp?v=1",
         "score": 7.4,
         "grade": "A",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "_category": "event_cards",
         "dims": {
            "cost": 8.5,
            "flex": 7.5,
            "synergy": 5.5,
            "stable": 9,
            "tempo": 8.5,
            "impact": 7.3
         },
         "brief": "零费小位移加音韵，稳定性极高，里绪可双执行",
         "recommended_with": [
            "现实间里绪",
            "设计师的直尺",
            "椎名小春",
            "四叶草发卡",
            "枫(水着)"
         ],
         "combo_notes": "两个选项都稳：走一格拿2音韵，或原地跳跃保住脚下的格子效果。价值在位移计数——现实间里绪触发时两项都能执行，一次推进她累计7格的判定伤害线。配设计师的直尺或椎名小春当计数砖，接四叶草发卡追加3格，单回合4格的先机门槛当场就够。",
         "rating_version": "v3"
      }
   ],
   "omikuji": [
      {
         "name": "御神签·大吉",
         "count": 1,
         "type": "和声校准",
         "effect": "进行一次[和声]级别的校准（使用一枚20面骰，点数≥14则为成功），成功校准后降低自身2点入迷值并回复3点音韵值。",
         "flavor": "大吉，是大吉啊！恭喜恭喜！",
         "image_url": "assets/images/img_MRGVhU53ZN.webp?v=1",
         "inspiration": 6,
         "grade": "B",
         "score": 6.7,
         "inspire": 6,
         "_category": "omikuji",
         "dims": {
            "cost": 9,
            "flex": 8,
            "synergy": 5.5,
            "stable": 5.5,
            "tempo": 9,
            "impact": 5.5
         },
         "brief": "神社签，降2入迷回3音韵，效率极高但只有35%命中。",
         "archetypes": [
            "破局队",
            "资源运转队"
         ],
         "recommended_with": [
            "里绪(水着)",
            "小野伊织",
            "黑色卡片",
            "智能手机",
            "遥控骰子"
         ],
         "combo_notes": "里绪(水着)当队长后首次到神社必中大吉，这张签就是白拿降2入迷回3音韵；再配伊织当队员，伊织到神社还能补5音韵和1张馈赠卡。神社一次要2000金币，智能手机发动即得2000，签钱就有了。校准按普通投掷结算，遥控骰子能在骰子刚投出时改点，把≥14推过线。",
         "rating_version": "v3"
      },
      {
         "name": "御神签·大凶",
         "count": 1,
         "type": "和声校准",
         "effect": "进行一次[和声]级别的校准（使用一枚20面骰，点数≥17则为成功），成功校准后降低自身2点入迷值。校准失败则失去8点同步值和2点音韵值。",
         "flavor": "不过是神明大人的考验罢了！对...吧......",
         "image_url": "assets/images/img_EVV6OYujed.webp?v=1",
         "inspiration": 6,
         "grade": "C",
         "score": 5.6,
         "inspire": 6,
         "_category": "omikuji",
         "dims": {
            "cost": 6.5,
            "flex": 8,
            "synergy": 5,
            "stable": 4,
            "tempo": 6.5,
            "impact": 4.5
         },
         "brief": "降2入迷却要≥17，失败倒扣8同步2音韵，风险过高。",
         "archetypes": [
            "破局队"
         ],
         "recommended_with": [
            "莉莉·缇雅菲洛",
            "遥控骰子",
            "Twice",
            "结晶碎弧",
            "黑色卡片"
         ],
         "combo_notes": "大凶要≥17，裸骰仅20%命中；莉莉·缇雅菲洛当队长能在原点数/对立面点数里择一，成功率翻到40%，遥控骰子再改点补保险。失手掉8同步2音韵，Twice能让判定重来兜底。同样降2入迷，结晶碎弧只要前进4格掷6面骰>4，风险低得多，大凶一般只当备份；神社一次要2000金币。",
         "rating_version": "v3"
      },
      {
         "name": "御神签·吉",
         "count": 1,
         "type": "Noise校准",
         "effect": "进行一次[Noise]级别的校准（使用一枚20面骰，自选难度：①点数>10为成功 ②点数≤10为成功），成功校准后降低自身1点入迷值并回复2点音韵值。",
         "flavor": "吉！马上要有好事发生了！",
         "image_url": "assets/images/img_RGWkKS88f9.webp?v=3",
         "inspiration": 4,
         "grade": "B+",
         "score": 7,
         "inspire": 4,
         "_category": "omikuji",
         "dims": {
            "cost": 8.5,
            "flex": 8,
            "synergy": 5,
            "stable": 7.5,
            "tempo": 8.5,
            "impact": 6.3
         },
         "brief": "自选难度两段都算成功，降1入迷回2音韵，最可控的签。",
         "archetypes": [
            "破局队",
            "资源运转队"
         ],
         "recommended_with": [
            "小野伊织",
            "遥控骰子",
            "特制手套",
            "黑色卡片",
            "智能手机"
         ],
         "combo_notes": "伊织当队长时投掷结果出现可在原点数和2之间择一，专挑②的≤10分支，2点必过，吉就变成稳降1入迷回2音韵，这是唯一能做成必中的打法。没有伊织就靠遥控骰子、特制手套在骰子刚投出时把点数改到>10那一侧。神社一次要2000金币，靠智能手机的2000正好够抽一次。",
         "rating_version": "v3"
      },
      {
         "name": "御神签·凶",
         "count": 1,
         "type": "Noise校准",
         "effect": "进行一次[Noise]级别的校准（使用一枚20面骰，点数>13为成功），成功校准后降低自身1点入迷值。校准失败则失去5点同步值和1点音韵值。",
         "flavor": "非常可惜！相信你总有办法转危为安的！",
         "image_url": "assets/images/img_K8SVIsmytW.webp?v=1",
         "inspiration": 4,
         "grade": "C",
         "score": 6,
         "inspire": 4,
         "_category": "omikuji",
         "dims": {
            "cost": 7,
            "flex": 8,
            "synergy": 5,
            "stable": 5,
            "tempo": 7,
            "impact": 5
         },
         "brief": "只有>13一条成功线，35%换降1入迷，还会倒扣资源。",
         "archetypes": [
            "破局队"
         ],
         "recommended_with": [
            "莉莉·缇雅菲洛",
            "遥控骰子",
            "Twice",
            "结晶碎弧",
            "黑色卡片"
         ],
         "combo_notes": "凶只有>13一条成功线，35%命中，是全签最难用的一档；莉莉·缇雅菲洛当队长把原点数与对立面点数都算进来，成功率翻到70%，遥控骰子在点数刚投出时还能再推一把。失手时，Twice让这次判定重来，不白掉5同步1音韵。要稳的降入迷直接换结晶碎弧，神社一次要2000金币。",
         "rating_version": "v3"
      },
      {
         "name": "御神签·小吉",
         "count": 4,
         "type": "基础祝福",
         "effect": "回复自身3点音韵值或前进3-6格。",
         "flavor": "是小吉呢！会有好事发生的！",
         "image_url": "assets/images/img_UZLHwKeLMk.webp?v=1",
         "inspiration": 3,
         "grade": "B+",
         "score": 7.2,
         "inspire": 3,
         "_category": "omikuji",
         "dims": {
            "cost": 8.5,
            "flex": 8,
            "synergy": 5,
            "stable": 8.5,
            "tempo": 8.5,
            "impact": 6.8
         },
         "brief": "回3音韵或走3-6格，无失败面，稳定性极高。",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "执勤证明",
            "小野伊织",
            "黑色卡片",
            "智能手机",
            "星奈(水着)"
         ],
         "combo_notes": "小吉没有失败面，缺音韵回3点、缺位置走3-6格，是神社里最能兜底的一枚。想反复拿就得反复回神社：执勤证明可直接前往任意一格，伊织当队员到神社再补5音韵和1张馈赠卡，神社一次要2000金币。走位那支掷到6格正好够星奈(水着)戏水的单次移动>5格，白赚2段1点理智伤害。",
         "rating_version": "v3"
      },
      {
         "name": "御神签·中吉",
         "count": 3,
         "type": "基础祝福",
         "effect": "回复自身5点音韵值或前进3-8格。",
         "flavor": "中吉啊！运势不断积累中哦！",
         "image_url": "assets/images/img_P7dKpYqBT1.webp?v=3",
         "inspiration": 5,
         "grade": "B+",
         "score": 7.1,
         "inspire": 5,
         "_category": "omikuji",
         "dims": {
            "cost": 8.5,
            "flex": 8,
            "synergy": 5,
            "stable": 8,
            "tempo": 8.5,
            "impact": 6.5
         },
         "brief": "回5音韵或走3-8格，收益直接稳定，位移续航两吃。",
         "archetypes": [
            "位移队",
            "资源运转队"
         ],
         "recommended_with": [
            "木原光太郎",
            "执勤证明",
            "小野伊织",
            "黑色卡片",
            "星奈(水着)"
         ],
         "combo_notes": "中吉把音韵回5点、前进拉到3-8格，是祝福签里收益最高档，没有失败面，拿到当场就该花掉。要循环：木原光太郎当队员，每回合首祭选拿700金币，三回合凑够神社2000，伊织到神社再回5音韵并抽1张馈赠卡，钱不够就先攒。走位那支掷到6格以上正好触发星奈(水着)的单次移动>5格。",
         "rating_version": "v3"
      },
      {
         "name": "御神签·绪吉",
         "count": 1,
         "type": "和声校准",
         "effect": "进行一次[和声]级别的校准（使用一枚20面骰，点数≥12则为成功），成功校准后降低自身2点入迷值并回复6点音韵值。",
         "flavor": "是和那家伙一样的好运呢！",
         "image_url": "assets/images/img_Yg30GI2UTj.webp?v=1",
         "inspiration": 7,
         "grade": "B+",
         "score": 7.1,
         "inspire": 7,
         "_category": "omikuji",
         "dims": {
            "cost": 9.3,
            "flex": 8,
            "synergy": 5.5,
            "stable": 6.5,
            "tempo": 9.3,
            "impact": 6
         },
         "brief": "降2入迷回6音韵，签里收益最高，但45%命中吃骰运。",
         "archetypes": [
            "破局队",
            "资源运转队"
         ],
         "recommended_with": [
            "莉莉·缇雅菲洛",
            "遥控骰子",
            "小野伊织",
            "黑色卡片",
            "结晶碎弧"
         ],
         "combo_notes": "绪吉是降入迷签里收益最高的一枚：降2入迷还回6音韵，代价是只有≥12、45%命中。莉莉·缇雅菲洛当队长把原点数与对立面点数一起算，成功率直接到90%，等于稳拿；遥控骰子在骰子刚投出时再改点，伊织当队员到神社回5音韵并抽馈赠卡。神社一次要2000金币，智能手机发动即给2000，正好够抽一次。",
         "rating_version": "v3"
      }
   ],
   "emojis": [
      {
         "name": "不想动",
         "character": "入间予",
         "image_url": "assets/images/img_TWFCX4Sic2.webp?v=1",
         "description": "瘫倒不想动"
      },
      {
         "name": "交给我",
         "character": "入间予",
         "image_url": "assets/images/img_TR8BdPl4jU.webp?v=1",
         "description": "自信交给我"
      },
      {
         "name": "让我想想",
         "character": "入间予",
         "image_url": "assets/images/img_nd3vdc5CUi.webp?v=1",
         "description": "思考中"
      },
      {
         "name": "问号",
         "character": "入间予",
         "image_url": "assets/images/img_IB3QmT4tzO.webp?v=1",
         "description": "疑惑问号"
      },
      {
         "name": "你再说一遍",
         "character": "小沙香琉璃",
         "image_url": "assets/images/img_8T4L6s1TYr.webp?v=1",
         "description": "威胁表情"
      },
      {
         "name": "哼",
         "character": "小沙香琉璃",
         "image_url": "assets/images/img_4wFYTQVqoE.webp?v=1",
         "description": "傲娇生气"
      },
      {
         "name": "好的",
         "character": "小沙香琉璃",
         "image_url": "assets/images/img_Qxmz2JsNwW.webp?v=1",
         "description": "开心答应"
      },
      {
         "name": "诶",
         "character": "小沙香琉璃",
         "image_url": "assets/images/img_nOdDGEkHif.webp?v=1",
         "description": "惊讶疑惑"
      },
      {
         "name": "冲",
         "character": "小野里绪",
         "image_url": "assets/images/img_aCXEeWokDk.webp?v=1",
         "description": "干劲十足"
      },
      {
         "name": "好耶",
         "character": "小野里绪",
         "image_url": "assets/images/img_WEJVNpU3Cv.webp?v=1",
         "description": "开心欢呼"
      },
      {
         "name": "开黑",
         "character": "小野里绪",
         "image_url": "assets/images/img_gvJ0SG9rkU.webp?v=1",
         "description": "一起开黑"
      },
      {
         "name": "累死了",
         "character": "小野里绪",
         "image_url": "assets/images/img_buq5UBTRkI.webp?v=1",
         "description": "疲惫瘫倒"
      }
   ],
   "gift_card_rules": {
      "pity": "每抽取6次馈赠卡必定附赠1张和声，之后重置计数",
      "draw_immediate": "馈赠卡抽到即用，抽到金币立即获得对应数字的金币",
      "resonance_effect": "共鸣者永续：抽馈赠卡时卡池中不出现200$，其余卡数量不变(提升Noise/和声概率)",
      "iori_passive": "伊织被动：抽馈赠卡时不会抽到500$"
   },
   "music_card_rules": {
      "consumable": "乐谱是一次性消耗品，获得时立即积累对应激励点数",
      "overload": "过载：持续期间内，每因为使用而让卡进入墓地的场合抽一张",
      "guide_core": "1点引导核心可以直接提升1等级"
   },
   "level_system": {
      "max_level": 10,
      "cost_1_to_5": "Lv1→2需1点，Lv2→3需2点，Lv3→4需3点，Lv4→5需4点，Lv5→6需5点（当前等级-1）",
      "cost_6_plus": "从Lv6开始每升一级需要7点激励点数",
      "inspiration_cap_1_to_5": "Lv1至Lv5激励条上限为5",
      "key_levels": "Lv1, Lv4, Lv7, Lv10(Max)为关键等级（蓝色标记）",
      "guide_core": "1点引导核心可直接提升1等级"
   }
};
