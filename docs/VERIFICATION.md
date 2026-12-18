# GARAGE 1217 · 完全版 — 验证记录（2026-12-17）

## 线上地址

- 完全版：https://deeps-touch.github.io/garage-1217-full/ （仓库 https://github.com/Deeps-Touch/garage-1217-full ）
- 页面路由：`#/huajing` 完整原华境 S 涂装室；`#/cars` 全车模型厅（实测用独立 URL 重载每辆车）。
- 独立线上测试脚本位于 `app/tests/`，通过 Playwright-core + 真实 Chrome（D3D11 / WebGL2，1440×980，390×844）。

## 一、华境 S 原功能在完全版线上实测

| 检查 | 结果 |
|---|---|
| 首页默认是否进入华境 S 完整室 | 是，`#/huajing`，默认涂装「绯红终章」实时加载 |
| 18 项涂装 / 原厂漆可选 | 是，`.swatches>button` 实测 18 个 |
| 切换群青回响 | 点击后大标题变为「群青回响」，所在 chip aria-pressed，实际车贴由红换蓝 |
| 场景 7 种 | 白棚、海滩、落日、外滩、霓虹、月夜、雾夜按钮 7 个；点「霓虹」实测灯光/背景变为霓虹夜景 |
| 车控 | 面板打开成功，车辆启动；开合/灯光/座舱三个标签都在 |
| 左前门打开 | 点击「左前车门」后 aria-pressed=true，读数「1 / 4 门开启」，截图可见车门真的打开 |
| 六座切换 | 面板「座舱」含主驾/副驾/二排左/二排右/三排左/三排右 6 个按钮；点主驾成功进入座舱，截图可见仪表、方向盘与中控 |
| 试驾 | 点击「试驾」，按住 W 1.6 秒，HUD 实测 D 34 km/h（在行驶）；原驾驶引擎有效 |
| 控制台错误 | 0 |

> 其他原功能（四窗、前盖、尾门、遮阳帘、步行、VR、灯光细节、反光条纹、本机 UV 试贴、比较评分、画廊短片）来自完整 1216 项目原实现、原样保留；这次集中实测了涂装、门、座舱、试驾与霓虹，其余未逐项人工验收。

## 二、其他 11 辆完整车模在线上实测（全部真实 WebGL 加载）

| 车型 | 成功 | 实测三角度 | 源 GLB | 导航→就绪线上耗时 |
|---|---:|---:|---:|---:|
| 问界 M9 | ✅ | 538,735 | 20.85 MB | 16.15 s |
| 问界 M7 | ✅ | 354,235 | 15.37 MB | 9.86 s |
| 小米 YU7 | ✅ | 579,290 | 6.51 MB | 5.16 s |
| 尊界 S800 | ✅ | 506,106 | 21.92 MB | 25.46 s |
| 尊界 V800 | ✅ | 573,548 | 27.93 MB | 21.90 s |
| 小米 SU7 Ultra | ✅ | 469,387 | 48.44 MB | 14.96 s |
| 小米 SkyNomad N90 | ✅ | 668,302 | 83.79 MB | 13.70 s |
| 兰博基尼 Aventador SV | ✅ | 211,767 | 15.11 MB | 8.14 s |
| 梅赛德斯-迈巴赫 S 580 | ✅ | 293,331 | 17.16 MB | 10.99 s |
| 梅赛德斯-AMG W14 | ✅ | 302,443 | 20.90 MB | 6.22 s |
| 保时捷 911 GT3 R | ✅ | 489,304 | 40.10 MB | 9.93 s |

全部 11 辆与源 GLB 原始三角面一致（没有减面）。线上 11/11 成功、控制台 0 错误（`reports/gallery-shots/results.json` 为本地版；线上版日志见 `reports/live-gallery-all.log` / `reports/live-gallery-errors.txt`）。线上耗时包含 GitHub Pages CDN + 下载与 GPU 准备，不同网络波动；**首屏只载当前一辆**。

