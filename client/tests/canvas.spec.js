import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/session', route => route.fulfill({
    json: { user: { id: 'designer', email: 'designer@example.com', status: 'active', role: 'user' } },
  }));
  await page.goto('/');
  await expect(page.locator('.konvajs-content')).toBeVisible();
});

async function point(page, x, y) {
  const board = await page.locator('.konvajs-content').boundingBox();
  const scale = board.width / 820;
  return { x: board.x + x * scale, y: board.y + y * scale };
}

async function press(page, x, y) {
  const pos = await point(page, x, y);
  await page.mouse.click(pos.x, pos.y);
}

async function drag(page, x, y, dx, dy) {
  const start = await point(page, x, y);
  const end = await point(page, x + dx, y + dy);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await page.mouse.up();
}

async function expectPosition(page, x, y) {
  await expect(page.getByRole('spinbutton', { name: 'X', exact: true })).toHaveValue(String(x));
  await expect(page.getByRole('spinbutton', { name: 'Y', exact: true })).toHaveValue(String(y));
}

function draft(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('mini_canvas_last_design_designer')).elements);
}

async function addShape(page, label, x, y) {
  await page.getByTitle(`Draw ${label} (click & drag on canvas)`).click();
  await press(page, x, y);
}

for (const label of ['Star', 'Circle', 'Rect', 'Tri']) {
  for (const style of ['solid', 'hollow']) {
    test(`${style} ${label} can be selected and moved at zoom`, async ({ page }) => {
      await page.getByTitle('Zoom in').click();
      if (style === 'hollow') await page.getByTitle(/^Adding Solid/).click();
      await page.getByTitle(`Draw ${label} (click & drag on canvas)`).click();
      await press(page, 300, 200);
      const centered = ['Star', 'Circle'].includes(label);
      const x = centered ? 300 : 240;
      const y = centered ? 200 : label === 'Rect' ? 160 : 150;
      await expectPosition(page, x, y);
      await press(page, 500, 400);
      await drag(page, 300, 200, 40, 20);
      await expectPosition(page, x + 40, y + 20);
      // Start inside the selection box but outside the painted star/circle.
      await drag(page, 340 + 39, 220 - 36, 20, 40);
      await expectPosition(page, x + 60, y + 60);
      await page.getByTitle('Undo (Ctrl+Z)').click();
      await expectPosition(page, x + 40, y + 20);
      await page.getByTitle('Redo (Ctrl+Y)').click();
      await expectPosition(page, x + 60, y + 60);
    });
  }
}

test('group selection, movement, resize, keyboard nudge and delete use one undo per gesture', async ({ page }) => {
  await addShape(page, 'Star', 200, 200);
  await addShape(page, 'Circle', 450, 200);
  await page.keyboard.down('Shift');
  await press(page, 200, 200);
  await page.keyboard.up('Shift');
  await expect(page.getByText('2 selected', { exact: true })).toBeVisible();
  await drag(page, 315, 200, 30, 30);
  const moved = await draft(page);
  expect(moved.map(el => [el.x, el.y])).toEqual([[230, 230], [480, 230]]);
  await drag(page, 533, 288, 50, 30);
  const resized = await draft(page);
  expect(resized[0].outerRadius).toBeGreaterThan(moved[0].outerRadius);
  expect(resized[1].radius).toBeGreaterThan(moved[1].radius);
  await page.keyboard.press('Control+z');
  await expect.poll(() => draft(page)).toEqual(moved);
  await press(page, 700, 415);
  await drag(page, 100, 100, 510, 260);
  await expect(page.getByText('2 selected', { exact: true })).toBeVisible();
  await page.keyboard.press('Shift+ArrowRight');
  expect((await draft(page)).map(el => el.x)).toEqual([240, 490]);
  await page.keyboard.press('Delete');
  await expect.poll(() => draft(page)).toEqual([]);
  await page.reload();
  await expect(page.getByText('No element selected')).toBeVisible();
  expect(await draft(page)).toEqual([]);
});

test('touch can draw, reselect and move a circle', async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  async function touch(type, x, y) {
    await cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [await point(page, x, y)],
    });
  }
  await page.getByTitle(/^Draw Circle/).click();
  await touch('touchStart', 200, 200);
  await touch('touchMove', 300, 300);
  await touch('touchEnd');
  await expectPosition(page, 250, 250);
  await touch('touchStart', 460, 350);
  await touch('touchEnd');
  await touch('touchStart', 250, 250);
  await touch('touchMove', 280, 270);
  await touch('touchMove', 310, 290);
  await touch('touchEnd');
  await expectPosition(page, 310, 290);
});

