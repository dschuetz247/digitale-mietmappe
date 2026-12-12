/**
 * add-demo-mode, task 1.1: the store reads whichever database the page's
 * layout chose, and refuses to guess when none was chosen.
 */
describe("database selection (task 1.1)", () => {
  it("throws when no layout has chosen a database", () => {
    jest.isolateModules(() => {
      // A fresh copy of the module, with nothing selected yet.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getDb } = require("../db") as typeof import("@/lib/domain/db");
      expect(() => getDb()).toThrow(/No database selected/);
    });
  });

  it("switches to the chosen database and keeps it until another is chosen", () => {
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const db = require("../db") as typeof import("@/lib/domain/db");
      const demo = db.selectDatabase(`${db.DEMO_DB_PREFIX}tab1`);
      expect(db.getDb()).toBe(demo);
      expect(db.selectDatabase(`${db.DEMO_DB_PREFIX}tab1`)).toBe(demo);
      expect(db.selectDatabase(db.WORKING_COPY_DB).name).toBe("mieter-buddy");
      db.releaseDatabase();
      expect(() => db.getDb()).toThrow();
    });
  });
});
