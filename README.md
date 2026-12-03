<div align="center">

<img src="public/logo.svg" width="96" alt="GHOST // DOONA">

# GHOST // DOONA

**面向 [honk](https://github.com/daeuniverse/honk) Linux eBPF 透明代理引擎的《银翼幽灵矩阵舱 · Ghost Matrix Neon-Synth HUD》全息控制面板**

[重构与修复亮点](#相较原版的核心重构与修复清单) · [全站实机预览](#全站实机界面预览) · [OpenWrt 部署指南](#openwrt-路由器快速部署) · [本地开发与门禁](#本地开发与质量门禁) · [许可证](#许可证)

</div>

---

本项目基于上游 `doona` 进行全量 UI 重构与底层稳定性/安全性加固，专为运行在 OpenWrt（25.12+）或 Linux 服务器上的 `honk` 原生 API（`/api/v1`）打造。

重构后彻底移除了原版冗余的 `apps/lite` 分叉版本、传统后台左侧导航栏以及 9 套旧主题/壁纸包袱，收敛为唯一一套高对比度 **《银翼幽灵矩阵舱 · Ghost Matrix Neon-Synth HUD》** 全息战术界面，在严守路由器闪存首屏 gzip 体积预算的前提下，完整覆盖流量光谱监控、分流星图、订阅与节点测速、策略选组、规则与 DNS 拨测、以及 `dae` 内核源码编辑校验。

![活动全息主舱](docs/screenshots/01-activity-cockpit.png)

---

## 相较原版的核心重构与修复清单

| 模块领域                     | 原版痛点 / 审查发现问题                                                                                                                                            | 本仓库重构与修复方案                                                                                                                                                                                                                                         |
| :--------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **全局视觉与交互壳层**       | 传统左侧菜单栏 + 平庸方框卡片，且同时维护 `Full / Lite` 双版本与 9 套主题/壁纸代码，包袱沉重                                                                       | 彻底删除 `apps/lite` 与全部旧主题/壁纸代码，重构为唯一 **Ghost Matrix Neon-Synth HUD**：深渊黑曜石 `44px` 全息微网格底盘 + `45°` 斜切全息舱 + **顶部极窄遥测飘带** + **底部居中悬浮斜切赛博船坞（Floating Cyber-Dock）**                                     |
| **路由器离线与 `/ui/` 隔离** | 外链字体或根路径绝对资源在未联网软路由或 `/ui/` 子路径挂载下易请求失败                                                                                             | 移除全部外链 CDN 字体请求与根路径绝对静态引用，静态资源 100% 相对自包含，局域网断网状态下打开 `/ui/` 秒级加载零报错                                                                                                                                          |
| **订阅凭据防泄密与诊断脱敏** | 1. 节点页订阅卡片悬停 Tooltip 直接明文弹出含私密 Token 的完整订阅链接；<br>2. 导出诊断文本对不含 `@` 的代理节点链接、URL `#fragment` 及路径型凭据脱敏不全          | 1. 订阅卡片与默认提示仅展示脱敏主机名（`hostname`），查看/复制完整链接须显式触发；<br>2. 重写 `src/api/diagnostics.ts`，支持 `vless / hy2 / tuic / vmess / ss / trojan` 全协议链接脱敏，并对单/双/反引号与尖括号包裹或裸 HTTP(S) URL 统一脱敏至 `url.origin` |
| **SSE 实时流断线自愈**       | 首次收到 `ready` 清掉初始计时器后，一旦 SSE 断流（或断流期间切换 `flow` 订阅需求）便不再恢复后备轮询，导致配置、规则、流向与修订等 `every: 0` 数据永久卡死在旧快照 | 将低频后备轮询绑定至 SSE 真实连接生命周期：断流自动拉起后备轮询，断流期切换需求不丢失全量恢复标记，重连收到 `ready` 后立即全量刷新并停轮询                                                                                                                   |
| **实时日志流游标连续性**     | 切离日志页停止订阅、切回重开流时丢失 `Last-Event-ID`（且忽略 `ready` 帧初始游标），静默漏掉切页期间日志且无缺口提示                                                | 在 `client.ts` 与 `logs.ts` 中同时记录 `ready` 初始游标与增量 `Last-Event-ID`，同筛选条件下切页重订阅无缝续传，游标过期自动触发缺口提示条                                                                                                                    |
| **配置工作台草稿防丢失**     | 在默认/隐式或显式源码页签编辑配置时，若后台配置更新导致原 `source` 移除或新 `main` 到达，组件 `key` 突变直接卸载编辑器冲掉未保存草稿                               | 只要存在未保存草稿（Dirty State）即强制锁定源码页签与原 `sourceId`，外部源消失时展示冲突提示并保留复制、导出或放弃草稿操作                                                                                                                                   |
| **跨平台与 OpenWrt 构建链**  | macOS APFS 大小写不敏感文件系统下同名模块导入冲突；未发版时 OpenWrt `Makefile` 硬编码拉取远端 Release 返回 `404`                                                   | 显式消歧大小写近似导入；`install/openwrt/doona/Makefile` 顶层自动定位本地 `dist/` 免发版构建，同时保留 `DL_DIR` 与 `FIXUP=1` 标准 SDK 打包兼容                                                                                                               |

---

## 全站实机界面预览

### 1. 全息分流星图与实时会话追踪

直观呈现 `规则 / 局域网设备 ➔ 出站策略组 ➔ 目标节点` 的实时流量路径拓扑，支持多维过滤排序、深层路由决策链查看与单条/批量断开连接。

![全息分流星图](docs/screenshots/02-flows-topology.png)

![实时会话列表](docs/screenshots/03-live-connections.png)

### 2. 订阅源脱敏卡片、节点武库与策略选组

支持批量粘贴多协议节点链接、并发延迟拨测（URLTest）、按协议/延迟筛选、二维码分享，以及策略组手动覆盖与自动选点切换。

![节点与订阅管理](docs/screenshots/04-nodes-subscriptions.png)

![出站策略选组](docs/screenshots/05-policy-groups.png)

### 3. 路由规则冰墙与 DNS 探针中心

支持路由规则与 DNS 请求/响应规则的可视化及高级文本编排、填写入站参数模拟追踪分流结果，并实时观测 DNS P50/P95 延迟、缓存命中率与手动拨测查询。

![分流规则编排](docs/screenshots/06-routing-rules.png)

![DNS 观测与缓存管理](docs/screenshots/07-dns-telemetry.png)

### 4. `dae` 内核配置工作台、实时日志瀑布流与系统终端

内置 CodeMirror 6 `dae` 语法高亮编辑器、后台实时语法诊断与行号定位、历史修订版本差异对比与一键回滚，以及 OpenWrt 多配置档连接管理与 GeoIP/GeoSite 自动更新配置。

![内核配置文件编辑器](docs/screenshots/08-config-editor.png)

![实时日志瀑布流](docs/screenshots/09-live-logs.png)

![OpenWrt 后端连接与系统参数设置](docs/screenshots/10-system-settings.png)

### 5. 移动端自适应与底部悬浮赛博船坞

窄屏手机访问时自动折叠为单列全息面板栈，底部悬浮赛博船坞支持横向滑动单手切换全站模块，零水平溢出。

<div align="center">
  <img src="docs/screenshots/11-mobile-cyber-dock.png" width="390" alt="手机端自适应视图">
</div>

---

## OpenWrt 路由器快速部署

无需重新编译路由器上的 `honk-core` 内核与 `vmlinux-btf`，直接通过 `honk` 原生支持的外部静态目录挂载即可替换界面：

### 方式一：直传静态构建目录（推荐，10 秒生效）

1. **本机编译生产静态包**：

```bash
pnpm install
pnpm build
```

2. **上传至 OpenWrt 路由器 `/usr/share/doona`**（OpenWrt 默认 Dropbear SSH 需加 `-O` 使用传统 SCP 协议）：

```bash
COPYFILE_DISABLE=1 tar -C dist --exclude='.vite' --exclude='.DS_Store' -czf /tmp/doona-ui.tar.gz .
scp -O /tmp/doona-ui.tar.gz root@<路由器IP>:/tmp/
ssh root@<路由器IP> "mkdir -p /usr/share/doona && rm -rf /usr/share/doona/* && tar -xzf /tmp/doona-ui.tar.gz -C /usr/share/doona && rm -f /tmp/doona-ui.tar.gz && chown -R root:root /usr/share/doona && chmod -R u=rwX,go=rX /usr/share/doona"
```

3. **指向新界面并开启固件升级保留**：

编辑路由器 `/etc/honk/config.dae` 中的 `experimental.native_api` 段，将 `ui: embedded` 改为 `ui: '/usr/share/doona'`：

```dae
experimental {
    native_api {
        enabled: true
        listen: '0.0.0.0:9090'
        password_auth: true
        config_write: true
        ui: '/usr/share/doona'
    }
}
```

在路由器上重启 `honk` 并写入 `sysupgrade` 保留名单：

```bash
grep -qxF "/usr/share/doona/" /lib/upgrade/keep.d/honk 2>/dev/null || echo "/usr/share/doona/" >> /lib/upgrade/keep.d/honk
/etc/init.d/honk restart
```

随后打开 `http://<路由器IP>:9090/ui/` 即可体验（若浏览器曾打开过旧版内嵌 UI 并缓存了 Service Worker，首次按 `Cmd/Ctrl + Shift + R` 强制刷新一次即可）。

### 方式二：构建独立 OpenWrt `.apk` 软件包

在 Linux / OpenWrt SDK 环境下可直接基于本仓 [install/openwrt/doona/Makefile](install/openwrt/doona/Makefile) 或 `./tools/package.sh && ./tools/package-openwrt.sh` 生成架构无关（`PKGARCH:=all`）的 `doona_*.apk` 安装包。

---

## 本地开发与质量门禁

环境要求：Node.js `^22.13.0 || ^24.0.0 || >=26.0.0`，`pnpm@11.15.1`。

```bash
# 安装依赖
pnpm install

# 启动本地开发预览（未连接真实后端时自动启用内置演示数据 Mock）
pnpm dev --host 127.0.0.1

# 运行全量静态检查与单元测试（TypeScript + ESLint + Stylelint + i18n + Vitest + OpenAPI 生成校验）
pnpm check

# 生产构建与路由器首屏 gzip 体积预算检查
pnpm build
pnpm check:size

# 运行 Playwright 真浏览器端到端测试
npx playwright test
```

---

## 许可证

本项目遵循 [GPL-3.0-only](LICENSE) 开源许可证。基于 [Zakkaus/doona](https://github.com/Zakkaus/doona) 重构，适配 [daeuniverse/honk](https://github.com/daeuniverse/honk) 引擎；随附中文字体子集采用 [Open Font License 1.1](LICENSES/OFL-1.1.txt)，第三方组件许可证声明见 [NOTICE](NOTICE)。
