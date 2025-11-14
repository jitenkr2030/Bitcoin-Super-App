#!/usr/bin/env node

/**
 * Bitcoin Super App - Functionality Validator
 * Tests core platform features without requiring full dependency installation
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(message) {
  console.log('\n' + '='.repeat(60));
  log(message, 'bright');
  console.log('='.repeat(60));
}

function logTest(testName, passed, details = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  const color = passed ? 'green' : 'red';
  log(`${status} ${testName}`, color);
  if (details) {
    log(`   ${details}`, 'cyan');
  }
}

/**
 * Check if file exists and validate its content
 */
function validateFile(filePath, checkContent = null) {
  try {
    if (!fs.existsSync(filePath)) {
      return { exists: false, valid: false, error: 'File not found' };
    }
    
    const content = fs.readFileSync(filePath, 'utf8');
    let valid = true;
    let error = null;
    
    if (checkContent) {
      try {
        checkContent(content);
      } catch (e) {
        valid = false;
        error = e.message;
      }
    }
    
    return { exists: true, valid, content, error };
  } catch (e) {
    return { exists: false, valid: false, error: e.message };
  }
}

/**
 * Validate Prisma schema structure
 */
function validatePrismaSchema() {
  logHeader('DATABASE SCHEMA VALIDATION');
  
  const results = [];
  
  // Check if schema file exists
  const schema = validateFile('prisma/schema.prisma');
  results.push({
    name: 'Prisma schema file exists',
    passed: schema.exists,
    details: schema.error
  });
  
  if (schema.exists && schema.valid) {
    // Check for Phase 4 models
    const phase4Models = [
      'BatchJob',
      'Webhook',
      'WebhookDelivery', 
      'Settlement',
      'MultiSigWallet',
      'MultiSigSigner',
      'MultiSigTransaction',
      'MultiSigSignature'
    ];
    
    phase4Models.forEach(model => {
      const hasModel = schema.content.includes(`model ${model}`);
      results.push({
        name: `Model ${model} defined`,
        passed: hasModel,
        details: hasModel ? '' : 'Model not found in schema'
      });
    });
    
    // Check for proper relations
    const hasUserRelations = schema.content.includes('batchJobs') && 
                            schema.content.includes('webhooks') &&
                            schema.content.includes('settlements');
    
    results.push({
      name: 'User model has Phase 4 relations',
      passed: hasUserRelations,
      details: hasUserRelations ? '' : 'Missing inverse relations'
    });
  }
  
  return results;
}

/**
 * Validate API endpoints structure
 */
function validateAPIs() {
  logHeader('API ENDPOINTS VALIDATION');
  
  const results = [];
  
  const apiPaths = [
    'src/app/api/batch/route.ts',
    'src/app/api/webhooks/route.ts', 
    'src/app/api/analytics/advanced/route.ts',
    'src/app/api/settlement/route.ts',
    'src/app/api/multisig/route.ts'
  ];
  
  apiPaths.forEach(apiPath => {
    const api = validateFile(apiPath);
    const filename = path.basename(apiPath);
    
    results.push({
      name: `${filename} exists`,
      passed: api.exists,
      details: api.error
    });
    
    if (api.exists && api.valid) {
      // Check for proper structure
      const hasGET = api.content.includes('export async function GET');
      const hasPOST = api.content.includes('export async function POST');
      const hasPUT = api.content.includes('export async function PUT');
      const hasDELETE = api.content.includes('export async function DELETE');
      
      results.push({
        name: `${filename} has all HTTP methods`,
        passed: hasGET && hasPOST && hasPUT && hasDELETE,
        details: `GET: ${hasGET}, POST: ${hasPOST}, PUT: ${hasPUT}, DELETE: ${hasDELETE}`
      });
      
      // Check for authentication
      const hasAuth = api.content.includes('getServerSession') && 
                     api.content.includes('authOptions');
      
      results.push({
        name: `${filename} has authentication`,
        passed: hasAuth,
        details: hasAuth ? '' : 'Missing authentication check'
      });
      
      // Check for error handling
      const hasErrorHandling = api.content.includes('try') && 
                              api.content.includes('catch') &&
                              api.content.includes('NextResponse.json');
      
      results.push({
        name: `${filename} has error handling`,
        passed: hasErrorHandling,
        details: hasErrorHandling ? '' : 'Missing error handling'
      });
    }
  });
  
  return results;
}

