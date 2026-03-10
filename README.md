# TypeScript 函数实现清理工具 (TS Function Cleaner)

这是一个基于 `ts-morph` (TypeScript AST 抽象语法树解析) 的自动化脚本工具。它的主要功能是扫描指定的目录下所有的 `.ts` 和 `.tsx` 文件，**提取并清空所有函数的具体实现（函数体），仅保留函数的签名（声明/壳）**，并将清理后的文件按照原有的目录层级结构输出到一个新的文件夹中。

## ✨ 特性

- **精准清空**：基于 AST 解析，比传统的正则表达式更加安全和精确，不会误伤注释、字符串或特殊格式的代码。
- **全类型支持**：支持普通函数 (`FunctionDeclaration`)、类方法 (`MethodDeclaration`)、构造函数 (`Constructor`)、Getter/Setter 存取器、函数表达式以及箭头函数。
- **保留目录结构**：将结果输出到全新目录时，完美复刻原有的多层级子孙目录结构。
- **内存优化**：采用逐文件读取解析和垃圾回收策略，完美支持包含数千个文件的大型前端/Node.js工程（避免内存溢出）。
- **智能忽略**：自动忽略 `node_modules`、`dist`、`build` 等常见的构建产物和依赖目录。

## 📦 环境要求与安装

1. 请确保您的电脑上已安装 **Node.js**。
2. 在脚本所在的同级目录下，安装必要的 AST 解析依赖：

```bash
# 初始化 npm（如果还没有 package.json）
npm init -y

# 安装 ts-morph
npm install ts-morph
```

## 🚀 使用方法

打开终端（命令行），使用 `node` 运行该脚本。

命令格式：
```bash
node fast-clean.js <源文件夹路径> <输出的新文件夹路径>
```

### 参数说明：
- `<源文件夹路径>`: 需要被清空代码的原始目录（支持绝对路径或相对路径）。
- `<输出的新文件夹路径>`: 清理后的“空壳”代码存放的目标目录。**注意：该目录不能与源目录相同。**

### 运行示例：

**示例 1：使用相对路径**
```bash
node fast-clean.js ./src ./src_cleared
```
此命令会将当前目录下 `src` 文件夹内的代码抽空，保存到同级的 `src_cleared` 文件夹中。

**示例 2：使用绝对路径（Windows）**
```bash
node fast-clean.js E:/GitWorkSpace/quark/src C:/Users/Administrator/Desktop/src
```
此命令会将 `E盘` 中 quark 项目的 src 源码抽空，并导出到桌面的 `src` 文件夹下。

## ⚠️ 注意事项

1. **类型检查**：默认情况下，该脚本会将函数体替换为空花括号 `{}`。如果原函数有必选的返回值类型（如 `function foo(): number`），被清空后在严格模式的 TS 编译下可能会报“缺少返回值”的错。
   - *（注：如果需要完美通过类型编译，可以在脚本中将 `func.setBodyText("");` 修改为 `func.setBodyText("throw new Error('Not implemented');");`）*
2. **非 TS 文件**：该工具目前专注于 `.ts` 和 `.tsx` 文件。原目录中的 `.js`、`.css`、`.json`、图片等其他资源文件**不会**被自动拷贝到输出目录中。
3. **抽象方法与重载**：脚本会自动跳过接口（`interface`）、抽象方法（`abstract class` 中的方法）以及 TypeScript 的函数重载签名，因为它们本身就没有函数体。
