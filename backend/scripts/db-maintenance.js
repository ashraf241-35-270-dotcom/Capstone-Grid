
'use strict';

// Step 10: Database Backup, Listing and Restore

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const config = require('../src/config');

const projectRoot = path.resolve(__dirname, '..', '..');

const backupDir = path.resolve(
  process.env.BACKUP_DIR ||
  path.join(projectRoot, '..', 'capstone-grid-backups')
);

const timestamp = () =>
  new Date().toISOString().replace(/[:.]/g, '-');

const fail = (message) => {
  console.error(`[db-maintenance] ${message}`);
  process.exitCode = 1;
};

function ensureBackupDir() {
  fs.mkdirSync(backupDir, {
    recursive: true,
    mode: 0o700
  });
}

function sqliteCheck(file) {
  const db = new DatabaseSync(file, { readOnly: true });

  try {
    const rows = db.prepare('PRAGMA quick_check').all();

    if (rows.length !== 1 || rows[0].quick_check !== 'ok') {
      throw new Error(
        `SQLite integrity check failed for ${path.basename(file)}.`
      );
    }
  } finally {
    db.close();
  }
}

function mysqlArgs() {
  const { host, port, user, database } = config.db;

  if (!host || !port || !user || !database) {
    throw new Error('MySQL connection settings are incomplete. Check .env.');
  }

  return {
    host,
    port: String(port),
    user,
    database
  };
}

// CREATE DATABASE BACKUP
function backup() {
  ensureBackupDir();

  const base = `capstone-grid-${config.dbClient}-${timestamp()}`;

  const extension =
    config.dbClient === 'sqlite' ? '.sqlite' : '.sql';

  const destination = path.join(
    backupDir,
    base + extension
  );

  if (config.dbClient === 'sqlite') {
    if (!fs.existsSync(config.sqlitePath)) {
      throw new Error(
        `SQLite database not found: ${config.sqlitePath}. Start the app once to initialize it.`
      );
    }

    const source = new DatabaseSync(config.sqlitePath);

    try {
      source.exec(
        `VACUUM INTO '${destination.replace(/'/g, "''")}'`
      );
    } finally {
      source.close();
    }

    sqliteCheck(destination);

  } else {
    const db = mysqlArgs();

    const dump = spawnSync('mysqldump', [
      '--host', db.host,
      '--port', db.port,
      '--user', db.user,
      '--single-transaction',
      '--routines',
      '--triggers',
      '--databases',
      db.database
    ], {
      cwd: projectRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        MYSQL_PWD: config.db.password || ''
      },
      maxBuffer: 100 * 1024 * 1024,
      windowsHide: true
    });

    if (dump.error) throw dump.error;

    if (dump.status !== 0 || !dump.stdout) {
      throw new Error(
        (dump.stderr || 'mysqldump failed').trim()
      );
    }

    fs.writeFileSync(destination, dump.stdout, {
      mode: 0o600,
      flag: 'wx'
    });
  }

  fs.chmodSync(destination, 0o600);

  const metadata = {
    application: 'Capstone Grid',
    createdAt: new Date().toISOString(),
    databaseClient: config.dbClient,
    file: path.basename(destination),
    sizeBytes: fs.statSync(destination).size,
    includesUploads: false,
    note: 'Database backup only. Back up backend/uploads separately.'
  };

  fs.writeFileSync(
    `${destination}.json`,
    `${JSON.stringify(metadata, null, 2)}\n`,
    {
      mode: 0o600,
      flag: 'wx'
    }
  );

  console.log(`[db-maintenance] Backup created: ${destination}`);
  console.log('[db-maintenance] Remember to back up backend/uploads separately.');
}

// LIST AVAILABLE BACKUPS
function list() {
  ensureBackupDir();

  const files = fs.readdirSync(backupDir)
    .filter(name => /\.sqlite$|\.sql$/i.test(name))
    .sort()
    .reverse();

  if (!files.length) {
    return console.log(
      `[db-maintenance] No backups found in ${backupDir}`
    );
  }

  for (const name of files) {
    const file = path.join(backupDir, name);

    let details = `${fs.statSync(file).size} bytes`;

    try {
      const meta = JSON.parse(
        fs.readFileSync(`${file}.json`, 'utf8')
      );

      details =
        `${meta.createdAt} | ${meta.databaseClient} | ${meta.sizeBytes} bytes`;

    } catch {
      // Backup without metadata.
    }

    console.log(`${name}\t${details}`);
  }

  console.log(`Backup directory: ${backupDir}`);
}

