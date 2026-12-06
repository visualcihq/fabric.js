import { expect, test } from '../../fixtures/base';
import { createNodeSnapshot } from '../../utils/createNodeSnapshot';
import { render } from './common';

// VisualCI (fork only): put --update-snapshots back after the node step's 'none'.
test.afterEach((_fixtures, testInfo) => {
  if (process.env.VISUALCI_SNAPSHOTS) testInfo.config.updateSnapshots = 'all';
});

test('TEST NAME', async ({ page, canvasUtil }, config) => {
  await test.step('browser', async () => {
    expect(await canvasUtil.screenshot(), 'browser snapshot').toMatchSnapshot({
      name: 'textbox.png',
      maxDiffPixelRatio: 0.05,
    });
  });

  await test.step('node', async () => {
    // we want the browser snapshot of a test to be committed and not the node snapshot
    config.config.updateSnapshots = 'none';
    expect(
      await createNodeSnapshot(render),
      'node snapshot should match browser snapshot',
    ).toMatchSnapshot({ name: 'textbox.png', maxDiffPixelRatio: 0.05 });
  });
});
