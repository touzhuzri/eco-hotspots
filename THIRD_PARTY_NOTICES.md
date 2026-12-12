# Third-party notices

本项目前端化学工作台使用以下开源组件（全部本地 vendor，离线可用，不依赖运行期 CDN）。
版本以 `vendor/` 内存放的构建为准；校验值由 `scratch/chem-checksums.mjs` 生成记录。

| 组件 | 版本 | 许可证 | 来源 |
|---|---|---|---|
| JSME Molecular Editor (当前运行时画布回退) | 2024.4.29 | BSD-3-Clause | https://github.com/jsme-editor/jsme-editor.github.io |
| Ketcher (ketcher-react，当前仅保留 vendor，运行时回退至 JSME) | 3.21.0 | Apache-2.0 | https://github.com/epam/ketcher |
| Ketcher Core | 3.21.0 | Apache-2.0 | 随 ketcher-react 同步 |
| Indigo（经 RDKit.js 适配层调用结构转换） | — | 见下 RDKit | Ketcher 结构服务接口的本地实现 |
| RDKit.js (@rdkit/rdkit minimal) | vendored | BSD-3-Clause | https://github.com/rdkit/rdkit-js |
| React / ReactDOM / Scheduler | 19.3.1 / 0.28.0 | MIT | https://react.dev |
| MUI Material/System/Utils | 5.18.0 | MIT | https://mui.com |
| Emotion | 11.14.x | MIT | https://emotion.sh |
| Lexical | 0.40.0 | MIT | https://lexicaljs.dev |
| Redux / React-Redux / Reselect / Redux-Thunk | 5.x / 9.x | MIT | https://redux.js.org |
| i18next / react-i18next / i18next-icu / intl-messageformat | 26.x / 17.x / 2.x / 10.x | MIT / BSD-3 | https://www.i18next.com |
| @formatjs/fast-memoize / icu-messageformat-parser / ecma402-abstract | 2.2.7 / 2.11.4 / 2.3.6 | BSD-3-Clause | https://github.com/formatjs/formatjs |
| tslib | 2.8.1 | 0BSD | https://github.com/Microsoft/tslib |
| ajv | 8.x | MIT | https://github.com/ajv-validator/ajv |
| lodash | 4.18.1 | MIT | https://lodash.com |
| Paper.js | 0.12.18 | MIT | https://paperjs.org |
| ml-spectra-processing（光谱后端：平滑/基线/积分，`ai/data/spectrum.mjs` 本地 npm 依赖） | 14.35.1 | MIT | https://github.com/mljs/spectra-processing |
| ml-gsd（光谱后端：峰检出/拟合反卷积，`ai/data/spectrum.mjs` 本地 npm 依赖） | 14.3.0 | MIT | https://github.com/mljs/global-spectral-deconvolution |
| 等其余小工具（clsx/cfb/jsonschema/file-saver/font-face-observer/subscription/use-*-observer 等） | 见 package.json 锁定 | MIT / Apache-2.0 | 各自上游 |

完整许可证文本保留在各 vendor 包的 `LICENSE`/`license` 文件中（未删改）。

光谱依赖完整性（npm 解析，`package-lock.json` integrity；本地文件 SHA-256 供离线核对）：

| 包 | 版本 | registry resolved | integrity (sha512) | 本地 `package.json` SHA-256 | 本地 `LICENSE` SHA-256 |
|---|---|---|---|---|---|
| ml-spectra-processing | 14.35.1 | https://registry.npmmirror.com/ml-spectra-processing/-/ml-spectra-processing-14.35.1.tgz | sha512-yxTB9YpgNmo53U+c2tG1/uKKUl+CNO3hlp+3utuBlhAqDw3AD9c78gI+1rYz+sykOXV76QtAXuAhFZFZjMvgDw== | 1b111d82104d33ba393b76fffa8d16e0571fb2c9d96791031329a06bfe7805f0 | c0252326a409a30cb3c319db1e1bc1f441cd4c2b44ef2cb181fa03579efa9cde |
| ml-gsd | 14.3.0 | https://registry.npmmirror.com/ml-gsd/-/ml-gsd-14.3.0.tgz | sha512-pMJDh3OKAi5Jhlv0AGYSOAw8R9n3lICpafU3lHLIT36X8Ahg89d74I3ekIVCxsEaxxrqWT4CIqDOR39xiqgDkA== | add5b2c8a9e97702c3cd346b5b31e2f07b8bc1425c442540b99a44524936eb41 | 2b742613af1e7360bedc61d31d22fa533d0ade37168bf2190e0ab88a3e1be7df |

