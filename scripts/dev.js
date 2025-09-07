#!/usr/bin/env node

/**
 * 开发环境启动脚本
 * 检查环境依赖并启动开发服务器
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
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

function checkDependencies() {
  log('🔍 检查项目依赖...', 'blue');
  
  if (!existsSync('node_modules')) {
    log('❌ 未找到 node_modules，正在安装依赖...', 'yellow');
    try {
      execSync('npm install', { stdio: 'inherit' });
      log('✅ 依赖安装完成', 'green');
    } catch (error) {
      log('❌ 依赖安装失败', 'red');
      process.exit(1);
    }
  } else {
    log('✅ 依赖检查通过', 'green');
  }
}

function checkNodeVersion() {
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
  
  if (majorVersion < 18) {
    log(`❌ Node.js 版本过低: ${nodeVersion}，需要 >= 18.0.0`, 'red');
    process.exit(1);
  }
  
  log(`✅ Node.js 版本检查通过: ${nodeVersion}`, 'green');
}

function startDevServer() {
  log('🚀 启动开发服务器...', 'blue');
  
  try {
    execSync('npm run dev', { stdio: 'inherit' });
  } catch (error) {
    log('❌ 开发服务器启动失败', 'red');
    process.exit(1);
  }
}

// 主函数
function main() {
  log('🎮 FruitFit 开发环境启动器', 'green');
  log('================================', 'green');
  
  checkNodeVersion();
  checkDependencies();
  
  log('================================', 'green');
  startDevServer();
}

main();
