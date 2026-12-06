import { expect, test } from '../../../fixtures/base';
import { TestingCanvas } from '../../../utils/createNodeSnapshot';
import { renderTests } from './renderingCases';
import * as fabric from '@fabricjs/node';

function dataURLOutputToBuffer(dataURL: string) {
  const base64Data = dataURL.replace(/^data:image\/png;base64,/, '');
  return Buffer.from(base64Data, 'base64');
}

// VisualCI (fork only): with VISUALCI_SNAPSHOTS set, every browser render is
// written (as with --update-snapshots=all) and the setting is put back after
// each test, so the 'none' of the node step can't carry over to the next test
// in the same worker. Where several cases share one golden, only the first
// writes it.
const visualciSnapshots = !!process.env.VISUALCI_SNAPSHOTS;

test.describe('VISUAL RENDERING TESTS', () => {
  const focusedTests = renderTests.filter((test) => test.only);
  const casesToRun = focusedTests.length > 0 ? focusedTests : renderTests;
  const goldenWriters = new Map<string, string>();
  for (const testCase of casesToRun) {
    if (testCase.disabled === true || testCase.disabled === 'browser') continue;
    const key = [
      testCase.snapshotSuffix,
      testCase.golden || `${testCase.title}.png`,
    ].join('/');
    if (!goldenWriters.has(key)) goldenWriters.set(key, testCase.title);
  }

  test.afterEach(({}, testInfo) => {
    if (visualciSnapshots) testInfo.config.updateSnapshots = 'all';
  });

  for (const testCase of casesToRun) {
    if (testCase.disabled === true) {
      continue;
    }

    test(testCase.title, async ({ page, canvasUtil }, config) => {
      const goldenName = testCase.golden || `${testCase.title}.png`;
      const snapshotName = testCase.snapshotSuffix
        ? [testCase.snapshotSuffix, goldenName]
        : goldenName;

      if (testCase.disabled !== 'browser') {
        await test.step(`browser - ${testCase.title}`, async () => {
          // enable and disable this inside the loop
          config.config.updateSnapshots = !visualciSnapshots
            ? 'missing'
            : goldenWriters.get(
                  [testCase.snapshotSuffix, goldenName].join('/'),
                ) === testCase.title
              ? 'all'
              : 'none';
          const output = await page.evaluate(
            (testTitle) => renderingTestMap.get(testTitle)!(),
            testCase.title,
          );
          if (output) {
            expect(
              dataURLOutputToBuffer(output),
              `browser snapshot`,
            ).toMatchSnapshot({
              name: snapshotName,
              maxDiffPixelRatio: process.env.DIAG_STRICT ? 0 : testCase.percentage,
            });
          } else {
            expect(
              await canvasUtil.screenshot(),
              `browser snapshot`,
            ).toMatchSnapshot({
              name: snapshotName,
              maxDiffPixelRatio: process.env.DIAG_STRICT ? 0 : testCase.percentage,
            });
          }
        });
      }
      if (testCase.disabled !== 'node') {
        await test.step(`node - ${testCase.title}`, async () => {
          // we want the browser snapshot of a test to be committed and not the node snapshot
          config.config.updateSnapshots = 'none';
          const canvas = new TestingCanvas(undefined, {
            enableRetinaScaling: false,
            renderOnAddRemove: false,
            width: testCase.size[0],
            height: testCase.size[1],
          });
          const output = await testCase.renderFunction(canvas, fabric);
          if (output) {
            expect(
              dataURLOutputToBuffer(output),
              `node snapshot should match browser snapshot`,
            ).toMatchSnapshot({
              name: snapshotName,
              maxDiffPixelRatio: process.env.DIAG_STRICT ? 0 : testCase.percentage,
            });
          } else {
            canvas.renderAll();
            const buffer = canvas.getNodeCanvas().toBuffer();
            expect(
              buffer,
              `node snapshot should match browser snapshot`,
            ).toMatchSnapshot({
              name: snapshotName,
              maxDiffPixelRatio: process.env.DIAG_STRICT ? 0 : testCase.percentage,
            });
          }
        });
      }
    });
  }
});
