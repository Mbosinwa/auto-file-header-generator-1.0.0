const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let gitWarnedThisSession = false;

/* =========================
   COMMENT STYLES
========================= */
const COMMENT_STYLES = {
  // Single-line: //
  javascript: { start: '/**', middle: ' *', end: ' */', single: '//' },
  typescript: { start: '/**', middle: ' *', end: ' */', single: '//' },
  javascriptreact: { start: '/**', middle: ' *', end: ' */', single: '//' },
  typescriptreact: { start: '/**', middle: ' *', end: ' */', single: '//' },
  java: { start: '/**', middle: ' *', end: ' */', single: '//' },
  c: { start: '/**', middle: ' *', end: ' */', single: '//' },
  cpp: { start: '/**', middle: ' *', end: ' */', single: '//' },
  csharp: { start: '/**', middle: ' *', end: ' */', single: '//' },
  go: { start: '/**', middle: ' *', end: ' */', single: '//' },
  rust: { start: '/**', middle: ' *', end: ' */', single: '//' },
  swift: { start: '/**', middle: ' *', end: ' */', single: '//' },
  kotlin: { start: '/**', middle: ' *', end: ' */', single: '//' },
  dart: { start: '/**', middle: ' *', end: ' */', single: '//' },
  scala: { start: '/**', middle: ' *', end: ' */', single: '//' },
  php: { start: '/**', middle: ' *', end: ' */', single: '//' },
  // Hash: #
  python: { start: '#', middle: '#', end: '#', single: '#' },
  ruby: { start: '#', middle: '#', end: '#', single: '#' },
  shellscript: { start: '#', middle: '#', end: '#', single: '#' },
  perl: { start: '#', middle: '#', end: '#', single: '#' },
  r: { start: '#', middle: '#', end: '#', single: '#' },
  yaml: { start: '#', middle: '#', end: '#', single: '#' },
  dockerfile: { start: '#', middle: '#', end: '#', single: '#' },
  makefile: { start: '#', middle: '#', end: '#', single: '#' },
  powershell: { start: '#', middle: '#', end: '#', single: '#' },
  coffeescript: { start: '#', middle: '#', end: '#', single: '#' },
  // Double dash: --
  lua: { start: '--', middle: '--', end: '--', single: '--' },
  sql: { start: '--', middle: '--', end: '--', single: '--' },
  haskell: { start: '--', middle: '--', end: '--', single: '--' },
  // HTML/XML style
  html: { start: '<!--', middle: '  ', end: '-->', single: '<!--' },
  xml: { start: '<!--', middle: '  ', end: '-->', single: '<!--' },
  // CSS style
  css: { start: '/*', middle: ' *', end: ' */', single: '/*' },
  scss: { start: '/*', middle: ' *', end: ' */', single: '//' },
  less: { start: '/*', middle: ' *', end: ' */', single: '//' },
  // Others
  bat: { start: 'REM', middle: 'REM', end: 'REM', single: 'REM' },
  ini: { start: ';', middle: ';', end: ';', single: ';' },
  clojure: { start: ';;', middle: ';;', end: ';;', single: ';;' },
  erlang: { start: '%', middle: '%', end: '%', single: '%' },
  latex: { start: '%', middle: '%', end: '%', single: '%' },
  default: { start: '/**', middle: ' *', end: ' */', single: '//' },
};

/* =========================
   RESOLVE CONFIG
========================= */
function resolveConfig(vsConfig) {
  const useGit = vsConfig.get('useGit') ?? true;

  let author = vsConfig.get('author') || '';
  let email  = vsConfig.get('email')  || '';

  if (useGit) {
    const gitName  = getGitAuthor();
    const gitEmail = getGitEmail();

    if (gitName || gitEmail) {
      if (gitName)  author = gitName;
      if (gitEmail) email  = gitEmail;
    } else if (!gitWarnedThisSession) {
      vscode.window.showWarningMessage(
        'File Header Generator: Git not available — using VS Code settings for author/email.'
      );
      gitWarnedThisSession = true;
    }
  }

  return {
    author:             author || 'Unknown',
    email:              email  || 'unknown@email.com',
    license:            vsConfig.get('license')            || 'MIT',
    companyName:        vsConfig.get('companyName')        || '',
    includeDescription: vsConfig.get('includeDescription') ?? true,
    dateFormat:         vsConfig.get('dateFormat')         || 'MMM DD, YYYY hh:mm AM/PM',
    customTemplate:     vsConfig.get('customTemplate')     || '',
    autoInsertOnCreate: vsConfig.get('autoInsertOnCreate') ?? true,
    autoUpdateDate:     vsConfig.get('autoUpdateDate')     ?? true,
    useGit,
    excludeLanguages:   vsConfig.get('excludeLanguages')   || ['plaintext', 'json', 'markdown'],
  };
}

/* =========================
   SAFE GIT
========================= */
function safeGit(cmd) {
  try {
    return execSync(cmd, { stdio: 'pipe' }).toString().trim();
  } catch {
    return null;
  }
}