test('pencil styles, lines, fill and inspector changes survive dragging', async ({ page }) => {
  await page.getByTitle('Pencil tool').click();
  await page.getByTitle(/^Sparkle/).click();
  await drag(page, 200, 220, 180, 60);
  await page.getByTitle('Select / Move (V)').click();
  await drag(page, 290, 250, 20, 20);
  await expectPosition(page, 220, 240);
  await page.getByTitle('14px thickness').click();
  await page.getByTitle(/^Neon Glow/).click();
  expect((await draft(page))[0]).toMatchObject({ strokeWidth: 14, strokeType: 'neon' });
  await page.getByTitle('Line tool').click();
  await drag(page, 460, 180, 160, 70);
  await page.getByTitle('Fill tool').click();
  await press(page, 540, 215);
  expect((await draft(page))[1]).toMatchObject({ type: 'line', points: [0, 0, 160, 70], stroke: '#3b82f6' });
  await page.getByTitle('Select / Move (V)').click();
  await drag(page, 540, 215, 20, 20);
  await expectPosition(page, 480, 200);
});

test('text and images can move, change order, export, save and reopen', async ({ page }) => {
  const canvases = new Map();
  await page.route('**/api/canvases', async route => {
    if (route.request().method() === 'POST') {
      const canvas = { ...route.request().postDataJSON(), _id: String(canvases.size + 1) };
      canvases.set(canvas._id, canvas);
      return route.fulfill({ json: canvas });
    }
    return route.fulfill({ json: [...canvases.values()] });
  });
  await page.getByTitle('Add Text').click();
  await page.getByPlaceholder('Type here...').fill('Canvas test');
  await drag(page, 175, 165, 40, 35);
  await expectPosition(page, 180, 185);
  await page.locator('input[type=file]').setInputFiles({
    name: 'sample.svg', mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="red"/></svg>'),
  });
  await expect.poll(async () => (await draft(page)).length).toBe(2);
  const image = (await draft(page))[1];
  await drag(page, image.x + 40, image.y + 30, 20, 30);
  await expectPosition(page, image.x + 20, image.y + 30);
  await page.getByRole('button', { name: /Backward/ }).click();
  expect((await draft(page)).map(el => el.type)).toEqual(['image', 'text']);
  const download = page.waitForEvent('download');
  await page.getByTitle('Export canvas as PNG').click();
  const png = await download;
  expect(png.suggestedFilename()).toMatch(/\.png$/);
  const chunks = [];
  for await (const chunk of await png.createReadStream()) chunks.push(chunk);
  const bytes = Buffer.concat(chunks);
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1640, 1040]);
  await page.getByLabel('Canvas name', { exact: true }).fill('Saved artwork');
  const expected = await draft(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByTitle('Undo (Ctrl+Z)')).toBeEnabled();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.locator('#new-canvas-name').fill('Next design');
  await page.getByRole('button', { name: /Create Canvas/ }).click();
  await expect.poll(() => draft(page)).toEqual([]);
  await page.getByRole('button', { name: 'Canvases', exact: true }).click();
  await page.getByRole('listitem').filter({ hasText: 'Saved artwork' }).getByRole('button', { name: 'Open' }).click();
  await expect.poll(() => draft(page)).toEqual(expected);
});

test('a detected pencil circle can be dragged immediately', async ({ page }) => {
  await page.getByTitle('Pencil tool').click();
  await page.getByTitle('Set color to #ef4444').click();
  for (let step = 0; step <= 40; step++) {
    const angle = 2 * Math.PI * step / 40;
    const pos = await point(page, 310 + 60 * Math.cos(angle), 250 + 60 * Math.sin(angle));
    await page.mouse.move(pos.x, pos.y);
    if (step === 0) await page.mouse.down();
  }
  await page.mouse.up();
  const [circle] = await draft(page);
  expect(circle).toMatchObject({ type: 'circle', fill: '#ef4444' });
  await drag(page, circle.x, circle.y, 45, 30);
  await expectPosition(page, circle.x + 45, circle.y + 30);
});

test('a rotated star moves from its new position and the inspector follows', async ({ page }) => {
  await addShape(page, 'Star', 300, 250);
  await drag(page, 300, 142, 108, 108);
  const [star] = await draft(page);
  expect(Math.abs(star.rotation)).toBeGreaterThan(45);
  await drag(page, star.x, star.y, -30, 45);
  await expectPosition(page, star.x - 30, star.y + 45);
});

test('drawing across the edge finishes once at the release point', async ({ page }) => {
  await page.getByTitle('Line tool').click();
  await drag(page, 750, 240, 100, 40);
  expect(await draft(page)).toMatchObject([{ type: 'line', points: [0, 0, 100, 40] }]);
  await press(page, 400, 250);
  expect(await draft(page)).toHaveLength(1);
});

test('edits made during a save survive its completion and can be undone', async ({ page }) => {
  let finishSave;
  const pending = new Promise(resolve => { finishSave = resolve; });
  await page.route('**/api/canvases', async route => {
    await pending;
    await route.fulfill({ json: { ...route.request().postDataJSON(), _id: 'saved-design' } });
  });
  await addShape(page, 'Circle', 300, 200);
  const request = page.waitForRequest('**/api/canvases');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await request;
  await drag(page, 300, 200, 60, 40);
  finishSave();
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
  await expectPosition(page, 360, 240);
  await expect(page.getByText('Unsaved', { exact: true })).toBeVisible();
  await page.getByTitle('Undo (Ctrl+Z)').click();
  await expectPosition(page, 300, 200);
  await expect(page.getByText('Unsaved', { exact: true })).toHaveCount(0);
});
