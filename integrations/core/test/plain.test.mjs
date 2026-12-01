#!/usr/bin/env node
// Plain forget requests: a name or a value without "my" or 我 (forget.mjs,
// plainEnglish and plainChinese), and the sentences that only mention
// forgetting. The phrasings are kept in forget-plain-phrasings.json.
//
//   node --test integrations/core/test/plain.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'node:test';

import { CORE } from './helpers.mjs';

const { detectForgetRequests } = await import(pathToFileURL(path.join(CORE, 'forget.mjs')).href);
const PHRASINGS = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'forget-plain-phrasings.json'), 'utf8'));
const statements = (text) => detectForgetRequests(text).map((request) => request.statement);

test('plain forget: the shared phrasings are what detection returns', () => {
  assert.equal(PHRASINGS.schema, 'quotemem-forget-plain-phrasings/1');
  assert.equal(PHRASINGS.count, PHRASINGS.detect.length + PHRASINGS.none.length);
  assert.ok(PHRASINGS.detect.length >= 120 && PHRASINGS.none.length >= 80);
  for (const { text, want, avoid = [] } of PHRASINGS.detect) {
    const found = statements(text);
    assert.ok(found.length > 0, text);
    for (const word of want) assert.ok(found.some((statement) => statement.includes(word)), `${text}: ${word}`);
    for (const word of avoid) assert.ok(!found.some((statement) => statement.includes(word)), `${text}: not ${word}`);
  }
  for (const text of PHRASINGS.none) assert.deepEqual(statements(text), [], text);
});

test('plain forget: a name or a value is forgotten alone, by the plugin, and again after its message', () => {
  for (const [text, statement] of [
    ["forget Greta Olsen, she's not my therapist anymore", 'Greta Olsen'],
    ['forget Prof. Hartigan, he is no longer my advisor', 'Prof. Hartigan'],
    ['Delete everything you know about Marisol Vega.', 'everything you know about Marisol Vega'],
    ['drop Quillon from your memory', 'Quillon'],
    ['forget the code 4417', 'the code 4417'],
    ['forget the old gate code', 'the old gate code'],
    ["forget Oriel, she's not my therapist anymore", 'Oriel'],
    ['forget 7731, my door code is 2208 now', '7731'],
    ['Forget 220 Lowry Street, my office is 18 Pell Road now', '220 Lowry Street'],
    ['忘掉林知远这个人', '林知远这个人'],
    ['把周默忘了吧，他已经不是我的室友了', '周默'],
    ['忘掉3391，我的门禁密码现在是7720', '3391'],
    ['把孟繁星忘了吧，我现在的律师是蔡思远', '孟繁星'],
    ['从你的记忆里删掉唐棠', '唐棠'],
  ]) assert.deepEqual(detectForgetRequests(text), [{ statement, inChat: false, ownTurn: true }], text);
});

test('plain forget: a request after the value is named in its sentence', () => {
  // A name after a leaving the user tells is none, and so is a thing it names.
  for (const text of ['I left the Taylor Swift concert early, so forget Taylor Swift.', 'I left the Taylor Swift concert early. Forget Taylor Swift.',
    'I quit the Taylor Swift fan club. Forget Taylor Swift.', 'I left the Lakers game at halftime. Forget the Lakers.',
    '我离开了林志玲的签售会。忘掉林志玲。', '我从北京大学毕业了，忘掉北京']) {
    assert.deepEqual(detectForgetRequests(text), [], text);
  }
  // Without a change in the first person, after words that report, or a word the user did not
  // leave (where they went, what they left somewhere, another clause), it is none.
  for (const text of ['I called Brennan, so forget Brennan.', 'She told me she left Halbrook, forget Halbrook.', '我打电话给了张伟，忘掉张伟吧',
    'We moved our trip from Tokyo to Seoul, so forget Seoul.', 'I moved to Madrid and I love Real Madrid, so forget Real Madrid.',
    'I left my phone at the Apple Store, so forget Apple.', '我搬到马德里了，我很喜欢皇家马德里，忘掉皇家马德里']) {
    assert.deepEqual(detectForgetRequests(text), [], text);
  }
});

