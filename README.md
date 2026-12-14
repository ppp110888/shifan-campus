# 拾返 校园失物招领

Vue 3 校园失物公告墙。可以按关键词、类型、分类和状态筛选，发布寻物或招领公告，登记认领线索，并使用发布时取得的管理码核对线索和确认归还。采用 React 微组件展示认领阶段。

## 本地运行

使用 Node.js 24、npm 和 Edge（浏览器端到端测试）。

```sh
npm ci
npm run db:init
npm run build
npm run dev:api
```

打开 http://127.0.0.1:18787。D1 本地模拟数据库保存在 .wrangler/state，重启开发服务可继续使用已写入的公告。前端热更新可另开终端执行 npm run dev，由 Vite 代理 /api。

## 验证

```sh
npm run test:coverage
npm run test:e2e
```

组件测试以 src/components 下的八个 Vue 或 React 组件为分母。端到端测试会向本地数据库写入演示记录。测试使用独立的模拟浏览器访客，覆盖发布、搜索、认领、管理码和归还流程。API 用例覆盖并发认领和重新开放登记。

## 部署到 Cloudflare

1. 登录 Wrangler，并在自己的账户创建 D1 数据库 shifan-campus。
2. 用返回的数据库 UUID 替换 wrangler.jsonc 中的占位 UUID。
3. 运行 npm run build，再执行 npx wrangler d1 migrations apply DB --remote 和 npm run deploy。
4. 用部署生成的地址验证 /api/health、公告列表和完整业务流程。课程现场要求 2027 年 1 月 19 日至 21 日保持可访问。

## 提交材料

- docs/ 中为课程设计报告和演示视频。
- AI使用声明.md 记录生成范围、技术检查，以及作者现场复核和个人反思的入口。
- 公开演示采用虚构校园数据。公告说明面向访客，认领说明仅通过管理码读取。管理码丢失时暂无找回入口。项目以课堂演示为边界，真实校园使用需接入统一身份、限流和审核。
