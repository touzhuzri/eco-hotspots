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
