CREATE TABLE notices (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('found','lost')),
  category TEXT NOT NULL CHECK(category IN ('数码设备','随身物品','证件卡类','书籍文具','其他')),
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  event_date TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','pending','returned')),
  created_at TEXT NOT NULL,
  owner_hash TEXT NOT NULL,
  photo TEXT
);
CREATE TABLE claims (
  id TEXT PRIMARY KEY,
  notice_id TEXT NOT NULL REFERENCES notices(id),
  note TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX notices_browse ON notices(status, kind, category, event_date DESC);
CREATE INDEX claims_notice ON claims(notice_id, created_at DESC);

INSERT INTO notices (id,kind,category,title,location,event_date,description,status,created_at,owner_hash,photo) VALUES
('demo-01','found','数码设备','白色无线耳机','图书馆 · 二楼自习区','2026-12-13','闭馆前在靠窗自习桌下捡到白色耳机盒。请在认领说明中写出外壳贴纸或耳机盒内的特征。','open','2026-12-13T08:21:00Z','','earbuds'),
('demo-02','lost','随身物品','深色折叠雨伞','第二教学楼 · 一楼大厅','2026-12-12','下晚课经过一楼大厅后发现雨伞遗失。伞套上有一段浅灰色的束绳。','open','2026-12-12T13:42:00Z','','umbrella'),
('demo-03','found','随身物品','一串黄铜钥匙','西门 · 快递驿站旁','2026-12-11','傍晚在自助取件柜附近拾到钥匙，已经交给驿站工作人员保管。','pending','2026-12-11T09:04:00Z','','keys'),
('demo-04','found','书籍文具','深绿封面笔记本','艺术楼 · 203 教室','2026-12-10','课后清理讲台时找到一本笔记本，封面没有姓名，夹着一张便签。','open','2026-12-10T09:30:00Z','','notebook'),
('demo-05','lost','随身物品','帆布手提袋','第三食堂 · 一楼','2026-12-09','午餐时挂在靠墙座位附近，袋里有文件夹和一把梳子。','returned','2026-12-09T04:30:00Z','','bag'),
('demo-06','found','证件卡类','蓝色卡套和校园卡','体育馆 · 服务台','2026-12-08','在体育馆入口附近捡到，信息已经遮挡。请在说明中提供自己的姓名缩写和卡套细节。','open','2026-12-08T04:30:00Z','','card');