function getGitAuthor() {
  return safeGit('git config --local user.name') || safeGit('git config user.name');
}

function getGitEmail() {
  return safeGit('git config --local user.email') || safeGit('git config user.email');
}

/* =========================
   WORKSPACE / PROJECT NAME
========================= */
function getWorkspaceFolder(doc) {
  return vscode.workspace.getWorkspaceFolder(doc.uri)?.uri.fsPath;
}

/* =========================
   PACKAGE NAME (language-smart)
========================= */
function getPackageName(languageId, workspace) {
  if (languageId === 'go') {
    const goModPath = path.join(workspace, 'go.mod');
    if (fs.existsSync(goModPath)) {
      const content = fs.readFileSync(goModPath, 'utf8');
      const match = content.match(/module\s+(.+)/);
      if (match) return match[1].trim().split('/').pop();
    }
  }

  const jsFamily = ['javascript', 'typescript', 'javascriptreact', 'typescriptreact'];
  if (jsFamily.includes(languageId)) {
    const pkgPath = path.join(workspace, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (pkg.name) return pkg.name.replace(/^@[^/]+\//, '');
      } catch { }
    }
  }

  return path.basename(workspace);
}

/* =========================
   CONFIG HELPER
========================= */
function cfg(config, key, fallback = '') {
  const value = config.get(`fileHeaderGenerator.${key}`);
  if (value !== undefined && value !== null && value !== '') {
    return value;
  }
  return fallback;
}

/* =========================
   DATE
========================= */
function formatDate(date) {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/* =========================
   HEADER CHECK
========================= */
function hasHeader(doc) {
  const max = Math.min(doc.lineCount, 8);

  for (let i = 0; i < max; i++) {
    const line = doc.lineAt(i).text;
    if (line.includes('@file') || line.includes('@author')) {
      return true;
    }
  }
  return false;
}

/* =========================
   HEADER BUILDER
========================= */
function buildHeader(doc, config) {
  const workspace = getWorkspaceFolder(doc);
  if (!workspace) return null;

  const filename = path.basename(doc.uri.fsPath);
  const style = COMMENT_STYLES[doc.languageId] || COMMENT_STYLES.default;

  const packageName = getPackageName(doc.languageId, workspace);

  // Git + Config fallback chain
  const gitName = getGitAuthor();
  const gitEmail = getGitEmail();

  const configAuthor = cfg(config, 'author');
  const configEmail = cfg(config, 'email');

  const author = configAuthor || gitName || 'Unknown';
  const email = configEmail || gitEmail || 'unknown@email.com';

  const license = cfg(config, 'license', 'MIT');
  const company = cfg(config, 'companyName', '');
  const includeDesc = cfg(config, 'includeDescription', true);

  const lines = [];

  lines.push(`@package ${packageName} (${new Date().getFullYear()})`);
  lines.push(`@file    ${filename}`);
  lines.push(`@author  ${author} <${email}>`);
  lines.push(`@license ${license}`);

  if (company) {
    lines.push(`@copyright ${new Date().getFullYear()} ${company}`);
  }

  if (includeDesc) {
    lines.push('');
    lines.push('@description TODO: Add description');
  }

  lines.push('');
  lines.push(`@created ${formatDate(new Date())}`);

  return render(lines, style);
}

/* =========================
   RENDER
========================= */
function render(lines, style) {
  const isBlock = style.start !== style.middle;

  if (isBlock) {
    return [
      style.start,
      ...lines.map(l => `${style.middle} ${l}`),
      style.end,
      '',
      ''
    ].join('\n');
  }

  return lines.map(l => `${style.single} ${l}`).join('\n') + '\n\n';
}

/* =========================
   INSERT HEADER
========================= */
function insertHeader(editor, config) {
  const doc = editor.document;

  if (doc.getText().trim() !== '') return;
  if (hasHeader(doc)) return;

  const header = buildHeader(doc, config);
  if (!header) return;

  editor.edit(edit =>
    edit.insert(new vscode.Position(0, 0), header)
  );
}

/* =========================
   ACTIVATE
========================= */
function activate(context) {
  const config = vscode.workspace.getConfiguration('fileHeaderGenerator');

  // MANUAL COMMAND
  const cmd = vscode.commands.registerCommand(
    'fileHeaderGenerator.insertHeader',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;

      insertHeader(editor, config);
    }
  );

  // AUTO INSERT (FIXED + STABLE)
  const auto = vscode.workspace.onDidOpenTextDocument(doc => {
    const config = vscode.workspace.getConfiguration('fileHeaderGenerator');

    if (!config.get('autoInsertOnCreate')) return;

    setTimeout(() => {
      const editor = vscode.window.visibleTextEditors.find(
        e => e.document === doc
      );

      if (!editor) return;

      insertHeader(editor, config);
    }, 150);
  });

  context.subscriptions.push(cmd, auto);
}

function deactivate() {}

module.exports = { activate, deactivate };