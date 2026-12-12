// Pin the time zone for every test run. Dates are built and shown in the
// device's local zone, so the result of a test must not depend on the
// machine's zone: GitHub's runners are UTC, a tenant's phone is not. In
// UTC a UTC-instead-of-local day bug passes every test; in Berlin the
// midnight rollover test catches it. Set here (not in jest.setup.ts) so
// the worker processes inherit it before any Date is created.
module.exports = async () => {
  process.env.TZ = "Europe/Berlin";
};
