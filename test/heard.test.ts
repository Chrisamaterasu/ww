// A plan typed or said in one line. Wednesday 17 June 2026 is today.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hear, usualStarts, type Heard } from '../src/core/heard.ts';

const ears = { today: '2026-06-17', partner: 'Robin', kinds: ['ward', 'clinic'] as never[] };
const says = (line: string, want: Partial<Heard>, more = {}) => { const got = hear(line, { ...ears, ...more }); assert.ok(got, line); for (const [k, v] of Object.entries(want)) assert.deepEqual(got[k as keyof Heard], v, `"${line}", ${k}: ${JSON.stringify(got)}`); };

test('a name, a day and a time, in any order', () => {
  says('Dinner with Mia Saturday 7pm', { title: 'Dinner with Mia', type: 'social', quick: 'dinner', date: '2026-06-20', start: '19:00', end: undefined, both: false, allDay: false, repeats: false });
  says('saturday 7pm dinner with Mia', { title: 'Dinner with Mia', date: '2026-06-20', start: '19:00' });
  says('On Saturday at 7:30 pm, dinner with Mia at the Blue Door', { title: 'Dinner with Mia at the Blue Door', start: '19:30' });
  says('Dentist 24 June 2.15pm', { title: 'Dentist', type: 'appointment', date: '2026-06-24', start: '14:15' });
  says('dinner', { title: 'Dinner', quick: 'dinner', date: '2026-06-17', start: undefined, allDay: false });
  says('The Nutcracker on Friday at 7 p.m.', { title: 'The Nutcracker', date: '2026-06-19', start: '19:00' });
  says('add a movie tomorrow night at 8', { title: 'Movie', date: '2026-06-18', start: '20:00' });
});

test('every way of saying a day', () => {
  const day = (line: string, date: string, more: Partial<Heard> = {}) => says(`Lunch ${line}`, { title: 'Lunch', date, ...more });
  day('today', '2026-06-17'); day('tonight', '2026-06-17', { part: 'evening' }); day('tomorrow', '2026-06-18'); day('the day after tomorrow', '2026-06-19'); day('fri', '2026-06-19'); day('on Sunday', '2026-06-21');
  day('next Friday', '2026-06-26'); day('this Friday', '2026-06-19'); day('Friday week', '2026-06-26'); day('Wednesday', '2026-06-24'); day('this Wednesday', '2026-06-17'); day('in two weeks', '2026-07-01'); day('in 3 days', '2026-06-20');
  day('20 June', '2026-06-20'); day('June 20', '2026-06-20'); day('20th of June', '2026-06-20'); day('Saturday 20 June', '2026-06-20'); day('Saturday the 20th', '2026-06-20'); day('20/6', '2026-06-20'); day('on the 5th', '2026-07-05'); day('5 June', '2027-06-05'); day('12 January 2027', '2027-01-12'); day('12/1/27', '2027-01-12'); day('29 Feb', '2028-02-29', { cant: 'far' });
  day('this weekend', '2026-06-20'); day('next weekend', '2026-06-27'); day('5 June 2026', '2026-06-05', { cant: 'past' }); day('June 20 1pm', '2026-06-20', { start: '13:00' });
});

test('every way of saying a time', () => {
  const at = (line: string, start: string, end?: string, title = 'Violin') => says(`${title} friday ${line}`, { title, start, end, date: '2026-06-19' });
  at('4pm', '16:00'); at('at 4', '16:00'); at('at 4:45', '16:45'); at('16:45', '16:45'); at('4 to 5pm', '16:00', '17:00'); at('from 9 to 11', '09:00', '11:00'); at('11-1pm', '11:00', '13:00'); at('9am-5pm', '09:00', '17:00'); at('from 9am to 5', '09:00', '17:00'); at('10pm-1am', '22:00', '01:00');
  at('at noon', '12:00'); at('half past 4', '16:30'); at('quarter to 5', '16:45'); at("at 4 o'clock", '16:00'); at('at four', '16:00'); at('at 4 until 6', '16:00', '18:00'); at('between 4 and 6', '16:00', '18:00'); at('4pm for an hour', '16:00', '17:00'); at('4pm for 90 minutes', '16:00', '17:30'); at('at 8 in the morning', '08:00'); at('at 9 at night', '21:00');
  at('at 7', '19:00', undefined, 'Dinner'); at('at 10', '10:00', undefined, 'Brunch'); at('at 1', '13:00', undefined, 'Lunch'); at('at 10', '10:00', undefined, 'Plumber'); at('at 3', '15:00', undefined, 'Plumber'); at('7 to 9', '19:00', '21:00', 'Dinner'); at('7', '19:00', undefined, 'Dinner');
});

