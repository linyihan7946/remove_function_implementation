const { Project, SyntaxKind, Node } = require("ts-morph");
const path = require("path");
const fs = require("fs");

function walkSync(dir, filelist = []) {
    if (!fs.existsSync(dir)) return filelist;
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const filepath = path.join(dir, file);
        const stat = fs.statSync(filepath);
        if (stat.isDirectory()) {
            if (file !== 'node_modules' && file !== 'dist' && file !== 'build') {
                walkSync(filepath, filelist);
            }
        } else {
            if (filepath.endsWith('.ts') || filepath.endsWith('.tsx')) {
                filelist.push(filepath);
            }
        }
    }
    return filelist;
}

function clearFunctionImplementations(inputDirectory, outputDirectory) {
    const inputDirAbs = path.resolve(inputDirectory);
    const outputDirAbs = path.resolve(outputDirectory);

    if (!fs.existsSync(inputDirAbs)) {
        console.error(`[错误] 找不到指定的输入目录: ${inputDirAbs}`);
        process.exit(1);
    }

    if (inputDirAbs === outputDirAbs) {
        console.error(`[错误] 输入目录和输出目录不能相同！`);
        process.exit(1);
    }

    console.log(`[信息] 正在扫描文件夹...`);
    const allFiles = walkSync(inputDirAbs);
    console.log(`[信息] 共找到 ${allFiles.length} 个 TypeScript 文件，准备开始处理...`);

    const project = new Project({ useInMemoryFileSystem: false });

    const functionKinds = [
        SyntaxKind.FunctionDeclaration,
        SyntaxKind.MethodDeclaration,
        SyntaxKind.Constructor,
        SyntaxKind.GetAccessor,
        SyntaxKind.SetAccessor,
        SyntaxKind.FunctionExpression,
        SyntaxKind.ArrowFunction
    ];

    let modifiedCount = 0;

    for (let i = 0; i < allFiles.length; i++) {
        const filepath = allFiles[i];
        
        if (i % 50 === 0) {
            console.log(`[进度] 正在处理第 ${i + 1}/${allFiles.length} 个文件...`);
        }
        
        // 独立处理每个文件，防止内存爆炸和性能雪崩
        const file = project.addSourceFileAtPath(filepath);
        let fileModified = false;
        
        for (const kind of functionKinds) {
            const nodes = file.getDescendantsOfKind(kind);
            for (const func of nodes) {
                try {
                    if (Node.isArrowFunction(func)) {
                        const body = func.getBody();
                        if (Node.isBlock(body)) {
                            func.setBodyText(""); 
                            fileModified = true;
                        } else if (body) {
                            body.replaceWithText("{}");
                            fileModified = true;
                        }
                    } else if (typeof func.setBodyText === 'function') {
                        if (typeof func.hasBody === 'function' && !func.hasBody()) {
                            continue;
                        }
                        func.setBodyText("");
                        fileModified = true;
                    }
                } catch (e) {
                }
            }
        }

        if (fileModified) {
            modifiedCount++;
        }
        
        const relativePath = path.relative(inputDirAbs, filepath);
        const newFilePath = path.join(outputDirAbs, relativePath);
        const newFileDir = path.dirname(newFilePath);
        
        if (!fs.existsSync(newFileDir)) {
            fs.mkdirSync(newFileDir, { recursive: true });
        }
        
        // 使用 getFullText 获取修改后的文本
        fs.writeFileSync(newFilePath, file.getFullText(), 'utf-8');
        
        // 从项目中移除文件，释放内存
        project.removeSourceFile(file);
    }

    console.log(`[成功] 脚本执行完毕！`);
    console.log(`       共处理并导出了 ${allFiles.length} 个文件（其中包含函数被清空的有 ${modifiedCount} 个）。`);
    console.log(`       输出目录: ${outputDirAbs}`);
}

const inputDir = process.argv[2];
const outputDir = process.argv[3];

if (!inputDir || !outputDir) {
    console.error("用法: node fast-clean.js <源文件夹路径> <输出的新文件夹路径>");
    process.exit(1);
}

clearFunctionImplementations(inputDir, outputDir);
