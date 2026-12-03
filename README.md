<div align="center">

# GHOST // DOONA

**面向 [honk](https://github.com/daeuniverse/honk) eBPF 透明代理引擎的《银翼幽灵矩阵舱 · Ghost Matrix Neon-Synth HUD》全息管理面板。**

简体中文 / [English](README.en.md)

[界面预览](#界面预览) / [核心特性](#核心特性) / [OpenWrt 快速部署](#openwrt-快速部署) / [本地开发](#本地开发) / [许可证](#许可证)

</div>

Doona（Ghost Matrix 定制版）是专为 OpenWrt / Linux `honk` 原生 API（`/api/v1`）打造的高对比度赛博全息 Web 控制台，采用**顶部极窄全息遥测飘带 + 底部居中悬浮斜切赛博船坞（Floating Cyber-Dock）**布局，彻底移除冗余多主题与精简版分叉，在路由器闪存体积预算内提供完整的流量光谱监控、分流星图、订阅与节点拨测、规则编排及 `dae` 内核配置实时校验能力。

![活动全息主舱](docs/screenshots/01-activity-cockpit.png)

## 界面预览

### 1. 全息分流星图与实时连接追踪

可视化展示规则/设备到出站策略与节点的实时流量拓扑路径，并支持按协议、来源、目标域名筛选与一键断开会话。

![全息分流星图](docs/screenshots/02-flows-topology.png)

![实时连接列表](docs/screenshots/03-live-connections.png)

### 2. 订阅源脱敏保护与策略选组矩阵

订阅卡片默认仅展示脱敏主机名（防止录屏/旁观泄露私密订阅 Token），支持批量粘贴节点链接、全量并发延迟拨测与策略组一键切换覆盖。

![节点与订阅管理](docs/screenshots/04-nodes-subscriptions.png)

![出站策略选组](docs/screenshots/05-policy-groups.png)

### 3. 路由规则冰墙与 DNS 探针中心

支持路由规则模板与高级编排、路由决策模拟追踪，以及 DNS 缓存命中率、P50/P95 延迟分布观测与手动拨测。

![分流规则编排](docs/screenshots/06-routing-rules.png)

![DNS 观测与缓存管理](docs/screenshots/07-dns-telemetry.png)

### 4. `dae` 内核源码工作台与实时日志终端

内置 `dae` 语法高亮编辑器、行内校验诊断跳转、`If-Match` 原子保存与未保存草稿源锁定保护，并支持基于 `Last-Event-ID` 游标续传的实时内核日志瀑布流与全量脱敏诊断导出。

![内核配置文件编辑器](docs/screenshots/08-config-editor.png)

![实时日志瀑布流](docs/screenshots/09-live-logs.png)

![OpenWrt 后端连接与系统参数设置](docs/screenshots/10-system-settings.png)

### 5. 手机端自适应与底部悬浮赛博船坞

在小屏设备上自动折叠为单列全息卡片栈，底部悬浮船坞保持全路由单手触达。

<div align="center">
  <img src="docs/screenshots/11-mobile-cyber-dock.png" width="390" alt="手机端自适应视图">
</div>

## 核心特性

- **单一高能赛博视觉系统**：深渊黑曜石底盘 + 44px 全息微网格 + 45° 斜切半透面板 + 幽灵青/超新星霓虹粉双束光谱，无外链字体依赖，离线局域网即开即用。
- **隐私与凭据安全加固**：订阅源默认隐藏完整凭据 URL；诊断包导出自动执行引号/尖括号配对感知的 `origin` 级全协议脱敏。
- **流式状态自愈**：SSE 事件流断线自动降级至低频后备轮询、重连自动全量刷新；日志流切换页面自动保留 `Last-Event-ID` 游标无缝续传。

## OpenWrt 快速部署

1. 在本机编译静态产物：

```bash
pnpm install
pnpm build
```

2. 将 `dist/` 上传至 OpenWrt 路由器的 `/usr/share/doona`：

```bash
scp -O -r dist/* root@<你的路由器IP>:/usr/share/doona/
```

3. 在路由器 `/etc/honk/config.dae` 中将 `experimental.native_api.ui` 指向 `/usr/share/doona` 并重启服务：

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

```bash
/etc/init.d/honk restart
```

浏览器访问 `http://<你的路由器IP>:9090/ui/` 即可使用（若此前打开过旧版内嵌界面，按 `Ctrl/Cmd + Shift + R` 强制刷新一次即可清除旧缓存）。

## 本地开发

无需连接真实路由器后端，直接启动内置演示数据（Mock）模式：

```bash
pnpm install
pnpm dev --host 127.0.0.1
```

常用质量检查命令：

```bash
pnpm check        # TypeScript、ESLint、Stylelint、i18n 与单元测试
pnpm build        # 生产静态构建
pnpm check:size   # 路由器首屏 gzip 体积预算检查
```

## 许可证

[GPL-3.0-only](LICENSE)。基于 [Zakkaus/doona](https://github.com/Zakkaus/doona) 与 [daeuniverse/honk](https://github.com/daeuniverse/honk) 生态构建；中文字体子集采用 [Open Font License](LICENSES/OFL-1.1.txt)，图标声明见 [NOTICE](NOTICE)。