test('a stay, a week that repeats, and a whole day', () => {
  says('Away in Tasmania 3-6 July', { title: 'Away in Tasmania', type: 'away', date: '2026-07-03', until: '2026-07-06', allDay: true });
  says('Camping July 3 to 6', { title: 'Camping', type: 'away', date: '2026-07-03', until: '2026-07-06' }); says('Trip 30 June to 2 July', { title: 'Trip', date: '2026-06-30', until: '2026-07-02' });
  says('Camping from Friday to Sunday', { title: 'Camping', date: '2026-06-19', until: '2026-06-21', allDay: true }); says('Camping this weekend', { date: '2026-06-20', until: '2026-06-21', allDay: true }); says('Holiday 28 December to 3 January', { date: '2026-12-28', until: '2027-01-03' });
  says('Pilates every Tuesday 6:30am', { title: 'Pilates', quick: 'pilates', repeats: true, date: '2026-06-23', start: '06:30' }); says('Pilates on Wednesdays at 6pm', { repeats: true, date: '2026-06-17', start: '18:00' }); says('Book club weekly thursday 7pm', { title: 'Book club', repeats: true, date: '2026-06-18' });
  says('Work Friday', { title: '', type: 'work', allDay: true, date: '2026-06-19' }); says('Clinic tomorrow 1pm', { title: '', type: 'clinic', start: '13:00', allDay: false }); says('Fun run Sunday all day', { title: 'Fun run', type: 'exercise', allDay: true });
});

test('who it is for', () => {
  says('Dinner with Robin Saturday 7pm', { title: 'Dinner', both: true }); says('dinner with robin and Mia saturday', { title: 'Dinner with Mia', both: true }); says('Dinner with Mia and Robin saturday', { title: 'Dinner with Mia', both: true }); says('Brunch Sunday 10am for both of us', { title: 'Brunch', both: true }); says('Robin and I see Mia friday', { title: 'See Mia', both: true });
  says("We're having dinner Saturday", { title: 'Dinner', both: true }); says('Pick up Robin Friday 5pm', { title: 'Pick up Robin', type: 'driving', both: false }); says("Robin's birthday lunch Friday", { title: "Robin's birthday lunch", both: false }); says('Dinner with Robinson Friday', { title: 'Dinner with Robinson', both: false });
  says('Dinner with R.(b Friday', { title: 'Dinner', both: true }, { partner: 'R.(b' });
});

test('numbers and days that belong to the name stay in it', () => {
  says("Mia's 30th birthday Saturday 6pm", { title: "Mia's 30th birthday", date: '2026-06-20', start: '18:00' }); says('Coffee at 7 Mill Street Friday 10am', { title: 'Coffee at 7 Mill Street', start: '10:00' }); says('Table for 4 Friday 7pm', { title: 'Table for 4', start: '19:00' });
  says('Lunch in the sun', { title: 'Lunch in the sun', date: '2026-06-17' }); says('Saturday night markets', { title: 'Night markets', date: '2026-06-20' }); says('Movie night Friday', { title: 'Movie night', date: '2026-06-19', part: undefined }); says('Tomorrow morning tea with Mia', { title: 'Morning tea with Mia', date: '2026-06-18' }); says('Tenpin with Mia', { title: 'Tenpin with Mia', start: undefined });
  says('Friday 4 people over', { title: '4 people over', start: undefined }); says('10-12 people over Friday', { title: '10-12 people over', start: undefined }); says('Dinner every second week', { title: 'Dinner every second week', repeats: false });
});

test('the day it was opened from, when the line does not say', () => { says('Dinner 7pm', { date: '2026-07-04', start: '19:00' }, { day: '2026-07-04' }); says('Dinner Friday 7pm', { date: '2026-06-19' }, { day: '2026-07-04' }); });

test('in Chinese too', () => {
  says('周六晚上7点和Mia吃晚饭', { title: '和Mia吃晚饭', quick: 'dinner', date: '2026-06-20', start: '19:00' }); says('明天下午3点半看牙', { title: '看牙', type: 'appointment', date: '2026-06-18', start: '15:30' }); says('6月20日 聚会', { title: '聚会', type: 'social', date: '2026-06-20' });
  says('每周二早上9点瑜伽', { title: '瑜伽', repeats: true, date: '2026-06-23', start: '09:00' }); says('下周五全天 旅行', { title: '旅行', type: 'away', date: '2026-06-26', allDay: true }); says('今晚八点我们一起看电影', { title: '看电影', both: true, start: '20:00' }); says('周五下午2点到4点 琴课', { title: '琴课', start: '14:00', end: '16:00' });
});

