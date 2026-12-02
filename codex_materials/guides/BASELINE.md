# SecondLife 实验起始基线（冻结）

状态：FROZEN。建立日期：2026-11-29（Asia/Kuala_Lumpur）。实验期间不得更新本文件；后续状态只写入 PROJECT_CONTEXT.md 和 DECISIONS.md。

## 经本次只读核实

- 实验目录：C:\Users\lcc0i\Downloads\AMCS2194_SecondLife_Refactor
- 当前分支：refactor-sandbox
- 起始 commit：2713822948179b8f0aa1ac6ded90dccd9fffc9dc
- Commit 时间：2026-11-28T20:48:19+08:00
- Commit 标题：Align SecondLife with 127-field schema and add password visibility toggle
- 建立记录前 git status --porcelain=v1 为空，已跟踪文件及非忽略的未跟踪文件无变更。
- 本地 main 引用在核实时同样指向上述 commit；未切换或修改 main。
- DBML 逐字段统计：19 表、127 字段、29 条 Ref 外键。不是 146 或 112 字段方案。
- 架构文件声明：Android WebView Container / Three-Tier Architecture；8 模块；9 个逻辑数据存储；4 个 assessed unique features，归属 M2、M4、M5、M8。
- 当前统一前端：frontend/web；src/store.tsx 导出 remoteStore。
- 当前配送规则：卖家 SHIPPED → 冷却后自动 IN_TRANSIT → 买家确认 DELIVERED → 买家确认收货，随后完成订单。不得用旧对话覆盖。

## 用户提供、未在本轮重跑的运行证据

- 独立 Supabase 测试数据库已经建立。
- 本地后端 http://127.0.0.1:8001；本地前端 http://127.0.0.1:5174。
- 本地启动、数据库就绪检查、登录已通过；稳定版本核心业务回归已通过。
- 本轮未连接数据库验证实例身份，未重跑登录或核心业务回归；未读取或输出密钥。
- 源码 vite.config.ts 默认端口为 5173；5174 是用户提供的实验运行端口，本轮未修改配置或核实启动参数。

## 权威文件及保护范围

- 模块名称：codex_materials/docs/references/Module_DFD_process_name.md。
- 架构：codex_materials/docs/latest_Project_Plan.md。
- 正式报告：codex_materials/docs/latest_report_mini_project.md。
- 物理结构：supabase/schema/latest_Database_Schema.dbml。
- 字段字典：supabase/schema/latest_Data_Dictionary.md；规范化：codex_materials/docs/latest_Normalization.md。
- ERD：codex_materials/docs/diagrams/mermaid/SecondLife_ERD.mmd。
- UML Class：codex_materials/docs/diagrams/drawio/UML Class.drawio 及 UML Class.drawio.xml。
- 原目录 C:\Users\lcc0i\Downloads\AMCS2194_SecondLife、main 分支、原云端环境及 Render 部署均保留。
- Git commit 固定的是版本控制中的源码，不包含忽略的环境文件、数据库内容或依赖目录，也不等同于数据库备份。
- 本轮为定向核对，不代表所有报告、DFD/UML 图片及业务约束已完成全面一致性审计。

## 起始设计文件 SHA-256

- codex_materials/docs/references/Module_DFD_process_name.md: 6812BCDF63D24B8CA604C3B17B471761857EB1D5962512D53A7C5554855EFC4E
- codex_materials/docs/latest_Project_Plan.md: 7BBC1A323DFF2E0F093229171B06EB54F6E0F2CC2CE0D652AD6D123691FB964F
- codex_materials/docs/latest_report_mini_project.md: 72678ED2041D65AF30310A6C645D6D3CBD6BBE472BBACACA24E37F400244C463
- supabase/schema/latest_Database_Schema.dbml: 942857AAF75EB74705D4A67EE40E155D78682AA7CE8423366BEDC2AF774AB21E
- supabase/schema/latest_Data_Dictionary.md: 2280CB0E3B397AD63AE396D880EAEEEFB858BE5D4B872C51CB60485C4B0B82C5
- codex_materials/docs/latest_Normalization.md: 67836AED4D8F4F5CEE3814F2B034F2EAACF16EFB848B4ABE63BED7DE8E65A194
- codex_materials/docs/diagrams/mermaid/SecondLife_ERD.mmd: A3EF42C51AB21DFC46714C6B929D5F500A6ACC6373A2C5F84E4E3C696E950C4F
- codex_materials/docs/diagrams/drawio/UML Class.drawio: D34AC6ABAEEF7C557637978639768C389B3C47F70AE7E023D2403F5993BA9AC3
- codex_materials/docs/diagrams/drawio/UML Class.drawio.xml: D34AC6ABAEEF7C557637978639768C389B3C47F70AE7E023D2403F5993BA9AC3
- frontend/web/src/App.tsx: 3D23A456954BC9207B2F0266B08B95E682BE4527EA28B48B115A453767D9C2AB
- frontend/web/src/BuyerScreen.tsx: F3902A5E9BC80B0992641AC6C0EED557790058B90E4608B92F7867233AEF7D0D
- frontend/web/src/Workspaces.tsx: 4E2C5BAC816C12492B8ADA8DCDDAA4D83A274B9AD52828E017819988AB4829CC