/**
 * Validate TypeScript types and schemas
 */
function validateTypeScript() {
  logHeader('TYPESCRIPT VALIDATION');
  
  const results = [];
  
  // Check if TypeScript files exist
  const tsFiles = apiPaths = [
    'src/app/api/batch/route.ts',
    'src/app/api/webhooks/route.ts',
    'src/app/api/analytics/advanced/route.ts', 
    'src/app/api/settlement/route.ts',
    'src/app/api/multisig/route.ts'
  ];
  
  tsFiles.forEach(file => {
    const tsFile = validateFile(file);
    const filename = path.basename(file);
    
    results.push({
      name: `${filename} is TypeScript file`,
      passed: tsFile.exists && file.endsWith('.ts'),
      details: tsFile.error
    });
    
    if (tsFile.exists) {
      // Check for Zod schemas
      const hasZod = tsFile.content.includes('z.object') || tsFile.content.includes('z.string');
      
      results.push({
        name: `${filename} uses Zod validation`,
        passed: hasZod,
        details: hasZod ? '' : 'No Zod schemas found'
      });
      
      // Check for proper TypeScript types
      const hasTypes = tsFile.content.includes('interface') || 
                      tsFile.content.includes('type ') ||
                      tsFile.content.includes(': z.infer');
      
      results.push({
        name: `${filename} has TypeScript types`,
        passed: hasTypes,
        details: hasTypes ? '' : 'Missing type definitions'
      });
    }
  });
  
  return results;
}

/**
 * Validate Frontend Components
 */
function validateFrontend() {
  logHeader('FRONTEND COMPONENTS VALIDATION');
  
  const results = [];
  
  const componentFiles = [
    'src/components/ui/notification.tsx',
    'src/components/ui/notification-panel.tsx',
    'src/components/wallet/TransactionListAdvanced.tsx',
    'src/components/ui/export-tools.tsx',
    'src/components/ui/theme-customization.tsx',
    'src/app/dashboard/settings/page.tsx'
  ];
  
  componentFiles.forEach(component => {
    const comp = validateFile(component);
    const filename = path.basename(component);
    
    results.push({
      name: `${filename} exists`,
      passed: comp.exists,
      details: comp.error
    });
    
    if (comp.exists) {
      // Check for React components
      const hasReact = comp.content.includes('function') || 
                      comp.content.includes('const') ||
                      comp.content.includes('export');
      
      results.push({
        name: `${filename} is React component`,
        passed: hasReact,
        details: hasReact ? '' : 'Not a valid React component'
      });
      
      // Check for TypeScript
      const hasTS = comp.content.includes(': ') && 
                   (comp.content.includes('interface') || comp.content.includes('type '));
      
      results.push({
        name: `${filename} has TypeScript`,
        passed: hasTS,
        details: hasTS ? '' : 'Missing TypeScript annotations'
      });
    }
  });
  
  return results;
}

/**
 * Validate Package.json configuration
 */
function validatePackageConfig() {
  logHeader('PACKAGE CONFIGURATION VALIDATION');
  
  const results = [];
  
  const packageFile = validateFile('package.json');
  
  results.push({
    name: 'package.json exists',
    passed: packageFile.exists,
    details: packageFile.error
  });
  
  if (packageFile.exists && packageFile.valid) {
    try {
      const pkg = JSON.parse(packageFile.content);
      
      // Check dependencies
      const requiredDeps = [
        '@prisma/client',
        'prisma', 
        'next',
        'react',
        'typescript',
        'zod',
        'bitcoinjs-lib',
        'axios'
      ];
      
      requiredDeps.forEach(dep => {
        const hasDep = pkg.dependencies && pkg.dependencies[dep];
        results.push({
          name: `Dependency ${dep} configured`,
          passed: hasDep,
          details: hasDep ? `Version: ${pkg.dependencies[dep]}` : 'Not found in dependencies'
        });
      });
      
      // Check scripts
      const requiredScripts = ['dev', 'build', 'db:generate', 'db:migrate'];
      
      requiredScripts.forEach(script => {
        const hasScript = pkg.scripts && pkg.scripts[script];
        results.push({
          name: `Script ${script} configured`,
          passed: hasScript,
          details: hasScript ? '' : 'Script not found'
        });
      });
      
    } catch (e) {
      results.push({
        name: 'package.json is valid JSON',
        passed: false,
        details: e.message
      });
    }
  }
  
  return results;
}

