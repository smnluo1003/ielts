export type BreakdownPart = {
  part: string;
  meaning: string;
};

export type WordBreakdown = {
  parts: BreakdownPart[];
  summary: string;
};

const PREFIXES: Record<string, string> = {
  counter: "反对/相对",
  inter: "之间/相互",
  intra: "在内",
  extra: "超出/额外",
  ultra: "极端/超",
  super: "超/上",
  hyper: "过度",
  hypo: "不足/下",
  trans: "跨越/改变",
  intro: "向内",
  retro: "向后",
  ante: "在前",
  post: "在后",
  pre: "预先/在前",
  pro: "向前/支持",
  anti: "反对",
  auto: "自动/自我",
  bi: "双",
  tri: "三",
  multi: "多",
  semi: "半",
  mono: "单一",
  micro: "微小",
  macro: "宏大",
  tele: "远距离",
  socio: "社会",
  psycho: "心理",
  geo: "地球/土地",
  bio: "生命",
  photo: "光",
  hydro: "水",
  therm: "热",
  chron: "时间",
  phon: "声音",
  graph: "写/图",
  over: "过度/在上",
  under: "不足/在下",
  out: "出/超越",
  up: "向上",
  down: "向下",
  mis: "错误",
  dis: "否定/分离",
  de: "向下/去除",
  re: "再次/回",
  un: "否定",
  in: "不/向内",
  im: "不/向内",
  il: "不",
  ir: "不",
  non: "非",
  en: "使/进入",
  em: "使/进入",
  ex: "出/前任",
  sub: "在下/次",
  sur: "超过/在上",
  co: "共同",
  con: "共同/加强",
  com: "共同",
  col: "共同",
  cor: "共同",
  syn: "共同",
  sym: "共同",
  para: "旁/辅助",
  meta: "超越/关于自身",
  neo: "新",
  paleo: "古",
  eco: "生态/家",
  equi: "相等",
  homo: "相同",
  hetero: "不同",
};

