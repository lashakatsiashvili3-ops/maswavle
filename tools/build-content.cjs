// აგებს src/content/catalog.json და src/content/lessons.json ფაილებს
// წყაროები: თეორიული ბაზის დოკუმენტის მონაცემები (core.js, subjects.js), პროტოტიპის გაკვეთილები, ახალი გაკვეთილები
const fs = require('fs'), path = require('path');
const C = require('./doc-core.cjs');
const SUB = require('./doc-subjects.cjs');
const proto = require('./proto.json');
const core1 = require('./core1.cjs');
const civics = require('./civics.cjs');
const special = require('./special.cjs');
const core2 = require('./core2.cjs');
const core3 = require('./core3.cjs');
const core4 = require('./core4.cjs');
const core5 = require('./core5.cjs');
const sp2 = require('./sp2.cjs');
const core6 = require('./core6.cjs');
const core7 = require('./core7.cjs');
const sp4 = require('./sp4.cjs');
const sp5 = require('./sp5.cjs');
const sp6 = require('./sp6.cjs');
const sp3 = require('./sp3.cjs');
const core8 = require('./core8.cjs');
const core9 = require('./core9.cjs');
const sp7 = require('./sp7.cjs');
const core10 = require('./core10.cjs');
const core11 = require('./core11.cjs');
const sp8 = require('./sp8.cjs');
const sp9 = require('./sp9.cjs');
const abit = require('./abit.cjs');

const SUBJECT_IDS = ['ka','ka2','math','foreign','science','physics','chemistry','biology','geography','history','civics','primary-social','art','music','pe','ict','chess'];
const ROLE_IDS = ['primary','special','mentor'];
const LV = {"დაწყებითი":"primary","საბაზო":"basic","საშუალო":"secondary"};
const levelsOf = s => s.includes("ყველა საფეხური") ? ["primary","basic","secondary"] : Object.keys(LV).filter(k => s.includes(k)).map(k => LV[k]);
const split = s => Array.isArray(s) ? s : s.split("; ");

// საერთო ბირთვი (ორი ცვლილებით თეორიულ ბაზასთან შედარებით)
const coreMods = C.core.map((m, i) => ({ id: `core-${i+1}`, title: m.t, std: m.std, concepts: m.c, lessons: m.l.map((t, j) => ({ id: `core-${i+1}-${j+1}`, title: t })) }));
coreMods[6].lessons.push({ id: 'core-7-6', title: 'მაღალი მოლოდინები ყველასთვის' });
coreMods[8].lessons[0].title = 'აქტიური სწავლების მეთოდები და ჯგუფური მუშაობა';
// პერსონალური გზები: ექსპერტიზის მოდულები და სფეროები
const PATHS = require('./paths.cjs');
PATHS.coreExtra.forEach(([t, ls], j) => { const i = coreMods.length + 1; coreMods.push({ id: `core-${i}`, title: t, lessons: ls.map((x, k) => ({ id: `core-${i}-${k+1}`, title: x })) }); });

const subjects = SUB.map((s, i) => {
  const id = SUBJECT_IDS[i];
  const did = s.did.map((m, j) => ({ id: `${id}-d-${j+1}`, title: m[0], levels: ["primary","basic","secondary"], lessons: split(m[1]).map((t, k) => ({ id: `${id}-d-${j+1}-${k+1}`, title: t })) }));
  const know = s.know.map((m, j) => ({ id: `${id}-k-${j+1}`, title: m[0], levels: levelsOf(m[1]), lessons: split(m[2]).map((t, k) => ({ id: `${id}-k-${j+1}-${k+1}`, title: t })) }));
  const levels = [...new Set(know.flatMap(m => m.levels))];
  return { id, name: s.n, group: s.g, grades: s.gr, news: s.news, levels, did, know, misconceptions: s.mis };
});
const roles = C.roles.map((r, i) => ({ id: ROLE_IDS[i], title: r.t, intro: r.why,
  modules: r.m.map((m, j) => ({ id: `role-${ROLE_IDS[i]}-${j+1}`, title: m[0], lessons: split(m[1]).map((t, k) => ({ id: `role-${ROLE_IDS[i]}-${j+1}-${k+1}`, title: t })) })) }));

// გაკვეთილები
const lessons = {};
const MAP = { '0-0':'core-2-1','0-1':'core-2-2','0-2':'core-2-3','1-0':'core-3-2','1-1':'core-3-3','1-2':'core-3-4',
  '2-0':'core-5-1','2-1':'core-5-2','2-2':'core-5-3','3-0':'core-6-1','3-1':'core-6-2','3-2':'core-6-3',
  '4-0':'core-7-1','4-1':'core-7-3','4-2':'core-7-6','5-0':'core-9-1','5-1':'core-8-2','5-2':'core-12-1' };
proto.forEach((u, ui) => u.ls.forEach((l, li) => {
  const id = MAP[`${ui}-${li}`]; if (!id) throw new Error('unmapped ' + ui + li);
  lessons[id] = { ex: l.ex, ch: l.ch };
}));
// მიმდინარე ფარგლები: მხოლოდ საერთო პედაგოგიური ბირთვი და სპეციალური მასწავლებლის მიმართულება.
// საგნებისა და როლების ბილიკები (და civics.cjs-ის გაკვეთილები) შენახულია და მოგვიანებით ჩაირთვება: SUBJECTS_ON = true.
const SUBJECTS_ON = false;
if (!SUBJECTS_ON) { subjects.length = 0; roles.length = 0; }
[core1, core2, core3, core4, core5, core6, core7, ...(SUBJECTS_ON ? [civics] : []), special.lessons, sp2, sp3, sp4, sp5, sp6, core8, core9, sp7, core10, core11, sp8, sp9, abit.lessons].forEach(f => Object.entries(f).forEach(([id, l]) => lessons[id] = l));
// სპეციალური მასწავლებლის მიმართულება
const specialCat = { tracks: [...special.tracks, PATHS.spLead].map(t => ({ id: t.id, label: t.label, title: t.title, modules: t.modules.map((m, j) => ({ id: `${t.id}-${j+1}`, title: m[0], lessons: m[1].map((x, k) => ({ id: `${t.id}-${j+1}-${k+1}`, title: x })) })) })) };

