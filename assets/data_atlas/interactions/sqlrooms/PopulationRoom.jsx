import {createRoot} from "react-dom/client";
import {
  createRoomStore, createBaseRoomSlice,
  RoomStateProvider, useBaseRoomStore as useRoomStore
} from "@sqlrooms/room-store";
import {
  createWasmDuckDbConnector, createDuckDbSlice, useSql
} from "@sqlrooms/duckdb";

async function createPopulationRoom(bundles, initializationQuery) {
  const connector = createWasmDuckDbConnector({
    bundles, initializationQuery
  });
  await connector.initialize();

  const {roomStore} = createRoomStore(
    (set, get, store) => ({
      ...createBaseRoomSlice()(set, get, store),
      ...createDuckDbSlice({connector})(set, get, store),
      trend: "Decline",
      setTrend: trend => set({trend})
    })
  );

  return roomStore;
}

// The host supplies the DuckDB files and a trusted SQL statement
// that creates population(municipality, pop_2025, pop_2026).
export async function mountRoom(element, bundles, initializationQuery) {
  const roomStore = await createPopulationRoom(bundles, initializationQuery);
  createRoot(element).render(
    <RoomStateProvider roomStore={roomStore}>
      <PopulationRoom />
    </RoomStateProvider>
  );
}

// 1. Controls · Write the selected trend to the room.
function PopulationRoom() {
  const trend = useRoomStore(state => state.trend);
  const setTrend = useRoomStore(state => state.setTrend);

  return <>
    <header>
      <strong>Population on 1 January</strong>
      <div role="group" aria-label="Population change">
        {["Decline", "Growth", "All"].map(value =>
          <button key={value} type="button"
            aria-pressed={trend === value}
            onClick={() => setTrend(value)}>
            {value}
          </button>
        )}
      </div>
    </header>
    <Comparison key={trend} />
  </>;
}

// 2. Query · Read the trend and select the matching rows.
function usePopulation() {
  const trend = useRoomStore(state => state.trend);
  const filters = {
    Decline: "pop_2026 < pop_2025",
    Growth: "pop_2026 > pop_2025",
    All: "TRUE"
  };

  return useSql({query: `
    SELECT municipality, pop_2025, pop_2026,
           pop_2026 - pop_2025 AS change
    FROM population
    WHERE ${filters[trend]}
    ORDER BY abs(change) DESC, municipality
  `});
}

// 3. Results · Sum every match, then display the first five.
function Comparison() {
  const {data, error, isLoading} = usePopulation();
  if (error) return <p role="alert">{error.message}</p>;
  if (isLoading || !data) return <p>Loading rows…</p>;

  const rows = data.toArray();
  if (!rows.length) return <p>No matching municipalities.</p>;
  const total = rows.reduce((sum, row) => sum + row.change, 0);
  const shown = rows.slice(0, 5);
  const largest = Math.abs(rows[0].change);

  return <>
    <div className="summary" role="status">
      <p>Municipalities <b>{rows.length}</b></p>
      <p>Resident change <b>{signed(total)}</b></p>
    </div>
    <table>
      <caption>Largest changes in this selection</caption>
      <thead>
        <tr><th>Municipality</th><th>2025</th><th>2026</th>
          <th>Change</th><th className="size">Size of change</th>
        </tr>
      </thead>
      <tbody>
        {shown.map(row => {
          const share = largest ? Math.abs(row.change) / largest : 0;
          const sign = row.change < 0 ? "decline" : "growth";
          return <tr key={row.municipality}>
            <th scope="row">{row.municipality}</th>
            <td>{row.pop_2025.toLocaleString("en-GB")}</td>
            <td>{row.pop_2026.toLocaleString("en-GB")}</td>
            <td className={sign}>{signed(row.change)}</td>
            <td className="size">
              <span aria-hidden="true" className={sign}
                style={{width: share * 100 + "%"}} />
            </td>
          </tr>;
        })}
      </tbody>
    </table>
    <footer>
      Showing {shown.length} of {rows.length} matching rows.
      The total includes all {rows.length}.
    </footer>
  </>;
}

function signed(value) {
  return value.toLocaleString("en-GB", {signDisplay: "exceptZero"});
}
