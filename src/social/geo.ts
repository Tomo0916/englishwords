/**
 * 社会：日本地理（日本の諸地域）。中国・四国／近畿／中部／関東
 * 問題の種類：県名あて（地図）・県庁所在地・地域の特色（一問一答）
 */
import { shuffle } from '../quiz'

export type RegionKey = 'hokkaido' | 'tohoku' | 'kanto' | 'chubu' | 'kinki' | 'chushikoku' | 'kyushu'
export interface Region {
  key: RegionKey
  label: string
  /** 地図で見せる範囲（viewBox） */
  view: string
}
// 並びは、すでに保存されたバトル（地方の番号）と合わせるため、前の4つを先にする
export const REGIONS: Region[] = [
  { key: 'chushikoku', label: '中国・四国地方', view: '136 204 88 126' },
  { key: 'kinki', label: '近畿地方', view: '204 248 62 66' },
  { key: 'chubu', label: '中部地方', view: '227 180 98 108' },
  { key: 'kanto', label: '関東地方', view: '286 214 58 66' },
  { key: 'kyushu', label: '九州地方', view: '92 274 80 114' },
  { key: 'tohoku', label: '東北地方', view: '300 104 70 128' },
  { key: 'hokkaido', label: '北海道地方', view: '306 -4 136 120' },
]
/** 地図で見せる順（北から） */
export const REGION_ORDER: RegionKey[] = ['hokkaido', 'tohoku', 'kanto', 'chubu', 'kinki', 'chushikoku', 'kyushu']
/** 沖縄は地図の左下に別に描かれているので、その範囲 */
export const OKINAWA_VIEW = '-2 418 130 100'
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
  { id: 'fukuoka', name: '福岡県', capital: '福岡市', region: 'kyushu' },
  { id: 'saga', name: '佐賀県', capital: '佐賀市', region: 'kyushu' },
  { id: 'nagasaki', name: '長崎県', capital: '長崎市', region: 'kyushu' },
  { id: 'kumamoto', name: '熊本県', capital: '熊本市', region: 'kyushu' },
  { id: 'oita', name: '大分県', capital: '大分市', region: 'kyushu' },
  { id: 'miyazaki', name: '宮崎県', capital: '宮崎市', region: 'kyushu' },
  { id: 'kagoshima', name: '鹿児島県', capital: '鹿児島市', region: 'kyushu' },
  { id: 'okinawa', name: '沖縄県', capital: '那覇市', region: 'kyushu' },
  { id: 'aomori', name: '青森県', capital: '青森市', region: 'tohoku' },
  { id: 'iwate', name: '岩手県', capital: '盛岡市', region: 'tohoku' },
  { id: 'miyagi', name: '宮城県', capital: '仙台市', region: 'tohoku' },
  { id: 'akita', name: '秋田県', capital: '秋田市', region: 'tohoku' },
  { id: 'yamagata', name: '山形県', capital: '山形市', region: 'tohoku' },
  { id: 'fukushima', name: '福島県', capital: '福島市', region: 'tohoku' },
  { id: 'hokkaido', name: '北海道', capital: '札幌市', region: 'hokkaido' },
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
  // ---------- 九州 ----------
  { region: 'kyushu', q: '熊本県にある、世界最大級のカルデラをもつ火山は？', a: '阿蘇山', wrong: ['桜島', '雲仙岳', '富士山'] },
  { region: 'kyushu', q: '鹿児島湾にある、今も噴火をくり返す活火山は？', a: '桜島', wrong: ['阿蘇山', '浅間山', '有珠山'] },
  { region: 'kyushu', q: '鹿児島県や宮崎県南部に広がる、火山の噴出物が積もってできた台地は？', a: 'シラス台地', wrong: ['関東ローム', '根釧台地', '牧ノ原'] },
  { region: 'kyushu', q: 'シラス台地でさかんな農業は？', a: '畜産（ぶた・肉用牛・にわとり）や、さつまいも・茶の栽培', wrong: ['稲作の二期作', 'みかんの栽培だけ', '酪農と小麦の輪作'] },
  { region: 'kyushu', q: '宮崎平野でさかんな、ビニールハウスでピーマンやきゅうりの出荷を早める栽培は？', a: '促成栽培', wrong: ['抑制栽培', '近郊農業', '輪作'] },
  { region: 'kyushu', q: '筑紫平野で行われている、同じ耕地で米のあとに麦などをつくる農業は？', a: '二毛作', wrong: ['二期作', '輪作', '焼畑農業'] },
  { region: 'kyushu', q: '有明海でさかんな養殖は？', a: 'のり', wrong: ['真珠', 'かき', 'ほたて'] },
  { region: 'kyushu', q: '1901年に北九州で操業を始め、北九州工業地域が発展するもとになった工場は？', a: '八幡製鉄所', wrong: ['富岡製糸場', '水島コンビナート', '鹿島製鉄所'] },
  { region: 'kyushu', q: '九州に集積回路（IC）の工場が多いことから付いた呼び名は？', a: 'シリコンアイランド', wrong: ['シリコンバレー', 'シリコンロード', 'テクノポリス'] },
  { region: 'kyushu', q: '熊本県で工場の排水が原因で起こった、四大公害病の1つは？', a: '水俣病', wrong: ['イタイイタイ病', '四日市ぜんそく', '新潟水俣病'] },
  { region: 'kyushu', q: '大分県の八丁原などで行われている、火山の熱を利用した発電は？', a: '地熱発電', wrong: ['風力発電', '潮力発電', '火力発電'] },
  { region: 'kyushu', q: '鹿児島県にあり、樹齢数千年の縄文杉で知られる世界自然遺産の島は？', a: '屋久島', wrong: ['種子島', '奄美大島', '佐渡島'] },
  { region: 'kyushu', q: '沖縄県に広い面積を占め、生活への影響が課題になっている施設は？', a: 'アメリカ軍の基地', wrong: ['原子力発電所', '国際空港', '石油化学コンビナート'] },
  { region: 'kyushu', q: '沖縄県で栽培がさかんな作物は？', a: 'さとうきび・パイナップル', wrong: ['りんご・さくらんぼ', 'てんさい・じゃがいも', 'ぶどう・もも'] },
  { region: 'kyushu', q: '九州地方の地方中枢都市は？', a: '福岡市', wrong: ['熊本市', '鹿児島市', '北九州市'] },
  // ---------- 東北 ----------
  { region: 'tohoku', q: '東北地方の中央を南北に走る山脈は？', a: '奥羽山脈', wrong: ['日高山脈', '飛騨山脈', '越後山脈'] },
  { region: 'tohoku', q: '夏に東北地方の太平洋側に吹き、冷害の原因となる冷たく湿った北東の風は？', a: 'やませ', wrong: ['からっ風', '偏西風', 'フェーン'] },
  { region: 'tohoku', q: '三陸海岸の南部に見られる、山地が海に沈んでできた入り組んだ海岸は？', a: 'リアス海岸', wrong: ['砂浜海岸', 'フィヨルド', 'さんご礁'] },
  { region: 'tohoku', q: '三陸海岸の沖が好漁場になっている理由となる、寒流と暖流がぶつかる所は？', a: '潮目（潮境）', wrong: ['大陸棚', '海溝', '扇状地'] },
  { region: 'tohoku', q: '青森県の津軽平野で栽培がさかんな果物は？', a: 'りんご', wrong: ['みかん', 'もも', 'ぶどう'] },
  { region: 'tohoku', q: '山形県が生産量日本一の果物は？', a: 'さくらんぼ（おうとう）', wrong: ['りんご', 'みかん', 'かき'] },
  { region: 'tohoku', q: '岩手県の伝統的工芸品は？', a: '南部鉄器', wrong: ['天童将棋駒', '会津塗', '輪島塗'] },
  { region: 'tohoku', q: '東北三大祭りに入らないものは？', a: '祇園祭', wrong: ['青森ねぶた祭', '秋田竿燈まつり', '仙台七夕まつり'] },
  { region: 'tohoku', q: '青森県と秋田県にまたがる、ぶなの原生林で知られる世界自然遺産は？', a: '白神山地', wrong: ['知床', '屋久島', '小笠原諸島'] },
  { region: 'tohoku', q: '岩手県にある、中尊寺金色堂などで知られる世界遺産は？', a: '平泉', wrong: ['日光', '白川郷', '石見銀山'] },
  { region: 'tohoku', q: '2011年3月に東北地方の太平洋側を中心に大きな被害をもたらした災害は？', a: '東日本大震災', wrong: ['阪神・淡路大震災', '関東大震災', '伊勢湾台風'] },
  { region: 'tohoku', q: '東北地方の地方中枢都市は？', a: '仙台市', wrong: ['盛岡市', '青森市', '郡山市'] },
  { region: 'tohoku', q: '庄内平野や秋田平野など、東北地方の日本海側でさかんな農業は？', a: '稲作', wrong: ['酪農', '茶の栽培', 'さとうきびの栽培'] },
  { region: 'tohoku', q: '東北地方で高速道路沿いにIC（集積回路）などの工場が進出したことから付いた呼び名は？', a: 'シリコンロード', wrong: ['シリコンアイランド', 'シリコンバレー', 'ベルト地帯'] },
  // ---------- 北海道 ----------
  { region: 'hokkaido', q: '北海道に古くから住んでいる先住民族は？', a: 'アイヌの人々', wrong: ['琉球の人々', 'マオリ', 'イヌイット'] },
  { region: 'hokkaido', q: '明治時代に、北海道の開拓と防備のために送られた人々は？', a: '屯田兵', wrong: ['防人', '御家人', '足軽'] },
  { region: 'hokkaido', q: '北海道の気候は？', a: '冷帯（亜寒帯）で、冬の寒さがきびしい', wrong: ['温帯で、1年中温暖', '乾燥帯で、雨がほとんど降らない', '熱帯で、1年中暑い'] },
  { region: 'hokkaido', q: '泥炭地に他の土地から土を運び入れる「客土」で、稲作ができるようになった平野は？', a: '石狩平野', wrong: ['十勝平野', '越後平野', '筑紫平野'] },
  { region: 'hokkaido', q: '十勝平野で、てんさい・じゃがいも・小麦などを順番に作って土地のやせるのを防ぐ方法は？', a: '輪作', wrong: ['二毛作', '促成栽培', '客土'] },
  { region: 'hokkaido', q: '夏も冷涼で濃霧が発生しやすく、酪農がさかんな北海道東部の台地は？', a: '根釧台地', wrong: ['シラス台地', '牧ノ原', '下総台地'] },
  { region: 'hokkaido', q: '冬にオホーツク海の沿岸に流れてくる氷は？', a: '流氷', wrong: ['氷河', '樹氷', '霜柱'] },
  { region: 'hokkaido', q: '北海道の東部にある、世界自然遺産の半島は？', a: '知床', wrong: ['白神山地', '積丹半島', '渡島半島'] },
  { region: 'hokkaido', q: '各国が200海里の水域を設けたことで北洋漁業が衰え、北海道で力を入れるようになった漁業は？', a: '栽培漁業や養殖業（ほたてなど）', wrong: ['遠洋漁業', '捕鯨', '沖合漁業だけ'] },
  { region: 'hokkaido', q: '北海道の地方中枢都市で、雪まつりで知られるのは？', a: '札幌市', wrong: ['旭川市', '函館市', '釧路市'] },
  { region: 'hokkaido', q: '北海道で原料をいかしてさかんな工業は？', a: '食料品工業（乳製品など）', wrong: ['自動車工業', '石油化学工業', 'せんい工業'] },
  { region: 'hokkaido', q: '日本の北のはしにある島で、北方領土の1つは？', a: '択捉島', wrong: ['沖ノ鳥島', '与那国島', '南鳥島'] },
]