未使用 nmr-processing (CC-BY-NC-SA) 或任何商业/非商业专有库；光谱分析仅用上述两个 MIT 包，全程本地运行。
LOTUS 数据：CC0（见上游 LOTUS frozen export 260413）。
论文元数据接口：OpenAlex（https://openalex.org）、Crossref（https://www.crossref.org）公共 API，
仅在用户触发论文查询时调用，失败时降级为 DOI 直达链接。

## 当前画布选择说明

Ketcher 3.21 的静态 ESM vendor 在当前离线静态服务器环境中仍存在动态导入兼容问题，因此运行时自动回退到 JSME 2024.4.29（BSD-3-Clause）。两者均为开源组件，且全部从本地 vendor 加载；回退不依赖 CDN。

## 模拟仪器插件

三套仪器教学仿真均为项目内 Three.js 程序化建模，不加载外部模型、纹理或运行期 CDN。

| 组件 | 版本 | 许可证 | 来源/说明 |
|---|---|---|---|
| Three.js（三套仪器共用） | 0.180.0 | MIT | https://threejs.org |
| 紫外-可见分光光度计教学仿真 | 1.0.0 | 项目内资产 | 由 `D:\\work\\uv-vis-lab` 构建产物本地化到 `vendor/instruments/uv-vis-lab` |
| WYA-3S 数字阿贝折射仪教学仿真 | 1.0.0 | 项目内资产 | 由 `D:\\work\\wya3s-refractometer` 构建产物本地化到 `vendor/instruments/wya3s-refractometer` |
| METASH V-5100 可见分光光度计结构模型 | 1.0.0 | 项目内资产 | 由 `F:\\Documents\\Codex\\outputs\\v5100-spectrophotometer` 构建产物本地化到 `vendor/instruments/v5100-spectrophotometer` |

本地构建校验值（SHA-256）：

| 文件 | SHA-256 |
|---|---|
| `vendor/instruments/uv-vis-lab/index.html` | `FA9769BF1E24640E924A7699BB17A89AAD6B8730CA9E30127A742A926DD54F8F` |
| `vendor/instruments/uv-vis-lab/assets/index-OgBD7_fO.js` | `0B8B51B90D0C8C2A0614AA43A0EFDE3D00F18582F1FB846394A21A6139D42746` |
| `vendor/instruments/wya3s-refractometer/index.html` | `213002FEAB0D82FF19C217A691AF7AB61D02E5CBE93B417430B3DF8C9B586F19` |
| `vendor/instruments/wya3s-refractometer/assets/index-CyrTWIji.js` | `28EE1F4AAED9A5CE5034A20A98899171848461160EE37D99C026F9C5F420A62D` |
| `vendor/instruments/v5100-spectrophotometer/index.html` | `EF6617D2240D7226E585CEB451C540781559FB1C74FF3BEA5BB7ACD1E3DF33B7` |
| `vendor/instruments/v5100-spectrophotometer/assets/index-B3ZfUjAc.js` | `F1C74EF2CF17201F37EF6BD4B6D0D8E53405953344AAB1EE2375D383B3B4D43A` |
| `vendor/instruments/v5100-spectrophotometer/assets/index-BZyXJ1dP.css` | `89E435C34167DF87B91D54C8B463F4A2F1A5CF9910B4688A069C5CD9C18DB0FD` |
| `vendor/instruments/bridge.js` | `F5D79D56B064D89AD02976B73125338BF5CAF53F6B9BE79DBDF34BB61CA9A4D2` |
| `vendor/instruments/theme-overrides.css` | `537B7EAAA8918DF358BD148DC8DA08ABDC1EB0E649F14B0F00ECBB2A1196988F` |

## Claude MV

内置 `ai/skills/claude-mv` 改编自 ClaudeAnimationBase / PDoomVideo 的 MIT 手绘动画方法，保留其许可证与模板结构。

| 组件 | 版本 | 许可证 | 来源 |
|---|---|---|---|
| ClaudeAnimationBase template（painted-animation） | vendored | MIT | https://github.com/JohnHeibel/ClaudeAnimationBase |
| PDoomVideo method / workflow | reference | MIT | https://github.com/JohnHeibel/PDoomVideo |
| p5.js | ^2.3.3 | LGPL-2.1 | https://p5js.org |
| p5.brush | ^2.2.3 | MIT | https://github.com/acamposuribe/p5.brush |
| puppeteer-core | ^25.11.0 | Apache-2.0 | https://github.com/puppeteer/puppeteer |
| ffmpeg-static | ^5.2.0 | GPL-3.0-or-later（独立可执行文件） | https://github.com/eugeneware/ffmpeg-static |

许可证原文保留在 `ai/skills/claude-mv/template/LICENSE` 与各 npm 包内。
