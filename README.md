# 冬至 · 主题多页面网站

纯 HTML + CSS + 原生 JavaScript，无框架、无构建步骤、无外部资源依赖。可直接部署到 GitHub Pages。

## 页面结构

| 文件 | 内容 |
| --- | --- |
| `index.html` | 首页：大字「冬至」、雪夜暖灯小屋插画、节气介绍、冬至三候、数九消寒点梅花小互动、三页导览 |
| `custom.html` | 习俗页：北 · 饺子 / 南 · 汤圆年糕 两张卡片，带热气蒸汽动画 |
| `poem.html` | 古诗页：《邯郸冬至夜思家》《小至》《辛酉冬至》三首，留白居中排版 |
| `wish.html` | 祝福互动页：【冬至寄愿】输入昵称生成祝福卡；昵称「呆鱼」触发隐藏款全屏特效 |
| `assets/css/base.css` | 公共样式：配色变量、导航、音乐按钮、页脚、响应式等 |
| `assets/css/home.css` `custom.css` `poem.css` `wish.css` | 各页面专属样式 |
| `assets/js/site.js` | 导航滑块、全站随机飘雪、滚动淡入 |
| `assets/js/music.js` | 古风背景音乐（Web Audio 实时合成，无需 mp3） |
| `assets/js/home.js` | 首页「数九消寒」互动 |
| `assets/js/wish.js` | 祝福抽取、隐藏款卡片与全屏特效（烟花 / 金雪 / 游鱼） |

## 本地预览

直接双击 `index.html` 即可；也可以在本目录运行：

```bash
python -m http.server 8000
```

然后打开 `http://localhost:8000/`。

## 发布到 GitHub Pages

1. 在 GitHub 新建一个仓库（例如 `winter-solstice`），不要勾选初始化 README。
2. 把本目录里的全部文件上传到仓库根目录（保持 `index.html` 与 `assets/` 的相对位置不变）。
3. 打开仓库 **Settings → Pages**：
   - **Source** 选择 `Deploy from a branch`
   - **Branch** 选择 `main`，目录选择 `/ (root)`，点击 **Save**。
4. 等待 1～2 分钟，访问 `https://你的用户名.github.io/仓库名/`。

也可以用 Git 命令行推送：

```bash
cd D:/winter-solstice
git init
git add .
git commit -m "feat: 冬至主题多页面网站"
git branch -M main
git remote add origin https://github.com/你的用户名/winter-solstice.git
git push -u origin main
```

## 常用修改位置

- **全站配色 / 字体**：`assets/css/base.css` 顶部 `:root` 里的 `--sky-*`（冷色底）、`--orange*` `--gold*`（暖色点缀）、`--font-*`。
- **全站飘雪**：`assets/js/site.js` 的 `initSnow()`；`countForArea()` 控制数量，`makeFlake()` 控制三种随机形态（圆点 / 六角雪花 / 星形）和大小、速度。
- **背景音乐**：`assets/js/music.js` 的 `BARS`（16 小节旋律与和弦）与 `BEAT`（速度，数值越大越快）。音乐开关状态保存在浏览器 `localStorage`，页面之间会自动延续。
- **普通祝福文案**：`assets/js/wish.js` 顶部 `NORMAL_WISHES`，`{name}` 会替换成输入的昵称；6 条抽完才会重新洗牌，且不会连续重复。
- **隐藏款触发昵称与文案**：`assets/js/wish.js` 顶部 `SECRET_NAME`、`SECRET_WISH`。
- **饺子 / 汤圆装饰随机切换**：`THEMES` 配置；两种小插画在 `normalCardMarkup()` 里的 `DECO_MARKUP`。
- **隐藏款全屏特效**：`wish.js` 中 `Fireworks`（金色烟花）、`GoldSnow`（大量金色雪花）、`FishSwarm`（全屏游鱼）三段，可分别调数量、速度；对应样式在 `assets/css/wish.css` 的「隐藏款全屏特效」一节。
- **导航菜单**：四个 HTML 里的 `<nav class="main-nav">`；当前页高亮由 `body[data-page]` 自动匹配。

## 已验证环境

- 桌面与手机自适应，无横向滚动；320 / 360 / 390 / 768 / 1024 / 1440 / 1920 宽度均做过检查。
- 系统开启「减少动态效果」时，会关闭飘雪、入场弹跳和全屏粒子，保留完整内容与配色。