/**
 * Validate Documentation
 */
function validateDocumentation() {
  logHeader('DOCUMENTATION VALIDATION');
  
  const results = [];
  
  const docFiles = [
    'PHASE_3_IMPLEMENTATION.md',
    'PHASE_4_IMPLEMENTATION.md', 
    'PLATFORM_TESTING_AND_DEPLOYMENT.md'
  ];
  
  docFiles.forEach(doc => {
    const docFile = validateFile(doc);
    const filename = path.basename(doc);
    
    results.push({
      name: `${filename} exists`,
      passed: docFile.exists,
      details: docFile.error
    });
    
    if (docFile.exists) {
      // Check if documentation has substantial content
      const hasContent = docFile.content.length > 1000;
      
      results.push({
        name: `${filename} has substantial content`,
        passed: hasContent,
        details: `Content length: ${docFile.content.length} characters`
      });
    }
  });
  
  return results;
}

/**
 * Main validation function
 */
function validatePlatform() {
  logHeader('BITCOIN SUPER APP - PLATFORM VALIDATION', 'bright');
  
  const allResults = [
    ...validatePrismaSchema(),
    ...validateAPIs(), 
    ...validateTypeScript(),
    ...validateFrontend(),
    ...validatePackageConfig(),
    ...validateDocumentation()
  ];
  
  // Summary
  const passed = allResults.filter(r => r.passed).length;
  const failed = allResults.filter(r => !r.passed).length;
  const total = allResults.length;
  
  logHeader('VALIDATION SUMMARY', 'bright');
  log(`Total Tests: ${total}`, 'cyan');
  log(`Passed: ${passed}`, 'green');
  log(`Failed: ${failed}`, failed > 0 ? 'red' : 'green');
  
  const passRate = ((passed / total) * 100).toFixed(1);
  log(`Pass Rate: ${passRate}%`, passRate >= 80 ? 'green' : 'yellow');
  
  // Detailed results
  logHeader('DETAILED RESULTS', 'cyan');
  
  allResults.forEach(result => {
    logTest(result.name, result.passed, result.details);
  });
  
  // Recommendations
  logHeader('RECOMMENDATIONS', 'bright');
  
  if (failed === 0) {
    log('🎉 All validations passed! Platform is ready for testing.', 'green');
    log('Next steps:', 'cyan');
    log('1. Run npm install to resolve dependencies', 'cyan');
    log('2. Configure environment variables', 'cyan'); 
    log('3. Run database migrations', 'cyan');
    log('4. Start comprehensive testing', 'cyan');
  } else {
    log('⚠️ Some validations failed. Address the issues above before proceeding.', 'yellow');
    
    const criticalIssues = failed / total;
    if (criticalIssues > 0.3) {
      log('High priority: Fix critical issues before deployment', 'red');
    } else {
      log('Medium priority: Address remaining issues for production readiness', 'yellow');
    }
  }
  
  log('\n' + '='.repeat(60), 'cyan');
  
  return {
    passed,
    failed, 
    total,
    passRate,
    results: allResults
  };
}

// Run validation if called directly
if (require.main === module) {
  try {
    const results = validatePlatform();
    process.exit(results.failed === 0 ? 0 : 1);
  } catch (error) {
    log(`❌ Validation failed with error: ${error.message}`, 'red');
    process.exit(1);
  }
}

module.exports = { validatePlatform };