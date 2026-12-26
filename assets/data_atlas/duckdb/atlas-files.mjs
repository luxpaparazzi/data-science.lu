// The host supplies a ready AsyncDuckDB instance, its connection and the
// absolute URL of the Atlas asset directory, including its trailing slash.
// Create one runner per engine. Keep file names fixed across edited queries.
export const sources = {
  csv: ['sample_data/population_annual.csv', 'atlas_annual.csv'],
  parquet: ['Demo-Luxembourg-Population/data/population.parquet',
            'atlas_population.parquet']
};

export function createRunner(db, con, atlasRoot) {
  const root = new URL(atlasRoot);
  if (!root.pathname.endsWith('/')) throw Error('Atlas root must end in /');
  const pending = new Map();

  async function register(key) {
    const [path, name] = sources[key];
    const response = await fetch(new URL(path, root));
    if (!response.ok) throw Error(path + ' returned HTTP ' + response.status);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length) throw Error('Empty file: ' + path);
    await db.registerFileBuffer(name, bytes);
  }

  return async function run(demo, sql, setup = '') {
    const dependencies = {patients: [], csv: ['csv'], parquet: ['parquet'], check: ['csv', 'parquet']};
    if (!Object.hasOwn(dependencies, demo)) throw Error('Unknown example');
    for (const key of dependencies[demo]) {
      if (!pending.has(key)) {
        pending.set(key, register(key).catch(error => {
          pending.delete(key);
          throw error;
        }));
      }
      await pending.get(key);
    }
    if (demo === 'patients') {
      if (!setup.trim()) throw Error('Provide the patient table in Setup.');
      await con.query(setup);
    }
    const result = await con.query(sql);
    return result.toArray().map(row => Object.fromEntries(
      Object.entries(row.toJSON()).map(([key, value]) =>
        [key, typeof value === 'bigint' ? value.toString() : value])
    ));
  };
}