// ---------- 追加（帝国書院『中学生の地理』日本の諸地域） ----------
const MORE = `
kyushu|九州地方の南にある、宮古島や石垣島などをふくむ諸島は？|南西諸島|小笠原諸島|伊豆諸島|五島列島
kyushu|沖縄の伝統的な住居で、台風に備えた工夫は？|屋根がわらをしっくいで固め、家を石垣で囲む|高床にする|屋根を急にする|雪囲いをする
kyushu|沖縄県の産業で、収入の大きな割合をしめるのは？|観光業|鉄鋼業|自動車工業|漁業だけ
kyushu|北九州市で、公害を克服したあとに進められている取り組みは？|エコタウン（リサイクル産業）|石炭の採掘|製鉄所の新設|ダム建設
kyushu|九州で多く飼育されている家畜（鹿児島・宮崎）は？|豚・肉用若鶏・肉牛|乳牛だけ|羊|馬
kyushu|九州と朝鮮半島や中国が近いことから、福岡市などで多い交流は？|アジアからの観光客や貿易|ヨーロッパからの移民|アメリカとの漁業|ロシアとの鉄道
chushikoku|鳥取県の砂丘で、スプリンクラーなどを使って栽培されている作物は？|らっきょう・ながいも|米|みかん|茶
chushikoku|瀬戸内海の島々を結び、広島県と愛媛県をつなぐルートは？|尾道—今治ルート（しまなみ海道）|児島—坂出ルート|神戸—鳴門ルート|関門トンネル
chushikoku|本州四国連絡橋ができて、四国の人が大阪などの大都市に買い物に出かけ、地元の商店が衰えることは？|ストロー現象|ドーナツ化現象|ヒートアイランド現象|過密
chushikoku|徳島県の上勝町で、高齢者が料理のつまものとして出荷している商品は？|葉っぱ（つまもの）|みかん|真珠|かき
chushikoku|過疎の地域で、地域の特色をいかして活性化をめざす取り組みは？|町おこし・村おこし|ニュータウン建設|工場の海外移転|人口の都市集中
kinki|京阪神大都市圏の中心で、多くの私鉄の起点となっている都市は？|大阪|奈良|和歌山|津
kinki|大阪府の東大阪市などに多い、高い技術をもつ工場は？|中小工場|大工場だけ|製鉄所|石油化学コンビナート
kinki|1970年代に大阪で開かれ、千里ニュータウンの近くが会場になった国際的な催しは？|日本万国博覧会|オリンピック|サミット|ワールドカップ
kinki|兵庫県の神戸港沖につくられた人工島は？|ポートアイランド|夢洲|出島|中部国際空港
kinki|京都や奈良で多くの文化財が守られている理由の1つは？|古くから都が置かれていたから|戦争で焼けなかったから|新しい町だから|雨が少ないから
chubu|日本で最も長い川は？|信濃川|利根川|木曽川|石狩川
chubu|愛知県の豊川用水や愛知用水が引かれた理由は？|半島で水が不足していたから|洪水を防ぐため|発電のため|雪をとかすため
chubu|新潟県などで、雪どけ水を利用してさかんな作物は？|米（水田単作）|みかん|茶|さとうきび
chubu|石川県の伝統的工芸品は？|輪島塗|南部鉄器|西陣織|有田焼
chubu|福井県鯖江市で、地場産業としてさかんな製品は？|眼鏡のフレーム|洋食器|ピアノ|オートバイ
chubu|新潟県燕市でさかんな地場産業は？|金属洋食器|眼鏡のフレーム|漆器|せんい
kanto|日本の首都・東京に、政治・経済・情報などの機能が集中していることは？|一極集中|過疎|空洞化|ドーナツ化
kanto|東京の都心部の昼間人口と夜間人口の関係は？|昼間人口が夜間人口より多い|夜間人口の方が多い|同じ|どちらも0
kanto|東京などに見られる、都心から郊外に人口が移る現象は？|ドーナツ化現象|ストロー現象|ヒートアイランド現象|一極集中
kanto|横浜の「みなとみらい21」のように、古い港湾施設を再開発した地域は？|臨海副都心|ニュータウン|工業団地|ベッドタウン
kanto|東京23区で、出版業や印刷業が多い理由は？|情報が集まり、多くの人に届けやすいから|原料がとれるから|水が豊富だから|土地が安いから
tohoku|宮城県仙台平野などで、冷害に強い品種として開発された米は？|ひとめぼれ|コシヒカリ|ヒノヒカリ|ゆめぴりか
tohoku|東北地方で、伝統行事や祭りが今も受けつがれている例は？|竿燈まつり（秋田）|祇園祭|天神祭|博多どんたく
tohoku|山形県の伝統的工芸品は？|天童将棋駒|南部鉄器|会津塗|輪島塗
tohoku|福島県の伝統的工芸品は？|会津塗|南部鉄器|天童将棋駒|津軽塗
tohoku|宮城県の気仙沼港などで、三陸沖でとれる魚の水揚げが多い理由は？|潮目（潮境）がある好漁場だから|流氷があるから|サンゴ礁があるから|大陸棚がないから
tohoku|岩手県の三陸海岸でさかんな養殖は？|わかめ・かき|真珠|のり|うなぎ
hokkaido|北海道の稲作の中心地で、客土で土地を改良した平野は？|石狩平野|十勝平野|根釧台地|上川盆地だけ
hokkaido|北海道で、ほたてやこんぶの養殖がさかんな湾は？|サロマ湖や内浦湾|有明海|英虞湾|広島湾
hokkaido|アイヌ語に由来するといわれる地名は？|札幌|鎌倉|奈良|博多
hokkaido|自然環境を守りながら、自然を体験して楽しむ観光は？|エコツーリズム|マスツーリズム|グリーンベルト|リゾート開発
hokkaido|北海道で、冬の雪や寒さをいかした観光の例は？|さっぽろ雪まつり・流氷観光|海水浴|稲刈り体験だけ|桜まつり
hokkaido|根釧台地で、大規模に行われてきた農業は？|酪農|稲作|畑作|果樹栽培
`
for (const l of MORE.trim().split('\n')) {
  const [region, q, a, w1, w2, w3, note] = l.split('|')
  FACTS.push({ region: region as RegionKey, q, a, wrong: [w1, w2, w3], note })
}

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
    return { kind, key: p.id, region, mapPref: p.id, prompt: `地図で赤くぬった都道府県は？`, choices: shuffle([p.name, ...others.slice(0, 3).map((x) => x.name)]), answer: p.name, note: `県庁所在地は${p.capital}。` }
  }
  return {
    kind,
    key: `cap:${p.id}`,
    region,
    mapPref: p.id,
    prompt: `${p.name}の県庁所在地は？`.replace('東京都の県庁所在地', '東京都の都庁所在地').replace('北海道の県庁所在地', '北海道の道庁所在地').replace(/(府)の県庁/, '$1の府庁'),
    choices: shuffle([p.capital, ...others.slice(0, 3).map((x) => x.capital)]),
    answer: p.capital,
  }
}

export const GEO_INFO: Record<GeoKind, { label: string; detail: string }> = {
  gpref: { label: '県名あて', detail: '地図の赤い県の名前' },
  gcap: { label: '県庁所在地', detail: '県名から県庁所在地' },
  gfact: { label: '地域の特色', detail: '自然・産業・文化の一問一答' },
}