// აბიტურიენტის გზა
const abitCat = { tracks: [abit.track].map(t => ({ id: t.id, label: t.label, title: t.title, modules: t.modules.map((m, j) => ({ id: `${t.id}-${j+1}`, title: m[0], lessons: m[1].map((x, k) => ({ id: `${t.id}-${j+1}-${k+1}`, title: x })) })) })) };

const all = [...coreMods, ...abitCat.tracks.flatMap(t => t.modules), ...subjects.flatMap(s => [...s.did, ...s.know]), ...roles.flatMap(r => r.modules), ...specialCat.tracks.flatMap(t => t.modules)].flatMap(m => m.lessons.map(l => l.id));
Object.keys(lessons).forEach(id => { if (!all.includes(id)) throw new Error('lesson without slot ' + id); });
// სფეროების შემოწმება: ყოველი გაკვეთილის ადგილი ზუსტად ერთ სფეროსა და დონეშია
for (const [dir, list] of Object.entries(PATHS.areas)) {
  const ids = list.flatMap(a => [...a.a, ...a.b, ...a.c]);
  ids.forEach(id => { if (!all.includes(id)) throw new Error(dir + ': no slot ' + id); });
  if (new Set(ids).size !== ids.length) throw new Error(dir + ': duplicate lesson in areas');
  const pool = dir === 'general' ? coreMods.flatMap(m => m.lessons.map(l => l.id)) : dir === 'abit' ? abitCat.tracks.flatMap(t => t.modules.flatMap(m => m.lessons.map(l => l.id))) : specialCat.tracks.flatMap(t => t.modules.flatMap(m => m.lessons.map(l => l.id)));
  const miss = pool.filter(id => !ids.includes(id)); if (miss.length) throw new Error(dir + ': not in any area ' + miss.join(','));
}

// სტატუსი: ყველა გაკვეთილი სამუშაო ვერსიაა, სანამ მისი id tools/approved.json-ში არ ჩაიწერება
const approved = new Set(require('./approved.json'));
// ვარიანტების გადამუშავება (tools/opts/*.cjs): ოთხი ვარიანტი, პირველი სწორია და გაკვეთილში ირევა
for (const f of fs.readdirSync(path.join(__dirname, 'opts')).filter(f => f.endsWith('.cjs')).sort()) {
  const ov = require(path.join(__dirname, 'opts', f));
  for (const [key, v] of Object.entries(ov)) {
    const [id, i] = key.split('#'); const x = lessons[id]?.ex?.[+i];
    if (!x || !x.o) throw new Error('ვარიანტის გადამუშავება ვერ მოიძებნა: ' + key);
    if (v.p) { for (const [j, t] of Object.entries(v.p)) { if (!x.o[+j] || +j === 0) throw new Error('არასწორი ჩანაცვლება: ' + key); x.o[+j] = t; } continue; }
    if (v.o.length !== 4) throw new Error('ოთხი ვარიანტი უნდა იყოს: ' + key);
    x.o = v.o; x.a = 0; if (v.k) x.k = v.k; if (v.q) x.q = v.q; if (v.e) x.e = v.e;
  }
}
Object.keys(lessons).forEach(id => { lessons[id].draft = !approved.has(id); });

// შინაარსის მდგომარეობის ანგარიში
const report = [];
const line = (name, mods) => { const ids = mods.flatMap(m => m.lessons.map(l => l.id)); const r = ids.filter(i => lessons[i]); const a = r.filter(i => approved.has(i));
  report.push(`| ${name} | ${ids.length} | ${r.length} | ${a.length} |`); return [ids.length, r.length, a.length]; };
let T = [0, 0, 0]; const add = v => { T = T.map((x, i) => x + v[i]); };
add(line('საერთო პედაგოგიური ბირთვი', coreMods));
subjects.forEach(s => { add(line(s.name + ' — დიდაქტიკა', s.did)); add(line(s.name + ' — საგნობრივი ცოდნა', s.know)); });
roles.filter(r => r.id !== 'special').forEach(r => add(line('როლი: ' + r.title, r.modules)));
specialCat.tracks.forEach(t => add(line('სპეციალური მასწავლებელი — ' + t.label, t.modules)));
fs.writeFileSync(path.join(__dirname, '..', 'CONTENT_STATUS.md'), `# შინაარსის მდგომარეობა\n\nავტომატურად გენერირდება: \`node tools/build-content.cjs\`\n\n| ბილიკი | გაკვეთილის ადგილი | დაწერილი | ექსპერტის მიერ დამტკიცებული |\n|---|---:|---:|---:|\n${report.join('\n')}\n| **სულ** | **${T[0]}** | **${T[1]}** | **${T[2]}** |\n`);

const out = path.join(__dirname, '..', 'src', 'content');
fs.writeFileSync(path.join(out, 'catalog.json'), JSON.stringify({ version: 1, core: { id: 'core', title: 'საერთო პედაგოგიური ბირთვი', modules: coreMods }, subjects, roles: roles.filter(r => r.id !== 'special'), special: specialCat, abit: abitCat, paths: PATHS.areas }, null, 1));
fs.writeFileSync(path.join(out, 'lessons.json'), JSON.stringify(lessons, null, 1));
console.log('slots', all.length, 'lessons', Object.keys(lessons).length);
