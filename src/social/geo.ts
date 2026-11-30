/**
 * 社会：日本地理（日本の諸地域）。中国・四国／近畿／中部／関東
 * 問題の種類：県名あて（地図）・県庁所在地・地域の特色（一問一答）
 */
import { shuffle } from '../quiz'

export type RegionKey = 'chushikoku' | 'kinki' | 'chubu' | 'kanto'
export interface Region {
  key: RegionKey
  label: string
  /** 地図で見せる範囲（viewBox） */
  view: string
}
export const REGIONS: Region[] = [
  { key: 'chushikoku', label: '中国・四国地方', view: '136 204 88 126' },
  { key: 'kinki', label: '近畿地方', view: '204 248 62 66' },
  { key: 'chubu', label: '中部地方', view: '227 180 98 108' },
  { key: 'kanto', label: '関東地方', view: '286 214 58 66' },
]
export const regionLabel = (k: RegionKey) => REGIONS.find((r) => r.key === k)!.label

export interface Pref {
  id: string // 地図の id
  name: string
  capital: string
  region: RegionKey
}
export const PREFS: Pref[] = [
  { id: 'tottori', name: '鳥取県', capital: '鳥取市', region: 'chushikoku' },
  { id: 'shimane', name: '島根県', capital: '松江市', region: 'chushikoku' },
  { id: 'okayama', name: '岡山県', capital: '岡山市', region: 'chushikoku' },
  { id: 'hiroshima', name: '広島県', capital: '広島市', region: 'chushikoku' },
  { id: 'yamaguchi', name: '山口県', capital: '山口市', region: 'chushikoku' },
  { id: 'tokushima', name: '徳島県', capital: '徳島市', region: 'chushikoku' },
  { id: 'kagawa', name: '香川県', capital: '高松市', region: 'chushikoku' },
  { id: 'ehime', name: '愛媛県', capital: '松山市', region: 'chushikoku' },
  { id: 'kochi', name: '高知県', capital: '高知市', region: 'chushikoku' },
  { id: 'mie', name: '三重県', capital: '津市', region: 'kinki' },
  { id: 'shiga', name: '滋賀県', capital: '大津市', region: 'kinki' },
  { id: 'kyoto', name: '京都府', capital: '京都市', region: 'kinki' },
  { id: 'osaka', name: '大阪府', capital: '大阪市', region: 'kinki' },
  { id: 'hyogo', name: '兵庫県', capital: '神戸市', region: 'kinki' },
  { id: 'nara', name: '奈良県', capital: '奈良市', region: 'kinki' },
  { id: 'wakayama', name: '和歌山県', capital: '和歌山市', region: 'kinki' },
  { id: 'niigata', name: '新潟県', capital: '新潟市', region: 'chubu' },
  { id: 'toyama', name: '富山県', capital: '富山市', region: 'chubu' },
  { id: 'ishikawa', name: '石川県', capital: '金沢市', region: 'chubu' },
  { id: 'fukui', name: '福井県', capital: '福井市', region: 'chubu' },
  { id: 'yamanashi', name: '山梨県', capital: '甲府市', region: 'chubu' },
  { id: 'nagano', name: '長野県', capital: '長野市', region: 'chubu' },
  { id: 'gifu', name: '岐阜県', capital: '岐阜市', region: 'chubu' },
  { id: 'shizuoka', name: '静岡県', capital: '静岡市', region: 'chubu' },
  { id: 'aichi', name: '愛知県', capital: '名古屋市', region: 'chubu' },
  { id: 'ibaraki', name: '茨城県', capital: '水戸市', region: 'kanto' },
  { id: 'tochigi', name: '栃木県', capital: '宇都宮市', region: 'kanto' },
  { id: 'gunma', name: '群馬県', capital: '前橋市', region: 'kanto' },
  { id: 'saitama', name: '埼玉県', capital: 'さいたま市', region: 'kanto' },
  { id: 'chiba', name: '千葉県', capital: '千葉市', region: 'kanto' },
  { id: 'tokyo', name: '東京都', capital: '東京（新宿区）', region: 'kanto' },
  { id: 'kanagawa', name: '神奈川県', capital: '横浜市', region: 'kanto' },
]

