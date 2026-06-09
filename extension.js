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
function formatDate(date, format) {
  const year  = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day   = String(date.getDate()).padStart(2, '0');

  switch (format) {
    case 'MM/DD/YYYY': return `${month}/${day}/${year}`;
    case 'DD/MM/YYYY': return `${day}/${month}/${year}`;
    case 'YYYY/MM/DD': return `${year}/${month}/${day}`;
    case 'MMM DD, YYYY hh:mm AM/PM':
      return date.toLocaleString('en-US', {
        month: 'short', day: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true,
      });
    case 'YYYY-MM-DD hh:mm AM/PM': {
      const time = date.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true,
      });
      return `${year}-${month}-${day} ${time}`;
    }
    case 'YYYY-MM-DD':
    default:
      return `${year}-${month}-${day}`;
  }
}

/* =========================
   DATE LINE EDIT
========================= */
function findDateLineEdit(document, dateStr) {
  const linesToCheck = Math.min(document.lineCount, 15);
  for (let i = 0; i < linesToCheck; i++) {
    const lineText = document.lineAt(i).text;
    if (lineText.includes('@created')) continue;
    if (!lineText.includes('@modified') && !lineText.includes('@date')) continue;

    const match = lineText.match(
      /(\w{3}\s+\d{2},\s+\d{4},?\s+\d{2}:\d{2}\s+[AP]M|\d{4}[-/]\d{2}[-/]\d{2}(?:\s+\d{2}:\d{2}\s+[AP]M)?|\d{2}[/]\d{2}[/]\d{4})/
    );
    if (match) {
      const startIdx = match.index;
      const range    = new vscode.Range(i, startIdx, i, startIdx + match[0].length);
      return new vscode.TextEdit(range, dateStr);
    }
  }
  return null;
}

