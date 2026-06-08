# PixToolkit · 本地图片工具集

一套**纯前端、零依赖**的在线图片工具,所有处理都在浏览器里用 Canvas 完成——
图片**不上传**、处理飞快、完全私密。无构建步骤,直接部署到 Cloudflare Pages 即可。

## 已实现的工具

| 工具 | 文件 | 说明 |
|------|------|------|
| 压缩图像 | `compress.html` + `assets/js/tools/compress.js` | 质量调节 + 格式选择 + 限制最大边长,批量 |
| 调整尺寸 | `resize.html` + `tools/resize.js` | 按百分比或像素,锁定宽高比,批量 |
| 裁剪图片 | `crop.html` + `tools/crop.js` | 拖拽裁剪框 + 比例预设,输出原分辨率 |
| 格式转换 | `convert.html` + `tools/convert.js` | JPG / PNG / WebP 互转,批量 |
| 旋转/翻转 | `rotate.html` + `tools/rotate.js` | 90° 旋转 + 镜像,实时预览,批量 |
| 添加水印 | `watermark.html` + `tools/watermark.js` | 文字/图片水印,位置/透明度/旋转/平铺,批量 |

## 目录结构

```
.
├── index.html              # 首页(工具网格 + 分类筛选)
├── compress.html …         # 6 个工具入口页(轻量外壳)
└── assets/
    ├── css/
    │   ├── base.css        # 设计变量、通用样式、首页
    │   └── tool.css        # 工具工作区样式
    └── js/
        ├── core.js         # 核心:工具注册表、图标、页头页脚、图片/Canvas 助手、下载、提示
        ├── zip.js          # 纯 JS 打包(store 方式,无依赖)→ 批量"打包下载"
        ├── batch.js        # 批处理流程(进度、逐张/打包下载)
        ├── ui.js           # 表单控件构建器
        ├── home.js         # 首页逻辑
        └── tools/*.js      # 每个工具一个模块
```

## 设计要点

- **全本地处理**:图片永不离开设备,用 `createImageBitmap`(自动校正 EXIF 方向)+ Canvas。
- **无外部 CDN / 字体**:仅用系统字体栈,适配中国大陆网络环境,离线也能跑。
- **单一数据源**:所有工具元信息集中在 `core.js` 的 `TOOLS`;新增/修改工具改一处即可。
- **ES Modules**:无需打包工具,浏览器原生加载。

## 部署到 Cloudflare Pages

**方式 A(最快)**:Cloudflare 控制台 → Pages → "Upload assets" → 把整个项目文件夹拖进去 → 发布。

**方式 B(Git)**:推到 GitHub,在 Pages 里连接仓库。
- 构建命令:留空
- 构建输出目录:`/`(项目根)

## 本地预览

ES Modules 需要通过 http(s) 打开(不能直接双击 `file://`)。任选其一:

```bash
python3 -m http.server 8000
# 或
npx serve .
```

然后访问 http://localhost:8000

## 新增一个工具

1. 在 `core.js` 的 `TOOLS` 数组里加一条 `{ id, href, cat, icon, title, desc }`。
2. 新建 `assets/js/tools/<id>.js`,调用 `initTool({ id, title, intro, onLoad(ctx){...} })`。
3. 复制任意工具的 HTML 外壳为 `<id>.html`,把脚本路径改成新模块。
4. 批量类工具可直接复用 `batch.js` 的 `setupBatch(ctx, {...})`。

## 关于原站未实现的工具
基于网站iLoveIMG使用ai工具复刻的应用，源站中 的「提升分辨率 / 去除背景 / 模糊人脸 / 表情包生成」依赖 AI 模型或服务端推理,
无法纯浏览器本地完成,故未包含。若需要可后续接入 WebGPU/ONNX 等本地推理方案,或自建 API。