const ROOTS: Record<string, string> = {
  par: "平等/配对",
  equ: "平等",
  parity: "平等",
  spect: "看",
  spec: "看/种类",
  vis: "看",
  vid: "看",
  scope: "看/范围",
  dict: "说/宣告",
  duc: "引导",
  duct: "引导",
  port: "携带",
  fer: "携带/产生",
  struct: "建造",
  stru: "建造",
  tract: "拉",
  press: "压",
  mit: "送/放",
  miss: "送",
  pos: "放",
  pon: "放",
  stat: "站/状态",
  sta: "站",
  sist: "站/坚持",
  cred: "相信",
  fid: "信任",
  jur: "法律/发誓",
  leg: "法/读",
  lect: "读/选",
  log: "说/学",
  loqu: "说",
  voc: "叫/声音",
  vok: "叫/声音",
  nounce: "宣告",
  scrib: "写",
  script: "写",
  graph: "写/图",
  gram: "写",
  chron: "时间",
  tempor: "时间",
  loc: "地方",
  mob: "动",
  mov: "动",
  mot: "动",
  mut: "变",
  vers: "转",
  vert: "转",
  vol: "转/意愿",
  rupt: "破",
  fract: "破",
  frag: "破",
  flu: "流",
  flux: "流",
  form: "形",
  morph: "形",
  gen: "产生",
  gn: "知/生",
  nat: "出生/自然",
  vit: "生命",
  viv: "活",
  mort: "死",
  bio: "生命",
  psych: "心理",
  ment: "心/思考",
  cogn: "知",
  sci: "知",
  sens: "感觉",
  sent: "感觉",
  path: "病/感情",
  pass: "感情/通过",
  pet: "寻求",
  quest: "寻求",
  quir: "寻求",
  cur: "跑/关心",
  cours: "跑",
  ped: "脚/儿童",
  man: "手",
  oper: "工作",
  lab: "劳动",
  techn: "技能",
  arch: "统治/主要",
  dem: "人民",
  popul: "人民",
  urb: "城市",
  pol: "城市/政策",
  civ: "公民",
  cult: "培养/文化",
  agr: "田/农业",
  mar: "海",
  terr: "土地",
  astro: "星",
  luna: "月",
  sol: "太阳/独自/坚固",
  numer: "数",
  quant: "量",
  metr: "测量",
  meter: "测量",
  cent: "百",
  mill: "千/小",
  magn: "大",
  maj: "大",
  min: "小",
  medi: "中间",
  mid: "中间",
  centr: "中心",
  circ: "圆/环绕",
  cycl: "圆/循环",
  ann: "年",
  annu: "年",
  di: "日",
  noct: "夜",
  luc: "光",
  clar: "清晰",
  aud: "听",
  son: "声音",
  ton: "音/调",
  tact: "触",
  tang: "触",
  ol: "闻",
  gust: "尝",
  cap: "头/抓",
  capt: "抓",
  cept: "拿",
  ceiv: "拿",
  ceive: "拿",
  ten: "持有",
  tain: "持有",
  tin: "持有",
  hab: "拥有/居住",
  habit: "拥有/习惯",
  pend: "挂/支付",
  pens: "衡量/支付",
  plic: "折/复杂",
  ply: "折/层",
  join: "连接",
  junct: "连接",
  sequ: "跟随",
  sec: "跟随",
  grad: "步/级",
  gress: "走",
  gradu: "步",
  ven: "来",
  vent: "来/风",
  it: "走",
  err: "漫游/错",
  nom: "名/法则",
  onym: "名",
  ver: "真实",
  veri: "真实",
  cert: "确定",
  fin: "结束/界限",
  term: "界限",
  lim: "界限",
  clud: "关闭",
  clos: "关闭",
  clus: "关闭",
  vac: "空",
  van: "空",
  void: "空",
  plen: "满",
  ple: "满",
  pli: "满/折叠",
  fac: "做",
  fic: "做",
  fect: "做",
  act: "做/驱动",
  ag: "做/驱动",
  ig: "做/驱动",
  val: "价值/强",
  vail: "价值/强",
  potent: "力量",
  fort: "强",
  dur: "持续",
  firm: "坚定",
  integr: "完整",
  part: "部分",
  tot: "全",
  omni: "全",
  pan: "全",
  holo: "全",
  uni: "一",
  null: "无",
  ne: "无",
  priv: "私",
  prop: "自己的/适当",
  proper: "自己的",
  commun: "共同",
  shar: "分享",
  tribut: "给予",
  don: "给",
  dat: "给",
  grant: "给予",
  serv: "保存/服务",
  conserv: "保存",
  aid: "帮助",
  juv: "年轻",
  sen: "老",
  nov: "新",
  veter: "老",
  prim: "第一",
  ult: "最后",
  origin: "起源",
  ori: "起源",
  rad: "根/放射",
  radic: "根",
  flor: "花/繁荣",
  faun: "动物",
  zo: "动物",
  botan: "植物",
  semin: "种子",
  gran: "颗粒/谷物",
  carn: "肉",
  herb: "草",
  sanit: "健康",
  medic: "医",
  therap: "治疗",
  pharm: "药",
  toxic: "毒",
  noc: "伤害",
  dam: "伤害",
  bene: "好",
  mal: "坏",
  eu: "好",
  dys: "坏",
};

const SUFFIXES: Record<string, string> = {
  tion: "名词（行为/状态）",
  sion: "名词（行为/状态）",
  ation: "名词（行为/状态）",
  ition: "名词（行为/状态）",
  uation: "名词（行为/状态）",
  ment: "名词（结果/行为）",
  ness: "名词（性质）",
  ity: "名词（性质/状态）",
  ty: "名词（性质）",
  hood: "名词（状态/时期）",
  ship: "名词（关系/技能）",
  dom: "名词（领域/状态）",
  ism: "名词（主义/学说）",
  ist: "名词（从事者）",
  er: "名词/比较级（人/物）",
  or: "名词（执行者）",
  ance: "名词（状态/行为）",
  ence: "名词（状态/行为）",
  ancy: "名词（状态）",
  ency: "名词（状态）",
  al: "形容词/名词",
  ial: "形容词/名词",
  ual: "形容词/名词",
  ical: "形容词（…的）",
  ic: "形容词/名词",
  ous: "形容词（充满…）",
  ious: "形容词（充满…）",
  eous: "形容词（充满…）",
  ful: "形容词（充满）",
  less: "形容词（缺乏）",
  able: "形容词（可…的）",
  ible: "形容词（可…的）",
  ive: "形容词（具有…性质）",
  ative: "形容词（具有…性质）",
  itive: "形容词（具有…性质）",
  ize: "动词（使…化）",
  ise: "动词（使…化）",
  fy: "动词（使…化）",
  ify: "动词（使…化）",
  en: "动词（使成为）",
  ly: "副词",
  ward: "方向",
  wards: "方向",
  wise: "方式",
  ing: "进行时/名词",
  ed: "过去式/形容词",
};