test('the way people really put it', () => {
  for (const x of ['Dinner next week Friday', 'Friday next week dinner', 'Dinner next Friday', 'Dinner Friday of next week']) says(x, { title: 'Dinner', date: '2026-06-26' });
  says('Breakfast at 8', { start: '08:00' }); says('1/2 day Friday', { title: '1/2 day', date: '2026-06-19' }); says('Party 1/2', { date: '2027-02-01' });
  says('Dinner at Sun Kitchen Friday', { title: 'Dinner at Sun Kitchen', date: '2026-06-19' }); says('Lunch sun 12', { title: 'Lunch', date: '2026-06-21', start: '12:00' });
  says('Away until Friday', { date: '2026-06-17', until: '2026-06-19', allDay: true }); says('Away from tomorrow until Sunday', { date: '2026-06-18', until: '2026-06-21' });
  says('Yoga tomorrow 6pm for an hour and a half', { title: 'Yoga', start: '18:00', end: '19:30' }); says('Walk tomorrow 5pm for half an hour', { end: '17:30' });
  says('Friday at 7 dinner with Mia', { title: 'Dinner with Mia', date: '2026-06-19', start: '19:00' }); says('Tomorrow at 10 dentist', { title: 'Dentist', start: '10:00' }); says('Friday at 7 Mill Street', { title: 'At 7 Mill Street', start: undefined });
  says('Work 9-5 Friday', { type: 'work', start: '09:00', end: '17:00' }); says('Gym tmr 6am', { title: 'Gym', date: '2026-06-18' }); says('Gym tommorow 6am', { title: 'Gym', date: '2026-06-18' });
  says("Get together at Mum's Saturday", { title: "Get together at Mum's", both: false }); says('Movie together Friday 8pm', { title: 'Movie', both: true });
  says('Dinner on the 3rd of July', { title: 'Dinner', date: '2026-07-03' }); says('Away the 3rd to the 6th of July', { date: '2026-07-03', until: '2026-07-06' });
  says('Gym Monday and Wednesday', { title: 'Gym', date: '2026-06-22', more: true }); says('Gym Monday', { more: undefined }); says('Party midnight', { date: '2026-06-18', start: '00:00' });
});
test('and in Chinese', () => {
  says('明天7点吃晚饭', { title: '吃晚饭', date: '2026-06-18', start: '19:00' }); says('晚上12点看球', { title: '看球', date: '2026-06-18', start: '00:00' }); says('中午12点吃饭', { start: '12:00' });
  says('明早跑步', { title: '跑步', date: '2026-06-18', part: 'morning' }); says('周末爬山', { title: '爬山', date: '2026-06-20' }); says('下周末露营', { title: '露营', type: 'away', date: '2026-06-27' });
  says('7月3日到6日露营', { title: '露营', date: '2026-07-03', until: '2026-07-06' }); says('3号到6号出差', { title: '出差', date: '2026-07-03', until: '2026-07-06' }); says('下下周五吃饭', { title: '吃饭', date: '2026-07-03' });
});
test('nothing in, nothing out, and nothing breaks it', () => {
  assert.equal(hear('   ', ears), null); assert.equal(hear('\uE100 \uE001', ears), null); says('saturday 7pm', { title: '', type: undefined, date: '2026-06-20', start: '19:00' });
  for (const x of ['<b>x</b>', '99/99 at 99', 'at', 'every', '$&', '7', 'to to to', 'a'.repeat(500), '31 February', '点', '每周', '0/0', '25:99', 'from to', '1-2-3-4', 'Friday Friday Friday to Friday', 'half past', '\\(']) assert.ok(hear(x, ears), x);
  assert.ok(hear('a'.repeat(500), ears)!.title.length <= 60);
});

test('times to offer when only part of the day was said', () => { assert.deepEqual(usualStarts('social', 'dinner', 'evening'), ['17:00', '18:00', '18:30', '19:00', '19:30']); assert.deepEqual(usualStarts('exercise', 'gym', 'morning'), ['06:30', '09:00']); assert.deepEqual(usualStarts('appointment', undefined, 'morning'), ['09:00', '10:00', '11:00']); });
