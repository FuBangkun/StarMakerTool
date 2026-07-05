# StarMakerTool

一个基于 **Tauri + SolidJS** 的天体/资源包可视化编辑工具，用于可视化编辑 [StarMaker](https://www.curseforge.com/minecraft/mc-mods/starmaker) 模组的自定义天体。

---

## 功能特点

### 天体编辑

* 支持编辑多种天体类型

  * 星系（System）
  * 行星（Planet）
  * 卫星（Moon）
  * 小行星（Asteroid）
  * 生物群系（Biome）
* 可视化表单编辑
* 支持恒星系统配置

### 数据管理

* 自动扫描 `resourcepack` 文件夹中 `astralis_celestialpack.zip` 的数据
* JSON → 可视化结构解析
* 自动生成 JSON 预览
* 支持修改资源包信息

### 贴图管理

* 导入天体贴图
* 导入资源包封面
* 实时预览图片

### 本地化支持

* 自动解析 `zh_cn.lang / en_us.lang`
* 提取未识别 lang 条目
* 支持额外 Lang 编辑

### 存储系统

* 一键保存回 zip
* 自动增量保存（1s debounce）
* 自动清理无效贴图路径
* Rust 后端高性能 zip 写入

---

## 技术栈

### 前端

* SolidJS
* TypeScript
* SUID Material UI
* Vite

### 桌面端

* Tauri v2
* Rust

---

## 安装与运行

### 1. 安装依赖

```bash
pnpm install
```

---

### 2. 开发模式运行

```bash
pnpm tauri dev
```

---

### 3. 构建桌面应用

```bash
pnpm tauri build
```

---

## 使用方式

### ① 选择资源包目录

点击顶部`选择 RESOURCEPACKS`按钮选择资源包文件夹

---

### ② 扫描数据

系统会自动创建并解析 `astralis_celestialpack.zip` 的：

* bodies JSON
* lang 文件
* pack.mcmeta

并生成可编辑列表

---

### ③ 编辑天体

支持编辑：

* 名称（中英文）
* 轨道参数
* 环境参数
* 世界生成规则
* 生物群系数据
* 星系恒星系统

---

### ④ 导入贴图

* 行星贴图
* pack.png 封面图

---

### ⑤ 保存

点击 `保存` 按钮或使用自动保存（1 秒防抖）

---

## TODO

* 可视化轨道编辑器
* 合并多个资源包
* 更多类型检查