// VALIDATE BACKUP FILE
function resolveBackup(name) {
  if (
    !name ||
    name !== path.basename(name) ||
    !/^capstone-grid-(sqlite|mysql)-[\w.-]+\.(sqlite|sql)$/i.test(name)
  ) {
    throw new Error(
      'Provide the exact backup filename shown by the list command.'
    );
  }

  const file = path.join(backupDir, name);

  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    throw new Error(`Backup file not found: ${name}`);
  }

  const expectedClient =
    name.includes('-sqlite-') ? 'sqlite' : 'mysql';

  if (expectedClient !== config.dbClient) {
    throw new Error(
      `This backup is for ${expectedClient}, but DB_CLIENT is ${config.dbClient}.`
    );
  }

  return file;
}

// RESTORE DATABASE BACKUP
function restore(name) {
  const source = resolveBackup(name);

  console.warn(
    '[db-maintenance] RESTORE REPLACES the current database. Stop the API and confirm you have a current backup first.'
  );

  if (config.dbClient === 'sqlite') {
    sqliteCheck(source);

    const targetDir = path.dirname(config.sqlitePath);

    fs.mkdirSync(targetDir, { recursive: true });

    const safetyCopy = fs.existsSync(config.sqlitePath)
      ? `${config.sqlitePath}.before-restore-${timestamp()}`
      : null;

    if (safetyCopy) {
      fs.copyFileSync(
        config.sqlitePath,
        safetyCopy,
        fs.constants.COPYFILE_EXCL
      );
    }

    const temporary =
      `${config.sqlitePath}.restore-${process.pid}`;

    fs.copyFileSync(
      source,
      temporary,
      fs.constants.COPYFILE_EXCL
    );

    sqliteCheck(temporary);

    if (fs.existsSync(`${config.sqlitePath}-wal`)) {
      fs.rmSync(`${config.sqlitePath}-wal`, { force: true });
    }

    if (fs.existsSync(`${config.sqlitePath}-shm`)) {
      fs.rmSync(`${config.sqlitePath}-shm`, { force: true });
    }

    if (fs.existsSync(config.sqlitePath)) {
      fs.rmSync(config.sqlitePath);
    }

    fs.renameSync(temporary, config.sqlitePath);

    if (safetyCopy) {
      console.log(
        `[db-maintenance] Previous database preserved at: ${safetyCopy}`
      );
    }

  } else {
    const db = mysqlArgs();

    const dump = fs.readFileSync(source, 'utf8');

    if (!dump.trim()) {
      throw new Error('The selected SQL backup is empty.');
    }

    const result = spawnSync('mysql', [
      '--host', db.host,
      '--port', db.port,
      '--user', db.user,
      db.database
    ], {
      cwd: projectRoot,
      input: dump,
      encoding: 'utf8',
      env: {
        ...process.env,
        MYSQL_PWD: config.db.password || ''
      },
      maxBuffer: 20 * 1024 * 1024,
      windowsHide: true
    });

    if (result.error) throw result.error;

    if (result.status !== 0) {
      throw new Error(
        (result.stderr || 'mysql restore failed').trim()
      );
    }
  }

  console.log(
    `[db-maintenance] Restore completed from: ${source}`
  );
}

// COMMAND HANDLER
const [command, filename] = process.argv.slice(2);

try {
  if (command === 'backup') {
    backup();

  } else if (command === 'list') {
    list();

  } else if (command === 'restore') {
    restore(filename);

  } else {
    console.log('Capstone Grid database maintenance (Step 10)');
    console.log('  node backend/scripts/db-maintenance.js backup');
    console.log('  node backend/scripts/db-maintenance.js list');
    console.log('  node backend/scripts/db-maintenance.js restore <exact-backup-filename>');

    if (command) process.exitCode = 1;
  }

} catch (error) {
  fail(error.message);
}