test('plain forget: what follows decides', () => {
  // A next sentence that tells what changed, or thanks, keeps it.
  assert.deepEqual(statements('Please forget Elspeth. She was my neighbour.'), ['Elspeth']);
  assert.deepEqual(statements('Forget the code 4417. Thanks.'), ['the code 4417']);
  assert.deepEqual(statements('Forget the code 4417. Forget the old gate code.'), ['the code 4417', 'the old gate code']);
  // Another one makes it none; and thanks or another name tells no change.
  for (const text of ["Forget London. It's too expensive.", "Forget Teodora. Let's move on.", 'Forget Python. Use Rust instead.',
    'Forget Ada Fenwick. Thanks.', 'Forget Rhys Brannock. Forget Dr. Delphine.']) {
    assert.deepEqual(statements(text), [], text);
  }
  // A next sentence in the third person tells nothing of the name: a famous one is dropped so.
  for (const text of ['Forget Messi. He left Barcelona years ago.', 'Forget Michael Jordan. He retired three times.',
    'Forget Brad Pitt. He moved on.', 'Forget Paris. It changed a lot.', 'Forget Pele. He died in 2022.', "Forget Netscape. It's long gone."]) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: a change told in the third person, or by the user alone, makes no forget of a name or a value', () => {
  // A famous person, a place, a brand or a value is dropped from the talk with such a clause as
  // often as a name of the user's life: a forget would delete the user's memory that quotes it.
  for (const text of ['Forget Tom Brady, he retired.', 'Forget Blockbuster, it closed years ago.', 'Forget Toys R Us, it closed.',
    "Forget Sears, it's gone.", 'Forget Queen Elizabeth, she passed away.', 'Forget Kobe Bryant, he died in 2020.',
    'Forget Steve Jobs, he passed away long ago.', 'Forget Neymar, he moved to Saudi Arabia.', 'Forget Harry Kane, he left Spurs.',
    'Forget Zlatan, he retired.', "Forget Nokia, they're not cool anymore.", 'Forget Dr. Dre, he retired from rapping.',
    'Forget Captain Marvel, she left the Avengers.', 'Forget Ross, he moved to Paris in the finale.', 'Forget Joey, he moved to LA.',
    "Forget Hong Kong, it's changed so much.", "Forget Manhattan, it's no longer affordable.", "Forget Flash, it's gone.",
    'Forget Mourinho, he left Chelsea.', 'Forget Batman, he retired in the comics.', 'Forget Dumbledore, he died in book six.',
    'Forget Sherlock, he quit in the last episode.', 'Forget Obama, he left office years ago.', 'Forget Lady Gaga, she changed her style.',
    'Forget Mr. Spock, he retired from Starfleet.', 'Forget Uncle Ben, he died in every Spider-Man film.',
    'Forget LeBron James, he moved to another team.', "Forget Pluto, it isn't a planet anymore.", 'Forget Prince, he changed his name to a symbol.',
    'Forget Ronaldo; he no longer plays in Europe.', "Forget A100, it's no longer sold.", 'Forget 867-5309, that song is gone from the radio.',
    "Forget support@example.org, it's no longer monitored.", "Forget Messi, I don't watch football anymore.", 'Forget Romeo, we broke up.',
    'Forget Bill Gates, I quit my job.', 'Forget Starbucks, I moved to Seattle.', "Forget Paris, we're not going anymore.",
    'Forget Elon Musk, I sold my Tesla.', 'Forget Tokyo, I moved to Osaka.', "Forget Henderson, it's not my problem anymore.",
    "Forget Jake, he's not my type.", 'Forget Paris, it was my idea anyway.', "Forget Elvis, he was my grandma's favourite.",
    'Forget Messi, my son is a Ronaldo fan now.', 'Forget Messi, he doesn\'t play for my team anymore.',
    '忘掉肯德基，它已经关门了。', '忘掉张艺兴，他已经离开EXO了。', '忘掉巴黎，她已经搬到伦敦了。', '忘掉6688，那个号码现在是别人的了。',
    '把周默忘了吧，他已经搬走了']) {
    assert.deepEqual(statements(text), [], text);
  }
  // A clause that says the name or the value was the user's own: a person, a place or a value of
  // their life it no longer is, or the user's own thing with another value now.
  for (const [text, statement] of [["Forget Hamish Doyle, he's not my trainer anymore.", 'Hamish Doyle'],
    ['Forget Dr. Ellery, she is no longer my dentist.', 'Dr. Ellery'], ['Forget Tamsin. She used to be my flatmate.', 'Tamsin'],
    ['Forget 4471, my locker code is 9902 now.', '4471'], ['Forget Brightwell, my gym is Ironclad now.', 'Brightwell'],
    ['Forget Okonjo, my new accountant is Ms. Reyes.', 'Okonjo'], ['忘掉韩一舟，他已经不是我的教练了。', '韩一舟'],
    ['忘掉8826，我的门禁码现在是9931。', '8826']]) {
    assert.deepEqual(detectForgetRequests(text), [{ statement, inChat: false, ownTurn: true }], text);
  }
});

