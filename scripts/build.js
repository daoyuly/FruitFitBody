#!/usr/bin/env node

/**
 * 构建脚本
 * 支持多种构建模式和优化选项
 */

import { execSync } from 'child_process';
import { existsSync, rmSync } from 'fs';
import { resolve } from 'path';

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function cleanDist() {
  if (existsSync('dist')) {
    log('🧹 清理构建目录...', 'yellow');
    rmSync('dist', { recursive: true, force: true });
    log('✅ 构建目录已清理', 'green');
  }
}

function build(mode = 'production') {
  log(`🔨 开始构建 (${mode})...`, 'blue');
  
  try {
    const command = mode === 'analyze' 
      ? 'ANALYZE=true npm run build:analyze'
      : 'npm run build';
    
    execSync(command, { stdio: 'inherit' });
    log('✅ 构建完成', 'green');
  } catch (error) {
    log('❌ 构建失败', 'red');
    process.exit(1);
  }
}

function showBuildInfo() {
  if (existsSync('dist')) {
    log('📊 构建信息:', 'blue');
    try {
      execSync('du -sh dist/*', { stdio: 'inherit' });
    } catch (error) {
      // 忽略错误，继续执行
    }
  }
}

// 主函数
function main() {
  const mode = process.argv[2] || 'production';
  
  log('🎮 FruitFit 构建工具', 'green');
  log('================================', 'green');
  
  cleanDist();
  build(mode);
  showBuildInfo();
  
  log('================================', 'green');
  log('🎉 构建完成！', 'green');
}

main();