function findRootSegment(text: string): BreakdownPart[] | null {
  const keys = Object.keys(ROOTS).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (text === key) {
      return [{ part: key, meaning: ROOTS[key] }];
    }
    if (text.startsWith(key) && text.length > key.length) {
      const tail = text.slice(key.length);
      const tailRoot = findRootSegment(tail);
      if (tailRoot) {
        return [{ part: key, meaning: ROOTS[key] }, ...tailRoot];
      }
      return [
        { part: key, meaning: ROOTS[key] },
        { part: tail, meaning: "词干剩余部分" },
      ];
    }
  }
  return null;
}

function analyzeToken(token: string, hint?: string): BreakdownPart[] {
  const w = token.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return [{ part: token, meaning: hint ?? "—" }];

  const parts: BreakdownPart[] = [];
  let rest = w;

  const prefixKeys = Object.keys(PREFIXES).sort((a, b) => b.length - a.length);
  for (const p of prefixKeys) {
    if (rest.startsWith(p) && rest.length > p.length + 2) {
      parts.push({ part: p + "-", meaning: PREFIXES[p] });
      rest = rest.slice(p.length);
      break;
    }
  }

  let suffixPart: BreakdownPart | null = null;
  const suffixKeys = Object.keys(SUFFIXES).sort((a, b) => b.length - a.length);
  for (const s of suffixKeys) {
    if (rest.endsWith(s) && rest.length > s.length + 1) {
      suffixPart = { part: "-" + s, meaning: SUFFIXES[s] };
      rest = rest.slice(0, -s.length);
      break;
    }
  }

  const roots = findRootSegment(rest);
  if (roots && roots.length > 0) {
    parts.push(...roots);
  } else if (rest.length > 0) {
    parts.push({
      part: rest,
      meaning: hint ? `词干（联想：${hint}）` : "核心词干",
    });
  }

  if (suffixPart) parts.push(suffixPart);
  return parts.length > 0 ? parts : [{ part: token, meaning: hint ?? "—" }];
}

/** 生成词汇拆分讲解（词根词缀 + 词组拆分） */
export function buildWordBreakdown(
  word: string,
  meaningZh: string
): WordBreakdown {
  const trimmed = word.trim();
  const tokens = trimmed.split(/\s+/);

  if (tokens.length > 1) {
    const parts: BreakdownPart[] = tokens.map((t, i) => ({
      part: t,
      meaning:
        analyzeToken(t)[0]?.meaning === "核心词干"
          ? `词组第 ${i + 1} 部分`
          : analyzeToken(t).map((p) => `${p.part}(${p.meaning})`).join("+"),
    }));

    const detailed = tokens.flatMap((t) => {
      const segs = analyzeToken(t);
      if (segs.length <= 1) return [{ part: t, meaning: segs[0]?.meaning ?? "—" }];
      return segs.map((s) => ({
        part: `${t} → ${s.part}`,
        meaning: s.meaning,
      }));
    });

    return {
      parts: detailed.length > tokens.length ? detailed : parts,
      summary: `${tokens.join(" + ")} → ${meaningZh}（固定搭配/短语）`,
    };
  }

  const parts = analyzeToken(trimmed, meaningZh);
  const summary =
    parts.length > 1
      ? `${parts.map((p) => `${p.part}(${p.meaning})`).join(" + ")} → ${meaningZh}`
      : `${trimmed} → ${meaningZh}`;

  return { parts, summary };
}

export function breakdownToJson(b: WordBreakdown): string {
  return JSON.stringify(b);
}

export function parseBreakdown(json: string | null | undefined): WordBreakdown | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as WordBreakdown;
  } catch {
    return null;
  }
}
