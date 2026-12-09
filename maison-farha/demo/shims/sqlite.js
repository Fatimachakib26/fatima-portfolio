// node:sqlite's DatabaseSync API on top of sql.js (SQLite compiled to WebAssembly).
let SQL = null;
let restoreBytes = null;
export function setSqlJs(sqlModule, bytes) {
  SQL = sqlModule;
  restoreBytes = bytes || null;
}
export let current = null;

export class DatabaseSync {
  constructor() {
    this.db = restoreBytes ? new SQL.Database(restoreBytes) : new SQL.Database();
    current = this;
  }
  exec(sql) {
    if (/journal_mode/i.test(sql)) return;
    this.db.exec(sql);
  }
  prepare(sql) {
    const db = this.db;
    const norm = (args) => args.map((a) => (a === undefined ? null : typeof a === 'boolean' ? Number(a) : a));
    const rows = (args) => {
      const st = db.prepare(sql);
      try {
        st.bind(norm(args));
        const out = [];
        while (st.step()) out.push(st.getAsObject());
        return out;
      } finally {
        st.free();
      }
    };
    return {
      all: (...args) => rows(args),
      get: (...args) => rows(args)[0],
      run: (...args) => {
        db.run(sql, norm(args));
        const changes = db.getRowsModified();
        const id = db.exec('SELECT last_insert_rowid() AS id')[0]?.values[0][0] ?? 0;
        return { changes, lastInsertRowid: id };
      },
    };
  }
  export() {
    return this.db.export();
  }
}