- M9 线上点选七个场景全部成功截图：studio/neon/beach/dusk/midnight/fog/bund。
- M9 点「主驾」入车，`window.__full.getState()` 返回 seat=driver、view=inside、相机位置准确；拖动后 yaw/pitch 改变，代表座舱自由环顾生效；再点副驾驶、后排右侧、后排左侧均可切换。
- 从 M9 点击 YU7 rail 后成功销毁旧车并加载 YU7（519 万→5 万? no：579,290 面），`getState()` 返回 xiaomi-yu7、尺寸 4.74×2.03×1.51m。
- 本地移动视口 390×844：修完 header/rail 溢出后 `innerWidth=390 scrollWidth=390`，无横向滚动；JPG→PNG 截图 `reports/shots/live-mobile-gallery.png`。未做真机 / 移动网络测试。
- 7 个场景与 11 辆车组合的 77 种组合没有全部人工点；选 M9 实点全 7 场景、其他车抽测，机理为同一套场景开关。

## 三、组内诚实边界

- 华境 S 的 18 项涂装与开门、六座、试驾、VR、画廊等是**原有原引擎原样**，不是这次重写。
- 其他 11 辆是**静态展示查看**。它们没有重新换漆（保持原厂原模型涂装）、没有门盖开合、没有驾驶、没有 VR；没有伪造这些按钮。SUV/MPV 的座位是静态机位 + 可自由环顾，不是可驾驶的座舱系统；W14 与 GT3 R 仅驾驶席，SU7 为两座，其余每辆 4 个（SkyNomad 六位置）。Aventador 与 S 580 原模型内饰合并且拆不出准确座椅，所以明确标为「左/右座舱环见」和「前排/后排环见」。
- W14 座舱很低，进入后显示 Halo、方向盘和仪表/鼻锥；因 F1 原模型没有补造内饰件，不假装成完整乘用车座舱。
- 全尺寸模型下载体积很大；第一次线上首载约 5–25 秒（受网络波动影响），原生大小没有取巧偷减。
- 未把测试的华境 S 引擎改动到轻量 atlas 与主站；原有 2 个 Pages（garage-1217、garage-1217-atlas、car-livery-viewer 等）不在此仓改动。

## 四、相关截图索引

- 完全版华境 S：`reports/shots/live-huajing-default.png`（或 `v-*` 本地版）
- 涂装切换：`v-huajing-azur.png`；霓虹：`v-huajing-neon.png`；开门：`v-door-open.png`；座舱：`v-huajing-cabin.png`；试驾：`v-huajing-drive.png`
- 全车棚拍：`reports/gallery-shots/*.png`（11 辆）；场景示例 `fulltest-m9-*.png`
- 线上对应图：`reports/shots/live-*`（由线上实测脚本 shot 输出）

## 五、次日补验与最后修正（2026-12-19）

- GitHub Pages 的 legacy 偶发首次构建失败：手动 `POST /pages/builds` 重试后成功，最终 `status=built`，commit e073f648。线上 HTML 已核对为修正版 `index-CT_G-Qrt.js` / `index-BNWgYfjY.css`。
- 全车厅 390×844 线上复测：innerWidth=390、scrollWidth=390（无横向溢出），3D 加载成功、0 异常；`reports/studio-shots/mobile-aito-m7.png`。
- 修复初始深链 `#/cars?car=aito-m9&scene=neon`：首次加载即进入霓虹；`#/cars?car=aito-m7&scene=studio&seat=driver` 首次加载即可直接进入驾驶席。用同页交互（切场景/座位/换车）仍正常。
- 修复小米 YU7 朝向：旧版首次加载车头朝后，改为正确左前方朝向（仍原始全尺寸模型、不改网格）。证据 `reports/studio-shots/yud7-nose-front.png` 与 `fix-yu7` 修复前截图。
- 线上实拍补图（全部由真实 Chrome 访问公开 Pages 所得）：`reports/studio-shots/hub-*.png` 为下面导航页素材的原始抓图；`neon-m9.png` / `cabin-m7.png` / `yu7-front.png` 等证明深链修复。

> 修复后对全车厅再跑：7 场景切 M9、座椅（主驾/副驾/二三排）、YU7 换车回归通过、0 错误；未重新逐辆全量测 11 辆 3D 耗时，但模型/贴图/路径未变，仅朝向与首屏深链逻辑修复。
