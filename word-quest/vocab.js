// ============================================================================
// 单词勇者：魔方大陆 (Word Quest: Lexicon Heroes)
// 小学四年级英语（上/下册新课标核心词汇与句型）全景词库与世界观配置
// ============================================================================
window.WQ_DATA = (() => {
  const ISLANDS = [
    {
      id: 'school',
      num: 1,
      name: '微光魔法学院',
      sub: 'My School & Classroom',
      icon: '🏫',
      theme: { sky1: '#1e1b4b', sky2: '#312e81', ground: '#3730a3', accent: '#818cf8', glow: '#c7d2fe' },
      desc: '探索教室、图书馆与操场，唤醒沉睡的学院魔典！',
      monsters: [
        { id: 'slime_ink', name: '墨水史莱姆', en: 'Ink Slime', shape: 'slime', color: '#6366f1', hp: 118, atk: 14, speed: 7.8 },
        { id: 'bat_note', name: '折纸小蝠', en: 'Paper Bat', shape: 'bat', color: '#a855f7', hp: 140, atk: 16, speed: 7.2 },
        { id: 'mimic_bag', name: '书包宝箱怪', en: 'Bag Mimic', shape: 'mimic', color: '#ec4899', hp: 166, atk: 18, speed: 7.4 }
      ],
      boss: {
        id: 'boss_book', name: '魔典石像鬼王', en: 'Grimoire Golem', shape: 'golem', color: '#8b5cf6',
        hp: 295, atk: 22, speed: 6.8, quote: '想要借阅禁书？先接下我的魔典重锤吧！'
      },
      words: [
        { en: 'window', ph: '/ˈwɪndəʊ/', zh: '窗户', icon: '🪟', ex: 'Close the window, please.', exZh: '请关上窗户。' },
        { en: 'board', ph: '/bɔːd/', zh: '黑板/写字板', icon: '📋', ex: 'Clean the board.', exZh: '擦干净黑板。' },
        { en: 'light', ph: '/laɪt/', zh: '电灯/光线', icon: '💡', ex: 'Turn on the light.', exZh: '打开电灯。' },
        { en: 'picture', ph: '/ˈpɪktʃə/', zh: '图画/照片', icon: '🖼️', ex: 'Put up the picture.', exZh: '把图画挂起来。' },
        { en: 'door', ph: '/dɔː/', zh: '门', icon: '🚪', ex: 'Open the door!', exZh: '把门打开！' },
        { en: 'floor', ph: '/flɔː/', zh: '地板/楼层', icon: '🧱', ex: 'Sweep the floor.', exZh: '扫一扫地板。' },
        { en: 'classroom', ph: '/ˈklɑːsruːm/', zh: '教室', icon: '🏫', ex: 'We have a new classroom.', exZh: '我们有一间新教室。' },
        { en: 'computer', ph: '/kəmˈpjuːtə/', zh: '电脑', icon: '💻', ex: 'This is a teacher computer.', exZh: '这是一台教师电脑。' },
        { en: 'fan', ph: '/fæn/', zh: '风扇', icon: '🌀', ex: 'The blue fan is cool.', exZh: '蓝色的风扇很凉快。' },
        { en: 'wall', ph: '/wɔːl/', zh: '墙壁', icon: '🧱', ex: 'Look at the white wall.', exZh: '看那面白色的墙。' },
        { en: 'teacher', ph: '/ˈtiːtʃə/', zh: '老师', icon: '👩‍🏫', ex: 'Our teacher is kind.', exZh: '我们的老师很和蔼。' },
        { en: 'desk', ph: '/desk/', zh: '书桌', icon: '🪑', ex: 'Put your book on the desk.', exZh: '把书放在书桌上。' },
        { en: 'schoolbag', ph: '/ˈskuːlbæɡ/', zh: '书包', icon: '🎒', ex: 'My schoolbag is heavy.', exZh: '我的书包很重。' },
        { en: 'maths', ph: '/mæθs/', zh: '数学', icon: '📐', ex: 'I have a maths book.', exZh: '我有一本数学书。' },
        { en: 'storybook', ph: '/ˈstɔːribʊk/', zh: '故事书', icon: '📖', ex: 'Read a funny storybook.', exZh: '读一本有趣的故事书。' },
        { en: 'notebook', ph: '/ˈnəʊtbʊk/', zh: '笔记本', icon: '📓', ex: 'Write it in your notebook.', exZh: '把它写进笔记本里。' },
        { en: 'candy', ph: '/ˈkændi/', zh: '糖果', icon: '🍬', ex: 'Have a sweet candy!', exZh: '吃一颗甜甜的糖果吧！' },
        { en: 'toy', ph: '/tɔɪ/', zh: '玩具', icon: '🧸', ex: 'Where is my cute toy?', exZh: '我可爱的玩具在哪里？' },
        { en: 'key', ph: '/kiː/', zh: '钥匙', icon: '🔑', ex: 'Find the golden key.', exZh: '找到那把金钥匙。' },
        { en: 'library', ph: '/ˈlaɪbrəri/', zh: '图书馆', icon: '📚', ex: 'Be quiet in the library.', exZh: '在图书馆里要保持安静。' },
        { en: 'playground', ph: '/ˈpleɪɡraʊnd/', zh: '操场', icon: '⚽', ex: 'Run on the playground!', exZh: '在操场上奔跑吧！' },
        { en: 'music', ph: '/ˈmjuːzɪk/', zh: '音乐', icon: '🎵', ex: 'Time for music class.', exZh: '该上音乐课啦。' },
        { en: 'art', ph: '/ɑːt/', zh: '美术', icon: '🎨', ex: 'We draw in the art room.', exZh: '我们在美术室画画。' }
      ],
      sentences: [
        { type: 'order', zh: '我们有一间新教室。', tokens: ['We', 'have', 'a', 'new', 'classroom.'], full: 'We have a new classroom.' },
        { type: 'order', zh: '让我们一起打扫教室吧！', tokens: ['Let', 'us', 'clean', 'the', 'classroom!'], full: 'Let us clean the classroom!' },
        { type: 'order', zh: '图书馆在一楼。', tokens: ['The', 'library', 'is', 'on', 'the', 'first', 'floor.'], full: 'The library is on the first floor.' },
        { type: 'qa', q: 'Where is the library?', qZh: '图书馆在哪里？', ans: 'It is on the second floor.', opts: ['It is on the second floor.', 'Yes, we do.', 'It is blue and white.'] },
        { type: 'qa', q: 'What is in your schoolbag?', qZh: '你的书包里有什么？', ans: 'An English book and two notebooks.', opts: ['An English book and two notebooks.', 'Let me clean the window.', 'She is my teacher.'] },
        { type: 'qa', q: 'Do you have a playground?', qZh: '你们学校有操场吗？', ans: 'Yes, we do!', opts: ['Yes, we do!', 'Yes, it is sunny.', 'Forty-five students.'] }
      ]
    },
    {
      id: 'clock',
      num: 2,
      name: '滴答时之钟塔',
      sub: 'Time & Daily Routine',
      icon: '⏰',
      theme: { sky1: '#172554', sky2: '#1e3a8a', ground: '#1d4ed8', accent: '#38bdf8', glow: '#bae6fd' },
      desc: '齿轮飞转的黄金钟塔，掌握时间与日常作息的奥秘！',
      monsters: [
        { id: 'owl_clock', name: '报时猫头鹰', en: 'Clock Owl', shape: 'owl', color: '#0ea5e9', hp: 135, atk: 15, speed: 7.5 },
        { id: 'gear_sprite', name: '发条小妖', en: 'Gear Sprite', shape: 'ghost', color: '#f59e0b', hp: 155, atk: 17, speed: 7.0 },
        { id: 'sand_imp', name: '沙漏魔偶', en: 'Sand Doll', shape: 'golem', color: '#38bdf8', hp: 180, atk: 19, speed: 7.2 }
      ],
      boss: {
        id: 'boss_chrono', name: '时空齿轮巨龙', en: 'Chrono Wyrm', shape: 'dragon', color: '#0284c7',
        hp: 330, atk: 24, speed: 6.6, quote: '滴答、滴答！慢吞吞的人会被齿轮碾碎哦！'
      },
      words: [
        { en: 'breakfast', ph: '/ˈbrekfəst/', zh: '早餐', icon: '🥐', ex: 'Breakfast is ready!', exZh: '早餐准备好了！' },
        { en: 'lunch', ph: '/lʌntʃ/', zh: '午餐', icon: '🍱', ex: 'Time for lunch.', exZh: '该吃午饭了。' },
        { en: 'dinner', ph: '/ˈdɪnə/', zh: '晚餐/正餐', icon: '🍲', ex: 'What is for dinner?', exZh: '晚饭吃什么？' },
        { en: 'morning', ph: '/ˈmɔːnɪŋ/', zh: '早晨/上午', icon: '🌅', ex: 'Good morning, friends!', exZh: '早上好，朋友们！' },
        { en: 'night', ph: '/naɪt/', zh: '夜晚', icon: '🌙', ex: 'Good night and sweet dreams.', exZh: '晚安，做个好梦。' },
        { en: 'clock', ph: '/klɒk/', zh: '时钟', icon: '🕰️', ex: 'Look at the big clock.', exZh: '看那个大时钟。' },
        { en: 'thirty', ph: '/ˈθɜːti/', zh: '三十', icon: '3️⃣', ex: 'It is seven thirty.', exZh: '现在七点三十分。' },
        { en: 'forty', ph: '/ˈfɔːti/', zh: '四十', icon: '4️⃣', ex: 'We have forty desks.', exZh: '我们有四十张课桌。' },
        { en: 'fifty', ph: '/ˈfɪfti/', zh: '五十', icon: '5️⃣', ex: 'Count from ten to fifty.', exZh: '从十数到五十。' },
        { en: 'hurry', ph: '/ˈhʌri/', zh: '快点/匆忙', icon: '🏃', ex: 'Hurry up! We are late.', exZh: '快点！我们要迟到了。' },
        { en: 'ready', ph: '/ˈredi/', zh: '准备好的', icon: '✅', ex: 'Are you ready now?', exZh: '你现在准备好了吗？' },
        { en: 'wake', ph: '/weɪk/', zh: '醒来', icon: '☀️', ex: 'Wake up at seven.', exZh: '七点钟醒来。' },
        { en: 'sleep', ph: '/sliːp/', zh: '睡觉', icon: '😴', ex: 'Time to go to sleep.', exZh: '该去睡觉啦。' },
        { en: 'class', ph: '/klɑːs/', zh: '课程/班级', icon: '🔔', ex: 'Time for English class.', exZh: '该上英语课了。' },
        { en: 'home', ph: '/həʊm/', zh: '家', icon: '🏠', ex: 'Let us go home together.', exZh: '我们一起回家吧。' },
        { en: 'early', ph: '/ˈɜːli/', zh: '早的/提早', icon: '🐦', ex: 'I get up early.', exZh: '我很早起床。' },
        { en: 'late', ph: '/leɪt/', zh: '晚的/迟到', icon: '⌛', ex: 'Never be late for school.', exZh: '上学绝不迟到。' },
        { en: 'watch', ph: '/wɒtʃ/', zh: '手表/观看', icon: '⌚', ex: 'My new watch is cool.', exZh: '我的新手表很酷。' },
        { en: 'read', ph: '/riːd/', zh: '阅读', icon: '📖', ex: 'Read books every day.', exZh: '每天都要读书。' },
        { en: 'write', ph: '/raɪt/', zh: '书写', icon: '✍️', ex: 'Write down the new word.', exZh: '把新单词写下来。' },
        { en: 'minute', ph: '/ˈmɪnɪt/', zh: '分钟', icon: '⏱️', ex: 'Just wait a minute!', exZh: '请稍等一分钟！' },
        { en: 'over', ph: '/ˈəʊvə/', zh: '结束', icon: '🏁', ex: 'School is over now.', exZh: '现在放学啦。' }
      ],
      sentences: [
        { type: 'order', zh: '现在几点钟了？', tokens: ['What', 'time', 'is', 'it', 'now?'], full: 'What time is it now?' },
        { type: 'order', zh: '该上英语课啦！', tokens: ['It', 'is', 'time', 'for', 'English', 'class!'], full: 'It is time for English class!' },
        { type: 'order', zh: '该起床去上学了。', tokens: ['Time', 'to', 'go', 'to', 'school.'], full: 'Time to go to school.' },
        { type: 'qa', q: 'What time is it?', qZh: '现在几点了？', ans: 'It is eight thirty.', opts: ['It is eight thirty.', 'It is on the desk.', 'Yes, I am ready.'] },
        { type: 'qa', q: 'School is over! Let us go to the playground.', qZh: '放学啦！我们去操场吧。', ans: 'OK! Let us go!', opts: ['OK! Let us go!', 'Good night, Mum.', 'No, it is a clock.'] },
        { type: 'qa', q: 'Breakfast is ready!', qZh: '早餐准备好了！', ans: 'Thank you! Yummy!', opts: ['Thank you! Yummy!', 'It is forty yuan.', 'She is a nurse.'] }
      ]
    },
    {
      id: 'weather',
      num: 3,
      name: '风暴浮空云屿',
      sub: 'Weather & Four Seasons',
      icon: '🌦️',
      theme: { sky1: '#0f172a', sky2: '#0e7490', ground: '#155e75', accent: '#22d3ee', glow: '#a5f3fc' },
      desc: '晴空、飞雪与雷霆交织的天空群岛，驾驭四季气候之力！',
      monsters: [
        { id: 'cloud_puff', name: '呼呼风团怪', en: 'Gale Puff', shape: 'cloud', color: '#38bdf8', hp: 150, atk: 16, speed: 7.4 },
        { id: 'snow_sprite', name: '冰雹雪精灵', en: 'Hail Pixie', shape: 'slime', color: '#67e8f9', hp: 170, atk: 18, speed: 7.0 },
        { id: 'bolt_bat', name: '闪电雷蝠', en: 'Thunder Bat', shape: 'bat', color: '#facc15', hp: 192, atk: 20, speed: 6.6 }
      ],
      boss: {
        id: 'boss_storm', name: '苍穹雷云风暴龙', en: 'Tempest Dragon', shape: 'dragon', color: '#06b6d4',
        hp: 365, atk: 25, speed: 6.4, quote: '狂风与暴雪听我号令！接招吧！'
      },
      words: [
        { en: 'sunny', ph: '/ˈsʌni/', zh: '晴朗的', icon: '☀️', ex: 'It is sunny today.', exZh: '今天天气晴朗。' },
        { en: 'windy', ph: '/ˈwɪndi/', zh: '多风的', icon: '💨', ex: 'Fly a kite on a windy day.', exZh: '在有风的日子放风筝。' },
        { en: 'cloudy', ph: '/ˈklaʊdi/', zh: '多云的', icon: '⛅', ex: 'It is cloudy in London.', exZh: '伦敦今天多云。' },
        { en: 'rainy', ph: '/ˈreɪni/', zh: '下雨的', icon: '🌧️', ex: 'Take an umbrella on rainy days.', exZh: '下雨天要带雨伞。' },
        { en: 'snowy', ph: '/ˈsnəʊi/', zh: '下雪的', icon: '❄️', ex: 'Make a snowman on snowy days.', exZh: '下雪天堆雪人。' },
        { en: 'weather', ph: '/ˈweðə/', zh: '天气', icon: '🌈', ex: 'Here is the world weather.', exZh: '这里是世界天气预报。' },
        { en: 'warm', ph: '/wɔːm/', zh: '温暖的', icon: '🌷', ex: 'Spring is warm and nice.', exZh: '春天温暖又宜人。' },
        { en: 'cool', ph: '/kuːl/', zh: '凉爽的', icon: '🍂', ex: 'Autumn is cool and golden.', exZh: '秋天凉爽又金黄。' },
        { en: 'cold', ph: '/kəʊld/', zh: '寒冷的', icon: '🥶', ex: 'It is cold outside.', exZh: '外面很冷。' },
        { en: 'hot', ph: '/hɒt/', zh: '炎热的', icon: '🥵', ex: 'Summer is very hot.', exZh: '夏天非常炎热。' },
        { en: 'spring', ph: '/sprɪŋ/', zh: '春天', icon: '🌱', ex: 'Flowers bloom in spring.', exZh: '花儿在春天盛开。' },
        { en: 'summer', ph: '/ˈsʌmə/', zh: '夏天', icon: '🍉', ex: 'I swim in summer.', exZh: '我在夏天游泳。' },
        { en: 'autumn', ph: '/ˈɔːtəm/', zh: '秋天', icon: '🍁', ex: 'Leaves fall in autumn.', exZh: '树叶在秋天飘落。' },
        { en: 'winter', ph: '/ˈwɪntə/', zh: '冬天', icon: '⛄', ex: 'I love white winter.', exZh: '我喜欢银装素裹的冬天。' },
        { en: 'outside', ph: '/ˌaʊtˈsaɪd/', zh: '在户外', icon: '🏕️', ex: 'Can I go outside now?', exZh: '我现在能去外面吗？' },
        { en: 'world', ph: '/wɜːld/', zh: '世界', icon: '🌍', ex: 'Travel around the world.', exZh: '环游全世界。' },
        { en: 'degree', ph: '/dɪˈɡriː/', zh: '度数', icon: '🌡️', ex: 'It is twenty degrees.', exZh: '气温是二十度。' },
        { en: 'fly', ph: '/flaɪ/', zh: '放飞/飞翔', icon: '🪁', ex: 'Can you fly your kite?', exZh: '你会放风筝吗？' },
        { en: 'swim', ph: '/swɪm/', zh: '游泳', icon: '🏊', ex: 'Fish can swim fast.', exZh: '鱼儿游得很快。' },
        { en: 'love', ph: '/lʌv/', zh: '喜爱', icon: '❤️', ex: 'I love sunny days!', exZh: '我喜欢晴天！' },
        { en: ' thunder'.trim(), ph: '/ˈθʌndə/', zh: '雷声', icon: '⚡', ex: 'Hear the loud thunder.', exZh: '听那隆隆的雷声。' },
        { en: 'rainbow', ph: '/ˈreɪnbəʊ/', zh: '彩虹', icon: '🌈', ex: 'See the pretty rainbow!', exZh: '看那道美丽的彩虹！' }
      ],
      sentences: [
        { type: 'order', zh: '北京今天天气怎么样？', tokens: ['What', 'is', 'the', 'weather', 'like', 'in', 'Beijing?'], full: 'What is the weather like in Beijing?' },
        { type: 'order', zh: '今天凉爽又有风。', tokens: ['It', 'is', 'cool', 'and', 'windy', 'today.'], full: 'It is cool and windy today.' },
        { type: 'order', zh: '我现在可以出去玩吗？', tokens: ['Can', 'I', 'go', 'outside', 'now?'], full: 'Can I go outside now?' },
        { type: 'qa', q: 'What is the weather like today?', qZh: '今天天气怎么样？', ans: 'It is sunny and warm.', opts: ['It is sunny and warm.', 'It is my notebook.', 'Yes, you can swim.'] },
        { type: 'qa', q: 'Can I go outside now? It is snowy.', qZh: '下雪了，我现在能出去吗？', ans: 'Yes, put on your coat!', opts: ['Yes, put on your coat!', 'No, it is a library.', 'Forty degrees!'] },
        { type: 'qa', q: 'Is it cold in Moscow?', qZh: '莫斯科冷吗？', ans: 'Yes, it is very cold.', opts: ['Yes, it is very cold.', 'Yes, I like beef.', 'It is seven clock.'] }
      ]
    },
    {
      id: 'farm',
      num: 4,
      name: '翡翠奇幻牧场',
      sub: 'At the Farm & Animals',
      icon: '🥕',
      theme: { sky1: '#052e16', sky2: '#166534', ground: '#15803d', accent: '#4ade80', glow: '#bbf7d0' },
      desc: '蔬果飘香、萌兽奔腾的魔法庄园，分辨蔬果与生灵吧！',
      monsters: [
        { id: 'carrot_imp', name: '暴走胡萝卜', en: 'Carrot Imp', shape: 'slime', color: '#fb923c', hp: 165, atk: 17, speed: 7.2 },
        { id: 'horn_ram', name: '铁角绵羊怪', en: 'Iron Ram', shape: 'beast', color: '#a3e635', hp: 188, atk: 19, speed: 6.9 },
        { id: 'vine_wolf', name: '荆棘藤蔓兽', en: 'Vine Beast', shape: 'beast', color: '#22c55e', hp: 208, atk: 21, speed: 6.7 }
      ],
      boss: {
        id: 'boss_pumpkin', name: '丰收南瓜树精王', en: 'Pumpkin Treant', shape: 'golem', color: '#f97316',
        hp: 400, atk: 26, speed: 6.4, quote: '嘿嘿！尝尝我的连环南瓜炸弹吧！'
      },
      words: [
        { en: 'tomato', ph: '/təˈmɑːtəʊ/', zh: '西红柿', icon: '🍅', ex: 'The red tomato is juicy.', exZh: '红红的西红柿汁水多。' },
        { en: 'potato', ph: '/pəˈteɪtəʊ/', zh: '土豆/马铃薯', icon: '🥔', ex: 'Look at the big potato!', exZh: '看这个大土豆！' },
        { en: 'carrot', ph: '/ˈkærət/', zh: '胡萝卜', icon: '🥕', ex: 'Rabbits love orange carrots.', exZh: '兔子喜欢橙色的胡萝卜。' },
        { en: 'bean', ph: '/biːn/', zh: '豆角/豆子', icon: '🫛', ex: 'Green beans are so long.', exZh: '四季豆真长呀。' },
        { en: 'onion', ph: '/ˈʌnjən/', zh: '洋葱', icon: '🧅', ex: 'Cut the purple onion.', exZh: '切开紫色的洋葱。' },
        { en: 'horse', ph: '/hɔːs/', zh: '马', icon: '🐴', ex: 'The brown horse runs fast.', exZh: '棕色的马跑得飞快。' },
        { en: 'sheep', ph: '/ʃiːp/', zh: '绵羊', icon: '🐑', ex: 'Count ten white sheep.', exZh: '数一数那十只白绵羊。' },
        { en: 'cow', ph: '/kaʊ/', zh: '奶牛', icon: '🐄', ex: 'A cow gives fresh milk.', exZh: '奶牛产新鲜的牛奶。' },
        { en: 'hen', ph: '/hen/', zh: '母鸡', icon: '🐔', ex: 'The fat hen lays eggs.', exZh: '胖母鸡会下蛋。' },
        { en: 'goat', ph: '/ɡəʊt/', zh: '山羊', icon: '🐐', ex: 'The goat eats green grass.', exZh: '山羊喜欢吃青草。' },
        { en: 'lamb', ph: '/læm/', zh: '小羊羔', icon: '🐏', ex: 'Mary has a little lamb.', exZh: '玛丽有一只小羊羔。' },
        { en: 'animal', ph: '/ˈænɪml/', zh: '动物', icon: '🐾', ex: 'We love cute animals.', exZh: '我们爱可爱的动物。' },
        { en: 'garden', ph: '/ˈɡɑːdn/', zh: '菜园/花园', icon: '🌻', ex: 'Water the pretty garden.', exZh: '给漂亮的花园浇水。' },
        { en: 'farm', ph: '/fɑːm/', zh: '农场', icon: '🚜', ex: 'Welcome to my big farm!', exZh: '欢迎来到我的大农场！' },
        { en: 'grass', ph: '/ɡrɑːs/', zh: '青草/草地', icon: '🌿', ex: 'Keep off the green grass.', exZh: '请勿践踏绿草地。' },
        { en: 'tiger', ph: '/ˈtaɪɡə/', zh: '老虎', icon: '🐯', ex: 'The tiger is very strong.', exZh: '老虎非常强壮。' },
        { en: 'panda', ph: '/ˈpændə/', zh: '大熊猫', icon: '🐼', ex: 'The panda eats bamboo.', exZh: '大熊猫爱吃竹子。' },
        { en: 'monkey', ph: '/ˈmʌŋki/', zh: '猴子', icon: '🐵', ex: 'The clever monkey climbs trees.', exZh: '聪明的猴子会爬树。' },
        { en: 'elephant', ph: '/ˈelɪfənt/', zh: '大象', icon: '🐘', ex: 'An elephant has a long nose.', exZh: '大象有着长长的鼻子。' },
        { en: 'rabbit', ph: '/ˈræbɪt/', zh: '兔子', icon: '🐰', ex: 'The white rabbit can jump.', exZh: '小白兔会蹦蹦跳。' },
        { en: 'duck', ph: '/dʌk/', zh: '鸭子', icon: '🦆', ex: 'Yellow ducks swim in the river.', exZh: '小黄鸭在河里游泳。' },
        { en: 'cute', ph: '/kjuːt/', zh: '可爱的', icon: '🥰', ex: 'How cute the lambs are!', exZh: '小羊羔真可爱呀！' }
      ],
      sentences: [
        { type: 'order', zh: '这些是胡萝卜吗？', tokens: ['Are', 'these', 'carrots?'], full: 'Are these carrots?' },
        { type: 'order', zh: '那些是强壮的骏马。', tokens: ['Those', 'are', 'strong', 'horses.'], full: 'Those are strong horses.' },
        { type: 'order', zh: '你有多少只绵羊？', tokens: ['How', 'many', 'sheep', 'do', 'you', 'have?'], full: 'How many sheep do you have?' },
        { type: 'qa', q: 'What are those over there?', qZh: '那边那些是什么？', ans: 'They are horses and cows.', opts: ['They are horses and cows.', 'It is snowy today.', 'Yes, it is mine.'] },
        { type: 'qa', q: 'Are these tomatoes?', qZh: '这些是西红柿吗？', ans: 'Yes, they are! Try some!', opts: ['Yes, they are! Try some!', 'No, I am a student.', 'They are eighty yuan.'] },
        { type: 'qa', q: 'How many hens do you have?', qZh: '你有多少只母鸡？', ans: 'Seventeen! Count them!', opts: ['Seventeen! Count them!', 'On the second floor.', 'It is time for bed.'] }
      ]
    },
    {
      id: 'bazaar',
      num: 5,
      name: '霓虹星砂集市',
      sub: 'Clothes & Shopping',
      icon: '👗',
      theme: { sky1: '#3b0764', sky2: '#701a75', ground: '#86198f', accent: '#f472b6', glow: '#fbcfe8' },
      desc: '华美衣裳与宝石琳琅满目的飞毯集市，慧眼识宝巧讲价！',
      monsters: [
        { id: 'hat_phantom', name: '魔术礼帽怪', en: 'Tophat Ghost', shape: 'ghost', color: '#e879f9', hp: 180, atk: 18, speed: 7.0 },
        { id: 'cloak_bat', name: '丝绒斗篷蝠', en: 'Cloak Bat', shape: 'bat', color: '#f43f5e', hp: 202, atk: 20, speed: 6.7 },
        { id: 'coin_mimic', name: '金币贪婪箱', en: 'Coin Mimic', shape: 'mimic', color: '#fbbf24', hp: 225, atk: 22, speed: 6.6 }
      ],
      boss: {
        id: 'boss_mirror', name: '幻彩魔镜女王', en: 'Mirror Queen', shape: 'ghost', color: '#ec4899',
        hp: 435, atk: 28, speed: 6.3, quote: '魔镜呀魔镜，让激光与炸弹考验这位小勇者吧！'
      },
      words: [
        { en: 'clothes', ph: '/kləʊðz/', zh: '衣服/服装', icon: '👚', ex: 'Put away your clean clothes.', exZh: '把干净的衣服收好。' },
        { en: 'pants', ph: '/pænts/', zh: '长裤', icon: '👖', ex: 'Whose blue pants are those?', exZh: '那条蓝裤子是谁的？' },
        { en: 'hat', ph: '/hæt/', zh: '帽子', icon: '👒', ex: 'Wear a sun hat outside.', exZh: '出门戴上遮阳帽。' },
        { en: 'dress', ph: '/dres/', zh: '连衣裙', icon: '👗', ex: 'The pink dress is pretty.', exZh: '粉色连衣裙真漂亮。' },
        { en: 'skirt', ph: '/skɜːt/', zh: '半身裙', icon: '🩰', ex: 'I like that green skirt.', exZh: '我喜欢那条绿短裙。' },
        { en: 'coat', ph: '/kəʊt/', zh: '外套/大衣', icon: '🧥', ex: 'Put on your warm coat.', exZh: '穿上你暖和的外套。' },
        { en: 'sweater', ph: '/ˈswetə/', zh: '毛衣', icon: '🧶', ex: 'My red sweater is soft.', exZh: '我的红毛衣很柔软。' },
        { en: 'sock', ph: '/sɒk/', zh: '短袜', icon: '🧦', ex: 'Where is my white sock?', exZh: '我的白袜子去哪儿了？' },
        { en: 'shorts', ph: '/ʃɔːts/', zh: '短裤', icon: '🩳', ex: 'Wear cool shorts in summer.', exZh: '夏天穿凉爽的短裤。' },
        { en: 'jacket', ph: '/ˈdʒækɪt/', zh: '夹克衫', icon: '🧥', ex: 'Zip up your brown jacket.', exZh: '拉上棕色夹克的拉链。' },
        { en: 'shirt', ph: '/ʃɜːt/', zh: '衬衫', icon: '👔', ex: 'Dad wears a white shirt.', exZh: '爸爸穿着白衬衫。' },
        { en: 'scarf', ph: '/skɑːf/', zh: '围巾', icon: '🧣', ex: 'Try on this wool scarf.', exZh: '试试这条羊毛围巾。' },
        { en: 'glove', ph: '/ɡlʌv/', zh: '手套', icon: '🧤', ex: 'Gloves keep our hands warm.', exZh: '手套让双手保持温暖。' },
        { en: 'umbrella', ph: '/ʌmˈbrelə/', zh: '雨伞', icon: '☂️', ex: 'Take this yellow umbrella.', exZh: '带上这把黄雨伞。' },
        { en: 'cheap', ph: '/tʃiːp/', zh: '便宜的', icon: '🏷️', ex: 'The scarf is very cheap.', exZh: '这条围巾很便宜。' },
        { en: 'pretty', ph: '/ˈprɪti/', zh: '漂亮的/美观的', icon: '✨', ex: 'What a pretty dress!', exZh: '多漂亮的一条裙子呀！' },
        { en: 'nice', ph: '/naɪs/', zh: '好的/好看的', icon: '👍', ex: 'Have a nice day!', exZh: '祝你有美好的一天！' },
        { en: 'dollar', ph: '/ˈdɒlə/', zh: '美元/元', icon: '💵', ex: 'It is only ten dollars.', exZh: '它只要十美元。' },
        { en: 'eighty', ph: '/ˈeɪti/', zh: '八十', icon: '8️⃣', ex: 'The coat is eighty yuan.', exZh: '这件外套八十元。' },
        { en: 'size', ph: '/saɪz/', zh: '尺码/大小', icon: '📏', ex: 'Size six fits me well.', exZh: '六号尺码很合我身。' },
        { en: 'mine', ph: '/maɪn/', zh: '我的(东西)', icon: '🙋', ex: 'The blue hat is mine!', exZh: '这顶蓝帽子是我的！' },
        { en: 'yours', ph: '/jɔːz/', zh: '你的(东西)', icon: '🫵', ex: 'Are these shoes yours?', exZh: '这双鞋是你的吗？' }
      ],
      sentences: [
        { type: 'order', zh: '这件外套是谁的？', tokens: ['Whose', 'coat', 'is', 'this?'], full: 'Whose coat is this?' },
        { type: 'order', zh: '这条短裙多少钱？', tokens: ['How', 'much', 'is', 'this', 'skirt?'], full: 'How much is this skirt?' },
        { type: 'order', zh: '我可以试穿它们吗？', tokens: ['Can', 'I', 'try', 'them', 'on?'], full: 'Can I try them on?' },
        { type: 'qa', q: 'Whose sweater is this?', qZh: '这件毛衣是谁的？', ans: 'It is mine!', opts: ['It is mine!', 'It is sunny and hot.', 'Yes, we have a library.'] },
        { type: 'qa', q: 'How much are these gloves?', qZh: '这副手套多少钱？', ans: 'They are fifteen yuan.', opts: ['They are fifteen yuan.', 'They are sheep.', 'On the playground.'] },
        { type: 'qa', q: 'Can I help you?', qZh: '有什么可以帮您的吗？', ans: 'Yes! Can I try this hat on?', opts: ['Yes! Can I try this hat on?', 'No, it is rainy.', 'She is a doctor.'] }
      ]
    },
    {
      id: 'castle',
      num: 6,
      name: '星辰迷踪古堡',
      sub: 'My Home & Cozy Rooms',
      icon: '🛋️',
      theme: { sky1: '#1e1b4b', sky2: '#4c1d95', ground: '#5b21b6', accent: '#c084fc', glow: '#f3e8ff' },
      desc: '书房、卧室与客厅暗藏机关，找出古堡房间里的秘密宝物！',
      monsters: [
        { id: 'sofa_mimic', name: '沙发吞吞怪', en: 'Sofa Mimic', shape: 'mimic', color: '#a855f7', hp: 198, atk: 19, speed: 6.9 },
        { id: 'lamp_ghost', name: '烛台小幽灵', en: 'Candle Wisp', shape: 'ghost', color: '#fbbf24', hp: 218, atk: 21, speed: 6.6 },
        { id: 'knight_armor', name: '迷路铁甲兵', en: 'Lost Armor', shape: 'golem', color: '#94a3b8', hp: 242, atk: 23, speed: 6.5 }
      ],
      boss: {
        id: 'boss_butler', name: '星月幽灵大管家', en: 'Phantom Butler', shape: 'ghost', color: '#8b5cf6',
        hp: 470, atk: 29, speed: 6.2, quote: '客人请小心，古堡里的定时炸弹可不长眼哦！'
      },
      words: [
        { en: 'bedroom', ph: '/ˈbedruːm/', zh: '卧室', icon: '🛏️', ex: 'My bedroom is clean and warm.', exZh: '我的卧室干净又温馨。' },
        { en: 'study', ph: '/ˈstʌdi/', zh: '书房/学习', icon: '📚', ex: 'Dad reads books in the study.', exZh: '爸爸在书房里看书。' },
        { en: 'kitchen', ph: '/ˈkɪtʃɪn/', zh: '厨房', icon: '🍳', ex: 'Mum cooks in the kitchen.', exZh: '妈妈在厨房里做饭。' },
        { en: 'bathroom', ph: '/ˈbɑːθruːm/', zh: '浴室/洗手间', icon: '🛁', ex: 'Wash your hands in the bathroom.', exZh: '去洗手间洗洗手。' },
        { en: 'living', ph: '/ˈlɪvɪŋ/', zh: '客厅(living room)', icon: '📺', ex: 'Watch TV in the living room.', exZh: '在客厅里看电视。' },
        { en: 'bed', ph: '/bed/', zh: '床', icon: '🛌', ex: 'Make your bed every morning.', exZh: '每天早上整理床铺。' },
        { en: 'phone', ph: '/fəʊn/', zh: '电话/手机', icon: '☎️', ex: 'The phone is on the table.', exZh: '电话在桌子上面。' },
        { en: 'table', ph: '/ˈteɪbl/', zh: '桌子/餐桌', icon: '🪑', ex: 'Set the dinner table.', exZh: '摆好餐桌。' },
        { en: 'sofa', ph: '/ˈsəʊfə/', zh: '长沙发', icon: '🛋️', ex: 'Sit on the soft sofa.', exZh: '坐在柔软的沙发上。' },
        { en: 'fridge', ph: '/frɪdʒ/', zh: '冰箱', icon: '🧊', ex: 'Juice is in the cold fridge.', exZh: '果汁在冰凉的冰箱里。' },
        { en: 'chair', ph: '/tʃeə/', zh: '椅子', icon: '🪑', ex: 'Pull up a wooden chair.', exZh: '拉过一把木椅子。' },
        { en: 'find', ph: '/faɪnd/', zh: '找到/发现', icon: '🔍', ex: 'Help me find my glasses!', exZh: '帮我找找我的眼镜！' },
        { en: 'glasses', ph: '/ˈɡlɑːsɪz/', zh: '眼镜', icon: '👓', ex: 'Grandpa wears round glasses.', exZh: '爷爷戴着圆眼镜。' },
        { en: 'quiet', ph: '/ˈkwaɪət/', zh: '安静的/文静的', icon: '🤫', ex: 'My friend is quiet and kind.', exZh: '我的朋友文静又善良。' },
        { en: 'friendly', ph: '/ˈfrendli/', zh: '友好的', icon: '🤝', ex: 'Everyone here is friendly.', exZh: '这里的每个人都很友好。' },
        { en: 'strong', ph: '/strɒŋ/', zh: '强壮的', icon: '💪', ex: 'The hero is brave and strong.', exZh: '勇者既勇敢又强壮。' },
        { en: 'shoes', ph: '/ʃuːz/', zh: '鞋子', icon: '👟', ex: 'Put on your running shoes.', exZh: '穿上你的运动鞋。' },
        { en: 'hair', ph: '/heə/', zh: '头发', icon: '💇', ex: 'She has long black hair.', exZh: '她留着长长的黑发。' },
        { en: 'under', ph: '/ˈʌndə/', zh: '在……下面', icon: '⬇️', ex: 'The cat is under the chair.', exZh: '小猫在椅子下面。' },
        { en: 'near', ph: '/nɪə/', zh: '在……附近', icon: '📍', ex: 'My seat is near the window.', exZh: '我的座位在窗户旁边。' },
        { en: 'open', ph: '/ˈəʊpən/', zh: '打开', icon: '🔓', ex: 'Open the magic treasure box.', exZh: '打开魔法宝箱。' },
        { en: 'clean', ph: '/kliːn/', zh: '干净的/打扫', icon: '🧹', ex: 'Keep our room clean!', exZh: '保持我们的房间干净！' }
      ],
      sentences: [
        { type: 'order', zh: '她在客厅里吗？', tokens: ['Is', 'she', 'in', 'the', 'living', 'room?'], full: 'Is she in the living room?' },
        { type: 'order', zh: '钥匙在冰箱上面。', tokens: ['The', 'keys', 'are', 'on', 'the', 'fridge.'], full: 'The keys are on the fridge.' },
        { type: 'order', zh: '他又高又友好。', tokens: ['He', 'is', 'tall', 'and', 'friendly.'], full: 'He is tall and friendly.' },
        { type: 'qa', q: 'Where are the keys?', qZh: '钥匙在哪里？', ans: 'Look! They are in the door!', opts: ['Look! They are in the door!', 'They are carrots.', 'It is windy outside.'] },
        { type: 'qa', q: 'Is the cat in the study?', qZh: '小猫在书房里吗？', ans: 'No, she is in the kitchen.', opts: ['No, she is in the kitchen.', 'Yes, I like noodles.', 'He has blue glasses.'] },
        { type: 'qa', q: 'What is your friend like?', qZh: '你的好朋友是什么样的？', ans: 'She is quiet and friendly.', opts: ['She is quiet and friendly.', 'She is in the bedroom.', 'It is thirty yuan.'] }
      ]
    },
    {
      id: 'volcano',
      num: 7,
      name: '炽焰美食火山',
      sub: 'Yummy Food & Dinner',
      icon: '🍜',
      theme: { sky1: '#450a0a', sky2: '#9a3412', ground: '#b91c1c', accent: '#fb923c', glow: '#fed7aa' },
      desc: '香气四溢的熔岩料理厨房，用刀叉与筷子烹饪最强魔力大餐！',
      monsters: [
        { id: 'chili_slime', name: '火辣椒泥怪', en: 'Chili Slime', shape: 'slime', color: '#ef4444', hp: 215, atk: 21, speed: 6.8 },
        { id: 'pot_golem', name: '沸腾铁锅偶', en: 'Soup Golem', shape: 'golem', color: '#f97316', hp: 238, atk: 23, speed: 6.6 },
        { id: 'toast_bat', name: '脆烤面包蝠', en: 'Toast Bat', shape: 'bat', color: '#eab308', hp: 258, atk: 25, speed: 6.3 }
      ],
      boss: {
        id: 'boss_chef', name: '烈焰食神贪吃龙', en: 'Chef Ignis', shape: 'dragon', color: '#ea580c',
        hp: 515, atk: 31, speed: 6.1, quote: '咕噜噜——接下我滚烫的熔岩火球吧！'
      },
      words: [
        { en: 'beef', ph: '/biːf/', zh: '牛肉', icon: '🥩', ex: 'I would like some beef.', exZh: '我想要一些牛肉。' },
        { en: 'chicken', ph: '/ˈtʃɪkɪn/', zh: '鸡肉/小鸡', icon: '🍗', ex: 'Roast chicken smells great!', exZh: '烤鸡闻起来太香啦！' },
        { en: 'noodles', ph: '/ˈnuːdlz/', zh: '面条', icon: '🍜', ex: 'Use chopsticks for noodles.', exZh: '用筷子吃面条。' },
        { en: 'soup', ph: '/suːp/', zh: '汤', icon: '🥣', ex: 'Drink some hot vegetable soup.', exZh: '喝点热乎乎的蔬菜汤。' },
        { en: 'vegetable', ph: '/ˈvedʒtəbl/', zh: '蔬菜', icon: '🥦', ex: 'Eat fresh vegetables every day.', exZh: '每天都要吃新鲜蔬菜。' },
        { en: 'chopsticks', ph: '/ˈtʃɒpstɪks/', zh: '筷子', icon: '🥢', ex: 'I can use chopsticks well.', exZh: '我很会用筷子。' },
        { en: 'bowl', ph: '/bəʊl/', zh: '碗', icon: '🍚', ex: 'Pass me a big bowl, please.', exZh: '请递给我一个大碗。' },
        { en: 'fork', ph: '/fɔːk/', zh: '餐叉', icon: '🍴', ex: 'Hold the fork in your hand.', exZh: '手里拿着餐叉。' },
        { en: 'knife', ph: '/naɪf/', zh: '餐刀/小刀', icon: '🔪', ex: 'Cut the beef with a knife.', exZh: '用餐刀切牛肉。' },
        { en: 'spoon', ph: '/spuːn/', zh: '勺子/汤匙', icon: '🥄', ex: 'Use a spoon for the soup.', exZh: '用勺子喝汤。' },
        { en: 'hungry', ph: '/ˈhʌŋɡri/', zh: '饥饿的', icon: '🤤', ex: 'Dad, I am really hungry!', exZh: '爸爸，我好饿呀！' },
        { en: 'bread', ph: '/bred/', zh: '面包', icon: '🍞', ex: 'Have some soft bread.', exZh: '吃点松软的面包吧。' },
        { en: 'milk', ph: '/mɪlk/', zh: '牛奶', icon: '🥛', ex: 'Drink warm milk before bed.', exZh: '睡前喝杯温牛奶。' },
        { en: 'juice', ph: '/dʒuːs/', zh: '果汁', icon: '🧃', ex: 'Orange juice is sweet.', exZh: '橙汁甜甜的。' },
        { en: 'water', ph: '/ˈwɔːtə/', zh: '水', icon: '💧', ex: 'Drink plenty of clean water.', exZh: '多喝干净的水。' },
        { en: 'rice', ph: '/raɪs/', zh: '米饭', icon: '🍙', ex: 'Would you like some rice?', exZh: '你想要来点米饭吗？' },
        { en: 'fish', ph: '/fɪʃ/', zh: '鱼肉/鱼', icon: '🐟', ex: 'Fresh fish makes you clever.', exZh: '新鲜的鱼肉让你更聪明。' },
        { en: 'sweet', ph: '/swiːt/', zh: '甜的', icon: '🍰', ex: 'The strawberry cake is sweet.', exZh: '草莓蛋糕甜甜的。' },
        { en: 'fresh', ph: '/freʃ/', zh: '新鲜的', icon: '🥗', ex: 'The fruit salad is fresh.', exZh: '水果沙拉很新鲜。' },
        { en: 'pass', ph: '/pɑːs/', zh: '递给/传递', icon: '🤲', ex: 'Pass me the bowl, please.', exZh: '请把碗递给我。' },
        { en: 'try', ph: '/traɪ/', zh: '尝试', icon: '🥢', ex: 'Help yourself and try some!', exZh: '别客气，尝一尝吧！' },
        { en: 'yummy', ph: '/ˈjʌmi/', zh: '美味的', icon: '😋', ex: 'Mmm, the noodles are yummy!', exZh: '嗯，面条太好吃了！' }
      ],
      sentences: [
        { type: 'order', zh: '你晚饭想吃点什么？', tokens: ['What', 'would', 'you', 'like', 'for', 'dinner?'], full: 'What would you like for dinner?' },
        { type: 'order', zh: '我想要一些牛肉和蔬菜。', tokens: ['I', 'would', 'like', 'some', 'beef', 'and', 'vegetables.'], full: 'I would like some beef and vegetables.' },
        { type: 'order', zh: '请把碗和勺子递给我。', tokens: ['Pass', 'me', 'the', 'bowl', 'and', 'spoon.'], full: 'Pass me the bowl and spoon.' },
        { type: 'qa', q: 'Would you like a knife and fork?', qZh: '你需要一副刀叉吗？', ans: 'No, thanks. I can use chopsticks.', opts: ['No, thanks. I can use chopsticks.', 'Yes, it is sunny.', 'They are on the sofa.'] },
        { type: 'qa', q: 'What would you like for dinner?', qZh: '你晚餐想吃什么？', ans: 'Some fish and rice, please!', opts: ['Some fish and rice, please!', 'My coat is blue.', 'Forty-two classrooms.'] },
        { type: 'qa', q: 'Help yourself!', qZh: '请随便吃，别客气！', ans: 'Thanks! Everything is yummy!', opts: ['Thanks! Everything is yummy!', 'Let us clean the board.', 'Whose pants are those?'] }
      ]
    },
    {
      id: 'kingdom',
      num: 8,
      name: '荣耀永恒王都',
      sub: 'Family, Jobs & Heroes',
      icon: '👑',
      theme: { sky1: '#1c1917', sky2: '#581c87', ground: '#6b21a8', accent: '#facc15', glow: '#fef08a' },
      desc: '各行各业的守护者齐聚王都，携家人与伙伴击败终焉混沌魔王！',
      monsters: [
        { id: 'shadow_wolf', name: '暗影猎犬', en: 'Shadow Hound', shape: 'beast', color: '#7e22ce', hp: 235, atk: 23, speed: 6.5 },
        { id: 'rune_knight', name: '混沌符文卫', en: 'Rune Guard', shape: 'golem', color: '#eab308', hp: 260, atk: 25, speed: 6.4 },
        { id: 'void_eye', name: '虚空魔眼蝠', en: 'Void Wing', shape: 'bat', color: '#c084fc', hp: 282, atk: 27, speed: 6.1 }
      ],
      boss: {
        id: 'boss_chaos', name: '终焉拼写魔王·卡奥斯', en: 'Lord Lexicon', shape: 'dragon', color: '#f59e0b',
        hp: 580, atk: 34, speed: 5.9, quote: '能一路闯到永恒王座？！让我见识四年级真正词圣的反应与智慧吧！'
      },
      words: [
        { en: 'doctor', ph: '/ˈdɒktə/', zh: '医生', icon: '🩺', ex: 'My uncle is a great doctor.', exZh: '我的叔叔是一位出色的医生。' },
        { en: 'cook', ph: '/kʊk/', zh: '厨师/烹饪', icon: '👨‍🍳', ex: 'The cook makes yummy soup.', exZh: '厨师做出美味的浓汤。' },
        { en: 'driver', ph: '/ˈdraɪvə/', zh: '司机/驾驶员', icon: '🚌', ex: 'The bus driver is careful.', exZh: '公交车司机很细心。' },
        { en: 'farmer', ph: '/ˈfɑːmə/', zh: '农民/农场主', icon: '🌾', ex: 'The farmer grows rice and corn.', exZh: '农民伯伯种植水稻和玉米。' },
        { en: 'nurse', ph: '/nɜːs/', zh: '护士', icon: '🩹', ex: 'My aunt is a helpful nurse.', exZh: '我的阿姨是一位乐于助人的护士。' },
        { en: 'parents', ph: '/ˈpeərənts/', zh: '父母亲', icon: '👨‍👩‍👧', ex: 'I love my dear parents.', exZh: '我爱我亲爱的父母。' },
        { en: 'uncle', ph: '/ˈʌŋkl/', zh: '叔叔/舅舅/伯伯', icon: '👨', ex: 'My uncle is tall and strong.', exZh: '我的叔叔高大又强壮。' },
        { en: 'aunt', ph: '/ɑːnt/', zh: '阿姨/姑姑/舅妈', icon: '👩', ex: 'My aunt has a cute puppy.', exZh: '我的姑姑有一只可爱的小狗。' },
        { en: 'cousin', ph: '/ˈkʌzn/', zh: '堂(表)兄弟姐妹', icon: '🧒', ex: 'I play football with my cousin.', exZh: '我和表弟一起踢足球。' },
        { en: 'baby', ph: '/ˈbeɪbi/', zh: '婴儿/小宝宝', icon: '👶', ex: 'Look at my baby brother!', exZh: '看我的小弟弟！' },
        { en: 'brother', ph: '/ˈbrʌðə/', zh: '兄/弟', icon: '👦', ex: 'My brother likes science.', exZh: '我哥哥喜欢科学。' },
        { en: 'sister', ph: '/ˈsɪstə/', zh: '姐/妹', icon: '👧', ex: 'My sister sings very well.', exZh: '我姐姐唱歌非常好听。' },
        { en: 'people', ph: '/ˈpiːpl/', zh: '人们/家人', icon: '👥', ex: 'How many people in your family?', exZh: '你家里有几口人？' },
        { en: 'helpful', ph: '/ˈhelpfl/', zh: '乐于助人的', icon: '🌟', ex: 'Be helpful at home and school.', exZh: '在家和在学校都要乐于助人。' },
        { en: 'brave', ph: '/breɪv/', zh: '勇敢的', icon: '🦁', ex: 'You are a brave hero!', exZh: '你是一位勇敢的小英雄！' },
        { en: 'clever', ph: '/ˈklevə/', zh: '聪明的', icon: '🧠', ex: 'What a clever student!', exZh: '多么聪明的学生呀！' },
        { en: 'polite', ph: '/pəˈlaɪt/', zh: '有礼貌的', icon: '🙇', ex: 'Always be polite to others.', exZh: '对他人要时刻有礼貌。' },
        { en: 'hero', ph: '/ˈhɪərəʊ/', zh: '英雄/勇者', icon: '🦸', ex: 'Every kid can be a hero.', exZh: '每个孩子都能成为小英雄。' },
        { en: 'magic', ph: '/ˈmædʒɪk/', zh: '魔法/神奇的', icon: '🪄', ex: 'English words are like magic!', exZh: '英语单词就像魔法一样！' },
        { en: 'crown', ph: '/kraʊn/', zh: '皇冠', icon: '👑', ex: 'Win the golden victory crown!', exZh: '赢取金光闪闪的胜利皇冠！' },
        { en: 'family', ph: '/ˈfæməli/', zh: '家庭/家人', icon: '🏡', ex: 'Meet my happy family!', exZh: '来认识一下我幸福的家人吧！' },
        { en: 'player', ph: '/ˈpleɪə/', zh: '运动员/玩家', icon: '🏆', ex: 'He is a football player.', exZh: '他是一名足球运动员。' }
      ],
      sentences: [
        { type: 'order', zh: '你家里有几口人？', tokens: ['How', 'many', 'people', 'are', 'there', 'in', 'your', 'family?'], full: 'How many people are there in your family?' },
        { type: 'order', zh: '你叔叔是做什么工作的？', tokens: ['What', 'is', 'your', 'uncle\'s', 'job?'], full: 'What is your uncle\'s job?' },
        { type: 'order', zh: '我的妈妈是一位友善的护士。', tokens: ['My', 'mother', 'is', 'a', 'friendly', 'nurse.'], full: 'My mother is a friendly nurse.' },
        { type: 'qa', q: 'What is your father\'s job?', qZh: '你爸爸是做什么工作的？', ans: 'He is a doctor.', opts: ['He is a doctor.', 'He is in the bathroom.', 'Yes, it is snowy.'] },
        { type: 'qa', q: 'Is this your baby brother?', qZh: '这是你的小弟弟吗？', ans: 'Yes, it is! He is so cute!', opts: ['Yes, it is! He is so cute!', 'No, they are potatoes.', 'Pass me the fork.'] },
        { type: 'qa', q: 'How many people are there in your family?', qZh: '你家里有几口人？', ans: 'Four! My parents, my sister and me.', opts: ['Four! My parents, my sister and me.', 'Eighty dollars, please.', 'Time for music class!'] }
      ]
    }
  ];

  // 萌宠图鉴与进化系统（每只宠物有 3 个形态阶段）
  const PETS = [
    {
      id: 'fox',
      name: '炽焰小狐',
      en: 'Ember Fox',
      elem: 'fire',
      color: '#f97316',
      glow: '#fdba74',
      icon: '🦊',
      cost: 0,
      forms: ['火苗幼狐', '烈焰灵狐', '九尾炽天狐'],
      desc: '每施放 3 次咒语喷吐狐火追击（12~24点伤害），火焰宝石威力 +25%！',
      skillDesc: '被动：3咒连珠火球 + 火焰宝石增幅'
    },
    {
      id: 'otter',
      name: '泡泡水獭',
      en: 'Bubble Otter',
      elem: 'water',
      color: '#38bdf8',
      glow: '#bae6fd',
      icon: '🦦',
      cost: 90,
      forms: ['溪流水獭', '潮汐水獭', '沧海圣灵獭'],
      desc: '拼出 ≥5 个字母的单词时，立刻涌出治愈泡泡恢复 7~13 点生命！',
      skillDesc: '被动：长词自动回血续航'
    },
    {
      id: 'kitty',
      name: '闪光雷喵',
      en: 'Volt Kitty',
      elem: 'bolt',
      color: '#facc15',
      glow: '#fef08a',
      icon: '🐱',
      cost: 150,
      forms: ['静电奶喵', '疾电雷猫', '雷神天威虎'],
      desc: '每次达成连击（Combo ≥ 2）召唤落雷额外电击怪物，连击越高越疼！',
      skillDesc: '被动：高连击附带落雷真伤'
    },
    {
      id: 'deer',
      name: '森语小鹿',
      en: 'Sprout Deer',
      elem: 'leaf',
      color: '#4ade80',
      glow: '#bbf7d0',
      icon: '🦌',
      cost: 210,
      forms: ['嫩芽幼鹿', '翡翠花鹿', '世界树圣鹿'],
      desc: '每场战斗开局赠予 14~26 点森之护盾，并额外点化 1 颗爱心宝石！',
      skillDesc: '被动：开局护盾 + 爱心宝石祝福'
    },
    {
      id: 'penguin',
      name: '冰晶企鹅',
      en: 'Frost Penguin',
      elem: 'ice',
      color: '#67e8f9',
      glow: '#cffafe',
      icon: '🐧',
      cost: 280,
      forms: ['雪球企鹅', '极光冰企鹅', '凛冬帝王鹅'],
      desc: '施放技能咒语（⚡卡）时冰封怪物 3.2 秒，并直接击退怪物 45% 攻击蓄力条！',
      skillDesc: '被动：技能卡附带寒冰冻结与蓄力推条'
    },
    {
      id: 'dragon',
      name: '星辉幼龙',
      en: 'Astral Dragon',
      elem: 'star',
      color: '#c084fc',
      glow: '#f3e8ff',
      icon: '🐉',
      cost: 380,
      forms: ['星尘雏龙', '银河翼龙', '宇宙星穹圣龙'],
      desc: '每回合棋盘必出一颗 🌈万能彩虹星石，且所有咒语暴击率 +25%！',
      skillDesc: '传说被动：必出彩虹星石 + 高暴击'
    }
  ];

  // 肉鸽冒险赐福（三选一圣物池）
  const RELICS = [
    { id: 'long_blade', name: '博学巨剑', icon: '🗡️', desc: '拼出 ≥6 个字母的长单词时，伤害提升 +35% 并必定暴击！' },
    { id: 'chalice', name: '晨露圣杯', icon: '🏆', desc: '每击败一只怪物，立即恢复 28 点生命值。' },
    { id: 'prism', name: '彩虹棱镜', icon: '🌈', desc: '每次刷新棋盘时，额外生成 1 颗万能字母宝石（可当任意字母）！' },
    { id: 'combo_ring', name: '连击魔戒', icon: '💍', desc: '每次连续成功施法，每层连击提供的伤害加成翻倍（+14%/层）！' },
    { id: 'thorn_mail', name: '荆棘圣盾', icon: '🛡️', desc: '护盾抵挡攻击时反弹 22 点雷霆伤害；触发【完美弹反】时反伤翻倍！' },
    { id: 'echo_shell', name: '回音海螺', icon: '🐚', desc: '完成【听音辨词🔊】特殊魔咒时，威力提升 +45% 并额外掉落 8 金币！' },
    { id: 'hourglass', name: '时滞沙漏', icon: '⏳', desc: '所有怪物的实时蓄力攻击速度减慢 25%，拆弹与思考更从容！' },
    { id: 'fire_orb', name: '烈焰宝珠', icon: '🔥', desc: '棋盘上出现火焰增伤宝石的概率翻倍，且火焰宝石伤害额外 +20%！' },
    { id: 'gold_clover', name: '黄金四叶草', icon: '🍀', desc: '所有战斗与宝石掉落的金币数量提升 +40%！' },
    { id: 'star_cloak', name: '星辰法袍', icon: '🧥', desc: '每回合首次使用“💡精灵提示”或“🔄重排棋盘”时，白送 8 点护盾！' },
    { id: 'vamp_fang', name: '生机书签', icon: '🔖', desc: '每次施放攻击咒语（⚔️卡），自动汲取 4 点生命值。' },
    { id: 'ult_core', name: '奥术魔核', icon: '🔮', desc: '终极必杀技【星穹奥义】充能速度提升 +40%！' }
  ];

  // 勇者等级与头衔（随掌握单词数与闯关数晋升）
  const TITLES = [
    { minWords: 0, title: '🌱 见习拼写学徒' },
    { minWords: 12, title: '📘 微光魔典书童' },
    { minWords: 30, title: '⚡ 符文连线游侠' },
    { minWords: 55, title: '🛡️ 四年级词汇骑士' },
    { minWords: 85, title: '🌟 苍穹双语魔导师' },
    { minWords: 120, title: '👑 魔方大陆小词圣' },
    { minWords: 160, title: '🐉 传奇语灵大宗师' }
  ];

  // 建立全局单词快速索引表（用于支持自由发现棋盘隐藏单词！）
  const WORD_MAP = new Map();
  const ALL_WORDS = [];
  for (const isl of ISLANDS) {
    for (const w of isl.words) {
      const key = w.en.toLowerCase();
      if (!WORD_MAP.has(key)) {
        const item = { ...w, en: key, islandId: isl.id, islandName: isl.name };
        WORD_MAP.set(key, item);
        ALL_WORDS.push(item);
      }
    }
  }

  // 补充常见基础三四年级短词，方便孩子在棋盘上意外连出自由单词获得惊喜奖励！
  const BONUS_MINI_WORDS = [
    ['cat', '小猫', '🐱'], ['dog', '小狗', '🐶'], ['pig', '小猪', '🐷'], ['fox', '狐狸', '🦊'],
    ['ant', '蚂蚁', '🐜'], ['bee', '蜜蜂', '🐝'], ['bird', '小鸟', '🐦'], ['bear', '小熊', '🐻'],
    ['sun', '太阳', '☀️'], ['star', '星星', '⭐'], ['moon', '月亮', '🌙'], ['sky', '天空', '🌌'],
    ['red', '红色', '🔴'], ['blue', '蓝色', '🔵'], ['pink', '粉色', '🩷'], ['gold', '金色', '🪙'],
    ['big', '大的', '🐘'], ['new', '新的', '🆕'], ['old', '旧的/老的', '📜'], ['tall', '高的', '🦒'],
    ['run', '奔跑', '🏃'], ['eat', '吃', '🍽️'], ['see', '看见', '👀'], ['can', '能够', '💪'],
    ['pen', '钢笔', '🖊️'], ['bag', '包', '👜'], ['box', '盒子', '📦'], ['cup', '杯子', '🥤'],
    ['map', '地图', '🗺️'], ['bus', '公交车', '🚌'], ['car', '小汽车', '🚗'], ['ship', '轮船', '🚢'],
    ['cake', '蛋糕', '🎂'], ['egg', '鸡蛋', '🥚'], ['pear', '梨子', '🍐'], ['apple', '苹果', '🍎'],
    ['hand', '手', '✋'], ['foot', '脚', '🦶'], ['head', '头', '🙂'], ['face', '脸', '😊'],
    ['book', '书本', '📕'], ['ball', '球', '⚽'], ['kite', '风筝', '🪁'], ['boat', '小船', '⛵']
  ];

  const BONUS_MAP = new Map();
  for (const [en, zh, icon] of BONUS_MINI_WORDS) {
    if (!WORD_MAP.has(en)) {
      BONUS_MAP.set(en, { en, ph: '', zh, icon, ex: '', exZh: '', isBonus: true });
    }
  }

  return { ISLANDS, PETS, RELICS, TITLES, WORD_MAP, BONUS_MAP, ALL_WORDS };
})();