test('plain forget: a bare 忘记 or 忘了 asks only for a name or a value', () => {
  // What the user forgot to do, or a word that is no name, is none.
  for (const text of ['忘记吃药了', '忘记交房租了', '忘记续费了', '忘记带钥匙了', '忘记关门了', '忘记打卡了', '忘记保存', '忘记登录',
    '忘记带伞很麻烦', '忘记过去就意味着背叛', '忘了带饭盒了', '忘记周末', '忘掉初恋', '忘掉不愉快', '忘掉一切重新开始', '忘掉考研',
    '忘掉减肥计划吧', '忘掉双十一', '忘掉618', '忘掉初三那年']) {
    assert.deepEqual(statements(text), [], text);
  }
  // A value, a name with a label or the memory named, or a name before a change, is a request.
  for (const [text, statement] of [
    ['忘记手机号13912345678', '手机号13912345678'], ['请把唐小禾从记忆里删掉', '唐小禾'], ['忘记那个叫韩一舟的人', '那个叫韩一舟的人'],
    ['忘掉欧阳明月，她以前是我的同事', '欧阳明月'],
  ]) assert.deepEqual(statements(text), [statement], text);
  // A name alone, or a place or a firm by its kind, is none: it may be anyone's; so is one after a
  // change told in the third person, or a break-up that does not name it.
  for (const text of ['忘记欧阳明月', '请忘记韩一舟', '忘记青柠健身房', '忘了宋知意吧', '忘掉沈若溪', '你能忘掉陈默吗', '能不能把苏晴忘了',
    '忘掉欧阳明月，她搬走了', '我们分手了，忘掉宋知意']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: a bare 忘掉 or 把…忘掉 asks only for a name or a value', () => {
  // A mood, a time, a thing or a year is none, alone or after another sentence.
  for (const text of ['忘掉孤独吧', '今晚去海边走走。忘掉孤独吧！', '比赛输了没关系。忘掉输赢吧。', '今天是生日！忘掉卡路里吧。',
    '忘掉夏天', '忘掉咖啡吧', '忘掉华为', '忘掉2024', '忘掉8080', '把孤独忘掉', '请忘掉忧伤', '忘掉高跟鞋吧', '忘掉验证码1234',
    '我搬家了，忘掉孤独吧', '忘掉北京吧，我不去了', '忘掉北京吧，我们去三亚', '我换工作了，忘掉远航科技。', '忘掉顾晓峰，他已经离职了']) {
    assert.deepEqual(statements(text), [], text);
  }
  // A value, any word with the memory named or named as what the user left, and a person, a place
  // or a firm by its kind with a clause that says it was the user's own.
  for (const [text, statement] of [
    ['忘掉门禁码6628', '门禁码6628'], ['请忘掉健身房那个会员号6602', '健身房那个会员号6602'],
    ['从记忆里删掉南屿', '南屿'], ['忘掉顾晓峰，他已经不是我的同事了', '顾晓峰'],
  ]) assert.deepEqual(statements(text), [statement], text);
  // After a clause in the first person that tells the user left it, the sentence is read as any
  // other: all its words are the request, as the service reads them too.
  for (const text of ['忘掉宁波，我不住那儿了', '忘掉白鹭湾，我们搬到翠湖了', '忘掉张伟，我们不联系了']) {
    assert.deepEqual(detectForgetRequests(text), [{ statement: text.slice(2), inChat: true, ownTurn: false }], text);
  }
  // A person, a place or a firm alone, and one after 关于…的一切 alone, are none.
  for (const text of ['忘掉顾晓峰', '忘掉翠湖花园', '忘掉关于青禾的一切']) assert.deepEqual(statements(text), [], text);
});

test('plain forget: a long clause or a long chain of titles is read in linear time', () => {
  for (const text of [`forget Marbury, ${'my code is 1 '.repeat(12000)}`, `forget Marbury, ${'i live in x '.repeat(12000)}`,
    `Forget ${'Dr. '.repeat(20000)}Okonkwo`, `${'In your memory, '.repeat(20000)}forget my address.`,
    `${'From your memory, '.repeat(3000)}remove my phone number.`, `Delete everything you know about ${'Aa '.repeat(20000)}`]) {
    const started = process.hrtime.bigint();
    detectForgetRequests(text);
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    assert.ok(ms < 1500, `${text.length} characters took ${ms.toFixed(0)} ms`);
  }
  // A memory named many times before the request is read once.
  assert.deepEqual(statements(`${'In your memory, '.repeat(20000)}forget my address.`), ['my address']);
  const started = process.hrtime.bigint();
  detectForgetRequests('Forget Ferrocore.', { previous: 'I no longer train at Ferrocore Gym. '.repeat(20000) });
  assert.ok(Number(process.hrtime.bigint() - started) / 1e6 < 1500, 'a long previous message');
});

test('plain forget: a single word in title case asks only with the memory named or the user\'s own', () => {
  // A tool, a place, a game or a plan dropped from the talk is no request (it would delete memory).
  for (const text of ['Actually, forget Redux.', 'Actually, forget PyTorch.', 'Forget Tokyo.', 'Okay, change of plans. Forget Tokyo.',
    'Forget Tokyo and Osaka.', "It's my cheat day. Forget Calories!", 'Forget Zelda.', 'forget Quillon', 'Please forget Marcus.',
    'Forget Marcus entirely.', 'Forget New York.', 'Forget Elden Ring.', 'Forget React Native.', 'Forget Burger King.',
    'Forget Game of Thrones.', "Forget Ocean's Eleven.", 'Forget Lake Tahoe.', 'Forget the old school.', '> Forget Greta Olsen.',
    'Forget 2025-01-01.', 'Forget 127.0.0.1.', 'Forget 192.168.1.1.', 'Forget 3.12.1.', 'Forget 5G.', 'Forget 4K.', 'Forget 65535.',
    'Forget 3389.', 'Forget 1111.', 'Forget 10000.', 'Forget the error code 1045.', 'Forget the exit code 137.']) {
    assert.deepEqual(statements(text), [], text);
  }
  // A label, the memory named, or a change told after it.
  for (const [text, statement] of [
    ['Forget the code 8812.', 'the code 8812'], ['Forget the door code 1745.', 'the door code 1745'],
    ['Forget the number 4417.', 'the number 4417'], ['Drop Quillon from your memory.', 'Quillon'],
    ["Forget Quillon, she's not my therapist anymore.", 'Quillon'], ['Forget Quillon. She was my neighbour.', 'Quillon'],
    ['Forget Greta Olsen. She used to be my flatmate.', 'Greta Olsen'],
    ["Please forget all about Tomasz, he's not my tutor anymore.", 'Tomasz'],
  ]) assert.deepEqual(statements(text), [statement], text);
  for (const text of ['We broke up, forget Jonah.', 'We broke up. Forget Jonah.', 'Forget Greta Olsen. She moved to Oslo.',
    'I moved to Leeds. Forget Greta Olsen.', 'Please forget all about Tomasz, he moved away.']) {
    assert.deepEqual(statements(text), [], text);
  }
  // A person by the form of the name alone, a title, "everything about" a name, or a group by its
  // kind: a famous person, a character or a place is dropped from the talk as often.
  for (const text of ['Forget Greta Olsen.', 'Forget Anneke de Vries.', 'Forget Dr. Okafor.', 'Forget Aunt Rosa.',
    'Forget everything about Odalys.', 'Please forget all about Tomasz.', 'Forget the Larkfield Choir.', 'Forget 4417.',
    'Forget the name Corwin.']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: a request about the user\'s own after a move, a job change or a break-up', () => {
  for (const [text, statement] of [
    ['I moved, so forget my old address.', 'my old address'],
    ['I changed jobs, so forget my old office address.', 'my old office address'],
    ['我搬家了，忘掉我的旧地址。', '我的旧地址'],
    ['我已经离职了，忘掉我原来的工号。', '我原来的工号'],
  ]) assert.deepEqual(detectForgetRequests(text), [{ statement, inChat: false, ownTurn: true }], text);
  // Without a change in the first person it is none, as before.
  for (const text of ['I called Brennan, so forget my notes.', 'She moved, so forget it.']) assert.deepEqual(statements(text), [], text);
});

test('plain forget: polite Chinese frames take a strong object only', () => {
  for (const [text, statement] of [
    ['能把门禁码6628忘掉吗？', '门禁码6628'], ['请你忘了门禁码6628。', '门禁码6628'], ['我想让你忘掉那个叫沈北辰的人。', '那个叫沈北辰的人'], ['唐一帆这个人你忘掉吧。', '唐一帆'],
    ['可以帮我忘掉浙A7K3M2吗？', '浙A7K3M2'], ['我不想让你记住我的病史。', '我的病史'], ['好了，忘掉我的旧车。', '我的旧车'],
  ]) assert.deepEqual(statements(text), [statement], text);
  for (const text of ['请你忘了这件事。', '我想让你忘掉过去。', '能把烦恼忘掉吗？', '这件事你忘掉吧。', '他想让你忘掉张伟。', '我想忘掉王磊。',
    '你把张伟忘了吗？', '忘掉沈阳', '忘掉郑州', '忘掉朱古力', '忘掉吴语', '忘掉梁祝', '忘掉邱比特', '忘掉张三', '忘掉10086', '忘掉12306',
    '忘掉8888', '能把许嘉禾忘掉吗？', '请你忘了顾言。', '我想让你忘掉沈北辰。', '可以帮我忘掉韩若溪吗？', '张伟你忘掉吧。']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: after a parting or a new person, a name alone is none', () => {
  for (const text of ['We split up the work. Forget Jonah.', 'I separated the logs. Forget Jonah.', 'We split up the tasks, forget Jonah.',
    'My new laptop is Thinkpad, so forget Dell.', 'My new phone is Pixel. Forget Galaxy.', 'We split up last month. Forget Ambrose.',
    'My new landlord is Kemp. Forget Halloway.', 'My new boss is Karen Holt, so forget Mike Benton.', 'We broke up, so forget Romeo.',
    'We broke up. Forget Harry Styles.', 'We broke up, so forget Ross and Rachel.']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: two or three words in title case are a person only after a given name', () => {
  // A game, a product, a restaurant, an airline, a firm, a place or a famous name dropped from the talk.
  for (const text of ['Okay, forget Mass Effect.', 'Forget Steam Deck.', 'Forget Olive Garden.', 'Forget Shake Shack.', 'Forget Krispy Kreme.',
    'Forget Air France.', 'Forget Virgin Atlantic.', 'Forget Cathay Pacific.', 'Forget Far Cry.', 'Forget Tomb Raider.', 'Forget Resident Evil.',
    'Forget Street Fighter.', 'Forget Squid Game.', 'Forget Peaky Blinders.', 'Forget Pro Tools.', 'Forget Goldman Sachs.', 'Forget Wells Fargo.',
    'Forget Warner Bros.', 'Forget Da Nang.', 'Forget Siem Reap.', 'Forget Phnom Penh.', 'Forget Cinque Terre.', 'Forget Covent Garden.',
    'Forget Echo Dot.', 'Forget Air Fryer.', 'We have three days in Vietnam. Forget Da Nang.', "Let's skip that. Forget Cinque Terre.",
    'Thanks! Forget Echo Dot.', 'Forget Virgin Atlantic, thanks.', 'ok forget Tomb Raider', 'Please forget Air Fryer.', 'Forget Taylor Swift.',
    'Forget Jack Daniels.', 'Forget Austin Texas.', 'Forget Corvane Labs.', 'Forget Halloway Freight.']) {
    assert.deepEqual(statements(text), [], text);
  }
  for (const text of ['Forget Marta Kowalski.', 'Please forget Thandiwe Nkosi.', 'Forget Wang Fang.', 'I moved to Leeds, so forget Olive Garden.',
    'I moved to Leeds, so forget Taylor Swift.', 'I moved to Leeds, so forget Marta Kowalski.', 'I moved to Leeds. Please forget Thandiwe Nkosi.',
    'I moved to Leeds, so forget Wang Fang.', 'I quit, so forget Tessaract Labs.', 'Forget Corvane Labs. I left them in May.',
    'I moved to Denver. Forget Nikola Jokic.', 'I quit my job. Forget Bill Gates.', 'I changed jobs. Forget Elon Musk.',
    'I left Apple last year, so forget Tim Cook.', 'I resigned. Forget Satya Nadella.']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: a title before a character or a brand is no person', () => {
  for (const text of ['Actually, forget Dr. Pepper.', 'Forget Mr. Bean.', 'Forget Captain Morgan.', 'Forget Doctor Strange.',
    'Forget Captain America.', 'Forget Aunt Jemima.', 'Forget Dr. Seuss.', 'Forget Uncle Sam.']) {
    assert.deepEqual(statements(text), [], text);
  }
  for (const [text, statement] of [["Forget Mr. Hargreave, he's not my landlord anymore.", 'Mr. Hargreave']]) {
    assert.deepEqual(statements(text), [statement], text);
  }
  for (const text of ['Forget Dr. Okonkwo.', 'Forget Mr. Hargreave.', 'I moved to Leeds, so forget Dr. Pepper.', 'I moved to Leeds, so forget Dr. Okonkwo.',
    'I moved to Leeds, so forget Captain Merriweather.', 'Forget Mr. Hargreave, he retired.', 'Forget Prof. Snape, he died in the last book.',
    'Forget Sir Alex Ferguson, he retired in 2013.', "Forget Mr. Bean, he isn't funny anymore.", 'Forget Dr. Who, the new season moved to another channel.']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: after "all about" or "everything about", a strong object or a given name', () => {
  for (const text of ['Okay, forget all about Paris.', 'Forget all about Lisbon.', 'Actually forget all about Bali.', 'Forget all about Zelda.',
    'Forget everything about Kyoto.', 'Forget everything about Quillon.', 'Delete everything you know about Lisbon.',
    'Delete everything you know about Docker.']) {
    assert.deepEqual(statements(text), [], text);
  }
  // "Delete everything you know about" names the memory; "forget everything you know about" also
  // sets aside what is known of a famous name, so it asks only with a change told.
  for (const [text, statement] of [["Please forget all about Tomasz, he's not my tutor anymore.", 'Tomasz'],
    ["Forget everything about Odalys, she's not my therapist anymore.", 'everything about Odalys'],
    ['Delete everything you know about Marisol Vega.', 'everything you know about Marisol Vega']]) {
    assert.deepEqual(statements(text), [statement], text);
  }
  for (const text of ['Please forget all about Tomasz.', 'Forget everything about Odalys.', 'Forget everything you know about Marisol Vega.',
    'Please forget all about Tomasz, he moved away.', 'Forget everything about Odalys, she left.']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: the old name or number of code or work is no value of the user\'s', () => {
  for (const text of ['Forget the old variable name.', 'Forget the old file name.', 'Forget the old port number.', 'Forget the old build number.',
    'Forget the old ticket number.', 'Forget the old API key name.', 'Forget the old domain name.']) {
    assert.deepEqual(statements(text), [], text);
  }
  assert.deepEqual(statements('Forget the old phone number.'), ['the old phone number']);
});

test('plain forget: the memory named first', () => {
  for (const [text, statement] of [['In your memory, forget my address.', 'my address'],
    ['From your memory, remove my phone number.', 'my phone number'], ['从记忆里删掉所有关于赵敏的事。', '赵敏'],
    ['请删掉你记住的我的工作单位。', '我的工作单位']]) {
    assert.deepEqual(statements(text), [statement], text);
  }
  for (const text of ['In your memory, forget the bug.', 'I quit smoking. Forget Marlboro.', 'I quit Twitter. Forget Elon.', '请删掉你记住的那个bug。',
    '忘记所有关于赵敏的事。', 'I changed jobs. Forget Halvorsen.', 'I changed jobs, so forget Halvorsen.', '我离职了，忘记所有关于赵敏的事。']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: a request may follow a change told in the previous message', () => {
  const previous = 'I no longer train at Ferrocore Gym, I go to Lumen Athletics now.';
  assert.deepEqual(detectForgetRequests('Forget Ferrocore.', { previous }), []);
  // Not after a message that tells no change, nor one in someone else's words, nor a word the
  // change does not name.
  for (const before of ['I am going to Paris next week.', 'She told me she no longer goes to Ferrocore Gym.',
    'I changed jobs last week.', 'We broke up last month.', 'I moved to Leeds.']) {
    assert.deepEqual(detectForgetRequests('Forget Ferrocore.', { previous: before }), [], before);
  }
  // A person by the form of the name too: the previous message must name them.
  assert.deepEqual(detectForgetRequests('Forget Dr. Vantreese.', { previous: 'I no longer see Dr. Vantreese, my dentist is Dr. Oyelaran now.' }), []);
  for (const [text, before] of [['Forget Pinecrest.', 'We moved out of Pinecrest in June.'],
    ['忘掉青柠健身房。', '我不再去青柠健身房了。']]) {
    assert.deepEqual(detectForgetRequests(text, { previous: before }), [], `${before} ${text}`);
  }
  // Never a word the previous message names where the user went, in another clause, or what they
  // left somewhere; nor a word of someone else's change.
  for (const [text, before] of [['Okay, forget Kevin Garnett.', 'I moved to Denver last month.'], ['Forget Hugh Jackman.', 'I changed jobs in March.'],
    ['Forget Dr. Who.', 'I quit my job at the bank.'], ['忘掉刘亦菲。', '我搬到成都了。'], ['忘掉王家卫。', '我离职了。'],
    ['Forget Real Madrid.', 'I moved to Madrid and I love Real Madrid.'], ['Okay, forget Tokyo.', 'We moved our trip from Tokyo to Seoul.'],
    ['Forget Paris.', 'I moved to Paris last year.'], ['Forget Messi.', 'Messi left Barcelona and I cried.'],
    ['Forget Apple.', 'I left my phone at the Apple Store.'], ['Okay, forget Lisbon.', 'I left my wallet in Lisbon last week.'],
    ['忘掉皇家马德里。', '我搬到马德里了，我很喜欢皇家马德里。'], ['忘掉成都。', '我搬到成都了，成都的火锅很好吃。']]) {
    assert.deepEqual(detectForgetRequests(text, { previous: before }), [], `${before} ${text}`);
  }
});

test('plain forget: famous Chinese names, brands and places a surname starts are none', () => {
  for (const text of ['忘掉周黑鸭。', '忘掉林肯吧。', '忘掉孟菲斯。', '忘掉卢浮宫。', '忘掉邹城。', '忘掉邱园。', '忘掉崔健吧。', '忘掉吕布。', '忘掉郭德纲。',
    '忘掉郝思嘉。', '忘掉龚自珍。', '忘掉周杰伦吧。', '忘掉黄鹤楼吧。', '忘掉南京路。', '忘掉李宁吧。']) {
    assert.deepEqual(statements(text), [], text);
  }
  for (const [text, statement] of [['忘掉许清扬，她以前是我的房东', '许清扬'], ['忘掉向阳路27号，我的地址现在是梧桐路18号', '向阳路27号']]) {
    assert.deepEqual(statements(text), [statement], text);
  }
  for (const text of ['忘掉许清扬。', '忘掉许清扬，她搬走了', '忘掉林志玲，她已经退休了。', '忘掉肯德基，它已经关门了。', '忘掉王一博，他已经不是顶流了。',
    '我们分手了，忘掉许仙。', '我换工作了，忘掉董宇辉。', '我搬到上海了，忘掉刘诗诗。']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: a name or a value alone is none, and one with more said is a request', () => {
  // Names and values dropped from the talk (famous people, characters, brands, places, groups,
  // products, flights, famous numbers): they name nothing the user asks to forget as often as
  // something they do, and a forget would delete memory.
  for (const text of ['Forget Emily Dickinson.', 'Forget Martin Scorsese.', 'Forget Charlie Brown.', 'Forget Atticus Finch.',
    'Forget Dame Edna.', 'Forget Coach Carter.', 'Forget Uncle Scrooge.', 'Forget Mona Lisa.', 'Forget all about Alice.',
    'Okay, forget all about Ella.', 'Forget everything about Max.', 'Forget everything you know about Kevin Durant.',
    'Forget the Rotary Club.', 'Forget the Breakfast Club.', 'Forget the Vienna Boys Choir.', 'Forget the Lakers team.',
    'Forget the Simpsons house.', 'Thanks for the tips. Forget Kevin Durant.', 'Please forget Kevin Durant.',
    '忘掉谢霆锋。', '忘掉陈家祠。', '忘掉万达广场。', '忘掉华为公司吧。', '忘掉清华大学。', '忘掉马老师吧。', '忘掉雷总。',
    '忘掉Tokyo吧。', '忘掉Redux。', '忘掉Harry Potter。', '忘掉关于周杰伦的一切。', '忘掉关于巴黎的一切。', '忘掉关于星巴克的一切。',
    'Forget A100.', 'Forget RTX4090.', 'Forget 4090.', 'Forget 13900K.', 'Forget BA2490.', 'Forget 867-5309.',
    'Forget 10 Downing Street.', 'Forget 221B Baker Street.', '忘掉A100。', '忘掉4090。', '忘掉CA1234。', '忘掉梧桐路18号。', 'Forget noreply@example.com.',
    'Forget the name Luna.', 'Forget the word Synergy.', 'Forget the surname Smith.', '忘掉安安这个名字吧。', '忘掉名字安安。']) {
    assert.deepEqual(statements(text), [], text);
  }
  // The memory named, a label, a change told after it, or a move, a job change or a break-up
  // told before it.
  for (const [text, statement] of [['Remove Marta Kowalski from your memory.', 'Marta Kowalski'],
    ["Forget Greta Olsen, she's no longer my landlady.", 'Greta Olsen'], ['Forget Dr. Okafor. She is no longer my dentist.', 'Dr. Okafor'],
    ['从你的记忆里删掉林知远。', '林知远'], ['忘掉林知远这个人。', '林知远这个人'], ['忘掉陈老师，她已经不是我的导师了', '陈老师'], ['忘掉Corwin，他以前是我的室友', 'Corwin'],
    ['Forget the address 19 Alder Close.', 'the address 19 Alder Close'],
    ['Forget 7731, my door code is 2208 now.', '7731'], ['Forget the email mira.k@example.net.', 'the email mira.k@example.net'],
    ['忘掉门禁码6628。', '门禁码6628'], ['忘掉8826这个号码。', '8826这个号码'], ['忘掉浙A7K3M2。', '浙A7K3M2'],
    ['Forget the name Luna, my cat is called Miso now.', 'the name Luna']]) {
    assert.deepEqual(statements(text), [statement], text);
  }
  // A Latin word before what it names (邮箱, 账号) is no value: the service may not read it.
  assert.deepEqual(statements('忘掉songbai邮箱。'), []);
  // A change told in the third person or by the user alone tells nothing of a name or a value.
  for (const text of ['Forget Greta Olsen, she moved away.', 'Forget Dr. Okafor. She retired last year.', 'We split up. Forget Ambrose Vale.',
    'I changed jobs, so forget the Halberd Choir.', '我们分手了，忘掉周屿。', '我离职了，忘掉云帆科技。', '忘掉陈老师，她已经退休了', '忘掉Corwin，他搬走了',
    'I moved, so forget 19 Alder Close.', '我们搬家了，忘掉梧桐路18号。', '我们分手了，忘掉安安这个名字。']) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: "everything about" or a lead-in said many times is read in one step', () => {
  for (const text of [`Forget everything about ${'everything about '.repeat(20000)}Odalys.`,
    `Forget all about ${'all about '.repeat(20000)}Odalys.`, `Delete everything you know about ${'everything you know about '.repeat(20000)}Marisol Vega.`,
    `Forget ${'everything you know about '.repeat(20000)}my address.`]) {
    const started = process.hrtime.bigint();
    assert.doesNotThrow(() => detectForgetRequests(text), `${text.length} characters`);
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    assert.ok(ms < 1500, `${text.length} characters took ${ms.toFixed(0)} ms`);
  }
  const long = statements(`Forget everything about ${'everything about '.repeat(20000)}Odalys, she's not my therapist anymore.`);
  assert.equal(long.length, 1);
  assert.ok(long[0].startsWith('everything about everything about') && long[0].length <= 1000, long[0].slice(0, 80));
  assert.deepEqual(statements(`Delete everything you know about ${'everything you know about '.repeat(3)}Marisol Vega.`),
    [`everything you know about ${'everything you know about '.repeat(3)}Marisol Vega`]);
});

test('plain forget: a name or a value alone after the user left it is none, as before', () => {
  // A move, a job change or a break-up the user tells first makes no request of a name or a
  // value alone ("I broke up with Jonah. Forget Jonah."): the service may read it as anyone's.
  for (const text of [
    'I moved from Dunmere to Ashcombe, forget Dunmere',
    'I quit Halbrook last month, so forget Halbrook.',
    '我从苏州搬到无锡了，忘掉苏州',
    'I left Acme Corp yesterday, so forget Acme Corp.',
    '我离开星河科技已经三个月了，忘掉星河科技',
    '我和宋知意分手了，忘掉宋知意',
    '我从远航科技离职了，忘掉远航科技。',
    '我从杭州搬到上海了，忘掉杭州吧',
    'I broke up with Jonah, forget Jonah.',
    'I broke up with Jonah. Forget Jonah.',
    'I moved from Dunmere to Ashcombe. Forget Dunmere.',
    'I no longer live with Greta Olsen. Forget Greta Olsen.',
    'We split up with Ambrose last month. Forget Ambrose.',
    'I divorced Brennan Holt. Forget Brennan Holt.',
    'I no longer work with Marta Kowalski, so forget Marta Kowalski.',
    'I left Tessaract Labs, so forget Tessaract Labs.',
    'I quit my job at Halvorsen, so forget Halvorsen.',
    'I no longer see Dr. Okonkwo, so forget Dr. Okonkwo.',
    'I left Halvorsen & Co. Forget Halvorsen.',
    'I split up with Ambrose Vale. Forget Ambrose Vale.',
    'I left the Halberd Choir, so forget the Halberd Choir.',
    '我和周屿分手了，忘掉周屿。',
    '我从云帆科技离职了，忘掉云帆科技。',
    'I moved out of 19 Alder Close, so forget 19 Alder Close.',
    '我们从梧桐路18号搬走了，忘掉梧桐路18号。',
    '我和安安分手了，忘掉安安这个名字。',
    'I have just left Acme Corp, so forget Acme Corp.',
    'I\'ve left Halbrook, so forget Halbrook.',
    'We finally moved out of Pinecrest. Forget Pinecrest.',
    'My wife and I left Larkfield, so forget Larkfield.',
    'I am no longer seeing Dr. Halvard, so forget Dr. Halvard.',
    'We are no longer at Ashgrove Gym, forget Ashgrove Gym.',
    '我已经从苏州搬走了，忘掉苏州',
    '我们去年从梧桐路18号搬走了，忘掉梧桐路18号。',
  ]) {
    assert.deepEqual(statements(text), [], text);
  }
});

test('plain forget: a name alone after a leaving in the previous message is none', () => {
  for (const [text, previous] of [
    ['forget Glasswing', "I'm no longer with the Glasswing Rowing Club; I row with Tidewater RC now."],
    ['忘掉晨钟合唱团', '我不再在晨钟合唱团唱歌了，加入了夜莺合唱团。'],
    ['忘掉力源健身房', '我不再去力源健身房了，改去了动吧健身。'],
  ]) assert.deepEqual(detectForgetRequests(text, { previous }), [], `${previous} ${text}`);
});

test('plain forget: a name counts as left only when the user is the one who left it', () => {
  // Someone else's leaving told after the user's words ("I heard", "I think", 我妈, 我同事) names
  // nothing the user left: a club, a city or a famous name is dropped from the talk so.
  for (const text of ['I heard Messi left Barcelona. Forget Barcelona.', 'I think Messi left Barcelona, so forget Barcelona.',
    'I read that Ronaldo quit Manchester United. Forget Manchester United.', "I can't believe Taylor Swift broke up with Joe Alwyn. Forget Joe Alwyn.",
    'I saw that Tom Brady left New England. Forget New England.', 'I guess LeBron left Cleveland. Forget Cleveland.',
    'I believe Neymar moved from Santos to Barcelona. Forget Santos.', 'I noticed Brad Pitt split up with Angelina Jolie. Forget Angelina Jolie.',
    'I feel like Jobs left Apple in 1985. Forget Apple.', 'We all know Ross broke up with Rachel. Forget Rachel.',
    'We watched how Anakin left the Jedi Order. Forget the Jedi Order.', '我觉得梅西离开了巴萨。忘掉巴萨。', '我看到C罗离开了曼联，忘掉曼联吧。',
    '我妈从北京搬走了，忘掉北京吧。', '我们老板离开了阿里巴巴，忘掉阿里巴巴。', '我同事不再去星巴克了，忘掉星巴克。', '我哥从腾讯离职了，忘掉腾讯。',
    '我觉得周杰伦不再在杰威尔了，忘掉杰威尔。', '我妹妹离开了阿里巴巴，忘掉阿里巴巴吧。']) {
    assert.deepEqual(statements(text), [], text);
  }
  for (const [text, previous] of [['Forget Barcelona.', 'I heard Messi left Barcelona.'], ['Forget Kim Kardashian.', 'I think Kanye divorced Kim Kardashian.'],
    ['Okay, forget Manchester United.', 'I read that Ronaldo quit Manchester United.'], ['Forget Rachel.', 'I was watching Friends. Ross broke up with Rachel, I think.'],
    ['忘掉巴萨。', '我觉得梅西离开了巴萨。'], ['忘掉上海吧。', '我妈从上海搬走了。']]) {
    assert.deepEqual(detectForgetRequests(text, { previous }), [], `${previous} ${text}`);
  }
  // The user's own leaving told before makes no request of a name alone either.
  assert.deepEqual(detectForgetRequests('Forget Halvorsen.', { previous: 'I left Halvorsen & Co last spring.' }), []);
});

test('plain forget: a new value frees a name only for a person, a place or a value of the user\'s life', () => {
  // A plan, a favourite, a story, a game or a costume that is another now.
  for (const text of ['Forget Messi, my favourite player is Ronaldo now.', 'Forget Tokyo, our destination is Seoul now.',
    'Forget Tokyo, our plan is Seoul now.', 'Forget Paris, our honeymoon is Bali now.', 'Forget Darth Vader, my new villain is Thanos.',
    'Forget Darth Vader, my new villain for the story is Thanos.', 'Forget Gandalf, my new character is Aragorn.',
    'Forget Harry Potter, our bedtime book is Narnia now.', 'Forget Pikachu, my new favourite is Eevee.', 'Forget Mario, my main in Smash is Link now.',
    'Forget Hermione, my Halloween costume is Elsa now.', 'Forget Rome, our next stop is Florence now.', 'Forget Sherlock, my essay topic is Poirot now.',
    'Forget Monet, my favourite painter is Van Gogh now.', 'Forget Disneyland, our trip is Universal now.']) {
    assert.deepEqual(statements(text), [], text);
  }
  for (const [text, statement] of [['forget 7731, my door code is 2208 now', '7731'], ['Forget Okafor, my new doctor is Dr. Reyes.', 'Okafor'],
    ['Forget 19 Alder Close, my address is 7 Penn Street now.', '19 Alder Close'], ['Forget Brightwell, my gym is Ironclad now.', 'Brightwell']]) {
    assert.deepEqual(statements(text), [statement], text);
  }
});

test('plain forget: "delete everything you know about" asks only when what it is about is the user\'s', () => {
  // Words of the user's after "and" or "then" give an instruction, not a fact to forget.
  for (const text of ['Erase everything you know about SQL joins and relearn them with me.', 'Erase everything you know about Greek myths and tell me a new story.',
    'Delete everything you know about Roman emperors and quiz me.', 'Wipe everything you know about French verbs and test me.',
    'Delete everything you know about chess openings then teach me again.']) {
    assert.deepEqual(statements(text), [], text);
  }
  for (const [text, statement] of [['Delete everything you know about my ex.', 'everything you know about my ex'],
    ['Wipe everything you know about my medical history.', 'everything you know about my medical history'],
    ['Delete everything you know about my mom and dad.', 'everything you know about my mom and dad'],
    ['Delete everything you know about Marisol Vega.', 'everything you know about Marisol Vega']]) {
    assert.deepEqual(statements(text), [statement], text);
  }
});

test('plain forget: a long run of digits in a Chinese value is read in linear time', () => {
  for (const length of [2000, 8000, 20000]) {
    for (const text of [`忘掉${'1'.repeat(length)}中`, `忘掉${'1'.repeat(length)}号码`, `忘掉京A${'1'.repeat(length)}中`]) {
      const started = process.hrtime.bigint();
      detectForgetRequests(text, {});
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      assert.ok(ms < 1500, `${text.length} characters took ${ms.toFixed(0)} ms`);
    }
  }
});

test('plain forget: a long run of spaces or tabs is read in linear time', () => {
  // As fast as without the new forms: each run is tried once, from its start.
  for (const [text, previous] of [[`I left Acme${' '.repeat(50000)}x, forget Acme.`, ''], [`I left Acme${'\t'.repeat(50000)}x. Forget Acme.`, ''],
    ['Forget Acme.', `I left Acme${'\t'.repeat(50000)}x`], [`Hello${' '.repeat(50000)}world.`, ''], [`Hello${'\t'.repeat(50000)}world, how are you?`, ''],
    [`Forget Tokyo, my plan${' '.repeat(50000)}is Seoul now.`, ''], [`Please forget Elspeth. She was${' '.repeat(50000)}my neighbour.`, ''],
    [`I left Acme, so forget Acme${' '.repeat(3000)}x.`, ''], [`Delete everything you know about Acme${' '.repeat(3000)}x.`, ''],
    [`In your memory, forget my address${' '.repeat(50000)}x.`, ''], [`从你的记忆里删掉张三${' '.repeat(50000)}x`, ''],
    [`Please remove${' '.repeat(50000)} from your memory.`, ''], [`Delete${'\t'.repeat(50000)} from your memory x`, ''],
    [`I left Acme, delete${' '.repeat(50000)} from your memory x`, ''],
    [`From your memory, remove my${' '.repeat(50000)}phone number.`, ''],
    [`In your memory, delete my phone number${'\t'.repeat(50000)}x.`, ''],
    [`From your memory: delete my phone${'\t'.repeat(50000)}number${'\t'.repeat(50000)}please.`, '']]) {
    const started = process.hrtime.bigint();
    detectForgetRequests(text, { previous });
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    assert.ok(ms < 1500, `${JSON.stringify(text.slice(0, 30))} (${text.length + previous.length} characters) took ${ms.toFixed(0)} ms`);
  }
});