/** 地域の特色（一問一答）。wrong はまちがいの選択肢 */
export interface Fact {
  region: RegionKey
  q: string
  a: string
  wrong: string[]
  note?: string
}
export const FACTS: Fact[] = [
  // ---------- 中国・四国 ----------
  { region: 'chushikoku', q: '中国地方を、日本海側の「山陰」と瀬戸内海側の「山陽」に分けている山地は？', a: '中国山地', wrong: ['四国山地', '紀伊山地', '飛騨山脈'] },
  { region: 'chushikoku', q: '瀬戸内の気候の特色は？', a: '1年を通して雨が少なく、温暖', wrong: ['冬に雪が多い', '夏に雨が多く、台風がよく来る', '1年中寒く、雨が多い'], note: '夏も冬も季節風が山地にさえぎられるため、雨が少ない。' },
  { region: 'chushikoku', q: '山陰の気候の特色は？', a: '冬に、北西の季節風の影響で雪や雨が多い', wrong: ['1年を通して雨が少ない', '夏に南東の季節風で雨が多い', '冬も温暖で雪が降らない'] },
  { region: 'chushikoku', q: '雨が少ない讃岐平野（香川県）で、水不足に備えて多くつくられてきたものは？', a: 'ため池', wrong: ['輪中', '棚田', '防風林'] },
  { region: 'chushikoku', q: '高知平野で行われている、ビニールハウスなどで野菜の出荷時期を早める栽培は？', a: '促成栽培', wrong: ['抑制栽培', '近郊農業', '二期作'], note: 'なす・ピーマンなどを、ほかの産地が少ない冬から春に出荷する。' },
  { region: 'chushikoku', q: '岡山県倉敷市の水島地区などに広がる、石油化学コンビナートのある工業地域は？', a: '瀬戸内工業地域', wrong: ['阪神工業地帯', '北陸工業地域', '京葉工業地域'] },
  { region: 'chushikoku', q: '本州と四国を結ぶ3つのルートのうち、瀬戸大橋があるのは？', a: '児島－坂出ルート', wrong: ['神戸－鳴門ルート', '尾道－今治ルート', '関門ルート'], note: '神戸－鳴門ルートには明石海峡大橋、尾道－今治ルートには「しまなみ海道」がある。' },
  { region: 'chushikoku', q: '広島湾でさかんな養殖は？', a: 'かき', wrong: ['真珠', 'のり', 'ほたて'] },
  { region: 'chushikoku', q: '広島市にある、核兵器の悲惨さを伝える世界遺産は？', a: '原爆ドーム', wrong: ['厳島神社', '石見銀山', '姫路城'] },
  { region: 'chushikoku', q: '島根県にある、かつて世界有数の銀を産出した世界遺産は？', a: '石見銀山', wrong: ['佐渡金山', '生野銀山', '別子銅山'] },
  { region: 'chushikoku', q: '鳥取県の海岸に広がる、日本有数の砂丘は？', a: '鳥取砂丘', wrong: ['九十九里浜', '天橋立', '秋吉台'] },
  { region: 'chushikoku', q: '愛媛県でさかんに栽培されている果物は？', a: 'みかん', wrong: ['りんご', 'さくらんぼ', 'もも'] },
  { region: 'chushikoku', q: '中国・四国地方の山間部や離島で問題になっている、人口が大きく減って地域の生活が成り立ちにくくなることは？', a: '過疎', wrong: ['過密', 'ドーナツ化', 'ヒートアイランド'] },
  { region: 'chushikoku', q: '中国・四国地方の地方中枢都市は？', a: '広島市', wrong: ['岡山市', '松山市', '高松市'] },
  // ---------- 近畿 ----------
  { region: 'kinki', q: '滋賀県にある、日本最大の湖は？', a: '琵琶湖', wrong: ['霞ヶ浦', '浜名湖', '宍道湖'] },
  { region: 'kinki', q: '琵琶湖から流れ出て大阪湾に注ぎ、京阪神の人々の水源となっている川は？', a: '淀川', wrong: ['紀ノ川', '木曽川', '信濃川'] },
  { region: 'kinki', q: '琵琶湖で赤潮が発生したことから、住民が進めた運動は？', a: 'りんを含む合成洗剤を使わない（石けんを使う）運動', wrong: ['ため池をつくる運動', '植林をする運動', '輪中をつくる運動'] },
  { region: 'kinki', q: '大阪府と兵庫県を中心に広がる工業地帯は？', a: '阪神工業地帯', wrong: ['中京工業地帯', '京浜工業地帯', '瀬戸内工業地域'], note: '東大阪市などに、高い技術をもつ中小企業の工場が多い。' },
  { region: 'kinki', q: '江戸時代、全国の物資が集まり「天下の台所」とよばれた都市は？', a: '大阪', wrong: ['京都', '江戸', '長崎'] },
  { region: 'kinki', q: '794年に都（平安京）が置かれ、西陣織や清水焼などの伝統的工芸品で知られる都市は？', a: '京都市', wrong: ['奈良市', '大阪市', '神戸市'] },
  { region: 'kinki', q: '京都市が、歴史的な町並みを守るために定めている、建物の高さやデザインなどのきまりは？', a: '景観条例', wrong: ['公害対策基本法', '環境アセスメント', '減反政策'] },
  { region: 'kinki', q: '奈良県にある、現存する世界最古の木造建築とされる寺は？', a: '法隆寺', wrong: ['東大寺', '金閣（鹿苑寺）', '延暦寺'] },
  { region: 'kinki', q: '紀伊半島に広がり、吉野すぎや尾鷲ひのきなどの林業がさかんな山地は？', a: '紀伊山地', wrong: ['中国山地', '四国山地', '木曽山脈'] },
  { region: 'kinki', q: '和歌山県で生産量が多い果物は？', a: 'みかん・うめ・かき', wrong: ['りんご・ぶどう', 'さくらんぼ・西洋なし', 'もも・なし'] },
  { region: 'kinki', q: '三重県の志摩半島（英虞湾）でさかんな養殖は？', a: '真珠', wrong: ['かき', 'わかめ', 'うなぎ'] },
  { region: 'kinki', q: '1995年に兵庫県南部などで大きな被害が出た地震は？', a: '阪神・淡路大震災', wrong: ['東日本大震災', '関東大震災', '新潟県中越地震'] },
  { region: 'kinki', q: '大阪湾の人工島につくられた、24時間使える空港は？', a: '関西国際空港', wrong: ['中部国際空港', '成田国際空港', '神戸空港'] },
  { region: 'kinki', q: '大阪の過密を解消するため、郊外の丘陵地につくられた千里や泉北は？', a: 'ニュータウン', wrong: ['ポートアイランド', '工業団地', '城下町'] },
  { region: 'kinki', q: '兵庫県にある、白い外観から「白鷺城」ともよばれる世界遺産は？', a: '姫路城', wrong: ['大阪城', '彦根城', '松江城'] },
  // ---------- 中部 ----------
  { region: 'chubu', q: '中部地方の3つの地域区分は？', a: '東海・中央高地・北陸', wrong: ['山陰・山陽・南四国', '北関東・南関東・島しょ', '北海道・東北・関東'] },
  { region: 'chubu', q: '飛騨山脈・木曽山脈・赤石山脈をまとめた呼び名は？', a: '日本アルプス', wrong: ['奥羽山脈', '中国山地', '紀伊山地'] },
  { region: 'chubu', q: '長野県では千曲川とよばれ、新潟県で日本海に注ぐ、日本最長の川は？', a: '信濃川', wrong: ['利根川', '木曽川', '天竜川'] },
  { region: 'chubu', q: '越後平野など北陸で、冬は雪のため米だけをつくる水田のことを何という？', a: '水田単作地帯', wrong: ['二毛作地帯', '輪中', '扇状地'] },
  { region: 'chubu', q: '愛知県を中心に広がり、製造品出荷額が日本一の工業地帯は？', a: '中京工業地帯', wrong: ['阪神工業地帯', '京浜工業地帯', '東海工業地域'], note: '豊田市を中心とした自動車工業がさかん。' },
  { region: 'chubu', q: '愛知県豊田市でとくにさかんな工業は？', a: '自動車', wrong: ['製紙', '楽器', '眼鏡フレーム'] },
  { region: 'chubu', q: '静岡県の浜松市でさかんな工業は？', a: 'オートバイや楽器', wrong: ['製紙・パルプ', '石油化学', '鉄鋼'] },
  { region: 'chubu', q: '静岡県の牧ノ原などの台地で栽培がさかんな作物は？', a: '茶', wrong: ['りんご', 'レタス', 'チューリップ'] },
  { region: 'chubu', q: '遠洋漁業の基地で、まぐろやかつおの水あげが多い静岡県の港は？', a: '焼津港', wrong: ['銚子港', '境港', '八戸港'] },
  { region: 'chubu', q: '渥美半島（愛知県）で、夜に照明をあてて開花を遅らせて栽培する花は？', a: '電照菊', wrong: ['チューリップ', 'カーネーション', 'バラ'] },
  { region: 'chubu', q: '濃尾平野の木曽川などの下流で、水害から集落を守るために堤防で囲んだ地域は？', a: '輪中', wrong: ['ため池', '扇状地', '干拓地'] },
  { region: 'chubu', q: '甲府盆地の扇状地で栽培がさかんな果物は？', a: 'ぶどう・もも', wrong: ['みかん・うめ', 'りんご・さくらんぼ', 'なし・かき'] },
  { region: 'chubu', q: '長野県の野辺山原などで、夏のすずしい気候を生かして高原野菜を出荷時期を遅らせて育てる栽培は？', a: '抑制栽培', wrong: ['促成栽培', '近郊農業', '二期作'], note: 'レタスなどを、ほかの産地が少ない夏に出荷する。' },
  { region: 'chubu', q: '長野県でとくに栽培がさかんな果物は？', a: 'りんご', wrong: ['みかん', 'うめ', 'パイナップル'] },
  { region: 'chubu', q: '冬に雪で農作業ができない北陸で、副業から発達した、輪島塗（石川県）や鯖江の眼鏡フレーム（福井県）などの産業は？', a: '地場産業', wrong: ['重化学工業', '先端技術産業', 'サービス業'] },
  { region: 'chubu', q: '富山県で球根の栽培がさかんな花は？', a: 'チューリップ', wrong: ['菊', 'バラ', 'ひまわり'] },
  { region: 'chubu', q: '岐阜県の白川郷にある、世界遺産の伝統的な住居は？', a: '合掌造り', wrong: ['書院造', '高床倉庫', '寝殿造'] },
  { region: 'chubu', q: '山梨県と静岡県の境にある、世界文化遺産にも登録された日本一高い山は？', a: '富士山', wrong: ['北岳', '御嶽山', '浅間山'] },
  // ---------- 関東 ----------
  { region: 'kanto', q: '関東地方に広がる、日本最大の平野は？', a: '関東平野', wrong: ['濃尾平野', '越後平野', '石狩平野'] },
  { region: 'kanto', q: '関東平野の台地をおおっている、火山灰が積もってできた赤土は？', a: '関東ローム', wrong: ['シラス', '扇状地', '三角州'] },
  { region: 'kanto', q: '関東地方を流れる、流域面積が日本最大の川は？', a: '利根川', wrong: ['信濃川', '荒川', '多摩川'] },
  { region: 'kanto', q: '冬に群馬県などに吹く、乾いた冷たい北西の季節風は？', a: 'からっ風', wrong: ['やませ', 'フェーン', '台風'] },
  { region: 'kanto', q: '東京や神奈川県の東京湾岸に広がる工業地帯は？', a: '京浜工業地帯', wrong: ['京葉工業地域', '北関東工業地域', '阪神工業地帯'], note: '情報が集まる東京では、印刷業もさかん。' },
  { region: 'kanto', q: '千葉県の東京湾岸に広がり、石油化学や鉄鋼がさかんな工業地域は？', a: '京葉工業地域', wrong: ['京浜工業地帯', '鹿島臨海工業地域', '瀬戸内工業地域'] },
  { region: 'kanto', q: '高速道路沿いに工業団地がつくられ、自動車や電気機械の工場が集まった工業地域は？', a: '北関東工業地域', wrong: ['京葉工業地域', '東海工業地域', '北陸工業地域'] },
  { region: 'kanto', q: '大都市の近くで、新鮮な野菜などを生産して出荷する農業は？', a: '近郊農業', wrong: ['促成栽培', '抑制栽培', '酪農'] },
  { region: 'kanto', q: '群馬県の嬬恋村で、夏のすずしい気候を生かして栽培されている野菜は？', a: 'キャベツ', wrong: ['なす', 'ピーマン', 'さつまいも'] },
  { region: 'kanto', q: '栃木県が生産量日本一の果物（野菜）は？', a: 'いちご', wrong: ['メロン', 'すいか', 'ぶどう'] },
  { region: 'kanto', q: '千葉県にあり、貿易額が日本で最も多い港（空港）は？', a: '成田国際空港', wrong: ['羽田空港（東京国際空港）', '横浜港', '関西国際空港'] },
  { region: 'kanto', q: '都市の中心部の気温が、周りより高くなる現象は？', a: 'ヒートアイランド現象', wrong: ['ドーナツ化現象', 'フェーン現象', 'エルニーニョ現象'] },
  { region: 'kanto', q: '東京の都心部で、通勤・通学で人が集まるため、夜間より多くなる人口は？', a: '昼間人口', wrong: ['夜間人口', '過疎人口', '老年人口'] },
  { region: 'kanto', q: '群馬県にある、明治時代に建てられた官営の製糸工場で世界遺産になっているのは？', a: '富岡製糸場', wrong: ['八幡製鉄所', '日光東照宮', '鹿島臨海工業地域'] },
  { region: 'kanto', q: '研究機関や大学が集められた、茨城県の研究学園都市は？', a: 'つくば市', wrong: ['水戸市', '鹿嶋市', 'さいたま市'] },
  { region: 'kanto', q: '東京都に属し、世界自然遺産に登録されている島々は？', a: '小笠原諸島', wrong: ['伊豆諸島', '屋久島', '知床'] },
]

