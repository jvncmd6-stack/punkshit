export function installSparkMaintenance(db){
  const tables=[
    'spark_pairs',
    'spark_daily',
    'spark_shields',
    'spark_identity_bindings',
    'spark_journal_sessions',
    'spark_journal_entries',
    'spark_journal_photos'
  ];

  const install=db.transaction(()=>{
    for(const table of tables){
      const exists=db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table' AND name=?
      `).get(table);

      if(!exists){
        throw new Error(
          'Missing Spark table: '+table
        );
      }

      for(const operation of [
        'INSERT','UPDATE','DELETE'
      ]){
        const name=
          'maintenance_'+table+'_'
          +operation.toLowerCase();

        db.exec(`
          CREATE TRIGGER IF NOT EXISTS ${name}
          BEFORE ${operation} ON ${table}
          BEGIN
            SELECT RAISE(
              ABORT,'Spark maintenance'
            );
          END
        `);
      }
    }
  });

  install.immediate();
}