/* =========================
   FILE LINE EDIT
========================= */
function findFileLineEdit(document, newName) {
  const linesToCheck = Math.min(document.lineCount, 10);
  for (let i = 0; i < linesToCheck; i++) {
    const lineText = document.lineAt(i).text;
    const match    = lineText.match(/@file\s+(\S+)/);
    if (match) {
      const startIdx = match.index + match[0].length - match[1].length;
      const range    = new vscode.Range(i, startIdx, i, startIdx + match[1].length);
      return new vscode.TextEdit(range, newName);
    }
  }
  return null;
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
function buildDefaultHeader(resolved, filename, style, dateStr, packageName) {
  const year  = new Date().getFullYear();
  const lines = [];

  lines.push(`@package ${packageName} (${year})`);
  lines.push(`@file    ${filename}`);
  lines.push(`@author  ${resolved.author} <${resolved.email}>`);
  lines.push(`@license ${resolved.license}`);

  if (resolved.companyName) {
    lines.push(`@copyright ${year} ${resolved.companyName}`);
  }

  if (resolved.includeDescription) {
    lines.push('');
    lines.push('@description TODO: Add description');
  }

  lines.push('');
  lines.push(`@created  ${dateStr}`);
  lines.push(`@modified ${dateStr}`);

  return render(lines, style);
}

function resolveCustomTemplate(template, resolved, filename, dateStr, style) {
  const result = template
    .replace(/\{\{author\}\}/g,      resolved.author)
    .replace(/\{\{email\}\}/g,       resolved.email)
    .replace(/\{\{date\}\}/g,        dateStr)
    .replace(/\{\{license\}\}/g,     resolved.license)
    .replace(/\{\{filename\}\}/g,    filename)
    .replace(/\{\{description\}\}/g, 'TODO: Add description')
    .replace(/\{\{company\}\}/g,     resolved.companyName);

  const lines   = result.split('\n');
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

function buildHeader(doc, resolved) {
  const workspace = getWorkspaceFolder(doc);
  if (!workspace) return null;

  const filename    = path.basename(doc.uri.fsPath);
  const style       = COMMENT_STYLES[doc.languageId] || COMMENT_STYLES.default;
  const dateStr     = formatDate(new Date(), resolved.dateFormat);
  const packageName = getPackageName(doc.languageId, workspace);

  if (resolved.customTemplate) {
    return resolveCustomTemplate(resolved.customTemplate, resolved, filename, dateStr, style);
  }

  return buildDefaultHeader(resolved, filename, style, dateStr, packageName);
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
function insertHeader(editor) {
  const doc      = editor.document;
  const vsConfig = vscode.workspace.getConfiguration('fileHeaderGenerator');
  const resolved = resolveConfig(vsConfig);

  if (resolved.excludeLanguages.includes(doc.languageId)) return;
  if (doc.getText().trim() !== '') return;
  if (hasHeader(doc)) return;

  const header = buildHeader(doc, resolved);
  if (!header) return;

  const firstLine = doc.lineCount > 0 ? doc.lineAt(0).text : '';
  const insertPos = firstLine.startsWith('#!')
    ? new vscode.Position(1, 0)
    : new vscode.Position(0, 0);

  editor.edit(edit => edit.insert(insertPos, header));
}

/* =========================
   ACTIVATE
========================= */
function activate(context) {

  // MANUAL INSERT — re-reads config on each call (BUG-5 fix)
  const insertCmd = vscode.commands.registerCommand(
    'fileHeaderGenerator.insertHeader',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('No active editor found.');
        return;
      }
      insertHeader(editor);
    }
  );

  // UPDATE DATE — restored (BUG-2 fix)
  const updateCmd = vscode.commands.registerCommand(
    'fileHeaderGenerator.updateDate',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;

      const vsConfig = vscode.workspace.getConfiguration('fileHeaderGenerator');
      const resolved = resolveConfig(vsConfig);
      const dateStr  = formatDate(new Date(), resolved.dateFormat);
      const edit     = findDateLineEdit(editor.document, dateStr);

      if (edit) {
        editor.edit(editBuilder => editBuilder.replace(edit.range, edit.newText));
        vscode.window.showInformationMessage('Last modified date updated.');
      } else {
        vscode.window.showWarningMessage('No @modified or @date field found in header.');
      }
    }
  );

  // AUTO INSERT — uri.scheme guard + excludeLanguages (BUG-4 fix)
  const autoInsert = vscode.workspace.onDidOpenTextDocument(doc => {
    const vsConfig = vscode.workspace.getConfiguration('fileHeaderGenerator');
    if (!vsConfig.get('autoInsertOnCreate')) return;
    if (doc.uri.scheme !== 'untitled' && doc.getText().trim() !== '') return;

    setTimeout(() => {
      const editor = vscode.window.visibleTextEditors.find(e => e.document === doc);
      if (!editor) return;
      insertHeader(editor);
    }, 150);
  });

  // AUTO UPDATE @modified ON SAVE
  const autoUpdate = vscode.workspace.onWillSaveTextDocument(event => {
    const vsConfig = vscode.workspace.getConfiguration('fileHeaderGenerator');
    if (!vsConfig.get('autoUpdateDate')) return;
    if (!hasHeader(event.document)) return;

    const resolved = resolveConfig(vsConfig);
    const dateStr  = formatDate(new Date(), resolved.dateFormat);
    const edit     = findDateLineEdit(event.document, dateStr);
    if (edit) event.waitUntil(Promise.resolve([edit]));
  });

  // AUTO UPDATE @file ON RENAME
  const autoRename = vscode.workspace.onDidRenameFiles(async event => {
    for (const { newUri } of event.files) {
      const newName = path.basename(newUri.fsPath);
      try {
        const doc  = await vscode.workspace.openTextDocument(newUri);
        const edit = findFileLineEdit(doc, newName);
        if (!edit) continue;

        const wsEdit = new vscode.WorkspaceEdit();
        wsEdit.set(newUri, [edit]);
        await vscode.workspace.applyEdit(wsEdit);
      } catch { }
    }
  });

  context.subscriptions.push(insertCmd, updateCmd, autoInsert, autoUpdate, autoRename);
}

function deactivate() {
  gitWarnedThisSession = false;
}

module.exports = { activate, deactivate };