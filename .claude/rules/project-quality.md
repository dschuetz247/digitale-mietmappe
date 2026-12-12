# Project quality rule: tests come first

Write the test before the code. For every new function or component:

1. Write a Jest test for the behavior first and run it. Show that it fails
   for the right reason (RED) before writing any implementation.
2. Write the smallest implementation that makes it pass, and run the test
   again (GREEN).
3. Refactor only while the test stays green.

Never change a test to make it pass. If a test fails, fix the
implementation. Change a test only when the requirement itself has
changed, and say so explicitly.

Do not report the work as done until `npm test` and `npm run lint` have
both been run and their results are reported.