// ---------- 問題 ----------

export type GeoKind = 'gpref' | 'gcap' | 'gfact'
export interface GeoQ {
  kind: GeoKind
  key: string
  region: RegionKey
  /** 地図で色をつける県（県名あて） */
  mapPref?: string
  prompt: string
  choices: string[]
  answer: string
  note?: string
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** regions の中から1問つくる */
export function makeGeo(kind: GeoKind, regions: RegionKey[]): GeoQ {
  const rs = regions.length ? regions : REGIONS.map((r) => r.key)
  if (kind === 'gfact') {
    const f = pick(FACTS.filter((x) => rs.includes(x.region)))
    return { kind, key: f.q, region: f.region, prompt: f.q, choices: shuffle([f.a, ...f.wrong.slice(0, 3)]), answer: f.a, note: f.note }
  }
  const region = pick(rs)
  const inR = PREFS.filter((p) => p.region === region)
  const p = pick(inR)
  // まちがいの選択肢は、同じ地方の県から（足りなければ他の地方から）
  const others = shuffle(inR.filter((x) => x !== p)).concat(shuffle(PREFS.filter((x) => x.region !== region)))
  if (kind === 'gpref') {
    return { kind, key: p.id, region, mapPref: p.id, prompt: `地図で赤くぬった県（都府）は？`, choices: shuffle([p.name, ...others.slice(0, 3).map((x) => x.name)]), answer: p.name, note: `県庁所在地は${p.capital}。` }
  }
  return {
    kind,
    key: `cap:${p.id}`,
    region,
    mapPref: p.id,
    prompt: `${p.name}の県庁所在地は？`.replace('東京都の県庁所在地', '東京都の都庁所在地').replace(/(府)の県庁/, '$1の府庁'),
    choices: shuffle([p.capital, ...others.slice(0, 3).map((x) => x.capital)]),
    answer: p.capital,
  }
}

export const GEO_INFO: Record<GeoKind, { label: string; detail: string }> = {
  gpref: { label: '県名あて', detail: '地図の赤い県の名前' },
  gcap: { label: '県庁所在地', detail: '県名から県庁所在地' },
  gfact: { label: '地域の特色', detail: '自然・産業・文化の一問一答' },
}
